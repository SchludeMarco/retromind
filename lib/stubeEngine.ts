import { useSyncExternalStore } from 'react';
import { loadRecording, sharedAudioContext } from './clockSounds';
import { isMusicDucked, isMusicHeld, isMusicQuiet, onMusicDuck, onMusicHold, onMusicQuiet, QUIET } from './musicDuck';
import { isMuted, subscribeMuted } from './mute';
import { whenRunning } from './startupFade';

// A quiet engine idling in the Stube (Marco, 2026-12-23: "In der Stube sollte
// immer ein leiser Motorensound mitlaufen. Ich bin mir nur nicht sicher, ob
// das die Musik irgendwie beeinträchtigt. Also sollte eigentlich problemlos
// abschaltbar sein"): the idle of the same VW Golf that starts the app
// (lib/clockSounds.ts), as a loop. It steps back further while music plays
// and is silent under voices, TV, news and the other apps' layers. It runs
// through Web Audio, not an audio element, so it is no media player of its
// own that would take the sound away from Spotify. One switch under the room
// (components/EngineSwitch.tsx), remembered on this device.

const URL = '/audio/retromind-idle-loop.mp3';
// The file has a quarter second of the loop's end before it and of its start
// after it, so the silence MP3 adds at the edges is never heard.
const LOOP_FROM = 0.25;
const LOOP_SECONDS = 4.113787;
const GAIN = 0.3;
const GAIN_UNDER_MUSIC = 0.13;

const KEY = 'retromind.engine';
const listeners = new Set<() => void>();
let on = read();
let inRoom = false;
let music = false;

function read(): boolean {
  try {
    return localStorage.getItem(KEY) !== '0';
  } catch {
    return true;
  }
}

export function setEngineOn(next: boolean) {
  on = next;
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* not kept, still applies for this visit */
  }
  listeners.forEach((fn) => fn());
  update();
}

export function useEngineOn(): boolean {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => on,
    () => true
  );
}

/** From the app: whether the Stube is in front, and whether music plays. */
export function setEngineScene(room: boolean, musicPlays: boolean) {
  inRoom = room;
  music = musicPlays;
  update();
}

let running: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
let starting = false;
let stopTimer: number | undefined;

const level = () => (!on || !inRoom || isMuted() || isMusicHeld() || isMusicDucked() ? 0 : (music ? GAIN_UNDER_MUSIC : GAIN) * (isMusicQuiet() ? QUIET : 1));

function glide(c: AudioContext, gain: GainNode, to: number) {
  gain.gain.cancelScheduledValues(c.currentTime);
  gain.gain.setTargetAtTime(to, c.currentTime, to ? 0.5 : 0.12);
}

function update() {
  const to = level();
  if (!running) {
    if (to) void start();
    return;
  }
  const c = running.gain.context as AudioContext;
  glide(c, running.gain, to);
  window.clearTimeout(stopTimer);
  // Silent for a while: stop it, so it costs no battery.
  if (!to)
    stopTimer = window.setTimeout(() => {
      running?.src.stop();
      running?.gain.disconnect();
      running = null;
    }, 1500);
}

async function start() {
  if (starting) return;
  starting = true;
  const c = sharedAudioContext();
  const buffer = c && (await loadRecording(c, URL));
  if (!c || !buffer) {
    starting = false;
    return;
  }
  // Phones only play sound after a first tap on the page.
  const wake = () => void c.resume().catch(() => undefined);
  if (c.state !== 'running') window.addEventListener('pointerup', wake, { once: true, capture: true });
  whenRunning(c, () => {
    starting = false;
    if (running || !level()) return;
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = LOOP_FROM;
    src.loopEnd = LOOP_FROM + LOOP_SECONDS;
    const gain = c.createGain();
    gain.gain.value = 0;
    src.connect(gain).connect(c.destination);
    src.start(0, LOOP_FROM);
    running = { src, gain };
    glide(c, gain, level());
  });
}

subscribeMuted(update);
onMusicHold(update);
onMusicDuck(update);
onMusicQuiet(update);
