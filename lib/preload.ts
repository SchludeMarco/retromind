import { useSyncExternalStore } from 'react';
import { ENGINE_URL, INTRO_URL, POWER_URL, loadRecording, sharedAudioContext } from './clockSounds';
import { TIMETRAVEL_ORIGIN } from './timetravelLink';

// Preloading (Marco, 2026-12-20: "Ich denke ein preload bei RetroMind und den
// damit verbundenen Apps wäre sehr sinnvoll, da mein Handy sonst wirklich
// schnell überfordert ist wenn sie vieles auf einmal geladen wird. Hier wäre
// sicherlich auch eine Anzeige des preload status beim Start der app
// sinnvoll").
//
// While the start screen is up, everything RetroMind and the apps it opens may
// need later is fetched into the browser's cache, one or two files at a time
// with a short breath between them, instead of many at once the moment a part
// or a layer opens:
//
//  1. RetroMind: first the start's sounds (engine, jingle, whisper, the
//     power-up of the Gaming/Back to the Future buttons) are fetched and
//     decoded, so the key on the start screen can start them at once; then
//     the Zeitreise's own parts that load later (the quiz, the cookbook, What's
//     New …), fonts, pictures and sounds.
//  2. RetroMind Gaming: its scripts, pictures and the hall's sound.
//  3. Back to the Future: its own domain, so its files are fetched by its page
//     /preload.html (repo retromind-back-to-the-future, vite.config.ts) in a
//     hidden frame here. A frame of that domain on this page shares its cache
//     with the real layer later; a fetch from here would not.
//
// The list comes from the build (vite.config.ts preloadPlan). It pauses while
// the page is hidden and while big animations run (holdPreload: the warp of
// the start screen, the time jump into Gaming or Back to the Future), and
// with the phone's data saver on only the start's sounds load. The start
// screen shows the progress (components/PreloadStatus.tsx).

export type PreloadGroupId = 'retromind' | 'gaming' | 'future';
export type PreloadGroup = {
  done: number;
  total: number;
  state: 'waiting' | 'loading' | 'done' | 'skipped';
};
export type PreloadState = {
  started: boolean;
  groups: Record<PreloadGroupId, PreloadGroup>;
};

/** The start's recordings, decoded ahead (lib/clockSounds, components/TimetravelPortal). */
const SOUNDS = [ENGINE_URL, INTRO_URL, POWER_URL, '/audio/retromind-powerup.mp3', '/audio/future-time-loop.mp3'];
const PARALLEL = 2;
const BREATH_MS = 40;
/** Back to the Future's page may stay silent this long (at first, or between two reports), else it is left out. */
const FUTURE_SILENCE_MS = 20_000;

