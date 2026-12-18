// The Zeitreise's intro jingle (Marco, 2026-12-18: "eine Intro Melodie, die
// hängen bleibt", then "der soll schon reinhauen, so ein bisschen
// metalmäßig"): five seconds of 80s heavy metal at the mantel clock's pace
// (120 beats a minute, a beat being one tick). It opens on a crash and a
// galloping palm-muted riff with double kicks, a screaming lead plays the
// hook on top (up E-G-A-B, D-B, back down, a run up), a snare roll drives
// into the finale: a big E chord with a crash and a high E at four seconds,
// cut off after two beats so the clock's first tick at five seconds is
// heard over the room's echo. An original composition, nothing copyrighted
// is played.
//
// Like the Gaming hall's metal this file is not part of the app: it is the
// "studio" that renders the jingle offline with the hall's band (amps,
// cabinets, room, mix compressor; gaming/lib/metalBand.ts).
// `node scripts/render-intro-jingle.mjs` records it into
// public/audio/retromind-intro.mp3, which lib/clockSounds.ts plays.

import { Band, normalize } from '../gaming/lib/metalBand';

const BPM = 120;
const STEP = 60 / BPM / 4; // 16th notes
const START = 0.02;

/** Where the jingle's last chord lands: the clock starts ticking two beats later. */
export const JINGLE_HIT = 8; // beats (4 seconds)
const RING = 2; // the room's echo of the last chord under the first ticks

// Rhythm guitar per 16th: 'm' = palm-muted low E, a note = open power chord,
// '=' holds it, '-' rests.
// prettier-ignore
const RHYTHM: string[][] = [
  ['m','-','m','m','m','-','m','m','m','-','m','m','G2','=','A2','='],
  ['C3','=','=','-','B2','=','=','-','m','m','m','m','m','m','m','m'],
];
// The lead's hook ('-' rests, '=' holds).
// prettier-ignore
const LEAD: string[][] = [
  ['E4','=','G4','=','A4','=','B4','=','=','=','D5','=','B4','=','A4','='],
  ['G4','=','A4','=','B4','=','=','=','-','-','B4','D5','E5','G5','A5','B5'],
];
// Drums per 16th: k = kick, s = snare, h = hi-hat, c = crash.
const DRUMS = ['ckhkskhkkkhkskhk', 'kkhkskhkssssssss'];

export async function renderIntroJingle(sampleRate: number): Promise<AudioBuffer> {
  const hit = START + JINGLE_HIT * 4 * STEP;
  const length = Math.ceil((hit + 1 + RING) * sampleRate);
  const ctx = new OfflineAudioContext(2, length, sampleRate);
  const band = new Band(ctx, STEP);
  RHYTHM.forEach((bar, b) => {
    for (let i = 0; i < 16; i++) {
      const t = START + (b * 16 + i) * STEP;
      band.rhythm(bar, i, t);
      band.lead(LEAD[b], i, t);
      const d = DRUMS[b][i];
      band.drum(d, t);
      if (d === 'c') band.drum('k', t);
    }
  });
  // The finale: the big E chord, a crash, a kick, and the lead screaming the
  // high E with a wide vibrato while the clock starts.
  band.chord('E2', hit, 0.95, false);
  band.drum('c', hit);
  band.drum('k', hit);
  band.lead(['E5', ...Array(7).fill('='), '-'], 0, hit);
  return normalize(await ctx.startRendering());
}
