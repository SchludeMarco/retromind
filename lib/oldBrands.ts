import { PLATFORMS } from '../gaming/data/platforms';
import { tr } from './i18n';

// The notice on the wall of the hobby room (Marco, 2026-12-27: "Eine
// Aushängeliste mit den Marken von damals, beziehungsweise auch Games oder
// sonst irgendwas … einen Zettel … auf dem alle Marken und Produkte und so
// weiter vermerkt sind von damals"). The posters over the counter lead here
// too; they themselves show made-up brands (scripts/stube-hobby.py).

export interface OldBrand {
  icon: string;
  name: string;
  years: string;
  text: string;
  /** A freely licensed photo on Wikimedia Commons; license and author are read there and shown with it. */
  photo?: string;
}

export const OLD_BRANDS: OldBrand[] = [
  { icon: '💾', name: 'Commodore', photo: 'Commodore-64-Computer-FL.jpg', years: '1982 · 1994', text: tr('The C64 came out in 1982 and stood in countless children’s rooms, then came the Amiga. In 1994 the company was bankrupt.', 'Der C64 kam 1982 heraus und stand in unzähligen Kinderzimmern, danach kam der Amiga. 1994 war die Firma pleite.') },
  { icon: '🕹️', name: 'Atari', photo: 'Atari-2600-Wood-4Sw-Set.jpg', years: '1972', text: tr('Founded in 1972, and Pong made it famous. After the video game crash of 1983 the company was split up; the name lives on.', '1972 gegründet und mit Pong berühmt geworden. Nach dem Videospiel-Crash von 1983 wurde die Firma aufgeteilt, den Namen gibt es noch.') },
  { icon: '🌀', name: 'Sega', photo: 'Dreamcast-Console-Set.jpg', years: '2001', text: tr('Mega Drive, Saturn, Dreamcast: in 2001 Sega stopped making consoles. Since then Sonic runs on those of the others.', 'Mega Drive, Saturn, Dreamcast: 2001 hörte Sega mit eigenen Konsolen auf. Seitdem rennt Sonic auf denen der anderen.') },
  { icon: '📦', name: 'Quelle', photo: 'Versandhaus Quelle GmbH 001.JPG', years: '1927 – 2009', text: tr('The thick catalog from Fürth was where wish lists began. Insolvent in 2009.', 'Im dicken Katalog aus Fürth fingen die Wunschzettel an. 2009 kam die Insolvenz.') },
  { icon: '🛍️', name: 'Neckermann', photo: 'Neckermann frankfurt.jpg', years: '1950 – 2012', text: tr('“Neckermann makes it possible”, from radios to vacations. The mail-order house closed in 2012.', '„Neckermann macht’s möglich“, vom Radio bis zum Urlaub. 2012 war Schluss mit dem Versandhaus.') },
  { icon: '🍫', name: 'Raider', photo: 'Raider-1991-denis-apel-cc.jpg', years: '1991', text: tr('In Germany the bar with the two sticks was called Raider until 1991. Since then it is Twix.', 'Bis 1991 hieß der Riegel mit den zwei Stangen bei uns Raider. Seitdem heißt er Twix.') },
  { icon: '📱', name: 'Nokia', photo: 'Nokia 3310 grey all sides.jpg', years: '2000', text: tr('The 3310 from 2000, with Snake II and a battery that lasted for days. In 2014 the phone business went to Microsoft.', 'Das 3310 von 2000, mit Snake II und einem Akku für Tage. 2014 ging die Handysparte an Microsoft.') },
  { icon: '💬', name: 'ICQ', photo: 'Logo ICQ.svg', years: '1996 – 2024', text: tr('“Uh-oh!” One knew one’s number by heart. The messenger was switched off in June 2024.', '„Ah-oh!“ Die eigene Nummer konnte man auswendig. Im Juni 2024 wurde der Messenger abgeschaltet.') },
  { icon: '📷', name: 'Polaroid', photo: 'Polaroid sx 70 - foto di Augusto De Luca (2).jpg', years: '1948', text: tr('Pictures to shake since 1948, bankrupt in 2001. Fans saved the film, and today there are new Polaroid cameras again.', 'Seit 1948 Bilder zum Wedeln, 2001 pleite. Fans retteten den Film, und heute gibt es wieder neue Polaroid-Kameras.') },
  { icon: '📻', name: 'Grundig', photo: 'Grundig RF 420.jpg', years: '2003', text: tr('Radios, tape recorders and TVs from Fürth. Insolvent in 2003; the name is on devices to this day.', 'Radios, Tonbandgeräte und Fernseher aus Fürth. 2003 insolvent, der Name steht bis heute auf Geräten.') },
  { icon: '📺', name: 'Telefunken', photo: 'Old Telefunken television set, pic1.JPG', years: '1903', text: tr('Founded in 1903. Walter Bruch developed the PAL color system there; color TV started in West Germany in 1967.', '1903 gegründet. Walter Bruch entwickelte dort das Farbsystem PAL, 1967 startete das Farbfernsehen in der Bundesrepublik.') },
  { icon: '✈️', name: 'Pan Am', photo: 'Pan Am Boeing 747 at Zurich Airport in May 1985.jpg', years: '1927 – 1991', text: tr('The blue globe stood for the big wide world. The airline stopped flying in December 1991.', 'Die blaue Weltkugel stand für die große weite Welt. Im Dezember 1991 stellte die Fluglinie den Betrieb ein.') },
];

