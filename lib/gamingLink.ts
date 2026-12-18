import { useSyncExternalStore } from 'react';
import type React from 'react';
import { withMuteParam } from './mute';
import { withGoogleParam } from './googleLogin';
import { getLang } from './i18n';

// The way from the Zeitreise into RetroMind – Gaming, shared by every door
// on the start page (joystick corner, arcade machine in the Stube, quick
// access, the album's arcade card).
//
// Since 2026-12-19 (Marco: "RetroMind Gaming sollte gleich mit RetroMind
// verbunden sein wie zurück in die Zukunft. Auch dieser App-Teil soll dazu
// gehören") Gaming opens over this page like Back to the Future
// (components/TimetravelPortal.tsx, kind "gaming"): a jump into the arcade
// years with sound, and back again. The main project serves the edition at
// /gaming/ on this same origin, so the layer loads it from there: the guest
// cookie, the language and the mute choice are already shared, no guest pass
// needed. A middle click or Ctrl/Cmd click still opens a tab, and the old
// address on its own domain stays the fallback.
export const GAMING_URL = 'https://retromind-gaming.vercel.app/?from=zeitreise';

/** The edition's own domain (new tab, fallback). */
export function gamingHref(): string {
  return withGoogleParam(withMuteParam(GAMING_URL));
}

/** Where the layer loads Gaming from: this origin's /gaming/, embedded. */
export function gamingEmbedSrc(): string {
  return `/gaming/?embed=1&from=zeitreise&lang=${getLang()}`;
}

export const GAMING_ORIGIN = typeof window !== 'undefined' ? window.location.origin : '';

/* ---------- the layer's state (components/TimetravelPortal.tsx) ---------- */

export type GamingRequest = {
  open: boolean;
  area?: undefined;
  /** Where the tap was: the jump opens from there. */
  from: { x: number; y: number } | null;
  seq: number;
};

let state: GamingRequest = { open: false, from: null, seq: 0 };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

type From = { clientX: number; clientY: number; currentTarget?: unknown } | Element | null;

function pointOf(from?: From) {
  if (!from) return null;
  if (!(from instanceof Element) && (from.clientX || from.clientY)) return { x: from.clientX, y: from.clientY };
  const el = from instanceof Element ? from : from.currentTarget instanceof Element ? from.currentTarget : null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

/** Opens Gaming over this page (from a tap or an element). */
export function openGaming(from?: From) {
  state = { open: true, from: pointOf(from), seq: state.seq + 1 };
  emit();
}

/** Back into RetroMind (the layer runs its jump backwards). */
export function closeGaming() {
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

export function useGamingRequest(): GamingRequest {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

/** Props for a link into Gaming: a normal click opens the layer, a middle or
 *  Ctrl/Cmd click still opens the edition in a new tab. */
export function gamingLinkProps() {
  return {
    href: gamingHref(),
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        e.currentTarget.href = gamingHref();
        return;
      }
      e.preventDefault();
      openGaming(e);
    },
  };
}
