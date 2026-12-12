import { describe, it, expect } from 'vitest';
import { computeStats, formatDuration } from './stats';
import { nextEpisode, upcoming } from './next';
import { emptyState, upsertShow, markEpisode, setMovie, removeShow } from './store';
import type { SeasonInfo } from './types';

const seasons: SeasonInfo[] = [
  { season: 0, name: 'Özel', episodes: [{ season: 0, episode: 1, name: 'x', airDate: '2020-01-01', runtime: 10 }] },
  { season: 1, name: 'S1', episodes: [1, 2].map((e) => ({ season: 1, episode: e, name: '', airDate: '2020-01-0' + e, runtime: 60 })) },
  { season: 2, name: 'S2', episodes: [
    { season: 2, episode: 1, name: '', airDate: '2026-12-01', runtime: 40 },
    { season: 2, episode: 2, name: '', airDate: '2026-12-20', runtime: 40 },
    { season: 2, episode: 3, name: '', airDate: null, runtime: null },
  ] },
];
const meta = { id: 1, name: 'A', poster: null, genres: ['Dram', 'Suç'], status: 'x', avgRuntime: 50, seasons };
const jan = Date.UTC(2026, 0, 15), feb = Date.UTC(2026, 1, 15);

describe('stats', () => {
  it('dizi ve film dakikalarını, türleri, aylıkları hesaplar; silinenleri saymaz', () => {
    let s = upsertShow(emptyState(), meta, jan);
    s = markEpisode(s, 1, 1, 1, true, jan);
    s = markEpisode(s, 1, 1, 2, true, feb);
    s = setMovie(s, { id: 9, title: 'F', poster: null, genres: ['Dram'], runtime: 130 }, 'watched', feb);
    s = setMovie(s, { id: 8, title: 'G', poster: null, genres: [], runtime: 90 }, 'watchlist', feb);
    const st = computeStats(s);
    expect(st).toMatchObject({ tvMinutes: 120, movieMinutes: 130, episodes: 2, movies: 1, shows: 1 });
    expect(st.genres[0]).toEqual(['Dram', 3]);
    expect(st.monthly.find((m) => m.month === '2026-02')?.minutes).toBe(190);
    expect(computeStats(removeShow(s, 1, feb)).episodes).toBe(0);
  });

  it('formatDuration', () => {
    expect(formatDuration(0)).toBe('0 dk');
    expect(formatDuration(95)).toBe('1 sa 35 dk');
    expect(formatDuration(60 * 24 * 3 + 120)).toBe('3 gün 2 sa');
    expect(formatDuration(60 * 24 * 40)).toBe('1 ay 10 gün');
  });
});

describe('next', () => {
  it('ilk izlenmemiş, yayınlanmış, normal bölümü verir', () => {
    let s = upsertShow(emptyState(), meta, jan);
    expect(nextEpisode(s.shows['1'], '2026-12-12')).toMatchObject({ season: 1, episode: 1 });
    s = markEpisode(s, 1, 1, 1, true, jan);
    s = markEpisode(s, 1, 1, 2, true, jan);
    expect(nextEpisode(s.shows['1'], '2026-12-12')).toMatchObject({ season: 2, episode: 1 });
    s = markEpisode(s, 1, 2, 1, true, jan);
    expect(nextEpisode(s.shows['1'], '2026-12-12')).toBeNull();
  });

  it('yaklaşan bölümler tarih aralığında', () => {
    const s = upsertShow(emptyState(), meta, jan);
    const u = upcoming(Object.values(s.shows), '2026-12-12', 30);
    expect(u.map((x) => x.episode.episode)).toEqual([2]);
  });
});
