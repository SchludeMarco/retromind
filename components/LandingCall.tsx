import React, { useEffect, useRef, useState } from 'react';
import { windDown, windUp } from '../lib/afterburner';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { dismissCall, dropLanding, holdCall } from '../lib/landing';
import { setBeatDrive, startBeat } from '../lib/landingBeat';

// "NOS Injection" (Marco's name for it), the afterburner: the one thing to do after the landing (lib/landing.ts;
// Marco, 2026-12-24: "Afterburner, 3 Sekunden halten … Zündung Stufe 2 …
// ansonsten sollte ein X ganz rechts sein"). While it is held the needle
// climbs, an engine winds up, the beat opens, the room shakes (--rm-crank) and
// flames rise (components/Afterburner.tsx), until it lights. Let go too early
// and it falls back. Enter and Space can be held too; a screen reader's tap,
// which can't hold, lights it at once. The X puts it away.

const UP_MS = 3000;
const DOWN_MS = 600;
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
  const held = useRef(false);
  const pressed = useRef(false);
  const raf = useRef(0);
  const [hint, setHint] = useState(false);
  const idle = hint ? tr('Longer! 3 seconds', 'Länger! 3 Sekunden') : tr('Hold for 3 seconds', '3 Sekunden halten');

  const show = () => {
    dock.current?.style.setProperty('--k', level.current.toFixed(3));
    roomRef.current?.style.setProperty('--rm-crank', level.current.toFixed(3));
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
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      level.current = Math.max(0, Math.min(1, level.current + (held.current ? dt / UP_MS : -dt / DOWN_MS)));
      showRef.current();
      setBeatDrive(level.current);
      windUp(level.current);
      const n = Math.floor(level.current * NOTCHES);
      if (held.current && n > notch) vibrate(6 + n * 4);
      notch = n;
      if (level.current >= 1) return dropLanding();
      if (held.current || level.current > 0) raf.current = requestAnimationFrame(step);
      else windDown();
    };
    raf.current = requestAnimationFrame(step);
  };
  const press = () => {
    if (held.current) return;
    held.current = pressed.current = true;
    setHint(false);
    holdCall(true);
    if (!music) startBeat();
    run();
  };
  const release = () => {
    if (!held.current) return;
    held.current = false;
    window.setTimeout(() => (pressed.current = false), 50);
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
      room?.style.removeProperty('--rm-crank');
    };
  }, [roomRef, level]);

  return (
    <div ref={dock} className="rm-land-call">
      <button
        type="button"
        className="rm-land-hold"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          press();
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          if (!e.repeat) press();
        }}
        onKeyUp={(e) => {
          if (e.key === 'Enter' || e.key === ' ') release();
        }}
        onBlur={release}
        onClick={() => {
          if (!pressed.current) dropLanding();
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
      <button type="button" className="rm-land-x" onClick={dismissCall} aria-label={tr('Close NOS Injection', 'NOS Injection schließen')}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
    </div>
  );
};
