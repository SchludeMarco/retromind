import { useSyncExternalStore } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';

// One app-wide "vibration off" switch, next to the sound switch (lib/mute.ts),
// shared by every RetroMind module on this origin (Marco, 2026-12-21: on the
// start screen "ein Button für vibrieren aus … die Buttons sollen sofort
// arbeiten"). Every buzz in the app goes through vibrate() below, so turning
// it off stops a running vibration at once and keeps every later one quiet.

// The Android app's own plugin (android-app/native/HapticsPlugin.java, APKs
// since 2026-12-29) also buzzes before the first touch, which browsers and
// the WebView refuse. Everywhere else navigator.vibrate does the job.
const Native = registerPlugin<{
  vibrate(options: { pattern: number[] }): Promise<void>;
  cancel(): Promise<void>;
}>('RetroHaptics');
const hasNative = () => Capacitor.isPluginAvailable('RetroHaptics');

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
  busyUntil = 0;
  if (hasNative()) {
    void Native.cancel().catch(() => undefined);
    return;
  }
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

// A phone's motor needs about 30 ms to get going: the 6 to 25 ms buzzes all
// over the app could not be felt (Marco, 2026-12-29: "dann aber gar nicht
// mehr", "dürfte ruhig ein bisschen stärker sein"). Short ones are
// stretched, still in order of strength.
const feelable = (ms: number) => (ms > 0 && ms < 80 ? Math.round(40 + ms * 0.5) : ms);

// The Gaming edition inside RetroMind's layer (gaming/lib/embedded.ts) lets
// RetroMind buzz: only the app's main page reaches the Android plugin.
function host(): Window | null {
  try {
    return window.parent !== window && window.parent.location.origin === window.location.origin ? window.parent : null;
  } catch {
    return null;
  }
}

/** RetroMind's side: buzz for an app in its layer (rm-tt:buzz), kept within bounds. */
export function vibrateFor(pattern: unknown) {
  const p = Array.isArray(pattern) ? pattern : [pattern];
  if (!p.length || p.length > 60 || !p.every((ms) => typeof ms === 'number' && ms >= 0 && ms <= 2000)) return;
  play(p as number[]);
}

// Android files every vibration of up to a second under "touch feedback" and
// drops it when that is off in the phone's settings. Only the long ones at the
// start came through (Marco, 2026-12-29: "eben nur ganz am Anfang"). A silent
// tail makes short ones count as long; the next buzz simply replaces it.
const TOUCH_FEEDBACK_MS = 1000;
function outlastTouchFeedback(p: number[]): number[] {
  const rest = TOUCH_FEEDBACK_MS + 100 - p.reduce((a, b) => a + b, 0);
  if (rest <= 0) return p;
  // On, off, on, …: an even length already ends with a pause.
  return p.length % 2 ? [...p, rest] : [...p.slice(0, -1), p[p.length - 1] + rest];
}

function play(p: number[]) {
  if (off || typeof navigator === 'undefined') return;
  busyUntil = Date.now() + p.reduce((a, b) => a + b, 0);
  const parent = host();
  if (parent) {
    parent.postMessage({ type: 'rm-tt:buzz', pattern: p }, window.location.origin);
    return;
  }
  if (hasNative()) {
    void Native.vibrate({ pattern: outlastTouchFeedback(p) }).catch(() => undefined);
    return;
  }
  try {
    navigator.vibrate?.(p);
  } catch {
    /* some browsers refuse without a user gesture */
  }
}

let busyUntil = 0;

/** Buzz the phone (where it can), unless vibration is switched off. */
export function vibrate(pattern: number | number[]) {
  // On, off, on, …: only the "on" parts are stretched.
  play((Array.isArray(pattern) ? pattern : [pattern]).map((ms, i) => (i % 2 ? ms : feelable(ms))));
}

/** One hard shove with an aftershock: entering a time, and the singer shouting "RetroMind" in the intro (Marco, 2026-12-29). */
export const vibrateJolt = () => vibrate([400, 70, 150]);

/** A small buzz that never cuts off a bigger one still running. */
export function vibrateSoftly(ms: number) {
  if (Date.now() >= busyUntil) vibrate(ms);
}