/** The other pages of the notice: what, when, and a word on it. */
export interface OldThing {
  name: string;
  year: string;
  text?: string;
  /** Free photo on Wikimedia Commons, as with the brands. */
  photo?: string;
  /** Games: English Wikipedia article whose picture is the cover (gaming/lib/covers.ts). */
  cover?: string;
}
export interface NoticePage { id: string; icon: string; title: string; things: OldThing[] }
const t = (name: string, year: string, en?: string, de?: string): OldThing => ({ name, year, text: en && de ? tr(en, de) : undefined });

// Marco, 2026-12-29: "Allgemein sollte das für alle Marken, Konsolen und
// whatever, für alles einfach gelten". Each file picked by hand: looked up by
// name alone, "Center Shock" brings a singer's album. Without an entry there
// is no fitting free picture (yet).
const PHOTOS: Record<string, string> = {
  Tetris: 'Game Boy with Tetris cartridge.jpg',
  Barbie: 'Barbie Doll Display at Barbie Expo Les Cours Mont-Royal.jpg',
  'Bobby Car': 'Blaues Bobbycar mit Spiegelung in einer Pfütze 2025-07-27 (resized).jpg',
  Playmobil: 'MfKF-SPWz-Spielfiguren-IMG 9340.jpg',
  Monchhichi: 'Kiki-Musee-du-Jouet-Moirans39-byRundvald.jpg',
  Yps: 'YPS-Logo-2012-1024x732.png',
  'Rubik’s Cube': 'Rubiks cube solved.jpg',
  'Masters of the Universe': 'Skeletor and He-Man.jpg',
  Diddl: 'Projet 362 - 179 365 (12724528053).jpg',
  Tamagotchi: 'Tamagotchi 0124 ubt.jpeg',
  Pokémon: 'International Pokémon logo.svg',
  Furby: 'Furby brand logo.svg',
  Beyblade: 'Beyblade tournament.JPG',
  'Ahoj-Brause': 'Ahoj-Brause Waldmeister.jpg',
  'Afri-Cola': 'Afri im Supermarkt .jpg',
  'Capri-Sonne': 'Capri Sun pouch standing.jpg',
  Raider: 'Raider-1991-denis-apel-cc.jpg',
  'Tri Top': 'TRi TOP Logo.png',
  'Hubba Bubba': 'Hubba Bubba historisch logo.svg',
  Leckmuscheln: 'Schleckmuscheln - multi-colored.jpg',
  Esspapier: 'Obleas 0.jpg',
  VHS: 'TDK VHS cassette tape 20121220.jpg',
  Walkman: 'Original Sony Walkman TPS-L2.JPG',
  C64: 'Commodore-64-Computer-FL.jpg',
  'CD-Player': 'CDP101a.jpg',
  Ghettoblaster: 'Sharp GF-9494 (22W) Ghetto Blaster (edited).jpg',
  Discman: 'Sony Discman D-145 face 20160921b.jpg',
  'Game Boy': 'Game-Boy-FL.jpg',
  MiniDisc: 'TDK MiniDisc and AA-battery 200703.jpg',
  'Windows 95': 'Disquetes y CD-ROM de instalacion de Windows 95.jpg',
  Modem: 'Analogue modem - acoustic coupler.jpg',
  'Nokia 3210': 'Nokia 3210 3.jpg',
  iPod: 'IPod family.png',
  'Dalli Dalli': 'Hans Rosenthal und Monika Sundermann Dalli-Dalli.jpg',
  disco: 'Disco sendung logo.svg',
  'Wetten, dass..?': 'Wetten dass Logo.jpg',
  'Knight Rider': 'KITT at Universal Studios, with Knight Rider sign in the background.jpg',
  'The A-Team': "Aankomst ' The A-Team' op Circuit Zandvoort, tv-serie 1984 - 15.jpg",
  ALF: 'Alf.svg',
  MacGyver: 'Richard-dean-anderson-c1985.jpg',
  Baywatch: 'Baywatch-logo.svg',
};
/** Where the article is not simply called like the game. */
const COVERS: Record<string, string> = {
  'Donkey Kong': 'Donkey Kong (1981 video game)',
  'Monkey Island': 'The Secret of Monkey Island',
  'Sonic the Hedgehog': 'Sonic the Hedgehog (1991 video game)',
  Doom: 'Doom (1993 video game)',
  'Tomb Raider': 'Tomb Raider (1996 video game)',
  'GoldenEye 007': 'GoldenEye 007 (1997 video game)',
  'Half-Life': 'Half-Life (video game)',
  'The Sims': 'The Sims (video game)',
  SSX: 'SSX (2000 video game)',
  Burnout: 'Burnout (video game)',
  Gothic: 'Gothic (video game)',
};

