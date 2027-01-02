import type { CapturedMemory } from '../types';
import { LANG, tr } from './i18n';

// Things that mattered between childhood and growing up; they appear by chance on the
// street to the pub (components/WayThings.tsx). Marco, 2027-01-01: "Auf dem Weg zum
// Kneiple sollen einem Dinge erscheinen, die von der Kindheit bis zum Erwachsenenalter,
// relevant waren. Ganz random". The pictures are those of lib/answerPics.ts.

/** 0 childhood, 1 youth, 2 grown up. */
export type Stage = 0 | 1 | 2;
/** Picture (its name in answerPics), emoji, stage, years it was around, English and German name and line. */
type Row = [string, string, Stage, number, number, string, string, string, string];

const ROWS: Row[] = [
  ['Teddy bear', '🧸', 0, 1900, 2100, 'Teddy bear', 'Teddybär', 'Knew every secret and never told.', 'Kannte jedes Geheimnis und hat nie gepetzt.'],
  ['Lego', '🧱', 0, 1958, 2100, 'LEGO bricks', 'Legosteine', 'Built for hours, then stepped on one barefoot.', 'Stundenlang gebaut, dann barfuß draufgetreten.'],
  ['Hot Wheels', '🏎️', 0, 1968, 2100, 'Toy cars', 'Spielzeugautos', 'The carpet was the racetrack.', 'Der Teppich war die Rennstrecke.'],
  ['Marbles', '🔮', 0, 1900, 1998, 'Marbles', 'Murmeln', 'The big one was worth ten small ones.', 'Die große war zehn kleine wert.'],
  ['Playmobil', '🏰', 0, 1974, 2100, 'Playmobil', 'Playmobil', 'The hair was always the first thing to go missing.', 'Die Haare waren immer als Erstes weg.'],
  ['Rubik’s Cube', '🟩', 0, 1980, 2100, 'Rubik’s Cube', 'Zauberwürfel', 'Solved, or the stickers moved? Be honest.', 'Gelöst oder die Aufkleber umgeklebt? Sei ehrlich.'],
  ['He-Man figures', '💪', 0, 1982, 1992, 'He-Man and Skeletor', 'He-Man und Skeletor', 'The fate of the universe was decided on the rug.', 'Auf dem Teppich ging es um das ganze Universum.'],
  ['Game Boy', '🎮', 0, 1990, 2003, 'Game Boy', 'Game Boy', 'Under the blanket, by flashlight, until the batteries died.', 'Unter der Decke mit Taschenlampe, bis die Batterien leer waren.'],
  ['Tamagotchi', '🥚', 0, 1997, 2006, 'Tamagotchi', 'Tamagotchi', 'It beeped in class. It always beeped in class.', 'Es piepste im Unterricht. Immer im Unterricht.'],
  ['Pokémon cards', '🃏', 0, 1999, 2100, 'Pokémon cards', 'Pokémon-Karten', 'The stock exchange of the school yard.', 'Die Börse auf dem Schulhof.'],
  ['Kinder Surprise figures', '🥚', 0, 1974, 2100, 'Surprise eggs', 'Überraschungseier', 'Shaken at the shelf to hear what was inside.', 'Am Regal geschüttelt, um zu hören, was drin ist.'],
  ['Ahoj-Brause', '🥤', 0, 1925, 2100, 'Sherbet powder', 'Brausepulver', 'Straight out of the hand, without water.', 'Direkt aus der Hand, ganz ohne Wasser.'],
  ['Mixed bag', '🍬', 0, 1950, 2100, 'A bag of mixed sweets', 'Gemischte Tüte', 'One mark, and five minutes to choose.', 'Eine Mark und fünf Minuten Bedenkzeit.'],
  ['Capri-Sun', '🧃', 0, 1969, 2100, 'Capri-Sun', 'Capri-Sonne', 'The straw never went in at the first try.', 'Der Strohhalm ging nie beim ersten Mal rein.'],
  ['Scout school bag', '🎒', 0, 1975, 2100, 'School bag', 'Schulranzen', 'Bigger than oneself, with an old banana at the bottom.', 'Größer als man selbst, unten drin eine alte Banane.'],
  ['Television', '📺', 0, 1955, 1995, 'Tube TV', 'Röhrenfernseher', 'A slap on the side, and the picture was back.', 'Ein Klaps an die Seite, und das Bild war wieder da.'],
  ['At the playground', '🛝', 0, 1950, 2100, 'Playground', 'Spielplatz', 'The slide was red-hot in summer. We went anyway.', 'Die Rutsche war im Sommer glühend heiß. Egal.'],
  ['Chopper bike', '🚲', 0, 1968, 1985, 'Chopper bike', 'Bonanzarad', 'With a foxtail at the back, or it didn’t count.', 'Nur echt mit Fuchsschwanz hinten dran.'],

  ['Walkman', '🎧', 1, 1980, 1999, 'Walkman', 'Walkman', 'The whole world had a soundtrack now.', 'Ab da hatte die ganze Welt einen Soundtrack.'],
  ['Making mixtapes', '📼', 1, 1972, 2002, 'Mixtape', 'Mixtape', 'Recorded off the radio, with the host talking over it.', 'Aus dem Radio aufgenommen, und der Moderator quatscht rein.'],
  ['Discman', '💿', 1, 1988, 2006, 'Discman', 'Discman', 'Walk carefully, or it skips.', 'Vorsichtig laufen, sonst springt er.'],
  ['Boombox', '📻', 1, 1978, 1998, 'Boombox', 'Ghettoblaster', 'Eight batteries, one whole neighborhood.', 'Acht Batterien, ein ganzes Viertel beschallt.'],
  ['Nokia 3310', '📱', 1, 1999, 2006, 'First cell phone', 'Das erste Handy', 'Snake, 160 characters, and a battery for a week.', 'Snake, 160 Zeichen und Akku für eine Woche.'],
  ['PlayStation', '🕹️', 1, 1995, 2100, 'PlayStation', 'PlayStation', '“Just one more round,” at two in the morning.', '„Nur noch eine Runde“, nachts um zwei.'],
  ['NES / Super Nintendo', '🍄', 1, 1986, 1998, 'Nintendo', 'Nintendo', 'Blow into the cartridge. It helped. It really did.', 'Ins Modul pusten. Das hat geholfen. Wirklich.'],
  ['Commodore 64', '💾', 1, 1982, 1994, 'Commodore 64', 'C64', 'Loading took as long as supper.', 'Das Laden dauerte so lang wie das Abendessen.'],
  ['LAN parties', '🖥️', 1, 1995, 2010, 'The old PC', 'Der alte PC', 'Carried to the LAN party, tower, tube monitor and all.', 'Zur LAN-Party geschleppt, samt Röhrenmonitor.'],
  ['ICQ', '🌼', 1, 1997, 2010, 'ICQ', 'ICQ', 'Uh-oh! Is she online?', 'Ah-oh! Ist sie online?'],
  ['Internet modem', '📡', 1, 1994, 2004, 'Modem', 'Modem', 'Beeping, hissing, and then Mom needed the phone.', 'Piepen, Rauschen, und dann wollte Mama telefonieren.'],
  ['Chucks', '👟', 1, 1960, 2100, 'Chucks', 'Chucks', 'The more worn out, the better.', 'Je kaputter, desto besser.'],
  ['At the disco', '🪩', 1, 1970, 2100, 'Disco', 'Disco', 'Three hours at the edge, one slow song on the floor.', 'Drei Stunden am Rand, ein langsames Lied auf der Tanzfläche.'],
  ['Video rental store', '📼', 1, 1982, 2010, 'Video store', 'Videothek', 'An hour of choosing for an hour and a half of film.', 'Eine Stunde aussuchen für anderthalb Stunden Film.'],
  ['A moped or motorbike', '🛵', 1, 1955, 2100, 'Moped', 'Mofa', 'Officially 25. Officially.', 'Offiziell 25. Offiziell.'],
  ['Landline phone', '☎️', 1, 1950, 1998, 'Phone in the hallway', 'Telefon im Flur', 'The cord was never long enough for secrets.', 'Für Geheimnisse war das Kabel immer zu kurz.'],
  ['MP3 player', '🎵', 1, 2000, 2010, 'MP3 player', 'MP3-Player', 'Ten songs on it, and all of them good.', 'Zehn Lieder drauf, und alle waren gut.'],

  ['VW Golf', '🚗', 2, 1976, 2100, 'The first car', 'Das erste Auto', 'Rust, a cassette deck, freedom.', 'Rost, Kassettendeck, Freiheit.'],
  ['Camping', '⛺', 2, 1950, 2100, 'Vacation with friends', 'Urlaub mit Freunden', 'The tent leaked. Best vacation ever.', 'Das Zelt war undicht. Bester Urlaub überhaupt.'],
  ['A laptop', '💻', 2, 1998, 2100, 'The first laptop', 'Der erste Laptop', 'Now work could come along everywhere. Hooray.', 'Ab jetzt konnte die Arbeit überall mit hin. Hurra.'],
  ['Motorola Razr', '📲', 2, 2004, 2009, 'Flip phone', 'Klapphandy', 'Nothing ended a call better than snapping it shut.', 'Nichts beendet ein Gespräch schöner als Zuklappen.'],
  ['Smartphone', '🤳', 2, 2009, 2100, 'Smartphone', 'Smartphone', 'Since then nobody has been lost, or bored.', 'Seitdem hat sich keiner mehr verlaufen oder gelangweilt.'],
  ['Pizza', '🍕', 2, 1975, 2100, 'Pizza on the floor', 'Pizza auf dem Boden', 'First own home: no table, but a pizza.', 'Erste eigene Wohnung: kein Tisch, aber Pizza.'],
  ['Döner / kebab', '🥙', 2, 1980, 2100, 'Kebab at four a.m.', 'Döner um vier Uhr früh', 'With everything. And hot, please.', 'Mit allem. Und scharf.'],
  ['DVD player', '📀', 2, 1999, 2014, 'DVD player', 'DVD-Player', 'At last no rewinding.', 'Endlich nie wieder zurückspulen.'],
  ['Mowing lawns', '🌱', 2, 1955, 2100, 'Mowing the lawn', 'Rasen mähen', 'One day one notices one enjoys it.', 'Irgendwann merkt man, dass man das gern macht.'],
  ['Wi-Fi', '📶', 2, 2003, 2100, 'Wi-Fi router', 'WLAN-Router', 'Have you tried turning it off and on again?', 'Schon mal aus- und wieder eingeschaltet?'],
  ['Italy', '🏛️', 2, 1955, 2100, 'First trip on one’s own', 'Die erste eigene Reise', 'A map, little money, no plan.', 'Landkarte, wenig Geld, kein Plan.'],
  ['Fridge', '🧊', 2, 1955, 2100, 'One’s own fridge', 'Der eigene Kühlschrank', 'Mustard, a beer and a light bulb.', 'Senf, ein Bier und eine Glühbirne.'],
];

