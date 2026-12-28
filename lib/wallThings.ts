import { lifeStage } from './lifeStage';
import { getStubeRoom, type StubeRoomId } from './stubeRoom';
import { PICTURES, type FrameId, type PictureId } from './livePictures';

// What hangs on the walls of the Stube, typical of the decade one has travelled
// to (Marco, 2026-12-24: "Für die entsprechenden Jahrzehnte sollten die
// typischen Gegenstände für die entsprechende Zeit an die Wände in der Stube
// gehängt werden"). The rooms are photos that several decades share, so the
// things are what tells them apart. Rendered ahead by scripts/stube-wall.py.

/** [picture, middle x, middle y in the room's photo, size (1 = as rendered)] */
export type WallThing = [name: string, x: number, y: number, size: number];
/** [picture (lib/livePictures.ts), frame, left, top, width, height in the room's photo] */
export type WallPicture = [id: PictureId, frame: FrameId, x: number, y: number, w: number, h: number];
interface Wall {
  things: WallThing[];
  /** Living pictures. Where the photo already has posters, they hang over those. */
  pictures: WallPicture[];
  /** Pieces of bare wall over what the photo shows there (scripts/stube-wall-webp.py). */
  bare?: string[];
}

/** These shine by themselves, also at night. */
export const SHINES = new Set(['blitz', 'waben']);

// Where there is room for them: beside the lamp in the living rooms, over the
// drawings in the children's room, over two of the posters in the wide rooms.
type Spot = [x: number, y: number, w: number, h: number];
const hang = (id: PictureId, frame: FrameId, spot: Spot): WallPicture => [id, frame, ...spot];
const LEFT: Spot = [276, 420, 236, 168];
const DRAWINGS: Spot = [300, 405, 306, 194];
const CANVAS: Spot = [280, 418, 328, 232];
const DESK70: Spot = [1070, 401, 284, 190];
const DESK80: Spot = [1133, 396, 300, 196];
const DESK90: Spot = [1166, 398, 281, 182];
const DESK2000: Spot = [1074, 396, 292, 186];

const LIVING: Record<number, Wall> = {
  1950: { things: [['sonnenuhr', 577, 505, 0.5]], pictures: [hang('matterhorn', 'gold', LEFT)] },
  1960: { things: [['single', 575, 505, 0.72]], pictures: [hang('apollo', 'teak', LEFT)] },
  1970: { things: [['orangenuhr', 575, 505, 0.66]], pictures: [hang('italia', 'weiss', LEFT)] },
  1980: { things: [['kassette', 575, 505, 0.58]], pictures: [hang('tor', 'chrom', LEFT)] },
  1990: { things: [['traumfaenger', 575, 508, 0.6]], pictures: [hang('sofi', 'kiefer', LEFT)] },
  2000: { things: [['bahnhofsuhr', 1508, 562, 0.78]], pictures: [hang('sommer06', 'schwarz', CANVAS), hang('ring', 'chrom', DESK2000)], bare: ['wohn-rechts'] },
  2010: { things: [['bahnhofsuhr', 1508, 562, 0.78]], pictures: [hang('ballon', 'weiss', CANVAS), hang('arcade', 'schwarz', DESK2000)], bare: ['wohn-rechts'] },
  2020: { things: [['waben', 1508, 555, 0.5]], pictures: [hang('tromso', 'kiefer', CANVAS), hang('arcade', 'schwarz', DESK2000)], bare: ['wohn-rechts'] },
};
const CHILD: Record<number, Wall> = {
  1950: { things: [], pictures: [hang('matterhorn', 'teak', DRAWINGS)] },
  1960: { things: [], pictures: [hang('apollo', 'weiss', DRAWINGS)] },
  1970: { things: [], pictures: [hang('nessie', 'kiefer', DRAWINGS)] },
  1980: { things: [], pictures: [hang('dino', 'kiefer', DRAWINGS)] },
  1990: { things: [], pictures: [hang('sofi', 'weiss', DRAWINGS)] },
  2000: { things: [], pictures: [hang('sommer06', 'weiss', DRAWINGS)] },
  2010: { things: [], pictures: [hang('ballon', 'kiefer', DRAWINGS)] },
  2020: { things: [], pictures: [hang('dino', 'weiss', DRAWINGS)] },
};
const TEEN: Record<number, Wall> = {
  1950: { things: [['sonnenuhr', 1652, 702, 0.66], ['langspielplatte', 562, 655, 0.6]], pictures: [hang('matterhorn', 'gold', DESK70)] },
  1960: { things: [['peace', 1652, 702, 1], ['single', 562, 655, 0.72]], pictures: [hang('apollo', 'teak', DESK70)] },
  1970: { things: [['discokugel', 1655, 694, 0.66], ['langspielplatte', 562, 655, 0.6]], pictures: [hang('nessie', 'teak', DESK70)] },
  1980: { things: [['blitz', 350, 368, 0.62], ['kassette', 1695, 712, 0.78], ['armbanduhr', 1099, 560, 0.55]], pictures: [hang('arcade', 'chrom', [272, 423, 193, 213]), hang('ring', 'chrom', DESK80)] },
  1990: { things: [['korb', 1114, 492, 0.6], ['cds', 285, 648, 0.55]], pictures: [hang('sofi', 'schwarz', DESK90)] },
  2000: { things: [['dartscheibe', 285, 652, 0.68]], pictures: [hang('rucker', 'schwarz', [410, 354, 220, 168]), hang('ring', 'chrom', DESK2000)], bare: ['jugend-unten'] },
  2010: { things: [], pictures: [hang('rucker', 'schwarz', [276, 424, 338, 232]), hang('sommer06', 'weiss', DESK2000)], bare: ['jugend-links'] },
  2020: { things: [], pictures: [hang('tromso', 'schwarz', [276, 424, 338, 232]), hang('arcade', 'chrom', DESK2000)], bare: ['jugend-links'] },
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
  const { things, pictures } = wallOf(getStubeRoom({ destination, year, stage: lifeStage(destination, birthDate) }), year);
  for (const [name] of things) new Image().src = `/stube/wand/${name}.webp`;
  for (const [id, frame] of pictures) {
    new Image().src = `/stube/bild/${id}-bg.webp`;
    new Image().src = `/stube/bild/rahmen-${frame}.webp`;
    for (const { src } of PICTURES[id].parts) if (src) new Image().src = `/stube/bild/${src}.webp`;
  }
}
