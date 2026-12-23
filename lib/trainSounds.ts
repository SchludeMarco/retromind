import { isMuted, subscribeMuted } from './mute';
import type { WeatherEvent } from './trainWeather';

// Sounds of the train ride (components/Interview.tsx): the rails clatter
// while the train rolls and the horn sounds on every departure and arrival
// (real recordings, see "the running train" below). The weather outside can
// be heard too: rain, magic rain with little bells, wind, hail, thunder, the
// whisper of snow; calm weather stays silent. The weather is synthesized with
// Web Audio (free; Marco: "GEMA frei versteht sich"), quiet and with slow
// fades ("ganz gediegen"). Everything is silent while sound is switched off
// (lib/mute.ts).

const WEATHER_FADE_S = 4;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let wanted: WeatherEvent = 'calm';
let layer: { kind: WeatherEvent; out: GainNode; stop: (when: number) => void } | null = null;
let active = false;

function audio(): AudioContext | null {
  if (isMuted()) return null;
  try {
    if (!ctx || ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      noiseBuf = null;
      layer = null;
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
  return ctx;
}

function noise(c: AudioContext): AudioBufferSourceNode {
  if (!noiseBuf) {
    const length = c.sampleRate * 4;
    noiseBuf = c.createBuffer(1, length, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  return src;
}

function filter(c: AudioContext, type: BiquadFilterType, freq: number, q = 0.7): BiquadFilterNode {
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

/** A short burst of filtered noise (rail joint, hail pellet, thunder). */
function burst(c: AudioContext, to: AudioNode, at: number, freq: number, q: number, level: number, decay: number, type: BiquadFilterType = 'bandpass') {
  const src = noise(c);
  const g = c.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  src.connect(filter(c, type, freq, q)).connect(g).connect(to);
  src.start(at, Math.random() * 3);
  src.stop(at + decay + 0.05);
}

/** A soft bell: a sine with one gentle overtone. */
function bell(c: AudioContext, to: AudioNode, at: number, freq: number, level: number, decay: number) {
  [1, 2.76].forEach((m, i) => {
    const o = c.createOscillator();
    o.frequency.value = freq * m;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level / (i ? 4 : 1), at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay / (i ? 2 : 1));
    o.connect(g).connect(to);
    o.start(at);
    o.stop(at + decay + 0.05);
  });
}

/** Steady hiss of rain on the glass. */
function rain(c: AudioContext, to: AudioNode, level: number) {
  const src = noise(c);
  const g = c.createGain();
  g.gain.value = level;
  src.connect(filter(c, 'highpass', 900)).connect(filter(c, 'lowpass', 5200)).connect(g).connect(to);
  src.start();
  return [src];
}

/** Wind that swells and sinks slowly. */
function wind(c: AudioContext, to: AudioNode, level: number, freq: number) {
  const src = noise(c);
  const band = filter(c, 'bandpass', freq, 0.9);
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.11;
  const depth = c.createGain();
  depth.gain.value = freq * 0.6;
  lfo.connect(depth).connect(band.frequency);
  const swell = c.createGain();
  swell.gain.value = level;
  const lfo2 = c.createOscillator();
  lfo2.frequency.value = 0.07;
  const depth2 = c.createGain();
  depth2.gain.value = level * 0.6;
  lfo2.connect(depth2).connect(swell.gain);
  src.connect(band).connect(swell).connect(to);
  [src, lfo, lfo2].forEach((n) => n.start());
  return [src, lfo, lfo2];
}

const PENTATONIC = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093];

function buildLayer(c: AudioContext, kind: WeatherEvent) {
  const out = c.createGain();
  out.gain.value = 0;
  out.connect(master!);
  let nodes: AudioScheduledSourceNode[] = [];
  const timers: number[] = [];
  const every = (ms: () => number, fn: (at: number) => void) => {
    const tick = () => {
      fn(c.currentTime + 0.05);
      timers.push(window.setTimeout(tick, ms()));
    };
    timers.push(window.setTimeout(tick, ms()));
  };
  switch (kind) {
    case 'magicRain':
      nodes = rain(c, out, 0.12);
      every(() => 500 + Math.random() * 1300, (at) =>
        bell(c, out, at, PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)], 0.05, 1.6));
      break;
    case 'storm':
      nodes = wind(c, out, 0.35, 420);
      break;
    case 'hail':
      nodes = rain(c, out, 0.06);
      every(() => 40 + Math.random() * 110, (at) => burst(c, out, at, 2600 + Math.random() * 1800, 4, 0.22, 0.03));
      break;
    case 'thunder':
      nodes = rain(c, out, 0.14);
      // Roughly with the flashes in the window (every 5 s).
      every(() => 4200 + Math.random() * 1600, (at) => {
        burst(c, out, at, 900, 0.7, 0.18, 0.4, 'lowpass');
        burst(c, out, at + 0.08, 140, 0.7, 0.9, 3.2, 'lowpass');
      });
      break;
    case 'snow':
      nodes = wind(c, out, 0.1, 300);
      break;
    default:
      break;
  }
  return {
    kind,
    out,
    stop(when: number) {
      timers.forEach((t) => window.clearTimeout(t));
      nodes.forEach((n) => {
        try { n.stop(when); } catch { /* already stopped */ }
      });
      window.setTimeout(() => out.disconnect(), Math.max(0, (when - c.currentTime) * 1000) + 200);
    },
  };
}

function applyWeather(fade = WEATHER_FADE_S) {
  const c = active ? audio() : null;
  if (!c) return;
  if (layer?.kind === wanted) return;
  const t = c.currentTime;
  if (layer) {
    layer.out.gain.cancelScheduledValues(t);
    layer.out.gain.setValueAtTime(layer.out.gain.value, t);
    layer.out.gain.linearRampToValueAtTime(0, t + fade);
    layer.stop(t + fade + 0.1);
    layer = null;
  }
  if (wanted === 'calm') return;
  layer = buildLayer(c, wanted);
  layer.out.gain.setValueAtTime(0, t);
  layer.out.gain.linearRampToValueAtTime(1, t + fade);
}

// The last ride fading away after getting off: it already belongs to nobody,
// so a new ride can start fresh meanwhile.
const fading = new Set<AudioContext>();

function closeFading() {
  fading.forEach((c) => { try { void c.close(); } catch { /* ignore */ } });
  fading.clear();
}

/** Everything sinks away slowly (rails, horn, weather), then the sound ends. */
function fadeAway(seconds: number) {
  window.clearTimeout(randomHorn);
  const c = ctx;
  if (!c || !master || c.state !== 'running') return stopAll();
  const t = c.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(0, t + seconds);
  layer?.stop(t + seconds);
  layer = null;
  roll = null;
  ctx = null;
  master = null;
  fading.add(c);
  window.setTimeout(() => {
    if (fading.delete(c)) void c.close().catch(() => {});
  }, seconds * 1000 + 200);
}

function stopAll() {
  closeFading();
  stopRoll(0.05);
  if (layer && ctx) layer.stop(ctx.currentTime);
  layer = null;
  try { void ctx?.close(); } catch { /* ignore */ }
  ctx = null;
  master = null;
}

if (typeof window !== 'undefined') {
  subscribeMuted(() => {
    if (isMuted()) stopAll();
    else {
      applyWeather(1.5);
      applyRunning();
    }
  });
  // Browsers only allow sound after a touch: pick the weather up then.
  window.addEventListener('pointerdown', () => {
    if (active && !isMuted() && (!ctx || ctx.state !== 'running')) {
      applyWeather(1.5);
      applyRunning();
    }
  }, { passive: true });
}

/** The ride window is open (true) or closed (false: the sounds sink away over `fade` seconds). */
export function setTrainSoundActive(on: boolean, fade = 1.2) {
  if (!on && !active) return;
  active = on;
  if (on) {
    preloadTrainSounds();
    planRandomHorn();
    applyWeather(1.5);
    applyRunning();
  } else {
    running = false;
    fadeAway(fade);
  }
}

/** The weather outside changes; it fades over a few seconds. */
export function setTrainWeatherSound(kind: WeatherEvent) {
  wanted = kind;
  applyWeather();
}

// --- the running train -----------------------------------------------------------
// While the train rolls (every question screen) the rails clatter without a
// break, and every departure and arrival gets the train horn. Both are real
// recordings Marco picked on Pixabay (free to use, no attribution needed;
// public/audio/train/): "train on railway loop" and "train sound musical".

const RAILS_URL = '/audio/train/rails-loop.mp3';
const HORN_URL = '/audio/train/horn.mp3';
const ROLL_LEVEL = 0.45;
/** At a halt the rails only step back a little (Marco, 2026-12-23: "die ganze Zeit das Zuggeratter"). */
const ROLL_QUIET = 0.32;
const HORN_LEVEL = 1.5;
/** Boarding: clearly louder than every other horn. */
const BOARD_LEVEL = 3;

let running = false;
let roll: { bus: GainNode; src: AudioBufferSourceNode } | null = null;
let lastHorn = 0;
let randomHorn = 0;
const buffers: Record<string, Promise<AudioBuffer | null> | undefined> = {};
const loaded: Record<string, AudioBuffer | null | undefined> = {};

function load(c: AudioContext, url: string): Promise<AudioBuffer | null> {
  if (!buffers[url]) {
    buffers[url] = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((data) => new Promise<AudioBuffer>((ok, fail) => c.decodeAudioData(data, ok, fail)))
      .then((buf) => (loaded[url] = buf))
      .catch(() => {
        buffers[url] = undefined;
        return null;
      });
  }
  return buffers[url]!;
}

function startRoll(c: AudioContext) {
  if (roll || !master) return;
  const buf = loaded[RAILS_URL];
  if (!buf) {
    void load(c, RAILS_URL).then(() => applyRunning());
    return;
  }
  const bus = c.createGain();
  bus.gain.setValueAtTime(0, c.currentTime);
  bus.gain.linearRampToValueAtTime(running ? ROLL_LEVEL : ROLL_QUIET, c.currentTime + 1.5);
  bus.connect(master);
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  // Skip the few milliseconds of mp3 padding at both ends, so the loop is seamless.
  src.loopStart = 0.03;
  src.loopEnd = buf.duration - 0.03;
  src.connect(bus);
  src.start(c.currentTime, 0.03);
  roll = { bus, src };
}

function stopRoll(fade = 1.5) {
  if (!roll || !ctx) {
    roll = null;
    return;
  }
  const r = roll;
  roll = null;
  const t = ctx.currentTime;
  r.bus.gain.cancelScheduledValues(t);
  r.bus.gain.setValueAtTime(r.bus.gain.value, t);
  r.bus.gain.linearRampToValueAtTime(0, t + fade);
  try { r.src.stop(t + fade + 0.05); } catch { /* already stopped */ }
  window.setTimeout(() => r.bus.disconnect(), fade * 1000 + 300);
}

function applyRunning() {
  const c = active ? audio() : null;
  if (!c) return;
  if (!roll) return startRoll(c);
  // Louder while rolling, faint at a halt: never silent.
  const g = roll.bus.gain;
  const t = c.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(running ? ROLL_LEVEL : ROLL_QUIET, t + 1.5);
}

/** The train horn, at most every few seconds so it never piles up. */
function horn() {
  const c = active ? audio() : null;
  if (!c || !master) return;
  const now = performance.now();
  if (now - lastHorn < 2500) return;
  lastHorn = now;
  void load(c, HORN_URL).then((buf) => {
    if (!buf || !master || c.state === 'closed') return;
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = HORN_LEVEL;
    src.connect(g).connect(master);
    src.start();
  });
}

/**
 * Blasts cut from the one long horn recording (about 1.6 s of steady tone):
 * each with its start and length in seconds; without a length it rings out.
 */
function blasts(level: number, notes: { at: number; len?: number }[]) {
  const c = active ? audio() : null;
  const out = master;
  if (!c || !out) return;
  lastHorn = performance.now();
  void load(c, HORN_URL).then((buf) => {
    if (!buf || master !== out) return;
    const t = c.currentTime + 0.03;
    for (const n of notes) {
      const src = c.createBufferSource();
      src.buffer = buf;
      const g = c.createGain();
      g.gain.setValueAtTime(level, t + n.at);
      src.connect(g).connect(out);
      src.start(t + n.at);
      if (n.len) {
        g.gain.setValueAtTime(level, t + n.at + n.len);
        g.gain.linearRampToValueAtTime(0, t + n.at + n.len + 0.12);
        src.stop(t + n.at + n.len + 0.15);
      }
    }
  });
}

/** Boarding from the Stube: a loud "tut tuuut". */
export function playBoarding() {
  blasts(BOARD_LEVEL, [{ at: 0, len: 0.35 }, { at: 0.65 }]);
}

/** Now and then, at random, "tut tut" while riding (every 20 to 65 seconds). */
function planRandomHorn() {
  window.clearTimeout(randomHorn);
  randomHorn = window.setTimeout(() => {
    if (!active) return;
    // Not right on top of a departure or arrival.
    if (performance.now() - lastHorn > 6000) blasts(HORN_LEVEL * (0.6 + Math.random() * 0.4), [{ at: 0, len: 0.3 }, { at: 0.55, len: 0.45 }]);
    planRandomHorn();
  }, 20000 + Math.random() * 45000);
}

/** The train rolls (true) or stands at a halt (false); "tut tut" on every change. */
export function setTrainRunning(on: boolean) {
  if (on === running) return;
  running = on;
  horn();
  applyRunning();
}

/** Off to another station: horn, and the rails roll a little faster for the ride. */
export function playTravel(ms: number) {
  horn();
  const c = active ? audio() : null;
  if (!c || !master) return;
  if (!roll) startRoll(c);
  if (roll) {
    const r = roll.src.playbackRate;
    const t = c.currentTime;
    r.cancelScheduledValues(t);
    r.setValueAtTime(r.value, t);
    r.linearRampToValueAtTime(1.18, t + ms / 2000);
    r.linearRampToValueAtTime(1, t + ms / 1000);
  }
}

/**
 * Leaving a told station: the conductor's whistle (a short trill), then the
 * horn. The ride itself (playTravel) follows a few seconds later.
 */
export function playDeparture() {
  const c = active ? audio() : null;
  if (!c || !master) return;
  const t = c.currentTime + 0.05;
  const o = c.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(2350, t);
  const lfo = c.createOscillator();
  lfo.frequency.value = 26;
  const depth = c.createGain();
  depth.gain.value = 90;
  lfo.connect(depth).connect(o.frequency);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.05, t + 0.03);
  g.gain.setValueAtTime(0.05, t + 0.5);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
  o.connect(g).connect(master);
  [o, lfo].forEach((x) => { x.start(t); x.stop(t + 0.8); });
  window.setTimeout(horn, 900);
}

/** Arrived: horn. */
export function playArrival() {
  horn();
}

/** Fetch the recordings early, so the first horn is not late. */
export function preloadTrainSounds() {
  const c = audio();
  if (!c) return;
  void load(c, RAILS_URL);
  void load(c, HORN_URL);
}
