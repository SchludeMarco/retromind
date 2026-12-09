import { useCallback, useEffect, useRef, useState } from 'react';
import { Game } from '../data/games';
import { hasMuteChoice, setMuted } from '../../lib/mute';
import { DEFAULT_TRACK, TrackId, isTrackId } from './tracks';
import { ActiveQuest, activeQuests, freshLog, PRIZES, QuestEvent, QuestLog, record, Streak, visitStreak } from './quests';
import { Egg, EGGS } from './eggs';
import { CHALLENGE_REWARD, ChallengeLog, recordChallenge } from './challenge';
import { ADVENT_GIFTS, ADVENT_PRIZES, AdventLog, adventLog, adventSeason } from './advent';
import { markOpened } from '../../lib/advent';
import { bossOfWeek, BossLog, continued, CONTINUE_COST, coinsFor, BOSS_COINS, playRound, thisWeeksBoss } from './boss';
import { BoardGame } from './highscores';
import { tr } from '../../lib/i18n';

// Everything the Gaming edition remembers between visits, in localStorage
// only (separate key from the main RetroMind journey).

export type Palette = 'modul' | 'arcade' | 'gameboy' | 'amber' | 'vapor' | 'virtualboy' | 'commodore' | 'matrix' | 'outrun' | 'famicom' | 'xmasdesign' | 'gingerbread';

export type MusicSource = 'spotify' | 'chip';
const isMusicSource = (v: unknown): v is MusicSource => v === 'spotify' || v === 'chip';

export interface ArcadeState {
  favorites: string[];
  completed: string[];
  discovered: string[];
  achievements: string[];
  /** Searched games that were added to the collection, keyed by id. */
  customGames: Record<string, Game>;
  palette: Palette;
  music: boolean;
  /** Hall music: the 80s metal playlist from Spotify, or the chiptune tunes. */
  musicSource: MusicSource;
  /** The hub tune picked in the settings. */
  track: TrackId;
  sfx: boolean;
  hiScore: number;
  /** Bumped when a new default design ships, so saved profiles switch once. */
  designRev: number;
  /** Spielmarken earned with quests, spent at the prize counter. */
  tokens: number;
  /** Prize ids bought at the prize counter. */
  owned: string[];
  quests: QuestLog;
  /** Easter eggs found (eggs.ts); each paid its tokens once. */
  eggs: string[];
  /** The rainbow logo from the prize counter, switched on. */
  partyLogo: boolean;
  /** Other effects from the prize counter that are switched on (quests.ts, kind 'effect'). */
  effects?: string[];
  /** "Had it back then": games and systems the player really owned as a kid. */
  hadBack: string[];
  hadSystems: string[];
  /** Days in a row with a visit (quests.ts), paid in Coins once per day. */
  streak?: Streak;
  /** Today's daily challenge (challenge.ts): best result, made or not, wins in total. */
  challenge?: ChallengeLog;
  /** The advent calendar's opened doors (advent.ts). */
  advent?: AdventLog;
  /** Free continues against the boss, from the advent calendar. */
  bossJokers?: number;
  /** This week's fight against the boss of the week (boss.ts), and the bosses beaten in total. */
  boss?: BossLog;
  /** "Selbst zocken": last played first, "emu:<id>" or "mini:<id>" (components/PlayZone.tsx). */
  recentPlays?: string[];
}

/** 2 = the "Modul" design from Google Stitch (PR #93), 3 = dark "Arcade" as default again. */
const DESIGN_REV = 3;
const DEFAULT_PALETTE: Palette = 'arcade';

const KEY = 'retromind.gaming.v1';

const DEFAULTS: ArcadeState = {
  favorites: [],
  completed: [],
  discovered: [],
  achievements: [],
  customGames: {},
  palette: DEFAULT_PALETTE,
  music: true,
  musicSource: 'spotify',
  track: DEFAULT_TRACK,
  sfx: true,
  hiScore: 0,
  designRev: DESIGN_REV,
  tokens: 0,
  owned: [],
  quests: freshLog(undefined),
  eggs: [],
  partyLogo: false,
  hadBack: [],
  hadSystems: [],
};

