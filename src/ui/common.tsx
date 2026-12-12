import { useEffect, useState, type ReactNode } from 'react';
import { img, type SearchResult } from '../api/tmdb';
import { useApp } from './state';
import { addToList, createList } from '../core/store';
import type { ListItem } from '../core/types';

/* ---------- yönlendirme ---------- */
export function useRoute(): string[] {
  const get = () => (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean).map(decodeURIComponent);
  const [r, setR] = useState(get);
  useEffect(() => {
    const on = () => { setR(get()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}
export const go = (path: string) => { location.hash = '#/' + path; };

/* ---------- veri çekme ---------- */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [s, set] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  useEffect(() => {
    let alive = true;
    set((p) => ({ data: p.data, loading: true }));
    fn().then((data) => alive && set({ data, loading: false }), (e) => alive && set({ error: e.message, loading: false }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return s;
}

/* ---------- ikonlar ---------- */
const P: Record<string, string> = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z',
  search: 'M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.8 4.8-1.4 1.4-4.8-4.8A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z',
  cal: 'M7 2h2v2h6V2h2v2h3v17H4V4h3zm-1 7v10h12V9z',
  list: 'M4 5h16v2H4zm0 6h16v2H4zm0 6h10v2H4z',
  user: 'M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-5 0-9 2.5-9 6v2h18v-2c0-3.5-4-6-9-6z',
  check: 'M9.5 16.2 4.8 11.5l-1.4 1.4 6.1 6.1L21 7.5l-1.4-1.4z',
  plus: 'M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z',
  back: 'M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z',
  gear: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.6 4.9 1.9 1.5-2 3.4-2.3-.9a7 7 0 0 1-1.7 1l-.4 2.4h-4l-.4-2.4a7 7 0 0 1-1.7-1l-2.3.9-2-3.4 1.9-1.5a7 7 0 0 1 0-2L1.5 9.4l2-3.4 2.3.9a7 7 0 0 1 1.7-1L7.9 3.5h4l.4 2.4a7 7 0 0 1 1.7 1l2.3-.9 2 3.4-1.9 1.5a7 7 0 0 1 0 2z',
  star: 'M12 2.8l2.8 6 6.5.6-4.9 4.3 1.5 6.4L12 16.8l-5.9 3.3 1.5-6.4-4.9-4.3 6.5-.6z',
  bookmark: 'M6 2h12v20l-6-4-6 4z',
  dots: 'M5 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  x: 'M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z',
  sync: 'M12 4a8 8 0 0 1 7.4 5H17v2h6V5h-2v2.3A10 10 0 0 0 2 12h2a8 8 0 0 1 8-8zm8 8a8 8 0 0 1-15.4 3H7v-2H1v6h2v-2.3A10 10 0 0 0 22 12z',
  trash: 'M9 3h6l1 2h4v2H4V5h4zm-3 6h12l-1 12H7z',
  film: 'M4 3h16v18H4zm2 2v2h2V5zm10 0v2h2V5zM6 9v2h2V9zm10 0v2h2V9zM6 13v2h2v-2zm10 0v2h2v-2zM6 17v2h2v-2zm10 0v2h2v-2z',
  tv: 'M3 6h18v12H3zm5 14h8v2H8zM8.6 1.4 12 4.8l3.4-3.4 1.4 1.4L13.6 6h-3.2L7.2 2.8z',
};
export const Icon = ({ n, size = 22 }: { n: keyof typeof P | string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d={P[n]} /></svg>
);

/* ---------- afiş kartı ---------- */
export function Poster({ path, alt, size = 'w342' }: { path: string | null; alt: string; size?: 'w185' | 'w342' | 'w500' }) {
  const [bad, setBad] = useState(false);
  return path && !bad ? (
    <img className="poster" src={img(path, size)} alt={alt} loading="lazy" onError={() => setBad(true)} />
  ) : (
    <div className="poster ph"><span>{alt}</span></div>
  );
}

export function Card({ r, badge }: { r: Pick<SearchResult, 'type' | 'id' | 'title' | 'poster'> & { year?: string }; badge?: ReactNode }) {
  return (
    <a className="card" href={`#/${r.type === 'tv' ? 'dizi' : 'film'}/${r.id}`}>
      <div className="pwrap"><Poster path={r.poster} alt={r.title} />{badge && <span className="badge">{badge}</span>}</div>
      <b>{r.title}</b>
      {r.year && <small>{r.year} · {r.type === 'tv' ? 'Dizi' : 'Film'}</small>}
    </a>
  );
}

export function useTrackedBadge() {
  const { state } = useApp();
  return (r: { type: 'tv' | 'movie'; id: number }) => {
    if (r.type === 'tv') return state.shows[r.id] && !state.shows[r.id].deleted ? <Icon n="check" size={16} /> : null;
    const m = state.movies[r.id];
    if (!m || m.deleted) return null;
    return m.status === 'watched' ? <Icon n="check" size={16} /> : <Icon n="bookmark" size={14} />;
  };
}

export function Row({ title, items, more }: { title: string; items: SearchResult[] | undefined; more?: ReactNode }) {
  const badge = useTrackedBadge();
  if (items && !items.length) return null;
  return (
    <section className="row">
      <div className="rowhead"><h2>{title}</h2>{more}</div>
      <div className="hscroll">
        {items ? items.map((r) => <Card key={r.type + r.id} r={r} badge={badge(r)} />) : Array.from({ length: 6 }, (_, i) => <div key={i} className="card sk" />)}
      </div>
    </section>
  );
}

export function Stars({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  return (
    <div className="stars" role="radiogroup" aria-label="Puan">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} role="radio" aria-checked={value === i} aria-label={`${i} yıldız`} className={value && i <= value ? 'on' : ''}
          onClick={() => onChange(value === i ? undefined : i)}><Icon n="star" size={26} /></button>
      ))}
    </div>
  );
}

export function Loading() { return <div className="loading"><span /><span /><span /></div>; }

export function ErrorBox({ msg }: { msg: string }) {
  return (
    <div className="errbox">
      <p>{msg}</p>
      {/anahtar/i.test(msg) && <a className="btn" href="#/ayarlar">Ayarlara git</a>}
    </div>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheethead"><h3>{title}</h3><button className="iconbtn" onClick={onClose} aria-label="Kapat"><Icon n="x" /></button></div>
        {children}
      </div>
    </div>
  );
}

export function ListPicker({ item, onClose }: { item: Omit<ListItem, 'addedAt'>; onClose: () => void }) {
  const { state, update, toast } = useApp();
  const [name, setName] = useState('');
  const lists = Object.values(state.lists).filter((l) => !l.deleted).sort((a, b) => a.createdAt - b.createdAt);
  return (
    <Sheet title="Listeye ekle" onClose={onClose}>
      <div className="picklist">
        {lists.map((l) => {
          const has = l.items.some((i) => i.type === item.type && i.id === item.id);
          return (
            <button key={l.id} className="pick" disabled={has} onClick={() => { update((s, now) => addToList(s, l.id, item, now)); toast(`“${l.name}” listesine eklendi`); onClose(); }}>
              <span>{l.name}</span><small>{has ? 'Zaten listede' : `${l.items.length} öğe`}</small>
            </button>
          );
        })}
        {!lists.length && <p className="muted">Henüz listen yok. Aşağıdan bir tane oluştur.</p>}
      </div>
      <form className="inline" onSubmit={(e) => {
        e.preventDefault();
        const n = name.trim();
        if (!n) return;
        const id = 'l' + Date.now().toString(36);
        update((s, now) => addToList(createList(s, n, id, now), id, item, now));
        toast(`“${n}” oluşturuldu ve eklendi`);
        onClose();
      }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Yeni liste adı" aria-label="Yeni liste adı" />
        <button className="btn primary" type="submit">Oluştur</button>
      </form>
    </Sheet>
  );
}

export const epCode = (s: number, e: number) => `S${String(s).padStart(2, '0')}E${String(e).padStart(2, '0')}`;

export function fmtDate(day: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!day) return 'Tarih yok';
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', opts);
}
