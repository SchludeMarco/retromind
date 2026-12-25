import { useSyncExternalStore } from 'react';
import { closeStubeArea } from '../components/StubeHub';
import { BEAT_S, beatRuns, dropBeat, fadeBeat, msToBeat, strikeLight } from './landingBeat';
import { ignite } from './afterburner';
import { FILM_FIRST_LIGHT_MS, readyFilm } from './films';
import { getStubeRoom } from './stubeRoom';
import { vibrate } from './haptics';
import { gas } from './speedo';
import { dayKey } from './dailyQuestion';

// The landing (Marco, 2026-12-24: "direkt nachdem man die Zeitreise gemacht
// hat flacht der raketenmäßige Start sehr abrupt ab … Die Power vom Anfang
// der App soll erhalten bleiben und den User zur Handlung bewegen"). It
// replaces the frost that froze the room after the journey. One flies through
// the year straight into the dark room, which fills the screen; its lights
// strike one after another on the beat; then the afterburner waits, the one
// thing to do. Held for three seconds, stage 2 lights: the chorus drops, jets
// of fire shoot up and the party lights go on. An X puts it away. Then, or after a while without a touch, the room becomes its
// card again and the rest of the page slides in.
//
//   dark    under the arrival show, set up unseen
//   lights  strikes 1 … 5 (LIGHTS)
//   call    the radio calls, the room still fills the screen
//   drop    it was turned up
//   mission three quick questions to tap (components/BlitzMission.tsx), however the
//           call ended: nobody stands in the room looking for something to do
//   open    the room is its card again; there the small NOS button always hangs
//           (Marco, 2026-12-25: "nicht mehr so brutal, aber trotzdem immer
//           aktivierbar"), and this stage lasts while it is held or burns
//
// Drawn by components/StubeHub.tsx and components/LandingCall.tsx.

export type LandingStage = 'off' | 'dark' | 'lights' | 'call' | 'drop' | 'mission' | 'open';
export interface Landing {
  stage: LandingStage;
  /** How many lights are on, 0 … LIGHTS. */
  lit: number;
  /** The radio still wants to be turned up. */
  calling: boolean;
  /** It was just turned up: party lights for a while. */
  party: boolean;
  /** Stage 2 of the afterburner burns. */
  burning: boolean;
  /** The rendered landing (lib/films.ts); without one the room does it live. */
  film: HTMLVideoElement | null;
  /** Not the first start today: everything twice as fast. */
  quick: boolean;
}

export const LIGHTS = 5;
/** From the start of the flight through the year to the first light, at least. */
const FIRST_LIGHT_MS = 750;
const STRIKE_MS = BEAT_S * 1000;
/** From the last light to the call. */
const CALL_AFTER_MS = 900;
/** The room fills the screen this long if nobody touches anything. */
const CALL_MS = 5000;
/** How long stage 2 burns. */
export const BURN_MS = 3000;
/** In its card: let go too early, and the needle falls back this long. */
const BACK_MS = 1400;

let state: Landing = { stage: 'off', lit: LIGHTS, calling: false, party: false, burning: false, film: null, quick: false };
const PARTY_MS = 7000;
let partyTimer: number | undefined;
let dropping = false;
const listeners = new Set<() => void>();
let timers: number[] = [];
const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));
const clearTimers = () => {
  timers.forEach((t) => window.clearTimeout(t));
  timers = [];
};

/** The room fills the screen and everything else steps aside. */
export const landingFull = (s: LandingStage) => s === 'dark' || s === 'lights' || s === 'call' || s === 'drop' || s === 'mission';

function set(next: Partial<Landing>) {
  const was = landingFull(state.stage);
  state = { ...state, ...next };
  const full = landingFull(state.stage);
  document.documentElement.classList.toggle('rm-landing', full);
  if (was && !full) {
    document.documentElement.classList.add('rm-landed');
    window.setTimeout(() => document.documentElement.classList.remove('rm-landed'), 900);
  }
  listeners.forEach((fn) => fn());
}

export const getLanding = () => state;
export function useLanding(): Landing {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getLanding,
    getLanding
  );
}

// Only a room that is on the page can be landed in.
let rooms = 0;
export function roomMounted(): () => void {
  rooms++;
  return () => {
    rooms--;
    if (!rooms) endLanding();
  };
}

const LANDED_KEY = 'retromind.visit.landed';
/** Whether the app was started today already; from now on it was. */
export function startedToday(): boolean {
  try {
    const today = dayKey();
    const before = localStorage.getItem(LANDED_KEY) === today;
    localStorage.setItem(LANDED_KEY, today);
    return before;
  } catch {
    return false;
  }
}

