import type { StubeArea } from '../components/StubeHub';
import { FULL_SPEED, speedOf, type GasId, type useSpeedo } from './speedo';

// The red thread of the Stube (Marco, 2027-01-02: the question at the start "ist
// doch zu viel … Man sollte zum Start einen anderen roten Faden an die Hand
// bekommen, ohne einen zu überfordern"). Instead of twelve topics at once, one
// thing in the room glows and says what it is for; once one has been there, the
// next one does, three in all. Nothing lies over the room, and whoever wants
// something else just taps that. Each round of the speedometer (a day, a
// destination) has three others. Drawn by components/StubeHub.tsx.

/** Things one only has a look at. Not the train, whose ride is seven questions, and not
 *  shelf and phone, which stand at the edges of the room, half under its arrows. */
const STOPS: { id: GasId; at: StubeArea }[] = [
  { id: 'tv', at: 'tv' }, { id: 'radio', at: 'radio' }, { id: 'board', at: 'board' }, { id: 'window', at: 'window' }, { id: 'arcade', at: 'pc' },
];
export const THREAD_LENGTH = 3;

const hash = (text: string) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

/** Where the thread leads next, and how many stops are behind one; null: it is done. */
export function redThread(round: ReturnType<typeof useSpeedo>, has: (at: StubeArea) => boolean): { id: GasId; at: StubeArea; done: number; of: number } | null {
  // At 88 nothing gives gas any more, so no stop could be ticked off.
  if (speedOf(round) >= FULL_SPEED) return null;
  const stops = STOPS.filter((s) => has(s.at))
    .sort((a, b) => hash(`${a.id}|${round.key}`) - hash(`${b.id}|${round.key}`))
    .slice(0, THREAD_LENGTH);
  const next = stops.find((s) => !round.done.includes(s.id));
  return next ? { ...next, done: stops.filter((s) => round.done.includes(s.id)).length, of: stops.length } : null;
}
