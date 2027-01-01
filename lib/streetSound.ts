import { loadRecording, sharedAudioContext } from './clockSounds';
import { vibrate } from './haptics';
import { isMusicDucked, isMusicHeldElsewhere, onMusicDuck, onMusicHold, quietMusic } from './musicDuck';
import { getMusicVolume, onMusicVolume } from './musicVolume';
import { isMuted, subscribeMuted } from './mute';
import { noise, tone } from './roomGames';
import { whenRunning } from './startupFade';
import { onStreetSong, songPlays, streetSongs } from './streetSongs';

// What one hears on the street to the corner pub (components/Street.tsx). Marco,
// 2026-12-31: "Man soll es hören und sehen", "Auch musiktechnisch sollte der weg
// spürbar sein": his song "Iron House" grows old on the way, from new speakers to a
// worn cassette to a crackling radio, until the ballad behind the pub's door takes
// over (lib/pubSound.ts). Birds stay behind, wind, drops and a far dog come nearer,
// and every step sounds like the ground it falls on. All made by scripts/strasse-ton.py.
// Since 2027-01-01 a real wind blows all the way, a recording Marco picked, and at
// times it rains (scripts/strasse-wetter.py, lib/streetWeather.ts). And the songs of one's
// youth play from three boom boxes; "Iron House" fills the gaps (lib/streetSongs.ts).

const LONG = 15.36; // the song's loop
const LOOPS = {
  neu: { url: '/audio/strasse-musik-neu.mp3', lead: 0.24, seconds: LONG, song: true },
  kassette: { url: '/audio/strasse-musik-kassette.mp3', lead: 0.24, seconds: LONG, song: true },
  radio: { url: '/audio/strasse-musik-radio.mp3', lead: 0.24, seconds: LONG, song: true },
  vogel: { url: '/audio/strasse-vogel.mp3', lead: 0.25, seconds: 12, song: false },
  // The old end: drops, a far dog, a low wind.
  alt: { url: '/audio/strasse-wind.mp3', lead: 0.25, seconds: 24, song: false },
  wind: { url: '/audio/strasse-wind-echt.mp3', lead: 0.25, seconds: 30, song: false },
  regen: { url: '/audio/strasse-regen-echt.mp3', lead: 0.25, seconds: 24, song: false },
} as const;
type LoopId = keyof typeof LOOPS;
const IDS = Object.keys(LOOPS) as LoopId[];

/** How far along one is, 0 (new) … 1 (old); null: not on the street. */
let at: number | null = null;
/** Daylight, for the birds. */
let bright = 1;
let raining = false;

const rise = (from: number, to: number, v: number) => Math.max(0, Math.min(1, (v - from) / (to - from)));
/** How loud each is there. The three songs always add up to the same. */
function mix(id: LoopId, v: number): number {
  const first = rise(0.2, 0.46, v);
  const second = rise(0.56, 0.8, v);
  switch (id) {
    case 'neu': return Math.cos((first * Math.PI) / 2);
    case 'kassette': return Math.sin((first * Math.PI) / 2) * Math.cos((second * Math.PI) / 2);
    case 'radio': return 0.95 * Math.sin((second * Math.PI) / 2);
    case 'vogel': return (0.35 + 0.65 * bright) * (1 - rise(0.1, 0.55, v));
    case 'alt': return 0.8 * rise(0.3, 0.9, v);
    case 'wind': return 0.75 + 0.25 * rise(0.2, 0.8, v);
    case 'regen': return raining ? 0.9 : 0;
  }
}
const level = (id: LoopId) => {
  if (at === null || isMuted()) return 0;
  const { song } = LOOPS[id];
  // On the phone the visitor's own music waits while one is out here ("pub-door"); only
  // a video or a game silences the street's, too.
  if (song && (ownSong || songPlays() || isMusicHeldElsewhere())) return 0;
  return mix(id, at) * (isMusicDucked() ? 0.3 : 1) * (song ? 0.8 * Math.max(0.5, Math.sqrt(getMusicVolume())) : 0.9);
};

