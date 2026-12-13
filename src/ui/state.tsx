import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { AppState } from '../core/types';
import { emptyState, upsertShow } from '../core/store';
import { mergeStates } from '../core/merge';
import { findOrCreateGist, pullGist, pushGist } from '../api/gist';
import { getSettings, saveSettings } from '../settings';
import { collectionOf, fetchShowMeta, movieDetails } from '../api/tmdb';
import { setMovieCollection } from '../core/library';

const KEY = 'dt:state';

function load(): AppState {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d && d.version === 1) return d;
  } catch { /* bozuk veri */ }
  return emptyState();
}

export type SyncStatus = { kind: 'off' | 'syncing' | 'ok' | 'error'; message?: string; at?: number };

interface Ctx {
  state: AppState;
  update: (fn: (s: AppState, now: number) => AppState) => void;
  replace: (s: AppState) => void;
  sync: SyncStatus;
  syncNow: () => Promise<void>;
  toast: (msg: string) => void;
}

const AppCtx = createContext<Ctx>(null!);
export const useApp = () => useContext(AppCtx);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(load);
  const [sync, setSync] = useState<SyncStatus>({ kind: getSettings().githubToken ? 'ok' : 'off' });
  const [toastMsg, setToast] = useState<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const dirty = useRef(false);
  const busy = useRef(false);
  const timer = useRef<number>();

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* dolu */ }
  }, [state]);

  const syncNow = useCallback(async () => {
    const st = getSettings();
    if (!st.githubToken) { setSync({ kind: 'off' }); return; }
    if (busy.current) return;
    busy.current = true;
    setSync((s) => ({ ...s, kind: 'syncing' }));
    try {
      let id = st.gistId;
      if (!id) { id = await findOrCreateGist(st.githubToken, stateRef.current); saveSettings({ gistId: id }); }
      const remote = await pullGist(st.githubToken, id);
      const local = stateRef.current;
      const merged = remote ? mergeStates(local, remote) : local;
      if (JSON.stringify(merged) !== JSON.stringify(local)) setState(merged);
      if (!remote || JSON.stringify(merged) !== JSON.stringify(remote)) await pushGist(st.githubToken, id, merged);
      dirty.current = false;
      setSync({ kind: 'ok', at: Date.now() });
    } catch (e) {
      setSync({ kind: 'error', message: (e as Error).message, at: Date.now() });
    } finally {
      busy.current = false;
    }
  }, []);

  const schedule = useCallback(() => {
    dirty.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { if (getSettings().githubToken) syncNow(); }, 3000);
  }, [syncNow]);

  const update = useCallback((fn: (s: AppState, now: number) => AppState) => {
    setState((s) => fn(s, Date.now()));
    schedule();
  }, [schedule]);

  const replace = useCallback((s: AppState) => { setState(s); schedule(); }, [schedule]);

  // Açılışta ve sekmeye dönünce senkronla
  useEffect(() => {
    syncNow();
    const onVis = () => { if (document.visibilityState === 'visible') syncNow(); else if (dirty.current) syncNow(); };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [syncNow]);

  // Takip edilen dizilerin yeni bölümlerini günde bir kez yenile
  useEffect(() => {
    if (!getSettings().tmdbKey && !getSettings().proxy) return;
    const RK = 'dt:refreshed';
    let done: Record<string, number> = {};
    try { done = JSON.parse(localStorage.getItem(RK) || '{}'); } catch { /* yok */ }
    const due = Object.values(stateRef.current.shows).filter(
      (s) => !s.deleted && s.status !== 'Ended' && s.status !== 'Canceled' && Date.now() - (done[s.id] ?? 0) > 864e5,
    );
    let cancelled = false;
    (async () => {
      for (const sh of due.slice(0, 25)) {
        if (cancelled) return;
        try {
          const { meta } = await fetchShowMeta(sh.id);
          const before = stateRef.current.shows[sh.id];
          const sig = (x: { seasons: unknown; status: string; name: string }) => JSON.stringify([x.seasons, x.status, x.name]);
          if (before && sig(before) !== sig(meta)) update((s, now) => upsertShow(s, meta, now));
          done[sh.id] = Date.now();
          localStorage.setItem(RK, JSON.stringify(done));
        } catch { return; }
      }
      // Eski filmlerin seri bilgisini bir kerelik tamamla
      const missing = Object.values(stateRef.current.movies).filter((m) => !m.deleted && m.collection === undefined);
      for (const m of missing.slice(0, 40)) {
        if (cancelled) return;
        try {
          const c = collectionOf(await movieDetails(m.id));
          setState((s) => setMovieCollection(s, m.id, c));
        } catch { return; }
      }
    })();
    return () => { cancelled = true; };
  }, [update]);

  const toast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((m) => (m === msg ? null : m)), 2400);
  }, []);

  return (
    <AppCtx.Provider value={{ state, update, replace, sync, syncNow, toast }}>
      {children}
      {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
    </AppCtx.Provider>
  );
}
