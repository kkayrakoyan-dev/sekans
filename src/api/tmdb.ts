import type { CollectionRef, EpisodeInfo, SeasonInfo } from '../core/types';
import type { MovieMeta, ShowMeta } from '../core/store';
import { getSettings } from '../settings';

/** Aktarıcı (proxy) girildiyse TMDB'ye onun üzerinden gidilir; TMDB'nin engellendiği ağlar için. */
const base = () => getSettings().proxy.trim().replace(/\/+$/, '');
const apiRoot = () => (base() || 'https://api.themoviedb.org') + '/3';
const imgRoot = () => (base() || 'https://image.tmdb.org') + '/t/p/';

export const img = (path: string | null | undefined, size: 'w92' | 'w185' | 'w342' | 'w500' | 'w780' | 'w1280' | 'original' = 'w342') =>
  path ? imgRoot() + size + path : '';

export class TmdbError extends Error {}

const mem = new Map<string, unknown>();

async function get<T>(path: string, params: Record<string, string | number> = {}, ttlMin = 60 * 6): Promise<T> {
  const key = getSettings().tmdbKey.trim();
  if (!key && !base()) throw new TmdbError('TMDB anahtarı girilmemiş. Ayarlar sayfasından ekleyebilirsin.');
  const bearer = key.startsWith('eyJ');
  // Anahtar boşsa aktarıcı kendi anahtarını ekler
  const q = new URLSearchParams({ language: 'tr-TR', ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
  if (key && !bearer) q.set('api_key', key);
  const url = `${apiRoot()}${path}?${q}`;
  const ck = 'tmdb:' + path + '?' + q.toString().replace(/api_key=[^&]*/, '');
  if (mem.has(ck)) return mem.get(ck) as T;
  try {
    const c = JSON.parse(sessionStorage.getItem(ck) || 'null');
    if (c && Date.now() - c.t < ttlMin * 60000) { mem.set(ck, c.v); return c.v as T; }
  } catch { /* önbellek yok */ }
  let r: Response;
  try {
    r = await fetch(url, key && bearer ? { headers: { Authorization: `Bearer ${key}` } } : undefined);
  } catch {
    throw new TmdbError(base() ? 'Aktarıcıya bağlanılamadı. Ayarlardaki aktarıcı adresini kontrol et.' : 'TMDB’ye bağlanılamadı. İnternet bağlantını kontrol et; TMDB ağında engelliyse Ayarlar’dan bir aktarıcı adresi ekleyebilirsin.');
  }
  if (r.status === 401) throw new TmdbError('TMDB anahtarı geçersiz. Ayarlar sayfasından kontrol et.');
  if (!r.ok) throw new TmdbError(`TMDB hatası (${r.status})`);
  const v = await r.json();
  mem.set(ck, v);
  try { sessionStorage.setItem(ck, JSON.stringify({ t: Date.now(), v })); } catch { /* dolu */ }
  return v as T;
}

export interface SearchResult {
  type: 'tv' | 'movie';
  id: number;
  title: string;
  original: string;
  poster: string | null;
  backdrop: string | null;
  year: string;
  overview: string;
  vote: number;
}

interface RawItem {
  id: number; media_type?: string; title?: string; name?: string; original_title?: string; original_name?: string;
  poster_path: string | null; backdrop_path: string | null; release_date?: string; first_air_date?: string;
  overview: string; vote_average: number;
}

const toResult = (r: RawItem, type?: 'tv' | 'movie'): SearchResult => {
  const t = (type ?? r.media_type) as 'tv' | 'movie';
  return {
    type: t,
    id: r.id,
    title: r.title || r.name || r.original_title || r.original_name || '',
    original: r.original_title || r.original_name || '',
    poster: r.poster_path,
    backdrop: r.backdrop_path,
    year: (r.release_date || r.first_air_date || '').slice(0, 4),
    overview: r.overview,
    vote: r.vote_average,
  };
};

export async function search(query: string): Promise<SearchResult[]> {
  const d = await get<{ results: RawItem[] }>('/search/multi', { query, include_adult: 'false' }, 30);
  return d.results.filter((r) => r.media_type === 'tv' || r.media_type === 'movie').map((r) => toResult(r));
}

export async function trending(type: 'tv' | 'movie', window: 'day' | 'week' = 'week'): Promise<SearchResult[]> {
  const d = await get<{ results: RawItem[] }>(`/trending/${type}/${window}`);
  return d.results.map((r) => toResult(r, type));
}

export async function popular(type: 'tv' | 'movie'): Promise<SearchResult[]> {
  const d = await get<{ results: RawItem[] }>(`/${type}/popular`);
  return d.results.map((r) => toResult(r, type));
}

export async function topRated(type: 'tv' | 'movie'): Promise<SearchResult[]> {
  const d = await get<{ results: RawItem[] }>(`/${type}/top_rated`);
  return d.results.map((r) => toResult(r, type));
}

export interface TvDetails {
  id: number; name: string; original_name: string; overview: string; poster_path: string | null; backdrop_path: string | null;
  first_air_date: string; status: string; genres: { name: string }[]; episode_run_time: number[];
  number_of_seasons: number; number_of_episodes: number; vote_average: number; tagline?: string;
  networks: { name: string }[];
  seasons: { season_number: number; name: string; episode_count: number; poster_path: string | null; air_date: string | null }[];
  last_episode_to_air?: { runtime: number | null } | null;
  external_ids?: { imdb_id?: string | null };
  credits?: { cast: Cast[] };
  recommendations?: { results: RawItem[] };
}

export interface Cast { name: string; character: string; profile_path: string | null }

export interface MovieDetails {
  id: number; title: string; original_title: string; overview: string; poster_path: string | null; backdrop_path: string | null;
  release_date: string; runtime: number | null; genres: { name: string }[]; vote_average: number; tagline?: string;
  imdb_id?: string | null; credits?: { cast: Cast[] }; recommendations?: { results: RawItem[] };
  belongs_to_collection?: { id: number; name: string; poster_path: string | null } | null;
}

export const tvDetails = (id: number) => get<TvDetails>(`/tv/${id}`, { append_to_response: 'external_ids,credits,recommendations' }, 60);
export const movieDetails = (id: number) => get<MovieDetails>(`/movie/${id}`, { append_to_response: 'credits,recommendations' }, 60 * 24);
export const recommendations = (d: { recommendations?: { results: RawItem[] } }, type: 'tv' | 'movie') =>
  (d.recommendations?.results ?? []).map((r) => toResult(r, type));

interface RawSeason { season_number: number; name: string; poster_path: string | null; episodes: {
  season_number: number; episode_number: number; name: string; air_date: string | null; runtime: number | null; overview: string; still_path: string | null;
}[] }

export async function season(id: number, n: number): Promise<SeasonInfo> {
  const d = await get<RawSeason>(`/tv/${id}/season/${n}`, {}, 60);
  return {
    season: d.season_number,
    name: d.name,
    poster: d.poster_path,
    episodes: d.episodes.map<EpisodeInfo>((e) => ({
      season: e.season_number, episode: e.episode_number, name: e.name, airDate: e.air_date || null,
      runtime: e.runtime, overview: e.overview, still: e.still_path,
    })),
  };
}

/** Dizinin takip için gereken tüm bilgisini (bütün sezonlar dahil) getirir. */
export async function fetchShowMeta(id: number): Promise<{ meta: ShowMeta; details: TvDetails }> {
  const d = await tvDetails(id);
  const seasons = await Promise.all(d.seasons.map((s) => season(id, s.season_number)));
  const runtimes = seasons.flatMap((s) => s.episodes.map((e) => e.runtime ?? 0)).filter((r) => r > 0);
  const avg = runtimes.length
    ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length)
    : d.episode_run_time?.[0] || d.last_episode_to_air?.runtime || 0;
  return {
    details: d,
    meta: {
      id: d.id,
      name: d.name || d.original_name,
      poster: d.poster_path,
      backdrop: d.backdrop_path,
      genres: d.genres.map((g) => g.name),
      status: d.status,
      avgRuntime: avg,
      // Senkron dosyası küçük kalsın diye özet ve görseller saklanmaz
      seasons: seasons.map((s) => ({ season: s.season, name: s.name, episodes: s.episodes.map(({ overview, still, ...e }) => e) })),
    },
  };
}

export const collectionOf = (d: MovieDetails): CollectionRef | null =>
  d.belongs_to_collection ? { id: d.belongs_to_collection.id, name: d.belongs_to_collection.name, poster: d.belongs_to_collection.poster_path } : null;

export const movieMeta = (d: MovieDetails): MovieMeta => ({
  id: d.id, title: d.title || d.original_title, poster: d.poster_path, genres: d.genres.map((g) => g.name), runtime: d.runtime ?? 0,
  collection: collectionOf(d),
});

/* ---------- seriler, evrenler, kategoriler ---------- */

export interface CollectionDetails { id: number; name: string; overview: string; poster_path: string | null; backdrop_path: string | null; parts: RawItem[] }

export async function collection(id: number) {
  const d = await get<CollectionDetails>(`/collection/${id}`, {}, 60 * 24);
  const parts = [...d.parts].sort((a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999')).map((r) => toResult(r, 'movie'));
  return { ...d, items: parts, dates: Object.fromEntries(d.parts.map((p) => [p.id, p.release_date || ''])) };
}

interface Paged { results: RawItem[]; total_pages: number }

export async function discover(type: 'tv' | 'movie', params: Record<string, string | number>, page = 1) {
  const d = await get<Paged>(`/discover/${type}`, { include_adult: 'false', ...params, page }, 60 * 6);
  return { items: d.results.map((r) => toResult(r, type)), more: page < Math.min(d.total_pages, 500) };
}

/** Etiket adından TMDB etiket kimliğini bulur (tam eşleşme öncelikli). */
export async function keywordId(name: string): Promise<number | null> {
  const d = await get<{ results: { id: number; name: string }[] }>('/search/keyword', { query: name, language: 'en-US' }, 60 * 24 * 7);
  const n = name.toLowerCase();
  return (d.results.find((k) => k.name.toLowerCase() === n) ?? d.results.find((k) => k.name.toLowerCase().startsWith(n)))?.id ?? null;
}

/** Seri adından TMDB seri kimliğini bulur. */
export async function collectionId(name: string): Promise<number | null> {
  const d = await get<{ results: { id: number; name: string }[] }>('/search/collection', { query: name, language: 'en-US' }, 60 * 24 * 7);
  const n = name.toLowerCase();
  const hits = d.results.filter((c) => c.name.toLowerCase().startsWith(n)).sort((a, b) => a.name.length - b.name.length);
  return hits[0]?.id ?? null;
}

/** Bir etiketin tüm yapımlarını çıkış sırasıyla getirir (en fazla 3 sayfa). */
export async function byKeyword(type: 'tv' | 'movie', kw: number): Promise<SearchResult[]> {
  const sort = type === 'movie' ? 'primary_release_date.asc' : 'first_air_date.asc';
  const out: SearchResult[] = [];
  for (let p = 1; p <= 3; p++) {
    const r = await discover(type, { with_keywords: kw, sort_by: sort }, p);
    out.push(...r.items);
    if (!r.more) break;
  }
  return out;
}

export const statusTr: Record<string, string> = {
  'Returning Series': 'Devam ediyor', Ended: 'Bitti', Canceled: 'İptal edildi', 'In Production': 'Yapımda', Planned: 'Planlandı', Pilot: 'Pilot',
};
