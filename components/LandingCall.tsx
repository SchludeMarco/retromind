import React, { useEffect, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { dropLanding, holdCall } from '../lib/landing';
import { setBeatDrive, startBeat } from '../lib/landingBeat';

// "Turn up 1994!": the one thing to do after the landing (lib/landing.ts).
// The knob is held; the needle climbs, the beat opens up and the room starts
// to shake (--rm-crank on the room), until it drops. Let go too early and it
// falls back. Enter and Space can be held too; a screen reader's tap, which
// can't hold, turns it up at once.

const UP_MS = 1500;
const DOWN_MS = 500;

export const LandingCall: React.FC<{
  year: number | null;
  roomRef: React.RefObject<HTMLDivElement | null>;
  /** The visitor's own music plays: no beat of ours under it. */
  music: boolean;
}> = ({ year, roomRef, music }) => {
  const button = useRef<HTMLButtonElement>(null);
  const held = useRef(false);
  const pressed = useRef(false);
  const level = useRef(0);
  const raf = useRef(0);
  const [hint, setHint] = useState(false);

  const show = () => {
    button.current?.style.setProperty('--k', level.current.toFixed(3));
    roomRef.current?.style.setProperty('--rm-crank', level.current.toFixed(3));
  };
  const run = () => {
    let last = performance.now();
    let notch = Math.floor(level.current * 8);
    cancelAnimationFrame(raf.current);
    const step = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      level.current = Math.max(0, Math.min(1, level.current + (held.current ? dt / UP_MS : -dt / DOWN_MS)));
      show();
      setBeatDrive(level.current);
      const n = Math.floor(level.current * 8);
      if (held.current && n > notch) vibrate(6 + n * 4);
      notch = n;
      if (level.current >= 1) return dropLanding();
      if (held.current || level.current > 0) raf.current = requestAnimationFrame(step);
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
      room?.style.removeProperty('--rm-crank');
    };
  }, [roomRef]);

  return (
    <button
      ref={button}
      type="button"
      className="rm-land-call"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        // The room must not take it for a swipe.
        e.stopPropagation();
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
        <g className="rm-land-knob">
          <circle cx="50" cy="50" r="22" fill="#33261d" stroke="#c9ab78" strokeWidth="2" />
          <path d="M50 47V31" stroke="#ffd36b" strokeWidth="6" strokeLinecap="round" />
        </g>
      </svg>
      <span className="rm-land-text">
        <strong>{year ? tr(`Turn up ${year}!`, `Dreh ${year} auf!`) : tr('Turn it up!', 'Dreh auf!')}</strong>
        <small>{hint ? tr('Longer! Keep holding …', 'Länger! Gedrückt halten …') : tr('Press and hold', 'Drücken und halten')}</small>
      </span>
    </button>
  );
};
