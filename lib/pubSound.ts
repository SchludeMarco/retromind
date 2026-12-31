import { useSyncExternalStore } from 'react';
import { loadRecording, sharedAudioContext } from './clockSounds';
import { vibrate } from './haptics';
import { holdMusicFor, isMusicDucked, onMusicDuck, quietMusic } from './musicDuck';
import { getMusicVolume, onMusicVolume } from './musicVolume';
import { isMuted, subscribeMuted } from './mute';
import { noise, tone } from './roomGames';
import { whenRunning } from './startupFade';

// What one hears in the hobby room, which is a corner pub (Marco, 2026-12-28:
// "die Musik so wie in einer Kneipe früher", "wenn man den Raum verlässt soll
// alles wieder wie gewohnt werden"): a soul ballad from the music box
// (scripts/kneipe-ballade.py) and a real bar with clinking glasses
// (scripts/kneipe-bar.py). Until that evening it was a computed waltz. While one is inside,
// RetroMind's own music waits; outside it comes back as it was. A tap on the
// music box switches the ballad off, and one's own music plays in the pub until
// one leaves; the next visit begins with the ballad again (Marco, 2026-12-28: "kommt
// jetzt irgendwie überhaupt gar keine Musik von alleine").

// The files carry a quarter second of the loop's end before it and of its
// start after it, so the silence MP3 adds at the edges is never heard.
const LEAD = 0.25;
const TRACKS = {
  // The music slider only makes it a little quieter, never silent: with the
  // Spotify app in the background the player shows no slider, and one left at
  // zero kept the music box quiet without anybody seeing why (Marco, 2026-12-28).
  // Sound off and a tap on the music box silence it.
  ballad: { url: '/audio/kneipe-ballade.mp3', seconds: 672001 / 44100, gain: () => 0.95 * Math.max(0.75, Math.sqrt(getMusicVolume())) },
  // A real bar, from a recording Marco picked (scripts/kneipe-bar.py).
  bar: { url: '/audio/kneipe-bar.mp3', seconds: 32, gain: () => 0.36 },
};
type TrackId = keyof typeof TRACKS;

const listeners = new Set<() => void>();
let on = true;
let inside = false;
/** The door swings open: the ballad comes out, and one's own music fades. */
let opening = false;
/** One stands in front of its door: the ballad and the guests are heard through the wood. */
let near = false;

const running = new Map<TrackId, { src: AudioBufferSourceNode; gain: GainNode; wall: BiquadFilterNode; stop?: number }>();
const starting = new Set<TrackId>();

// Quiet, but clearly there on a phone's small speaker, which plays next to nothing
// of what is below 500 Hz (Marco, 2026-12-30: "die Musik, die aus der Kneipe
// rauskommt, die sollte lauter werden. Leise hörbar").
const DOOR_MIX: Record<TrackId, number> = { ballad: 0.62, bar: 0.6 };
const level = (id: TrackId) => ((!inside && !opening && !near) || isMuted() || (id === 'ballad' && !on) ? 0 : TRACKS[id].gain() * (isMusicDucked() ? 0.3 : 1) * (inside ? 1 : opening ? 0.75 : DOOR_MIX[id]));
/** Through the shut door only what is deep, through the open one much more. */
const wallAt = () => (inside ? 18000 : opening ? 3200 : 1600);

// Everything together stays below the limit, however many sounds meet.
let bus: DynamicsCompressorNode | null = null;
function output(c: AudioContext): AudioNode {
  if (bus?.context === c) return bus;
  bus = c.createDynamicsCompressor();
  bus.threshold.value = -9;
  bus.knee.value = 6;
  bus.ratio.value = 12;
  bus.attack.value = 0.004;
  bus.release.value = 0.2;
  bus.connect(c.destination);
  return bus;
}

let waking = false;
/** Phones only play sound after a tap, and take it away again in the background. */
function wake(c: AudioContext) {
  if (c.state === 'running') return;
  void c.resume().then(update).catch(() => undefined);
  if (waking) return;
  waking = true;
  window.addEventListener(
    'pointerup',
    () => {
      waking = false;
      if (inside || near || opening) wake(c);
    },
    { once: true, capture: true }
  );
}

// Now and then somebody clinks glasses, sometimes with a "Cheers!", and always
// when one's own beer is ready. All clinks lie in one file, SLOT seconds apart.
const CLINKS = { url: '/audio/kneipe-prost.mp3', slot: 2.4, count: 11 };
let nextClink: number | undefined;
let lastClink = -1;

