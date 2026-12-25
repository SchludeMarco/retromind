import { lifeStage } from './lifeStage';
import { getStubeRoom, type StubeRoomId } from './stubeRoom';

// What hangs on the walls of the Stube, typical of the decade one has travelled
// to (Marco, 2026-12-24: "Für die entsprechenden Jahrzehnte sollten die
// typischen Gegenstände für die entsprechende Zeit an die Wände in der Stube
// gehängt werden"). The rooms are photos that several decades share, so the
// things are what tells them apart. Rendered ahead by scripts/stube-wall.py.

/** [picture, middle x, middle y in the room's photo, size (1 = as rendered)] */
export type WallThing = [name: string, x: number, y: number, size: number];
interface Wall {
  things: WallThing[];
  /** Pieces of bare wall over what the photo shows there (scripts/stube-wall-webp.py). */
  bare?: string[];
  /** The neon sign of the room (components/StubeGlow.tsx) stays; it hangs where the things hang. */
  sign?: boolean;
}

/** These shine by themselves, also at night. */
export const SHINES = new Set(['blitz', 'waben', 'fotoleine', 'wolke']);

const LIVING: Record<number, Wall> = {
  1950: { things: [['sonnenuhr', 445, 478, 1.05]] },
  1960: { things: [['sonnenuhr', 352, 470, 0.92], ['single', 545, 500, 0.95]] },
  1970: { things: [['orangenuhr', 350, 478, 1.05], ['prilblumen', 540, 500, 0.72]] },
  1980: { things: [['kassette', 538, 505, 0.86]], sign: true },
  1990: { things: [['sonnenblume', 350, 470, 1], ['traumfaenger', 550, 500, 0.72]] },
  2000: { things: [['bahnhofsuhr', 1508, 562, 0.78]], bare: ['wohn-rechts'] },
  2010: { things: [['home', 445, 520, 1.12], ['bahnhofsuhr', 1508, 562, 0.78]], bare: ['wohn-links', 'wohn-rechts'] },
  2020: { things: [['spiegel', 385, 525, 1], ['langspielplatte', 545, 525, 0.62], ['waben', 1508, 555, 0.5]], bare: ['wohn-links', 'wohn-rechts'] },
};
const CHILD: Record<number, Wall> = {
  1950: { things: [['drachen', 335, 380, 0.75], ['sonnenblume', 552, 450, 0.62]] },
  1960: { things: [['rakete', 335, 385, 0.78], ['prilblumen', 550, 455, 0.55]] },
  1970: { things: [['drachen', 335, 380, 0.75], ['prilblumen', 550, 455, 0.55]] },
  1980: { things: [['pixelherz', 335, 400, 0.85], ['kassette', 548, 455, 0.65]] },
  1990: { things: [['korb', 335, 402, 0.78], ['smiley', 550, 455, 0.95]] },
  2000: { things: [['abc', 330, 400, 0.85], ['sonnenblume', 552, 450, 0.62]] },
  2010: { things: [['wolke', 335, 402, 0.85], ['abc', 550, 460, 0.55]] },
  2020: { things: [['regenbogen', 335, 395, 0.95], ['wolke', 552, 455, 0.6]] },
};
const TEEN: Record<number, Wall> = {
  1950: { things: [['sonnenuhr', 1652, 702, 0.66], ['langspielplatte', 562, 655, 0.6]] },
  1960: { things: [['peace', 1652, 702, 1], ['single', 562, 655, 0.72]] },
  1970: { things: [['discokugel', 1655, 694, 0.66], ['langspielplatte', 562, 655, 0.6]] },
  1980: { things: [['blitz', 350, 368, 0.62], ['kassette', 1695, 712, 0.78], ['armbanduhr', 1099, 560, 0.55]] },
  1990: { things: [['korb', 1114, 492, 0.6], ['cds', 285, 648, 0.55]] },
  2000: { things: [['dartscheibe', 285, 652, 0.68]], bare: ['jugend-unten'] },
  2010: { things: [['fotoleine', 440, 442, 1], ['pennyboard', 325, 590, 0.75], ['gitarre', 535, 585, 0.78]], bare: ['jugend-links'] },
  2020: { things: [['waben', 455, 485, 1.05], ['langspielplatte', 290, 610, 0.72]], bare: ['jugend-links'] },
};

/** The room picked by hand may not be the one of the year; then its own time counts. */
const OWN: Partial<Record<StubeRoomId, [from: number, to: number]>> = {
  wohnzimmer80: [1950, 1990],
  jugendzimmer70: [1950, 1970],
  jugendzimmer80: [1980, 1980],
  jugendzimmer90: [1990, 1990],
  wohnzimmer2000: [2000, 2020],
  jugendzimmer2000: [2000, 2020],
};

export function wallOf(room: StubeRoomId, year: number): Wall {
  const [from, to] = OWN[room] ?? [1950, 2020];
  const decade = Math.max(from, Math.min(to, Math.floor(year / 10) * 10));
  const walls = room === 'kinderzimmer' ? CHILD : room.startsWith('wohn') ? LIVING : TEEN;
  return walls[decade];
}

/** The next stop is chosen: its things load now, so they hang there on arrival. */
export function wantWall(destination: string, birthDate: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(destination) || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return;
  const year = Number(destination.slice(0, 4));
  const { things } = wallOf(getStubeRoom({ destination, year, stage: lifeStage(destination, birthDate) }), year);
  for (const [name] of things) new Image().src = `/stube/wand/${name}.webp`;
}
