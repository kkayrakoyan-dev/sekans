import { useState } from 'react';
import { useApp } from './state';
import { createList, deleteList, removeFromList, renameList, watchedCount } from '../core/store';
import { localDay } from '../core/next';
import { groupCollections, libraryGenres, showCategory, type ShowCategory } from '../core/library';
import { FRANCHISES, franchiseItems, type Franchise } from '../api/catalog';
import { useSetProgress } from './Browse';
import { Card, Icon, Poster, Sheet, go, useAsync } from './common';

type ShowFilter = ShowCategory | 'all';
const TKEY = 'dt:listsTab';

export function Lists() {
  const { state, update, toast } = useApp();
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [tab, setTabState] = useState<'shows' | 'movies' | 'sets' | 'lists'>(() => (sessionStorage.getItem(TKEY) as 'shows') || 'shows');
  const setTab = (t: typeof tab) => { setTabState(t); try { sessionStorage.setItem(TKEY, t); } catch { /* yok */ } };
  const [genre, setGenre] = useState('');
  const [sf, setSf] = useState<ShowFilter>('watching');
  const today = localDay();
  const shows = Object.values(state.shows).filter((s) => !s.deleted);
  const cat = (s: (typeof shows)[number]) => showCategory(s, today);
  const byGenre = <T extends { genres: string[] }>(x: T) => !genre || x.genres.includes(genre);
  const fShows = shows.filter((s) => (sf === 'all' || cat(s) === sf) && byGenre(s)).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  const movies = Object.values(state.movies).filter((m) => !m.deleted && byGenre(m));
  const genres = tab === 'shows' || tab === 'movies' ? libraryGenres(state, tab === 'shows' ? 'tv' : 'movie') : [];
  const sets = groupCollections(state);
  const watched = movies.filter((m) => m.status === 'watched').sort((a, b) => (b.watchedAt ?? 0) - (a.watchedAt ?? 0));
  const wl = movies.filter((m) => m.status === 'watchlist').sort((a, b) => b.addedAt - a.addedAt);
  const lists = Object.values(state.lists).filter((l) => !l.deleted).sort((a, b) => a.createdAt - b.createdAt);

  return (
    <div className="page">
      <header className="pagehead"><h1>Listeler</h1></header>
      <div className="seg four" role="tablist">
        {([['shows', 'Diziler'], ['movies', 'Filmler'], ['sets', 'Koleksiyon'], ['lists', 'Listelerim']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setGenre(''); }}>{l}</button>
        ))}
      </div>
      {genres.length > 1 && (
        <div className="filterrow">
          <select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Türe göre süz">
            <option value="">Tüm türler</option>
            {genres.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
          {genre && <button className="chip" onClick={() => setGenre('')}>Temizle</button>}
        </div>
      )}

      {tab === 'shows' && (
        <>
          <div className="chips">
            {([['watching', 'İzliyorum'], ['notstarted', 'Başlamadım'], ['uptodate', 'Güncel / bitti'], ['dropped', 'Yarıda bıraktım'], ['all', 'Hepsi']] as const).map(([k, l]) => (
              <button key={k} className={sf === k ? 'chip on' : 'chip'} onClick={() => setSf(k)}>{l} <small>{shows.filter((s) => (k === 'all' || cat(s) === k) && byGenre(s)).length}</small></button>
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

      {tab === 'sets' && (
        <>
          <h2>Evrenler</h2>
          <div className="sets">{FRANCHISES.map((f) => <UniverseCard key={f.key} f={f} />)}</div>
          <h2>Serilerin</h2>
          {!sets.length && <p className="muted">İzlediğin ya da izleyeceğin filmler bir seriye aitse (Harry Potter, Yüzüklerin Efendisi…) burada kendiliğinden toplanır.</p>}
          <div className="sets">
            {sets.map((c) => (
              <a key={c.id} className="setcard" href={`#/koleksiyon/${c.id}`}>
                <div className="stack3">{c.posters.slice(0, 3).map((p, i) => <Poster key={i} path={p} alt={c.name} size="w185" />)}</div>
                <div><b>{c.name}</b><small>Kitaplığında {c.total} film · {c.watched} izlendi</small></div>
              </a>
            ))}
          </div>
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

function UniverseCard({ f }: { f: Franchise }) {
  const res = useAsync(() => franchiseItems(f), [f.key]);
  const prog = useSetProgress(res.data);
  if (res.data && !res.data.length) return null;
  const pct = prog && prog.total ? Math.round((prog.watched / prog.total) * 100) : 0;
  return (
    <a className="setcard universe" href={`#/evren/${f.key}`}>
      <div className="stack3">
        {res.data ? res.data.filter((r) => r.poster).slice(0, 3).map((r) => <Poster key={r.type + r.id} path={r.poster} alt={r.title} size="w185" />) : <div className="poster ph" />}
      </div>
      <div>
        <b>{f.name}</b>
        <small>{prog ? `${prog.watched} / ${prog.total} izlendi` : res.error ? 'Yüklenemedi' : 'Yükleniyor…'}</small>
        {prog && <div className="pbar"><span style={{ width: pct + '%' }} /></div>}
      </div>
    </a>
  );
}
