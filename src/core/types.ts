export interface EpisodeInfo {
  season: number;
  episode: number;
  name: string;
  airDate: string | null; // YYYY-MM-DD
  runtime: number | null;
  overview?: string;
  still?: string | null;
}

export interface SeasonInfo {
  season: number;
  name: string;
  poster?: string | null;
  episodes: EpisodeInfo[];
}

export interface Play {
  at: number;
  deleted?: boolean;
}

export interface WatchMark {
  at: number; // izlenme/değişiklik zamanı (ms)
  runtime: number; // dakika
  deleted?: boolean;
}

/** Bölüme verilen puan (1-5) ve yorum. */
export interface EpisodeReview {
  rating?: number;
  note?: string;
  at: number;
}

export interface TrackedShow {
  id: number;
  name: string;
  poster: string | null;
  backdrop?: string | null;
  genres: string[];
  status: string;
  avgRuntime: number;
  addedAt: number;
  updatedAt: number;
  deleted?: boolean;
  rating?: number;
  note?: string;
  /** Kullanıcı "Yarıda bıraktım" dediyse true. */
  dropped?: boolean;
  watched: Record<string, WatchMark>; // anahtar "s-e"
  /** Bölüm puanları ve yorumları; anahtar "s-e". */
  reviews?: Record<string, EpisodeReview>;
  seasons: SeasonInfo[];
}

export interface TrackedMovie {
  id: number;
  title: string;
  poster: string | null;
  genres: string[];
  runtime: number;
  status: 'watched' | 'watchlist';
  watchedAt?: number;
  /** İlk izlemeden sonraki tekrar izlemeler (anahtar: benzersiz kimlik). */
  plays?: Record<string, Play>;
  /** TMDB serisi; null = serisi yok, undefined = henüz bakılmadı. */
  collection?: CollectionRef | null;
  addedAt: number;
  updatedAt: number;
  deleted?: boolean;
  rating?: number;
  note?: string;
}

export interface CollectionRef {
  id: number;
  name: string;
  poster: string | null;
}

export interface ListItem {
  type: 'tv' | 'movie';
  id: number;
  name: string;
  poster: string | null;
  addedAt: number;
}

export interface UserList {
  id: string;
  name: string;
  items: ListItem[];
  createdAt: number;
  updatedAt: number;
  deleted?: boolean;
}

export interface AppState {
  version: 1;
  shows: Record<string, TrackedShow>;
  movies: Record<string, TrackedMovie>;
  lists: Record<string, UserList>;
  updatedAt: number;
}

export const DEFAULT_TV_RUNTIME = 45;
export const DEFAULT_MOVIE_RUNTIME = 100;

export const epKey = (s: number, e: number) => `${s}-${e}`;
/** Tekrar izlemeler "s-e@kimlik" anahtarıyla saklanır; ilk izleme "s-e". */
export const isRewatchKey = (k: string) => k.includes('@');
