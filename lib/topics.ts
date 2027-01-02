import { useSyncExternalStore } from 'react';
import type { CapturedMemory } from '../types';
import type { StubeArea } from '../components/StubeHub';
import type { Sparte } from '../phases/ExplorationPhase';
import { tr } from './i18n';
import { decadeOfYear, fitsPerson, guessYear, lifeMemoryId, questionById, questionText, shortText, type CatalogItem, type LifeQuestion } from './lifeQuestions';
import { missionQuestion, type MissionQuestion } from './mission';
import { QUIZ } from './topicQuiz';

// "What are you into right now?" (Marco, 2026-12-25: "Direkt zum App-Start …
// soll gefragt werden, welche Themen einen im Moment am meisten interessieren.
// Daraufhin reagiert die App mit entsprechendem Content"). Asked when one
// taps its card below the room (at every start until 2027-01-02); one tap, and the questions of that
// topic come (components/TopicCheck.tsx): one about oneself, the answer goes
// into the memory book, and two to guess (lib/topicQuiz.ts). The door that
// belongs to the topic hangs at the top right as a button. The room keeps the
// topic too: its card under the room and the next task of the speedometer.

export type TopicId = 'gaming' | 'music' | 'screen' | 'cars' | 'sport' | 'food' | 'toys' | 'fashion' | 'tech' | 'friends' | 'world' | 'future';

// 'toys' is the topic "Hobbies" since 2026-12-30, toys included (the id is stored on the devices).
/** Where a topic leads: a thing in the Stube or a section of Explore. */
export type Place = { label: string; icon: string } & ({ area: StubeArea; /** Switches the TV on there. */ channel?: string } | { sparte: Sparte });
export interface Topic {
  id: TopicId;
  icon: string;
  color: string;
  name: string;
  /** The first one is the button at the top right. */
  places: [Place, ...Place[]];
  /** Questions about oneself: ids of lib/lifeQuestions.ts, or OWN below. */
  life: string[];
}

const tv = (channel: string, label = tr('Videos', 'Videos')): Place => ({ area: 'tv', channel, icon: '📺', label });
const heroes: Place = { area: 'board', icon: '🌟', label: tr('Heroes', 'Helden') };
export const TOPICS: Topic[] = [
  { id: 'gaming', icon: '🎮', color: '#ff4fd8', name: 'Gaming', life: ['firstGame', 'firstComputer'], places: [{ area: 'pc', icon: '🕹️', label: 'RetroMind Gaming' }, { area: 'games', icon: '🎮', label: tr('My games', 'Meine Games') }, tv('games')] },
  { id: 'music', icon: '🎸', color: '#ffb02e', name: tr('Music', 'Musik'), life: ['firstRecord', 'musicPlayer', 'firstConcert', 'poster', 'weddingSong'], places: [{ area: 'radio', icon: '📻', label: 'Radio' }, { sparte: 'music', icon: '🎵', label: tr('Music back then', 'Musik von damals') }, tv('music')] },
  { id: 'screen', icon: '🎬', color: '#4fc3ff', name: tr('Film & TV', 'Film & TV'), life: ['film', 'tv'], places: [tv('cinema', tr('Movie trailers', 'Kinotrailer')), tv('shows', tr('Series', 'Serien')), heroes] },
  { id: 'cars', icon: '🏎️', color: '#ff5a36', name: tr('Cars', 'Autos'), life: ['dreamCar', 'firstCar', 'bike'], places: [tv('cars', tr('Car videos', 'Auto-Videos'))] },
  { id: 'sport', icon: '⚽', color: '#39ff88', name: tr('Sports', 'Sport'), life: ['sport'], places: [tv('sport', tr('Sports videos', 'Sport-Videos')), heroes] },
  { id: 'food', icon: '🍕', color: '#ffd23f', name: tr('Food', 'Essen'), life: ['dish', 'sweets'], places: [{ sparte: 'cookbook', icon: '📖', label: tr('Cookbook', 'Kochbuch') }, { sparte: 'food', icon: '🍬', label: tr('Food back then', 'Essen von damals') }, tv('food')] },
  { id: 'toys', icon: '🛹', color: '#ff8a5c', name: tr('Hobbies', 'Hobbys'), life: ['hobby', 'toy', 'collect'], places: [{ sparte: 'toy', icon: '🧸', label: tr('Hobbies & toys', 'Hobbys & Spielzeug') }, tv('toys')] },
  { id: 'fashion', icon: '👟', color: '#c77dff', name: tr('Fashion', 'Mode'), life: ['fashion', 'hair'], places: [{ sparte: 'lifestyle', icon: '👕', label: tr('Trends', 'Trends') }, tv('fashion')] },
  { id: 'tech', icon: '💾', color: '#2ee6d6', name: tr('Tech', 'Technik'), life: ['firstMobile', 'firstComputer', 'gadget'], places: [{ sparte: 'tech', icon: '📟', label: tr('Old tech', 'Alte Technik') }, tv('tech')] },
  { id: 'friends', icon: '💛', color: '#ff7aa8', name: tr('Friends', 'Freunde'), life: ['hangout', 'phone', 'loveMet'], places: [{ area: 'phone', icon: '☎️', label: tr('Friends', 'Freunde') }, { area: 'album', icon: '📖', label: tr('Memories', 'Erinnerungen') }] },
  { id: 'world', icon: '🌍', color: '#7aa7ff', name: tr('World', 'Welt'), life: ['moment'], places: [{ area: 'calendar', icon: '📰', label: tr('News', 'Nachrichten') }, tv('year', tr('The year on film', 'Das Jahr im Film')), { area: 'shelf', icon: '📚', label: tr('Then & now', 'Damals & heute') }] },
  { id: 'future', icon: '🚀', color: '#a386ff', name: tr('Future', 'Zukunft'), life: ['wish'], places: [{ area: 'window', icon: '⚡', label: 'Back to the Future' }] },
];
export const topicById = (id: TopicId | null | undefined) => TOPICS.find((t) => t.id === id) ?? null;

