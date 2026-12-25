import { useSyncExternalStore } from 'react';
import { sharedAudioContext } from './clockSounds';
import { isMuted } from './mute';
import { tr } from './i18n';
import { YOUTH_GAMES, isMore, type Genre, type Say, type YouthGame } from './youthGames';

// "Your gaming youth" (Marco, 2026-12-25: "das Thema Gaming … sollte viel näher
// beleuchtet werden und auch abgefragt, zum Beispiel beim Programmstart …
// ein größeres Element sogar"). What someone played back then, asked bit by
// bit: six covers from their own years at a time (components/TopicCheck.tsx), then
// little questions about the ones they tapped. The answers fill the shelf in
// the area "games" of the Stube (components/GameYouth.tsx). Tuned to Marco's
// own youth for now; whoever's youth lies outside the catalog doesn't see it.

/** One answer: s 1 played, 0 not. The numbers are places in the question's list. */
export interface Played {
  s: 0 | 1;
  fav?: boolean;
  /** The favourite parts, and all that were played. */
  part?: number | number[];
  had?: number[];
  ask?: number | number[];
  who?: number | number[];
  /** An answer in one's own words, by question. */
  own?: Partial<Record<AskKind, string>>;
}
export interface OwnGame {
  /** Its article, or freeKey() for one written down by hand. */
  wiki: string;
  title: string;
  /** 0: not known. */
  year: number;
  genre?: Genre;
  /** Id of a catalog series, or the name of one's own. */
  series?: string;
}
interface State {
  games: Record<string, Played>;
  own: OwnGame[];
}

const KEY = 'retromind.gameYouth';
/** Fewer than this, and it was not their time. */
const ENOUGH = 12;
export const PER_ROUND = 6;

function read(): State {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw && typeof raw.games === 'object' && raw.games && Array.isArray(raw.own)) return { games: raw.games, own: raw.own };
  } catch {
    /* no storage: it lasts for this visit */
  }
  return { games: {}, own: [] };
}

let state = read();
const listeners = new Set<() => void>();
function set(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* lasts for this visit */
  }
  listeners.forEach((fn) => fn());
}
export function useGameYouth(): State {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
    () => state
  );
}

export const say = (s: Say) => (typeof s === 'string' ? s : tr(s[0], s[1]));

