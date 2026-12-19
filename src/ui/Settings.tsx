import { BUILD, checkForUpdate, forceReload } from '../update';
import { useRef, useState } from 'react';
import { useApp } from './state';
import { getSettings, saveSettings } from '../settings';
import { mergeStates } from '../core/merge';
import { Icon } from './common';
import { BackBar } from './ShowPage';

export function Settings() {
  const [checking, setChecking] = useState(false);
  const { state, replace, sync, syncNow, toast } = useApp();
  const [s, setS] = useState(getSettings);
  const [tmdb, setTmdb] = useState(s.tmdbKey);
  const [gh, setGh] = useState(s.githubToken);
  const [proxy, setProxy] = useState(s.proxy);
  const [exportText, setExportText] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const saveTmdb = () => { setS(saveSettings({ tmdbKey: tmdb.trim() })); sessionStorage.clear(); toast('TMDB anahtarı kaydedildi'); };
  const saveGh = () => {
    const t = gh.trim();
    setS(saveSettings({ githubToken: t, gistId: t === s.githubToken ? s.gistId : '' }));
    toast(t ? 'GitHub anahtarı kaydedildi, eşitleniyor' : 'Senkron kapatıldı');
    if (t) syncNow();
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `dizi-takip-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importFile = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (data?.version !== 1) throw new Error();
      replace(mergeStates(state, data));
      toast('Yedek içe aktarıldı ve mevcut verilerle birleştirildi');
    } catch {
      toast('Bu dosya geçerli bir yedek değil');
    }
  };

  return (
    <div className="page settings">
      <BackBar />
      <h1>Ayarlar</h1>

      <section className="card2">
        <h2>1. TMDB anahtarı</h2>
        <p>Dizi ve film bilgileri, afişler ve bölümler TMDB’den gelir. Anahtar ücretsizdir:</p>
        <ol>
          <li><a href="https://www.themoviedb.org/signup" target="_blank" rel="noreferrer">themoviedb.org</a> adresinde hesap aç.</li>
          <li>Profil → Ayarlar → <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">API</a> sayfasından kişisel kullanım için anahtar iste.</li>
          <li>“API Okuma Erişim Jetonu”nu (uzun olanı) ya da “API Anahtarı”nı buraya yapıştır.</li>
        </ol>
        <div className="inline">
          <input type="password" value={tmdb} onChange={(e) => setTmdb(e.target.value)} placeholder="TMDB anahtarı" aria-label="TMDB anahtarı" autoComplete="off" />
          <button className="btn primary" onClick={saveTmdb}>Kaydet</button>
        </div>
        {s.tmdbKey && <p className="ok">Anahtar kayıtlı.</p>}
      </section>

      <section className="card2">
        <h2>TMDB’ye ulaşılamıyorsa: aktarıcı</h2>
        <p>Bazı internet sağlayıcıları TMDB’yi engelliyor. Bu durumda TMDB’ye senin yerine bağlanan ücretsiz bir Cloudflare aktarıcısı kurup adresini buraya yazabilirsin (kurulumu depodaki <code>aktarici/BENIOKU.md</code> dosyasında). Aktarıcıya anahtarı kaydettiysen yukarıdaki TMDB anahtarı alanını boş bırakabilirsin.</p>
        <div className="inline">
          <input value={proxy} onChange={(e) => setProxy(e.target.value)} placeholder="https://sekans-aktarici.….workers.dev" aria-label="Aktarıcı adresi" autoComplete="off" inputMode="url" />
          <button className="btn primary" onClick={() => { setS(saveSettings({ proxy: proxy.trim() })); sessionStorage.clear(); toast(proxy.trim() ? 'Aktarıcı kaydedildi' : 'Aktarıcı kaldırıldı'); }}>Kaydet</button>
        </div>
        {s.proxy && <p className="ok">TMDB’ye aktarıcı üzerinden bağlanılıyor.</p>}
      </section>

      <section className="card2">
        <h2>2. Cihazlar arası senkron (GitHub)</h2>
        <p>Verilerin GitHub hesabındaki gizli bir dosyada (Gist) saklanır; telefonda ve bilgisayarda aynı anahtarı girersen her yerde aynı veriyi görürsün.</p>
        <ol>
          <li>GitHub’da <a href="https://github.com/settings/tokens/new?scopes=gist&description=Dizi%20Takip" target="_blank" rel="noreferrer">yeni anahtar sayfasını</a> aç (yalnızca <b>gist</b> yetkisi seçili gelir).</li>
          <li>Süreyi “No expiration” yap, “Generate token”a bas.</li>
          <li>Çıkan <code>ghp_…</code> ile başlayan anahtarı buraya yapıştır.</li>
        </ol>
        <div className="inline">
          <input type="password" value={gh} onChange={(e) => setGh(e.target.value)} placeholder="ghp_…" aria-label="GitHub anahtarı" autoComplete="off" />
          <button className="btn primary" onClick={saveGh}>Kaydet</button>
        </div>
        <p className="syncline">
          <span className={'dot ' + sync.kind} />
          {sync.kind === 'off' && 'Senkron kapalı.'}
          {sync.kind === 'syncing' && 'Eşitleniyor…'}
          {sync.kind === 'ok' && `Eşit${sync.at ? ' · ' + new Date(sync.at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : ''}`}
          {sync.kind === 'error' && sync.message}
        </p>
        {s.githubToken && <button className="btn" onClick={syncNow}><Icon n="sync" size={18} /> Şimdi eşitle</button>}
        <p className="muted small">Anahtarlar yalnızca bu tarayıcıda saklanır, başka hiçbir yere gönderilmez.</p>
      </section>

      <section className="card2">
        <h2>Yedek</h2>
        <p>Tüm verini bir dosyaya indirebilir ya da eski bir yedeği geri yükleyebilirsin. Geri yükleme mevcut verini silmez, birleştirir.</p>
        <div className="actions">
          <button className="btn" onClick={download}>Yedeği indir</button>
          <button className="btn" onClick={() => setExportText(JSON.stringify(state))}>Metin olarak göster</button>
          <button className="btn" onClick={() => file.current?.click()}>Yedekten yükle</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importFile(e.target.files[0])} />
        </div>
        {exportText && <textarea className="export" readOnly value={exportText} onFocus={(e) => e.target.select()} aria-label="Yedek metni" />}
      </section>

      <section className="card2">
        <h2>Sürüm</h2>
        <p>Bu cihazda açık olan sürüm: <b>{BUILD.sha}</b> · {new Date(BUILD.at).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })}</p>
        <div className="actions">
          <button className="btn" disabled={checking} onClick={async () => {
            setChecking(true);
            const r = await checkForUpdate(true);
            setChecking(false);
            if (r === false) toast('Uygulama güncel');
            else if (r === null) { toast('Kontrol edilemedi, sayfa yeniden yükleniyor'); forceReload(); }
          }}>{checking ? 'Denetleniyor…' : 'Güncellemeleri denetle'}</button>
        </div>
      </section>

      <p className="muted small center">Bu ürün TMDB API’sini kullanır ancak TMDB tarafından onaylanmamış veya desteklenmemiştir.</p>
    </div>
  );
}
