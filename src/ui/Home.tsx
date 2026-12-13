import { useMemo } from 'react';
import { useApp } from './state';
import { nextEpisode, remainingAired, upcoming, localDay } from '../core/next';
import { markEpisode, watchedCount } from '../core/store';
import { img } from '../api/tmdb';
import { Icon, Poster, epCode, fmtDate } from './common';
import { getSettings } from '../settings';

export function Home() {
  const { state, update, toast } = useApp();
  const today = localDay();
  const shows = Object.values(state.shows).filter((s) => !s.deleted && !s.dropped);
  const anyShows = Object.values(state.shows).some((s) => !s.deleted);

  const queue = useMemo(() => shows
    .map((show) => ({ show, ep: nextEpisode(show, today), left: remainingAired(show, today) }))
    .filter((x) => x.ep)
    .sort((a, b) => {
      // En son izlenen dizi en üstte
      const last = (s: typeof a.show) => Math.max(s.addedAt, ...Object.values(s.watched).map((m) => m.at));
      return last(b.show) - last(a.show);
    }), [shows, today]);

  const notStarted = queue.filter((q) => watchedCount(q.show) === 0);
  const watching = queue.filter((q) => watchedCount(q.show) > 0);
  const soon = upcoming(shows, today, 14).slice(0, 8);
  const watchlist = Object.values(state.movies).filter((m) => !m.deleted && m.status === 'watchlist').sort((a, b) => b.addedAt - a.addedAt);
  const noKey = !getSettings().tmdbKey && !getSettings().proxy;

  const Ep = ({ q }: { q: (typeof queue)[number] }) => (
    <div className="next">
      <a href={`#/dizi/${q.show.id}`} className="nextart">
        {q.show.backdrop ? <img src={img(q.show.backdrop, 'w780')} alt="" loading="lazy" /> : <Poster path={q.show.poster} alt={q.show.name} />}
      </a>
      <div className="nextinfo">
        <a href={`#/dizi/${q.show.id}`}><b>{q.show.name}</b></a>
        <span className="code">{epCode(q.ep!.season, q.ep!.episode)}</span>
        <small>{q.ep!.name || `${q.ep!.episode}. Bölüm`}</small>
        {q.left > 1 && <small className="muted">+{q.left - 1} bölüm daha</small>}
      </div>
      <button className="checkbtn" aria-label={`${q.show.name} ${epCode(q.ep!.season, q.ep!.episode)} izlendi`}
        onClick={() => { update((s, now) => markEpisode(s, q.show.id, q.ep!.season, q.ep!.episode, true, now)); toast(`${q.show.name} ${epCode(q.ep!.season, q.ep!.episode)} izlendi`); }}>
        <Icon n="check" size={26} />
      </button>
    </div>
  );

  return (
    <div className="page">
      <header className="pagehead"><h1>İzle</h1><a className="iconbtn" href="#/ayarlar" aria-label="Ayarlar"><Icon n="gear" /></a></header>

      {noKey && (
        <div className="welcome">
          <h2>Hoş geldin</h2>
          <p>Başlamak için ücretsiz TMDB anahtarını eklemen gerekiyor. Dizi ve film bilgileri, afişler ve bölümler oradan geliyor.</p>
          <a className="btn primary" href="#/ayarlar">Kurulumu yap</a>
        </div>
      )}

      {!noKey && !anyShows && !watchlist.length && (
        <div className="welcome">
          <h2>Listen boş</h2>
          <p>İzlediğin dizileri ve filmleri ekleyerek başla. Bölümleri tek tek işaretledikçe istatistiklerin burada birikir.</p>
          <a className="btn primary" href="#/kesfet">Dizi veya film ara</a>
        </div>
      )}

      {watching.length > 0 && <section><h2>Sıradaki bölümler</h2><div className="nextlist">{watching.map((q) => <Ep key={q.show.id} q={q} />)}</div></section>}
      {notStarted.length > 0 && <section><h2>Henüz başlamadıkların</h2><div className="nextlist">{notStarted.map((q) => <Ep key={q.show.id} q={q} />)}</div></section>}

      {soon.length > 0 && (
        <section>
          <div className="rowhead"><h2>Yakında</h2><a href="#/takvim">Takvim</a></div>
          <div className="soon">
            {soon.map(({ show, episode }) => (
              <a key={show.id + epCode(episode.season, episode.episode)} href={`#/dizi/${show.id}`} className="soonitem">
                <span className="date">{fmtDate(episode.airDate, { day: 'numeric', month: 'short' })}</span>
                <b>{show.name}</b><small>{epCode(episode.season, episode.episode)}</small>
              </a>
            ))}
          </div>
        </section>
      )}

      {watchlist.length > 0 && (
        <section className="row">
          <div className="rowhead"><h2>İzlenecek filmler</h2><a href="#/listeler">Tümü</a></div>
          <div className="hscroll">
            {watchlist.map((m) => (
              <a key={m.id} className="card" href={`#/film/${m.id}`}><div className="pwrap"><Poster path={m.poster} alt={m.title} /></div><b>{m.title}</b></a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
