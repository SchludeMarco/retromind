import { useSyncExternalStore } from 'react';
import type React from 'react';
import { getLang } from './i18n';
import { getTheme } from './theme';

// Back to the Future (repo SchludeMarco/retromind-back-to-the-future,
// Marco 2026-12-16): the future-only app that replaced RetroMind Horizon
// ("Horizon einfach aus der App kriegen … der App-Teil sollte Back to the
// Future heißen … nur noch um die Zukunft"). Like Horizon before it (repo
// retromind---timetravel, 2026-12-11 to 2026-12-16) it uses the shared guest
// list, so the way in goes through this domain's door (api/admin.js
// "?view=pass"), which hands the guest over with a one-time code.
//
// It opens over this page (components/TimetravelPortal.tsx) with a time-jump
// animation, and the music here keeps playing. It stays its own app and repo.
// A middle click or Ctrl/Cmd click on a link still opens a tab. (The names in
// the code still say "Timetravel", the module's first name.)

export const TIMETRAVEL_URL = 'https://retromind-back-to-the-future.vercel.app/';
export const TIMETRAVEL_ORIGIN = new URL(TIMETRAVEL_URL).origin;

/** The app's areas: time jump, think lab, confirmed, guesses & what if, time capsule. */
export type TimetravelArea = 'sprung' | 'labor' | 'fest' | 'vermutung' | 'kapsel';

/** The door for a new tab (fallback, middle click). */
export function timetravelHref(area?: TimetravelArea): string {
  const to = `${TIMETRAVEL_URL}?lang=${getLang()}`;
  return `/api/admin?view=pass&to=${encodeURIComponent(to)}${area ? `#${area}` : ''}`;
}

/** The door for the layer inside this page: embedded, in this design. */
export function timetravelEmbedSrc(area?: TimetravelArea): string {
  const to = new URL(TIMETRAVEL_URL);
  to.searchParams.set('embed', '1');
  to.searchParams.set('lang', getLang());
  to.searchParams.set('theme', getTheme());
  if (area) to.searchParams.set('area', area);
  return `/api/admin?view=pass&to=${encodeURIComponent(to.toString())}`;
}

const OPENED_KEY = 'retromind.bttf.opened';

/** Whether it has been opened from here before (the "New" marks). */
export function timetravelOpened(): boolean {
  try {
    return localStorage.getItem(OPENED_KEY) === '1';
  } catch {
    return true;
  }
}

/** Remembers that it was opened. */
export function markTimetravelOpened() {
  try {
    localStorage.setItem(OPENED_KEY, '1');
  } catch {
    /* ignore */
  }
}

/* ---------- the layer's state (components/TimetravelPortal.tsx) ---------- */

export type TimetravelRequest = {
  open: boolean;
  area?: TimetravelArea;
  /** Where the tap was: the time tunnel opens from there. */
  from: { x: number; y: number } | null;
  /** Counts the requests, so the same area twice still reaches the layer. */
  seq: number;
};

let state: TimetravelRequest = { open: false, from: null, seq: 0 };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

type From = { clientX: number; clientY: number; currentTarget?: unknown } | Element | null;

function pointOf(from?: From) {
  if (!from) return null;
  if (!(from instanceof Element) && (from.clientX || from.clientY)) return { x: from.clientX, y: from.clientY };
  // A key press has no position: use the middle of the link instead.
  const el = from instanceof Element ? from : from.currentTarget instanceof Element ? from.currentTarget : null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Opens Timetravel over this page (optionally in one area, from a tap). */
export function openTimetravel(area?: TimetravelArea, from?: From) {
  markTimetravelOpened();
  state = { open: true, area, from: pointOf(from), seq: state.seq + 1 };
  emit();
}

/** Back into RetroMind (the layer runs its animation backwards). */
export function closeTimetravel() {
  if (!state.open) return;
  state = { ...state, open: false };
  emit();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useTimetravelRequest(): TimetravelRequest {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** Props for a link into Timetravel: a normal click opens the layer, a
 *  middle or Ctrl/Cmd click still opens a new tab. */
export function timetravelLinkProps(area?: TimetravelArea) {
  return {
    href: timetravelHref(area),
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        markTimetravelOpened();
        return;
      }
      e.preventDefault();
      openTimetravel(area, e);
    },
  };
}
