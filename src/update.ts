// Yeni sürüm yayınlandığında telefonun eski sayfada kalmaması için:
// açılışta ve uygulamaya her dönüşte index.html önbelleksiz okunur,
// içindeki betik adı değiştiyse sayfa yeni sürümle yeniden yüklenir.
const PAT = /assets\/index-[\w-]+\.js/;

function currentScript(): string | null {
  const el = document.querySelector<HTMLScriptElement>('script[type="module"][src*="assets/index-"]');
  const m = el?.src.match(PAT);
  return m ? m[0] : null;
}

async function check() {
  const cur = currentScript();
  if (!cur) return; // geliştirme modu
  try {
    const res = await fetch(`./index.html?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const latest = (await res.text()).match(PAT)?.[0];
    if (!latest || latest === cur) return;
    if (sessionStorage.getItem('dt:reloadedFor') === latest) return; // döngüye girme
    sessionStorage.setItem('dt:reloadedFor', latest);
    const v = latest.replace(/\W/g, '').slice(-10);
    location.replace(`${location.pathname}?v=${v}${location.hash}`);
  } catch { /* çevrimdışı: sorun değil */ }
}

export function watchForUpdates() {
  setTimeout(check, 1500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
}
