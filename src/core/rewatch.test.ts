import { describe, it, expect } from 'vitest';
import { emptyState, upsertShow, markEpisode, isWatched, setMovie, watchedCount } from './store';
import { addRewatch, removeRewatch, rewatchSeason, rewatchShow, playCount, addMoviePlay, removeMoviePlay, moviePlays } from './rewatch';
import { computeStats } from './stats';
import { mergeStates } from './merge';
import { nextEpisode } from './next';
import type { SeasonInfo } from './types';

const seasons: SeasonInfo[] = [
  { season: 0, name: 'Özel', episodes: [{ season: 0, episode: 1, name: '', airDate: '2020-01-01', runtime: 10 }] },
  { season: 1, name: 'S1', episodes: [1, 2].map((e) => ({ season: 1, episode: e, name: '', airDate: '2020-01-01', runtime: 50 })) },
  { season: 2, name: 'S2', episodes: [
    { season: 2, episode: 1, name: '', airDate: '2020-02-01', runtime: 40 },
    { season: 2, episode: 2, name: '', airDate: '2099-01-01', runtime: 40 },
  ] },
];
const meta = { id: 1, name: 'A', poster: null, genres: ['Dram'], status: 'x', avgRuntime: 45, seasons };
const today = '2026-12-12';
const base = () => markEpisode(upsertShow(emptyState(), meta, 10), 1, 1, 1, true, 10);

describe('dizi yeniden izleme', () => {
  it('bölümü bir kez daha izleme sayıyı artırır, geri alma azaltır', () => {
    let s = addRewatch(base(), 1, 1, 1, 20, 'r1');
    s = addRewatch(s, 1, 1, 1, 30, 'r2');
    expect(playCount(s.shows['1'], 1, 1)).toBe(3);
    s = removeRewatch(s, 1, 1, 1, 40);
    expect(playCount(s.shows['1'], 1, 1)).toBe(2);
    expect(isWatched(s.shows['1'], 1, 1)).toBe(true);
  });

  it('izlenmemiş bölümde bir kez daha izleme yapılmaz', () => {
    const s = addRewatch(base(), 1, 1, 2, 20, 'r1');
    expect(playCount(s.shows['1'], 1, 2)).toBe(0);
  });

  it('ilk izlemeyi kaldırmak tüm tekrarları da kaldırır', () => {
    let s = addRewatch(base(), 1, 1, 1, 20, 'r1');
    s = markEpisode(s, 1, 1, 1, false, 30);
    expect(playCount(s.shows['1'], 1, 1)).toBe(0);
  });

  it('tekrarlar ilk tur ilerlemesini ve sıradaki bölümü etkilemez', () => {
    const s = addRewatch(base(), 1, 1, 1, 20, 'r1');
    expect(watchedCount(s.shows['1'])).toBe(1);
    expect(nextEpisode(s.shows['1'], today)).toMatchObject({ season: 1, episode: 2 });
  });

  it('diziyi baştan izleme yalnızca izlenmiş bölümlere tekrar ekler; ilk tur ilerlemesini değiştirmez', () => {
    let s = markEpisode(base(), 1, 0, 1, true, 15);
    s = rewatchShow(s, 1, today, 20, 'r');
    const sh = s.shows['1'];
    expect([playCount(sh, 1, 1), playCount(sh, 1, 2), playCount(sh, 2, 1), playCount(sh, 0, 1)]).toEqual([2, 0, 0, 1]);
    expect(nextEpisode(sh, today)).toMatchObject({ season: 1, episode: 2 });
  });

  it('sezonu bir kez daha izleme yalnızca izlenmiş bölümlere ekler', () => {
    const s = rewatchSeason(base(), 1, 1, today, 20, 'r');
    expect([playCount(s.shows['1'], 1, 1), playCount(s.shows['1'], 1, 2)]).toEqual([2, 0]);
  });

  it('istatistikler tekrarları süreye ve tekrar sayısına ekler', () => {
    const st = computeStats(addRewatch(base(), 1, 1, 1, 20, 'r1'));
    expect(st).toMatchObject({ tvMinutes: 100, episodes: 2, shows: 1, rewatches: 1 });
  });

  it('iki cihazdaki tekrarlar birleşir', () => {
    const a = addRewatch(base(), 1, 1, 1, 20, 'ra');
    const b = addRewatch(base(), 1, 1, 1, 30, 'rb');
    expect(playCount(mergeStates(a, b).shows['1'], 1, 1)).toBe(3);
  });
});

describe('film yeniden izleme', () => {
  const m = { id: 5, title: 'F', poster: null, genres: ['Gerilim'], runtime: 120 };

  it('izlenmemiş filmde ilk izleme olarak işaretler, sonra tekrar ekler', () => {
    let s = addMoviePlay(emptyState(), m, 10, 'p1');
    expect(s.movies['5']).toMatchObject({ status: 'watched', watchedAt: 10 });
    expect(moviePlays(s.movies['5'])).toHaveLength(1);
    s = addMoviePlay(s, m, 20, 'p2');
    s = addMoviePlay(s, m, 30, 'p3');
    expect(moviePlays(s.movies['5']).map((p) => p.at)).toEqual([10, 20, 30]);
    s = removeMoviePlay(s, 5, 'p2', 40);
    expect(moviePlays(s.movies['5']).map((p) => p.at)).toEqual([10, 30]);
  });

  it('istatistik ve birleştirme', () => {
    const w = setMovie(emptyState(), m, 'watched', 10);
    const a = addMoviePlay(w, m, 20, 'pa');
    const b = addMoviePlay(w, m, 30, 'pb');
    const merged = mergeStates(a, b);
    expect(moviePlays(merged.movies['5'])).toHaveLength(3);
    expect(computeStats(merged)).toMatchObject({ movieMinutes: 360, movies: 1, rewatches: 2 });
  });
});

describe('film izlendi kaldırılırsa', () => {
  it('tekrarlar da kalkar, yeniden işaretlenince geri gelmez', async () => {
    const m = { id: 5, title: 'F', poster: null, genres: [], runtime: 120 };
    let s = addMoviePlay(addMoviePlay(emptyState(), m, 10, 'p1'), m, 20, 'p2');
    s = setMovie(s, m, null, 30);
    s = setMovie(s, m, 'watched', 40);
    expect(moviePlays(s.movies['5'])).toHaveLength(1);
  });
});
