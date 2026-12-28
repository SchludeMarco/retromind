import { useSyncExternalStore } from 'react';
import { loadRecording, sharedAudioContext } from './clockSounds';
import { vibrate } from './haptics';
import { holdMusicFor, isMusicDucked, onMusicDuck } from './musicDuck';
import { getMusicVolume, onMusicVolume } from './musicVolume';
import { isMuted, subscribeMuted } from './mute';
import { noise, tone } from './roomGames';
import { whenRunning } from './startupFade';

// What one hears in the hobby room, which is a corner pub (Marco, 2026-12-28:
// "die Musik so wie in einer Kneipe früher", "wenn man den Raum verlässt soll
// alles wieder wie gewohnt werden"): a waltz from the music box and the murmur
// of the guests, both computed by scripts/kneipe-ton.py. While one is inside,
// RetroMind's own music waits; outside it comes back as it was. A tap on the
// music box switches the waltz off, and one's own music plays in the pub.

// The files carry a quarter second of the loop's end before it and of its
// start after it, so the silence MP3 adds at the edges is never heard.
const LEAD = 0.25;
const TRACKS = {
  waltz: { url: '/audio/kneipe-walzer.mp3', seconds: 41.86045351473923, gain: () => 0.42 * getMusicVolume() },
  guests: { url: '/audio/kneipe-gemurmel.mp3', seconds: 24, gain: () => 0.1 },
};
type TrackId = keyof typeof TRACKS;

const KEY = 'retromind.pubmusic';
const listeners = new Set<() => void>();
let on = read();
let inside = false;
/** One stands in front of its door: the guests are heard through the wood. */
let near = false;

function read(): boolean {
  try {
    return localStorage.getItem(KEY) !== '0';
  } catch {
    return true;
  }
}

const running = new Map<TrackId, { src: AudioBufferSourceNode; gain: GainNode; wall: BiquadFilterNode; stop?: number }>();
const starting = new Set<TrackId>();

const level = (id: TrackId) => ((!inside && !(near && id === 'guests')) || isMuted() || (id === 'waltz' && !on) ? 0 : TRACKS[id].gain() * (isMusicDucked() ? 0.3 : 1));

function update() {
  holdMusicFor('pub', inside && on);
  (Object.keys(TRACKS) as TrackId[]).forEach((id) => {
    const to = level(id);
    const r = running.get(id);
    if (!r) {
      if (to) void start(id);
      return;
    }
    const t = r.gain.context.currentTime;
    r.wall.frequency.cancelScheduledValues(t);
    r.wall.frequency.setTargetAtTime(inside ? 18000 : 320, t, 0.25);
    r.gain.gain.cancelScheduledValues(t);
    r.gain.gain.setTargetAtTime(to, t, to ? 0.7 : 0.35);
    window.clearTimeout(r.stop);
    // Silent for a while: stopped, so it costs no battery.
    if (!to)
      r.stop = window.setTimeout(() => {
        r.src.stop();
        r.gain.disconnect();
        running.delete(id);
      }, 2500);
  });
}

async function start(id: TrackId) {
  if (starting.has(id)) return;
  starting.add(id);
  const { url, seconds } = TRACKS[id];
  const c = sharedAudioContext();
  const buffer = c && (await loadRecording(c, url));
  if (!c || !buffer) {
    starting.delete(id);
    return;
  }
  // Phones only play sound after a first tap on the page.
  if (c.state !== 'running') window.addEventListener('pointerup', () => void c.resume().catch(() => undefined), { once: true, capture: true });
  whenRunning(c, () => {
    starting.delete(id);
    if (running.has(id) || !level(id)) return;
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = LEAD;
    src.loopEnd = LEAD + seconds;
    const gain = c.createGain();
    gain.gain.value = 0;
    const wall = c.createBiquadFilter();
    wall.type = 'lowpass';
    wall.frequency.value = inside ? 18000 : 320;
    src.connect(wall).connect(gain).connect(c.destination);
    src.start(0, LEAD);
    running.set(id, { src, gain, wall });
    update();
  });
}

/** One stands in the pub, or has left it. */
export function setInPub(next: boolean) {
  if (next === inside) return;
  inside = next;
  update();
}

/** One stands in front of the door, or has walked on. */
export function setNearPub(next: boolean) {
  if (next === near) return;
  near = next;
  update();
}

/** The handle goes down, the latch gives, and old hinges creak. */
export function openSound() {
  noise(1900, 0.05, 0.3, 1.5);
  window.setTimeout(() => {
    noise(420, 0.08, 0.5, 1);
    vibrate(18);
  }, 330);
  for (let i = 0; i < 11; i++) tone(210 + Math.sin(i * 0.9) * 60 + Math.random() * 30, 240 + Math.sin(i * 0.9 + 0.8) * 60, 0.1, 'sawtooth', 0.016 + 0.006 * Math.sin(i), 0.45 + i * 0.09);
}

/** The bell over the door; going out, it falls shut. */
export function doorSound(entering: boolean) {
  if (entering) {
    tone(2093, 2080, 0.7, 'sine', 0.07);
    tone(2637, 2620, 0.8, 'sine', 0.06, 0.13);
    tone(2093, 2080, 0.6, 'sine', 0.035, 0.3);
    // The bulb flickers on.
    window.setTimeout(() => noise(3800, 0.05, 0.1, 2), 420);
    window.setTimeout(() => noise(3400, 0.07, 0.12, 2), 640);
  } else {
    noise(130, 0.2, 0.5, 0.8);
    tone(95, 55, 0.22, 'sine', 0.2);
    tone(2349, 2335, 0.5, 'sine', 0.035, 0.06);
  }
}

export function togglePubMusic(): boolean {
  on = !on;
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* not kept, still applies for this visit */
  }
  // A coin, a click, the arm of the record player.
  tone(2900, 2500, 0.09, 'triangle', 0.08);
  window.setTimeout(() => noise(on ? 900 : 500, 0.09, 0.3, 1.2), 160);
  listeners.forEach((fn) => fn());
  update();
  return on;
}

export function usePubMusic(): boolean {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => on,
    () => true
  );
}

subscribeMuted(update);
onMusicDuck(update);
onMusicVolume(update);