const NOW = new Date().getFullYear();
const any = (en: string, de = en): CatalogItem => [[en, de], 1900, 2100];
/** Questions only the topics ask; they stand in the memory book like the others. */
const OWN: LifeQuestion[] = [
  {
    id: 'dreamCar', age: 14, multi: true, q: ['Which car did you dream of back then?', 'Von welchem Auto hast du damals geträumt?'], short: ['Dream car', 'Traumauto'],
    answers: [any('Lamborghini'), any('Ferrari'), any('Porsche 911'), any('BMW M3'), any('Nissan Skyline'), any('Toyota Supra'), any('Ford Mustang'), any('VW Golf GTI'), any('Dodge Viper')],
  },
  {
    id: 'sport', age: 13, multi: true, q: ['Which sport was yours back then?', 'Welcher Sport war damals deiner?'], short: ['My sport', 'Mein Sport'],
    answers: [any('Soccer', 'Fußball'), any('Basketball'), any('Tennis'), any('Swimming', 'Schwimmen'), any('Skateboard', 'Skateboard'), any('Inline skates', 'Inliner'), any('BMX & bikes', 'BMX & Rad'), any('Martial arts', 'Kampfsport'), any('Only on TV', 'Nur im Fernsehen')],
  },
  {
    id: 'dish', age: 9, multi: true, q: ['What did you love to eat as a kid?', 'Was hast du als Kind am liebsten gegessen?'], short: ['Favorite dish', 'Leibgericht'],
    answers: [any('Spaghetti', 'Spaghetti'), any('Pizza'), any('Pancakes', 'Pfannkuchen'), any('Fries', 'Pommes'), any('Fish sticks', 'Fischstäbchen'), any('Schnitzel'), any('Ravioli from a can', 'Ravioli aus der Dose'), any('Rice pudding', 'Milchreis'), any('Grandma’s cooking', 'Alles von Oma')],
  },
  {
    id: 'hair', age: 15, multi: true, q: ['What did your hair look like?', 'Welche Frisur hattest du?'], short: ['Hairstyle', 'Frisur'],
    answers: [any('Curtains', 'Mittelscheitel'), any('Gel spikes', 'Gel-Stacheln'), any('Mullet', 'Vokuhila'), any('Long hair', 'Lange Haare'), any('Blond highlights', 'Blonde Strähnchen'), any('Perm', 'Dauerwelle'), any('Buzz cut', 'Kurz geschoren'), any('Bowl cut', 'Topfschnitt'), any('Braids', 'Zöpfe')],
  },
  {
    id: 'moment', age: 12, multi: true, q: ['Which moments do you still remember exactly?', 'Welche Momente weißt du noch ganz genau?'], short: ['World moments', 'Weltmomente'],
    answers: [
      [['The Moon landing', 'Mondlandung'], 1965, 1975], [['Fall of the Wall', 'Mauerfall'], 1980, 2010], [['The 1999 solar eclipse', 'Sonnenfinsternis 1999'], 1990, 2020], [['The turn of the millennium', 'Jahrtausendwende'], 1990, 2020],
      [['The first euro in my hand', 'Der erste Euro in der Hand'], 1990, 2020], [['The 2006 World Cup', 'WM 2006 im eigenen Land'], 1995, 2025], [['Germany wins the 2014 World Cup', 'WM-Titel 2014'], 1995, 2030], [['Obama becomes president', 'Obama wird Präsident'], 1995, 2030],
    ],
  },
  {
    id: 'wish', age: 0, notBefore: NOW, multi: true, q: ['Which piece of the future would you like right now?', 'Welches Stück Zukunft hättest du gern sofort?'], short: ['My future', 'Meine Zukunft'],
    answers: [any('Time machine', 'Zeitmaschine'), any('Beaming', 'Beamen'), any('Household robot', 'Haushaltsroboter'), any('Flying car', 'Fliegendes Auto'), any('Trip to Mars', 'Reise zum Mars'), any('Fusion power', 'Kernfusion'), any('Talking to animals', 'Mit Tieren sprechen'), any('Living to 150', '150 Jahre alt werden')],
  },
];

