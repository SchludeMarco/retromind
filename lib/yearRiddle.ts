import { useSyncExternalStore } from 'react';
import { isGerman, tr } from './i18n';
import { dayKey } from './dailyQuestion';
import { hitOf, yearOf } from './yearFacts';
import { sensationsOfYear } from './sinceThen';

// "Welches Jahr ist das?" – the year riddle of the day (Marco, 2026-12-17:
// "die Leute an der Stange halten", a daily reason to drop by, a streak, and
// something to share with friends). Like Wordle: the same riddle for every
// guest on the same day, five tries, every wrong guess shows one more hint
// and says "later" or "earlier". No AI and no server for the riddle itself:
// the hints come from the hand-picked lists (lib/sinceThen.ts,
// lib/yearFacts.ts). Only the day's score table goes to the server
// (api/highscores.js, game "jahr"), and only with initials.
//
// What you played lives under one key (`retromind.riddle`), which lib/sync.ts
// keeps in step across your devices like everything else.

const KEY = 'retromind.riddle';
/** Riddle no. 1 was this day. */
const START = '2026-12-17';
export const MAX_TRIES = 5;
export const MIN_YEAR = 1955;
export const MAX_YEAR = 2025;
/** Points by the try that got it: 100 on the first, 20 on the last. */
export const POINTS = [100, 80, 60, 40, 20];
export const RIDDLE_GAME = 'jahr';
/** Days kept on the device (enough for the streak). */
const KEEP_DAYS = 120;

export interface RiddleDay {
  guesses: number[];
  /** The score went onto the day's table. */
  posted?: boolean;
}

interface Store {
  days: Record<string, RiddleDay>;
}

// Years with a hit, a line and at least one moment in both languages.
const POOL: number[] = (() => {
  const out: number[] = [];
  for (let y = 1960; y <= 2024; y++) {
    if (hitOf(y) && sensationsOfYear(y, 'en').length && sensationsOfYear(y, 'de').length) out.push(y);
  }
  return out;
})();

const toUtc = (day: string) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));

/** The riddle's number: 1 on the first day. */
export function riddleNumber(day = dayKey()): number {
  return Math.max(1, Math.round((toUtc(day) - toUtc(START)) / 86_400_000) + 1);
}

/** The year to guess on that day, the same for everyone. Steps through the
 *  whole pool in a jumbled order before any year comes back. */
export function riddleYear(day = dayKey()): number {
  const n = riddleNumber(day) - 1;
  // 23 shares no factor with the pool's size, so every year comes once per round.
  let step = 23;
  while (gcd(step, POOL.length) !== 1) step++;
  return POOL[(n * step + 29) % POOL.length];
}

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}

/** Hides any year written in a hint ("Candle in the Wind 1997"). */
const mask = (text: string) => text.replace(/\b(19|20)\d\d\b/g, '····');

export interface Hint {
  emoji: string;
  text: string;
}

/** The hints, hardest first: moments of the year, its No. 1 hit, the decade, what it stood for. */
export function riddleHints(year: number): Hint[] {
  const hints: Hint[] = sensationsOfYear(year)
    .slice(0, 2)
    .map((s) => ({ emoji: s.emoji, text: mask(s.text) }));
  const hit = hitOf(year);
  if (hit) {
    hints.push({
      emoji: '🎵',
      text: mask(tr(`The No. 1 hit of the year in the US: “${hit.title}” by ${hit.artist}`, `Der Nr.-1-Hit des Jahres in den USA: „${hit.title}“ von ${hit.artist}`)),
    });
  }
  const decade = Math.floor(year / 10) * 10;
  hints.push({ emoji: '📅', text: tr(`It was in the ${decade}s.`, `Es war in den ${String(decade).slice(2)}ern (${decade}–${decade + 9}).`) });
  const line = yearOf(year);
  if (line) hints.push({ emoji: '💡', text: mask(isGerman ? `Es war ${line}.` : `It was ${line}.`) });
  return hints;
}

// ---- the store ----

const listeners = new Set<() => void>();
let current: Store = read();

function read(): Store {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw === 'object' && raw.days && typeof raw.days === 'object') return { days: raw.days };
  } catch {
    /* fresh start */
  }
  return { days: {} };
}

function write(next: Store) {
  const keys = Object.keys(next.days).sort();
  const days: Record<string, RiddleDay> = {};
  keys.slice(-KEEP_DAYS).forEach((k) => (days[k] = next.days[k]));
  current = { days };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* still applies for this visit */
  }
  listeners.forEach((fn) => fn());
}

