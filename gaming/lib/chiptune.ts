// A tiny 8-bit sound chip on top of Web Audio: square/triangle/noise voices
// for UI blips and the hub's selectable tunes (tracks.ts, plus the C64-style
// one in sid.ts).
// Everything is synthesized, including the quiet piece at the entrance door.

import { getMusicVolume, onMusicVolume } from '../../lib/musicVolume';
import { riseFromSilence, whenRunning } from '../../lib/startupFade';
import { loadRecording, METAL_INTRO_URL, MetalPlayer } from './metal';
import { SidPlayer } from './sid';
import { DoorSong, StreetAmbience } from './street';
import { DEFAULT_TRACK, StepTrack, TrackId, trackById } from './tracks';

export type SfxName = 'blip' | 'select' | 'back' | 'coin' | 'powerup' | 'error' | 'start' | 'achievement' | 'plopp';

type Wave = OscillatorType;

const NOTE_INDEX: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

/** "A4" → 440 Hz. A "-" (rest) yields 0. */
export function noteFreq(note: string): number {
  if (!note || note === '-') return 0;
  const m = /^([A-G]#?)(\d)$/.exec(note);
  if (!m) return 0;
  const semitone = NOTE_INDEX[m[1]] + (Number(m[2]) + 1) * 12;
  return 440 * Math.pow(2, (semitone - 69) / 12);
}

/** How long the door takes to swing open; Entrance.tsx and the CSS follow it. */
// A short rumble on phones that can (Android browsers; iPhones ignore it),
// switched together with the sound effects.
const BUZZ: Partial<Record<SfxName, number | number[]>> = {
  coin: [25, 40, 25],
  powerup: [20, 30, 60],
  achievement: [40, 60, 40, 60, 90],
  plopp: [35, 50, 70],
  error: 90,
  start: 45,
};
function buzz(pattern: number | number[] | undefined) {
  if (!pattern || typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers refuse without a user gesture; nothing to do.
  }
}

export const DOOR_SWING = 1.2;

// Music bus level; at 0.32 phones barely played the tunes audibly.
const MUSIC_LEVEL = 1.4;
// The hall music starts quietly and swells up over this many seconds
// (Marco, 2026-10-07: "Die Musik sollte langsam immer lauter werden").
const MUSIC_FADE_IN = 6;

// The hall's music, muffled through the wall in front of the door.
const AMBIENT_LEVEL = 0.2;
// The song's clip through the wall filter (it has less low end than the
// recording made for it).
const DOOR_SONG_LEVEL = 0.35;
// Longest the metal intro may hold the hall's music back (the recording runs ~27 s).
const INTRO_MAX_S = 60;

class ChipSound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private nextStepTime = 0;
  private step = 0;
  private hubSid: SidPlayer | null = null;
  private metal: MetalPlayer | null = null;
  private intro: MetalPlayer | null = null;
  private metalPending = false;
  musicEnabled = true;
  /** Which hub tune plays (settings); applies from the next startMusic. */
  track: TrackId = DEFAULT_TRACK;
  sfxEnabled = true;
  private isMuted = false;

  /** Silences everything at once (the speaker button), without losing the music/SFX choices. */
  get muted() {
    return this.isMuted;
  }
  set muted(on: boolean) {
    // Setting the same value again must not cut the opening fade short.
    if (on === this.isMuted) return;
    this.isMuted = on;
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(on ? 0 : 0.9, now, 0.03);
  }

  /** Must be called from a user gesture at least once (browser autoplay rules). */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      // Silent at first, then rising once the page really sounds, so nobody
      // gets blasted when the app opens (lib/startupFade).
      this.master.gain.value = 0;
      const ctx = this.ctx;
      const master = this.master;
      whenRunning(ctx, () => {
        if (!this.isMuted) riseFromSilence(master.gain, ctx, 0.9);
      });
      // A limiter at the end lets the music sit loud on phone speakers
      // without the peaks clipping.
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.knee.value = 4;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.15;
      this.master.connect(limiter).connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = MUSIC_LEVEL;
      // The visitor's volume slider (music player, settings; lib/musicVolume)
      // sits behind a limiter of the music's own, so turning it down really
      // gets quieter instead of being evened out by the master limiter.
      const musicLimiter = this.ctx.createDynamicsCompressor();
      musicLimiter.threshold.value = -8;
      musicLimiter.knee.value = 4;
      musicLimiter.ratio.value = 12;
      musicLimiter.attack.value = 0.003;
      musicLimiter.release.value = 0.15;
      const musicVolume = this.ctx.createGain();
      musicVolume.gain.value = getMusicVolume();
      onMusicVolume((v) => musicVolume.gain.setTargetAtTime(v, ctx.currentTime, 0.05));
      this.musicBus.connect(musicLimiter).connect(musicVolume).connect(this.master);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.55;
      this.sfxBus.connect(this.master);
      this.noise = this.makeNoise();
    }
    this.ctx.resume().catch(() => {});
  }

  get ready() {
    return !!this.ctx && this.ctx.state === 'running';
  }

  private makeNoise(): AudioBuffer {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  private tone(bus: GainNode, freq: number, start: number, dur: number, wave: Wave, gain: number, slideTo?: number) {
    if (!this.ctx || !freq) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.005);
    env.gain.setValueAtTime(gain, start + dur * 0.7);
    env.gain.linearRampToValueAtTime(0, start + dur);
    osc.connect(env).connect(bus);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private hat(start: number, gain: number) {
    if (!this.ctx || !this.noise || !this.musicBus) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6000;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, start);
    env.gain.exponentialRampToValueAtTime(0.001, start + 0.05);
    src.connect(filter).connect(env).connect(this.musicBus);
    src.start(start);
    src.stop(start + 0.06);
  }

  /** Coins ring like sleigh bells (advent calendar present). */
  bells = false;

  play(name: SfxName) {
    if (this.sfxEnabled) buzz(BUZZ[name]);
    if (!this.sfxEnabled || !this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime + 0.01;
    const bus = this.sfxBus;
    const seq = (notes: string[], len: number, wave: Wave = 'square', gain = 0.18) =>
      notes.forEach((n, i) => this.tone(bus, noteFreq(n), t + i * len, len, wave, gain));
    switch (name) {
      case 'blip':
        this.tone(bus, 1320, t, 0.04, 'square', 0.12);
        break;
      case 'select':
        seq(['E6', 'B6'], 0.06);
        break;
      case 'back':
        seq(['B5', 'E5'], 0.06);
        break;
      case 'coin':
        // The advent calendar's sleigh bell coins (advent.ts, door 18).
        if (this.bells) {
          seq(['E7', 'G7', 'E7', 'C8'], 0.045, 'triangle', 0.16);
          seq(['B7', 'D8'], 0.03, 'sine', 0.06);
        } else seq(['C6', 'G6', 'C7'], 0.07);
        break;
      case 'powerup':
        seq(['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'], 0.05);
        break;
      case 'error':
        this.tone(bus, 220, t, 0.25, 'sawtooth', 0.14, 110);
        break;
      case 'start':
        seq(['G5', 'C6', 'E6', 'G6'], 0.08, 'square', 0.16);
        this.tone(bus, noteFreq('C7'), t + 0.32, 0.4, 'triangle', 0.22);
        break;
      case 'achievement':
        seq(['C6', 'E6', 'G6', 'E6', 'G6', 'C7'], 0.08, 'square', 0.15);
        break;
      case 'plopp':
        // The soft, round "bloop" of a console achievement: a quick drop,
        // then a brighter pair of sine notes.
        this.tone(bus, 520, t, 0.09, 'sine', 0.3, 300);
        this.tone(bus, noteFreq('E6'), t + 0.1, 0.16, 'sine', 0.22);
        this.tone(bus, noteFreq('B6'), t + 0.18, 0.28, 'sine', 0.18);
        break;
    }
  }

  /**
   * A cartridge pushed into the console (CartInsert, Marco 2026-10-08: "ein
   * satter Sound und dann ein Klick"): the plastic scrapes into the slot for
   * `push` seconds, lands with a full, deep thunk, and a moment later the
   * module snaps into place with a crisp double click. The thunk keeps its
   * body in the mids, since phone speakers drop most of what is under 200 Hz.
   */
  insert(push: number) {
    if (this.sfxEnabled) buzz([20, Math.round(push * 1000) - 20, 80, 50, 25]);
    if (!this.sfxEnabled || !this.ctx || !this.sfxBus || !this.noise) return;
    const ctx = this.ctx;
    const bus = this.sfxBus;
    const t = ctx.currentTime + 0.01;
    const noise = (start: number, dur: number, type: BiquadFilterType, from: number, to: number, q: number, gain: number, attack = 0.005) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise!;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.Q.value = q;
      f.frequency.setValueAtTime(from, start);
      f.frequency.exponentialRampToValueAtTime(to, start + dur);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(gain, start + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      src.connect(f).connect(env).connect(bus);
      src.start(start);
      src.stop(start + dur + 0.02);
    };
    // Sliding in: a scrape that gets lower and fuller as it goes deeper.
    noise(t, push, 'bandpass', 2200, 700, 1.2, 1.4, push * 0.5);
    // Landing: a deep body thump plus a woody "thock" in the mids.
    const land = t + push;
    this.tone(bus, 230, land, 0.22, 'sine', 0.75, 70);
    this.tone(bus, 460, land, 0.07, 'triangle', 0.35, 180);
    noise(land, 0.12, 'lowpass', 1400, 300, 0.8, 0.7, 0.002);
    // Locking in: a sharp click, then a smaller one as the latch settles.
    const lock = land + 0.12;
    noise(lock, 0.025, 'highpass', 3500, 3500, 0.7, 0.8, 0.001);
    this.tone(bus, 2600, lock, 0.02, 'square', 0.18, 1800);
    noise(lock + 0.045, 0.02, 'highpass', 4500, 4500, 0.7, 0.4, 0.001);
  }

  /** One soft, round note for the mini games (Senso pads, memory flips). */
  softNote(note: string, dur = 0.35) {
    if (!this.sfxEnabled || !this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime + 0.01;
    this.tone(this.sfxBus, noteFreq(note), t, dur, 'triangle', 0.28);
  }

  /** The chime as the logo appears in the doorway: two clean triangle notes. */
  chime() {
    if (!this.sfxEnabled || !this.ctx || !this.sfxBus) return void this.note('chime', 'aus');
    this.note('chime', `gespielt (Audio: ${this.ctx.state})`);
    const t = this.ctx.currentTime + 0.02;
    this.tone(this.sfxBus, noteFreq('B5'), t, 0.12, 'square', 0.12);
    this.tone(this.sfxBus, noteFreq('E6'), t + 0.12, 0.9, 'triangle', 0.3);
  }

  /**
   * In front of the door: the hall's metal, muffled through the wall
   * (see street.ts), or with `song` the hall's Spotify song, muffled the
   * same way.
   * It may be scheduled while the browser still holds audio back (no tap
   * yet); it then simply starts with the first touch. Returns a stop function
   * and whether the song (not the recording) plays.
   */
  ambient(song: DoorSong | null = null): { stop: () => void; songPlaying: () => boolean } {
    if (!this.ctx || !this.master || !this.noise) {
      return { stop: this.note('ambient', 'aus (kein Web Audio)'), songPlaying: () => false };
    }
    const street = new StreetAmbience(this.ctx, this.master, AMBIENT_LEVEL, song, DOOR_SONG_LEVEL);
    // Load the intro already, so it is ready on "ENTER".
    loadRecording(this.ctx, METAL_INTRO_URL);
    this.note('ambient', song ? `Song gedämpft: ${song.name ?? song.id}` : `Bass aus der Halle läuft (Audio: ${this.ctx.state})`);
    return { stop: () => street.stop(), songPlaying: () => street.songPlaying };
  }

  /** An old wooden door thrown open: a short creak, then it bangs against the wall. */
  door() {
    if (this.sfxEnabled) buzz([60, 90, 140]);
    if (!this.sfxEnabled || !this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.01;
    // The rusty hinge creaks the whole time the door swings open (1.2 s, it
    // starts slow and gets faster), the door bangs against the wall and
    // creaks once more as it swings back.
    this.playCreak(this.creakBuffer(DOOR_SWING, 1), t, 0.85);
    this.tone(this.sfxBus, 140, t + DOOR_SWING, 0.22, 'sine', 0.45, 45);
    this.playCreak(this.creakBuffer(0.5, 0.6), t + DOOR_SWING + 0.1, 0.45);
  }

  /**
   * A demonic "Ha ha ha ... haaa" from deep inside the hall as the door
   * opens. A synthesized voice (pulses through the formants of an "a", with
   * a breathy "h" in front), doubled an octave below so it growls, falling a
   * little lower with every "ha", a touch of distortion and a big cellar
   * echo behind it.
   */
  laugh(delay = 0) {
    if (!this.sfxEnabled || !this.ctx || !this.sfxBus) return void this.note('laugh', 'aus');
    this.note('laugh', `gespielt (Audio: ${this.ctx.state})`);
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.01 + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.laughBuffer();
    const drive = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(2.2 * ((i / (curve.length - 1)) * 2 - 1));
    drive.curve = curve;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3800;
    const dry = ctx.createGain();
    dry.gain.value = 0.75;
    const wet = ctx.createGain();
    wet.gain.value = 0.45;
    const echo = ctx.createConvolver();
    echo.buffer = this.cellarEcho(2.2);
    src.connect(drive).connect(lp);
    lp.connect(dry).connect(this.sfxBus);
    lp.connect(echo).connect(wet).connect(this.sfxBus);
    src.start(t);
  }

  private laughBuffer(): AudioBuffer {
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    // [start, vowel length, pitch in Hz]: four short "ha", then a long one.
    const sylls: [number, number, number][] = [
      [0, 0.17, 118],
      [0.3, 0.17, 108],
      [0.6, 0.17, 99],
      [0.9, 0.17, 90],
      [1.22, 0.62, 82],
    ];
    const H = 0.07; // the breathy "h" before each vowel
    const total = 1.22 + H + 0.62 + 0.15;
    const n = Math.floor(total * sr);
    const src = new Float32Array(n);
    const breath = new Float32Array(n);
    for (const [start, len, f0] of sylls) {
      const i0 = Math.floor(start * sr);
      const hN = Math.floor(H * sr);
      for (let k = 0; k < hN && i0 + k < n; k++) breath[i0 + k] += (Math.random() * 2 - 1) * 0.5 * Math.sin((Math.PI * k) / hN);
      const v0 = i0 + Math.floor(H * 0.6 * sr);
      const vN = Math.floor(len * sr);
      let ph1 = 0;
      let ph2 = 0;
      for (let k = 0; k < vN && v0 + k < n; k++) {
        const p = k / vN;
        // The pitch drops through each "ha"; a little wobble makes it a throat.
        const f = f0 * (1.08 - 0.22 * p) * (1 + 0.012 * Math.sin(k / sr * 2 * Math.PI * 6) + (Math.random() - 0.5) * 0.01);
        ph1 = (ph1 + f / sr) % 1;
        ph2 = (ph2 + (f * 0.5) / sr) % 1;
        const env = Math.min(1, k / (0.025 * sr)) * Math.min(1, (vN - k) / (0.07 * sr));
        // Sawtooth-like glottal pulses, the second voice an octave below.
        src[v0 + k] += env * ((1 - 2 * ph1) * 0.55 + (1 - 2 * ph2) * 0.6);
        breath[v0 + k] += env * (Math.random() * 2 - 1) * 0.08;
      }
    }
    // Formants of a dark, open "a" (big throat, so a bit lower than a human).
    const formants: [number, number, number][] = [
      [620, 90, 1],
      [1050, 110, 0.6],
      [2300, 160, 0.22],
      [3100, 200, 0.1],
    ];
    const out = new Float32Array(n);
    for (const [F, bw, g] of formants) {
      const r = Math.exp((-Math.PI * bw) / sr);
      const b1 = 2 * r * Math.cos((2 * Math.PI * F) / sr);
      const b2 = -r * r;
      const a = (1 - r) * g;
      let y1 = 0;
      let y2 = 0;
      for (let i = 0; i < n; i++) {
        const y = a * (src[i] + breath[i] * 3) + b1 * y1 + b2 * y2;
        y2 = y1;
        y1 = y;
        out[i] += y;
      }
    }
    // A little of the raw low growl under the formants.
    let lp = 0;
    for (let i = 0; i < n; i++) {
      lp += (src[i] - lp) * 0.02;
      out[i] += lp * 0.5;
    }
    let peak = 0;
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
    const buf = ctx.createBuffer(1, n, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = peak ? (out[i] / peak) * 0.9 : 0;
    return buf;
  }

  /** The echo of a big stone cellar: decaying noise, darker towards the end. */
  private cellarEcho(dur: number): AudioBuffer {
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const n = Math.floor(dur * sr);
    const buf = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const p = i / n;
        lp += ((Math.random() * 2 - 1) - lp) * (0.6 - 0.5 * p);
        d[i] = lp * Math.pow(1 - p, 2.5) * (i < sr * 0.02 ? i / (sr * 0.02) : 1);
      }
    }
    return buf;
  }

  /**
   * A high electric whine (old arcade cabinets and neon) that gets louder
   * and a little higher while you walk up to the door. Returns a stop
   * function for when the picture has gone white.
   */
  whine(dur: number): () => void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxBus) return () => {};
    const ctx = this.ctx;
    const t = ctx.currentTime + 0.01;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0008, t);
    env.gain.exponentialRampToValueAtTime(0.11, t + dur);
    env.connect(this.sfxBus);
    // Two slightly detuned tones beat against each other like a buzzing transformer.
    const oscs = [3150, 3163].map((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.linearRampToValueAtTime(f * 1.12, t + dur);
      osc.connect(env);
      osc.start(t);
      osc.stop(t + dur + 1);
      return osc;
    });
    return () => {
      const now = ctx.currentTime;
      env.gain.cancelScheduledValues(now);
      env.gain.setValueAtTime(env.gain.value, now);
      env.gain.linearRampToValueAtTime(0, now + 0.08);
      oscs.forEach((o) => o.stop(now + 0.1));
    };
  }

  private playCreak(buffer: AudioBuffer, t: number, gain: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    // Drop the rumble so small phone speakers carry the squeak.
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 280;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(hp).connect(g).connect(this.sfxBus!);
    src.start(t);
  }

  /**
   * A creak the way a real hinge makes it: stick-slip friction, i.e. a train
   * of tiny knocks whose rate speeds up and slows down, each one ringing the
   * metal at a few resonances that rise a little as the door opens.
   */
  private creakBuffer(dur: number, pitch: number): AudioBuffer {
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const n = Math.floor(dur * sr);
    const buf = ctx.createBuffer(1, n, sr);
    const d = buf.getChannelData(0);
    const modes: [number, number][] = [
      [640, 0.006],
      [1150, 0.0045],
      [1900, 0.003],
      [2700, 0.002],
    ];
    for (let time = 0; time < dur; ) {
      const p = time / dur;
      const amp = Math.min(1, 0.45 + p) * Math.min(1, (1 - p) * 12) * (0.55 + Math.random() * 0.45);
      const i0 = Math.floor(time * sr);
      for (const [f, decay] of modes) {
        const freq = f * pitch * (0.92 + 0.22 * p);
        const len = Math.min(n - i0, Math.floor(decay * 6 * sr));
        for (let k = 0; k < len; k++) {
          d[i0 + k] += amp * Math.exp(-k / (decay * sr)) * Math.sin((2 * Math.PI * freq * k) / sr);
        }
      }
      // Knocks per second: single slow knocks at first, then faster and
      // faster as the door picks up speed.
      const rate = 14 + 85 * Math.pow(p, 1.4) + (Math.random() - 0.5) * 12;
      time += 1 / Math.max(15, rate);
    }
    let peak = 0;
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
    if (peak > 0) for (let i = 0; i < n; i++) d[i] /= peak;
    return buf;
  }

  /** What the intro sounds did last time, for the ?ton diagnostics line. */
  readonly debug: Record<string, string> = {};
  private note(key: string, value: string) {
    this.debug[key] = value;
    return () => {};
  }
  get debugState() {
    return this.ctx ? `${this.ctx.state}, ${this.ctx.sampleRate} Hz, t=${this.ctx.currentTime.toFixed(1)}` : 'nicht gestartet';
  }

  /** The next startMusic opens with the heavy metal intro (metal.ts), then the hub tune. */
  queueMetalIntro() {
    this.metalPending = true;
  }

  /**
   * Plays the queued metal intro on its own, before Spotify takes over as the
   * hall's music (Marco, 2026-10-07: the intro should play on entering);
   * `onEnd` hands over. False when there is no intro to play.
   */
  startIntro(onEnd: () => void): boolean {
    if (!this.metalPending || !this.ctx || !this.musicBus || this.isMuted) return false;
    this.metalPending = false;
    this.stopIntro();
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(0.0001, now);
    this.musicBus.gain.linearRampToValueAtTime(MUSIC_LEVEL, now + MUSIC_FADE_IN);
    const intro = new MetalPlayer(this.ctx, this.musicBus, () => {
      if (this.intro !== intro) return;
      this.intro = null;
      onEnd();
    });
    this.intro = intro;
    intro.start();
    // If the phone suspends the sound mid-intro (screen lock, call), the
    // recording never reports its end and the hall would stay silent: after
    // INTRO_MAX_S the intro hands over in any case (Marco, 2026-10-13).
    window.setTimeout(() => {
      if (this.intro !== intro) return;
      this.stopIntro();
      onEnd();
    }, INTRO_MAX_S * 1000);
    return true;
  }

  /** Cuts the intro short (a video starts, the music is switched off). */
  stopIntro() {
    const intro = this.intro;
    this.intro = null;
    intro?.stop();
  }

  /** The intro is queued but not played yet (it will be on the next start). */
  get introQueued() {
    return this.metalPending;
  }

  /** `fadeIn` = false when the hub tune follows straight on from the metal intro. */
  startMusic(fadeIn = true) {
    if (!this.musicEnabled || !this.ctx || !this.musicBus || this.musicTimer !== null || this.hubSid || this.metal) return;
    if (fadeIn) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setValueAtTime(0.0001, now);
      this.musicBus.gain.linearRampToValueAtTime(MUSIC_LEVEL, now + MUSIC_FADE_IN);
    }
    if (this.metalPending) {
      this.metalPending = false;
      this.metal = new MetalPlayer(this.ctx, this.musicBus, () => {
        this.metal = null;
        this.startMusic(false);
      });
      this.metal.start();
      return;
    }
    if (!trackById(this.track).steps) {
      if (!this.noise) return;
      this.hubSid = new SidPlayer(this.ctx, this.musicBus, this.noise);
      this.hubSid.start();
      return;
    }
    this.nextStepTime = this.ctx.currentTime + 0.1;
    this.step = 0;
    // Look-ahead scheduler: every 50 ms queue all steps due in the next 200 ms.
    this.musicTimer = window.setInterval(() => this.schedule(), 50);
  }

  stopMusic() {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    this.hubSid?.stop();
    this.hubSid = null;
    this.metal?.stop();
    this.metal = null;
  }

  setMusic(on: boolean) {
    this.musicEnabled = on;
    if (on) this.startMusic();
    else this.stopMusic();
  }

  private schedule() {
    const tune = trackById(this.track).steps;
    if (!this.ctx || !this.musicBus || !tune) return;
    const step = 60 / tune.bpm / 2;
    while (this.nextStepTime < this.ctx.currentTime + 0.2) {
      const i = this.step % tune.lead.length;
      const t = this.nextStepTime;
      this.voice(tune.lead, i, t, step, tune.leadWave, tune.leadGain);
      this.voice(tune.bass, i, t, step, tune.bassWave, tune.bassGain);
      const chord = tune.chords[Math.floor(i / 8)];
      // 32nd-note arpeggio, the classic way to fake chords on one channel.
      for (let k = 0; k < 2; k++) {
        this.tone(this.musicBus, noteFreq(chord[(i * 2 + k) % 3]) * 2, t + (k * step) / 2, step / 2, 'square', 0.025);
      }
      if (hatOn(tune.hats, i)) this.hat(t, 0.08);
      this.nextStepTime += step;
      this.step++;
    }
  }

  /** Plays the note starting at step i, held for as many steps as '=' follow it. */
  private voice(pattern: string[], i: number, t: number, step: number, wave: Wave, gain: number) {
    const note = pattern[i];
    if (note === '-' || note === '=') return;
    let len = 1;
    while (pattern[i + len] === '=') len++;
    this.tone(this.musicBus!, noteFreq(note), t, step * (len - 0.1), wave, gain);
  }
}

function hatOn(hats: StepTrack['hats'], i: number) {
  if (hats === 'all') return true;
  if (hats === 'offbeat') return i % 2 === 1;
  return i % 8 === 7;
}

export const chip = new ChipSound();
