export interface Settings {
  tmdbKey: string;
  githubToken: string;
  gistId: string;
  proxy: string;
}

const KEY = 'dt:settings';

export function getSettings(): Settings {
  try {
    return { tmdbKey: '', githubToken: '', gistId: '', proxy: '', ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { tmdbKey: '', githubToken: '', gistId: '', proxy: '' };
  }
}

export function saveSettings(patch: Partial<Settings>): Settings {
  const next = { ...getSettings(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* yok */ }
  return next;
}