let playing: { c: AudioContext; out: AudioNode; loops: Record<LoopId, { src: AudioBufferSourceNode; gain: GainNode }>; since: number; stop?: number } | null = null;
let starting = false;

/** The visitor plays a whole song of their own out here. */
let ownSong = false;
export function ownSongOutside() {
  if (at === null) return;
  ownSong = true;
  quietMusic(false, 'street');
  apply();
}
/** A finger on one of the boom boxes. */
export const radioTouched = () => { vibrate([70, 40, 110]); if (!isMuted()) noise(1900, 0.05, 0.25, 2); };

/** The clips of the boom boxes: as loud as the street's own song, a little less at the pub's door. */
function songs() {
  const on = at !== null && !isMuted() && !ownSong && !isMusicHeldElsewhere();
  streetSongs(on ? at : null, on ? 0.5 * Math.max(0.5, Math.sqrt(getMusicVolume())) * (isMusicDucked() ? 0.3 : 1) * (1 - 0.45 * rise(0.9, 1, at!)) : 0);
}

function apply() {
  songs();
  loops();
}
function loops() {
  if (!playing) {
    if (at !== null && !isMuted()) void start();
    return;
  }
  const t = playing.c.currentTime;
  for (const id of IDS) {
    const g = playing.loops[id].gain.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(level(id), t, isMuted() ? 0.03 : at === null ? 0.45 : id === 'regen' ? 1.1 : 0.22);
  }
  window.clearTimeout(playing.stop);
  playing.stop = undefined;
  // Nobody there for a while: stopped, so it costs no battery.
  if (at === null || isMuted()) {
    playing.stop = window.setTimeout(() => {
      if (!playing) return;
      for (const id of IDS) playing.loops[id].src.stop();
      playing.out.disconnect();
      playing = null;
    }, 3000);
  }
}

async function start() {
  if (starting || playing) return;
  starting = true;
  const c = sharedAudioContext();
  if (c && c.state !== 'running') void c.resume().catch(() => undefined);
  const buffers = c ? await Promise.all(IDS.map((id) => loadRecording(c, LOOPS[id].url))) : [];
  if (!c || buffers.some((b) => !b)) {
    starting = false;
    // A bad connection: again while one is still there.
    if (c) window.setTimeout(() => at !== null && !playing && void start(), 3000);
    return;
  }
  whenRunning(c, () => {
    starting = false;
    if (playing || at === null || isMuted()) return;
    const out = c.createDynamicsCompressor();
    out.threshold.value = -9;
    out.ratio.value = 12;
    out.connect(c.destination);
    // All set in at the same moment, so the three songs run in step.
    const when = c.currentTime + 0.05;
    const loops = Object.fromEntries(IDS.map((id, i) => {
      const { lead, seconds } = LOOPS[id];
      const src = c.createBufferSource();
      src.buffer = buffers[i];
      src.loop = true;
      src.loopStart = lead;
      src.loopEnd = lead + seconds;
      const gain = c.createGain();
      gain.gain.value = 0;
      src.connect(gain).connect(out);
      src.start(when, lead);
      return [id, { src, gain }];
    })) as Record<LoopId, { src: AudioBufferSourceNode; gain: GainNode }>;
    playing = { c, out, loops, since: when };
    apply();
  });
}

/** One is on the street, so far along it, or (null) no longer. */
export function setStreet(next: number | null, light = 1) {
  if (next !== null) next = Math.round(next * 100) / 100;
  if (next === at && light === bright) return;
  const came = at === null && next !== null;
  const left = at !== null && next === null;
  at = next;
  bright = light;
  // One's own music stays at home, behind the front door.
  if (came || left) {
    ownSong = false;
    quietMusic(next !== null, 'street');
  }
  if (came) {
    vibrate([60, 60, 130]);
    const c = sharedAudioContext();
    if (c) void loadRecording(c, THINGS.url);
  }
  apply();
}

