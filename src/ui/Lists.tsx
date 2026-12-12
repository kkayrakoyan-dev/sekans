import { useState } from 'react';
import { useApp } from './state';
import { createList, deleteList, removeFromList, renameList, watchedCount } from '../core/store';
import { localDay, remainingAired } from '../core/next';
import { Card, Icon, Poster, Sheet, go } from './common';
import type { TrackedShow } from '../core/types';

type ShowFilter = 'watching' | 'notstarted' | 'uptodate' | 'all';

export function Lists() {
  const { state, update, toast } = useApp();
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [tab, setTab] = useState<'shows' | 'movies' | 'lists'>('shows');
  const [sf, setSf] = useState<ShowFilter>('watching');
  const today = localDay();
  const shows = Object.values(state.shows).filter((s) => !s.deleted);
  const cat = (s: TrackedShow): ShowFilter => (watchedCount(s) === 0 ? 'notstarted' : remainingAired(s, today) === 0 ? 'uptodate' : 'watching');
  const fShows = shows.filter((s) => sf === 'all' || cat(s) === sf).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  const movies = Object.values(state.movies).filter((m) => !m.deleted);
  const watched = movies.filter((m) => m.status === 'watched').sort((a, b) => (b.watchedAt ?? 0) - (a.watchedAt ?? 0));
  const wl = movies.filter((m) => m.status === 'watchlist').sort((a, b) => b.addedAt - a.addedAt);
  const lists = Object.values(state.lists).filter((l) => !l.deleted).sort((a, b) => a.createdAt - b.createdAt);

  return (
    <div className="page">
      <header className="pagehead"><h1>Listeler</h1></header>
      <div className="seg" role="tablist">
        {([['shows', 'Diziler'], ['movies', 'Filmler'], ['lists', 'Listelerim']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'shows' && (
        <>
          <div className="chips">
            {([['watching', 'İzliyorum'], ['notstarted', 'Başlamadım'], ['uptodate', 'Güncel / bitti'], ['all', 'Hepsi']] as const).map(([k, l]) => (
              <button key={k} className={sf === k ? 'chip on' : 'chip'} onClick={() => setSf(k)}>{l} <small>{k === 'all' ? shows.length : shows.filter((s) => cat(s) === k).length}</small></button>
            ))}
          </div>
          {!fShows.length && <p className="muted">Burada dizi yok.</p>}
          <div className="grid">{fShows.map((s) => <Card key={s.id} r={{ type: 'tv', id: s.id, title: s.name, poster: s.poster }} />)}</div>
        </>
      )}

      {tab === 'movies' && (
        <>
          <h2>İzleyeceklerim <small className="muted">{wl.length}</small></h2>
          {!wl.length && <p className="muted">Film sayfasında “İzleyeceğim”e dokunarak ekleyebilirsin.</p>}
          <div className="grid">{wl.map((m) => <Card key={m.id} r={{ type: 'movie', id: m.id, title: m.title, poster: m.poster }} />)}</div>
          <h2>İzlediklerim <small className="muted">{watched.length}</small></h2>
          <div className="grid">{watched.map((m) => <Card key={m.id} r={{ type: 'movie', id: m.id, title: m.title, poster: m.poster }} badge={m.rating ? <>{m.rating}<Icon n="star" size={12} /></> : null} />)}</div>
        </>
      )}

      {tab === 'lists' && (
        <>
          <button className="btn primary" onClick={() => setCreating(true)}><Icon n="plus" size={18} /> Yeni liste</button>
          {!lists.length && <p className="muted">Kendi listelerini oluştur: favoriler, hafta sonu filmleri, yeniden izlenecekler…</p>}
          <div className="mylists">
            {lists.map((l) => (
              <a key={l.id} className="mylist" href={`#/liste/${l.id}`}>
                <div className="stack3">{l.items.slice(0, 3).map((i) => <Poster key={i.type + i.id} path={i.poster} alt={i.name} size="w185" />)}{!l.items.length && <div className="poster ph" />}</div>
                <div><b>{l.name}</b><small>{l.items.length} öğe</small></div>
              </a>
            ))}
          </div>
        </>
      )}

      {creating && (
        <Sheet title="Yeni liste" onClose={() => setCreating(false)}>
          <form className="inline" onSubmit={(e) => {
            e.preventDefault();
            const n = name.trim(); if (!n) return;
            update((s, now) => createList(s, n, 'l' + Date.now().toString(36), now));
            setName(''); setCreating(false); toast(`“${n}” oluşturuldu`);
          }}>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Liste adı" aria-label="Liste adı" />
            <button className="btn primary" type="submit">Oluştur</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}

export function ListPage({ id }: { id: string }) {
  const { state, update, toast } = useApp();
  const l = state.lists[id];
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(l?.name ?? '');
  const [confirm, setConfirm] = useState(false);
  if (!l || l.deleted) return <div className="page"><p className="muted">Liste bulunamadı.</p><a className="btn" href="#/listeler">Listelere dön</a></div>;
  return (
    <div className="page">
      <header className="pagehead">
        <button className="iconbtn" onClick={() => go('listeler')} aria-label="Geri"><Icon n="back" /></button>
        <h1>{l.name}</h1>
        <button className="iconbtn" onClick={() => setEdit(!edit)} aria-label="Düzenle">{edit ? <Icon n="check" /> : <Icon n="dots" />}</button>
      </header>
      {edit && (
        <div className="editbar">
          <form className="inline" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { update((s, now) => renameList(s, id, name.trim(), now)); toast('Ad değiştirildi'); } }}>
            <input value={name} onChange={(e) => setName(e.target.value)} aria-label="Liste adı" />
            <button className="btn" type="submit">Kaydet</button>
          </form>
          <button className="btn danger" onClick={() => setConfirm(true)}><Icon n="trash" size={18} /> Listeyi sil</button>
        </div>
      )}
      {!l.items.length && <p className="muted">Liste boş. Bir dizi ya da film sayfasında “Listeye ekle”ye dokun.</p>}
      <div className="grid">
        {l.items.map((i) => (
          <div key={i.type + i.id} className="gitem">
            <Card r={{ type: i.type, id: i.id, title: i.name, poster: i.poster }} />
            {edit && <button className="rm" aria-label={`${i.name} listeden çıkar`} onClick={() => update((s, now) => removeFromList(s, id, i.type, i.id, now))}><Icon n="x" size={16} /></button>}
          </div>
        ))}
      </div>
      {confirm && (
        <Sheet title="Liste silinsin mi?" onClose={() => setConfirm(false)}>
          <p>“{l.name}” silinecek. İçindeki diziler ve filmlerin izleme kaydı etkilenmez.</p>
          <div className="actions">
            <button className="btn danger" onClick={() => { update((s, now) => deleteList(s, id, now)); toast('Liste silindi'); go('listeler'); }}>Sil</button>
            <button className="btn" onClick={() => setConfirm(false)}>Vazgeç</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
