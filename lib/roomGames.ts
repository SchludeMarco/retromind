import { useSyncExternalStore } from 'react';
import { sharedAudioContext } from './clockSounds';
import { tr } from './i18n';
import { isMuted } from './mute';

// The games of the hobby room next to the Stube (Marco, 2026-12-27: "Pinball und
// Tischfußball wäre ganz cool in der Stube. Das sollte man auch anklicken
// können. Zum selber spielen" and "Eine Dartscheibe wäre sicherlich auch voll
// geil"). They stand in components/HobbyRoom.tsx and are played in
// components/RoomGames.tsx; the games: components/roomgames/. Best results stay on the device and go to the friends'
// table (api/highscores.js) once one has initials.

export type RoomGameId = 'flipper' | 'kicker' | 'dart' | 'billard';

export interface RoomGame {
  id: RoomGameId;
  icon: string;
  title: string;
  how: string;
  color: string;
  /** Fewer is better. */
  low?: boolean;
  /** The server's table. */
  board: string;
  show: (n: number) => string;
}

export const ROOM_GAMES: Record<RoomGameId, RoomGame> = {
  flipper: {
    id: 'flipper', icon: '🪩', title: tr('Pinball', 'Flipper'), color: '#ff3ea5', board: 'stubeflipper',
    how: tr(
      'Hold and let go to shoot the ball. Then the left half of the screen moves the left flipper, the right half the right one. Light all letters of RETRO for an extra ball.',
      'Halten und loslassen schießt die Kugel ab. Danach bewegt die linke Bildschirmhälfte den linken Flipper, die rechte den rechten. Bring alle Buchstaben von RETRO zum Leuchten, dann kommt eine Extrakugel.'
    ),
    show: (n) => tr(`${n.toLocaleString('en-US')} points`, `${n.toLocaleString('de-DE')} Punkte`),
  },
  kicker: {
    id: 'kicker', icon: '⚽', title: tr('Table football', 'Tischkicker'), color: '#39ff88', board: 'stubekicker',
    how: tr(
      'You are red and play upwards. Slide your finger left and right to move your men, swipe up quickly or tap “Shoot” to kick. First to 5 goals wins. Every win in a row makes the other side stronger.',
      'Du bist Rot und spielst nach oben. Schieb den Finger nach links und rechts, um deine Männer zu bewegen. Schnell hochwischen oder „Schuss“ tippen schießt. Wer zuerst 5 Tore hat, gewinnt. Mit jedem Sieg in Folge wird der Gegner stärker.'
    ),
    show: (n) => (n === 1 ? tr('1 win in a row', '1 Sieg in Folge') : tr(`${n} wins in a row`, `${n} Siege in Folge`)),
  },
  dart: {
    id: 'dart', icon: '🎯', title: tr('Darts', 'Dart'), color: '#ffd23f', board: 'stubedart', low: true,
    how: tr(
      'From 301 down to exactly 0 with as few darts as you can. Put your finger down and aim, let go to throw. The longer you hold, the more your hand shakes.',
      'Von 301 genau auf 0, mit so wenig Pfeilen wie möglich. Finger auflegen und zielen, loslassen wirft. Je länger du hältst, desto mehr zittert die Hand.'
    ),
    show: (n) => tr(`${n} darts`, `${n} Pfeile`),
  },
  billard: {
    id: 'billard', icon: '🎱', title: tr('Pool', 'Billard'), color: '#2fbf71', board: 'stubebillard',
    how: tr(
      'Eight-ball: whoever pots first gets solids or stripes. Pot all of yours, then the black 8. Swing the cue behind the white ball with your finger: the shot goes the opposite way. At the bottom you pull the cue to the left for more power. Plus and minus set direction and power exactly. Nothing happens until you tap “Shoot!”. Pot one of yours and you go on. After a foul the other side may put the white ball anywhere.',
      '8-Ball: Wer zuerst versenkt, bekommt die Vollen oder die Halben. Versenk alle deine Kugeln, dann die schwarze 8. Mit dem Finger drehst du den Queue hinter der Weißen, gestoßen wird in die Gegenrichtung. Unten ziehst du den Queue für mehr Kraft nach links. Mit Plus und Minus stellst du Richtung und Kraft genau ein. Gestoßen wird erst, wenn du auf „Stoß!“ tippst. Triffst du eine von deinen ins Loch, bist du weiter dran. Nach einem Foul darf der andere die Weiße hinlegen, wo er will.'
    ),
    show: (n) => (n === 1 ? tr('1 win in a row', '1 Sieg in Folge') : tr(`${n} wins in a row`, `${n} Siege in Folge`)),
  },
};

// --- best results --------------------------------------------------------------

