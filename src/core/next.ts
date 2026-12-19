import { EpisodeInfo, TrackedShow } from './types';
import { isWatched } from './store';

const aired = (ep: EpisodeInfo, today: string) => !!ep.airDate && ep.airDate <= today;

export const regularEpisodes = (show: TrackedShow) =>
  show.seasons
    .filter((s) => s.season > 0)
    .sort((a, b) => a.season - b.season)
    .flatMap((s) => [...s.episodes].sort((a, b) => a.episode - b.episode));

/** Yayınlanmış ve izlenmemiş ilk normal bölüm. */
export function nextEpisode(show: TrackedShow, today: string): EpisodeInfo | null {
  return regularEpisodes(show).find((ep) => aired(ep, today) && !isWatched(show, ep.season, ep.episode)) ?? null;
}

/** Yayınlanmış ve henüz izlenmemiş normal bölüm sayısı. */
export function remainingAired(show: TrackedShow, today: string): number {
  return regularEpisodes(show).filter((ep) => aired(ep, today) && !isWatched(show, ep.season, ep.episode)).length;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  return localDay(dt);
}

export const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** today (dahil) ile today+days arasında yayınlanacak bölümler, tarihe göre sıralı. */
export function upcoming(shows: TrackedShow[], today: string, days: number) {
  const end = addDays(today, days);
  const out: { show: TrackedShow; episode: EpisodeInfo }[] = [];
  for (const show of shows) {
    if (show.deleted) continue;
    for (const s of show.seasons) for (const ep of s.episodes) {
      if (ep.airDate && ep.airDate > today && ep.airDate <= end) out.push({ show, episode: ep });
    }
  }
  return out.sort((a, b) => a.episode.airDate!.localeCompare(b.episode.airDate!));
}

/** (s, e) bölümünden önce gelen, yayınlanmış ama izlenmemiş normal bölümler. Özel bölümlerde boş döner. */
export function unwatchedBefore(show: TrackedShow, s: number, e: number, today: string): EpisodeInfo[] {
  if (s === 0) return [];
  return regularEpisodes(show).filter(
    (ep) => (ep.season < s || (ep.season === s && ep.episode < e)) && aired(ep, today) && !isWatched(show, ep.season, ep.episode),
  );
}