// --- what is asked -------------------------------------------------------------

const own = (id: string) => OWN.find((q) => q.id === id);
const memoryId = (id: string) => (own(id) ? `tp-${id}` : lifeMemoryId(id));

/** Answered with "none of these": not again during this visit. */
const skipped = new Set<string>();
export const skipPersonal = (q: LifeQuestion) => skipped.add(q.id);
/** The next question about oneself that has no answer yet. */
export function personalQuestion(topic: Topic, birthYear: number | null, memories: CapturedMemory[]): LifeQuestion | null {
  for (const id of topic.life) {
    const q = own(id) ?? questionById(id);
    if (q && !skipped.has(id) && fitsPerson(q, birthYear) && !memories.some((m) => m.id === memoryId(id))) return q;
  }
  return null;
}
export function personalMemory(q: LifeQuestion, birthYear: number | null, picks: string[]): CapturedMemory {
  const year = guessYear(q, birthYear);
  return { id: memoryId(q.id), kind: 'note', decade: decadeOfYear(year), term: `${shortText(q)} · ${year}`, prompt: questionText(q), answer: picks.join(', '), year, createdAt: Date.now() };
}

export interface QuizQuestion {
  text: string;
  options: string[];
  right: number;
  /** One line to tell afterwards. */
  fact: string;
  /** A free picture on Wikimedia Commons, shown with the solution. */
  photo?: string;
}

// Per device: what was asked lately comes back last.
const ASKED_KEY = 'retromind.visit.topicAsked';
function readAsked(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(ASKED_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((k) => typeof k === 'string') : [];
  } catch {
    return [];
  }
}
const shuffle = <T,>(list: T[]): T[] => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
const say = (a: string | [string, string]) => (typeof a === 'string' ? a : tr(a[0], a[1]));

const fromMission = (m: MissionQuestion): QuizQuestion => ({ text: m.text, options: m.options.map((o) => `${o.icon} ${o.text}`), right: m.right, fact: m.options.map((o) => `${o.icon} ${o.year}`).join('  ·  ') });

/** `n` questions to guess. Music, world and gaming also ask from the lists of the lightning mission, so they never run dry. */
export function quizFor(topic: TopicId, n: number, year: number): QuizQuestion[] {
  const asked = readAsked();
  // Never asked first, then what was asked longest ago.
  const since = (key: string) => (asked.includes(key) ? asked.indexOf(key) : asked.length);
  const rows = shuffle(QUIZ[topic].map((row, i) => ({ row, key: `${topic}:${i}` }))).sort((a, b) => since(b.key) - since(a.key));
  const kind = topic === 'music' ? 'hit' : topic === 'world' ? 'moment' : topic === 'gaming' ? 'games' : null;
  const live = kind ? missionQuestion(kind, year) : null;
  const picked = rows.slice(0, live ? n - 1 : n);
  try {
    localStorage.setItem(ASKED_KEY, JSON.stringify([...picked.map((p) => p.key), ...asked.filter((k) => !picked.some((p) => p.key === k))].slice(0, 100)));
  } catch {
    /* then something may come back sooner */
  }
  const list = picked.map(({ row: [q, answers, fact, photo] }): QuizQuestion => {
    const options = shuffle(answers.map((a, i) => ({ text: say(a), right: i === 0 })));
    return { text: say(q), options: options.map((o) => o.text), right: options.findIndex((o) => o.right), fact: say(fact), photo };
  });
  return live ? [...list, fromMission(live)] : list;
}

// --- the topic one is into right now ---------------------------------------------

const KEY = 'retromind.topic';
const read = (): TopicId | null => {
  try {
    return topicById(localStorage.getItem(KEY) as TopicId)?.id ?? null;
  } catch {
    return null;
  }
};
let current = read();
const listeners = new Set<() => void>();
export function setTopic(id: TopicId) {
  if (current === id) return;
  current = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* lasts for this visit */
  }
  listeners.forEach((fn) => fn());
}
export function useTopic(): Topic | null {
  const id = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => current,
    () => current
  );
  return topicById(id);
}
