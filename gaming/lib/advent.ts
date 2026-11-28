import { tr } from '../../lib/i18n';
import type { Prize } from './quests';

// The advent calendar of the hall (Marco, 2026-11-28: "Da jetzt bald der
// 1. Dezember ist … braucht die App natürlich auch einen Adventskalender und
// jeden Tag ein neues Geschenk. Man sollte jeden Tag abends darüber informiert
// werden … Am 24. kann man ein großes Türchen öffnen und bekommt da ein großes
// Geschenk!"; later the same day: "every day should have something special and
// unexpected behind the door, especially on the 24th!"). 24 doors from
// December 1; a door opens on its day or any day after, until January 6.
// Behind each one a different surprise: something to catch, find or answer,
// a present only the calendar gives, a joker against the boss, a Christmas
// card, and on the 24th a Christmas show with the big present. The evening
// reminder comes from api/_push.js (topic "advent").

export type AdventView = 'catalog' | 'chill' | 'quests' | 'legends';

export type AdventGift = {
  icon: string;
  title: () => string;
  text: () => string;
} & (
  | { kind: 'prize'; prize: string }
  /** A present hidden somewhere in one area of the hall today. */
  | { kind: 'hunt'; view: AdventView; coins: number }
  /** Things fall from the sky for 15 seconds: tap to catch. */
  | { kind: 'rain'; item: string; value: number }
  | { kind: 'quiz'; question: () => string; options: () => string[]; answer: number; fact: () => string; coins: number }
  /** One free continue against the boss of the day. */
  | { kind: 'joker' }
  /** A Christmas card with the player's initials. */
  | { kind: 'card' }
  /** Door 24: the Christmas show and the big present. */
  | { kind: 'big'; coins: number; prizes: string[] }
);

/** Things only the calendar gives; they work like prize counter prizes once owned. */
export const ADVENT_PRIZES: Prize[] = [
  { id: 'lights', kind: 'effect', label: tr('FAIRY LIGHTS', 'LICHTERKETTE'), text: tr('A blinking string of lights along the top of the hall.', 'Eine blinkende Lichterkette oben über der Halle.'), price: 0 },
  { id: 'snow', kind: 'effect', label: tr('SNOWFALL', 'SCHNEEFALL'), text: tr('Snow falls gently over the whole hall.', 'Über der ganzen Halle rieselt leise der Schnee.'), price: 0 },
  { id: 'deck', kind: 'track', label: 'DECK THE HALLS', text: tr('Hall music: Deck the Halls on the sound chip.', 'Hallenmusik: Deck the Halls auf dem Soundchip.'), price: 0 },
  { id: 'gingerbread', kind: 'palette', label: tr('GINGERBREAD', 'LEBKUCHEN'), text: tr('A design in gingerbread brown with white icing.', 'Design in Lebkuchenbraun mit weißem Zuckerguss.'), price: 0 },
  { id: 'xmas', kind: 'track', label: 'JINGLE BELLS', text: tr('Hall music: Jingle Bells on the sound chip.', 'Hallenmusik: Jingle Bells auf dem Soundchip.'), price: 0 },
  { id: 'bosshat', kind: 'effect', label: tr('BOSS IN A SANTA HAT', 'BOSS MIT MÜTZE'), text: tr('Every boss of the day wears a Santa hat.', 'Jeder Endgegner des Tages trägt eine Weihnachtsmütze.'), price: 0 },
  { id: 'bells', kind: 'effect', label: tr('SLEIGH BELL COINS', 'GLÖCKCHEN-COINS'), text: tr('Every coin rings like a sleigh bell.', 'Jeder Coin klingelt wie ein Schlittenglöckchen.'), price: 0 },
  { id: 'xmasdesign', kind: 'palette', label: tr('CHRISTMAS', 'WEIHNACHTEN'), text: tr('A design in pine green, Christmas red and gold.', 'Design in Tannengrün, Weihnachtsrot und Gold.'), price: 0 },
  { id: 'sleigh', kind: 'effect', label: tr('SANTA’S SLEIGH', 'RENTIERSCHLITTEN'), text: tr('Now and then Santa’s sleigh flies across the hall.', 'Ab und zu fliegt der Rentierschlitten durch die Halle.'), price: 0 },
  { id: 'santa', kind: 'effect', label: tr('SANTA HAT', 'WEIHNACHTSMÜTZE'), text: tr('A Santa hat on the arcade logo and a golden star at your coins.', 'Eine Weihnachtsmütze auf dem Spielhallen-Logo und ein goldener Stern bei deinen Coins.'), price: 0 },
  { id: 'goldsnow', kind: 'effect', label: tr('GOLDEN SNOW', 'GOLDENER SCHNEE'), text: tr('Golden snow sparkles over the hall: the Christmas present of the 24th.', 'Goldener Schnee glitzert über der Halle: das Geschenk vom 24.'), price: 0 },
];

