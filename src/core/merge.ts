import { AppState, EpisodeReview, Play, TrackedMovie, TrackedShow } from './types';

type Stamped = { updatedAt: number };

function mergeRecord<T extends Stamped>(a: Record<string, T>, b: Record<string, T>, combine?: (x: T, y: T, winner: T) => T) {
  const out: Record<string, T> = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const cur = out[k];
    if (!cur) { out[k] = v; continue; }
    const winner = v.updatedAt > cur.updatedAt ? v : cur;
    out[k] = combine ? combine(cur, v, winner) : winner;
  }
  return out;
}

function mergeMarks<T extends Play>(a: Record<string, T>, b: Record<string, T>) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const cur = out[k];
    // Eşit zamanda izlendi işareti kazanır (deterministik sonuç için)
    if (!cur || v.at > cur.at || (v.at === cur.at && !v.deleted)) out[k] = v;
  }
  return out;
}

function mergeReviews(a: Record<string, EpisodeReview> = {}, b: Record<string, EpisodeReview> = {}) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) if (!out[k] || v.at > out[k].at) out[k] = v;
  return out;
}

const combineShow = (x: TrackedShow, y: TrackedShow, winner: TrackedShow): TrackedShow => {
  const out: TrackedShow = { ...winner, watched: mergeMarks(x.watched, y.watched) };
  if (x.reviews || y.reviews) out.reviews = mergeReviews(x.reviews, y.reviews);
  return out;
};

const combineMovie = (x: TrackedMovie, y: TrackedMovie, winner: TrackedMovie): TrackedMovie =>
  x.plays || y.plays ? { ...winner, plays: mergeMarks(x.plays ?? {}, y.plays ?? {}) } : winner;

/** İki durumu birleştirir. Her öğede en yeni değişiklik kazanır; bölümler tek tek birleştirilir. */
export function mergeStates(a: AppState, b: AppState): AppState {
  return {
    version: 1,
    shows: mergeRecord(a.shows, b.shows, combineShow),
    movies: mergeRecord(a.movies, b.movies, combineMovie),
    lists: mergeRecord(a.lists, b.lists),
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  };
}
