import { describe, it, expect } from 'vitest';
import { emptyState, upsertShow, markEpisode, isWatched, setMovie, watchedCount } from './store';
import { finishShow, setDropped, showCategory, activeShows, setMovieCollection, groupCollections, libraryGenres } from './library';
import { mergeStates } from './merge';
import type { SeasonInfo } from './types';

const seasons: SeasonInfo[] = [
  { season: 0, name: 'Özel', episodes: [{ season: 0, episode: 1, name: '', airDate: '2020-01-01', runtime: 10 }] },
  { season: 1, name: 'S1', episodes: [1, 2].map((e) => ({ season: 1, episode: e, name: '', airDate: '2020-01-01', runtime: 50 })) },
  { season: 2, name: 'S2', episodes: [
    { season: 2, episode: 1, name: '', airDate: '2020-02-01', runtime: 40 },
    { season: 2, episode: 2, name: '', airDate: '2099-01-01', runtime: 40 },
  ] },
];
const meta = (id: number, genres = ['Dram']) => ({ id, name: 'D' + id, poster: null, genres, status: 'x', avgRuntime: 45, seasons });
const today = '2026-12-13';

describe('diziyi bitirdim', () => {
  it('yayınlanmış tüm normal bölümleri izlendi yapar; özel ve yayınlanmamışları atlar; takip edilmiyorsa ekler', () => {
    const s = finishShow(emptyState(), meta(1), today, 10);
    const sh = s.shows['1'];
    expect([isWatched(sh, 1, 1), isWatched(sh, 1, 2), isWatched(sh, 2, 1), isWatched(sh, 2, 2), isWatched(sh, 0, 1)]).toEqual([true, true, true, false, false]);
    expect(watchedCount(sh)).toBe(3);
  });
  it('yarıda bırakılmış diziyi bitirince yarıda bırakıldı kalkar', () => {
    let s = setDropped(upsertShow(emptyState(), meta(1), 5), 1, true, 6);
    s = finishShow(s, meta(1), today, 10);
    expect(s.shows['1'].dropped).toBeFalsy();
  });
});

describe('yarıda bıraktım', () => {
  it('kategoriler ve aktif diziler', () => {
    let s = upsertShow(upsertShow(upsertShow(upsertShow(emptyState(), meta(1), 1), meta(2), 1), meta(3), 1), meta(4), 1);
    s = markEpisode(s, 2, 1, 1, true, 2);
    s = finishShow(s, meta(3), today, 2);
    s = markEpisode(s, 4, 1, 1, true, 2);
    s = setDropped(s, 4, true, 3);
    const cats = [1, 2, 3, 4].map((id) => showCategory(s.shows[id], today));
    expect(cats).toEqual(['notstarted', 'watching', 'uptodate', 'dropped']);
    expect(activeShows(s).map((x) => x.id).sort()).toEqual([1, 2, 3]);
    s = setDropped(s, 4, false, 4);
    expect(showCategory(s.shows['4'], today)).toBe('watching');
  });
  it('senkronda en son karar kazanır', () => {
    const base = upsertShow(emptyState(), meta(1), 1);
    const a = setDropped(base, 1, true, 5);
    const b = setDropped(base, 1, false, 9);
    expect(mergeStates(a, b).shows['1'].dropped).toBe(false);
  });
});

describe('koleksiyonlar', () => {
  const mv = (id: number, genres: string[] = []) => ({ id, title: 'F' + id, poster: null, genres, runtime: 100 });
  it('filmleri serilerine ayırır; silinen ve serisi olmayanları atlar', () => {
    let s = setMovie(setMovie(setMovie(setMovie(emptyState(), mv(1), 'watched', 1), mv(2), 'watchlist', 1), mv(3), 'watched', 1), mv(4), 'watched', 1);
    const hp = { id: 1241, name: 'Harry Potter Serisi', poster: null };
    s = setMovieCollection(s, 1, hp);
    s = setMovieCollection(s, 2, hp);
    s = setMovieCollection(s, 3, null);
    const g = groupCollections(s);
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ id: 1241, name: 'Harry Potter Serisi', watched: 1, total: 2 });
    expect(s.movies['3'].collection).toBeNull();
    expect(s.movies['4'].collection).toBeUndefined();
  });
  it('seri bilgisi eklemek değişiklik zamanını ilerletmez (başka cihazdaki düzenlemeyi ezmemek için)', () => {
    const s = setMovie(emptyState(), mv(1), 'watched', 1);
    expect(setMovieCollection(s, 1, null).movies['1'].updatedAt).toBe(1);
  });
});

describe('kitaplıkta türler', () => {
  it('dizi ve filmlerdeki türleri sayıya göre sıralar', () => {
    let s = upsertShow(upsertShow(emptyState(), meta(1, ['Komedi', 'Dram']), 1), meta(2, ['Komedi']), 1);
    s = setMovie(s, { id: 9, title: 'F', poster: null, genres: ['Aksiyon'], runtime: 90 }, 'watched', 1);
    expect(libraryGenres(s, 'tv')).toEqual(['Komedi', 'Dram']);
    expect(libraryGenres(s, 'movie')).toEqual(['Aksiyon']);
  });
});

import { unwatchedBefore } from './next';

describe('önceki izlenmemiş bölümler', () => {
  it('işaretlenen bölümden önceki, yayınlanmış, izlenmemiş normal bölümleri verir', () => {
    let s = upsertShow(emptyState(), meta(1), 1);
    s = markEpisode(s, 1, 1, 1, true, 2);
    const before = unwatchedBefore(s.shows['1'], 2, 1, today).map((e) => `${e.season}-${e.episode}`);
    expect(before).toEqual(['1-2']);
    expect(unwatchedBefore(s.shows['1'], 1, 2, today)).toEqual([]);
    expect(unwatchedBefore(s.shows['1'], 0, 1, today)).toEqual([]);
  });
});