const prize = (prize: string, icon: string, en: [string, string], de: [string, string]): AdventGift => ({
  kind: 'prize',
  prize,
  icon,
  title: () => tr(en[0], de[0]),
  text: () => tr(en[1], de[1]),
});
const hunt = (view: AdventView, coins: number, where: [string, string]): AdventGift => ({
  kind: 'hunt',
  view,
  coins,
  icon: '🔍',
  title: () => tr('A PRESENT HAS GONE MISSING!', 'EIN GESCHENK IST VERSCHWUNDEN!'),
  text: () =>
    tr(
      `An elf dropped a present somewhere ${where[0]}. Find it and tap it: ${coins} coins inside!`,
      `Ein Wichtel hat irgendwo ${where[1]} ein Geschenk verloren. Finde es und tipp es an: ${coins} Coins stecken drin!`
    ),
});
const rain = (item: string, value: number, en: [string, string], de: [string, string]): AdventGift => ({
  kind: 'rain',
  item,
  value,
  icon: item,
  title: () => tr(en[0], de[0]),
  text: () => tr(en[1], de[1]),
});
const joker: AdventGift = {
  kind: 'joker',
  icon: '🃏',
  title: () => tr('A JOKER AGAINST THE BOSS', 'EIN JOKER GEGEN DEN BOSS'),
  text: () =>
    tr(
      'Out of hearts against the boss of the day? Your joker gives you all hearts back for free, once. It waits until you need it.',
      'Keine Herzen mehr gegen den Endgegner? Dein Joker gibt dir einmal alle Herzen gratis zurück. Er wartet, bis du ihn brauchst.'
    ),
};