/** Behind the arrival show: the room takes the whole screen, still dark. */
export function prepareLanding(quick = false) {
  if (!rooms || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // An open area of the room is put away; anything else in front (the train
  // ride, a quiz, the settings) stays, and the room lands without a show.
  if (document.querySelector('.rm-stube-sheet')) closeStubeArea();
  if (document.querySelector('[aria-modal="true"]:not(.rm-stube-sheet), .rm-iv')) return;
  clearTimers();
  dropping = false;
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  // The film is upright; on a wide screen the room lights up by itself.
  const film = window.innerWidth / window.innerHeight < 0.72 ? readyFilm('landing', getStubeRoom()) : null;
  set({ stage: 'dark', lit: 0, calling: false, film, quick });
  // Should the show never come to its end, nobody stays in the dark.
  later(startLights, 9000);
}

let firstAt = 0;
function strike(n: number) {
  set({ stage: 'lights', lit: n });
  strikeLight(n);
  vibrate(n === LIGHTS ? 60 : 18);
  const { quick } = state;
  if (n === 1) firstAt = performance.now();
  if (n === LIGHTS) later(call, quick ? CALL_AFTER_MS / 2 : CALL_AFTER_MS);
  // Quick: on every half beat, counted from the first light.
  else if (quick) later(() => strike(n + 1), firstAt + (n * STRIKE_MS) / 2 - performance.now());
  else later(() => strike(n + 1), msToBeat(STRIKE_MS * 0.6, STRIKE_MS));
}

/** The flight through the year begins: the lights strike on the beat. */
export function startLights() {
  if (state.stage !== 'dark') return;
  clearTimers();
  const { film, quick } = state;
  const speed = quick ? 2 : 1;
  if (film) {
    // Its first light has to fall on a beat too, so it may wait a moment.
    const run = FILM_FIRST_LIGHT_MS / speed;
    const wait = msToBeat(run, run);
    film.playbackRate = speed;
    later(() => film.play().catch(() => set({ film: null })), wait - run);
    later(() => strike(1), wait);
  } else later(() => strike(1), msToBeat(FIRST_LIGHT_MS / speed, FIRST_LIGHT_MS / speed));
}

function call() {
  clearTimers();
  set({ stage: 'call', lit: LIGHTS, calling: true, film: null });
  later(settle, CALL_MS);
}

/** A tap while the lights go on: all of them at once. */
export function skipLights() {
  if (state.stage !== 'dark' && state.stage !== 'lights') return;
  clearTimers();
  strike(LIGHTS);
}

/** The call is over, answered or not: straight on to the mission. */
export function settle() {
  if (state.stage !== 'call' && state.stage !== 'drop') return;
  if (state.calling) fadeBeat(4);
  startMission();
}

/** Three quick questions, the room still filling the screen. Also from the speedometer. */
export function startMission() {
  if (!rooms || state.burning) return;
  clearTimers();
  if (!landingFull(state.stage)) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  set({ stage: 'mission', lit: LIGHTS, calling: false, film: null });
}

/** Someone is steering the room: no more waiting for the call to time out. */
export function holdCall(on: boolean) {
  if (!state.calling || dropping) return;
  clearTimers();
  if (!on) later(state.stage === 'call' ? settle : endLanding, state.stage === 'call' ? CALL_MS : BACK_MS);
}

/** Turned up all the way. */
export function dropLanding() {
  if (!state.calling || dropping) return;
  dropping = true;
  clearTimers();
  // Room and lights go off together with the chorus, on the beat.
  const wait = dropBeat();
  if (wait) later(drop, wait);
  else drop();
}

function drop() {
  clearTimers();
  dropping = false;
  gas('nos');
  vibrate([40, 30, 120]);
  ignite(BURN_MS / 1000);
  const full = state.stage === 'call';
  set({ stage: full ? 'drop' : 'open', calling: false, party: true, burning: true });
  window.setTimeout(() => set({ burning: false }), BURN_MS - 50);
  window.clearTimeout(partyTimer);
  partyTimer = window.setTimeout(() => set({ party: false }), PARTY_MS);
  // The chorus plays on for a while, unless the visitor's own music takes over before (App.tsx).
  if (beatRuns()) fadeBeat(3, 9);
  later(full ? settle : endLanding, BURN_MS);
}

/** The small button in the card is pressed. */
export function callAgain() {
  if (!rooms || state.calling || state.burning || landingFull(state.stage)) return;
  clearTimers();
  set({ stage: 'open', lit: LIGHTS, calling: true, film: null });
}

/** Straight away, without holding: the speedometer's task. */
export function fireNos() {
  callAgain();
  dropLanding();
}

/** The X: put away, back to the room as it always is. */
export function dismissCall() {
  if (!state.calling || dropping) return;
  set({ calling: false });
  fadeBeat(2);
  if (landingFull(state.stage)) settle();
  else endLanding();
}

export function endLanding() {
  if (state.stage === 'off') return;
  const { calling } = state;
  clearTimers();
  dropping = false;
  set({ stage: 'off', lit: LIGHTS, calling: false, film: null });
  if (calling) fadeBeat(2);
}