export function answer(id: string, next: Partial<Played>) {
  set({ ...state, games: { ...state.games, [id]: { ...(state.games[id] ?? { s: 1 }), ...next } } });
}
/** Several favourites fit (Marco, 2026-12-25); answers from the first day are a single number. */
export const picks = (v?: number | number[]): number[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
/** Answered in one's own words, or skipped (no picks, no words): either way it is not asked again, the game's page still has it. */
export function answerOwn(id: string, kind: AskKind, text: string) {
  const own = { ...state.games[id]?.own, [kind]: text.trim() || undefined };
  answer(id, { own, [kind]: state.games[id]?.[kind] ?? [] });
}
/** Answers a question; a favourite part was played, too. */
export function answerPicks(id: string, kind: AskKind, list: number[]) {
  const had = kind === 'part' ? { had: [...new Set([...(state.games[id]?.had ?? []), ...list])] } : {};
  answer(id, { [kind]: list.length ? list : undefined, ...had });
}
export function togglePick(id: string, kind: AskKind, i: number) {
  const now = picks(state.games[id]?.[kind]);
  answerPicks(id, kind, now.includes(i) ? now.filter((n) => n !== i) : [...now, i]);
}
export function togglePart(id: string, part: number) {
  const { had = [], part: best } = state.games[id] ?? {};
  if (!had.includes(part)) return answer(id, { had: [...had, part] });
  const left = picks(best).filter((p) => p !== part);
  answer(id, { had: had.filter((p) => p !== part), part: left.length ? left : undefined });
}
/** One round of covers: the tapped ones were played, the others not. */
export function answerRound(shown: YouthGame[], tapped: string[]) {
  const games = { ...state.games };
  for (const g of shown) games[g.id] = { ...games[g.id], s: tapped.includes(g.id) ? 1 : 0 };
  set({ ...state, games });
}
const flat = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f’'`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const catalogSeries = (name: string) => YOUTH_GAMES.find((g) => flat(g.title) === flat(name));

/** A game nobody has an article about: written down by hand. */
export const freeKey = (title: string) => `free:${flat(title)}`;
export const isFree = (wiki: string) => wiki.startsWith('free:');
/** What a stored series is called: a catalog id, or one's own name. */
export const seriesTitle = (series?: string) => (series ? YOUTH_GAMES.find((g) => g.id === series)?.title ?? series : '');
/** Series to choose from: one's own first, then the catalog. */
export const seriesNames = (s: State) => [...new Set([...s.own.map((o) => seriesTitle(o.series)).filter(Boolean), ...YOUTH_GAMES.map((g) => g.title).sort((x, y) => x.localeCompare(y))])];
/** "Burnout Crash!" → Burnout. */
export function guessSeries(title: string, s: State): string {
  const t = `${flat(title)} `;
  return seriesNames(s).filter((n) => t.startsWith(`${flat(n)} `)).sort((x, y) => y.length - x.length)[0] ?? '';
}

/** Puts one's own game on the shelf or changes it; `series` as it was typed. */
export function saveOwn(game: OwnGame, series = '') {
  const known = series.trim() ? catalogSeries(series) : undefined;
  const same = state.own.find((o) => o.series && !YOUTH_GAMES.some((g) => g.id === o.series) && flat(o.series) === flat(series));
  const own = { ...game, series: known?.id ?? (series.trim() ? same?.series ?? series.trim() : undefined) };
  const at = state.own.findIndex((o) => o.wiki === game.wiki);
  const games = { ...state.games };
  if (known) {
    games[known.id] = { ...games[known.id], s: 1 };
    // The catalog has this very part: ticked there instead of listed twice.
    const part = known.parts.findIndex(([name]) => (typeof name === 'string' ? [name] : name).some((n) => [flat(n), flat(`${known.title} ${n}`)].includes(flat(game.title))));
    if (part >= 0) {
      games[known.id] = { ...games[known.id], had: [...new Set([...(games[known.id].had ?? []), part])] };
      return set({ games, own: state.own.filter((o) => o.wiki !== game.wiki) });
    }
  }
  set({ games, own: at < 0 ? [...state.own, own] : state.own.map((o, i) => (i === at ? own : o)) });
}
export function removeOwn(wiki: string) {
  const { [`own:${wiki}`]: _gone, ...games } = state.games;
  set({ games, own: state.own.filter((o) => o.wiki !== wiki) });
}

// --- whose youth ---------------------------------------------------------------

const FROM_AGE = 7;
const TO_AGE = 22;
/** The age that counts most. */
const PRIME = 14;

/** The part of a series nearest to one's prime. */
export function primePart(g: YouthGame, birthYear: number): number {
  let best = 0;
  g.parts.forEach(([, y], i) => {
    if (Math.abs(y - birthYear - PRIME) < Math.abs(g.parts[best][1] - birthYear - PRIME)) best = i;
  });
  return best;
}

/** The year it stands under until one says which part it was: the one on the cover, if that was one's time. */
function coverYear(g: YouthGame, birthYear: number): number {
  const on = g.parts.filter(([name, y]) => {
    const n = typeof name === 'string' ? name : name[0];
    return g.wiki.replace(/ \([^)]*\)$/, '').endsWith(n) && y >= birthYear + FROM_AGE && y <= birthYear + TO_AGE;
  });
  return (on[on.length - 1] ?? g.parts[primePart(g, birthYear)])[1];
}

let cacheFor: number | null = null;
let cached: YouthGame[] = [];
/** The games of one's own youth: the big ones first, then by how near they were, the genres taking turns. */
export function gamesFor(birthYear: number | null): YouthGame[] {
  if (!birthYear) return [];
  if (cacheFor === birthYear) return cached;
  const turn: Partial<Record<Genre, number>> = {};
  const ranked = YOUTH_GAMES.map((g) => ({ g, off: Math.abs(g.parts[primePart(g, birthYear)][1] - birthYear - PRIME) }))
    .filter(({ g }) => g.parts.some(([, y]) => y >= birthYear + FROM_AGE && y <= birthYear + TO_AGE))
    .sort((a, b) => a.off - b.off)
    .map((r) => {
      const n = (turn[r.g.genre] ?? 0) + 1;
      turn[r.g.genre] = n;
      // The other games of the label EA Sports BIG right behind the big ones.
      return { g: r.g, rank: r.g.first ? -1 : r.g.big ? 0 : n * 2 + r.off + (isMore(r.g) ? 12 : 0) };
    })
    .sort((a, b) => a.rank - b.rank)
    .map((r) => r.g);
  cacheFor = birthYear;
  cached = ranked.length >= ENOUGH ? ranked : [];
  return cached;
}
/** The label EA Sports BIG, a collection of its own. */
export const bigGames = (birthYear: number | null) => gamesFor(birthYear).filter((g) => g.big);
export const hasGameYouth = (birthYear: number | null) => gamesFor(birthYear).length > 0;

