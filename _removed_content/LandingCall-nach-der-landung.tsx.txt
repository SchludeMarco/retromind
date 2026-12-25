import React, { useEffect, useRef, useState } from 'react';
import { windDown, windUp } from '../lib/afterburner';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { callAgain, dismissCall, dropLanding, fireNos, holdCall } from '../lib/landing';
import { setBeatDrive, startBeat } from '../lib/landingBeat';

// "NOS Injection" (Marco's name for it), the afterburner: the one thing to do after the landing (lib/landing.ts;
// Marco, 2026-12-24: "Afterburner, 3 Sekunden halten … Zündung Stufe 2 …
// ansonsten sollte ein X ganz rechts sein"). While it is held the needle
// climbs, an engine winds up, the beat opens, the room shakes (--rm-crank) and
// flames rise (components/Afterburner.tsx), until it lights. Let go too early
// and it falls back. Enter and Space can be held too; a screen reader's tap,
// which can't hold, lights it at once. The X puts it away.
// Since 2026-12-25 it is small and gentler, and in the room's card a round one
// (`mini`) always hangs under the ceiling, ready to be held.

//
// The first press has to count (Marco, 2026-12-24: "Ich muss da zweimal drauf
// drücken"): a finger that already lies there when the button comes up is
// taken, and so is one that lands just beside it.

const UP_MS = 3000;
const DOWN_MS = 1200;
const NOTCHES = 15;
/** How far beside the button still counts (px), and how wide the X is. */
const BESIDE = 30;
const X_WIDE = 56;

/** The finger (or mouse button) that is down right now, wherever it went down. */
let finger: { id: number; x: number; y: number } | null = null;
if (typeof window !== 'undefined') {
  const opts = { capture: true, passive: true };
  window.addEventListener('pointerdown', (e) => e.isPrimary && e.button === 0 && (finger = { id: e.pointerId, x: e.clientX, y: e.clientY }), opts);
  window.addEventListener('pointermove', (e) => finger?.id === e.pointerId && (finger = { id: e.pointerId, x: e.clientX, y: e.clientY }), opts);
  for (const type of ['pointerup', 'pointercancel'] as const) window.addEventListener(type, (e) => finger?.id === e.pointerId && (finger = null), opts);
}

export const LandingCall: React.FC<{
  roomRef: React.RefObject<HTMLDivElement | null>;
  /** How far it is, 0 … 1, for the flames. */
  level: React.RefObject<number>;
  /** The visitor's own music plays: no beat of ours under it. */
  music: boolean;
  /** The round one in the room's card. */
  mini?: boolean;
}> = ({ roomRef, level, music, mini = false }) => {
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
    if (mini) callAgain();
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
  // The hint of the round one goes away again.
  useEffect(() => {
    if (!mini || !hint) return;
    const t = window.setTimeout(() => setHint(false), 2500);
    return () => window.clearTimeout(t);
  }, [mini, hint]);

  useEffect(() => {
    // Nobody aims at the round one by accident: only itself counts.
    if (mini) {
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
    }
    const near = (x: number, y: number) => {
      const el = dock.current;
      if (!el) return false;
      // Its real size, also while it is still popping up.
      const r = el.getBoundingClientRect();
      const dx = x - (r.left + r.width / 2);
      const dy = Math.abs(y - (r.top + r.height / 2));
      return dx > -el.offsetWidth / 2 - BESIDE && dx < el.offsetWidth / 2 - X_WIDE && dy < el.offsetHeight / 2 + BESIDE;
    };
    const take = (id: number, x: number, y: number) => {
      if (held.current || !near(x, y)) return;
      by.current = id;
      pressRef.current();
    };
    const onDown = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      // In the card its neighbours can be tapped too: there only the button
      // itself. While the room fills the screen nothing else counts but the X.
      const t = e.target as HTMLElement;
      const full = roomRef.current?.classList.contains('is-landing');
      if (full ? t.closest?.('.rm-land-x') : !t.closest?.('.rm-land-hold') && (t.closest?.('button, a, input') || !t.closest?.('.rm-stube-room'))) return;
      take(e.pointerId, e.clientX, e.clientY);
    };
    const onUp = (e: PointerEvent) => by.current === e.pointerId && releaseRef.current();
    // The click at the end of a hold is not a tap on what lies beneath.
    const onClick = (e: MouseEvent) => {
      if (!pressed.current || e.detail === 0) return;
      e.stopPropagation();
      e.preventDefault();
    };
    // No long-press menu, no selecting, no scrolling that would take the finger away.
    const el = button.current;
    const keep = (e: TouchEvent) => e.preventDefault();
    el?.addEventListener('touchstart', keep, { passive: false });
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
    window.addEventListener('click', onClick, true);
    if (finger) take(finger.id, finger.x, finger.y);
    return () => {
      el?.removeEventListener('touchstart', keep);
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);
      window.removeEventListener('click', onClick, true);
    };
  }, [mini]);

  return (
    <div ref={dock} className={`rm-land-call${mini ? ' is-mini' : ''}${hint ? ' is-hint' : ''}`}>
      <button
        ref={button}
        type="button"
        className="rm-land-hold"
        aria-label={mini ? tr('NOS Injection: hold for 3 seconds', 'NOS Injection: 3 Sekunden halten') : undefined}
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
          if (mini) fireNos();
          else dropLanding();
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
      {!mini && <button type="button" className="rm-land-x" onClick={dismissCall} aria-label={tr('Close NOS Injection', 'NOS Injection schließen')}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>}
    </div>
  );
};