/** Door 1 … 24. */
export const ADVENT_GIFTS: AdventGift[] = [
  /* 1 */ prize('lights', '✨', ['FAIRY LIGHTS FOR THE HALL', 'The season starts: a string of lights now blinks along the top of the hall.'], ['LICHTERKETTE FÜR DIE HALLE', 'Die Adventszeit beginnt: Oben über der Halle blinkt jetzt eine Lichterkette.']),
  /* 2 */ hunt('catalog', 30, ['in the catalog', 'im Katalog']),
  /* 3 */ rain('🪙', 1, ['COIN SHOWER!', 'Coins are falling from the sky for 15 seconds. Catch as many as you can!'], ['MÜNZREGEN!', '15 Sekunden lang regnet es Coins. Fang so viele, wie du kannst!']),
  /* 4 */ prize('deck', '🎵', ['DECK THE HALLS', 'New hall music: Deck the Halls on the sound chip. Fa la la la la!'], ['DECK THE HALLS', 'Neue Hallenmusik: Deck the Halls auf dem Soundchip. Fa la la la la!']),
  /* 5 */ joker,
  /* 6 */ prize('snow', '❄️', ['ST. NICHOLAS BRINGS SNOW', 'Snow now falls gently over the whole hall.'], ['DER NIKOLAUS BRINGT SCHNEE', 'Über der ganzen Halle rieselt jetzt leise der Schnee.']),
  /* 7 */ {
    kind: 'quiz',
    icon: '❓',
    coins: 30,
    title: () => tr('CHRISTMAS QUIZ', 'WEIHNACHTS-QUIZ'),
    text: () => tr('One question, three answers, 30 coins for the right one.', 'Eine Frage, drei Antworten, 30 Coins für die richtige.'),
    question: () => tr('Which song was the first ever played in space, in December 1965?', 'Welches Lied wurde im Dezember 1965 als erstes im Weltall gespielt?'),
    options: () => ['Jingle Bells', tr('Silent Night', 'Stille Nacht'), 'White Christmas'],
    answer: 0,
    fact: () =>
      tr(
        'On December 16, 1965 the Gemini 6 astronauts “reported a UFO in a red suit”, then played Jingle Bells on a harmonica and little bells they had smuggled aboard.',
        'Am 16. Dezember 1965 meldeten die Astronauten von Gemini 6 „ein UFO im roten Anzug“ und spielten dann Jingle Bells auf einer Mundharmonika und Glöckchen, die sie an Bord geschmuggelt hatten.'
      ),
  },
  /* 8 */ prize('gingerbread', '🍪', ['GINGERBREAD DESIGN', 'The whole hall in gingerbread brown with white icing. Smells good!'], ['LEBKUCHEN-DESIGN', 'Die ganze Halle in Lebkuchenbraun mit weißem Zuckerguss. Riecht gut!']),
  /* 9 */ hunt('chill', 35, ['under “Play”', 'unter „Zocken“']),
  /* 10 */ rain('⭐', 2, ['SHOOTING STARS!', 'Shooting stars for 15 seconds: each one you catch is worth 2 coins.'], ['STERNSCHNUPPEN!', '15 Sekunden Sternschnuppen: Jede, die du fängst, ist 2 Coins wert.']),
  /* 11 */ joker,
  /* 12 */ {
    kind: 'quiz',
    icon: '❓',
    coins: 30,
    title: () => tr('CHRISTMAS QUIZ', 'WEIHNACHTS-QUIZ'),
    text: () => tr('One question, three answers, 30 coins for the right one.', 'Eine Frage, drei Antworten, 30 Coins für die richtige.'),
    question: () => tr('When did the very first PlayStation go on sale in Japan, just in time for Christmas?', 'Wann kam die allererste PlayStation in Japan in den Handel, pünktlich zu Weihnachten?'),
    options: () => [tr('November 1, 1993', '1. November 1993'), tr('December 3, 1994', '3. Dezember 1994'), tr('December 24, 1995', '24. Dezember 1995')],
    answer: 1,
    fact: () => tr('Sony’s PlayStation came out in Japan on December 3, 1994, and in Europe in September 1995.', 'Sonys PlayStation erschien am 3. Dezember 1994 in Japan, in Europa im September 1995.'),
  },
  /* 13 */ prize('xmas', '🔔', ['JINGLE BELLS', 'New hall music: Jingle Bells on the sound chip. Jingle all the way!'], ['JINGLE BELLS', 'Neue Hallenmusik: Jingle Bells auf dem Soundchip. Jingle all the way!']),
  /* 14 */ prize('bosshat', '🎅', ['THE BOSS GETS FESTIVE', 'From now on every boss of the day fights in a Santa hat. Doesn’t make him nicer, though.'], ['DER BOSS WIRD FESTLICH', 'Ab jetzt kämpft jeder Endgegner des Tages mit Weihnachtsmütze. Netter macht ihn das aber nicht.']),
  /* 15 */ hunt('quests', 40, ['at the quests and the prize counter', 'bei den Quests und am Preis-Tresen']),
  /* 16 */ rain('❄️', 1, ['CATCH THE SNOWFLAKES!', 'Snowflakes for 15 seconds: each one you catch melts into a coin.'], ['FANG DIE SCHNEEFLOCKEN!', '15 Sekunden Schneeflocken: Jede, die du fängst, schmilzt zu einem Coin.']),
  /* 17 */ {
    kind: 'quiz',
    icon: '❓',
    coins: 30,
    title: () => tr('CHRISTMAS QUIZ', 'WEIHNACHTS-QUIZ'),
    text: () => tr('One question, three answers, 30 coins for the right one.', 'Eine Frage, drei Antworten, 30 Coins für die richtige.'),
    question: () => tr('Which famous shooter came out on December 10, 1993 and spoiled many a Christmas holiday?', 'Welcher berühmte Shooter erschien am 10. Dezember 1993 und hat so manche Weihnachtsferien verschlungen?'),
    options: () => ['Wolfenstein 3D', 'Doom', 'Quake'],
    answer: 1,
    fact: () => tr('Doom came out on December 10, 1993 as shareware. Its first episode was free to share.', 'Doom erschien am 10. Dezember 1993 als Shareware. Die erste Episode durfte man frei weitergeben.'),
  },
  /* 18 */ prize('bells', '🔔', ['SLEIGH BELL COINS', 'From now on every coin you get rings like a little sleigh bell.'], ['GLÖCKCHEN-COINS', 'Ab jetzt klingelt jeder Coin, den du bekommst, wie ein Schlittenglöckchen.']),
  /* 19 */ joker,
  /* 20 */ prize('xmasdesign', '🎄', ['THE CHRISTMAS DESIGN', 'The whole hall in pine green, Christmas red and gold.'], ['DAS WEIHNACHTS-DESIGN', 'Die ganze Halle in Tannengrün, Weihnachtsrot und Gold.']),
  /* 21 */ prize('sleigh', '🛷', ['SANTA IS ON HIS WAY', 'Now and then Santa’s sleigh flies across the hall. Look up!'], ['DER WEIHNACHTSMANN IST UNTERWEGS', 'Ab und zu fliegt jetzt der Rentierschlitten durch die Halle. Schau nach oben!']),
  /* 22 */ hunt('legends', 50, ['in the legends', 'bei den Legenden']),
  /* 23 */ { kind: 'card', icon: '💌', title: () => tr('A CHRISTMAS CARD FOR YOU', 'EINE WEIHNACHTSKARTE FÜR DICH'), text: () => tr('The arcade wrote you a card.', 'Die Spielhalle hat dir eine Karte geschrieben.') },
  /* 24 */ {
    kind: 'big',
    icon: '🎁',
    coins: 150,
    prizes: ['santa', 'goldsnow'],
    title: () => tr('MERRY CHRISTMAS!', 'FROHE WEIHNACHTEN!'),
    text: () => tr('The big door: the Christmas show, 150 coins, the Santa hat, golden snow and your year in the arcade.', 'Das große Türchen: die Weihnachtsshow, 150 Coins, die Weihnachtsmütze, goldener Schnee und dein Jahr in der Spielhalle.'),
  },
];

