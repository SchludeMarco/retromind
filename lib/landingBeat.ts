import { loadRecording, sharedAudioContext } from './clockSounds';
import { isMusicDucked, isMusicHeld, isMusicQuiet, onMusicDuck, onMusicHold, onMusicQuiet, QUIET as HUSH } from './musicDuck';
import { isMuted, subscribeMuted } from './mute';

// The beat of the landing (lib/landing.ts). It sets in with the year, muffled
// like music behind a door, and carries on through the dark room, so nothing
// breaks off; turning up the radio opens it, and the chorus drops. It is
// Marco's own song "Iron House" (Google Flow Music), cut ahead into one file
// (scripts/render-beat.py), so the phone only plays it. Quiet when muted and
// under voices, and off when the apps' other layers are open.

export const BEAT_URL = '/audio/retromind-beat.mp3';
/** See scripts/render-beat.py: 125 bpm, the loop, then the chorus. */
const LOOP_FROM = 0.24;
const LOOP_SECONDS = 15.36;
const DROP_FROM = 15.84;
export const BEAT_S = 0.48;
const QUIET = { gain: 0.55, hz: 750 };
const LOUD = { gain: 0.9, hz: 16000 };

let running: { c: AudioContext; src: AudioBufferSourceNode; door: BiquadFilterNode; gain: GainNode; under: GainNode; t0: number } | null = null;
let wanted = false;
let stopTimer: number | undefined;
let fadeTimer: number | undefined;
/** It is on its way out already. */
let fading = false;

export const beatRuns = () => !!running;

/** Loaded during the start, after the start's own sounds (lib/preload.ts). */
export function preloadBeat(): Promise<unknown> {
  const c = sharedAudioContext();
  return c ? loadRecording(c, BEAT_URL) : Promise.resolve();
}

const under = () => (isMuted() || isMusicHeld() ? 0 : isMusicDucked() ? 0.35 : 1) * (isMusicQuiet() ? HUSH : 1);
const update = () => running?.under.gain.setTargetAtTime(under(), running.c.currentTime, isMuted() ? 0.03 : 0.2);
subscribeMuted(update);
onMusicDuck(update);
onMusicHold(update);
onMusicQuiet(update);

/** Sets the beat in, muffled. Nothing happens if it is running already. */
export function startBeat() {
  if (isMuted()) return;
  window.clearTimeout(stopTimer);
  window.clearTimeout(fadeTimer);
  fading = false;
  if (running) {
    setBeatDrive(0);
    return;
  }
  const c = sharedAudioContext();
  if (!c) return;
  wanted = true;
  void loadRecording(c, BEAT_URL).then((buffer) => {
    // Phones only play sound after a tap; without one it stays away.
    if (!buffer || !wanted || running || c.state !== 'running') return;
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = LOOP_FROM;
    src.loopEnd = LOOP_FROM + LOOP_SECONDS;
    const door = c.createBiquadFilter();
    door.type = 'lowpass';
    door.frequency.value = QUIET.hz;
    const gain = c.createGain();
    gain.gain.value = 0.0001;
    const g = c.createGain();
    g.gain.value = under();
    src.connect(door).connect(gain).connect(g).connect(c.destination);
    const t0 = c.currentTime + 0.02;
    src.start(t0, LOOP_FROM);
    gain.gain.setTargetAtTime(QUIET.gain, t0, 0.05);
    running = { c, src, door, gain, under: g, t0 };
  });
}

/** 0: muffled, 1: turned up all the way. */
export function setBeatDrive(k: number) {
  if (!running) return;
  const { c, door, gain } = running;
  const now = c.currentTime;
  door.frequency.cancelScheduledValues(now);
  gain.gain.cancelScheduledValues(now);
  door.frequency.setTargetAtTime(QUIET.hz * (LOUD.hz / QUIET.hz) ** (k * k), now, 0.04);
  gain.gain.setTargetAtTime(QUIET.gain + (LOUD.gain - QUIET.gain) * k, now, 0.04);
}

/** The chorus sets in on the next beat; returns how long until then (ms). */
export function dropBeat(): number {
  const r = running;
  if (!r) return 0;
  setBeatDrive(1);
  const wait = msToBeat(40, 0) / 1000;
  const at = r.c.currentTime + wait;
  const src = r.c.createBufferSource();
  src.buffer = r.src.buffer;
  src.connect(r.door);
  src.start(at, DROP_FROM);
  r.src.stop(at);
  r.src = src;
  return wait * 1000;
}

/** Fades out over `seconds`, after `wait` seconds. */
export function fadeBeat(seconds = 2, wait = 0) {
  wanted = false;
  fading = true;
  window.clearTimeout(fadeTimer);
  window.clearTimeout(stopTimer);
  if (!running) return;
  fadeTimer = window.setTimeout(() => {
    const r = running;
    if (!r) return;
    r.gain.gain.cancelScheduledValues(r.c.currentTime);
    r.gain.gain.setTargetAtTime(0, r.c.currentTime, seconds / 4);
    stopTimer = window.setTimeout(() => {
      r.src.stop();
      r.under.disconnect();
      if (running === r) running = null;
    }, seconds * 1000 + 200);
  }, wait * 1000);
}

/** The landing is over: whatever still plays of it goes, unless it is fading already. */
export function endBeat() {
  if (!fading) fadeBeat(4);
}

/** How long until the first beat at least `min` ms from now; `free` without a beat. */
export function msToBeat(min: number, free: number): number {
  if (!running) return free;
  const at = running.c.currentTime - running.t0 + min / 1000;
  return Math.max(0, (Math.ceil(at / BEAT_S) * BEAT_S + running.t0 - running.c.currentTime) * 1000);
}

/** A light goes on: the clack of a big switch over a deep hit, the last one biggest. */
export function strikeLight(n: number) {
  if (isMuted()) return;
  const c = sharedAudioContext();
  if (!c || c.state !== 'running') return;
  const t = c.currentTime;
  const last = n >= 5;
  const out = c.createGain();
  out.gain.value = last ? 0.75 : 0.5;
  out.connect(c.destination);
  const clack = c.createBufferSource();
  const len = Math.floor(c.sampleRate * 0.06);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 6;
  clack.buffer = buf;
  const band = c.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 1500 + n * 220;
  clack.connect(band).connect(out);
  clack.start(t);
  const hit = c.createOscillator();
  const g = c.createGain();
  hit.type = 'triangle';
  const long = last ? 1.4 : 0.4;
  hit.frequency.setValueAtTime(190 + n * 18, t);
  hit.frequency.exponentialRampToValueAtTime(48, t + long * 0.6);
  g.gain.setValueAtTime(0.9, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  hit.connect(g).connect(out);
  hit.start(t);
  hit.stop(t + long);
  window.setTimeout(() => out.disconnect(), long * 1000 + 200);
}
