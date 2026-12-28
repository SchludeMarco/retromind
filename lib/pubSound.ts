import { useSyncExternalStore } from 'react';
import { loadRecording, sharedAudioContext } from './clockSounds';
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

function read(): boolean {
  try {
    return localStorage.getItem(KEY) !== '0';
  } catch {
    return true;
  }
}

const running = new Map<TrackId, { src: AudioBufferSourceNode; gain: GainNode; stop?: number }>();
const starting = new Set<TrackId>();

const level = (id: TrackId) => (!inside || isMuted() || (id === 'waltz' && !on) ? 0 : TRACKS[id].gain() * (isMusicDucked() ? 0.3 : 1));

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
    src.connect(gain).connect(c.destination);
    src.start(0, LEAD);
    running.set(id, { src, gain });
    update();
  });
}

/** One stands in the pub, or has left it. */
export function setInPub(next: boolean) {
  if (next === inside) return;
  inside = next;
  update();
}

/** The bell over the door and its old wood; going out, it falls shut. */
export function doorSound(entering: boolean) {
  if (entering) {
    tone(2093, 2080, 0.7, 'sine', 0.07);
    tone(2637, 2620, 0.8, 'sine', 0.06, 0.13);
    tone(2093, 2080, 0.6, 'sine', 0.035, 0.3);
    for (let i = 0; i < 6; i++) tone(150 + i * 17 + Math.random() * 25, 175 + i * 17, 0.09, 'sawtooth', 0.018, i * 0.085);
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