/** The order of the doors on the calendar, mixed like on a real one; 24 is the big one at the end. */
export const DOOR_ORDER = [7, 15, 2, 21, 11, 4, 18, 9, 13, 1, 23, 6, 16, 10, 19, 3, 12, 20, 5, 14, 22, 8, 17, 24];

export interface AdventLog {
  /** The year of the December. */
  year: number;
  opened: number[];
  /** Doors whose surprise was already played or found (hunt, rain, quiz): pays once. */
  done?: number[];
}

/**
 * Where the calendar stands today: its year, and up to which door can be
 * opened (24 from Christmas Eve to January 6). null outside the season.
 */
export function adventSeason(now = new Date()): { year: number; upTo: number } | null {
  const m = now.getMonth();
  const d = now.getDate();
  if (m === 11) return { year: now.getFullYear(), upTo: Math.min(d, 24) };
  if (m === 0 && d <= 6) return { year: now.getFullYear() - 1, upTo: 24 };
  return null;
}

/** This season's log (a log from an earlier year starts over). */
export const adventLog = (log: AdventLog | undefined, year: number): AdventLog => (log && log.year === year ? log : { year, opened: [] });

/** The date of a door as YYYY-12-DD (for the server). */
export const doorDay = (year: number, door: number) => `${year}-12-${String(door).padStart(2, '0')}`;

/** Doors with a present hidden in the hall that hasn't been found yet. */
export const openHunts = (log: AdventLog) =>
  log.opened.filter((d) => ADVENT_GIFTS[d - 1].kind === 'hunt' && !(log.done ?? []).includes(d));

/** Where a hidden present sits: the same spot all day, between 10 and 90 percent. */
export const huntSpot = (year: number, door: number) => {
  let h = year * 31 + door * 977;
  const next = () => ((h = (h * 1103515245 + 12345) & 0x7fffffff) % 1000) / 1000;
  return { top: 10 + next() * 80, left: 8 + next() * 78 };
};