export interface WayThing { pic: string; emoji: string; stage: Stage; name: string; line: string }
const de = LANG === 'de';
const ALL = ROWS.map(([pic, emoji, stage, from, to, nameEn, nameDe, lineEn, lineDe]) => ({ pic, emoji, stage, from, to, name: de ? nameDe : nameEn, line: de ? lineDe : lineEn }));
const AGES: [number, number][] = [[4, 11], [12, 18], [18, 38]];

let lately: string[] = [];
/** One by chance for that stage of life, from the visitor's own years where they are known. */
export function wayThing(stage: Stage, birthYear: number | null): WayThing {
  const own = ALL.filter((t) => t.stage === stage);
  const [a, b] = AGES[stage];
  const fitting = birthYear ? own.filter((t) => t.from <= birthYear + b && t.to >= birthYear + a) : own;
  const pool = fitting.length > 3 ? fitting : own;
  const fresh = pool.filter((t) => !lately.includes(t.pic));
  const list = fresh.length ? fresh : pool;
  const one = list[Math.floor(Math.random() * list.length)];
  lately = [...lately, one.pic].slice(-16);
  return one;
}

// What mattered to one can be kept (Marco, 2027-01-02: "Wenn auf dem Weg ein Symbol
// erscheint, dass für mich von Bedeutung war (hier ICQ) soll man das auch speichern
// können"). It goes into the memory book like every other memory.
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ID = 'way-';
export const wayMemoryId = (t: WayThing) => ID + slug(t.pic);
/** The thing a memory is about, or null if it did not come from the way. */
export const thingOfMemory = (id: string): WayThing | null => (id.startsWith(ID) ? ALL.find((t) => ID + slug(t.pic) === id) ?? null : null);
const plainAnswer = () => tr('It mattered to me.', 'War mir wichtig.');
/** What the visitor wrote to it; nothing if it was only kept. */
export const wayNote = (m: CapturedMemory) => (['It mattered to me.', 'War mir wichtig.'].includes(m.answer) ? '' : m.answer);
export function wayMemory(t: WayThing, note: string, birthYear: number | null, before?: CapturedMemory): CapturedMemory {
  const row = ALL.find((r) => r.pic === t.pic)!;
  const [a, b] = AGES[t.stage];
  // The middle of that age, but not before the thing was there.
  const year = Math.min(new Date().getFullYear(), Math.max(row.from, birthYear ? birthYear + Math.round((a + b) / 2) : Math.min(row.to, 1995)));
  return {
    id: wayMemoryId(t), kind: 'note', term: `${t.emoji} ${t.name}`, prompt: tr('Found on the way to the S’Kneiple', 'Gefunden auf dem Weg zum S’Kneiple'),
    answer: note.trim() || plainAnswer(), decade: String(Math.min(2020, Math.max(1950, Math.floor(year / 10) * 10))), createdAt: before?.createdAt ?? Date.now(),
  };
}
