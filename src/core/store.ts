import { AppState, DEFAULT_MOVIE_RUNTIME, DEFAULT_TV_RUNTIME, ListItem, SeasonInfo, TrackedMovie, TrackedShow, epKey, isRewatchKey } from './types';

export const emptyState = (): AppState => ({ version: 1, shows: {}, movies: {}, lists: {}, updatedAt: 0 });

export type ShowMeta = Pick<TrackedShow, 'id' | 'name' | 'poster' | 'genres' | 'status' | 'avgRuntime' | 'seasons'> & { backdrop?: string | null };
export type MovieMeta = Pick<TrackedMovie, 'id' | 'title' | 'poster' | 'genres' | 'runtime'> & { collection?: TrackedMovie['collection'] };

export const isWatched = (show: TrackedShow | undefined, s: number, e: number) => {
  const m = show?.watched[epKey(s, e)];
  return !!m && !m.deleted;
};

/** İlk turda izlenen bölüm sayısı (tekrarlar hariç). */
export const watchedCount = (show: TrackedShow) => Object.entries(show.watched).filter(([k, m]) => !m.deleted && !isRewatchKey(k)).length;

export const showRuntime = (show: Pick<TrackedShow, 'avgRuntime'>) => (show.avgRuntime > 0 ? show.avgRuntime : DEFAULT_TV_RUNTIME);

const touch = (state: AppState, now: number): AppState => ({ ...state, updatedAt: now });

export const withShow = (state: AppState, id: number, now: number, fn: (s: TrackedShow) => TrackedShow): AppState => {
  const cur = state.shows[String(id)];
  if (!cur) return state;
  return touch({ ...state, shows: { ...state.shows, [id]: { ...fn(cur), updatedAt: now } } }, now);
};

export function upsertShow(state: AppState, meta: ShowMeta, now: number): AppState {
  const cur = state.shows[String(meta.id)];
  const next: TrackedShow = cur
    ? { ...cur, ...meta, seasons: meta.seasons.length ? meta.seasons : cur.seasons, deleted: false, updatedAt: now }
    : { ...meta, addedAt: now, updatedAt: now, watched: {} };
  return touch({ ...state, shows: { ...state.shows, [meta.id]: next } }, now);
}

export const updateShowMeta = upsertShow;

export function removeShow(state: AppState, id: number, now: number): AppState {
  return withShow(state, id, now, (s) => ({ ...s, deleted: true }));
}

export function epRuntime(show: TrackedShow, s: number, e: number): number {
  const ep = show.seasons.find((x) => x.season === s)?.episodes.find((x) => x.episode === e);
  return ep?.runtime && ep.runtime > 0 ? ep.runtime : showRuntime(show);
}

function applyMarks(show: TrackedShow, eps: Array<[number, number]>, watched: boolean, now: number): TrackedShow {
  const w = { ...show.watched };
  for (const [s, e] of eps) {
    const k = epKey(s, e);
    if (watched) {
      if (!w[k] || w[k].deleted) w[k] = { at: now, runtime: epRuntime(show, s, e) };
    } else if (w[k] && !w[k].deleted) {
      w[k] = { ...w[k], at: now, deleted: true };
      // İlk izleme kalkınca o bölümün tekrarları da kalkar
      for (const rk of Object.keys(w)) if (rk.startsWith(k + '@') && !w[rk].deleted) w[rk] = { ...w[rk], at: now, deleted: true };
    }
  }
  return { ...show, watched: w };
}

export function markEpisode(state: AppState, showId: number, s: number, e: number, watched: boolean, now: number): AppState {
  return withShow(state, showId, now, (sh) => applyMarks(sh, [[s, e]], watched, now));
}

export function markSeason(state: AppState, showId: number, season: number, watched: boolean, now: number): AppState {
  return withShow(state, showId, now, (sh) => {
    const eps = (sh.seasons.find((x) => x.season === season)?.episodes ?? []).map((x) => [x.season, x.episode] as [number, number]);
    return applyMarks(sh, eps, watched, now);
  });
}

/** Belirtilen bölüm dahil, öncesindeki tüm normal (Sezon 0 hariç) bölümleri izlendi yapar. */
export function markUpTo(state: AppState, showId: number, season: number, episode: number, now: number): AppState {
  return withShow(state, showId, now, (sh) => {
    const eps: Array<[number, number]> = [];
    for (const se of sh.seasons) {
      if (se.season === 0) continue;
      for (const ep of se.episodes) {
        if (se.season < season || (se.season === season && ep.episode <= episode)) eps.push([se.season, ep.episode]);
      }
    }
    return applyMarks(sh, eps, true, now);
  });
}

