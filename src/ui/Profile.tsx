import { useMemo } from 'react';
import { useApp } from './state';
import { computeStats, splitDuration } from '../core/stats';
import { Icon, Poster } from './common';

const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function Big({ label, min, icon }: { label: string; min: number; icon: string }) {
  const { months, days, hours } = splitDuration(min);
  return (
    <div className="big">
      <span className="bl"><Icon n={icon} size={18} /> {label}</span>
      <div className="bn">
        <span><b>{months}</b><small>ay</small></span>
        <span><b>{days}</b><small>gün</small></span>
        <span><b>{hours}</b><small>saat</small></span>
      </div>
      <span className="muted">Toplam {Math.floor(min / 60).toLocaleString('tr-TR')} saat {Math.round(min % 60)} dk</span>
    </div>
  );
}

export function Profile() {
  const { state, sync } = useApp();
  const st = useMemo(() => computeStats(state), [state]);

  const last12 = useMemo(() => {
    const out: { key: string; label: string; minutes: number }[] = [];
    const d = new Date();
    for (let i = 11; i >= 0; i--) {
      const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
      const key = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`;
      out.push({ key, label: MONTHS[x.getMonth()], minutes: st.monthly.find((m) => m.month === key)?.minutes ?? 0 });
    }
    return out;
  }, [st]);
  const maxM = Math.max(1, ...last12.map((m) => m.minutes));
  const topG = st.genres.slice(0, 8);
  const maxG = Math.max(1, ...topG.map((g) => g[1]));

  const favs = [
    ...Object.values(state.shows).filter((s) => !s.deleted && (s.rating ?? 0) >= 4).map((s) => ({ type: 'dizi', id: s.id, name: s.name, poster: s.poster, r: s.rating! })),
    ...Object.values(state.movies).filter((m) => !m.deleted && (m.rating ?? 0) >= 4).map((m) => ({ type: 'film', id: m.id, name: m.title, poster: m.poster, r: m.rating! })),
  ].sort((a, b) => b.r - a.r).slice(0, 20);

  return (
    <div className="page">
      <header className="pagehead">
        <h1>Profilim</h1>
        <a className="iconbtn" href="#/ayarlar" aria-label="Ayarlar"><Icon n="gear" /></a>
      </header>
      <p className="syncline">
        <span className={'dot ' + sync.kind} />
        {sync.kind === 'off' ? 'Senkron kapalı, veriler yalnızca bu cihazda' : sync.kind === 'error' ? 'Senkron hatası, ayrıntı için ayarlara bak' : sync.kind === 'syncing' ? 'Eşitleniyor…' : 'Tüm cihazlarla eşit'}
      </p>

      <div className="bigs">
        <Big label="Dizi izleme süren" min={st.tvMinutes} icon="tv" />
        <Big label="Film izleme süren" min={st.movieMinutes} icon="film" />
      </div>

      <div className="nums">
        <div><b>{st.episodes.toLocaleString('tr-TR')}</b><small>bölüm</small></div>
        <div><b>{st.shows}</b><small>dizi</small></div>
        <div><b>{st.movies}</b><small>film</small></div>
        <div><b>{st.rewatches}</b><small>tekrar</small></div>
        <div><b>{st.watchlist}</b><small>izlenecek</small></div>
      </div>

      <section>
        <h2>Son 12 ay</h2>
        <div className="months" role="img" aria-label="Aylara göre izleme saatleri">
          {last12.map((m) => (
            <div key={m.key} className="mcol" title={`${Math.round(m.minutes / 60)} saat`}>
              <span className="mval">{m.minutes >= 60 ? Math.round(m.minutes / 60) : ''}</span>
              <div className="mbar"><span style={{ height: (m.minutes / maxM) * 100 + '%' }} /></div>
              <small>{m.label}</small>
            </div>
          ))}
        </div>
        <p className="muted small">Çubukların üstündeki sayılar saat.</p>
      </section>

      {topG.length > 0 && (
        <section>
          <h2>En çok izlediğin türler</h2>
          <div className="genres">
            {topG.map(([g, n]) => (
              <div key={g} className="grow"><span>{g}</span><div className="gbar"><span style={{ width: (n / maxG) * 100 + '%' }} /></div><small>{n}</small></div>
            ))}
          </div>
        </section>
      )}

      {favs.length > 0 && (
        <section className="row">
          <h2>Favorilerin</h2>
          <div className="hscroll">
            {favs.map((f) => (
              <a key={f.type + f.id} className="card" href={`#/${f.type}/${f.id}`}>
                <div className="pwrap"><Poster path={f.poster} alt={f.name} /><span className="badge">{f.r}<Icon n="star" size={12} /></span></div>
                <b>{f.name}</b>
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
