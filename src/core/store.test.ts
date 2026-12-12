import { describe, it, expect } from 'vitest';
import { emptyState, upsertShow, markEpisode, markSeason, markUpTo, setMovie, removeShow, createList, addToList, removeFromList, isWatched } from './store';
import type { SeasonInfo } from './types';

const seasons: SeasonInfo[] = [
  { season: 0, name: 'Özel', episodes: [{ season: 0, episode: 1, name: 'x', airDate: '2020-01-01', runtime: 10 }] },
  { season: 1, name: 'Sezon 1', episodes: [1, 2, 3].map((e) => ({ season: 1, episode: e, name: `E${e}`, airDate: '2020-01-0' + e, runtime: 50 })) },
  { season: 2, name: 'Sezon 2', episodes: [1, 2].map((e) => ({ season: 2, episode: e, name: `E${e}`, airDate: '2021-01-0' + e, runtime: null })) },
];
const meta = { id: 7, name: 'Dizi', poster: null, genres: ['Dram'], status: 'Returning Series', avgRuntime: 48, seasons };

describe('store', () => {
  it('bölüm işaretleme ve kaldırma tombstone bırakır', () => {
    let s = upsertShow(emptyState(), meta, 1000);
    s = markEpisode(s, 7, 1, 2, true, 2000);
    expect(isWatched(s.shows['7'], 1, 2)).toBe(true);
    expect(s.shows['7'].watched['1-2'].runtime).toBe(50);
    s = markEpisode(s, 7, 1, 2, false, 3000);
    expect(isWatched(s.shows['7'], 1, 2)).toBe(false);
    expect(s.shows['7'].watched['1-2']).toMatchObject({ deleted: true, at: 3000 });
  });

  it('süresi bilinmeyen bölüm dizinin ortalamasını alır', () => {
    let s = upsertShow(emptyState(), meta, 1000);
    s = markEpisode(s, 7, 2, 1, true, 2000);
    expect(s.shows['7'].watched['2-1'].runtime).toBe(48);
  });

  it('buraya kadar izledim Sezon 0 ı atlar ve öncekileri işaretler', () => {
    let s = upsertShow(emptyState(), meta, 1000);
    s = markUpTo(s, 7, 2, 1, 2000);
    const w = Object.keys(s.shows['7'].watched).sort();
    expect(w).toEqual(['1-1', '1-2', '1-3', '2-1']);
  });

  it('sezonu bitir / geri al', () => {
    let s = upsertShow(emptyState(), meta, 1000);
    s = markSeason(s, 7, 1, true, 2000);
    expect([1, 2, 3].every((e) => isWatched(s.shows['7'], 1, e))).toBe(true);
    s = markSeason(s, 7, 1, false, 3000);
    expect([1, 2, 3].some((e) => isWatched(s.shows['7'], 1, e))).toBe(false);
  });

  it('upsert izleme kaydını korur, dizi silinince tombstone', () => {
    let s = upsertShow(emptyState(), meta, 1000);
    s = markEpisode(s, 7, 1, 1, true, 2000);
    s = upsertShow(s, { ...meta, name: 'Yeni ad' }, 3000);
    expect(s.shows['7'].name).toBe('Yeni ad');
    expect(isWatched(s.shows['7'], 1, 1)).toBe(true);
    s = removeShow(s, 7, 4000);
    expect(s.shows['7'].deleted).toBe(true);
    s = upsertShow(s, meta, 5000);
    expect(s.shows['7'].deleted).toBeFalsy();
  });

  it('film durumu', () => {
    let s = setMovie(emptyState(), { id: 3, title: 'F', poster: null, genres: [], runtime: 0 }, 'watched', 1000);
    expect(s.movies['3']).toMatchObject({ status: 'watched', watchedAt: 1000, runtime: 100 });
    s = setMovie(s, { id: 3, title: 'F', poster: null, genres: [], runtime: 120 }, null, 2000);
    expect(s.movies['3'].deleted).toBe(true);
  });

  it('listeler', () => {
    let s = createList(emptyState(), 'Favoriler', 'l1', 1000);
    s = addToList(s, 'l1', { type: 'tv', id: 7, name: 'Dizi', poster: null }, 2000);
    s = addToList(s, 'l1', { type: 'tv', id: 7, name: 'Dizi', poster: null }, 2100);
    expect(s.lists.l1.items).toHaveLength(1);
    s = removeFromList(s, 'l1', 'tv', 7, 3000);
    expect(s.lists.l1.items).toHaveLength(0);
  });
});
