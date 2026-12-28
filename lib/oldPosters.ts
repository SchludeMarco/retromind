import { portrait, type Portrait } from './heroes';
import { tr } from './i18n';

// Real old advertising behind the counter of the hobby room (Marco, 2026-12-28,
// about the four made-up posters there: "Das sind immer noch die alten und die
// gefallen mir nicht wirklich"). All four are in the public domain and come from
// Wikimedia Commons through our server (components/OldPosters.tsx).

export type PosterId = 'cola' | 'hag' | 'michelin' | 'cinzano';

export interface OldPoster {
  id: PosterId;
  brand: string;
  when: string;
  by: string;
  file: string;
  text: string[];
  /** Left, top, width and height in the photo of the hobby room (2048 × 1536): exactly over the rendered posters. */
  at: [number, number, number, number];
  /** What stands in front of it is left out (the popcorn machine). */
  cut?: string;
}

export const OLD_POSTERS: OldPoster[] = [
  {
    id: 'cola',
    brand: 'Coca-Cola',
    when: tr('1890s', '1890er'),
    by: tr('artist unknown', 'Zeichner unbekannt'),
    file: 'Cocacola-5cents-1900 edit1.jpg',
    text: [
      tr('A glass for five cents: that is what this lady advertised in the 1890s. The model was the singer Hilda Clark, one of the first famous faces of the brand.', 'Ein Glas für fünf Cent: Dafür warb diese Dame in den 1890ern. Modell stand die Sängerin Hilda Clark, eines der ersten bekannten Gesichter der Marke.'),
      tr('Coca-Cola itself dates from 1886, mixed by a pharmacist in Atlanta.', 'Coca-Cola selbst gibt es seit 1886, gemischt hat sie ein Apotheker in Atlanta.'),
    ],
    at: [1048, 345, 171, 237],
  },
  {
    id: 'hag',
    brand: 'Kaffee Hag',
    when: '1913',
    by: 'Louis Oppenheim',
    file: 'Kaffee Hag - Louis Oppenheim, 1913.jpg',
    text: [
      tr('Coffee without caffeine: Ludwig Roselius from Bremen made a world brand of it from 1906 on.', 'Kaffee ohne Koffein: Daraus machte Ludwig Roselius aus Bremen ab 1906 eine Weltmarke.'),
      tr('And he knew how to advertise: Louis Oppenheim, one of the well-known poster artists of the time, drew this advertising card.', 'Und werben konnte er: Diese Werbekarte zeichnete Louis Oppenheim, einer der bekannten Plakatkünstler der Zeit.'),
    ],
    at: [1231, 345, 171, 237],
  },
  {
    id: 'michelin',
    brand: 'Michelin',
    when: '1898',
    by: 'O’Galop',
    file: 'Michelin Poster 1898.jpg',
    text: [
      tr('The very first Michelin Man! He raises a glass full of nails and broken glass: “The Michelin tire drinks up obstacles.”', 'Das allererste Michelin-Männchen! Es hebt ein Glas voller Nägel und Scherben: „Der Michelin-Reifen schluckt das Hindernis.“'),
      tr('At the top it says “Nunc est bibendum”, now is the time to drink. That is where his name Bibendum comes from.', 'Oben steht „Nunc est bibendum“, jetzt muss getrunken werden. Daher hat er seinen Namen Bibendum.'),
    ],
    at: [1414, 345, 170, 237],
  },
  {
    id: 'cinzano',
    brand: 'Cinzano',
    when: '1912',
    by: 'Leonetto Cappiello',
    file: 'Bitter Cinzano. Torino affiche, Leonetto Cappiello.jpg',
    text: [
      tr('One bright figure, one word, and it catches the eye from across the street: Leonetto Cappiello is seen as the father of the modern poster.', 'Eine leuchtende Figur, ein Wort, und man sieht es quer über die Straße: Leonetto Cappiello gilt als Vater des modernen Plakats.'),
      tr('He drew this one for the aperitif from Turin.', 'Dieses hier zeichnete er für den Aperitif aus Turin.'),
    ],
    at: [1598, 345, 169, 237],
    cut: 'polygon(0 0, 100% 0, 100% 89%, 50% 89.7%, 35% 90.4%, 17% 91.8%, 12.8% 93.4%, 12.6% 100%, 0 100%)',
  },
];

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
