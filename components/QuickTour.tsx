import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { playChime, playPageTurn, playTap } from '../lib/uiSounds';
import { readTour, saveTour, TOUR_IDS, type TourId } from '../lib/quickTour';
import { MusicBar } from './MusicBar';
import './quickTour.css';

// The quick tour (Marco, 2026-12-29: his brother "hat absolut keine Zeit …
// so etwas wie einen Leitmodus … dass man wirklich sehr schnell durchklicken
// kann"): the camera flies through the photo of the Stube from thing to
// thing, one sentence each. A tap on the picture, a swipe or "Next" goes on,
// "Try it" opens the thing itself; the button above the Stube then carries on
// from the next stop (lib/quickTour.ts).

type Rect = [number, number, number, number];
const H = 1536;

const STOPS: Record<TourId, { icon: string; title: string; text: string }> = {
  train: { icon: '🚂', title: tr('Your life as a train ride', 'Dein Leben als Zugfahrt'), text: tr('Small questions, station by station. Your answers become your memory book.', 'Kleine Fragen, Station für Station. Aus deinen Antworten wird dein Erinnerungsbuch.') },
  calendar: { icon: '📅', title: tr('Something new every day', 'Jeden Tag was Neues'), text: tr('Guess the year, vote, remember: four little games and live news.', 'Jahr erraten, abstimmen, erinnern: vier kleine Spiele und Live-Nachrichten.') },
  tv: { icon: '📺', title: tr('TV like back then', 'Fernsehen wie damals'), text: tr('Zap through videos from the year you travelled to.', 'Zapp dich durch Videos aus dem Jahr, in das du gereist bist.') },
  radio: { icon: '📻', title: tr('The music of your youth', 'Die Musik deiner Jugend'), text: tr('Hits from your years. You can keep your favorites.', 'Hits aus deinen Jahren. Deine Lieblinge kannst du dir merken.') },
  pc: { icon: '🕹️', title: tr('The arcade', 'Die Spielhalle'), text: tr('Play retro games, crack high scores and challenge friends.', 'Retro-Spiele zocken, Highscores knacken und Freunde herausfordern.') },
  window: { icon: '⚡', title: 'Back to the Future', text: tr('Jump up to 50 years ahead: what is certain, and what if …?', 'Spring bis zu 50 Jahre nach vorn: Was steht fest, und was wäre, wenn …?') },
  board: { icon: '🌟', title: tr('Heroes of your youth', 'Helden deiner Jugend'), text: tr('Meet the stars and characters from back then again.', 'Triff die Stars und Figuren von damals wieder.') },
  shelf: { icon: '📚', title: tr('Then & now', 'Damals & heute'), text: tr('Forgotten words and things, and what became of them.', 'Vergessene Wörter und Dinge, und was aus ihnen wurde.') },
  phone: { icon: '☎️', title: tr('Your friends', 'Deine Freunde'), text: tr('Write to the other guests and see what they are up to.', 'Schreib den anderen Gästen und sieh, was sie so machen.') },
  album: { icon: '📖', title: tr('Your memories', 'Deine Erinnerungen'), text: tr('Your book, your year and everything you have collected.', 'Dein Buch, dein Jahr und alles, was du gesammelt hast.') },
  pub: { icon: '🍺', title: 'S’Kneiple', text: tr('Pinball, table football, darts and pool in the pub next door.', 'Flipper, Kicker, Dart und Billard in der Kneipe nebenan.') },
};

/** Where the counter is in the photo of the pub. */
const PUB = { src: '/stube/hobby/evening.webp', W: 2048, at: [1046, 342, 724, 452] as Rect };

/** The photo so that the thing sits in the upper half, as large as it stays sharp. */
function camera(at: Rect, W: number, vw: number, vh: number) {
  const cover = Math.max(vw / W, vh / H);
  const s = Math.min(cover * 2.4, Math.max(cover, Math.min((vw * 0.66) / at[2], (vh * 0.36) / at[3])));
  const x = Math.min(0, Math.max(vw - W * s, vw / 2 - (at[0] + at[2] / 2) * s));
  // What stands on the floor comes up too; the photo then ends under the text, in the dark.
  const y = Math.min(0, vh * 0.34 - (at[1] + at[3] / 2) * s);
  return { s, x, y };
}

