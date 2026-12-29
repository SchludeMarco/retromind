import { portrait, type Portrait } from './heroes';
import { tr } from './i18n';

// What hangs behind the counter of the hobby room. At first four made-up
// posters, then four painted ones from before 1914; since 2026-12-29 the great
// brands of back then, to be recognized at a glance (Marco: "Bilder von Marken
// von früher … sollten jetzt viel aussagekräftiger sein. Nimm wirklich sehr
// gefragte Bilder"): pictures that head the Wikipedia articles about them or
// hang in many of them, with the name large at the top. Eight, four at a time;
// each time one comes in the other four hang there. All free, from Wikimedia
// Commons through our server (components/OldPosters.tsx).

export type PosterId = 'cola' | 'kaefer' | 'gameboy' | 'walkman' | 'atari' | 'polaroid' | 'c64' | 'michelin';

export interface OldPoster {
  id: PosterId;
  /** Large on the sheet. */
  brand: string;
  when: string;
  /** Who made it, or what exactly it is. */
  by: string;
  file: string;
  text: string[];
  /** Paper behind the thing and under the name, and the name itself. */
  paper: string;
  strip: string;
  ink: string;
  /** The thing alone, cut out or on white, instead of a picture that fills the sheet. */
  cut?: 'clear' | 'white';
  /** What of the picture stays in sight on the wall. */
  look?: string;
}

/** Left, top, width and height in the photo of the hobby room (2048 × 1536): they cover the rendered sheets. */
export const POSTER_PLACES: [number, number, number, number][] = [
  [1046, 312, 176, 272],
  [1230, 312, 176, 272],
  [1414, 312, 176, 272],
  [1598, 312, 172, 272],
];

