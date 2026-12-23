import { useSyncExternalStore } from 'react';
import './lean.css';

// Power mode (Marco, 2026-12-23: "in den Optionen sowas wie ein Power-Modus …
// dass eben viel mehr gerechnet wird vom Handy, wenn man das will"). Off, the
// normal case, both apps run lean: the page carries the class rm-lean, and
// lean.css leaves out what a phone has to redraw picture by picture (glowing
// shadows, colour filters, blurred panes); smoke, sparks, fireworks and the
// wind in the room are drawn coarser. On, everything runs in full. It belongs
// to the device, not the account (lib/sync.ts DEVICE_ONLY): a strong tablet
// and a weak phone each keep their own.

const KEY = 'retromind.powerMode';
const listeners = new Set<() => void>();
let on = read();

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

const apply = () => document.documentElement.classList.toggle('rm-lean', !on);

if (typeof window !== 'undefined') {
  apply();
  // Switched in the other app, or another tab.
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return;
    on = read();
    apply();
    listeners.forEach((fn) => fn());
  });
}

export const isPowerMode = (): boolean => on;

export function setPowerMode(next: boolean) {
  if (next === on) return;
  on = next;
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* not kept, still applies for this visit */
  }
  apply();
  listeners.forEach((fn) => fn());
}

export function usePowerMode(): boolean {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    isPowerMode,
    () => false
  );
}
