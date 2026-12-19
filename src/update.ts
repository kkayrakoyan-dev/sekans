// Yeni sürüm yayınlandığında telefonun eski sayfada kalmaması için:
// açılışta, uygulamaya her dönüşte ve açıkken birkaç dakikada bir index.html
// önbelleksiz okunur; içindeki betik adı değiştiyse sayfa yeni sürümle yüklenir.
const PAT = /assets\/index-[\w-]+\.js/;

export const BUILD = __BUILD__;

function currentScript(): string | null {
  const el = document.querySelector<HTMLScriptElement>('script[type="module"][src*="assets/index-"]');
  const m = el?.src.match(PAT);
  return m ? m[0] : null;
}

function reloadFresh(tag: string) {
  location.replace(`${location.pathname}?v=${tag}${location.hash}`);
}

let busy = false;
/** true: yeni sürüm bulundu ve yükleniyor; false: zaten güncel; null: kontrol edilemedi. */
export async function checkForUpdate(manual = false): Promise<boolean | null> {
  const cur = currentScript();
  if (!cur || busy) return manual ? null : false;
  busy = true;
  try {
    const res = await fetch(`./index.html?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const latest = (await res.text()).match(PAT)?.[0];
    if (!latest) return null;
    if (latest === cur) return false;
    // Otomatik kontrolde aynı sürüm için ikinci kez yenileme (döngü önlemi); elle denetlemede her zaman yenile.
    if (!manual && sessionStorage.getItem('dt:reloadedFor') === latest) return false;
    sessionStorage.setItem('dt:reloadedFor', latest);
    reloadFresh(latest.replace(/\W/g, '').slice(-10));
    return true;
  } catch {
    return null;
  } finally {
    busy = false;
  }
}

export function forceReload() {
  reloadFresh(String(Date.now()));
}

export function watchForUpdates() {
  const auto = () => { if (document.visibilityState === 'visible') checkForUpdate(); };
  setTimeout(auto, 1500);
  document.addEventListener('visibilitychange', auto);
  window.addEventListener('pageshow', (e) => { if (e.persisted) auto(); });
  window.addEventListener('focus', auto);
  setInterval(auto, 5 * 60 * 1000);
}