// --- what is asked next ----------------------------------------------------------

export const WHO: Say[] = [['On my own', 'Allein'], ['With my brother or sister', 'Mit Bruder oder Schwester'], ['With friends on the couch', 'Mit Freunden auf der Couch'], ['LAN party or online', 'LAN-Party oder online']];
export type AskKind = 'part' | 'ask' | 'who';
export interface Question {
  game: YouthGame;
  kind: AskKind;
  text: string;
  options: string[];
}

export function questionOf(game: YouthGame, kind: AskKind): Question | null {
  if (kind === 'ask') return game.ask ? { game, kind, text: tr(game.ask.q[0], game.ask.q[1]), options: game.ask.a.map(say) } : null;
  if (kind === 'who') return { game, kind, text: tr(`Who did you play ${game.title} with?`, `Mit wem hast du ${game.title} gezockt?`), options: WHO.map(say) };
  if (game.parts.length < 2) return null;
  return { game, kind, text: tr(`Your favorites from ${game.title}?`, `Deine Lieblinge bei ${game.title}?`), options: game.parts.map(([name]) => {
    // "II" alone says nothing: with the name of the series.
    const part = say(name);
    return /^(\d+|[IVX]+)\b/.test(part) ? `${game.title} ${part}` : part;
  }) };
}

/** Covers nobody has asked about yet. */
export const openCovers = (birthYear: number | null, s = state) => {
  const open = gamesFor(birthYear).filter((g) => !(g.id in s.games));
  return [...open.filter((g) => !later.has(g.id)), ...open.filter((g) => later.has(g.id))];
};
/** Skipped covers come back at the very end. */
const later = new Set<string>();
export const skipCovers = (games: YouthGame[]) => games.forEach((g) => later.add(g.id));

/** The next little question about a game from the shelf; `prefer`: ones just tapped. */
export function nextQuestion(birthYear: number | null, prefer: string[] = [], s = state): Question | null {
  const played = gamesFor(birthYear).filter((g) => s.games[g.id]?.s === 1);
  const order = [...played.filter((g) => prefer.includes(g.id)), ...played.filter((g) => !prefer.includes(g.id))];
  // First every game's best question, then the second one, so no game is grilled.
  for (let round = 0; round < 3; round++) {
    for (const g of order) {
      const a = s.games[g.id];
      const kinds = (['part', 'ask', 'who'] as AskKind[]).filter((k) => questionOf(g, k));
      const done = kinds.filter((k) => a[k] !== undefined).length;
      if (done > round) continue;
      const kind = kinds.find((k) => a[k] === undefined);
      if (kind) return questionOf(g, kind);
    }
  }
  return null;
}

export const anythingToAsk = (birthYear: number | null, s = state) => openCovers(birthYear, s).length > 0 || !!nextQuestion(birthYear, [], s);

// --- the shelf ---------------------------------------------------------------------

export interface ShelfGame {
  id: string;
  title: string;
  wiki: string;
  year: number;
  genre?: Genre;
  fav: boolean;
  game?: YouthGame;
  /** One's own games in it: further parts, or all there is. */
  own: OwnGame[];
}

