import { useSyncExternalStore } from 'react';
import { tr } from './i18n';
import { dayKey, weekKey } from './dailyQuestion';

// Challenges all over RetroMind (Marco, 2026-12-27: "Challenges in die App
// stecken, überall irgendwo irgendwas"). Eight quick games of skill, each at
// home with one thing in the Stube: rewind the tape at the radio, dial a
// number by heart at the phone, let go at exactly 88 MPH at the window.
// Three of them count every day, the same three for every guest; their stars
// go onto a shared table of the week, and every challenge has its own record
// to beat (api/highscores.js, game "challenge" and "ch…").
//
// Everything lives under one key (`retromind.challenges`), which lib/sync.ts
// keeps in step across devices. Played in components/ChallengePlay.tsx.

export type ChallengeId = 'tape' | 'dial' | 'sort' | 'zap' | 'mph' | 'train' | 'years' | 'pairs';
/** The things in the Stube that carry a challenge (a part of StubeArea). */
export type ChallengePlace = 'radio' | 'phone' | 'shelf' | 'tv' | 'window' | 'train' | 'calendar' | 'album';

export interface Challenge {
  id: ChallengeId;
  at: ChallengePlace;
  icon: string;
  color: string;
  title: string;
  /** What to do, in a sentence or two. */
  how: string;
  /** Fewer is better (seconds, distance). */
  low?: boolean;
  /** What it takes for one, two and three stars. */
  stars: [number, number, number];
  show: (value: number) => string;
}

const seconds = (v: number) => tr(`${(v / 10).toFixed(1)} s`, `${(v / 10).toFixed(1).replace('.', ',')} s`);

export const CHALLENGES: Challenge[] = [
  {
    id: 'tape', at: 'radio', icon: '📼', color: '#ffb347',
    title: tr('Rewind the tape', 'Bandsalat!'),
    how: tr('The tape is hanging out. Tap as fast as you can and wind it back in with the pencil. You have 8 seconds, and two thumbs are allowed.', 'Das Band hängt raus. Tippe so schnell du kannst und dreh es mit dem Bleistift wieder rein. Du hast 8 Sekunden, zwei Daumen sind erlaubt.'),
    stars: [30, 45, 60],
    show: (v) => tr(`${v} turns`, `${v} Umdrehungen`),
  },
  {
    id: 'dial', at: 'phone', icon: '☎️', color: '#ff7aa8',
    title: tr('Dial by heart', 'Auswendig wählen'),
    how: tr('Remember the number, then dial it. It gets one digit longer every time, until you get it wrong.', 'Merk dir die Nummer und wähl sie dann. Jedes Mal kommt eine Ziffer dazu, bis du dich verwählst.'),
    stars: [5, 7, 9],
    show: (v) => tr(`${v} digits`, `${v} Ziffern`),
  },
  {
    id: 'sort', at: 'shelf', icon: '📚', color: '#8fe0c0', low: true,
    title: tr('Sort the shelf', 'Regal sortieren'),
    how: tr('Six things from back then: tap them from the oldest to the newest. A wrong tap costs 3 seconds.', 'Sechs Dinge von damals: Tippe sie vom ältesten bis zum neuesten an. Ein falscher Tipp kostet 3 Sekunden.'),
    stars: [400, 250, 150],
    show: seconds,
  },
  {
    id: 'zap', at: 'tv', icon: '📺', color: '#8fd0ff', low: true,
    title: tr('Fastest zapper', 'Schnellster Zapper'),
    how: tr('Snow on the screen. The moment the picture appears, tap! Three rounds, the average counts. Too early costs a full second.', 'Schnee auf dem Bildschirm. Sobald das Bild kommt: tippen! Drei Runden, der Schnitt zählt. Zu früh kostet eine ganze Sekunde.'),
    stars: [600, 420, 320],
    show: (v) => `${v} ms`,
  },
  {
    id: 'mph', at: 'window', icon: '⚡', color: '#7aa7ff', low: true,
    title: tr('Exactly 88 MPH', 'Genau 88 MPH'),
    how: tr('Keep your finger on the gas and let go at exactly 88 miles per hour. Three runs, and what you are off by adds up.', 'Bleib mit dem Finger auf dem Gas und lass bei genau 88 Meilen pro Stunde los. Drei Läufe, die Abweichungen zählen zusammen.'),
    stars: [240, 120, 60],
    show: (v) => tr(`${(v / 10).toFixed(1)} MPH off`, `${(v / 10).toFixed(1).replace('.', ',')} MPH daneben`),
  },
  {
    id: 'train', at: 'train', icon: '🚂', color: '#ff9f6b',
    title: tr('Stop at the platform', 'Halt am Bahnsteig'),
    how: tr('Tap to brake when the engine is at the platform. The train gets faster every time and the platform shorter. Miss it once and the ride is over.', 'Tippe zum Bremsen, wenn die Lok am Bahnsteig ist. Der Zug wird jedes Mal schneller und der Bahnsteig kürzer. Einmal vorbei, und die Fahrt ist zu Ende.'),
    stars: [3, 6, 10],
    show: (v) => (v === 1 ? tr('1 stop', '1 Halt') : tr(`${v} stops`, `${v} Halte`)),
  },
  {
    id: 'years', at: 'calendar', icon: '📅', color: '#ff6b5b',
    title: tr('Earlier or later?', 'Früher oder später?'),
    how: tr('Did it come before or after? As many right answers as you can in 30 seconds. A wrong one costs 3 seconds.', 'Kam das davor oder danach? So viele richtige Antworten wie möglich in 30 Sekunden. Eine falsche kostet 3 Sekunden.'),
    stars: [6, 10, 14],
    show: (v) => tr(`${v} right`, `${v} richtig`),
  },
  {
    id: 'pairs', at: 'album', icon: '🃏', color: '#ffd36b', low: true,
    title: tr('Find the pairs', 'Pärchen finden'),
    how: tr('Twelve cards, six pairs. Turn them all up, as fast as you can.', 'Zwölf Karten, sechs Pärchen. Deck alle auf, so schnell du kannst.'),
    stars: [450, 300, 200],
    show: seconds,
  },
];

