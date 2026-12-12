import { AppState, isRewatchKey } from './types';
import { moviePlays } from './rewatch';

export interface Stats {
  tvMinutes: number;
  movieMinutes: number;
  episodes: number;
  movies: number;
  shows: number;
  watchlist: number;
  rewatches: number;
  genres: [string, number][];
  monthly: { month: string; minutes: number }[];
}

const monthOf = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export function computeStats(state: AppState): Stats {
  let tvMinutes = 0, movieMinutes = 0, episodes = 0, movies = 0, shows = 0, watchlist = 0, rewatches = 0;
  const genres = new Map<string, number>();
  const monthly = new Map<string, number>();
  const addGenres = (gs: string[], n: number) => gs.forEach((g) => genres.set(g, (genres.get(g) ?? 0) + n));
  const addMonth = (at: number, min: number) => { const k = monthOf(at); monthly.set(k, (monthly.get(k) ?? 0) + min); };

  for (const sh of Object.values(state.shows)) {
    if (sh.deleted) continue;
    const active = Object.entries(sh.watched).filter(([, m]) => !m.deleted);
    const marks = active.map(([, m]) => m);
    rewatches += active.filter(([k]) => isRewatchKey(k)).length;
    if (marks.length) shows++;
    for (const m of marks) { tvMinutes += m.runtime; episodes++; addMonth(m.at, m.runtime); }
    addGenres(sh.genres, marks.length);
  }
  for (const mv of Object.values(state.movies)) {
    if (mv.deleted) continue;
    if (mv.status === 'watchlist') { watchlist++; continue; }
    const plays = moviePlays(mv);
    movies++; rewatches += plays.length - 1; addGenres(mv.genres, plays.length);
    for (const p of plays) { movieMinutes += mv.runtime; addMonth(p.at, mv.runtime); }
  }
  return {
    tvMinutes, movieMinutes, episodes, movies, shows, watchlist, rewatches,
    genres: [...genres].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]),
    monthly: [...monthly].sort(([a], [b]) => a.localeCompare(b)).map(([month, minutes]) => ({ month, minutes })),
  };
}

export function formatDuration(min: number): string {
  min = Math.round(min);
  if (min < 60) return `${min} dk`;
  const months = Math.floor(min / (60 * 24 * 30));
  const days = Math.floor((min % (60 * 24 * 30)) / (60 * 24));
  const hours = Math.floor((min % (60 * 24)) / 60);
  const mins = min % 60;
  if (months) return days ? `${months} ay ${days} gün` : `${months} ay`;
  if (days) return hours ? `${days} gün ${hours} sa` : `${days} gün`;
  return mins ? `${hours} sa ${mins} dk` : `${hours} sa`;
}

/** Ay/gün/saat parçaları (profil sayacı için). */
export function splitDuration(min: number) {
  const m = Math.floor(min);
  return { months: Math.floor(m / 43200), days: Math.floor((m % 43200) / 1440), hours: Math.floor((m % 1440) / 60) };
}