export const OLD_POSTERS: OldPoster[] = [
  {
    id: 'cola',
    brand: 'Coca-Cola',
    when: tr('1890s', '1890er'),
    by: tr('artist unknown', 'Zeichner unbekannt'),
    file: 'Cocacola-5cents-1900 edit1.jpg',
    paper: '#f3e3c0', strip: '#c8102e', ink: '#fff', look: '50% 22%',
    text: [
      tr('A glass for five cents: that is what this lady advertised in the 1890s. The model was the singer Hilda Clark, one of the first famous faces of the brand.', 'Ein Glas für fünf Cent: Dafür warb diese Dame in den 1890ern. Modell stand die Sängerin Hilda Clark, eines der ersten bekannten Gesichter der Marke.'),
      tr('Coca-Cola itself dates from 1886, mixed by a pharmacist in Atlanta.', 'Coca-Cola selbst gibt es seit 1886, gemischt hat sie ein Apotheker in Atlanta.'),
    ],
  },
  {
    id: 'kaefer',
    brand: tr('VW Beetle', 'VW Käfer'),
    when: '1966',
    by: tr('and still going', 'und er läuft und läuft'),
    file: 'VW Käfer Baujahr 1966.jpg',
    paper: '#dfe6c8', strip: '#12508c', ink: '#fff', look: '62% 50%',
    text: [
      tr('Engine in the back, trunk in the front, and that sound one still knows with eyes closed.', 'Motor hinten, Kofferraum vorn, und diesen Klang erkennt man heute noch mit geschlossenen Augen.'),
      tr('More than 21 million were built. The last one rolled off the line in Mexico in 2003.', 'Über 21 Millionen Stück wurden gebaut. Der letzte lief 2003 in Mexiko vom Band.'),
    ],
  },
  {
    id: 'gameboy',
    brand: 'Game Boy',
    when: '1989',
    by: 'Nintendo',
    file: 'Game-Boy-FL.png',
    paper: '#ffd23c', strip: '#a3195b', ink: '#fff', cut: 'clear',
    text: [
      tr('Four shades of green-gray, four batteries and Tetris in the box: that was enough for whole vacations.', 'Vier Grüngrau-Töne, vier Batterien und Tetris in der Packung: Das reichte für ganze Ferien.'),
      tr('It came out in Japan in 1989 and in Europe in 1990.', 'In Japan kam er 1989 heraus, in Europa 1990.'),
    ],
  },
  {
    id: 'walkman',
    brand: 'Walkman',
    when: '1979',
    by: 'Sony TPS-L2',
    file: 'Original Sony Walkman TPS-L2.JPG',
    paper: '#5f98a5', strip: '#f08a1c', ink: '#1b1410', look: '40% 20%',
    text: [
      tr('The very first Walkman. Suddenly one could take one’s own music along, on the bus and on the bike.', 'Der allererste Walkman. Auf einmal konnte man die eigene Musik mitnehmen, in den Bus und aufs Rad.'),
      tr('It has two headphone jacks, so two could listen together.', 'Er hat gleich zwei Kopfhörerbuchsen, damit man zu zweit hören konnte.'),
    ],
  },
  {
    id: 'atari',
    brand: 'Atari 2600',
    when: '1977',
    by: tr('with the wood look', 'mit Holzoptik'),
    file: 'Atari-2600-Wood-4Sw-Set.png',
    paper: '#ff8a2b', strip: '#1f1a17', ink: '#ffd23c', cut: 'clear',
    text: [
      tr('One stick, one red button, and the arcade came into the living room.', 'Ein Knüppel, ein roter Knopf, und die Spielhalle kam ins Wohnzimmer.'),
      tr('Games came on cartridges, from Space Invaders to Pitfall!', 'Die Spiele kamen auf Modulen, von Space Invaders bis Pitfall!'),
    ],
  },
  {
    id: 'polaroid',
    brand: 'Polaroid',
    when: '1972',
    by: 'SX-70',
    file: 'Polaroid SX-70 (4462345243).jpg',
    paper: '#ddd8d6', strip: '#1f1a17', ink: '#fff', look: '45% 50%',
    text: [
      tr('Press, whirr, and the picture came out at the front and developed before everyone’s eyes.', 'Drücken, surren, und vorne kam das Bild heraus und entwickelte sich vor aller Augen.'),
      tr('The SX-70 folds up flat enough for a coat pocket.', 'Zusammengeklappt ist die SX-70 so flach, dass sie in die Manteltasche passt.'),
    ],
  },
  {
    id: 'c64',
    brand: 'C64',
    when: '1982',
    by: 'Commodore',
    file: 'Commodore-64-Computer-FL.jpg',
    paper: '#8fd0ee', strip: '#3a3f9e', ink: '#fff', cut: 'white',
    text: [
      tr('The “breadbox” stood in countless children’s rooms. LOAD, RUN, and then waiting for the datasette.', 'Der „Brotkasten“ stand in unzähligen Kinderzimmern. LOAD, RUN, und dann warten auf die Datasette.'),
      tr('It is one of the best-selling home computers ever.', 'Er ist einer der meistverkauften Heimcomputer überhaupt.'),
    ],
  },
  {
    id: 'michelin',
    brand: 'Michelin',
    when: '1898',
    by: 'O’Galop',
    file: 'Michelin Poster 1898.jpg',
    paper: '#f3e3c0', strip: '#1d3f94', ink: '#ffe14a', look: '50% 40%',
    text: [
      tr('The very first Michelin Man! He raises a glass full of nails and broken glass: “The Michelin tire drinks up obstacles.”', 'Das allererste Michelin-Männchen! Es hebt ein Glas voller Nägel und Scherben: „Der Michelin-Reifen schluckt das Hindernis.“'),
      tr('At the top it says “Nunc est bibendum”, now is the time to drink. That is where his name Bibendum comes from.', 'Oben steht „Nunc est bibendum“, jetzt muss getrunken werden. Daher hat er seinen Namen Bibendum.'),
    ],
  },
];

/** The four that hang there on the n-th visit. */
export const postersOf = (visit: number): OldPoster[] => OLD_POSTERS.slice((visit % 2) * 4, (visit % 2) * 4 + 4);

const found = new Map<PosterId, Promise<Portrait | null>>();
/** Asked for once per visit; after a failure it may be tried again. */
export function posterPhoto(p: OldPoster): Promise<Portrait | null> {
  let q = found.get(p.id);
  if (!q) {
    q = portrait(p.file, 640).catch(() => null).then((r) => {
      if (!r) found.delete(p.id);
      return r;
    });
    found.set(p.id, q);
  }
  return q;
}