export function setShowExtras(state: AppState, showId: number, extras: { rating?: number; note?: string }, now: number): AppState {
  return withShow(state, showId, now, (s) => ({ ...s, ...extras }));
}

export function setEpisodeReview(state: AppState, showId: number, s: number, e: number, review: { rating?: number; note?: string }, now: number): AppState {
  return withShow(state, showId, now, (sh) => {
    const note = review.note?.trim() || undefined;
    return { ...sh, reviews: { ...sh.reviews, [epKey(s, e)]: { rating: review.rating, note, at: now } } };
  });
}

export const episodeReview = (show: TrackedShow | undefined, s: number, e: number) => {
  const r = show?.reviews?.[epKey(s, e)];
  return r && (r.rating || r.note) ? r : undefined;
};

/** Sezondaki puanlı bölümlerin ortalaması; puan yoksa null. */
export function seasonAverage(show: TrackedShow, season: number): { avg: number; count: number } | null {
  const rs = Object.entries(show.reviews ?? {}).filter(([k, r]) => k.split('-')[0] === String(season) && r.rating).map(([, r]) => r.rating!);
  return rs.length ? { avg: rs.reduce((a, b) => a + b, 0) / rs.length, count: rs.length } : null;
}

export function setMovie(state: AppState, meta: MovieMeta, status: TrackedMovie['status'] | null, now: number): AppState {
  const cur = state.movies[String(meta.id)];
  const runtime = meta.runtime > 0 ? meta.runtime : cur?.runtime || DEFAULT_MOVIE_RUNTIME;
  let next: TrackedMovie;
  // İzlendi durumu kalkınca tekrar izlemeler de kalkar
  const plays = cur?.plays && (status !== 'watched' || cur.deleted || cur.status !== 'watched')
    ? Object.fromEntries(Object.entries(cur.plays).map(([k, p]) => [k, p.deleted ? p : { ...p, at: now, deleted: true }]))
    : cur?.plays;
  if (status === null) {
    if (!cur) return state;
    next = { ...cur, plays, deleted: true, updatedAt: now };
  } else {
    next = {
      ...(cur ?? { addedAt: now }),
      ...meta,
      runtime,
      status,
      plays,
      watchedAt: status === 'watched' ? (cur?.status === 'watched' && !cur.deleted ? cur.watchedAt : now) : undefined,
      deleted: false,
      updatedAt: now,
    } as TrackedMovie;
  }
  return touch({ ...state, movies: { ...state.movies, [meta.id]: next } }, now);
}

export function setMovieExtras(state: AppState, id: number, extras: { rating?: number; note?: string }, now: number): AppState {
  const cur = state.movies[String(id)];
  if (!cur) return state;
  return touch({ ...state, movies: { ...state.movies, [id]: { ...cur, ...extras, updatedAt: now } } }, now);
}

export function createList(state: AppState, name: string, id: string, now: number): AppState {
  return touch({ ...state, lists: { ...state.lists, [id]: { id, name, items: [], createdAt: now, updatedAt: now } } }, now);
}

const withList = (state: AppState, id: string, now: number, fn: (items: ListItem[]) => ListItem[], extra = {}): AppState => {
  const cur = state.lists[id];
  if (!cur) return state;
  return touch({ ...state, lists: { ...state.lists, [id]: { ...cur, ...extra, items: fn(cur.items), updatedAt: now } } }, now);
};

export function addToList(state: AppState, listId: string, item: Omit<ListItem, 'addedAt'>, now: number): AppState {
  return withList(state, listId, now, (items) =>
    items.some((i) => i.type === item.type && i.id === item.id) ? items : [...items, { ...item, addedAt: now }],
  );
}

export function removeFromList(state: AppState, listId: string, type: ListItem['type'], id: number, now: number): AppState {
  return withList(state, listId, now, (items) => items.filter((i) => !(i.type === type && i.id === id)));
}

export function renameList(state: AppState, listId: string, name: string, now: number): AppState {
  return withList(state, listId, now, (i) => i, { name });
}

export function deleteList(state: AppState, listId: string, now: number): AppState {
  return withList(state, listId, now, () => [], { deleted: true });
}

export const seasonsOf = (show: TrackedShow): SeasonInfo[] => [...show.seasons].sort((a, b) => (a.season || 999) - (b.season || 999));
