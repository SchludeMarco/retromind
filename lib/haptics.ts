import { useSyncExternalStore } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { shakeScreen, stopShake } from './screenShake';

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
  stopShake();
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

// The motor already runs at full strength (HapticsPlugin.java), so stronger
// means longer (Marco, 2026-12-29: first "ein bisschen stärker", then
// "wirklich allgemein viel stärker"): a tap lasts over 100 ms. Within a
// pattern the pauses give up the time, so it stays in step with its sound.
const longer = (ms: number) => (ms < 150 ? 100 + ms * 0.6 : ms * 1.3);
const MIN_ON_MS = 65;
const MIN_OFF_MS = 30;
function strengthen(pattern: number[]): number[] {
  const p = [...pattern];
  for (let i = 0; i < p.length; i += 2) {
    const ms = p[i];
    if (ms <= 0) continue;
    const pause = p[i + 1];
    const room = pause === undefined ? Infinity : Math.max(0, pause - 50);
    p[i] = Math.round(Math.max(MIN_ON_MS, ms, Math.min(longer(ms), ms + room)));
    if (pause !== undefined) p[i + 1] = Math.max(MIN_OFF_MS, pause - (p[i] - ms));
  }
  return p;
}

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
export function vibrateFor(pattern: unknown, tick?: unknown) {
  const p = Array.isArray(pattern) ? pattern : [pattern];
  if (!p.length || p.length > 60 || !p.every((ms) => typeof ms === 'number' && ms >= 0 && ms <= 2000)) return;
  // Back to the Future doesn't say so, but its slider ticks are its shortest buzz.
  if (tick === true || tick === 'still' || (tick === undefined && p.length === 1 && p[0] <= 41)) vibrateTick(tick === 'still');
  else play(p as number[]);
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

/** `tick`: the light one for scrolling, sliders and typing; 'still' leaves the picture alone. */
function play(raw: number[], tick: boolean | 'still' = false) {
  if (off || typeof navigator === 'undefined') return;
  const p = tick ? [TICK_MS] : strengthen(raw);
  busyUntil = Date.now() + p.reduce((a, b) => a + b, 0);
  const parent = host();
  if (parent) {
    parent.postMessage({ type: 'rm-tt:buzz', pattern: raw, tick }, window.location.origin);
    return;
  }
  if (tick !== 'still') shakeScreen(p, tick);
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

const TICK_MS = 55;
let busyUntil = 0;

/** Buzz the phone (where it can) and shake the screen, unless vibration is switched off. On, off, on, … */
export function vibrate(pattern: number | number[]) {
  play(Array.isArray(pattern) ? pattern : [pattern]);
}

/** One hard shove with an aftershock: entering a time, and the singer shouting "RetroMind" in the intro (Marco, 2026-12-29). */
export const vibrateJolt = () => vibrate([600, 90, 300]);

/** "The power of your past", sung or whispered: it swells to the last word (Marco, 2026-12-29). */
export const vibrateSlogan = () => vibrate([220, 170, 220, 170, 650]);

/** A small buzz that never cuts off a bigger one still running. */
export function vibrateSoftly(ms: number) {
  if (Date.now() >= busyUntil) vibrate(ms);
}

/** One notch while scrolling, on a slider or for a letter typed. `still`: while aiming, the picture doesn't move. */
export function vibrateTick(still = false) {
  if (Date.now() >= busyUntil) play([TICK_MS], still ? 'still' : true);
}
