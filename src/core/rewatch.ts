import { AppState, Play, TrackedMovie, TrackedShow, epKey, isRewatchKey } from './types';
import { MovieMeta, epRuntime, isWatched, setMovie, withShow } from './store';

/** Bir bölümün toplam izlenme sayısı (ilk izleme + tekrarlar). */
export function playCount(show: TrackedShow | undefined, s: number, e: number): number {
  if (!show || !isWatched(show, s, e)) return 0;
  const prefix = epKey(s, e) + '@';
  return 1 + Object.entries(show.watched).filter(([k, m]) => k.startsWith(prefix) && !m.deleted).length;
}

function addPlays(show: TrackedShow, eps: Array<[number, number]>, now: number, rid: string): TrackedShow {
  const w = { ...show.watched };
  for (const [s, e] of eps) {
    const k = epKey(s, e);
    if (!w[k] || w[k].deleted) w[k] = { at: now, runtime: epRuntime(show, s, e) };
    else w[`${k}@${rid}`] = { at: now, runtime: epRuntime(show, s, e) };
  }
  return { ...show, watched: w };
}

/** İzlenmiş bir bölüme bir izleme daha ekler. */
export function addRewatch(state: AppState, showId: number, s: number, e: number, now: number, rid: string): AppState {
  if (!isWatched(state.shows[showId], s, e)) return state;
  return withShow(state, showId, now, (sh) => addPlays(sh, [[s, e]], now, rid));
}

/** Bölümün en son eklenen tekrar izlemesini geri alır. */
export function removeRewatch(state: AppState, showId: number, s: number, e: number, now: number): AppState {
  const sh = state.shows[showId];
  if (!sh) return state;
  const prefix = epKey(s, e) + '@';
  const last = Object.entries(sh.watched).filter(([k, m]) => k.startsWith(prefix) && !m.deleted).sort((a, b) => b[1].at - a[1].at)[0];
  if (!last) return state;
  return withShow(state, showId, now, (x) => ({ ...x, watched: { ...x.watched, [last[0]]: { ...last[1], at: now, deleted: true } } }));
}

/** Yeniden izlemeye uygun bölümler: yayınlanmış ve ilk turda izlenmiş olanlar. */
const watchedEps = (show: TrackedShow, today: string, season?: number): Array<[number, number]> =>
  show.seasons
    .filter((x) => (season === undefined ? x.season > 0 : x.season === season))
    .flatMap((x) => x.episodes
      .filter((ep) => ep.airDate && ep.airDate <= today && isWatched(show, ep.season, ep.episode))
      .map((ep) => [ep.season, ep.episode] as [number, number]));

/** Sezonun izlenmiş tüm bölümlerine bir izleme ekler. */
export function rewatchSeason(state: AppState, showId: number, season: number, today: string, now: number, rid: string): AppState {
  return withShow(state, showId, now, (sh) => addPlays(sh, watchedEps(sh, today, season), now, rid));
}

/** Dizinin izlenmiş tüm normal bölümlerine bir izleme ekler (özel bölümler hariç); ilk tur ilerlemesi değişmez. */
export function rewatchShow(state: AppState, showId: number, today: string, now: number, rid: string): AppState {
  return withShow(state, showId, now, (sh) => addPlays(sh, watchedEps(sh, today), now, rid));
}

export const hasRewatches = (show: TrackedShow) => Object.entries(show.watched).some(([k, m]) => isRewatchKey(k) && !m.deleted);

/** Filmin tüm izlemeleri (ilki dahil), tarihe göre. */
export function moviePlays(m: TrackedMovie): Array<Play & { id: string | null }> {
  if (m.deleted || m.status !== 'watched') return [];
  const first = { id: null, at: m.watchedAt ?? m.updatedAt };
  const extra = Object.entries(m.plays ?? {}).filter(([, p]) => !p.deleted).map(([id, p]) => ({ id, at: p.at }));
  return [first, ...extra].sort((a, b) => a.at - b.at);
}

/** Filmi bir kez daha izledim: izlenmemişse ilk izleme olarak işaretler. */
export function addMoviePlay(state: AppState, meta: MovieMeta, now: number, rid: string): AppState {
  const cur = state.movies[meta.id];
  if (!cur || cur.deleted || cur.status !== 'watched') return setMovie(state, meta, 'watched', now);
  return { ...state, updatedAt: now, movies: { ...state.movies, [meta.id]: { ...cur, plays: { ...cur.plays, [rid]: { at: now } }, updatedAt: now } } };
}

export function removeMoviePlay(state: AppState, id: number, rid: string, now: number): AppState {
  const cur = state.movies[id];
  const p = cur?.plays?.[rid];
  if (!p) return state;
  return { ...state, updatedAt: now, movies: { ...state.movies, [id]: { ...cur, plays: { ...cur.plays, [rid]: { ...p, at: now, deleted: true } }, updatedAt: now } } };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
