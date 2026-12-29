import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBackStep } from '../lib/backStep';
import { vibrate } from '../lib/haptics';
import type { Portrait } from '../lib/heroes';
import { tr } from '../lib/i18n';
import { POSTER_PLACES, posterPhoto, postersOf, type OldPoster } from '../lib/oldPosters';
import { viaProxy } from '../lib/privacy';
import { noise, tone } from '../lib/roomGames';
import { playTap } from '../lib/uiSounds';
import { Modal } from './Modal';
import './newspaper.css';
import './oldPosters.css';

// The great brands of back then on the wall behind the counter (lib/oldPosters.ts). A tap,
// and one unrolls in front of you, with what there is to tell about it.

const Sheet: React.FC<{ poster: OldPoster; large?: boolean; onPhoto?: (p: Portrait | null) => void }> = ({ poster, large = false, onPhoto }) => {
  const [photo, setPhoto] = useState<Portrait | null>(null);
  useEffect(() => {
    let gone = false;
    posterPhoto(poster).then((p) => {
      if (gone) return;
      setPhoto(p);
      onPhoto?.(p);
    });
    return () => {
      gone = true;
    };
  }, [poster, onPhoto]);
  return (
    <div className={`rm-poster-sheet${poster.cut ? ` is-cut is-${poster.cut}` : ''}`} style={{ ['--rm-paper' as string]: poster.paper, ['--rm-strip' as string]: poster.strip, ['--rm-ink' as string]: poster.ink, ['--rm-look' as string]: poster.look, ['--rm-name' as string]: Math.min(27, 158 / poster.brand.length) }}>
      {/* Until it is there, or if it cannot be had: the year. */}
      <div className="rm-poster-pic">
        {photo ? <img src={viaProxy(photo.src)} alt={large ? `${poster.brand}, ${poster.when}` : ''} decoding="async" onError={() => setPhoto(null)} /> : <span>{poster.when}</span>}
      </div>
      <b>{poster.brand}</b>
    </div>
  );
};

/** Paper crackles, the roll drops, a little thump. */
function unrollSound() {
  for (let i = 0; i < 7; i++) window.setTimeout(() => noise(2600 + Math.random() * 1800, 0.07, 0.13, 0.8, 0.02), i * 85);
  tone(520, 170, 0.6, 'triangle', 0.05);
  window.setTimeout(() => {
    noise(170, 0.14, 0.45, 0.8);
    vibrate(25);
  }, 760);
}

const Viewer: React.FC<{ poster: OldPoster; onClose: () => void; onAll: () => void }> = ({ poster, onClose, onAll }) => {
  const [photo, setPhoto] = useState<Portrait | null>(null);
  const done = (then: () => void) => {
    playTap();
    then();
  };
  return createPortal(
    <Modal label={tr(`Poster: ${poster.brand}`, `Plakat: ${poster.brand}`)} onClose={() => done(onClose)} stage="rm-paper-stage" above>
      <div className="rm-paper-table" onClick={(e) => e.target === e.currentTarget && done(onClose)}>
        <div className="rm-poster-roll"><Sheet poster={poster} large onPhoto={setPhoto} /></div>
        <div className="rm-poster-card">
          <h3>{poster.brand}</h3>
          <p className="rm-poster-by">{poster.when}, {poster.by}</p>
          {poster.text.map((t) => <p key={t}>{t}</p>)}
          {photo && <small>{tr('Picture', 'Bild')}: <a href={photo.page} target="_blank" rel="noreferrer">{photo.author}</a>, Wikimedia Commons, {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> : photo.license}</small>}
        </div>
        <button type="button" className="rm-paper-close" onClick={() => done(onAll)}>🏷️ {tr('More brands of old', 'Mehr Marken von früher')}</button>
        <button type="button" className="rm-poster-back" onClick={() => done(onClose)}>{tr('Hang it up again', 'Wieder aufhängen')} ✕</button>
      </div>
    </Modal>,
    document.body
  );
};

/** The four sheets on the wall and where one taps them. `inside`: one stands in the room. */
export const OldPosters: React.FC<{ pct: (at: [number, number, number, number]) => React.CSSProperties; bright: string; inside: boolean; onAll: () => void }> = ({ pct, bright, inside, onAll }) => {
  const [open, setOpen] = useState<OldPoster | null>(null);
  // They change when one has left again, unseen behind the shut door.
  const [visit, setVisit] = useState(() => Math.floor(Date.now() / 86400000));
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !inside) setVisit((v) => v + 1);
    was.current = inside;
  }, [inside]);
  const posters = postersOf(visit);
  useBackStep('rmPoster', !!open, () => setOpen(null));
  return (
    <>
      {posters.map((p, i) => (
        <div key={p.id} className="rm-poster" style={{ ...pct(POSTER_PLACES[i]), filter: `brightness(${(Number(bright) * (1.22 - i * 0.05)).toFixed(2)}) sepia(0.16) saturate(1.15)` }} aria-hidden="true"><Sheet poster={p} /></div>
      ))}
      {posters.map((p, i) => (
        <button
          key={p.id}
          type="button"
          className="rm-stube-thing is-picture"
          style={{ ...pct(POSTER_PLACES[i]), ['--rm-area' as string]: '#ffb347' }}
          onClick={() => {
            unrollSound();
            setOpen(p);
          }}
          aria-label={tr(`Poster: ${p.brand}, ${p.when}. Look at it`, `Plakat: ${p.brand}, ${p.when}. Ansehen`)}
        />
      ))}
      {open && (
        <Viewer
          poster={open}
          onClose={() => setOpen(null)}
          onAll={() => {
            setOpen(null);
            onAll();
          }}
        />
      )}
    </>
  );
};