/** Plays the i-th sound of a file in which they lie `slot` seconds apart; `side`: -1 left to 1 right. */
async function playSlot({ url, slot }: { url: string; slot: number }, i: number, loud: number, side: number) {
  const c = isMuted() ? null : sharedAudioContext();
  const buffer = c && (await loadRecording(c, url));
  if (!c || !buffer || !inside || isMuted() || c.state !== 'running') return;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const gain = c.createGain();
  gain.gain.value = loud * (isMusicDucked() ? 0.3 : 1);
  if (c.createStereoPanner && side) {
    const pan = c.createStereoPanner();
    pan.pan.value = side;
    src.connect(pan).connect(gain);
  } else src.connect(gain);
  gain.connect(output(c));
  src.onended = () => gain.disconnect();
  src.start(0, i * slot, slot - 0.02);
}

const somewhere = () => Math.random() * 1.5 - 0.75;
/** Any of `count`, but never the same twice in a row. */
const another = (count: number, last: number) => {
  const i = Math.floor(Math.random() * count);
  return i === last ? (i + 1) % count : i;
};

/** Glasses meet: loud for one's own, else from somewhere in the room. */
export async function clink(own = false) {
  lastClink = another(CLINKS.count, lastClink);
  await playSlot(CLINKS, lastClink, own ? 0.5 : 0.16 + Math.random() * 0.16, own ? 0 : somewhere());
}

// Burps and a beer can being opened, from recordings Marco picked on 2026-12-30
// (scripts/kneipe-gast.py): `burps` of them, and then the can.
const GUEST = { url: '/audio/kneipe-gast.mp3', slot: 1.75, burps: 7 };
let lastBurp = -1;

/** One's own beer, or a regular at the counter (`side`: where he sits). */
export async function burp(own = false, side = 0) {
  lastBurp = another(GUEST.burps, lastBurp);
  await playSlot(GUEST, lastBurp, own ? 0.6 : 0.42, side);
}

/** Somewhere in the room somebody opens a can. */
export async function openCan() {
  await playSlot(GUEST, GUEST.burps, 0.3 + Math.random() * 0.15, somewhere());
}

function clinkLater(ms: number) {
  window.clearTimeout(nextClink);
  nextClink = window.setTimeout(() => {
    void (Math.random() < 0.3 ? openCan() : clink());
    clinkLater(9000 + Math.random() * 16000);
  }, ms);
}

function update() {
  const c = running.get('ballad')?.gain.context as AudioContext | undefined;
  // One's own music makes way as soon as the door opens, whatever plays inside.
  // With sound off (or in the background) it stays as it was.
  const here = inside || opening;
  if (!here || !on || !isMuted()) holdMusicFor('pub', here && on);
  if (isMuted()) hushDoor();
  if (c && (here || near) && !isMuted()) wake(c);
  (Object.keys(TRACKS) as TrackId[]).forEach((id) => {
    const to = level(id);
    const r = running.get(id);
    if (!r) {
      if (to) void start(id);
      return;
    }
    const t = r.gain.context.currentTime;
    r.wall.frequency.cancelScheduledValues(t);
    r.wall.frequency.setTargetAtTime(wallAt(), t, 0.3);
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
    // Not loaded (a bad connection): try again while it is still wanted.
    if (c) window.setTimeout(() => level(id) && !running.has(id) && void start(id), 3000);
    return;
  }
  wake(c);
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
    wall.frequency.value = wallAt();
    src.connect(wall).connect(gain).connect(output(c));
    src.start(0, LEAD);
    running.set(id, { src, gain, wall });
    update();
  });
}

/** One stands in the pub, or has left it. */
export function setInPub(next: boolean) {
  if (next === inside) return;
  inside = next;
  opening = false;
  if (inside) clinkLater(4000 + Math.random() * 4000);
  else window.clearTimeout(nextClink);
  if (inside) boxOn();
  update();
}

/** Whoever comes in hears the music box, whatever it was switched to last time. */
function boxOn() {
  if (on) return;
  on = true;
  listeners.forEach((fn) => fn());
}

/** The door opens (Marco, 2026-12-28: "Wenn man die Bar betritt, sollte die normale Musik langsam ausgehen und die Barmusik starten"), or one turned back. */
export function setPubOpening(next: boolean) {
  if (next === opening || inside) return;
  opening = next;
  if (opening) boxOn();
  else hushDoor();
  update();
}

/** One stands in front of the door, or has walked on. */
export function setNearPub(next: boolean) {
  if (next === near) return;
  near = next;
  if (near) boxOn();
  quietMusic(near);
  const c = near ? sharedAudioContext() : null;
  if (c) void loadRecording(c, DOOR.url);
  update();
}