function load(): ArcadeState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const { muted, ...saved } = JSON.parse(raw);
    // The speaker button used to be stored here; it is app-wide now (lib/mute).
    if (muted === true && !hasMuteChoice()) setMuted(true);
    let state: ArcadeState = { ...DEFAULTS, ...saved };
    // Profiles from before the new default design get it once; picking
    // another design afterwards sticks.
    if (!(saved.designRev >= DESIGN_REV)) state = { ...state, palette: DEFAULT_PALETTE, designRev: DESIGN_REV };
    state = { ...state, quests: freshLog(state.quests) };
    if (!isMusicSource(state.musicSource)) state = { ...state, musicSource: DEFAULTS.musicSource };
    return isTrackId(state.track) ? state : { ...state, track: DEFAULT_TRACK };
  } catch {
    return DEFAULTS;
  }
}

export interface Achievement {
  id: string;
  title: string;
  text: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-coin', title: tr('First Quarter', 'Erste Münze'), text: tr('Dropped your first quarter. You’re on a roll!', 'Erste Münze eingeworfen. Läuft bei dir!') },
  { id: 'explorer-5', title: tr('Treasure Hunter', 'Schatzsucher'), text: tr('Rediscovered 5 games. Nice!', '5 Games wiederentdeckt. Nice!') },
  { id: 'explorer-15', title: tr('Video Store Pro', 'Videothek-Profi'), text: tr('Rediscovered 15 games. Absolutely goated.', '15 Games wiederentdeckt. Absolut goated.') },
  { id: 'collector', title: tr('Collector', 'Sammler'), text: tr('First game in your stash. Obviously.', 'Erstes Game im Stash. Ehrensache.') },
  { id: 'finisher', title: tr('Saw the Credits', 'Abspann gesehen'), text: tr('Beat a game. GG!', 'Ein Game durchgezockt. GG!') },
  { id: 'digger', title: tr('Bargain Bin', 'Grabbelkiste'), text: tr('Dug around beyond the catalog. A true crate digger.', 'Abseits des Katalogs gewühlt. Echter Digger.') },
  { id: 'chill', title: tr('Game On', 'Selbst gezockt'), text: tr('Beat a minigame in the Play Zone. Nice!', 'Ein Minispiel in der Zock-Ecke geschafft. Stark!') },
  { id: 'legends', title: tr('Mythbuster', 'Mythenjäger'), text: tr('Uncovered 8 gaming legends. Nobody fools you anymore!', '8 Gaming-Legenden aufgedeckt. Dir macht keiner mehr was vor!') },
  { id: 'boss-1', title: tr('Boss Slayer', 'Bossbezwinger'), text: tr('Beat your first boss of the week. The hall trembles!', 'Den ersten Endgegner der Woche besiegt. Die Halle bebt!') },
  { id: 'boss-perfect', title: tr('Flawless', 'Makellos'), text: tr('Beat a boss without losing a single heart.', 'Einen Endgegner besiegt, ohne ein einziges Herz zu verlieren.') },
  { id: 'boss-overlord', title: tr('Overthrown', 'Gestürzt'), text: tr('Beat the Arcade Overlord in his week. The hall is yours!', 'Den Arcade-Overlord in seiner Woche besiegt. Die Halle gehört dir!') },
  { id: 'boss-7', title: tr('Boss Hunter', 'Boss-Jäger'), text: tr('Beat 7 bosses. They fear you now.', '7 Endgegner besiegt. Jetzt fürchten sie dich.') },
  { id: 'advent-24', title: tr('Merry Christmas!', 'Frohe Weihnachten!'), text: tr('Opened the big door 24 of the advent calendar.', 'Das große Türchen 24 im Adventskalender geöffnet.') },
  { id: 'advent-all', title: tr('Advent Champion', 'Adventsprofi'), text: tr('Opened all 24 doors of the advent calendar.', 'Alle 24 Türchen im Adventskalender geöffnet.') },
  { id: 'konami', title: '↑↑↓↓←→←→BA', text: tr('Entered the most famous cheat in the world. Old-school legend!', 'Den berühmtesten Cheat der Welt eingegeben. Oldschool-Legende!') },
];

