import { describe, it, expect } from 'vitest';
import { mergeStates } from './merge';
import { emptyState, upsertShow, markEpisode, setMovie, createList, addToList, isWatched } from './store';

const meta = { id: 1, name: 'A', poster: null, genres: [], status: 'x', avgRuntime: 50, seasons: [
  { season: 1, name: 'S1', episodes: [1, 2, 3].map((e) => ({ season: 1, episode: e, name: '', airDate: '2020-01-01', runtime: 50 })) },
] };

describe('mergeStates', () => {
  it('iki cihazdaki farklı bölüm işaretleri birleşir; kaldırma daha yeniyse kazanır', () => {
    const base = markEpisode(upsertShow(emptyState(), meta, 100), 1, 1, 1, true, 100);
    const phone = markEpisode(base, 1, 1, 2, true, 200);
    const pc = markEpisode(markEpisode(base, 1, 1, 3, true, 300), 1, 1, 1, false, 300);
    const m = mergeStates(phone, pc);
    const sh = m.shows['1'];
    expect([1, 2, 3].map((e) => isWatched(sh, 1, e))).toEqual([false, true, true]);
    expect(mergeStates(pc, phone)).toEqual(m);
  });

  it('film ve listeler updatedAt ile birleşir, tek tarafta olan korunur', () => {
    const a = setMovie(emptyState(), { id: 5, title: 'F', poster: null, genres: [], runtime: 100 }, 'watchlist', 100);
    const b = setMovie(a, { id: 5, title: 'F', poster: null, genres: [], runtime: 100 }, 'watched', 200);
    const c = addToList(createList(emptyState(), 'L', 'l1', 150), 'l1', { type: 'movie', id: 5, name: 'F', poster: null }, 160);
    const m = mergeStates(mergeStates(a, c), b);
    expect(m.movies['5'].status).toBe('watched');
    expect(m.lists.l1.items).toHaveLength(1);
  });

  it('dizinin silinmesi daha yeniyse silinmiş kalır, izleme kayıtları korunur', () => {
    const a = markEpisode(upsertShow(emptyState(), meta, 100), 1, 1, 1, true, 100);
    const b = { ...a, shows: { '1': { ...a.shows['1'], deleted: true, updatedAt: 500 } } };
    const m = mergeStates(a, b);
    expect(m.shows['1'].deleted).toBe(true);
    expect(isWatched(m.shows['1'], 1, 1)).toBe(true);
  });
});
