import { useMemo, useState } from 'react';
import { departmentTr, img, person, type Cast, type Credit } from '../api/tmdb';
import { useApp } from './state';
import { Card, ErrorBox, Loading, useAsync, useTrackedBadge, fmtDate } from './common';
import { BackBar } from './ShowPage';
import type { AppState } from '../core/types';

/** Dizi/film sayfalarındaki oyuncu şeridi: her oyuncu kendi sayfasına gider. */
export function CastRow({ cast, title = 'Oyuncular' }: { cast?: Cast[]; title?: string }) {
  if (!cast?.length) return null;
  return (
    <section className="row">
      <h2>{title}</h2>
      <div className="hscroll cast">
        {cast.slice(0, 20).map((c) => (
          <a key={c.id + c.character} className="castm" href={`#/kisi/${c.id}`}>
            {c.profile_path ? <img src={img(c.profile_path, 'w185')} alt="" loading="lazy" /> : <div className="avatar">{c.name[0]}</div>}
            <b>{c.name}</b><small>{c.character}</small>
          </a>
        ))}
      </div>
    </section>
  );
}

/** Yönetmen / yaratıcı bağlantıları. */
export function PeopleLinks({ label, people }: { label: string; people?: { id: number; name: string }[] }) {
  if (!people?.length) return null;
  return (
    <p className="meta">
      {label}:{' '}
      {people.map((p, i) => <span key={p.id}>{i > 0 && ', '}<a className="plink" href={`#/kisi/${p.id}`}>{p.name}</a></span>)}
    </p>
  );
}

const seen = (state: AppState, c: Credit) => {
  if (c.type === 'movie') { const m = state.movies[c.id]; return !!m && !m.deleted && m.status === 'watched'; }
  const s = state.shows[c.id];
  return !!s && !s.deleted && Object.values(s.watched).some((w) => !w.deleted);
};

const age = (birth: string, end?: string | null) => {
  const [y, m, d] = birth.split('-').map(Number);
  const e = end ? new Date(end) : new Date();
  return e.getFullYear() - y - (e.getMonth() + 1 < m || (e.getMonth() + 1 === m && e.getDate() < d) ? 1 : 0);
};

export function PersonPage({ id }: { id: number }) {
  const { state } = useApp();
  const res = useAsync(() => person(id), [id]);
  const badge = useTrackedBadge();
  const [type, setType] = useState<'all' | 'movie' | 'tv'>('all');
  const [sort, setSort] = useState<'popular' | 'new'>('popular');
  const [role, setRole] = useState<'acting' | 'directing'>('acting');
  const [full, setFull] = useState(false);
  const p = res.data;

  const list = useMemo(() => {
    if (!p) return [];
    const src = role === 'directing' && p.directing.length ? p.directing : p.acting;
    return src
      .filter((c) => type === 'all' || c.type === type)
      .sort((a, b) => (sort === 'new' ? (b.date || '0').localeCompare(a.date || '0') : b.votes - a.votes));
  }, [p, type, sort, role]);

  if (res.error) return <div className="page"><BackBar /><ErrorBox msg={res.error} /></div>;
  if (!p) return <div className="page"><BackBar /><Loading /></div>;

  const all = [...p.acting, ...p.directing];
  const uniq = new Map(all.map((c) => [c.type + c.id, c]));
  const watched = [...uniq.values()].filter((c) => seen(state, c)).length;
  const hasDir = p.directing.length > 0;
  const bio = p.biography?.trim();

  return (
    <div className="page">
      <BackBar />
      <div className="phead">
        {p.profile_path ? <img className="pphoto" src={img(p.profile_path, 'w342')} alt={p.name} /> : <div className="pphoto avatar">{p.name[0]}</div>}
        <div>
          <h1>{p.name}</h1>
          <p className="meta">{departmentTr[p.known_for_department] ?? p.known_for_department}</p>
          {p.birthday && <p className="meta">{fmtDate(p.birthday)}{p.deathday ? ` – ${fmtDate(p.deathday)}` : ''} ({age(p.birthday, p.deathday)} yaş)</p>}
          {p.place_of_birth && <p className="meta">{p.place_of_birth}</p>}
          {watched > 0 && <p className="ok">Yapımlarından {watched} tanesini izledin</p>}
        </div>
      </div>
      {bio && (
        <div className="bio">
          <p className={full ? '' : 'clamp'}>{bio}</p>
          {bio.length > 320 && <button className="linkbtn" onClick={() => setFull(!full)}>{full ? 'Daha az' : 'Devamını oku'}</button>}
        </div>
      )}

      {hasDir && p.acting.length > 0 && (
        <div className="seg two">
          <button className={role === 'acting' ? 'on' : ''} onClick={() => setRole('acting')}>Oyunculuk</button>
          <button className={role === 'directing' ? 'on' : ''} onClick={() => setRole('directing')}>Yönetmenlik</button>
        </div>
      )}
      <div className="filterrow">
        {(['all', 'movie', 'tv'] as const).map((t) => (
          <button key={t} className={type === t ? 'chip on' : 'chip'} onClick={() => setType(t)}>{{ all: 'Hepsi', movie: 'Filmler', tv: 'Diziler' }[t]}</button>
        ))}
        <select value={sort} onChange={(e) => setSort(e.target.value as 'popular')} aria-label="Sırala">
          <option value="popular">En bilinenler</option>
          <option value="new">En yeniler</option>
        </select>
      </div>
      {!list.length && <p className="muted">Burada yapım yok.</p>}
      <div className="grid">
        {list.map((c) => (
          <div key={c.type + c.id} className="credit">
            <Card r={c} badge={badge(c)} />
            {c.role && <small className="role">{c.role}{c.episodes ? ` · ${c.episodes} bölüm` : ''}</small>}
          </div>
        ))}
      </div>
    </div>
  );
}