// Another device may have played (lib/sync.ts writes the key directly): read again when the tab comes back.
if (typeof window !== 'undefined') {
  const reread = () => {
    const fresh = read();
    if (JSON.stringify(fresh) !== JSON.stringify(current)) {
      current = fresh;
      listeners.forEach((fn) => fn());
    }
  };
  window.addEventListener('focus', reread);
  window.addEventListener('storage', (e) => { if (e.key === KEY) reread(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reread(); });
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function riddleDay(day = dayKey()): RiddleDay {
  return current.days[day] ?? { guesses: [] };
}

export const isSolved = (d: RiddleDay, year: number) => d.guesses.includes(year);
export const isFinished = (d: RiddleDay, year: number) => isSolved(d, year) || d.guesses.length >= MAX_TRIES;

/** Adds a guess to today's riddle; ignored once it is finished. */
export function addGuess(guess: number, day = dayKey()) {
  const year = riddleYear(day);
  const d = riddleDay(day);
  if (isFinished(d, year) || d.guesses.includes(guess)) return;
  write({ days: { ...current.days, [day]: { ...d, guesses: [...d.guesses, guess] } } });
}

export function markPosted(day = dayKey()) {
  const d = riddleDay(day);
  write({ days: { ...current.days, [day]: { ...d, posted: true } } });
}

/** Points for a finished day: 0 when not solved. */
export function pointsOf(d: RiddleDay, year: number): number {
  const i = d.guesses.indexOf(year);
  return i < 0 ? 0 : POINTS[i] ?? 0;
}

/** Days in a row with a finished riddle, up to today (or up to yesterday while today is still open). */
export function streak(today = dayKey()): number {
  let n = 0;
  const d = new Date(toUtc(today));
  const finishedOn = (k: string) => {
    const day = current.days[k];
    return !!day && isFinished(day, riddleYear(k));
  };
  const key = () => d.toISOString().slice(0, 10);
  if (!finishedOn(key())) d.setUTCDate(d.getUTCDate() - 1);
  while (finishedOn(key())) {
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}

/** Has this device ever played a riddle? (The "New" badge goes away after the first.) */
export const everPlayed = () => Object.values(current.days).some((d) => d.guesses.length > 0);

/** Re-renders whenever a riddle is played, here or on another device. */
export function useRiddle(): Store {
  return useSyncExternalStore(subscribe, () => current, () => current);
}

/** Is today's riddle done? For the "Today" list in the green box. */
export function useRiddleDone(): boolean {
  useRiddle();
  const day = dayKey();
  return isFinished(riddleDay(day), riddleYear(day));
}

// ---- feedback and sharing ----

/** 🟩 spot on, 🟨 at most 2 years off, 🟧 at most 5, 🟥 more. */
export function square(guess: number, year: number): string {
  const off = Math.abs(guess - year);
  return off === 0 ? '🟩' : off <= 2 ? '🟨' : off <= 5 ? '🟧' : '🟥';
}

/** The narrowed range the answer must be in, from the guesses so far. */
export function bounds(guesses: number[], year: number): [number, number] {
  let lo = MIN_YEAR;
  let hi = MAX_YEAR;
  for (const g of guesses) {
    if (g < year) lo = Math.max(lo, g + 1);
    else if (g > year) hi = Math.min(hi, g - 1);
  }
  return [lo, hi];
}

/** The text for WhatsApp & co., Wordle style: no spoiler, just the squares. */
export function shareText(day = dayKey()): string {
  const year = riddleYear(day);
  const d = riddleDay(day);
  const solved = isSolved(d, year);
  const squares = d.guesses.map((g) => square(g, year)).join('');
  const score = solved ? `${d.guesses.indexOf(year) + 1}/${MAX_TRIES}` : `X/${MAX_TRIES}`;
  const s = streak(day);
  const url = typeof location !== 'undefined' ? location.origin : 'https://retromind.vercel.app';
  return [
    tr(`🕰️ RetroMind year riddle #${riddleNumber(day)}`, `🕰️ RetroMind Jahresrätsel #${riddleNumber(day)}`),
    `${squares} ${score}${s > 1 ? ` · 🔥 ${s}` : ''}`,
    tr('Can you beat me?', 'Schaffst du’s besser?'),
    url,
  ].join('\n');
}
