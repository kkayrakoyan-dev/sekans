import { AppState, CollectionRef, TrackedShow } from './types';
import { ShowMeta, upsertShow, watchedCount, withShow } from './store';
import { remainingAired, regularEpisodes } from './next';

/** Diziyi bitirdim: yayınlanmış tüm normal bölümleri izlendi yapar (takip edilmiyorsa takibe alır). */
export function finishShow(state: AppState, meta: ShowMeta, today: string, now: number): AppState {
  const cur = state.shows[meta.id];
  const s = cur && !cur.deleted ? state : upsertShow(state, meta, now);
  return withShow(s, meta.id, now, (sh) => {
    const w = { ...sh.watched };
    for (const ep of regularEpisodes(sh)) {
      if (!ep.airDate || ep.airDate > today) continue;
      const k = `${ep.season}-${ep.episode}`;
      if (!w[k] || w[k].deleted) w[k] = { at: now, runtime: ep.runtime && ep.runtime > 0 ? ep.runtime : sh.avgRuntime > 0 ? sh.avgRuntime : 45 };
    }
    return { ...sh, watched: w, dropped: false };
  });
}

export function setDropped(state: AppState, showId: number, dropped: boolean, now: number): AppState {
  return withShow(state, showId, now, (s) => ({ ...s, dropped }));
}

export type ShowCategory = 'watching' | 'notstarted' | 'uptodate' | 'dropped';

export function showCategory(show: TrackedShow, today: string): ShowCategory {
  if (show.dropped) return 'dropped';
  if (watchedCount(show) === 0) return 'notstarted';
  return remainingAired(show, today) === 0 ? 'uptodate' : 'watching';
}

/** Takip edilen ve yarıda bırakılmamış diziler. */
export const activeShows = (state: AppState) => Object.values(state.shows).filter((s) => !s.deleted && !s.dropped);

/** Filmin serisini kaydeder; değişiklik zamanını ilerletmez. */
export function setMovieCollection(state: AppState, id: number, collection: CollectionRef | null): AppState {
  const cur = state.movies[id];
  if (!cur) return state;
  return { ...state, movies: { ...state.movies, [id]: { ...cur, collection } } };
}

export interface CollectionGroup extends CollectionRef { watched: number; total: number; posters: (string | null)[] }

/** Kitaplıktaki filmleri TMDB serilerine göre gruplar (total = kitaplıktaki film sayısı). */
export function groupCollections(state: AppState): CollectionGroup[] {
  const map = new Map<number, CollectionGroup>();
  for (const m of Object.values(state.movies)) {
    if (m.deleted || !m.collection) continue;
    const g = map.get(m.collection.id) ?? { ...m.collection, watched: 0, total: 0, posters: [] };
    g.total++;
    if (m.status === 'watched') g.watched++;
    g.posters.push(m.poster);
    map.set(g.id, g);
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'tr'));
}

/** Kitaplıktaki türler, en çok olandan aza. */
export function libraryGenres(state: AppState, type: 'tv' | 'movie'): string[] {
  const count = new Map<string, number>();
  const items = type === 'tv' ? Object.values(state.shows) : Object.values(state.movies);
  for (const it of items) if (!it.deleted) for (const g of it.genres) count.set(g, (count.get(g) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr')).map(([g]) => g);
}
