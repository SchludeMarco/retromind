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
// A phone that turns out too slow, on the start screen or in the room, goes to
// eco by itself, unless someone has picked a step.

export type EffectLevel = 'eco' | 'normal' | 'power';

const KEY = 'retromind.powerMode';
/** 'eco-power': eco, switched on from full effects, which come back afterwards.
 *  '0' is from before there were three steps: "power off", not a pick of normal. */
const STORED: Record<string, EffectLevel> = { '1': 'power', '0': 'normal', normal: 'normal', eco: 'eco', 'eco-auto': 'eco', 'eco-power': 'eco' };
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
  store(next === 'power' ? '1' : next);
}

/** Eco off again: back to the step from before. It always went to normal, and
 *  the music videos under the ceiling, which need full effects, stayed off for
 *  good (Marco, 2026-12-29). */
export function leaveEco() {
  setEffectLevel(raw === 'eco-power' ? 'power' : 'normal');
}

/** Someone measured that this phone can't keep up. */
export function phoneTooSlow() {
  if (level === 'normal' && raw !== 'normal') store('eco-auto');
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