const LIST: NoticePage[] = [
  {
    id: 'consoles', icon: '🕹️', title: tr('Consoles', 'Konsolen'),
    // The machines of the Gaming edition's shelf, up to the Wii.
    things: PLATFORMS.filter((p) => p.from <= 2006 && p.id !== 'Windows')
      .sort((a, b) => a.from - b.from)
      .map((p) => ({ name: p.id, year: String(p.from), photo: p.photo })),
  },
  {
    id: 'games', icon: '🎮', title: 'Games',
    things: [
      t('Pong', '1972', 'Two bars, one ball', 'Zwei Balken, ein Ball'),
      t('Space Invaders', '1978'),
      t('Pac-Man', '1980'),
      t('Donkey Kong', '1981'),
      t('Tetris', '1984', 'The blocks still fell in your sleep', 'Die Steine fielen noch im Schlaf'),
      t('Super Mario Bros.', '1985'),
      t('Monkey Island', '1990', 'With the insult sword fight', 'Mit dem Beleidigungs-Duell'),
      t('Sonic the Hedgehog', '1991'),
      t('Street Fighter II', '1991'),
      t('Doom', '1993'),
      t('The Need for Speed', '1994'),
      t('Tomb Raider', '1996'),
      t('GoldenEye 007', '1997', 'Four players, one screen', 'Vier Leute, ein Bildschirm'),
      t('Half-Life', '1998'),
      t('Moorhuhn', '1999', 'Nobody worked in the office any more', 'Im Büro hat keiner mehr gearbeitet'),
      t('The Sims', '2000'),
      t('SSX', '2000', 'EA Sports BIG!', 'EA Sports BIG!'),
      t('NBA Street', '2001'),
      t('Burnout', '2001'),
      t('Gothic', '2001'),
      t('Need for Speed: Underground', '2003', 'Neon under the car was a must', 'Unterbodenlicht war Pflicht'),
    ],
  },
  {
    id: 'toys', icon: '🧸', title: tr('Toys', 'Spielzeug'),
    things: [
      t('Barbie', '1959'),
      t('Bobby Car', '1972', 'One heard it three streets away', 'Hörte man drei Straßen weiter'),
      t('Playmobil', '1974'),
      t('Monchhichi', '1974'),
      t('Yps', '1975', 'The magazine with the gimmick, sea monkeys included', 'Das Heft mit dem Gimmick, Urzeitkrebse inklusive'),
      t('Rubik’s Cube', '1980', 'Or one simply peeled off the stickers', 'Oder man hat die Aufkleber umgeklebt'),
      t('Masters of the Universe', '1982'),
      t('Diddl', '1990', 'Sheets to swap in the schoolyard', 'Blätter tauschen auf dem Schulhof'),
      t('Tamagotchi', '1996', 'It beeped in the middle of class', 'Hat mitten im Unterricht gepiept'),
      t('Pokémon', '1996'),
      t('Furby', '1998', 'And at night it talked by itself', 'Und nachts fing er von allein an zu reden'),
      t('Beyblade', '1999'),
    ],
  },
  {
    id: 'sweets', icon: '🍬', title: tr('Snacks', 'Naschen'),
    things: [
      t('Ahoj-Brause', '1925', 'Straight from the hand', 'Direkt von der Hand geschleckt'),
      t('Afri-Cola', '1931'),
      t('Capri-Sonne', '1969', 'The straw never went in the first time', 'Der Halm ging nie beim ersten Mal rein'),
      t('Raider', '', 'Today: Twix', 'Heute: Twix'),
      t('Brauner Bär', '', 'Ice cream with a caramel core', 'Eis mit Karamellkern'),
      t('Dolomiti', '', 'Ice cream like a mountain in three colors', 'Eis wie ein Berg in drei Farben'),
      t('Tri Top', '', 'Syrup, much too strong or much too thin', 'Sirup, viel zu stark oder viel zu dünn'),
      t('Hubba Bubba', '', 'The bigger the bubble, the better', 'Je größer die Blase, desto besser'),
      t('Center Shock', '', 'The sour face came for free', 'Das Gesicht dazu gab es gratis'),
      t('Leckmuscheln', '', 'Candy in a real shell', 'Bonbon in der echten Muschel'),
      t('Esspapier', '', 'Tasted of nothing, always eaten', 'Schmeckte nach nichts, war immer weg'),
    ],
  },
  {
    id: 'tech', icon: '📼', title: tr('Tech', 'Technik'),
    things: [
      t(tr('VHS cassette', 'VHS-Kassette'), '1976', 'Be kind, rewind', 'Bitte zurückspulen'),
      t('Walkman', '1979', 'With a pencil for tape salad', 'Mit Bleistift gegen Bandsalat'),
      t('C64', '1982', 'LOAD "*",8,1', 'LOAD "*",8,1'),
      t(tr('CD player', 'CD-Player'), '1982'),
      t(tr('Ghetto blaster', 'Ghettoblaster'), '', 'Ate six big batteries a day', 'Fraß sechs dicke Batterien am Tag'),
      t('Discman', '1984', 'One wrong step and it skipped', 'Ein falscher Schritt, und er sprang'),
      t('Game Boy', '1989'),
      t('MiniDisc', '1992'),
      t('Windows 95', '1995'),
      t(tr('Dial-up modem', 'Modem'), '', 'Beep, crackle, hiss, and nobody could phone', 'Piep, krrr, rausch, und keiner konnte telefonieren'),
      t('Nokia 3210', '1999'),
      t('iPod', '2001'),
    ],
  },
  {
    id: 'tv', icon: '📺', title: tr('TV', 'Fernsehen'),
    things: [
      t('Dalli Dalli', '1971', '“That was tops!”', '„Das war spitze!“'),
      t('disco', '1971', 'Lights out, spot on!', 'Licht aus, Spot an!'),
      t('Wetten, dass..?', '1981'),
      t('Knight Rider', '1982'),
      t('Formel Eins', '1983', 'Music videos before there was music TV here', 'Musikvideos, bevor es hier Musikfernsehen gab'),
      t('The A-Team', '1983'),
      t('ALF', '1986', 'Zero problemo', 'Null Problemo'),
      t('MacGyver', '1985'),
      t('Glücksrad', '1988', 'I’d like to buy an E', 'Ich kaufe ein E'),
      t('Baywatch', '1989'),
      t('VIVA', '1993'),
      t('Bravo TV', '1993'),
    ],
  },
];

// Names that change with the language, to their key in PHOTOS.
const PHOTO_KEY: Record<string, string> = {
  [tr('VHS cassette', 'VHS-Kassette')]: 'VHS',
  [tr('CD player', 'CD-Player')]: 'CD-Player',
  [tr('Ghetto blaster', 'Ghettoblaster')]: 'Ghettoblaster',
  [tr('Dial-up modem', 'Modem')]: 'Modem',
};

export const NOTICE: NoticePage[] = LIST.map((page) => ({
  ...page,
  things: page.things.map((x) =>
    page.id === 'games' && !PHOTOS[x.name] ? { ...x, cover: COVERS[x.name] ?? x.name } : { ...x, photo: x.photo ?? PHOTOS[PHOTO_KEY[x.name] ?? x.name] }
  ),
}));
