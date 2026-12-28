import React, { useEffect, useRef, useState } from 'react';
import { vibrate } from '../lib/haptics';
import { onPicture, partBox, PICTURES, playPicture, type FrameId, type Part, type PictureId } from '../lib/livePictures';
import { tr } from '../lib/i18n';
import './livePicture.css';

// A framed picture in which something moves (lib/livePictures.ts). The picture
// is 3:2 and fills its frame; parts with `out` lie over the frame, but are only
// let out of it while the action runs.

const Sprite: React.FC<{ part: Part }> = ({ part }) =>
  part.src ? <img src={`/stube/bild/${part.src}.webp`} alt="" decoding="async" className={`rm-part is-${part.cls}`} style={partBox(part)} /> : <i className={`rm-part is-${part.cls}`} style={partBox(part)} />;

export const LivePicture: React.FC<{
  id: PictureId;
  frame: FrameId;
  /** Outer size and width of the frame, in one unit of your choice. */
  w: number;
  h: number;
  edge?: number;
  className?: string;
  style?: React.CSSProperties;
  /** 1 by day … 0 in the dark; the picture itself has its own little light. */
  bright?: number;
  warm?: number;
  /** Nothing moves by itself. */
  still?: boolean;
}> = ({ id, frame, w, h, edge = 15, className = '', style, bright = 1, warm = 0, still = false }) => {
  const picture = PICTURES[id];
  // Two names take turns, so a second tap starts the action anew.
  const [run, setRun] = useState<{ n: number; tap: boolean } | null>(null);
  const timer = useRef(0);
  useEffect(() => {
    const off = onPicture(id, (tap) => {
      window.clearTimeout(timer.current);
      setRun((r) => ({ n: (r?.n ?? 0) + 1, tap }));
      timer.current = window.setTimeout(() => setRun(null), picture.ms);
    });
    return () => {
      off();
      window.clearTimeout(timer.current);
    };
  }, [id, picture]);

  const iw = w - 2 * edge;
  const ih = h - 2 * edge;
  const sw = Math.max(iw, ih * 1.5);
  const sh = sw / 1.5;
  const inside: React.CSSProperties = { left: `${(edge / w) * 100}%`, right: `${(edge / w) * 100}%`, top: `${(edge / h) * 100}%`, bottom: `${(edge / h) * 100}%` };
  const stage: React.CSSProperties = { left: `${((iw - sw) / 2 / iw) * 100}%`, top: `${((ih - sh) / 2 / ih) * 100}%`, width: `${(sw / iw) * 100}%`, height: `${(sh / ih) * 100}%` };
  const key = run?.n ?? 0;
  return (
    <div className={`rm-pic ${className}${run ? ' is-live' : ''}${run?.tap ? ' is-tapped' : ''}${still ? ' is-still' : ''}`} style={{ ...style, ['--rm-ms' as string]: `${picture.ms}ms` }} aria-hidden="true">
      <div className="rm-pic-hang">
        <div className="rm-pic-in" style={inside}>
          <div className="rm-pic-stage" style={stage} key={key}>
            <img src={`/stube/bild/${id}-bg.webp`} alt="" decoding="async" className="rm-pic-bg" />
            {picture.parts.filter((p) => !p.out).map((p) => <Sprite key={p.cls} part={p} />)}
          </div>
          <div className="rm-pic-dusk" style={{ opacity: run ? 0 : Math.min(0.42, (1 - bright) * 0.62) }} />
          <div className="rm-pic-glass" />
        </div>
        <div className="rm-pic-frame" style={{ borderWidth: `${(edge / w) * 100}cqw`, borderImageSource: `url(/stube/bild/rahmen-${frame}.webp)`, filter: bright < 1 || warm ? `brightness(${bright.toFixed(2)}) sepia(${warm.toFixed(2)})` : undefined }} />
        <div className="rm-pic-out" style={inside}>
          <div className="rm-pic-stage" style={stage} key={key}>
            {picture.parts.filter((p) => p.out).map((p) => <Sprite key={p.cls} part={p} />)}
          </div>
        </div>
      </div>
    </div>
  );
};

/** What one taps; it may lie elsewhere than the picture (the tap areas of the Stube). */
export const PictureButton: React.FC<{ id: PictureId; className?: string; style?: React.CSSProperties; onPlay?: () => void; children?: React.ReactNode }> = ({ id, className = '', style, onPlay, children }) => (
  <button
    type="button"
    className={`rm-pic-button ${className}`}
    style={style}
    onClick={() => {
      vibrate(18);
      PICTURES[id].sound();
      playPicture(id);
      onPlay?.();
    }}
    aria-label={tr(`Picture: ${PICTURES[id].name}. Tap to bring it to life`, `Bild: ${PICTURES[id].name}. Antippen, dann wird es lebendig`)}
  >
    {children}
  </button>
);

/** Every now and then one of the pictures cannot wait, without a sound. */
export function useRestlessPictures(ids: PictureId[], on: boolean) {
  const key = ids.join();
  useEffect(() => {
    if (!on || !key || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const all = key.split(',') as PictureId[];
    let last = -1;
    let t = 0;
    const next = (ms: number) => {
      t = window.setTimeout(() => {
        last = (last + 1) % all.length;
        if (!document.hidden) playPicture(all[last], false);
        next(11000 + Math.random() * 8000);
      }, ms);
    };
    next(4500);
    return () => window.clearTimeout(t);
  }, [key, on]);
}
