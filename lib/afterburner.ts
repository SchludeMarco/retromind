import { sharedAudioContext } from './clockSounds';
import { isMuted, subscribeMuted } from './mute';

// The sound of the afterburner (Marco, 2026-12-24: "Afterburner, 3 Sekunden
// halten … dass nach 3 Sekunden Zündung Stufe 2 passiert"): while the button
// is held a jet engine winds up under the beat, and at the end it lights with
// a deep blast that roars away. Made here from noise, nothing to load.

let jet: { c: AudioContext; out: GainNode; body: BiquadFilterNode; whine: OscillatorNode; whineGain: GainNode; stop: () => void } | null = null;
let noise: AudioBuffer | null = null;

function noiseOf(c: AudioContext): AudioBuffer {
  if (noise && noise.sampleRate === c.sampleRate) return noise;
  noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

function context(): AudioContext | null {
  if (isMuted()) return null;
  const c = sharedAudioContext();
  c?.resume().catch(() => {});
  return c;
}

/** 0 … 1: how far the engine has wound up; the first call starts it. */
export function windUp(k: number) {
  if (!jet) {
    const c = k > 0 ? context() : null;
    if (!c) return;
    const src = c.createBufferSource();
    src.buffer = noiseOf(c);
    src.loop = true;
    const body = c.createBiquadFilter();
    body.type = 'bandpass';
    body.Q.value = 0.7;
    const whine = c.createOscillator();
    whine.type = 'sawtooth';
    const whineGain = c.createGain();
    whineGain.gain.value = 0;
    const out = c.createGain();
    out.gain.value = 0;
    src.connect(body).connect(out);
    whine.connect(whineGain).connect(out);
    out.connect(c.destination);
    src.start();
    whine.start();
    jet = {
      c, out, body, whine, whineGain,
      stop: () => {
        src.stop();
        whine.stop();
        out.disconnect();
      },
    };
  }
  const { c, out, body, whine, whineGain } = jet;
  const t = c.currentTime;
  body.frequency.setTargetAtTime(180 + 1500 * k * k, t, 0.06);
  whine.frequency.setTargetAtTime(160 + 1500 * k * k, t, 0.06);
  whineGain.gain.setTargetAtTime(0.05 * k, t, 0.06);
  out.gain.setTargetAtTime(isMuted() ? 0 : 0.6 * k, t, 0.06);
}

/** Let go or over: the engine runs down. */
export function windDown(seconds = 0.4) {
  const j = jet;
  if (!j) return;
  jet = null;
  j.out.gain.cancelScheduledValues(j.c.currentTime);
  j.out.gain.setTargetAtTime(0, j.c.currentTime, seconds / 4);
  window.setTimeout(j.stop, seconds * 1000 + 100);
}
subscribeMuted(() => isMuted() && windDown(0.1));

/** Stage 2 lights: a blast, then the jet roars away for `seconds`. */
export function ignite(seconds: number) {
  windDown(0.2);
  const c = context();
  if (!c) return;
  const t = c.currentTime;
  const out = c.createGain();
  out.gain.value = isMuted() ? 0 : 0.85;
  out.connect(c.destination);
  const boom = c.createOscillator();
  const bg = c.createGain();
  boom.type = 'triangle';
  boom.frequency.setValueAtTime(170, t);
  boom.frequency.exponentialRampToValueAtTime(34, t + 0.9);
  bg.gain.setValueAtTime(1, t);
  bg.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
  boom.connect(bg).connect(out);
  boom.start(t);
  boom.stop(t + 1.5);
  const roar = c.createBufferSource();
  roar.buffer = noiseOf(c);
  roar.loop = true;
  const low = c.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.setValueAtTime(7000, t);
  low.frequency.exponentialRampToValueAtTime(900, t + 0.7);
  low.frequency.exponentialRampToValueAtTime(220, t + seconds);
  const rg = c.createGain();
  rg.gain.setValueAtTime(0.9, t);
  rg.gain.exponentialRampToValueAtTime(0.3, t + 0.6);
  rg.gain.setValueAtTime(0.3, t + seconds * 0.6);
  rg.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  roar.connect(low).connect(rg).connect(out);
  roar.start(t);
  roar.stop(t + seconds);
  const off = subscribeMuted(() => isMuted() && out.gain.setTargetAtTime(0, c.currentTime, 0.03));
  window.setTimeout(() => {
    off();
    out.disconnect();
  }, seconds * 1000 + 200);
}