const byYear = (a: OwnGame, b: OwnGame) => (a.year || 9999) - (b.year || 9999);
export const ownId = (wiki: string) => `own:${wiki}`;
export function shelfOf(birthYear: number | null, s: State): ShelfGame[] {
  const born = birthYear ?? 1987;
  const list: ShelfGame[] = YOUTH_GAMES.filter((g) => s.games[g.id]?.s === 1).map((g) => ({
    id: g.id, title: g.title, wiki: g.wiki, genre: g.genre, game: g, fav: !!s.games[g.id].fav, own: s.own.filter((o) => o.series === g.id).sort(byYear),
    year: g.parts[Math.min(...picks(s.games[g.id].part))]?.[1] ?? coverYear(g, born),
  }));
  const groups = new Map<string, OwnGame[]>();
  for (const o of s.own) {
    // Its catalog series was taken off the shelf: it stands on its own.
    const shelved = o.series && list.some((g) => g.id === o.series);
    if (shelved) continue;
    const id = o.series ? `ser:${o.series}` : ownId(o.wiki);
    groups.set(id, [...(groups.get(id) ?? []), o]);
  }
  for (const [id, own] of groups) {
    own.sort(byYear);
    const face = own.find((o) => !isFree(o.wiki)) ?? own[0];
    list.push({ id, title: id.startsWith('ser:') ? own[0].series! : own[0].title, wiki: face.wiki, year: own[0].year, genre: own.find((o) => o.genre)?.genre, fav: !!s.games[id]?.fav, own });
  }
  return list.sort((a, b) => (a.year || 9999) - (b.year || 9999) || Number(b.fav) - Number(a.fav));
}

/** For "What came first?" in the lightning mission: the first part of each series. */
export const playedForQuiz = () =>
  YOUTH_GAMES.filter((g) => state.games[g.id]?.s === 1).map((g) => ({ icon: GENRE[g.genre].icon, text: g.title, year: g.parts[0][1] }));

export const GENRE: Record<Genre, { icon: string; color: string; name: string; type: string }> = {
  race: { icon: '🏁', color: '#ff7a1a', name: tr('Racing', 'Rennen'), type: tr('King of the Road', 'König der Straße') },
  sport: { icon: '🏀', color: '#ffb52e', name: tr('Sports', 'Sport'), type: tr('Street Pro', 'Straßenprofi') },
  fight: { icon: '🥊', color: '#ff3b4e', name: tr('Fighting', 'Prügeln'), type: tr('Combo Master', 'Combo-Meister') },
  action: { icon: '💥', color: '#ff4fd8', name: tr('Action', 'Action'), type: tr('Action Hero', 'Actionheld') },
  shooter: { icon: '🎯', color: '#39ff88', name: tr('Shooters', 'Shooter'), type: tr('LAN Party Veteran', 'LAN-Party-Veteran') },
  adventure: { icon: '🗡️', color: '#a386ff', name: tr('Adventure', 'Abenteuer'), type: tr('Saver of Worlds', 'Weltenretter') },
  jump: { icon: '🦘', color: '#3fd0ff', name: tr('Jump & run', 'Jump ’n’ Run'), type: tr('Jump Artist', 'Sprungkünstler') },
  strategy: { icon: '🏰', color: '#7fe0b8', name: tr('Strategy', 'Strategie'), type: tr('Bedroom General', 'Feldherr im Jugendzimmer') },
  party: { icon: '🎉', color: '#ff8ac2', name: tr('Party', 'Party'), type: tr('Couch Legend', 'Couch-Legende') },
};

/** What kind of gamer one was, from five games on; favourites count double. */
export function gamerType(shelf: ShelfGame[]): Genre | null {
  const known = shelf.filter((g) => g.genre);
  if (known.length < 5) return null;
  const n: Partial<Record<Genre, number>> = {};
  for (const g of known) n[g.genre!] = (n[g.genre!] ?? 0) + (g.fav ? 2 : 1);
  return (Object.keys(n) as Genre[]).sort((a, b) => n[b]! - n[a]!)[0];
}

/** A coin drops: one more game found. Higher with every one of a round. */
export function playCoin(step = 0) {
  const c = isMuted() ? null : sharedAudioContext();
  if (!c || c.state !== 'running') return;
  const up = 2 ** (Math.min(step, 7) / 12);
  const g = c.createGain();
  g.gain.setValueAtTime(0.09, c.currentTime);
  g.gain.setValueAtTime(0.09, c.currentTime + 0.09);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.42);
  g.connect(c.destination);
  const o = c.createOscillator();
  o.type = 'square';
  o.frequency.setValueAtTime(988 * up, c.currentTime);
  o.frequency.setValueAtTime(1319 * up, c.currentTime + 0.08);
  o.connect(g);
  o.start();
  o.stop(c.currentTime + 0.45);
}
