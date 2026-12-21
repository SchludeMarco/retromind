import { useSyncExternalStore } from 'react';

// One app-wide "vibration off" switch, next to the sound switch (lib/mute.ts),
// shared by every RetroMind module on this origin (Marco, 2026-12-21: on the
// start screen "ein Button für vibrieren aus … die Buttons sollen sofort
// arbeiten"). Every buzz in the app goes through vibrate() below, so turning
// it off stops a running vibration at once and keeps every later one quiet.

const KEY = 'retromind.noVibration';
const listeners = new Set<() => void>();
let off = readInitial();

function readInitial(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    const next = e.newValue === '1';
    if (next === off) return;
    off = next;
    if (off) stop();
    listeners.forEach((fn) => fn());
  });
}

function stop() {
  try {
    navigator.vibrate?.(0);
  } catch {
    /* not supported */
  }
}

/** Whether the visitor switched vibration off. */
export function isVibrationOff(): boolean {
  return off;
}

export function setVibrationOff(on: boolean) {
  if (on === off) return;
  off = on;
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* storage unavailable — still applies for this visit */
  }
  if (on) stop();
  listeners.forEach((fn) => fn());
}

export function subscribeVibration(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** React binding: true while vibration is switched off. */
export function useVibrationOff(): boolean {
  return useSyncExternalStore(subscribeVibration, isVibrationOff, () => false);
}

/** Buzz the phone (where it can), unless vibration is switched off. */
export function vibrate(pattern: number | number[]) {
  if (off || typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* some browsers refuse without a user gesture */
  }
}
