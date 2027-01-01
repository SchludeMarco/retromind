// Turns the music down for a moment while a voice speaks (Marco, 2026-11-25:
// "Welcome back" in the Stube was drowned out by the background music).
// The voice calls duckMusic(); every music source listens with onMusicDuck:
// Spotify's Premium player glides quieter and back, the embedded player
// (which has no volume at all) pauses for the moment and carries on, and
// the arrival show's hit fanfare dips under the voice.

type Listener = (ducked: boolean) => void;

const listeners = new Set<Listener>();
let ducked = false;
let timer: number | null = null;

/** Music quieter for `ms` milliseconds (a new call extends it). */
export function duckMusic(ms: number) {
  if (timer !== null) window.clearTimeout(timer);
  if (!ducked) {
    ducked = true;
    listeners.forEach((l) => l(true));
  }
  timer = window.setTimeout(() => {
    timer = null;
    ducked = false;
    listeners.forEach((l) => l(false));
  }, ms);
}

export function isMusicDucked(): boolean {
  return ducked;
}

/** Calls `listener` when the music should go quiet (true) and come back (false); returns the unsubscribe. */
export function onMusicDuck(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Music off while RetroMind Gaming is open (Marco, 2026-12-19: "Wenn man zu
// Gaming wechselt, sollte die Musik langsam leise werden und ausgehen"). The
// hall has its own sound. holdMusic(true) fades the music out and pauses it;
// holdMusic(false) brings it back softly, if it was playing before.
type HoldListener = (held: boolean) => void;

const holdListeners = new Set<HoldListener>();
/** Who wants silence: the ceiling TV and an area may do so at once, and the music waits for both. */
const holders = new Set<string>();
let held = false;

export function holdMusic(on: boolean, who = 'app') {
  if (on) holders.add(who);
  else holders.delete(who);
  if (holders.size > 0 === held) return;
  held = !held;
  holdListeners.forEach((l) => l(held));
}

// A TV that falls silent lets go a moment later: until then its video has given
// the sound back to the phone (Spotify would be paused right away again), and
// going from the large video back to the room's TV doesn't start the music for
// half a second in between.
const LET_GO_MS = 900;
const letting = new Map<string, number>();
/** Like holdMusic, for something with a sound of its own that goes on and off. */
export function holdMusicFor(who: string, on: boolean) {
  window.clearTimeout(letting.get(who));
  letting.delete(who);
  if (on) holdMusic(true, who);
  else if (holders.has(who)) letting.set(who, window.setTimeout(() => {
    letting.delete(who);
    holdMusic(false, who);
  }, LET_GO_MS));
}

export function isMusicHeld(): boolean {
  return held;
}

/** Held by anything but the street and the pub's door, which play music of their own. */
export const isMusicHeldElsewhere = () => [...holders].some((w) => w !== 'pub-door');

/** Calls `listener` when the music should fade out and stop (true) or come back (false). */
export function onMusicHold(listener: HoldListener): () => void {
  holdListeners.add(listener);
  return () => {
    holdListeners.delete(listener);
  };
}

// Music very quiet, for as long as one stands in front of the pub's door (Marco,
// 2026-12-30: "dass da schon die Musik ziemlich leise wird"). Unlike a duck it
// has no end of its own. A player without a volume waits instead
// (hooks/useSpotifyBackground.ts).
/** What is left of the volume. */
export const QUIET = 0.18;
const quietListeners = new Set<(on: boolean) => void>();
/** Who wants it: the pub's door and the street in front of it. */
const hushers = new Set<string>();
let quiet = false;

export function quietMusic(on: boolean, who = 'pub') {
  if (on) hushers.add(who);
  else hushers.delete(who);
  if (hushers.size > 0 === quiet) return;
  quiet = !quiet;
  quietListeners.forEach((l) => l(quiet));
}

export function isMusicQuiet(): boolean {
  return quiet;
}

export function onMusicQuiet(listener: (on: boolean) => void): () => void {
  quietListeners.add(listener);
  return () => {
    quietListeners.delete(listener);
  };
}
