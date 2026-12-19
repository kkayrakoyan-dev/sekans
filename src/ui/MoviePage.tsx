import { useState } from 'react';
import { img, movieDetails, movieMeta, recommendations } from '../api/tmdb';
import { useApp } from './state';
import { setMovie, setMovieExtras } from '../core/store';
import { formatDuration } from '../core/stats';
import { addMoviePlay, moviePlays, newId, removeMoviePlay } from '../core/rewatch';
import { ErrorBox, Icon, ListPicker, Loading, Poster, Row, Sheet, Stars, fmtDate, useAsync } from './common';
import { CastRow, PeopleLinks } from './People';
import { BackBar, NoteBox } from './ShowPage';

export function MoviePage({ id }: { id: number }) {
  const { state, update, toast } = useApp();
  const res = useAsync(() => movieDetails(id), [id]);
  const [picker, setPicker] = useState(false);
  const [confirmUnwatch, setConfirmUnwatch] = useState(false);
  const tracked = state.movies[id] && !state.movies[id].deleted ? state.movies[id] : undefined;
  const d = res.data;

  if (res.error && !tracked) return <div className="page"><BackBar /><ErrorBox msg={res.error} /></div>;
  if (!d && !tracked) return <div className="page"><BackBar /><Loading /></div>;

  const meta = d ? movieMeta(d) : { id, title: tracked!.title, poster: tracked!.poster, genres: tracked!.genres, runtime: tracked!.runtime };
  const plays = tracked ? moviePlays(tracked) : [];
  // Takipte olmayan bir film puanlanır ya da yorumlanırsa izlendi sayılır.
  const saveExtras = (extras: { rating?: number; note?: string }) => {
    update((s, now) => setMovieExtras(tracked ? s : setMovie(s, meta, 'watched', now), id, extras, now));
    if (!tracked) toast(`${meta.title} izlendi olarak işaretlendi`);
  };
  const set = (st: 'watched' | 'watchlist' | null, msg: string) => { update((s, now) => setMovie(s, meta, st, now)); toast(msg); };

  return (
    <div className="page detail">
      <div className="hero" style={d?.backdrop_path ? { backgroundImage: `url(${img(d.backdrop_path, 'w1280')})` } : undefined}><BackBar /></div>
      <div className="dhead">
        <Poster path={meta.poster} alt={meta.title} size="w500" />
        <div>
          <h1>{meta.title}</h1>
          {d?.tagline && <p className="tagline">{d.tagline}</p>}
          <p className="meta">{d?.release_date ? fmtDate(d.release_date) : ''}{meta.runtime ? ` · ${formatDuration(meta.runtime)}` : ''}</p>
          <PeopleLinks label="Yönetmen" people={d?.credits?.crew?.filter((c) => c.job === 'Director')} />
          <p className="meta">{meta.genres.join(', ')}{d?.vote_average ? ` · TMDB ${d.vote_average.toFixed(1)}` : ''}</p>
        </div>
      </div>

      <div className="actions">
        {tracked?.status === 'watched' ? (
          <>
            <button className="btn on" onClick={() => (plays.length > 1 ? setConfirmUnwatch(true) : set(null, 'İzlendi işareti kaldırıldı'))}><Icon n="check" size={18} /> İzledim</button>
            <button className="btn" onClick={() => { update((s, now) => addMoviePlay(s, meta, now, newId())); toast(`${meta.title} bir kez daha izlendi`); }}><Icon n="sync" size={18} /> Bir kez daha izledim</button>
          </>
        ) : (
          <button className="btn primary" onClick={() => set('watched', `${meta.title} izlendi`)}><Icon n="check" size={18} /> İzledim</button>
        )}
        {tracked?.status !== 'watched' && (tracked?.status === 'watchlist' ? (
          <button className="btn on" onClick={() => set(null, 'İzlenecekler listesinden çıkarıldı')}><Icon n="bookmark" size={16} /> İzlenecek</button>
        ) : (
          <button className="btn" onClick={() => set('watchlist', 'İzlenecekler listesine eklendi')}><Icon n="bookmark" size={16} /> İzleyeceğim</button>
        ))}
        <button className="btn" onClick={() => setPicker(true)}><Icon n="list" size={18} /> Listeye ekle</button>
        {d?.imdb_id && <a className="btn" href={`https://www.imdb.com/title/${d.imdb_id}/`} target="_blank" rel="noreferrer">IMDb</a>}
      </div>

      {plays.length === 1 && <p className="muted">{dt(plays[0].at)} tarihinde izledin.</p>}
      {plays.length > 1 && (
        <section>
          <p className="ok">{plays.length} kez izledin</p>
          <ol className="plays">
            {plays.map((p, i) => (
              <li key={p.id ?? 'ilk'}>
                <span>{i + 1}. izleme · {dt(p.at)}</span>
                {p.id && <button className="iconbtn" aria-label={`${dt(p.at)} tarihli izlemeyi sil`} onClick={() => { update((s, now) => removeMoviePlay(s, id, p.id!, now)); toast('İzleme silindi'); }}><Icon n="x" size={18} /></button>}
              </li>
            ))}
          </ol>
        </section>
      )}
      {d?.belongs_to_collection && (
        <a className="setlink" href={`#/koleksiyon/${d.belongs_to_collection.id}`}>
          <Poster path={d.belongs_to_collection.poster_path} alt="" size="w185" />
          <span><small>Bu film bir serinin parçası</small><b>{d.belongs_to_collection.name}</b></span>
          <Icon n="back" size={18} />
        </a>
      )}
      {d?.overview && <p className="overview">{d.overview}</p>}

      <div className="rate"><span>Puanın</span><Stars value={tracked?.rating} onChange={(v) => saveExtras({ rating: v })} /></div>
      <NoteBox value={tracked?.note} onSave={(note) => saveExtras({ note })} />
      {!tracked && <p className="muted small">Puan ya da yorum verirsen film izlendi olarak işaretlenir.</p>}

      <CastRow cast={d?.credits?.cast} />
      {d && <Row title="Bunları da sevebilirsin" items={recommendations(d, 'movie').slice(0, 15)} />}
      {confirmUnwatch && (
        <Sheet title="İzlendi işareti kaldırılsın mı?" onClose={() => setConfirmUnwatch(false)}>
          <p>Bu filmi {plays.length} kez izlemiş görünüyorsun. İşareti kaldırırsan bütün izlemeler silinir. Sadece birini silmek istiyorsan listedeki × düğmesini kullan.</p>
          <div className="actions">
            <button className="btn danger" onClick={() => { set(null, 'İzlendi işareti kaldırıldı'); setConfirmUnwatch(false); }}>Hepsini kaldır</button>
            <button className="btn" onClick={() => setConfirmUnwatch(false)}>Vazgeç</button>
          </div>
        </Sheet>
      )}
      {picker && <ListPicker item={{ type: 'movie', id, name: meta.title, poster: meta.poster }} onClose={() => setPicker(false)} />}
    </div>
  );
}

const dt = (ms: number) => new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
