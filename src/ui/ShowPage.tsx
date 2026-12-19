import { useEffect, useState } from 'react';
import { fetchShowMeta, img, recommendations, season as fetchSeason, statusTr } from '../api/tmdb';
import { useApp } from './state';
import { isWatched, markEpisode, markSeason, markUpTo, removeShow, setShowExtras, upsertShow, watchedCount, episodeReview, seasonAverage, setEpisodeReview } from '../core/store';
import { localDay, nextEpisode, regularEpisodes, unwatchedBefore } from '../core/next';
import { formatDuration } from '../core/stats';
import { finishShow, setDropped } from '../core/library';
import { addRewatch, newId, playCount, removeRewatch, rewatchSeason, rewatchShow } from '../core/rewatch';
import { ErrorBox, Icon, ListPicker, Loading, Poster, Row, Sheet, Stars, epCode, fmtDate, useAsync } from './common';
import { CastRow, PeopleLinks } from './People';
import type { AppState, EpisodeInfo } from '../core/types';

export function ShowPage({ id }: { id: number }) {
  const { state, update, toast } = useApp();
  const res = useAsync(() => fetchShowMeta(id), [id]);
  const tracked = state.shows[id] && !state.shows[id].deleted ? state.shows[id] : undefined;
  const meta = res.data?.meta;
  const d = res.data?.details;
  const today = localDay();
  const [sel, setSel] = useState<number | null>(null);
  const [picker, setPicker] = useState(false);
  const [menu, setMenu] = useState<EpisodeInfo | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [confirmRewatch, setConfirmRewatch] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [more, setMore] = useState(false);
  const [review, setReview] = useState<EpisodeInfo | null>(null);
  const [askPrev, setAskPrev] = useState<{ ep: EpisodeInfo; before: EpisodeInfo[] } | null>(null);

  const seasons = (meta?.seasons ?? tracked?.seasons ?? []).slice().sort((a, b) => (a.season || 999) - (b.season || 999));
  const show = tracked ?? (meta ? { ...meta, addedAt: 0, updatedAt: 0, watched: {} } : undefined);
  const nxt = show ? nextEpisode(show, today) : null;

  useEffect(() => {
    if (sel === null && seasons.length) setSel(nxt?.season ?? seasons.find((s) => s.season > 0)?.season ?? seasons[0].season);
  }, [seasons.length, nxt?.season, sel]);

  // Takip edilen dizinin bölüm listesi güncellendiyse kaydet
  useEffect(() => {
    if (tracked && meta && JSON.stringify(tracked.seasons) !== JSON.stringify(meta.seasons)) update((s, now) => upsertShow(s, meta, now));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta]);

  const seasonData = useAsync(() => (sel === null ? Promise.resolve(null) : fetchSeason(id, sel)), [id, sel]);

  if (res.error && !tracked) return <div className="page"><BackBar /><ErrorBox msg={res.error} /></div>;
  if (!show) return <div className="page"><BackBar /><Loading /></div>;

  const ensure = (fn: (s: AppState, now: number) => AppState) =>
    update((s, now) => fn(s.shows[id] && !s.shows[id].deleted ? s : meta ? upsertShow(s, meta, now) : s, now));

  const all = regularEpisodes(show);
  const airedCount = all.filter((e) => e.airDate && e.airDate <= today).length;
  const done = watchedCount(show);
  const doneRegular = all.filter((e) => isWatched(show, e.season, e.episode)).length;
  const pct = airedCount ? Math.min(100, Math.round((doneRegular / airedCount) * 100)) : 0;
  const minutes = Object.values(show.watched).filter((m) => !m.deleted).reduce((a, m) => a + m.runtime, 0);
  const extraPlays = Object.entries(show.watched).filter(([k, m]) => k.includes('@') && !m.deleted).length;
  const cur = seasons.find((s) => s.season === sel);
  const liveEps = seasonData.data?.season === sel ? seasonData.data.episodes : null;
  const eps = liveEps ?? cur?.episodes ?? [];
  const seasonAired = eps.filter((e) => e.airDate && e.airDate <= today);
  const seasonDone = seasonAired.length > 0 && seasonAired.every((e) => isWatched(show, e.season, e.episode));
  const backdrop = meta?.backdrop ?? tracked?.backdrop;

  return (
    <div className="page detail">
      <div className="hero" style={backdrop ? { backgroundImage: `url(${img(backdrop, 'w1280')})` } : undefined}>
        <BackBar />
      </div>
      <div className="dhead">
        <Poster path={show.poster} alt={show.name} size="w500" />
        <div>
          <h1>{show.name}</h1>
          <p className="meta">
            {d?.first_air_date?.slice(0, 4)}{d && ' · '}{statusTr[show.status] ?? show.status}
            {d?.networks?.[0] && ` · ${d.networks[0].name}`}
          </p>
          <p className="meta">{show.genres.join(', ')}</p>
          <PeopleLinks label="Yaratıcı" people={d?.created_by} />
          {d && <p className="meta">{d.number_of_seasons} sezon · {d.number_of_episodes} bölüm{d.vote_average ? ` · TMDB ${d.vote_average.toFixed(1)}` : ''}</p>}
        </div>
      </div>

      <div className="actions">
        {tracked ? (
          <button className="btn on" onClick={() => setConfirmRemove(true)}><Icon n="check" size={18} /> Takip ediliyor</button>
        ) : (
          <button className="btn primary" disabled={!meta} onClick={() => { ensure((s) => s); toast(`${show.name} takibe alındı`); }}><Icon n="plus" size={18} /> Takip et</button>
        )}
        {meta && airedCount > doneRegular && <button className="btn" onClick={() => setConfirmFinish(true)}><Icon n="check" size={18} /> Bitirdim</button>}
        <button className="btn" onClick={() => setPicker(true)}><Icon n="list" size={18} /> Listeye ekle</button>
        <button className="iconbtn bordered" onClick={() => setMore(true)} aria-label="Diğer seçenekler"><Icon n="dots" /></button>
      </div>
      {tracked?.dropped && (
        <div className="dropped">
          <span>Bu diziyi yarıda bıraktın. Ana ekranda görünmüyor.</span>
          <button className="btn small" onClick={() => { update((s, now) => setDropped(s, id, false, now)); toast('Tekrar izliyorum olarak işaretlendi'); }}>Devam ediyorum</button>
        </div>
      )}

      {(tracked || done > 0) && (
        <div className="progress">
          <div className="pbar"><span style={{ width: pct + '%' }} /></div>
          <div className="pnums"><span><b>{doneRegular}</b> / {airedCount} bölüm</span><span>{formatDuration(minutes)} izlendi{extraPlays > 0 ? ` · ${extraPlays} tekrar dahil` : ''}</span></div>
          {nxt && <p className="muted">Sıradaki: <b>{epCode(nxt.season, nxt.episode)}</b> {nxt.name}</p>}
          {!nxt && airedCount > 0 && doneRegular >= airedCount && <p className="ok">Yayınlanan tüm bölümleri izledin.</p>}
        </div>
      )}

      {d?.overview && <p className="overview">{d.overview}</p>}

      {tracked && (
        <div className="rate">
          <span>Puanın</span>
          <Stars value={tracked.rating} onChange={(v) => update((s, now) => setShowExtras(s, id, { rating: v }, now))} />
        </div>
      )}
      {tracked && <NoteBox value={tracked.note} onSave={(note) => update((s, now) => setShowExtras(s, id, { note }, now))} />}

      <section>
        <div className="tabs scroll" role="tablist">
          {seasons.map((s) => (
            <button key={s.season} role="tab" aria-selected={sel === s.season} className={sel === s.season ? 'tab on' : 'tab'} onClick={() => setSel(s.season)}>
              {s.season === 0 ? 'Özel' : `Sezon ${s.season}`}
            </button>
          ))}
        </div>
        {cur && (
          <div className="seasonbar">
            <span>{eps.filter((e) => isWatched(show, e.season, e.episode)).length} / {eps.length} izlendi{(() => { const a = seasonAverage(show, cur.season); return a ? <span className="avg" title={`${a.count} bölüm puanladın`}> · <Icon n="star" size={14} /> {a.avg.toFixed(1).replace('.', ',')}</span> : null; })()}</span>
            {seasonAired.length > 0 && (
              <span className="sbtns">
                {seasonDone && (
                  <button className="btn small" onClick={() => {
                    ensure((s, now) => rewatchSeason(s, id, cur.season, today, now, newId()));
                    toast(`${cur.season === 0 ? 'Özel bölümler' : `Sezon ${cur.season}`} bir kez daha izlendi`);
                  }}><Icon n="sync" size={16} /> Bir kez daha</button>
                )}
                <button className="btn small" onClick={() => {
                  ensure((s, now) => markSeason(s, id, cur.season, !seasonDone, now));
                  toast(seasonDone ? 'Sezon işaretleri kaldırıldı' : `${cur.season === 0 ? 'Özel bölümler' : `Sezon ${cur.season}`} izlendi`);
                }}>{seasonDone ? 'İşaretleri kaldır' : 'Sezonu izledim'}</button>
              </span>
            )}
          </div>
        )}
        <ol className="eps">
          {eps.map((ep) => {
            const w = isWatched(show, ep.season, ep.episode);
            const plays = playCount(show, ep.season, ep.episode);
            const aired = !!ep.airDate && ep.airDate <= today;
            const rv = episodeReview(show, ep.season, ep.episode);
            return (
              <li key={ep.episode} className={w ? 'ep done' : 'ep'}>
                {ep.still ? <img className="still" src={img(ep.still, 'w185')} alt="" loading="lazy" /> : <div className="still ph" />}
                <div className="epinfo">
                  <span className="code">{epCode(ep.season, ep.episode)}{plays > 1 && <span className="times" title={`${plays} kez izlendi`}>×{plays}</span>}</span>
                  <b>{ep.name || `${ep.episode}. Bölüm`}</b>
                  <small>{fmtDate(ep.airDate)}{ep.runtime ? ` · ${ep.runtime} dk` : ''}</small>
                  {ep.overview && <p>{ep.overview}</p>}
                  {rv && (
                    <button className="myreview" onClick={() => setReview(ep)} aria-label="Puanını ve yorumunu düzenle">
                      {rv.rating && <span className="mystars" aria-label={`${rv.rating} yıldız`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= rv.rating! ? 'on' : ''}><Icon n="star" size={13} /></i>)}</span>}
                      {rv.note && <q>{rv.note}</q>}
                    </button>
                  )}
                </div>
                <div className="epbtns">
                  <button className={w ? 'checkbtn on' : 'checkbtn'} disabled={!aired && !w} aria-pressed={w}
                    aria-label={`${epCode(ep.season, ep.episode)} ${w ? 'izlenmedi yap' : 'izlendi yap'}`}
                    title={aired ? '' : 'Henüz yayınlanmadı'}
                    onClick={() => {
                      const before = w ? [] : unwatchedBefore(show, ep.season, ep.episode, today);
                      if (before.length) setAskPrev({ ep, before });
                      else ensure((s, now) => markEpisode(s, id, ep.season, ep.episode, !w, now));
                    }}>
                    <Icon n="check" size={22} />
                  </button>
                  {aired && (ep.season > 0 || w) && <button className="iconbtn" aria-label="Diğer seçenekler" onClick={() => setMenu(ep)}><Icon n="dots" size={20} /></button>}
                </div>
              </li>
            );
          })}
        </ol>
        {seasonData.loading && !eps.length && <Loading />}
      </section>

      <CastRow cast={d?.credits?.cast} />
      {d && <Row title="Bunları da sevebilirsin" items={recommendations(d, 'tv').slice(0, 15)} />}

      {picker && <ListPicker item={{ type: 'tv', id, name: show.name, poster: show.poster }} onClose={() => setPicker(false)} />}
      {menu && (
        <Sheet title={`${epCode(menu.season, menu.episode)} · ${menu.name}`} onClose={() => setMenu(null)}>
          <div className="picklist">
            <button className="pick" onClick={() => { setReview(menu); setMenu(null); }}>
              <span>{episodeReview(show, menu.season, menu.episode) ? 'Puanını ve yorumunu düzenle' : 'Puanla ve yorum yap'}</span>
              <small>{isWatched(show, menu.season, menu.episode) ? '5 üzerinden puan ve kısa bir yorum' : 'Bölüm izlendi olarak da işaretlenir'}</small>
            </button>
            {isWatched(show, menu.season, menu.episode) && (
              <button className="pick" onClick={() => {
                update((s, now) => addRewatch(s, id, menu.season, menu.episode, now, newId()));
                toast(`${epCode(menu.season, menu.episode)} bir kez daha izlendi`);
                setMenu(null);
              }}><span>Bu bölümü bir kez daha izledim</span><small>Şu an {playCount(show, menu.season, menu.episode)} kez izlenmiş</small></button>
            )}
            {playCount(show, menu.season, menu.episode) > 1 && (
              <button className="pick" onClick={() => {
                update((s, now) => removeRewatch(s, id, menu.season, menu.episode, now));
                toast('Son tekrar izleme geri alındı');
                setMenu(null);
              }}><span>Son tekrar izlemeyi geri al</span><small>Yanlışlıkla eklediysen</small></button>
            )}
            {menu.season > 0 && (
              <button className="pick" onClick={() => {
                ensure((s, now) => markUpTo(s, id, menu.season, menu.episode, now));
                toast(`${epCode(menu.season, menu.episode)} dahil öncesi izlendi`);
                setMenu(null);
              }}><span>Buraya kadar izledim</span><small>Bu bölüm ve öncesindeki tüm bölümler</small></button>
            )}
          </div>
        </Sheet>
      )}
      {review && (
        <ReviewSheet title={`${epCode(review.season, review.episode)} · ${review.name || `${review.episode}. Bölüm`}`}
          initial={episodeReview(show, review.season, review.episode)}
          onClose={() => setReview(null)}
          onSave={(r) => {
            const wasWatched = isWatched(show, review.season, review.episode);
            ensure((s, now) => {
              const next = setEpisodeReview(s, id, review.season, review.episode, r, now);
              return wasWatched || (!r.rating && !r.note) ? next : markEpisode(next, id, review.season, review.episode, true, now);
            });
            toast(!r.rating && !r.note ? 'Puan ve yorum silindi' : wasWatched ? 'Kaydedildi' : 'Kaydedildi, bölüm izlendi olarak işaretlendi');
            setReview(null);
          }} />
      )}
      {askPrev && (
        <Sheet title="Öncekiler de izlendi mi?" onClose={() => setAskPrev(null)}>
          <p>
            {epCode(askPrev.ep.season, askPrev.ep.episode)} bölümünden önce izlenmemiş <b>{askPrev.before.length} bölüm</b> var
            {askPrev.before.length > 1
              ? ` (${epCode(askPrev.before[0].season, askPrev.before[0].episode)} – ${epCode(askPrev.before[askPrev.before.length - 1].season, askPrev.before[askPrev.before.length - 1].episode)})`
              : ` (${epCode(askPrev.before[0].season, askPrev.before[0].episode)})`}. Onları da izlendi olarak işaretleyeyim mi?
          </p>
          <div className="actions">
            <button className="btn primary" onClick={() => {
              const { ep } = askPrev;
              ensure((s, now) => markUpTo(s, id, ep.season, ep.episode, now));
              toast(`${epCode(ep.season, ep.episode)} ve öncekiler izlendi`);
              setAskPrev(null);
            }}>Evet, öncekiler de</button>
            <button className="btn" onClick={() => {
              const { ep } = askPrev;
              ensure((s, now) => markEpisode(s, id, ep.season, ep.episode, true, now));
              setAskPrev(null);
            }}>Hayır, sadece bu bölüm</button>
          </div>
        </Sheet>
      )}
      {more && (
        <Sheet title={show.name} onClose={() => setMore(false)}>
          <div className="picklist">
            {tracked && !tracked.dropped && (
              <button className="pick" onClick={() => { update((s, now) => setDropped(s, id, true, now)); setMore(false); toast('Yarıda bıraktıklarına taşındı'); }}>
                <span>Yarıda bıraktım</span><small>Ana ekrandan kalkar; izleme geçmişin ve istatistiklerin kalır</small>
              </button>
            )}
            {tracked?.dropped && (
              <button className="pick" onClick={() => { update((s, now) => setDropped(s, id, false, now)); setMore(false); toast('Tekrar izliyorum olarak işaretlendi'); }}>
                <span>Devam ediyorum</span><small>Yeniden ana ekranda görünür</small>
              </button>
            )}
            {tracked && doneRegular > 0 && (
              <button className="pick" onClick={() => { setMore(false); setConfirmRewatch(true); }}>
                <span>Baştan bir kez daha izledim</span><small>İzlediğin bölümlere birer izleme ekler</small>
              </button>
            )}
            {d?.external_ids?.imdb_id && (
              <a className="pick" href={`https://www.imdb.com/title/${d.external_ids.imdb_id}/`} target="_blank" rel="noreferrer"><span>IMDb’de aç</span><small>imdb.com</small></a>
            )}
            {tracked && (
              <button className="pick" onClick={() => { setMore(false); setConfirmRemove(true); }}><span>Takibi bırak</span><small>Kitaplığından kaldırır</small></button>
            )}
          </div>
        </Sheet>
      )}
      {confirmFinish && meta && (
        <Sheet title="Diziyi bitirdin mi?" onClose={() => setConfirmFinish(false)}>
          <p>{show.name} dizisinin yayınlanmış {airedCount} bölümünün hepsi izlendi olarak işaretlenir ({airedCount - doneRegular} bölüm eklenecek). Özel bölümler ve henüz yayınlanmamış bölümler etkilenmez.</p>
          <div className="actions">
            <button className="btn primary" onClick={() => { update((s, now) => finishShow(s, meta, today, now)); setConfirmFinish(false); toast(`${show.name} bitti olarak işaretlendi`); }}>Evet, bitirdim</button>
            <button className="btn" onClick={() => setConfirmFinish(false)}>Vazgeç</button>
          </div>
        </Sheet>
      )}
      {confirmRewatch && (
        <Sheet title="Diziyi baştan bir kez daha izledin mi?" onClose={() => setConfirmRewatch(false)}>
          <p>{show.name} dizisinde izlediğin {doneRegular} bölümün her birine bir izleme daha eklenir ve süreleri istatistiklerine sayılır. Henüz izlemediğin bölümler ve özel bölümler etkilenmez, ilk turdaki yerin değişmez. Tek tek geri almak istersen bölümlerin ⋯ menüsünü kullanabilirsin.</p>
          <div className="actions">
            <button className="btn primary" onClick={() => { update((s, now) => rewatchShow(s, id, today, now, newId())); setConfirmRewatch(false); toast(`${show.name} bir kez daha izlendi`); }}>Evet, ekle</button>
            <button className="btn" onClick={() => setConfirmRewatch(false)}>Vazgeç</button>
          </div>
        </Sheet>
      )}
      {confirmRemove && (
        <Sheet title="Takibi bırak?" onClose={() => setConfirmRemove(false)}>
          <p>{show.name} ana sayfandan kalkar ve istatistiklerine sayılmaz. İzleme geçmişi saklanır; tekrar takip edersen geri gelir.</p>
          <div className="actions">
            <button className="btn danger" onClick={() => { update((s, now) => removeShow(s, id, now)); setConfirmRemove(false); toast('Takip bırakıldı'); }}>Takibi bırak</button>
            <button className="btn" onClick={() => setConfirmRemove(false)}>Vazgeç</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

export function BackBar() {
  return (
    <div className="backbar">
      <button className="iconbtn glass" onClick={() => (history.length > 1 ? history.back() : (location.hash = '#/'))} aria-label="Geri"><Icon n="back" /></button>
    </div>
  );
}

export function NoteBox({ value, onSave }: { value?: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value ?? '');
  useEffect(() => setV(value ?? ''), [value]);
  return (
    <label className="note">
      <span>Yorumun</span>
      <textarea value={v} rows={2} placeholder="Ne düşündün?" onChange={(e) => setV(e.target.value)} onBlur={() => v !== (value ?? '') && onSave(v)} />
    </label>
  );
}

export function ReviewSheet({ title, initial, onSave, onClose }: {
  title: string;
  initial?: { rating?: number; note?: string };
  onSave: (r: { rating?: number; note?: string }) => void;
  onClose: () => void;
}) {
  const [rating, setRating] = useState(initial?.rating);
  const [note, setNote] = useState(initial?.note ?? '');
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="reviewform">
        <span className="lbl">Puanın</span>
        <Stars value={rating} onChange={setRating} />
        <label className="note">
          <span>Yorumun</span>
          <textarea value={note} rows={4} placeholder="Bu bölüm hakkında ne düşündün?" onChange={(e) => setNote(e.target.value)} />
        </label>
        <div className="actions">
          <button className="btn primary" onClick={() => onSave({ rating, note })}>Kaydet</button>
          {initial && <button className="btn danger" onClick={() => onSave({})}>Sil</button>}
          <button className="btn" onClick={onClose}>Vazgeç</button>
        </div>
      </div>
    </Sheet>
  );
}