/** Score = what a player would see on the HUD; a playful progress number. */
export function scoreOf(s: ArcadeState) {
  return s.discovered.length * 100 + s.favorites.length * 250 + s.completed.length * 500 + s.achievements.length * 1000;
}

export function useArcadeState(
  onAchievement: (a: Achievement) => void,
  onQuest: (q: ActiveQuest) => void,
  onEgg: (e: Egg) => void,
  onStreak?: (days: number, coins: number, forgiven: boolean) => void
) {
  const [state, setState] = useState<ArcadeState>(load);

  // Today's visit counts into the streak once and pays its Coins.
  const streakDone = useRef(false);
  useEffect(() => {
    if (streakDone.current) return;
    streakDone.current = true;
    const next = visitStreak(state.streak);
    if (!next) return;
    setState((s) => ({ ...s, streak: next.streak, tokens: s.tokens + next.reward }));
    onStreak?.(next.streak.count, next.reward, next.forgiven);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable — non-fatal */
    }
  }, [state]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const unlock = useCallback(
    (id: string) => {
      if (stateRef.current.achievements.includes(id)) return;
      // Mark immediately so a second call in the same tick doesn't toast twice.
      stateRef.current = { ...stateRef.current, achievements: [...stateRef.current.achievements, id] };
      setState((s) => (s.achievements.includes(id) ? s : { ...s, achievements: [...s.achievements, id] }));
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (a) onAchievement(a);
    },
    [onAchievement]
  );

  // Derived achievements are checked whenever the counts change.
  useEffect(() => {
    if (state.discovered.length >= 5) unlock('explorer-5');
    if (state.discovered.length >= 15) unlock('explorer-15');
    if (state.favorites.length >= 1) unlock('collector');
    if (state.completed.length >= 1) unlock('finisher');
    if ((state.boss?.wins ?? 0) >= 1) unlock('boss-1');
    if ((state.boss?.wins ?? 0) >= 7) unlock('boss-7');
    if ((state.boss?.perfects ?? 0) >= 1) unlock('boss-perfect');
  }, [state.discovered.length, state.favorites.length, state.completed.length, state.boss?.wins, state.boss?.perfects, unlock]);

  useEffect(() => {
    const score = scoreOf(state);
    if (score > state.hiScore) setState((s) => ({ ...s, hiScore: score }));
  }, [state]);

  // Finished quests pay out their tokens once.
  const paid = useRef(new Set<string>());
  useEffect(() => {
    const done = activeQuests(state.quests).filter((q) => q.progress >= q.goal && !q.claimed && !paid.current.has(q.key));
    if (!done.length) return;
    done.forEach((q) => paid.current.add(q.key));
    setState((s) => ({
      ...s,
      tokens: s.tokens + done.reduce((n, q) => n + q.reward, 0),
      quests: { ...s.quests, claimed: [...s.quests.claimed, ...done.map((q) => q.key)] },
    }));
    done.forEach(onQuest);
  }, [state.quests, onQuest]);

  const track = useCallback((event: QuestEvent) => {
    setState((s) => ({ ...s, quests: record(s.quests, event) }));
  }, []);

  /** Buys a prize; false when the tokens aren't enough. */
  const buy = useCallback((id: string) => {
    const prize = PRIZES.find((p) => p.id === id);
    const s = stateRef.current;
    if (!prize || s.owned.includes(id) || s.tokens < prize.price) return false;
    stateRef.current = { ...s, tokens: s.tokens - prize.price, owned: [...s.owned, id] };
    setState((x) => (x.owned.includes(id) ? x : { ...x, tokens: x.tokens - prize.price, owned: [...x.owned, id] }));
    return true;
  }, []);

  /** Marks an easter egg as found and pays its tokens, once per profile. */
  const findEgg = useCallback(
    (id: string) => {
      const egg = EGGS.find((e) => e.id === id);
      const s = stateRef.current;
      if (!egg || s.eggs.includes(id)) return;
      stateRef.current = { ...s, eggs: [...s.eggs, id], tokens: s.tokens + egg.reward };
      setState((x) => (x.eggs.includes(id) ? x : { ...x, eggs: [...x.eggs, id], tokens: x.tokens + egg.reward }));
      onEgg(egg);
    },
    [onEgg]
  );

  /** Coins won outside the quests (the game quiz). */
  const earn = useCallback((n: number) => {
    stateRef.current = { ...stateRef.current, tokens: stateRef.current.tokens + n };
    setState((s) => ({ ...s, tokens: s.tokens + n }));
  }, []);

  /** A finished mini game: counts for today's challenge and pays its Coins the first time the goal is met. */
  const challengeResult = useCallback((game: BoardGame, score: number) => {
    const next = recordChallenge(stateRef.current.challenge, game, score);
    if (!next) return false;
    const reward = next.paid ? CHALLENGE_REWARD : 0;
    stateRef.current = { ...stateRef.current, challenge: next.log, tokens: stateRef.current.tokens + reward };
    setState((s) => ({ ...s, challenge: next.log, tokens: s.tokens + reward }));
    return next.paid;
  }, []);

  /** A finished round against the boss of the week: pays its Coins; tells whether the goal was hit. */
  const bossRound = useCallback(
    (score: number) => {
      const boss = bossOfWeek();
      const log = thisWeeksBoss(stateRef.current.boss);
      if (log.won || log.hearts <= 0) return { hit: false, coins: 0, log };
      const next = playRound(log, boss, score);
      stateRef.current = { ...stateRef.current, boss: next.log, tokens: stateRef.current.tokens + next.coins };
      setState((s) => ({ ...s, boss: next.log, tokens: s.tokens + next.coins }));
      if (next.log.won && boss.super) unlock('boss-overlord');
      return next;
    },
    [unlock]
  );

  /** A continue against the boss: all hearts back for Coins, or for an advent joker; false when neither is there. */
  const bossContinue = useCallback((joker = false) => {
    const s = stateRef.current;
    const log = thisWeeksBoss(s.boss);
    if (log.won) return false;
    if (joker ? (s.bossJokers ?? 0) < 1 : s.tokens < CONTINUE_COST) return false;
    const next = continued(log);
    const cost = joker ? 0 : CONTINUE_COST;
    const jokers = (s.bossJokers ?? 0) - (joker ? 1 : 0);
    stateRef.current = { ...s, boss: next, tokens: s.tokens - cost, bossJokers: jokers };
    setState((x) => ({ ...x, boss: next, tokens: x.tokens - cost, bossJokers: jokers }));
    return true;
  }, []);

  /** First boss slayer in the hall this week: checked once after the win, paid once. */
  const bossFirst = useCallback((first: boolean) => {
    const log = thisWeeksBoss(stateRef.current.boss);
    if (!log.won || log.firstChecked) return 0;
    const coins = first ? coinsFor(bossOfWeek(), BOSS_COINS.first) : 0;
    const next = { ...log, firstChecked: true, first, coins: log.coins + coins };
    stateRef.current = { ...stateRef.current, boss: next, tokens: stateRef.current.tokens + coins };
    setState((s) => ({ ...s, boss: next, tokens: s.tokens + coins }));
    return coins;
  }, []);

  /** Opens an advent door (advent.ts) and hands over what's behind it; null when it can't be opened (yet). */
  const openDoor = useCallback(
    (door: number) => {
      const season = adventSeason();
      const gift = ADVENT_GIFTS[door - 1];
      if (!season || !gift || door > season.upTo) return null;
      const s = stateRef.current;
      const log = adventLog(s.advent, season.year);
      if (log.opened.includes(door)) return null;
      const advent = { ...log, opened: [...log.opened, door] };
      const prizes = gift.kind === 'prize' ? [gift.prize] : gift.kind === 'big' ? gift.prizes : [];
      const owned = [...s.owned, ...prizes.filter((p) => !s.owned.includes(p))];
      // Presents that are effects come switched on, like a bought one.
      const fx = prizes.filter((p) => ADVENT_PRIZES.find((x) => x.id === p)?.kind === 'effect');
      const effects = fx.length ? [...(s.effects ?? []).filter((e) => !fx.includes(e)), ...fx] : s.effects;
      const coins = gift.kind === 'big' ? gift.coins : 0;
      const jokers = (s.bossJokers ?? 0) + (gift.kind === 'joker' ? 1 : 0);
      const patch = { advent, owned, effects, bossJokers: jokers };
      stateRef.current = { ...s, ...patch, tokens: s.tokens + coins };
      setState((x) => ({ ...x, ...patch, tokens: x.tokens + coins }));
      // One calendar for both apps: the door is open in the Zeitreise too (lib/advent.ts).
      markOpened(door);
      if (door === 24) unlock('advent-24');
      if (advent.opened.length >= 24) unlock('advent-all');
      return gift;
    },
    [unlock]
  );

  /** The surprise behind an opened door was played, found or answered: pays its coins once. */
  const adventReward = useCallback((door: number, coins: number) => {
    const season = adventSeason();
    if (!season) return 0;
    const s = stateRef.current;
    const log = adventLog(s.advent, season.year);
    if (!log.opened.includes(door) || (log.done ?? []).includes(door)) return 0;
    const advent = { ...log, done: [...(log.done ?? []), door] };
    const paid = Math.max(0, Math.round(coins));
    stateRef.current = { ...s, advent, tokens: s.tokens + paid };
    setState((x) => ({ ...x, advent, tokens: x.tokens + paid }));
    return paid;
  }, []);

  /** Entered on this week's table of boss slayers. */
  const bossEntered = useCallback(() => {
    const next = { ...thisWeeksBoss(stateRef.current.boss), entered: true };
    stateRef.current = { ...stateRef.current, boss: next };
    setState((s) => ({ ...s, boss: { ...thisWeeksBoss(s.boss), entered: true } }));
  }, []);

  const discover = useCallback((game: Game) => {
    setState((s) =>
      s.discovered.includes(game.id)
        ? s
        : { ...s, discovered: [...s.discovered, game.id], quests: record(s.quests, 'discover') }
    );
  }, []);

  const toggleIn = useCallback((list: 'favorites' | 'completed' | 'hadBack', game: Game) => {
    setState((s) => {
      const has = s[list].includes(game.id);
      const customGames = game.custom && !has ? { ...s.customGames, [game.id]: game } : s.customGames;
      const quests = has || list === 'hadBack' ? s.quests : record(s.quests, list === 'favorites' ? 'favorite' : 'finish');
      return { ...s, customGames, quests, [list]: has ? s[list].filter((id) => id !== game.id) : [...s[list], game.id] };
    });
  }, []);

  const set = useCallback(<K extends keyof ArcadeState>(key: K, value: ArcadeState[K]) => {
    setState((s) => ({ ...s, [key]: value }));
  }, []);

  return { state, discover, toggleIn, unlock, set, track, buy, findEgg, earn, challengeResult, bossRound, bossContinue, bossFirst, bossEntered, openDoor, adventReward };
}