export function setStreetRain(on: boolean) {
  if (on === raining) return;
  raining = on;
  apply();
}

/** How many seconds into its round the recorded wind is, or null while it is silent. */
export const windClock = (): number | null =>
  playing && at !== null && !isMuted() && playing.c.state === 'running' ? Math.max(0, playing.c.currentTime - playing.since) % LOOPS.wind.seconds : null;

// The strongest gust of the same recording meets one in the open front door.
const GUST = '/audio/strasse-boe.mp3';
/** Fetched as soon as one is asked whether one really wants to go out. */
export function readyGust() {
  const c = sharedAudioContext();
  if (c) IDS.map((id) => LOOPS[id].url as string).concat(GUST).forEach((url) => void loadRecording(c, url));
}
export async function gustSound() {
  const c = isMuted() ? null : sharedAudioContext();
  if (!c) return;
  const asked = performance.now();
  const buffer = await loadRecording(c, GUST);
  if (!buffer) return;
  whenRunning(c, () => {
    const late = (performance.now() - asked) / 1000;
    if (isMuted() || late > 3) return;
    const src = c.createBufferSource();
    const gain = c.createGain();
    src.buffer = buffer;
    gain.gain.value = 0.95;
    src.connect(gain).connect(c.destination);
    const un = subscribeMuted(() => { if (isMuted()) src.stop(); });
    src.onended = () => { gain.disconnect(); un(); };
    src.start(0, late);
  });
}
/** Outside: the wind takes hold of one, hard at first, then in waves. */
export const gustFelt = () => vibrate([420, 50, 300, 60, 220, 80, 160, 120, 110, 160, 70, 220, 50]);

subscribeMuted(apply);
onStreetSong(loops);
onMusicDuck(apply);
onMusicHold(apply);
onMusicVolume(apply);

// Steps, and what one touches: one sound every `slot` seconds (scripts/strasse-ton.py).
const THINGS = {
  url: '/audio/strasse-dinge.mp3', slot: 1.6,
  clean: [0, 5], tar: [5, 4], grit: [9, 6], splash: [15, 4], cat: [19, 2], kick: [21, 1], glass: [22, 1], sky: [23, 4],
} as const;
type Thing = Exclude<keyof typeof THINGS, 'url' | 'slot'>;
const last: Partial<Record<Thing, number>> = {};

async function play(id: Thing, loud: number, which?: number, side = 0) {
  const c = isMuted() ? null : sharedAudioContext();
  if (!c) return;
  if (c.state !== 'running') void c.resume().catch(() => undefined);
  const asked = performance.now();
  const buffer = await loadRecording(c, THINGS.url);
  // Came too late (still loading): better none than one after the step.
  if (!buffer || isMuted() || c.state !== 'running' || performance.now() - asked > 400) return;
  const [from, count] = THINGS[id];
  let i = which ?? Math.floor(Math.random() * count);
  if (which === undefined && count > 1 && i === last[id]) i = (i + 1) % count;
  last[id] = i;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const gain = c.createGain();
  gain.gain.value = loud * (isMusicDucked() ? 0.4 : 1);
  if (c.createStereoPanner && side) {
    const pan = c.createStereoPanner();
    pan.pan.value = side;
    src.connect(pan).connect(gain);
  } else src.connect(gain);
  gain.connect(c.destination);
  src.onended = () => gain.disconnect();
  src.start(0, (from + i) * THINGS.slot, THINGS.slot - 0.02);
}

let foot = 1;
/** A step: crisp on new slabs, dull on old tar, then grit, broken glass and puddles. */
export function streetStep(v: number) {
  foot = -foot;
  const side = foot * 0.18;
  const chance = Math.random();
  if (v > 0.62 && chance < 0.2) {
    vibrate([70, 30, 50]);
    void play('splash', 0.6, undefined, side);
  } else if (chance < rise(0.42, 0.72, v)) {
    vibrate([50, 25, 60]);
    void play('grit', 0.6, undefined, side);
    if (v > 0.7 && Math.random() < 0.12) void play('glass', 0.16, undefined, -side * 3);
  } else {
    vibrate([v < 0.3 ? 35 : 55]);
    void play(v < 0.3 ? 'clean' : 'tar', 0.5, undefined, side);
  }
}