export const challengeById = (id: ChallengeId) => CHALLENGES.find((c) => c.id === id)!;
export const challengeAt = (place: string) => CHALLENGES.find((c) => c.at === place);

/** Beats the other value? */
export const better = (c: Challenge, a: number, b: number) => (c.low ? a < b : a > b);
export const starsFor = (c: Challenge, value: number): number => c.stars.filter((s) => (c.low ? value <= s : value >= s)).length;

export const PER_DAY = 3;
export const MAX_DAY = PER_DAY * 3;

const dayNumber = (day: string) => Math.round(Date.parse(`${day}T12:00:00Z`) / 86_400_000);
/** Today's three, the same for everybody; over eight days each comes up three times. */
export function challengesOfDay(day = dayKey()): Challenge[] {
  const n = dayNumber(day);
  return Array.from({ length: PER_DAY }, (_, i) => CHALLENGES[(n * PER_DAY + i) % CHALLENGES.length]);
}

// --- what one has done -------------------------------------------------------

interface Store {
  best: Partial<Record<ChallengeId, number>>;
  /** The best value already on the shared table. */
  posted: Partial<Record<ChallengeId, number>>;
  /** Day → stars of that day's challenges (0: tried, no star). */
  days: Record<string, Partial<Record<ChallengeId, number>>>;
  /** Week → stars already on the shared table. */
  weeks: Record<string, number>;
}
const KEY = 'retromind.challenges';
const KEEP_DAYS = 200;

const obj = (v: unknown) => (v && typeof v === 'object' ? (v as any) : {});
function read(): Store {
  let raw: any = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    /* fresh start */
  }
  raw = obj(raw);
  return { best: obj(raw.best), posted: obj(raw.posted), days: obj(raw.days), weeks: obj(raw.weeks) };
}

let current = read();
const listeners = new Set<() => void>();
function save(next: Partial<Store>) {
  current = { ...current, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* still counts for this visit */
  }
  listeners.forEach((fn) => fn());
}
if (typeof window !== 'undefined') {
  const reread = () => {
    const fresh = read();
    if (JSON.stringify(fresh) === JSON.stringify(current)) return;
    current = fresh;
    listeners.forEach((fn) => fn());
  };
  window.addEventListener('focus', reread);
  window.addEventListener('storage', (e) => e.key === KEY && reread());
}

export function useChallenges(): Store {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => current,
    () => current
  );
}

/** Today's stars of a challenge; undefined: not played today. */
export const starsToday = (id: ChallengeId, day = dayKey()): number | undefined => current.days[day]?.[id];
const sum = (d: Partial<Record<ChallengeId, number>> = {}) => Object.values(d).reduce<number>((a, b) => a + (b ?? 0), 0);
export const dayStars = (day = dayKey()) => sum(current.days[day]);
export const allStars = () => Object.values(current.days).reduce<number>((a, d) => a + sum(d), 0);
export const weekStars = (week = weekKey()) =>
  Object.entries(current.days).reduce((a, [day, d]) => (weekKey(new Date(`${day}T12:00:00`)) === week ? a + sum(d) : a), 0);
/** The next one of today that was not played yet. */
export const nextToday = (except?: ChallengeId) => challengesOfDay().find((c) => c.id !== except && starsToday(c.id) === undefined);

