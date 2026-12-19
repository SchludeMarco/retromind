import type React from 'react';
import { setOffstage } from '../../lib/mute';

// Gaming as part of RetroMind (Marco, 2026-12-19: "RetroMind Gaming sollte
// gleich mit RetroMind verbunden sein wie zurück in die Zukunft"). RetroMind
// opens this edition over its own page, in a layer with a time-jump
// animation (components/TimetravelPortal.tsx, kind "gaming"), from the same
// origin's /gaming/?embed=1. In there the edition says hello when it is
// ready, and every "Back to RetroMind" asks the layer to jump back instead of
// loading RetroMind a second time inside the frame.

const KEY = 'retromind.gaming.embedded';

function readInitial(): boolean {
  if (typeof window === 'undefined') return false;
  let inFrame = false;
  try {
    inFrame = window.parent !== window && window.parent.location.origin === window.location.origin;
  } catch {
    inFrame = false;
  }
  if (!inFrame) return false;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('embed') === '1') {
      sessionStorage.setItem(KEY, '1');
      url.searchParams.delete('embed');
      url.searchParams.delete('lang');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
      return true;
    }
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

const embedded = readInitial();

// The layer stays loaded after it closes, only hidden: RetroMind says when
// it closes and opens again, and the hall stays silent in between.
if (embedded && typeof window !== 'undefined') {
  window.addEventListener('message', (e: MessageEvent) => {
    if (e.origin !== window.location.origin || e.source !== window.parent) return;
    const type = (e.data as { type?: string } | null)?.type;
    if (type === 'rm-tt:hidden') setOffstage(true);
    else if (type === 'rm-tt:unhidden') setOffstage(false);
  });
}

/** Whether this edition runs inside RetroMind's layer. */
export function isEmbedded(): boolean {
  return embedded;
}

function tell(type: string) {
  try {
    window.parent.postMessage({ type }, window.location.origin);
  } catch {
    /* parent gone */
  }
}

/** Tells RetroMind the edition is there (the jump may land). */
export function sayReady() {
  if (embedded) tell('rm-tt:ready');
}

/** Asks RetroMind to jump back (the layer closes). */
export function backToRetroMind() {
  tell('rm-tt:close');
}

/** onClick for a "Back to RetroMind" link: inside the layer it jumps back. */
export function onBackClick(e: React.MouseEvent<HTMLAnchorElement>, rebuild: () => string) {
  if (embedded && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
    e.preventDefault();
    backToRetroMind();
    return;
  }
  e.currentTarget.href = rebuild();
}