let state: PreloadState = {
  started: false,
  groups: {
    retromind: { done: 0, total: 0, state: 'waiting' },
    gaming: { done: 0, total: 0, state: 'waiting' },
    future: { done: 0, total: 0, state: 'waiting' },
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

/** Everything is loaded (or left out): the start button may be pressed. */
export function preloadFinished(p: PreloadState): boolean {
  return p.started && Object.values(p.groups).every((g) => g.state === 'done' || g.state === 'skipped');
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
const holdListeners = new Set<() => void>();
const held = () => holds.size > 0 || Date.now() < holdUntil || (typeof document !== 'undefined' && document.hidden);

/** Pauses for `ms` (a fixed animation, such as the start screen's warp). */
export function holdPreload(ms: number) {
  holdUntil = Math.max(holdUntil, Date.now() + ms);
  holdListeners.forEach((fn) => fn());
  window.setTimeout(() => holdListeners.forEach((fn) => fn()), ms + 10);
}

/** Pauses until the returned function is called (an animation of open length). */
export function pausePreload(): () => void {
  const token = {};
  holds.add(token);
  holdListeners.forEach((fn) => fn());
  return () => {
    holds.delete(token);
    holdListeners.forEach((fn) => fn());
  };
}

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
async function whenFree() {
  while (held()) await sleep(200);
}

/* ---------- the work ---------- */

function readPlan(): Partial<Record<'retromind' | 'gaming', string[]>> {
  try {
    const el = document.getElementById('rm-preload-plan');
    return el?.textContent ? JSON.parse(el.textContent) : {};
  } catch {
    return {};
  }
}

/** Data saver or a very slow connection: only what the start needs. */
function sparing(): boolean {
  const c = (navigator as any).connection;
  return !!c && (c.saveData === true || /(^|-)2g$/.test(String(c.effectiveType || '')));
}

async function fetchAll(id: PreloadGroupId, files: string[], offset = 0) {
  const queue = [...files];
  const worker = async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      await whenFree();
      try {
        const res = await fetch(url, { credentials: 'same-origin' });
        await res.arrayBuffer();
      } catch {
        /* offline or gone: the part loads when it is opened */
      }
      setGroup(id, { done: state.groups[id].done + 1 });
      await sleep(BREATH_MS);
    }
  };
  if (offset === 0) setGroup(id, { state: 'loading' });
  await Promise.all(Array.from({ length: PARALLEL }, worker));
}

async function loadSounds() {
  const c = sharedAudioContext();
  for (const url of SOUNDS) {
    await whenFree();
    if (c) await loadRecording(c, url);
    else await fetch(url).then((r) => r.arrayBuffer()).catch(() => undefined);
    setGroup('retromind', { done: state.groups.retromind.done + 1 });
  }
}

/** Back to the Future's /preload.html in a hidden frame, reporting its progress. */
function loadFuture(): Promise<void> {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe');
    frame.src = `${TIMETRAVEL_ORIGIN}/preload.html`;
    frame.title = 'Back to the Future preload';
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden;pointer-events:none;';
    let heard = false;
    const control = () => {
      try {
        frame.contentWindow?.postMessage({ type: 'bttf-preload-control', paused: held() }, TIMETRAVEL_ORIGIN);
      } catch {
        /* not there yet */
      }
    };
    const finish = (how: PreloadGroup['state']) => {
      window.removeEventListener('message', onMessage);
      holdListeners.delete(control);
      window.clearTimeout(timeout);
      frame.remove();
      setGroup('future', { state: how });
      resolve();
    };
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== TIMETRAVEL_ORIGIN || e.source !== frame.contentWindow) return;
      const d = e.data;
      if (!d || d.type !== 'bttf-preload') return;
      listen();
      if (!heard) {
        heard = true;
        control();
      }
      const total = Number(d.total) || 0;
      const done = Math.min(total, Number(d.done) || 0);
      if (d.state === 'done') {
        setGroup('future', { total, done: total });
        finish('done');
      } else setGroup('future', { total, done, state: 'loading' });
    };
    // Every report starts the wait anew, so a slow phone gets the time it needs.
    let timeout = 0;
    const listen = () => {
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => (held() ? listen() : finish('skipped')), FUTURE_SILENCE_MS);
    };
    listen();
    window.addEventListener('message', onMessage);
    holdListeners.add(control);
    setGroup('future', { state: 'loading' });
    document.body.appendChild(frame);
  });
}

/** Starts the preloading once per visit (start.tsx). */
export function startPreload() {
  if (state.started || typeof window === 'undefined') return;
  const plan = readPlan();
  const saver = sparing();
  const mainFiles = saver ? [] : plan.retromind ?? [];
  const gamingFiles = plan.gaming ?? [];
  set({
    started: true,
    groups: {
      retromind: { done: 0, total: SOUNDS.length + mainFiles.length, state: 'loading' },
      gaming: { done: 0, total: gamingFiles.length, state: saver || !gamingFiles.length ? 'skipped' : 'waiting' },
      future: { done: 0, total: 0, state: saver ? 'skipped' : 'waiting' },
    },
  });
  // A page hidden again counts as a pause; coming back lets it go on.
  document.addEventListener('visibilitychange', () => holdListeners.forEach((fn) => fn()));
  void (async () => {
    await loadSounds();
    await fetchAll('retromind', mainFiles, SOUNDS.length);
    setGroup('retromind', { state: 'done' });
    if (state.groups.gaming.state === 'waiting') {
      await fetchAll('gaming', gamingFiles);
      setGroup('gaming', { state: 'done' });
    }
    if (state.groups.future.state === 'waiting') await loadFuture();
  })();
}