/** Days in a row with all three played; today counts once it is done. */
export function challengeStreak(): number {
  const full = (d: Date) => Object.keys(current.days[dayKey(d)] ?? {}).length >= PER_DAY;
  const d = new Date();
  if (!full(d)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (full(d)) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export interface Result {
  value: number;
  stars: number;
  /** The best before this run. */
  before?: number;
  record: boolean;
  /** One of today's three. */
  today: boolean;
}

export function finish(c: Challenge, value: number): Result {
  const day = dayKey();
  const stars = starsFor(c, value);
  const before = current.best[c.id];
  // Nothing done at all (e.g. dialled wrong right away) is no best.
  const record = (c.low || value > 0) && (before === undefined || better(c, value, before));
  const today = challengesOfDay(day).some((t) => t.id === c.id);
  const next: Partial<Store> = {};
  if (record) next.best = { ...current.best, [c.id]: value };
  if (today) {
    const mine = { ...current.days[day], [c.id]: Math.max(stars, current.days[day]?.[c.id] ?? 0) };
    const days = { ...current.days, [day]: mine };
    next.days = Object.fromEntries(Object.keys(days).sort().slice(-KEEP_DAYS).map((k) => [k, days[k]]));
  }
  save(next);
  return { value, stars, before, record, today };
}

const RANKS: [number, string][] = [
  [0, tr('Newcomer', 'Neuling')],
  [10, tr('Tape Winder', 'Bandsalat-Retter')],
  [30, tr('Schoolyard Champ', 'Schulhof-Champion')],
  [75, tr('Time Racer', 'Zeitraser')],
  [150, tr('Living Legend', 'Lebende Legende')],
  [300, tr('Lord of Time', 'Herr der Zeit')],
];
export function rank(stars = allStars()): { name: string; next?: { name: string; missing: number } } {
  const i = RANKS.reduce((at, [from], n) => (stars >= from ? n : at), 0);
  const up = RANKS[i + 1];
  return { name: RANKS[i][1], next: up && { name: up[1], missing: up[0] - stars } };
}

// --- the shared tables ---------------------------------------------------------

export interface Row {
  name: string;
  score: number;
  me?: boolean;
}

/** Everyone's best line only, best first. */
function bestRows(rows: Row[], low?: boolean): Row[] {
  const seen = new Map<string, Row>();
  for (const r of rows) {
    const had = seen.get(r.name);
    if (!had || (low ? r.score < had.score : r.score > had.score)) seen.set(r.name, { ...r, me: r.me || had?.me });
    else if (r.me) had.me = true;
  }
  return [...seen.values()].sort((a, b) => (low ? a.score - b.score : b.score - a.score));
}

async function board(query: string, post?: object): Promise<{ scores?: Row[]; week?: Row[]; ready?: boolean }> {
  const res = post
    ? await fetch('/api/highscores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(post) })
    : await fetch(`/api/highscores?${query}`);
  if (!res.ok) throw new Error(`highscores ${res.status}`);
  return res.json();
}

/** A challenge's record table; one's own new best goes there first. null: not reachable. */
export async function recordTable(c: Challenge, initials: string): Promise<Row[] | null> {
  try {
    const mine = current.best[c.id];
    const posted = current.posted[c.id];
    const due = initials && mine !== undefined && (posted === undefined || better(c, mine, posted));
    const data = await board(`game=ch${c.id}`, due ? { game: `ch${c.id}`, name: initials, score: mine } : undefined);
    if (data.ready === false) return null;
    if (due) save({ posted: { ...current.posted, [c.id]: mine } });
    return bestRows(data.scores ?? [], c.low);
  } catch {
    return null;
  }
}

/** This week's stars of all guests. */
export async function weekTable(initials: string): Promise<Row[] | null> {
  try {
    const week = weekKey();
    const mine = weekStars(week);
    const due = initials && mine > (current.weeks[week] ?? 0);
    const data = await board(`game=challenge&week=${week}`, due ? { game: 'challenge', name: initials, score: mine, week } : undefined);
    if (data.ready === false) return null;
    if (due) save({ weeks: { [week]: mine } });
    return bestRows((due ? data.week : data.scores) ?? []);
  } catch {
    return null;
  }
}

// --- opening one from anywhere, and daring a friend ------------------------------

const OPEN = 'rm-challenge';
export const openChallenge = (id: ChallengeId) => window.dispatchEvent(new CustomEvent(OPEN, { detail: id }));
export function onOpenChallenge(fn: (id: ChallengeId) => void): () => void {
  const on = (e: Event) => fn((e as CustomEvent<ChallengeId>).detail);
  window.addEventListener(OPEN, on);
  return () => window.removeEventListener(OPEN, on);
}

export interface Dare {
  id: ChallengeId;
  value: number;
  name: string;
}

/** "?dare=tape.57.ABC" in the address: a friend sent their result. */
function takeDare(): Dare | null {
  try {
    const url = new URL(window.location.href);
    const raw = url.searchParams.get('dare');
    if (!raw) return null;
    url.searchParams.delete('dare');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    const m = /^([a-z]+)\.(\d{1,4})(?:\.([A-Z0-9]{3}))?$/.exec(raw);
    if (!m || !CHALLENGES.some((c) => c.id === m[1])) return null;
    return { id: m[1] as ChallengeId, value: Number(m[2]), name: m[3] ?? '' };
  } catch {
    return null;
  }
}
export const dare: Dare | null = typeof window !== 'undefined' ? takeDare() : null;

export function dareText(c: Challenge, value: number, initials: string): string {
  const url = `${window.location.origin}/?dare=${c.id}.${value}${initials ? `.${initials}` : ''}`;
  return tr(
    `${c.icon} RetroMind challenge “${c.title}”: I got ${c.show(value)}. Can you beat that?\n${url}`,
    `${c.icon} RetroMind-Challenge „${c.title}“: Ich habe ${c.show(value)} geschafft. Schaffst du mehr?\n${url}`
  );
}

// --- things and their years, for "Sort the shelf" and "Earlier or later?" -----------

export const THINGS_OF_YEARS: [year: number, en: string, de: string][] = [
  [1955, 'Disneyland opens', 'Disneyland eröffnet'],
  [1959, 'The first Barbie', 'Die erste Barbie'],
  [1961, 'First human in space', 'Erster Mensch im All'],
  [1962, 'The first James Bond film', 'Der erste James-Bond-Film'],
  [1969, 'The moon landing', 'Die Mondlandung'],
  [1972, 'Pong by Atari', 'Pong von Atari'],
  [1974, 'The first Playmobil figures', 'Die ersten Playmobil-Figuren'],
  [1976, 'Apple is founded', 'Apple wird gegründet'],
  [1977, 'The first “Star Wars”', 'Der erste „Krieg der Sterne“'],
  [1979, 'The first Walkman', 'Der erste Walkman'],
  [1980, 'Pac-Man', 'Pac-Man'],
  [1981, 'MTV goes on air', 'MTV geht auf Sendung'],
  [1982, 'The Commodore 64', 'Der Commodore 64'],
  [1983, '“99 Luftballons” by Nena', '„99 Luftballons“ von Nena'],
  [1984, 'The first Apple Macintosh', 'Der erste Apple Macintosh'],
  [1985, '“Back to the Future”', '„Zurück in die Zukunft“'],
  [1986, 'The Chernobyl disaster', 'Das Unglück von Tschernobyl'],
  [1987, '“Dirty Dancing”', '„Dirty Dancing“'],
  [1988, 'Steffi Graf’s Golden Slam', 'Steffi Grafs Golden Slam'],
  [1989, 'The Berlin Wall falls', 'Die Berliner Mauer fällt'],
  [1990, 'German reunification', 'Die deutsche Wiedervereinigung'],
  [1991, '“Terminator 2”', '„Terminator 2“'],
  [1992, 'The first text message', 'Die erste SMS'],
  [1993, '“Jurassic Park”', '„Jurassic Park“'],
  [1994, 'First PlayStation (Japan)', 'Erste PlayStation (Japan)'],
  [1995, '“Toy Story”', '„Toy Story“'],
  [1996, 'Tamagotchi (Japan)', 'Tamagotchi (Japan)'],
  [1998, 'Google is founded', 'Google wird gegründet'],
  [1999, 'The first SpongeBob episode', 'Die erste Folge SpongeBob'],
  [2000, 'The Nokia 3310', 'Das Nokia 3310'],
  [2001, 'Wikipedia goes online', 'Wikipedia geht online'],
  [2002, 'Euro bills and coins', 'Euro-Scheine und -Münzen'],
  [2003, 'Need for Speed: Underground', 'Need for Speed: Underground'],
  [2004, 'Facebook is founded', 'Facebook wird gegründet'],
  [2005, 'The first YouTube video', 'Das erste YouTube-Video'],
  [2006, 'The Nintendo Wii', 'Die Nintendo Wii'],
  [2007, 'The first iPhone', 'Das erste iPhone'],
  [2008, 'Burnout Paradise', 'Burnout Paradise'],
  [2010, 'Instagram', 'Instagram'],
  [2013, 'GTA V', 'GTA V'],
  [2016, 'Pokémon Go', 'Pokémon Go'],
];