interface Saved { best: Partial<Record<RoomGameId, number>>; posted: Partial<Record<RoomGameId, number>>; streak: number; pool: number }
const KEY = 'retromind.roomGames';
const listeners = new Set<() => void>();
const read = (): Saved => {
  const none: Saved = { best: {}, posted: {}, streak: 0, pool: 0 };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    return s && typeof s === 'object' ? { best: s.best ?? {}, posted: s.posted ?? {}, streak: Number(s.streak) || 0, pool: Number(s.pool) || 0 } : none;
  } catch {
    return none;
  }
};
let saved = read();
const save = (next: Partial<Saved>) => {
  saved = { ...saved, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* still counts for this visit */
  }
  listeners.forEach((fn) => fn());
};

export const useRoomGames = (): Saved =>
  useSyncExternalStore((fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, () => saved, () => saved);

/** Wins in a row at the football table; a defeat ends them. */
export const kickerStreak = () => saved.streak;
export const setKickerStreak = (streak: number) => save({ streak });

/** The same at the pool table. */
export const poolStreak = () => saved.pool;
export const setPoolStreak = (pool: number) => save({ pool });

const better = (g: RoomGame, a: number, b: number) => (g.low ? a < b : a > b);
/** Keeps a result; true if it is a new best. */
export function keepResult(id: RoomGameId, value: number): boolean {
  const g = ROOM_GAMES[id];
  const old = saved.best[id];
  if (value <= 0 || (old !== undefined && !better(g, value, old))) return false;
  save({ best: { ...saved.best, [id]: value } });
  return true;
}

/** nick: the name one gave oneself for these tables; pool also has games played and won (since 2026-12-30). */
export interface Row { name: string; score: number; me?: boolean; p?: number; nick?: string; games?: number; wins?: number; at?: number }
export const NICK_MAX = 16;

const post = async (body: object) => {
  const res = await fetch('/api/highscores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return res.ok && (await res.json()).ok === true;
};
/** One's nickname on the tables of these games; false if it could not be kept. */
export const saveNick = (nick: string): Promise<boolean> => post({ nick }).catch(() => false);
/** A game of pool against the landlord is over; the table waits for it, so it is up to date. */
let counting: Promise<unknown> = Promise.resolve();
export const countPool = (won: boolean) => {
  counting = post({ pool: won }).catch(() => false);
};

/** The friends' table, everyone's best only; one's own new best goes there first. null: not reachable. */
export async function roomTable(id: RoomGameId, initials: string): Promise<Row[] | null> {
  const g = ROOM_GAMES[id];
  try {
    if (id === 'billard') await counting;
    const mine = saved.best[id];
    const posted = saved.posted[id];
    const due = !!initials && mine !== undefined && (posted === undefined || better(g, mine, posted));
    const res = due
      ? await fetch('/api/highscores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: g.board, name: initials, score: mine }) })
      : await fetch(`/api/highscores?game=${g.board}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.ready === false) return null;
    if (due) save({ posted: { ...saved.posted, [id]: mine } });
    const top = new Map<string, Row>();
    for (const r of (data.scores ?? []) as Row[]) {
      const who = r.p === undefined ? r.name : `#${r.p}`;
      const had = top.get(who);
      if (!had || better(g, r.score, had.score)) top.set(who, { ...r, me: r.me || had?.me });
    }
    return [...top.values()].sort((a, b) => (g.low ? a.score - b.score : b.score - a.score));
  } catch {
    return null;
  }
}

// --- sounds ----------------------------------------------------------------------

const audio = () => {
  const c = isMuted() ? null : sharedAudioContext();
  return c && c.state === 'running' ? c : null;
};

/** A tone that glides from one pitch to another. */
export function tone(from: number, to = from, seconds = 0.12, type: OscillatorType = 'triangle', gain = 0.12, delay = 0) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + seconds);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + seconds + 0.02);
}

let hiss: AudioBuffer | null = null;
/** A knock, a rush, a cheer: noise around a pitch. */
export function noise(freq: number, seconds = 0.08, gain = 0.25, q = 1, swell = 0.004) {
  const c = audio();
  if (!c) return;
  if (!hiss || hiss.sampleRate !== c.sampleRate) {
    hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = c.currentTime;
  const s = c.createBufferSource();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  s.buffer = hiss;
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + swell);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(seconds, swell + 0.02));
  s.connect(f).connect(g).connect(c.destination);
  s.start(t, Math.random());
  s.stop(t + seconds + 0.05);
}
export const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i === 3 ? 0.5 : 0.14, 'square', 0.07, i * 0.1));
export const cheer = () => {
  noise(900, 1.5, 0.3, 0.6, 0.25);
  noise(1800, 1.2, 0.14, 0.8, 0.35);
};
