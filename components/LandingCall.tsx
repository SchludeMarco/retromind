import React, { useEffect, useRef, useState } from 'react';
import { windDown, windUp } from '../lib/afterburner';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { callAgain, dropLanding, fireNos, holdCall } from '../lib/landing';
import { setBeatDrive, startBeat } from '../lib/landingBeat';

// "NOS Injection" (Marco's name for it), the afterburner: a small round button
// that always hangs under the ceiling of the room's card (lib/landing.ts). While
// it is held the needle climbs, an engine winds up, the beat opens, the room
// shakes (--rm-crank) and flames rise (components/Afterburner.tsx), until after
// three seconds stage 2 lights. Let go too early and it falls back. Enter and
// Space can be held too; a screen reader's tap, which can't hold, lights it at
// once. It no longer waits on its own after the landing (Marco, 2026-12-25).

const UP_MS = 3000;
const DOWN_MS = 1200;
const NOTCHES = 15;
export const LandingCall: React.FC<{
  roomRef: React.RefObject<HTMLDivElement | null>;
  /** How far it is, 0 … 1, for the flames. */
  level: React.RefObject<number>;
  /** The visitor's own music plays: no beat of ours under it. */
  music: boolean;
}> = ({ roomRef, level, music }) => {
  const dock = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  /** The pointer that holds it, or 'key'. */
  const by = useRef<number | 'key' | null>(null);
  const held = useRef(false);
  const pressed = useRef(false);
  const raf = useRef(0);
  const [hint, setHint] = useState(false);
  const idle = hint ? tr('Longer! 3 seconds', 'Länger! 3 Sekunden') : tr('Hold for 3 seconds', '3 Sekunden halten');

  const show = () => {
    dock.current?.style.setProperty('--k', level.current.toFixed(3));
    roomRef.current?.style.setProperty('--rm-crank', (level.current * 0.35).toFixed(3));
    if (line.current) {
      const left = Math.ceil((1 - level.current) * (UP_MS / 1000));
      line.current.textContent = held.current ? (left > 0 ? tr(`Hold on … ${left}`, `Halten … ${left}`) : tr('Ignition!', 'Zündung!')) : idle;
    }
  };
  const showRef = useRef(show);
  showRef.current = show;
  const run = () => {
    let last = performance.now();
    let notch = Math.floor(level.current * NOTCHES);
    cancelAnimationFrame(raf.current);
    const step = (now: number) => {
      // A slow phone skips pictures, but three seconds stay three seconds.
      const dt = Math.min(600, Math.max(0, now - last));
      last = now;
      level.current = Math.max(0, Math.min(1, level.current + (held.current ? dt / UP_MS : -dt / DOWN_MS)));
      showRef.current();
      setBeatDrive(level.current);
      windUp(level.current * 0.55);
      const n = Math.floor(level.current * NOTCHES);
      if (held.current && n > notch) vibrate(5 + n);
      notch = n;
      if (level.current >= 1) return dropLanding();
      if (held.current || level.current > 0) raf.current = requestAnimationFrame(step);
      else windDown();
    };
    raf.current = requestAnimationFrame(step);
  };
  const press = () => {
    if (held.current) return;
    callAgain();
    held.current = pressed.current = true;
    // Felt and seen at once.
    level.current = Math.max(level.current, 0.05);
    dock.current?.classList.add('is-held');
    // The greeting makes room: it lay over the flames.
    document.documentElement.classList.add('rm-nos');
    vibrate(20);
    showRef.current();
    setHint(false);
    holdCall(true);
    if (!music) startBeat();
    run();
  };
  const release = () => {
    if (!held.current) return;
    held.current = false;
    by.current = null;
    dock.current?.classList.remove('is-held');
    window.setTimeout(() => (pressed.current = false), 80);
    if (level.current >= 1) return;
    setHint(true);
    holdCall(false);
  };
  useEffect(() => {
    const room = roomRef.current;
    return () => {
      cancelAnimationFrame(raf.current);
      level.current = 0;
      windDown();
      document.documentElement.classList.remove('rm-nos');
      room?.style.removeProperty('--rm-crank');
    };
  }, [roomRef, level]);

  const pressRef = useRef(press);
  pressRef.current = press;
  const releaseRef = useRef(release);
  releaseRef.current = release;
  // The hint goes away again.
  useEffect(() => {
    if (!hint) return;
    const t = window.setTimeout(() => setHint(false), 2500);
    return () => window.clearTimeout(t);
  }, [hint]);

  useEffect(() => {
    const el = button.current;
    const keep = (e: TouchEvent) => e.preventDefault();
    const onDown = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0 || held.current) return;
      by.current = e.pointerId;
      pressRef.current();
    };
    const onUp = (e: PointerEvent) => by.current === e.pointerId && releaseRef.current();
    el?.addEventListener('touchstart', keep, { passive: false });
    el?.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
    return () => {
      el?.removeEventListener('touchstart', keep);
      el?.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);
    };
  }, []);

  return (
    <div ref={dock} className={`rm-land-call is-mini${hint ? ' is-hint' : ''}`}>
      <button
        ref={button}
        type="button"
        className="rm-land-hold"
        aria-label={tr('NOS Injection: hold for 3 seconds', 'NOS Injection: 3 Sekunden halten')}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          if (e.repeat || held.current) return;
          by.current = 'key';
          press();
        }}
        onKeyUp={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && by.current === 'key') release();
        }}
        onBlur={() => by.current === 'key' && release()}
        onClick={() => {
          if (pressed.current) return;
          fireNos();
        }}
      >
        <svg className="rm-land-dial" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" fill="#0c0806" stroke="#c9ab78" strokeWidth="3" />
          <path d="M22 72A36 36 0 1 1 78 72" fill="none" stroke="#4a382a" strokeWidth="8" strokeLinecap="round" />
          <path className="rm-land-arc" d="M22 72A36 36 0 1 1 78 72" fill="none" stroke="#ff8a1f" strokeWidth="8" strokeLinecap="round" pathLength="100" />
          <path d="M50 27c3 10 15 15 15 29a15 15 0 0 1-30 0c0-7 4-10 6-16 3 3 4 5 5 8 3-6 5-12 4-21z" fill="#ff8a1f" />
          <path d="M50 48c2 5 7 7 7 13a7 7 0 0 1-14 0c0-5 5-7 7-13z" fill="#ffe9b0" />
        </svg>
        <span className="rm-land-text">
          <strong>NOS Injection</strong>
          <small ref={line}>{idle}</small>
        </span>
      </button>
    </div>
  );
};