export const QuickTour: React.FC<{
  photo: { src: string; W: number; things: Partial<Record<TourId, Rect>> };
  colors: Partial<Record<TourId, string>>;
  onClose: () => void;
  /** Puts the tour away and opens the thing itself. */
  onTry: (id: TourId) => void;
}> = ({ photo, colors, onClose, onTry }) => {
  const last = TOUR_IDS.length;
  // `last` is the page at the end; someone who had finished starts over.
  const [n, setN] = useState(() => (readTour() >= last ? 0 : readTour()));
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<[number, number]>([window.innerWidth, window.innerHeight]);
  const endedAt = useRef(0);
  const down = useRef<{ x: number; y: number } | null>(null);

  const to = (next: number) => {
    if (next < 0 || next > last) return;
    setN(next);
    saveTour(next);
    if (next === last) {
      endedAt.current = performance.now();
      playChime();
      vibrate([120, 60, 260]);
    } else playPageTurn();
  };
  const tryIt = (id: TourId) => {
    // Quick tappers must not hit a tile the moment the last page appears.
    if (n === last && performance.now() - endedAt.current < 500) return;
    if (n < last) saveTour(n + 1);
    onTry(id);
  };
  const close = () => {
    if (n === last && performance.now() - endedAt.current < 500) return;
    playTap();
    onClose();
  };
  const now = useRef({ n, to, close });
  now.current = { n, to, close };

  useLayoutEffect(() => {
    const fit = () => box.current && setSize([box.current.clientWidth, box.current.clientHeight]);
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') now.current.close();
      else if (e.key === 'ArrowRight') now.current.to(now.current.n + 1);
      else if (e.key === 'ArrowLeft') now.current.to(now.current.n - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  const [vw, vh] = size;
  const end = n === last;
  const id = TOUR_IDS[Math.min(n, last - 1)];
  const stop = STOPS[id];
  const inPub = id === 'pub';
  const at: Rect = inPub ? PUB.at : photo.things[id] ?? [photo.W / 2 - 200, 500, 400, 400];
  const cam = camera(at, inPub ? PUB.W : photo.W, vw, vh);
  // In the pub the camera in the Stube stays where it was.
  const stubeCam = useRef(cam);
  if (!inPub) stubeCam.current = cam;
  const pubCam = camera(PUB.at, PUB.W, vw, vh);
  const move = (c: typeof cam) => `translate3d(${c.x}px, ${c.y}px, 0) scale(${c.s})`;
  const floor = cam.y + H * cam.s;
  const dark = !end && floor < vh ? { background: `linear-gradient(180deg, rgb(18 13 22 / 0.75), transparent 20%, transparent ${Math.min(floor - 60, cam.y + (at[1] + at[3]) * cam.s + 8)}px, #120d16 ${floor - 2}px)` } : undefined;
  const color = colors[id] ?? '#f0a52a';

  return createPortal(
    <div ref={box} role="dialog" aria-modal="true" aria-label={tr('Quick tour', 'Schnelldurchlauf')} tabIndex={-1} className="rm-tour rm-fixed" style={{ ['--rm-area' as string]: color }}>
      <div
        className="rm-tour-stage"
        aria-hidden="true"
        onPointerDown={(e) => { down.current = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; }}
        onPointerCancel={() => { down.current = null; }}
        onPointerUp={(e) => {
          const from = down.current;
          down.current = null;
          if (!from || end) return;
          const dx = e.clientX - from.x;
          if (Math.abs(dx) > 40) to(dx < 0 ? n + 1 : n - 1);
          else if (Math.abs(e.clientY - from.y) < 40) to(e.clientX < vw * 0.3 ? n - 1 : n + 1);
        }}
      >
        <img src={photo.src} alt="" draggable={false} className="rm-tour-photo" style={{ width: photo.W, height: H, transform: move(stubeCam.current) }} />
        {n >= last - 2 && <img src={PUB.src} alt="" draggable={false} className={`rm-tour-photo is-pub${inPub ? ' is-on' : ''}`} style={{ width: PUB.W, height: H, transform: move(pubCam) }} />}
        {!end && (
          <div key={id} className="rm-tour-ring" style={{ left: cam.x + at[0] * cam.s - 8, top: cam.y + at[1] * cam.s - 8, width: at[2] * cam.s + 16, height: at[3] * cam.s + 16 }} />
        )}
        <div className={`rm-tour-shade${end ? ' is-end' : ''}`} style={dark} />
      </div>

      <div className="rm-tour-top">
        <div className="rm-tour-bars" role="progressbar" aria-valuemin={1} aria-valuemax={last} aria-valuenow={Math.min(n + 1, last)} aria-label={tr('Progress', 'Fortschritt')}>
          {TOUR_IDS.map((t, i) => <span key={t} className={i < n || end ? 'is-done' : i === n ? 'is-now' : ''} />)}
        </div>
        <div className="rm-tour-head">
          <span>{end ? tr('Done!', 'Geschafft!') : tr(`${n + 1} of ${last}`, `${n + 1} von ${last}`)}</span>
          <button type="button" className="rm-tour-x" onClick={close} aria-label={tr('Close the quick tour', 'Schnelldurchlauf schließen')}>✕</button>
        </div>
      </div>

      {end ? (
        <div className="rm-tour-end">
          <h2>{tr('That was RetroMind!', 'Das war RetroMind!')}</h2>
          <p>{tr('What do you feel like? Tap and you’re in.', 'Worauf hast du Lust? Antippen und du bist drin.')}</p>
          <div className="rm-tour-grid">
            {TOUR_IDS.map((t, i) => (
              <button key={t} type="button" onClick={() => tryIt(t)} style={{ ['--rm-area' as string]: colors[t] ?? '#f0a52a', animationDelay: `${i * 45}ms` }}>
                <span aria-hidden="true">{STOPS[t].icon}</span>
                {STOPS[t].title}
              </button>
            ))}
          </div>
          <div className="rm-tour-row">
            <button type="button" className="rm-tour-try" onClick={() => performance.now() - endedAt.current > 500 && to(0)}>{tr('Once more', 'Noch mal')}</button>
            <button type="button" className="rm-tour-next" onClick={close}>{tr('Into the room', 'Ab in die Stube')}</button>
          </div>
        </div>
      ) : (
        <div className="rm-tour-card">
          <div key={id} className="rm-tour-text" aria-live="polite">
            <h2><span aria-hidden="true">{stop.icon}</span> {stop.title}</h2>
            <p>{stop.text}</p>
          </div>
          <div className="rm-tour-row">
            <button type="button" className="rm-tour-try" onClick={() => tryIt(id)}>{tr('Try it', 'Ausprobieren')}</button>
            <button type="button" className="rm-tour-next" onClick={() => to(n + 1)}>{tr('Next', 'Weiter')} <span aria-hidden="true">›</span></button>
          </div>
          <MusicBar className="rm-tour-music" />
        </div>
      )}
    </div>,
    document.body
  );
};