export const meow = (cross: boolean) => { vibrate(cross ? [160, 40, 90] : [40, 40, 40]); void play('cat', 0.7, cross ? 1 : 0); };
export const kickCan = () => { vibrate([130, 180, 60, 190, 45, 150, 35, 110, 30]); void play('kick', 0.8); };
export const splash = () => { vibrate([90, 40, 60]); void play('splash', 0.85); };
export const rocket = (own = false) => { if (own) vibrate([180, 60, 90, 60, 60]); void play('sky', own ? 0.7 : 0.28, undefined, Math.random() - 0.5); };

/** The bell of the bicycle: two quick turns of the lever. */
export function bikeBell() {
  vibrate([40, 40, 40, 130, 40, 40, 40]);
  if (isMuted()) return;
  [0, 0.07, 0.14, 0.42, 0.49, 0.56].forEach((d) => {
    tone(2480, 2470, 0.5, 'sine', 0.07, d);
    tone(4130, 4110, 0.28, 'sine', 0.035, d);
  });
}

/** The new house has a soft gong of three notes. */
export function doorChime() {
  vibrate([50, 200, 50, 200, 80]);
  if (isMuted()) return;
  [784, 988, 1319].forEach((f, i) => tone(f, f, 0.9, 'sine', 0.12, i * 0.22));
}

/** An old telephone, ringing once; and its receiver coming off the hook. */
export function phoneRing(loud = 1) {
  vibrate([400]);
  if (isMuted()) return;
  for (let i = 0; i < 20; i++) tone(i % 2 ? 1330 : 1060, i % 2 ? 1320 : 1050, 0.09, 'triangle', 0.07 * loud, i * 0.045);
}
export function phoneLift() {
  vibrate([70, 50, 110]);
  if (isMuted()) return;
  noise(1700, 0.06, 0.3, 1.4);
  window.setTimeout(() => noise(2100, 0.7, 0.05, 0.6, 0.1), 160);
}

/** The chewing gum machine: the crank grates round, a ball rolls and drops behind the flap. */
export function gumMachine() {
  vibrate([50, 40, 50, 40, 50, 40, 50, 260, 120]);
  if (isMuted()) return;
  [0, 90, 180, 270, 360].forEach((ms) => window.setTimeout(() => noise(1500, 0.05, 0.28, 2.5), ms));
  [560, 640, 700].forEach((ms, i) => window.setTimeout(() => noise(2600 - i * 300, 0.04, 0.16, 3), ms));
  window.setTimeout(() => noise(760, 0.09, 0.42, 1.8), 800);
}

/** The old lamp and the neon sign: a crackle, and a hum as they come back. */
export function lampSound(out: boolean) {
  if (at === null || at < 0.45 || isMuted() || document.hidden) return;
  noise(out ? 2600 : 3800, 0.05, (out ? 0.06 : 0.09) * at, 2);
  if (!out) tone(100, 100, 0.3, 'sawtooth', 0.02 * at, 0.02);
}

/** Something of one's life appears: three notes, lower the older one was then. */
export function thingAppears(stage: number) {
  vibrate([50, 40, 90]);
  if (isMuted()) return;
  const root = [1047, 784, 587][stage];
  [1, 1.25, 1.5].forEach((f, i) => tone(root * f, root * f, 0.5, 'sine', 0.07, i * 0.08));
}

/** Paper off the pillar. */
export function ripPaper() {
  vibrate([40, 20, 60, 20, 80]);
  if (isMuted()) return;
  noise(3600, 0.32, 0.22, 0.7, 0.05);
  window.setTimeout(() => noise(2700, 0.2, 0.14, 0.8, 0.03), 190);
}
