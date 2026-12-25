import { tr } from './i18n';
import { sensationsOfYear, type Sensation } from './sinceThen';
import { hitOf } from './yearFacts';
import { playedForQuiz } from './gameYouth';

// The questions of the lightning mission (components/BlitzMission.tsx): three
// per mission, one tap each, about the year one has just landed in. No AI and
// no server: they are put together from the hand-picked lists (lib/sinceThen.ts,
// lib/yearFacts.ts). What was asked lately doesn't come back for a while.

export interface MissionOption {
  icon: string;
  text: string;
  year: number;
}
export interface MissionQuestion {
  text: string;
  options: MissionOption[];
  /** Index of the right one. */
  right: number;
}

export const QUESTIONS = 3;
const KEY = 'retromind.mission.asked';
const KEEP = 24;
const FROM = 1950;

const shuffle = <T,>(list: T[]): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function readAsked(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((k) => typeof k === 'string') : [];
  } catch {
    return [];
  }
}

/** "Candle in the Wind 1997" would give itself away. */
const noYear = (text: string) => text.replace(/\s*\b(19|20)\d\d\b/g, '');

/** Years to ask about, the destination first, then ever further away. */
function yearsAround(year: number, last: number): number[] {
  const out: number[] = [];
  for (let y = FROM; y <= last; y++) out.push(y);
  return out.sort((a, b) => Math.abs(a - year) - Math.abs(b - year) || a - b);
}

/** Two other years, far enough away to be wrong and near enough to be tempting. */
function others(year: number, has: (y: number) => boolean, last: number): number[] {
  const near = yearsAround(year, last).filter((y) => Math.abs(y - year) >= 4 && has(y));
  const picked: number[] = [];
  for (const y of shuffle(near.slice(0, 12))) if (picked.length < 2 && picked.every((p) => p !== y)) picked.push(y);
  return picked;
}

function build(text: string, options: MissionOption[], isRight: (o: MissionOption) => boolean): MissionQuestion {
  const mixed = shuffle(options);
  return { text, options: mixed, right: mixed.findIndex(isRight) };
}

type Kind = 'moment' | 'hit' | 'games';
/** Three questions of a mission. */
export const missionQuestions = (destination: number): MissionQuestion[] => make(destination);
/** One of a kind, for a topic (lib/topics.ts). */
export const missionQuestion = (kind: Kind, destination: number): MissionQuestion | null => make(destination, kind)[0] ?? null;

function make(destination: number, only?: Kind, today = new Date().getFullYear()): MissionQuestion[] {
  const last = today - 1;
  const year = Math.min(last, Math.max(FROM, destination));
  const asked = readAsked();
  const used: string[] = [];
  const fresh = (key: string) => !asked.includes(key) && !used.includes(key);
  const around = yearsAround(year, last);
  const pickOf = (y: number): Sensation => shuffle(sensationsOfYear(y))[0];
  const hasMoment = (y: number) => sensationsOfYear(y).length > 0;

  // 1. What happened in that year? (or the nearest one not asked lately)
  const moment = (): MissionQuestion | null => {
    for (const y of around) {
      const s = shuffle(sensationsOfYear(y)).find((m) => fresh(`m:${y}:${m.month}:${m.emoji}`));
      if (!s) continue;
      const wrong = others(y, hasMoment, last).map(pickOf);
      if (wrong.length < 2) continue;
      used.push(`m:${y}:${s.month}:${s.emoji}`);
      return build(tr(`What happened in ${y}?`, `Was geschah ${y}?`), [s, ...wrong].map((o) => ({ icon: o.emoji, text: o.text, year: o.year })), (o) => o.year === y);
    }
    return null;
  };

  // 2. The No. 1 hit of that year.
  const hit = (): MissionQuestion | null => {
    const y = around.find((v) => hitOf(v) && fresh(`h:${v}`));
    if (!y) return null;
    const years = [y, ...others(y, (v) => !!hitOf(v), last)];
    if (years.length < 3) return null;
    used.push(`h:${y}`);
    return build(
      tr(`Which was the US No. 1 hit of ${y}?`, `Was war ${y} der Nr.-1-Hit in den USA?`),
      years.map((v) => ({ icon: '🎵', text: `${noYear(hitOf(v)!.title)} · ${hitOf(v)!.artist}`, year: v })),
      (o) => o.year === y
    );
  };

  // 3. What came first? Three moments of the time around it, all of different years.
  const first = (): MissionQuestion | null => {
    const years = shuffle(around.filter(hasMoment).slice(0, 18)).slice(0, 3);
    if (years.length < 3) return null;
    const earliest = Math.min(...years);
    return build(tr('What came first?', 'Was war zuerst da?'), years.map(pickOf).map((o) => ({ icon: o.emoji, text: o.text, year: o.year })), (o) => o.year === earliest);
  };

  // 3b. The same with games one played oneself (lib/gameYouth.ts), once there are a few.
  const games = (): MissionQuestion | null => {
    const picked: MissionOption[] = [];
    const all = playedForQuiz();
    if (all.length < 5 || (!only && Math.random() < 0.3)) return null;
    for (const g of shuffle(all)) if (picked.length < 3 && picked.every((p) => p.year !== g.year)) picked.push(g);
    if (picked.length < 3) return null;
    const earliest = Math.min(...picked.map((p) => p.year));
    return build(tr('Which series started first?', 'Was kam zuerst raus?'), picked, (o) => o.year === earliest);
  };

  const list = (only ? [{ moment, hit, games }[only]()] : [moment(), hit(), games() ?? first()]).filter((q): q is MissionQuestion => !!q);
  try {
    localStorage.setItem(KEY, JSON.stringify([...used, ...asked].slice(0, KEEP)));
  } catch {
    /* then something may come back sooner */
  }
  return list;
}
