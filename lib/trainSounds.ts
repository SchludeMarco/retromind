import { isMuted, subscribeMuted } from './mute';
import type { WeatherEvent } from './trainWeather';

// Sounds of the train ride (components/Interview.tsx): the wheels clatter
// while the train travels, a soft "ding-dong" on arrival, and the weather
// outside can be heard: rain, magic rain with little bells, wind, hail,
// thunder, the whisper of snow. Calm weather stays silent. Everything is
// synthesized with Web Audio (no recordings, so no licence questions; Marco:
// "GEMA frei versteht sich"), quiet and with slow fades ("ganz gediegen"),
// and silent while sound is switched off (lib/mute.ts).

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

function stopAll() {
  if (layer && ctx) layer.stop(ctx.currentTime);
  layer = null;
  try { void ctx?.close(); } catch { /* ignore */ }
  ctx = null;
  master = null;
}

if (typeof window !== 'undefined') {
  subscribeMuted(() => {
    if (isMuted()) stopAll();
    else applyWeather(1.5);
  });
  // Browsers only allow sound after a touch: pick the weather up then.
  window.addEventListener('pointerdown', () => {
    if (active && !isMuted() && (!ctx || ctx.state !== 'running')) applyWeather(1.5);
  }, { passive: true });
}

/** The ride window is open (true) or closed (false). */
export function setTrainSoundActive(on: boolean) {
  active = on;
  if (on) applyWeather(1.5);
  else stopAll();
}

/** The weather outside changes; it fades over a few seconds. */
export function setTrainWeatherSound(kind: WeatherEvent) {
  wanted = kind;
  applyWeather();
}

/** Wheels clatter over the rail joints while the train travels. */
export function playTravel(ms: number) {
  const c = active ? audio() : null;
  if (!c || !master) return;
  const t = c.currentTime + 0.05;
  const end = t + ms / 1000;
  const bus = c.createGain();
  bus.gain.setValueAtTime(0, t);
  bus.gain.linearRampToValueAtTime(1, t + 0.6);
  bus.gain.setValueAtTime(1, end - 0.8);
  bus.gain.linearRampToValueAtTime(0, end);
  bus.connect(master);
  // Low rumble underneath.
  const hum = noise(c);
  const hg = c.createGain();
  hg.gain.value = 0.35;
  hum.connect(filter(c, 'lowpass', 140)).connect(hg).connect(bus);
  hum.start(t);
  hum.stop(end + 0.1);
  // "ta-tam … ta-tam", a bit faster in the middle of the ride.
  for (let at = t + 0.15, gap = 0.5; at < end - 0.3; at += gap, gap = Math.max(0.36, gap - 0.03)) {
    burst(c, bus, at, 1700, 2, 0.16, 0.06);
    burst(c, bus, at, 220, 1, 0.4, 0.12, 'lowpass');
    burst(c, bus, at + 0.13, 1500, 2, 0.12, 0.06);
    burst(c, bus, at + 0.13, 200, 1, 0.32, 0.12, 'lowpass');
  }
  window.setTimeout(() => bus.disconnect(), ms + 600);
}

/** "Ding-dong" when the train has arrived. */
export function playArrival() {
  const c = active ? audio() : null;
  if (!c || !master) return;
  const t = c.currentTime + 0.05;
  bell(c, master, t, 659.3, 0.16, 1.4);
  bell(c, master, t + 0.45, 523.3, 0.16, 1.8);
}
