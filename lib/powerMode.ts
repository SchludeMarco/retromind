import { useSyncExternalStore } from 'react';
import './lean.css';

// How much the phone has to draw, in three steps. It belongs to the device, not
// the account (lib/sync.ts DEVICE_ONLY): a strong tablet and a weak phone each
// keep their own.
//
//   eco     Marco, 2026-12-24: "Die App ist doch zu hardwarehungrig für mein
//           Handy … button um die App auf Sparmodus einstellen auf der
//           Startseite". The room is the plain photo, nothing is computed live
//           (no wind, no depth, no smoke, no running oil), the decoration
//           stands still. The films stay: the phone only plays them.
//   normal  the class rm-lean: no glowing shadows and colour filters redrawn
//           picture by picture, coarser smoke, and the room's live layer rests
//           while the landing and NOS Injection need the phone.
//   power   everything in full (Marco, 2026-12-23).
//
// A phone that turns out too slow goes one step down by itself, on the start
// screen, in the room and anywhere else (guardSpeed), and says so in a note
// (components/SmoothNote.tsx). That also holds for a step someone has picked:
// with full effects picked it used to stutter on for good (Marco, 2027-01-02:
// "ruckelt das von vorne bis hinten durchgehend"). Picked again after that, it stays.

export type EffectLevel = 'eco' | 'normal' | 'power';

const KEY = 'retromind.powerMode';
/** 'eco-power': eco, switched on from full effects, which come back afterwards.
 *  '0' is from before there were three steps: "power off", not a pick of normal. */
const STORED: Record<string, EffectLevel> = { '1': 'power', '0': 'normal', normal: 'normal', eco: 'eco', 'eco-auto': 'eco', 'eco-power': 'eco', 'normal-auto': 'normal', 'power-keep': 'power', 'normal-keep': 'normal' };
/** Set once a phone was too slow: what is picked from then on holds. */
const WARNED_KEY = 'retromind.powerMode.warned';
const listeners = new Set<() => void>();

function readRaw(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}
let raw = readRaw();
let level: EffectLevel = STORED[raw ?? ''] ?? 'normal';

const apply = () => {
  document.documentElement.classList.toggle('rm-lean', level !== 'power');
  document.documentElement.classList.toggle('rm-eco', level === 'eco');
};

function change(next: string) {
  raw = next;
  level = STORED[next] ?? 'normal';
  apply();
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  apply();
  // Switched in the other app, or another tab.
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) change(readRaw() ?? '');
  });
}

function store(next: string) {
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* not kept, still applies for this visit */
  }
  change(next);
}

export const effectLevel = (): EffectLevel => level;
export const isPowerMode = (): boolean => level === 'power';
export const isEco = (): boolean => level === 'eco';
/** Eco came by itself, because the phone was too slow. */
export const isEcoAuto = (): boolean => raw === 'eco-auto';

export function setEffectLevel(next: EffectLevel) {
  if (next === 'eco' && (level === 'power' || raw === 'eco-power')) return store('eco-power');
  let warned = false;
  try {
    warned = localStorage.getItem(WARNED_KEY) === '1';
  } catch {
    /* private mode */
  }
  store(next === 'eco' ? next : warned ? `${next}-keep` : next === 'power' ? '1' : next);
}

/** Eco off again: back to the step from before. It always went to normal, and
 *  the music videos under the ceiling, which need full effects, stayed off for
 *  good (Marco, 2026-12-29). */
export function leaveEco() {
  setEffectLevel(raw === 'eco-power' ? 'power' : 'normal');
}

/** What the phone was just relieved of, for the note. */
export interface Eased { from: EffectLevel; to: EffectLevel }
export const EASED_EVENT = 'rm-effects-eased';

/** Someone measured that this phone can't keep up: one step down. */
export function phoneTooSlow() {
  if (level === 'eco' || raw?.endsWith('-keep')) return;
  const from = level;
  const to: EffectLevel = from === 'power' ? 'normal' : 'eco';
  try {
    localStorage.setItem(WARNED_KEY, '1');
  } catch {
    /* private mode */
  }
  store(`${to}-auto`);
  window.dispatchEvent(new CustomEvent<Eased>(EASED_EVENT, { detail: { from, to } }));
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export const useEffectLevel = (): EffectLevel => useSyncExternalStore(subscribe, effectLevel, () => 'normal' as const);

/** Fewer than this many pictures a second is too slow. */
const TOO_SLOW_FPS = 24;
const WATCH_FRAMES = 45;
const WATCH_MS = 1800;

/** Watches the start screen for a moment; returns how to stop. The middle gap counts, so a single hitch does no harm. */
export function watchSpeed(): () => void {
  let raf = 0;
  let last = 0;
  let gaps: number[] = [];
  let since = 0;
  const step = (now: number) => {
    raf = requestAnimationFrame(step);
    const gap = now - last;
    last = now;
    // Back from the background: start over.
    if (document.hidden || gap > 2000) {
      gaps = [];
      since = now;
      return;
    }
    // A very slow phone never gets to that many: a few in that time tell enough.
    if (gaps.push(gap) < WATCH_FRAMES && (now - since < WATCH_MS || gaps.length < 5)) return;
    cancelAnimationFrame(raf);
    if (gaps.sort((a, b) => a - b)[gaps.length >> 1] > 1000 / TOO_SLOW_FPS) phoneTooSlow();
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/** So long one look lasts, and the pause before the next. */
const GUARD_MS = 3000;
const GUARD_EVERY_MS = 6000;
/** A picture that stands this long is seen as a jerk, a battery saver's 30 a second are not. */
const JERK_MS = 50;
/** This share of the time in jerks, twice running, is too much. */
const JERKY = 0.35;

/** Keeps an eye on how smoothly everything runs, for as long as the app is open. */
export function guardSpeed() {
  let bad = 0;
  const look = () => {
    if (document.hidden || level === 'eco' || raw?.endsWith('-keep')) {
      bad = 0;
      window.setTimeout(look, GUARD_EVERY_MS);
      return;
    }
    let first = 0;
    let last = 0;
    let jerks = 0;
    const step = (now: number) => {
      if (!first) first = last = now;
      const gap = now - last;
      last = now;
      // In the background meanwhile: this look does not count.
      if (gap > 2000 || document.hidden) {
        window.setTimeout(look, GUARD_EVERY_MS);
        return;
      }
      if (gap > JERK_MS) jerks += gap;
      if (now - first < GUARD_MS) {
        requestAnimationFrame(step);
        return;
      }
      bad = jerks / (now - first) > JERKY ? bad + 1 : 0;
      if (bad >= 2) {
        bad = 0;
        phoneTooSlow();
      }
      window.setTimeout(look, bad ? 1000 : GUARD_EVERY_MS);
    };
    requestAnimationFrame(step);
  };
  // Starting up, every phone is busy for a moment.
  window.setTimeout(look, 5000);
}
