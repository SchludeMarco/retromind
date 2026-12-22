import { isMuted } from './mute';
import { sharedAudioContext } from './clockSounds';

// The sounds of the preloading (Marco, 2026-12-22: "wenn der Ladezustand von
// einem Teil des Preloads fertig ist, sollte so ein Bling kommen einfach. Und
// wenn alle 3 fertig sind, sollte ein größerer Bestätigungston kommen").
// Both are synthesized here, no files to load. They stay silent with sound
// switched off, and before the first tap: until then the phone doesn't let a
// page play anything (the panel under the start button still shows the ✓).
// Played by PreloadToast (components/PreloadStatus.tsx).

function ready(): AudioContext | null {
  if (isMuted()) return null;
  const c = sharedAudioContext();
  return c && c.state === 'running' ? c : null;
}

/** One bell-like note: a sine with a quieter overtone, quick attack, ringing out. */
function bell(c: AudioContext, out: AudioNode, freq: number, at: number, length: number, level: number) {
  for (const [ratio, part] of [
    [1, 1],
    [2.76, 0.22],
    [5.4, 0.06],
  ] as const) {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq * ratio;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level * part, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length / ratio ** 0.5);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + length + 0.05);
  }
}

function output(c: AudioContext, gain: number): GainNode {
  const g = c.createGain();
  g.gain.value = gain;
  g.connect(c.destination);
  return g;
}

/** A short, bright "bling" when one part has finished preloading. */
export function playPreloadBling() {
  const c = ready();
  if (!c) return;
  const out = output(c, 0.35);
  const t = c.currentTime + 0.02;
  bell(c, out, 1318.5, t, 0.55, 0.6); // E6
  bell(c, out, 1975.5, t + 0.07, 0.7, 0.5); // B6
  window.setTimeout(() => out.disconnect(), 1200);
}

/** The bigger confirmation when everything is preloaded: a rising chime into a held chord. */
export function playPreloadAllDone() {
  const c = ready();
  if (!c) return;
  const out = output(c, 0.32);
  const t = c.currentTime + 0.02;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((f, i) => bell(c, out, f, t + i * 0.11, 0.9, 0.55));
  // The chord rings on underneath, warm and a bit longer.
  const chordAt = t + notes.length * 0.11;
  for (const f of [523.25, 659.25, 783.99, 1046.5, 1568]) {
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0, chordAt);
    g.gain.linearRampToValueAtTime(0.13, chordAt + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, chordAt + 1.8);
    o.connect(g).connect(out);
    o.start(chordAt);
    o.stop(chordAt + 1.9);
  }
  bell(c, out, 2093, chordAt, 1.4, 0.4); // C7 sparkle on top
  window.setTimeout(() => out.disconnect(), 3000);
}