// The door itself, a recording Marco picked (scripts/kneipe-tuer.py): handle, creak, steps, and it falls
// shut. Marco, 2026-12-30: "beim Betreten der Kneipe sollte die Türe knarzen …
// das geht irgendwie lautlos". Unlike the small computed sounds it wakes a
// sleeping phone's sound first, and joins in where the door already is.
const DOOR = { url: '/audio/kneipe-tuer.mp3?v=2', in: [0, 4], out: [4.4, 2] } as const;
let doorSrc: AudioBufferSourceNode | null = null;

function hushDoor() {
  doorSrc?.stop();
  doorSrc = null;
}

async function playDoor([from, seconds]: readonly [number, number]) {
  const tapped = performance.now();
  hushDoor();
  const c = isMuted() ? null : sharedAudioContext();
  if (!c) return;
  if (c.state !== 'running') void c.resume().catch(() => undefined);
  const buffer = await loadRecording(c, DOOR.url);
  if (!buffer) return;
  whenRunning(c, () => {
    const late = (performance.now() - tapped) / 1000;
    if (isMuted() || late > seconds - 0.5) return;
    const src = c.createBufferSource();
    const gain = c.createGain();
    src.buffer = buffer;
    gain.gain.value = 0.9;
    src.connect(gain).connect(output(c));
    src.onended = () => {
      gain.disconnect();
      if (doorSrc === src) doorSrc = null;
    };
    const skip = late < 0.12 ? 0 : late;
    src.start(0, from + skip, seconds - skip);
    doorSrc = src;
  });
}

/** Going in: the handle goes down, the latch gives, and old hinges creak. */
export function openSound() {
  void playDoor(DOOR.in);
  // The handle, the latch, then the hinges, rough in the hand.
  vibrate([60, 180, 110, 60, 50, 60, 50, 50, 60, 40, 60, 40, 70, 40, 70, 40, 60, 50, 60, 60, 50, 80, 50]);
}

/** Going out: a shorter creak. */
export function leaveSound() {
  void playDoor(DOOR.out);
  vibrate([60, 60, 50, 50, 50, 50, 50]);
}

/** The front door of the house (components/FrontDoor.tsx): the same recording, its shorter creak. */
export function frontSound(out: boolean) {
  void playDoor(DOOR.out);
  vibrate(out ? [60, 120, 110, 60, 40, 50, 40, 50, 40, 260, 220] : [60, 60, 50, 300, 260]);
}

/** The bell over the door, and the thud as it falls shut behind one. */
export function doorSound(entering: boolean) {
  vibrate(entering ? [160, 240, 320] : [30, 580, 300]);
  if (entering) {
    tone(2093, 2080, 0.7, 'sine', 0.12);
    tone(2637, 2620, 0.8, 'sine', 0.1, 0.13);
    tone(2093, 2080, 0.6, 'sine', 0.06, 0.3);
    // The bulb flickers on.
    window.setTimeout(() => noise(3800, 0.05, 0.1, 2), 620);
    window.setTimeout(() => noise(3400, 0.07, 0.12, 2), 840);
  } else tone(2349, 2335, 0.5, 'sine', 0.06, 0.06);
}

/** A heavy step towards the door, and now and then a board gives under it. */
export function stepSound() {
  vibrate([120]);
  if (isMuted()) return;
  noise(150, 0.2, 0.42, 0.8, 0.01);
  noise(520, 0.07, 0.12, 1.2);
  if (Math.random() < 0.55) tone(210 + Math.random() * 70, 330 + Math.random() * 90, 0.24, 'sawtooth', 0.016, 0.09);
}

/** Past the pillar, out of the Stube into the hall of the pub, or back: the hook of the rope clinks. */
export function gateSound(over: boolean) {
  vibrate(over ? [90, 50, 200] : [70, 40, 70]);
  if (isMuted()) return;
  tone(over ? 1860 : 2230, over ? 1810 : 2180, 0.35, 'sine', 0.08);
  tone(over ? 3150 : 3620, over ? 3080 : 3540, 0.22, 'sine', 0.05, 0.04);
  if (over) noise(170, 0.35, 0.3, 0.9, 0.02);
}

/** The old bulb over the door has a loose contact: it crackles, and goes `out` or comes back with a tick. */
export function bulbSound(out: boolean) {
  if (!near || isMuted() || document.hidden) return;
  noise(out ? 2600 : 3800, 0.05, out ? 0.07 : 0.1, 2);
  if (!out) tone(100, 100, 0.22, 'sawtooth', 0.018, 0.02);
}

export function togglePubMusic(): boolean {
  on = !on;
  vibrate([60, 90, 120]);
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
