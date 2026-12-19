import { useEffect, useState } from 'react';
import { CATEGORIES, FRANCHISES, categoryPage, franchiseItems } from '../api/catalog';
import { AWARDS, awardItems } from '../api/awards';
import { collection, img, type SearchResult } from '../api/tmdb';
import { useApp } from './state';
import { Card, ErrorBox, Loading, useAsync, useTrackedBadge } from './common';
import { BackBar } from './ShowPage';
import type { AppState } from '../core/types';

/* ---------- Kategori ---------- */
export function CategoryPage({ k }: { k: string }) {
  const cat = CATEGORIES.find((c) => c.key === k);
  const types = (['tv', 'movie'] as const).filter((t) => cat?.[t]);
  const [type, setType] = useState<'tv' | 'movie'>(types[0] ?? 'tv');
  const [items, setItems] = useState<SearchResult[]>([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const badge = useTrackedBadge();

  useEffect(() => { setItems([]); setPage(1); }, [type, k]);
  useEffect(() => {
    if (!cat) return;
    let alive = true;
    setBusy(true); setErr(null);
    categoryPage(cat, type, page).then(
      (r) => { if (!alive) return; setItems((p) => (page === 1 ? r.items : [...p, ...r.items])); setMore(r.more); setBusy(false); },
      (e) => { if (alive) { setErr(e.message); setBusy(false); } },
    );
    return () => { alive = false; };
  }, [cat, type, page]);

  if (!cat) return <div className="page"><BackBar /><p className="muted">Kategori bulunamadı.</p></div>;
  const seen = new Set<string>();
  const uniq = items.filter((r) => (seen.has(r.type + r.id) ? false : (seen.add(r.type + r.id), true)));
  return (
    <div className="page">
      <BackBar />
      <h1>{cat.label}</h1>
      {types.length > 1 && (
        <div className="seg two" role="tablist">
          {types.map((t) => <button key={t} role="tab" aria-selected={type === t} className={type === t ? 'on' : ''} onClick={() => setType(t)}>{t === 'tv' ? 'Diziler' : 'Filmler'}</button>)}
        </div>
      )}
      {err && <ErrorBox msg={err} />}
      <div className="grid top">{uniq.map((r) => <Card key={r.type + r.id} r={r} badge={badge(r)} />)}</div>
      {busy && <Loading />}
      {!busy && !err && !uniq.length && <p className="muted">Bu kategoride sonuç bulunamadı.</p>}
      {!busy && more && <div className="center"><button className="btn" onClick={() => setPage((p) => p + 1)}>Daha fazla göster</button></div>}
    </div>
  );
}

/* ---------- Seri / evren ortak görünümü ---------- */
function watchedIn(state: AppState, r: SearchResult) {
  if (r.type === 'movie') { const m = state.movies[r.id]; return !!m && !m.deleted && m.status === 'watched'; }
  const s = state.shows[r.id];
  return !!s && !s.deleted && Object.values(s.watched).some((w) => !w.deleted);
}

const released = (r: SearchResult) => !!r.year && r.year <= String(new Date().getFullYear());

export function useSetProgress(items: SearchResult[] | undefined) {
  const { state } = useApp();
  if (!items) return null;
  const out = items.filter(released);
  return { watched: out.filter((r) => watchedIn(state, r)).length, total: out.length };
}

function SetView({ title, overview, backdrop, items, loading, error }: { title: string; overview?: string; backdrop?: string | null; items?: SearchResult[]; loading: boolean; error?: string }) {
  const badge = useTrackedBadge();
  const prog = useSetProgress(items);
  const pct = prog && prog.total ? Math.round((prog.watched / prog.total) * 100) : 0;
  return (
    <div className="page detail">
      <div className="hero short" style={backdrop ? { backgroundImage: `url(${img(backdrop, 'w1280')})` } : undefined}><BackBar /></div>
      <h1 className="settitle">{title}</h1>
      {prog && prog.total > 0 && (
        <div className="progress">
          <div className="pbar"><span style={{ width: pct + '%' }} /></div>
          <div className="pnums"><span><b>{prog.watched}</b> / {prog.total} izlendi</span><span>{pct}%</span></div>
        </div>
      )}
      {overview && <p className="overview">{overview}</p>}
      {error && <ErrorBox msg={error} />}
      {loading && !items && <Loading />}
      {items && !items.length && <p className="muted">Bu koleksiyon TMDB’de bulunamadı.</p>}
      <div className="grid top">{items?.map((r) => <Card key={r.type + r.id} r={r} badge={badge(r)} />)}</div>
    </div>
  );
}

export function CollectionPage({ id }: { id: number }) {
  const res = useAsync(() => collection(id), [id]);
  const d = res.data;
  return <SetView title={d?.name ?? 'Seri'} overview={d?.overview} backdrop={d?.backdrop_path} items={d?.items} loading={res.loading} error={res.error} />;
}

export function FranchisePage({ k }: { k: string }) {
  const f = FRANCHISES.find((x) => x.key === k);
  const res = useAsync(() => (f ? franchiseItems(f) : Promise.resolve([])), [k]);
  if (!f) return <div className="page"><BackBar /><p className="muted">Bulunamadı.</p></div>;
  return <SetView title={f.name} items={res.data} loading={res.loading} error={res.error} />;
}

/* ---------- Ödüller ---------- */
export function AwardPage({ k }: { k: string }) {
  const a = AWARDS.find((x) => x.key === k);
  const res = useAsync(() => (a ? awardItems(a) : Promise.resolve([])), [k]);
  const badge = useTrackedBadge();
  const prog = useSetProgress(res.data);
  if (!a) return <div className="page"><BackBar /><p className="muted">Bulunamadı.</p></div>;
  return (
    <div className="page">
      <BackBar />
      <h1>{a.name}</h1>
      <p className="muted small">
        {a.type === 'movie' ? 'Her yıl en iyi film ödülünü kazananlar' : 'Ödülü kazanan diziler; birden fazla kez kazananlar ilk kazandıkları yılla bir kez gösterilir'}. Bu liste uygulamaya elle eklendi, çünkü TMDB ödül bilgisi tutmuyor.
      </p>
      {prog && prog.total > 0 && (
        <div className="progress">
          <div className="pbar"><span style={{ width: Math.round((prog.watched / prog.total) * 100) + '%' }} /></div>
          <div className="pnums"><span><b>{prog.watched}</b> / {prog.total} izlendi</span></div>
        </div>
      )}
      {res.error && <ErrorBox msg={res.error} />}
      {res.loading && !res.data && <Loading />}
      <div className="grid top">
        {res.data?.map((r) => (
          <div key={r.type + r.id} className="credit">
            <Card r={r} badge={badge(r)} />
            <small className="role">{r.awardYear} {a.short}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
