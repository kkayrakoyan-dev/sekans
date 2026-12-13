import { useApp } from './state';
import { localDay, upcoming, addDays } from '../core/next';
import { isWatched } from '../core/store';
import { Poster, epCode, fmtDate } from './common';
import type { EpisodeInfo, TrackedShow } from '../core/types';

export function Calendar() {
  const { state } = useApp();
  const today = localDay();
  const shows = Object.values(state.shows).filter((s) => !s.deleted && !s.dropped);
  const items = upcoming(shows, addDays(today, -1), 91);

  // Son 7 günde yayınlanıp izlenmemiş olanlar
  const recent: { show: TrackedShow; episode: EpisodeInfo }[] = [];
  for (const show of shows) for (const s of show.seasons) for (const ep of s.episodes) {
    if (s.season > 0 && ep.airDate && ep.airDate < today && ep.airDate >= addDays(today, -7) && !isWatched(show, ep.season, ep.episode)) recent.push({ show, episode: ep });
  }

  const groups = new Map<string, typeof items>();
  for (const it of items) groups.set(it.episode.airDate!, [...(groups.get(it.episode.airDate!) ?? []), it]);
  const label = (day: string) => day === today ? 'Bugün' : day === addDays(today, 1) ? 'Yarın' : fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long' });

  const Item = ({ show, episode }: { show: TrackedShow; episode: EpisodeInfo }) => (
    <a className="calitem" href={`#/dizi/${show.id}`}>
      <Poster path={show.poster} alt={show.name} size="w185" />
      <div><b>{show.name}</b><span className="code">{epCode(episode.season, episode.episode)}</span><small>{episode.name}</small></div>
    </a>
  );

  return (
    <div className="page">
      <header className="pagehead"><h1>Takvim</h1></header>
      {!shows.length && <p className="muted">Takip ettiğin dizilerin yeni bölümleri burada görünecek.</p>}
      {shows.length > 0 && !items.length && !recent.length && <p className="muted">Önümüzdeki 3 ayda takip ettiğin dizilerden yeni bölüm görünmüyor.</p>}
      {recent.length > 0 && (
        <section><h2>Bu hafta yayınlandı</h2>{recent.sort((a, b) => b.episode.airDate!.localeCompare(a.episode.airDate!)).map((x) => <Item key={x.show.id + epCode(x.episode.season, x.episode.episode)} {...x} />)}</section>
      )}
      {[...groups].map(([day, list]) => (
        <section key={day} className="calday">
          <h2 className={day === today ? 'today' : ''}>{label(day)}</h2>
          {list.map((x) => <Item key={x.show.id + epCode(x.episode.season, x.episode.episode)} {...x} />)}
        </section>
      ))}
    </div>
  );
}
