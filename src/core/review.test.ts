import { describe, it, expect } from 'vitest';
import { mergeStates } from './merge';
import { emptyState, episodeReview, seasonAverage, setEpisodeReview, upsertShow } from './store';

const meta = { id: 1, name: 'A', poster: null, genres: [], status: 'x', avgRuntime: 50, seasons: [
  { season: 1, name: 'S1', episodes: [1, 2, 3].map((e) => ({ season: 1, episode: e, name: '', airDate: '2020-01-01', runtime: 50 })) },
] };

describe('bölüm puanı ve yorumu', () => {
  it('kaydedilir, boş yorum kırpılır, ikisi de boşsa yok sayılır', () => {
    let s = upsertShow(emptyState(), meta, 1);
    s = setEpisodeReview(s, 1, 1, 2, { rating: 4, note: '  Harika final  ' }, 10);
    expect(episodeReview(s.shows['1'], 1, 2)).toEqual({ rating: 4, note: 'Harika final', at: 10 });
    s = setEpisodeReview(s, 1, 1, 2, { rating: undefined, note: '   ' }, 20);
    expect(episodeReview(s.shows['1'], 1, 2)).toBeUndefined();
  });

  it('sezon ortalaması sadece puanlı bölümlerden hesaplanır', () => {
    let s = upsertShow(emptyState(), meta, 1);
    s = setEpisodeReview(s, 1, 1, 1, { rating: 5 }, 10);
    s = setEpisodeReview(s, 1, 1, 2, { rating: 4 }, 10);
    s = setEpisodeReview(s, 1, 1, 3, { note: 'puansız yorum' }, 10);
    expect(seasonAverage(s.shows['1'], 1)).toEqual({ avg: 4.5, count: 2 });
    expect(seasonAverage(s.shows['1'], 2)).toBeNull();
  });

  it('iki cihazdaki yorumlar bölüm bölüm birleşir, aynı bölümde yenisi kazanır', () => {
    const base = upsertShow(emptyState(), meta, 1);
    const phone = setEpisodeReview(setEpisodeReview(base, 1, 1, 1, { rating: 3 }, 100), 1, 1, 2, { rating: 2 }, 100);
    const pc = setEpisodeReview(base, 1, 1, 2, { rating: 5, note: 'tekrar düşündüm' }, 200);
    const m = mergeStates(phone, pc);
    expect(episodeReview(m.shows['1'], 1, 1)?.rating).toBe(3);
    expect(episodeReview(m.shows['1'], 1, 2)).toEqual({ rating: 5, note: 'tekrar düşündüm', at: 200 });
    expect(mergeStates(pc, phone)).toEqual(m);
  });
});
