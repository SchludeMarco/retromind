import { useSyncExternalStore } from 'react';
import { freeFilms } from './films';
import { preloadBeat } from './landingBeat';
import { ENGINE_URL, INTRO_URL, KEY_URL, LAUNCH_URL, loadRecording, sharedAudioContext } from './clockSounds';

// Preloading. Since 2026-12-23 only what the start itself plays: Marco, "das
// Preloading muss nicht alles volle Kante sein … nur Bereiche, die man
// wirklich aufruft, sollten geladen werden". Before (2026-12-20) everything of
// RetroMind, Gaming and Back to the Future was fetched ahead and the start
// button waited for all of it, too much for a weak phone.
//
// While the start screen is up, the start's sounds (engine, key, jingle, launch)
// are fetched and decoded one by one, so the key can start them at once. The
// lazy parts (quiz, cookbook …) load when they are opened; Gaming and Back to
// the Future load during the time jump that leads there
// (components/TimetravelPortal.tsx).
//
// It pauses while the page is hidden and while big animations run
// (holdPreload, pausePreload). The start screen shows the progress
// (components/PreloadStatus.tsx).

export type PreloadGroupId = 'retromind';
export type PreloadGroup = {
  done: number;
  total: number;
  state: 'waiting' | 'loading' | 'done';
};
export type PreloadState = {
  started: boolean;
  groups: Record<PreloadGroupId, PreloadGroup>;
};

/** The start's recordings, decoded ahead (lib/clockSounds). */
const SOUNDS = [ENGINE_URL, KEY_URL, INTRO_URL, LAUNCH_URL];

let state: PreloadState = {
  started: false,
  groups: {
    retromind: { done: 0, total: 0, state: 'waiting' },
  },
};
const listeners = new Set<() => void>();

function set(next: Partial<PreloadState>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}
function setGroup(id: PreloadGroupId, next: Partial<PreloadGroup>) {
  set({ groups: { ...state.groups, [id]: { ...state.groups[id], ...next } } });
}

/** Everything is loaded: the start button may be pressed. */
export function preloadFinished(p: PreloadState): boolean {
  return p.started && Object.values(p.groups).every((g) => g.state === 'done');
}

/** The progress, for the start screen. */
export function usePreload(): PreloadState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    () => state
  );
}

/* ---------- pausing while animations run ---------- */

let holdUntil = 0;
const holds = new Set<object>();
const held = () => holds.size > 0 || Date.now() < holdUntil || (typeof document !== 'undefined' && document.hidden);

/** Pauses for `ms` (a fixed animation, such as the start screen's warp). */
export function holdPreload(ms: number) {
  holdUntil = Math.max(holdUntil, Date.now() + ms);
}

/** Pauses until the returned function is called (an animation of open length). */
export function pausePreload(): () => void {
  const token = {};
  holds.add(token);
  return () => {
    holds.delete(token);
    };
}

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
async function whenFree() {
  while (held()) await sleep(200);
}

/* ---------- the work ---------- */

async function loadSounds() {
  const c = sharedAudioContext();
  for (const url of SOUNDS) {
    await whenFree();
    if (c) await loadRecording(c, url);
    else await fetch(url).then((r) => r.arrayBuffer()).catch(() => undefined);
    setGroup('retromind', { done: state.groups.retromind.done + 1 });
  }
}

/** Starts the preloading once per visit (start.tsx). */
export function startPreload() {
  if (state.started || typeof window === 'undefined') return;
  set({
    started: true,
    groups: {
      retromind: { done: 0, total: SOUNDS.length, state: 'loading' },
    },
  });
  void loadSounds()
    .then(() => setGroup('retromind', { state: 'done' }))
    // What the landing needs (lib/landingBeat.ts), while the engine and the
    // jingle play: the start button doesn't wait for it.
    .then(whenFree)
    .then(preloadBeat)
    // Then the films of the chosen destination (lib/films.ts).
    .then(() => freeFilms(whenFree));
}
