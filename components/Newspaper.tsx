import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBackStep } from '../lib/backStep';
import { vibrate } from '../lib/haptics';
import type { Portrait } from '../lib/heroes';
import { tr } from '../lib/i18n';
import { PAPERS, paperPhoto, type PaperId } from '../lib/newspapers';
import { viaProxy } from '../lib/privacy';
import { noise, tone } from '../lib/roomGames';
import { playTap } from '../lib/uiSounds';
import { Modal } from './Modal';
import './newspaper.css';

// Old newspapers (lib/newspapers.ts): folded in a frame on the wall, and after a
// tap they come spinning at you like in an old film, large enough to read.

export type FrameId = 'gold' | 'teak' | 'kiefer' | 'weiss' | 'chrom' | 'schwarz';

function usePhoto(id: PaperId) {
  const [photo, setPhoto] = useState<Portrait | null>(null);
  useEffect(() => {
    let gone = false;
    setPhoto(null);
    paperPhoto(id).then((p) => !gone && setPhoto(p));
    return () => {
      gone = true;
    };
  }, [id]);
  return [photo, () => setPhoto(null)] as const;
}

/** How yellow the paper has become. */
const ageOf = (year: number) => Math.max(0.08, Math.min(1, (2024 - year) / 60));

const Page: React.FC<{ id: PaperId; large?: boolean }> = ({ id, large = false }) => {
  const paper = PAPERS[id];
  const [photo, lost] = usePhoto(id);
  const headline = large ? paper.headline : paper.short;
  return (
    <article
      className={`rm-paper${large ? ' is-large' : ''}${paper.year < 1995 ? ' is-gray' : ''}`}
      style={{ ['--age' as string]: ageOf(paper.year), ['--head' as string]: large ? Math.min(15, 150 / headline.length + 3.2) : Math.min(13.5, 126 / headline.length) }}
    >
      <header className="rm-paper-top">
        <b>RetroMind Kurier</b>
        <span>{paper.date}</span>
      </header>
      <h3>{headline}</h3>
      {large && <p className="rm-paper-sub">{paper.sub}</p>}
      <div className="rm-paper-body">
        <figure>
          <div className="rm-paper-photo">
            {!photo && !paper.drawing && <b>{paper.year}</b>}
            {(photo || paper.drawing) && <img src={photo ? viaProxy(photo.src) : `/stube/bild/${paper.drawing}-bg.webp`} alt={large ? paper.caption : ''} decoding="async" onError={photo ? lost : undefined} style={{ objectPosition: photo ? paper.focus : undefined }} />}
          </div>
          {large && (
            <figcaption>
              {photo ? paper.caption : paper.drawing ? tr('Our artist’s view', 'So sah es unser Zeichner') : null}
              {photo && (
                <small>
                  <a href={photo.page} target="_blank" rel="noreferrer">{tr('Photo', 'Foto')}: {paper.credit ?? photo.author}</a>, {photo.licenseUrl ? <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> : photo.license}
                  {photo.license.toLowerCase().startsWith('cc') && tr(', cropped and toned', ', beschnitten und getönt')}
                </small>
              )}
            </figcaption>
          )}
        </figure>
        <div className="rm-paper-text">
          {paper.text.map((t) => <p key={t}>{t}</p>)}
        </div>
      </div>
    </article>
  );
};

/** The press starts, the paper whirls in and lands with a thud. */
function pressSound() {
  for (let i = 0; i < 6; i++) window.setTimeout(() => noise(900 + i * 260, 0.11, 0.16, 1.2, 0.04), i * 120);
  tone(240, 900, 0.7, 'triangle', 0.05);
  window.setTimeout(() => {
    noise(150, 0.18, 0.6, 0.8);
    noise(3400, 0.16, 0.16, 0.7);
    vibrate(35);
  }, 780);
}

/** The page, large. */
const Reader: React.FC<{ id: PaperId; onClose: () => void }> = ({ id, onClose }) => {
  const done = () => {
    playTap();
    onClose();
  };
  return createPortal(
    <Modal label={PAPERS[id].headline} onClose={done} stage="rm-paper-stage" above>
      <div className="rm-paper-table" onClick={(e) => e.target === e.currentTarget && done()}>
        <div className="rm-paper-spin"><Page id={id} large /></div>
        <button type="button" className="rm-paper-close" onClick={done}>{tr('Fold it up', 'Zusammenfalten')} ✕</button>
        <p className="rm-paper-own">{tr('The newspaper is our own invention, the news is real.', 'Die Zeitung ist erfunden, die Nachricht ist echt.')}</p>
      </div>
    </Modal>,
    document.body
  );
};

/** The framed page. `w`, `h` and `edge` (its frame) in one unit of your choice. */
export const FramedPaper: React.FC<{ id: PaperId; frame: FrameId; w: number; h: number; edge?: number; className?: string; style?: React.CSSProperties; bright?: number; warm?: number }> = ({ id, frame, w, h, edge = 13, className = '', style, bright = 1, warm = 0 }) => (
  <div className={`rm-framed ${className}`} style={{ ...style, filter: bright < 1 || warm ? `brightness(${Math.max(0.62, bright).toFixed(2)}) sepia(${(warm * 0.6).toFixed(2)})` : undefined }} aria-hidden="true">
    <div className={`rm-framed-in${w / h < 1.15 ? ' is-tall' : ''}`} style={{ left: `${(edge / w) * 100}%`, right: `${(edge / w) * 100}%`, top: `${(edge / h) * 100}%`, bottom: `${(edge / h) * 100}%` }}>
      <Page id={id} />
      <i className="rm-framed-glass" />
    </div>
    <div className="rm-framed-frame" style={{ borderWidth: `${(edge / w) * 100}cqw`, borderImageSource: `url(/stube/bild/rahmen-${frame}.webp)` }} />
  </div>
);

/** What one taps to read it; it may lie elsewhere than the page (the tap areas of the Stube). */
export const PaperButton: React.FC<{ id: PaperId; className?: string; style?: React.CSSProperties }> = ({ id, className = '', style }) => {
  const [open, setOpen] = useState(false);
  useBackStep('rmPaper', open, () => setOpen(false));
  return (
    <>
      <button
        type="button"
        className={`rm-paper-button ${className}`}
        style={style}
        onClick={() => {
          pressSound();
          setOpen(true);
        }}
        aria-label={tr(`Newspaper of ${PAPERS[id].date}: ${PAPERS[id].headline} Read`, `Zeitung vom ${PAPERS[id].date}: ${PAPERS[id].headline} Lesen`)}
      />
      {open && <Reader id={id} onClose={() => setOpen(false)} />}
    </>
  );
};
