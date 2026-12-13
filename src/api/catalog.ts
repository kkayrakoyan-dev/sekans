import { byKeyword, collection, collectionId, discover, keywordId, type SearchResult } from './tmdb';

/* ---------- Kategoriler (TMDB tür kimlikleri ya da etiketler) ---------- */
type Src = { genres: string } | { keyword: string };
export interface Category { key: string; label: string; tv?: Src; movie?: Src }

export const CATEGORIES: Category[] = [
  { key: 'aksiyon', label: 'Aksiyon', movie: { genres: '28' }, tv: { genres: '10759' } },
  { key: 'komedi', label: 'Komedi', movie: { genres: '35' }, tv: { genres: '35' } },
  { key: 'sitcom', label: 'Sitcom', tv: { keyword: 'sitcom' } },
  { key: 'dram', label: 'Dram', movie: { genres: '18' }, tv: { genres: '18' } },
  { key: 'bilim-kurgu', label: 'Bilim kurgu', movie: { genres: '878' }, tv: { genres: '10765' } },
  { key: 'korku', label: 'Korku', movie: { genres: '27' } },
  { key: 'gerilim', label: 'Gerilim & gizem', movie: { genres: '53' }, tv: { genres: '9648' } },
  { key: 'suc', label: 'Suç', movie: { genres: '80' }, tv: { genres: '80' } },
  { key: 'fantastik', label: 'Fantastik', movie: { genres: '14' }, tv: { genres: '10765' } },
  { key: 'romantik', label: 'Romantik', movie: { genres: '10749' } },
  { key: 'animasyon', label: 'Animasyon', movie: { genres: '16' }, tv: { genres: '16' } },
  { key: 'anime', label: 'Anime', tv: { keyword: 'anime' }, movie: { keyword: 'anime' } },
  { key: 'belgesel', label: 'Belgesel', movie: { genres: '99' }, tv: { genres: '99' } },
];

export async function categoryPage(cat: Category, type: 'tv' | 'movie', page: number) {
  const src = cat[type];
  if (!src) return { items: [] as SearchResult[], more: false };
  const params: Record<string, string | number> = { sort_by: 'popularity.desc', 'vote_count.gte': type === 'movie' ? 200 : 50 };
  if ('genres' in src) params.with_genres = src.genres;
  else {
    const id = await keywordId(src.keyword);
    if (!id) return { items: [], more: false };
    params.with_keywords = id;
  }
  return discover(type, params, page);
}

/* ---------- Evrenler ---------- */
export interface Franchise { key: string; name: string; keywords?: string[]; collections?: string[] }

export const FRANCHISES: Franchise[] = [
  { key: 'marvel', name: 'Marvel Sinematik Evreni', keywords: ['marvel cinematic universe (mcu)'] },
  { key: 'dc', name: 'DC Evreni', keywords: ['dc extended universe (dceu)'] },
  { key: 'star-wars', name: 'Star Wars', collections: ['Star Wars'] },
  { key: 'wizarding-world', name: 'Wizarding World', collections: ['Harry Potter', 'Fantastic Beasts'] },
];

/** Evrenin film ve dizilerini çıkış sırasıyla getirir. Hiçbir kaynak bulunamazsa boş döner. */
export async function franchiseItems(f: Franchise): Promise<SearchResult[]> {
  const lists: SearchResult[][] = [];
  for (const k of f.keywords ?? []) {
    const id = await keywordId(k);
    if (id) lists.push(await byKeyword('movie', id), await byKeyword('tv', id));
  }
  for (const c of f.collections ?? []) {
    const id = await collectionId(c);
    if (id) lists.push((await collection(id)).items);
  }
  const seen = new Set<string>();
  return lists.flat()
    .filter((r) => { const k = r.type + r.id; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => (a.year || '9999').localeCompare(b.year || '9999'));
}
