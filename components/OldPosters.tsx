import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBackStep } from '../lib/backStep';
import { vibrate } from '../lib/haptics';
import type { Portrait } from '../lib/heroes';
import { tr } from '../lib/i18n';
import { OLD_POSTERS, posterPhoto, type OldPoster } from '../lib/oldPosters';
import { viaProxy } from '../lib/privacy';
import { noise, tone } from '../lib/roomGames';
import { playTap } from '../lib/uiSounds';
import { Modal } from './Modal';
import './newspaper.css';
import './oldPosters.css';

// Real old posters on the wall behind the counter (lib/oldPosters.ts). A tap,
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
    <div className="rm-poster-sheet">
      {/* Until it is there, or if it cannot be had: name and year in print. */}
      {!photo && <p><b>{poster.brand}</b><span>{poster.when}</span></p>}
      {photo && <img src={viaProxy(photo.src)} alt={large ? tr(`Poster: ${poster.brand}, ${poster.when}`, `Plakat: ${poster.brand}, ${poster.when}`) : ''} decoding="async" onError={() => setPhoto(null)} />}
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
    <Modal label={tr(`Old poster: ${poster.brand}`, `Altes Plakat: ${poster.brand}`)} onClose={() => done(onClose)} stage="rm-paper-stage" above>
      <div className="rm-paper-table" onClick={(e) => e.target === e.currentTarget && done(onClose)}>
        <div className="rm-poster-roll"><Sheet poster={poster} large onPhoto={setPhoto} /></div>
        <div className="rm-poster-card">
          <h3>{poster.brand}</h3>
          <p className="rm-poster-by">{poster.when}, {poster.by}</p>
          {poster.text.map((t) => <p key={t}>{t}</p>)}
          {photo && <small><a href={photo.page} target="_blank" rel="noreferrer">Wikimedia Commons</a>, {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> : photo.license}</small>}
        </div>
        <button type="button" className="rm-paper-close" onClick={() => done(onAll)}>🏷️ {tr('More brands of old', 'Mehr Marken von früher')}</button>
        <button type="button" className="rm-poster-back" onClick={() => done(onClose)}>{tr('Hang it up again', 'Wieder aufhängen')} ✕</button>
      </div>
    </Modal>,
    document.body
  );
};

/** The four sheets on the wall and where one taps them. */
export const OldPosters: React.FC<{ pct: (at: OldPoster['at']) => React.CSSProperties; bright: string; onAll: () => void }> = ({ pct, bright, onAll }) => {
  const [open, setOpen] = useState<OldPoster | null>(null);
  useBackStep('rmPoster', !!open, () => setOpen(null));
  return (
    <>
      {OLD_POSTERS.map((p, i) => (
        <div key={p.id} className="rm-poster" style={{ ...pct(p.at), filter: `brightness(${(Number(bright) * (0.95 - i * 0.1)).toFixed(2)}) sepia(0.35) saturate(1.4) hue-rotate(-6deg)` }} aria-hidden="true"><Sheet poster={p} /></div>
      ))}
      {OLD_POSTERS.map((p) => (
        <button
          key={p.id}
          type="button"
          className="rm-stube-thing is-picture"
          style={{ ...pct(p.at), ['--rm-area' as string]: '#ffb347' }}
          onClick={() => {
            unrollSound();
            setOpen(p);
          }}
          aria-label={tr(`Old poster: ${p.brand}, ${p.when}. Look at it`, `Altes Plakat: ${p.brand}, ${p.when}. Ansehen`)}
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
