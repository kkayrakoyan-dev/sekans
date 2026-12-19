import { useEffect, useState } from 'react';
import { search, trending, popular, topRated, type SearchResult } from '../api/tmdb';
import { CATEGORIES } from '../api/catalog';
import { AWARDS } from '../api/awards';
import { Card, ErrorBox, Icon, Loading, Row, useAsync, useTrackedBadge } from './common';

const SKEY = 'dt:lastSearch';

export function Discover() {
  const [q, setQ] = useState(() => sessionStorage.getItem(SKEY) || '');
  const [debounced, setDebounced] = useState(q);
  const [filter, setFilter] = useState<'all' | 'tv' | 'movie'>('all');
  const badge = useTrackedBadge();

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 350);
    try { sessionStorage.setItem(SKEY, q); } catch { /* yok */ }
    return () => clearTimeout(t);
  }, [q]);

  const res = useAsync<SearchResult[] | null>(() => (debounced.length >= 2 ? search(debounced) : Promise.resolve(null)), [debounced]);
  const lists = useAsync(async () => {
    const [tt, tm, pt, rt] = await Promise.all([trending('tv'), trending('movie'), popular('tv'), topRated('tv')]);
    return { tt, tm, pt, rt };
  }, []);

  const shown = res.data?.filter((r) => filter === 'all' || r.type === filter);

  return (
    <div className="page">
      <header className="pagehead"><h1>Keşfet</h1></header>
      <label className="searchbox">
        <Icon n="search" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Dizi veya film ara" aria-label="Dizi veya film ara" autoComplete="off" />
        {q && <button className="iconbtn" onClick={() => setQ('')} aria-label="Temizle"><Icon n="x" size={18} /></button>}
      </label>

      {debounced.length >= 2 ? (
        <>
          <div className="chips">
            {(['all', 'tv', 'movie'] as const).map((f) => (
              <button key={f} className={filter === f ? 'chip on' : 'chip'} onClick={() => setFilter(f)}>{{ all: 'Tümü', tv: 'Diziler', movie: 'Filmler' }[f]}</button>
            ))}
          </div>
          {res.error && <ErrorBox msg={res.error} />}
          {res.loading && !res.data && <Loading />}
          {shown && !shown.length && !res.loading && <p className="muted center">“{debounced}” için sonuç bulunamadı.</p>}
          {shown && <div className="grid">{shown.map((r) => <Card key={r.type + r.id} r={r} badge={badge(r)} />)}</div>}
        </>
      ) : lists.error ? (
        <ErrorBox msg={lists.error} />
      ) : (
        <>
          <div className="cats scroll" aria-label="Kategoriler">
            {CATEGORIES.map((c) => <a key={c.key} className="chip" href={`#/kategori/${c.key}`}>{c.label}</a>)}
          </div>
          <section>
            <h2>Ödüllüler</h2>
            <div className="awards">
              {AWARDS.map((a) => <a key={a.key} className="award" href={`#/odul/${a.key}`}><span>{a.short}</span><b>{a.name.split(' · ')[1]}</b></a>)}
            </div>
          </section>
          <Row title="Bu hafta trend diziler" items={lists.data?.tt} />
          <Row title="Bu hafta trend filmler" items={lists.data?.tm} />
          <Row title="Popüler diziler" items={lists.data?.pt} />
          <Row title="Tüm zamanların en iyi dizileri" items={lists.data?.rt} />
        </>
      )}
    </div>
  );
}
