import type { AppState } from '../core/types';

const FILE = 'dizi-takip.json';
const DESC = 'dizi-takip-veri (Dizi & Film Takip uygulamasının yedeği)';
const API = 'https://api.github.com';

const headers = (token: string) => ({
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'Content-Type': 'application/json',
});

async function gh<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(API + path, { ...init, headers: headers(token) });
  if (r.status === 401) throw new Error('GitHub anahtarı geçersiz veya süresi dolmuş.');
  if (r.status === 403 || r.status === 404) throw new Error('GitHub anahtarının "gist" yetkisi yok ya da yedek bulunamadı.');
  if (!r.ok) throw new Error(`GitHub hatası (${r.status})`);
  return r.json();
}

interface GistFile { content?: string; truncated?: boolean; raw_url?: string }
interface Gist { id: string; description: string; files: Record<string, GistFile> }

/** Var olan yedeği bulur, yoksa gizli bir tane oluşturur. */
export async function findOrCreateGist(token: string, initial: AppState): Promise<string> {
  for (let page = 1; page <= 10; page++) {
    const list = await gh<Gist[]>(token, `/gists?per_page=100&page=${page}`);
    const hit = list.find((g) => g.files[FILE]);
    if (hit) return hit.id;
    if (list.length < 100) break;
  }
  const g = await gh<Gist>(token, '/gists', {
    method: 'POST',
    body: JSON.stringify({ description: DESC, public: false, files: { [FILE]: { content: JSON.stringify(initial) } } }),
  });
  return g.id;
}

export async function pullGist(token: string, id: string): Promise<AppState | null> {
  const g = await gh<Gist>(token, `/gists/${id}`);
  const f = g.files[FILE];
  if (!f) return null;
  let text = f.content ?? '';
  if (f.truncated && f.raw_url) text = await (await fetch(f.raw_url)).text();
  if (!text.trim()) return null;
  const data = JSON.parse(text);
  return data && data.version === 1 ? (data as AppState) : null;
}

export async function pushGist(token: string, id: string, state: AppState): Promise<void> {
  await gh(token, `/gists/${id}`, { method: 'PATCH', body: JSON.stringify({ files: { [FILE]: { content: JSON.stringify(state) } } }) });
}
