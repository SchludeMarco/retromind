import { useSyncExternalStore } from 'react';
import { dayKey } from './dailyQuestion';

// The speedometer of the Stube (Marco, 2026-12-24, plan "Der Schwung bleibt":
// "den User zur Handlung bewegen"). The one from the start button lives on in
// the room: whatever one does steps on the gas, and at 88 MPH the next time
// jump lights, into a surprise year of one's own life. Everything counts once
// per round; a jump or a new day starts the next one.
// Shown by components/Speedometer.tsx.

export const FULL_SPEED = 88;

/** What gives gas, and how much: doing something 22, having a look 11. */
export const GAS = {
  nos: 22, mission: 22, riddle: 22, memory: 22, poll: 22, habit: 22, arcade: 22,
  tv: 11, radio: 11, board: 11, shelf: 11, window: 11, train: 11, phone: 11,
} as const;
export type GasId = keyof typeof GAS;

interface Round {
  /** Day and destination this round belongs to. */
  key: string;
  done: GasId[];
  /** What the needle has shown so far; it climbs when someone sees it. */
  shown: number;
  /** Years already visited, for the surprise. */
  years: number[];
  /** The next stop, picked as soon as it is earned, so its films can load. */
  next: number | null;
}

const KEY = 'retromind.speedo';
const EMPTY: Round = { key: '', done: [], shown: 0, years: [], next: null };

function read(): Round {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && Array.isArray(raw.done) && Array.isArray(raw.years)) {
      return { ...EMPTY, ...raw, done: raw.done.filter((d: string) => d in GAS), shown: Number(raw.shown) || 0 };
    }
  } catch {
    /* no storage: a round per visit */
  }
  return EMPTY;
}

let round = read();
const listeners = new Set<() => void>();
function set(next: Partial<Round>) {
  round = { ...round, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(round));
  } catch {
    /* still counts for this visit */
  }
  listeners.forEach((fn) => fn());
}

export const speedOf = (r: Round) => Math.min(FULL_SPEED, r.done.reduce((sum, id) => sum + GAS[id], 0));

export function useSpeedo(): Round {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => round,
    () => round
  );
}

/** From the app: where one is now. Another place or day starts a new round. */
export function speedoAt(destination: string, year: number) {
  const key = `${dayKey()}|${destination}`;
  if (round.key === key) return;
  set({ key, done: [], shown: 0, next: null, years: [...round.years.filter((y) => y !== year), year].slice(-60) });
}

export function gas(id: GasId) {
  if (round.done.includes(id) || speedOf(round) >= FULL_SPEED) return;
  set({ done: [...round.done, id] });
}

/** The needle has arrived. */
export const speedShown = (mph: number) => round.shown !== mph && set({ shown: mph });

/** A year of one's own life not visited yet, rather from another decade. */
export function pickNextYear(birthYear: number | null, now: number, today = new Date().getFullYear()): number {
  if (round.next && round.next !== now) return round.next;
  const from = Math.max(1960, (birthYear ?? 1970) + 4);
  const all: number[] = [];
  for (let y = Math.min(from, today - 1); y < today; y++) if (y !== now) all.push(y);
  const decade = (y: number) => Math.floor(y / 10);
  const fresh = all.filter((y) => !round.years.includes(y));
  const far = fresh.filter((y) => decade(y) !== decade(now));
  const pool = far.length ? far : fresh.length ? fresh : all;
  const next = pool[Math.floor(Math.random() * pool.length)] ?? now - 1;
  set({ next });
  return next;
}
