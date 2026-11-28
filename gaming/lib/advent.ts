import { tr } from '../../lib/i18n';
import type { Prize } from './quests';

// The advent calendar of the hall (Marco, 2026-11-28: "Da jetzt bald der
// 1. Dezember ist … braucht die App natürlich auch einen Adventskalender und
// jeden Tag ein neues Geschenk. Man sollte jeden Tag abends darüber informiert
// werden … Am 24. kann man ein großes Türchen öffnen und bekommt da ein großes
// Geschenk!"). 24 doors from December 1; a door opens on its day or any day
// after, until January 6 (missed days can be caught up). Most doors hold
// coins, four hold things only the calendar gives: snowfall on St. Nicholas
// Day, Christmas hall music, a Christmas design, and on the 24th the big
// present. The evening reminder comes from api/_push.js (topic "advent").

export type AdventGift = {
  coins: number;
  /** An exclusive prize (ADVENT_PRIZES) that comes with the door. */
  prize?: string;
  /** What's inside, for the opened door. */
  label: () => string;
  icon: string;
};

/** Things only the calendar gives; they work like prize counter prizes once owned. */
export const ADVENT_PRIZES: Prize[] = [
  { id: 'snow', kind: 'effect', label: tr('SNOWFALL', 'SCHNEEFALL'), text: tr('Snow falls gently over the whole hall.', 'Über der ganzen Halle rieselt leise der Schnee.'), price: 0 },
  { id: 'xmas', kind: 'track', label: tr('JINGLE BELLS', 'JINGLE BELLS'), text: tr('Hall music: Jingle Bells on the sound chip.', 'Hallenmusik: Jingle Bells auf dem Soundchip.'), price: 0 },
  { id: 'xmasdesign', kind: 'palette', label: tr('CHRISTMAS', 'WEIHNACHTEN'), text: tr('A design in pine green, Christmas red and gold.', 'Design in Tannengrün, Weihnachtsrot und Gold.'), price: 0 },
  { id: 'santa', kind: 'effect', label: tr('SANTA HAT', 'WEIHNACHTSMÜTZE'), text: tr('A Santa hat on the arcade logo and a golden star at your coins.', 'Eine Weihnachtsmütze auf dem Spielhallen-Logo und ein goldener Stern bei deinen Coins.'), price: 0 },
];

const coins = (n: number, icon: string, de: string, en: string): AdventGift => ({ coins: n, icon, label: () => tr(en, de) });

/** Door 1 … 24. */
export const ADVENT_GIFTS: AdventGift[] = [
  coins(20, '🪙', 'Ein Säckchen voller Coins', 'A little bag of coins'),
  coins(15, '🍪', 'Ein Plätzchen aus Coins', 'A cookie made of coins'),
  coins(15, '🧦', 'Coins im Weihnachtsstrumpf', 'Coins in a Christmas stocking'),
  coins(20, '⭐', 'Ein Sternschnuppen-Bonus', 'A shooting star bonus'),
  coins(15, '🍬', 'Eine Zuckerstange voller Coins', 'A candy cane full of coins'),
  { coins: 10, prize: 'snow', icon: '❄️', label: () => tr('St. Nicholas brings SNOWFALL for the hall', 'Der Nikolaus bringt SCHNEEFALL für die Halle') },
  coins(15, '🔔', 'Ein Glöckchen voller Coins', 'A little bell full of coins'),
  coins(20, '🕯️', 'Coins im Kerzenschein', 'Coins by candlelight'),
  coins(15, '🎈', 'Ein Ballon voller Coins', 'A balloon full of coins'),
  coins(15, '☕', 'Ein Becher heißer Kakao und Coins', 'A mug of hot cocoa and coins'),
  coins(20, '🛷', 'Coins auf dem Schlitten', 'Coins on a sledge'),
  coins(15, '🧤', 'Coins in warmen Handschuhen', 'Coins in warm mittens'),
  { coins: 10, prize: 'xmas', icon: '🎵', label: () => tr('JINGLE BELLS as hall music', 'JINGLE BELLS als Hallenmusik') },
  coins(20, '🎮', 'Ein Extra-Leben aus Coins', 'An extra life made of coins'),
  coins(15, '⛄', 'Ein Schneemann voller Coins', 'A snowman full of coins'),
  coins(15, '🍫', 'Schokotaler aus Coins', 'Chocolate coins'),
  coins(20, '🦌', 'Rudolphs Coin-Lieferung', 'Rudolph’s coin delivery'),
  coins(15, '🌟', 'Ein Strohstern voller Coins', 'A straw star full of coins'),
  coins(20, '📦', 'Ein Päckchen voller Coins', 'A parcel full of coins'),
  { coins: 10, prize: 'xmasdesign', icon: '🎄', label: () => tr('The CHRISTMAS design for the hall', 'Das WEIHNACHTS-Design für die Halle') },
  coins(20, '❄️', 'Eine Schneeflocke aus Coins', 'A snowflake made of coins'),
  coins(25, '🎅', 'Ein Gruß vom Weihnachtsmann', 'Greetings from Santa'),
  coins(25, '🔥', 'Coins vom Kaminfeuer', 'Coins from the fireplace'),
  { coins: 150, prize: 'santa', icon: '🎁', label: () => tr('THE BIG PRESENT: 150 coins and the SANTA HAT', 'DAS GROSSE GESCHENK: 150 Coins und die WEIHNACHTSMÜTZE') },
];

/** The order of the doors on the calendar, mixed like on a real one; 24 is the big one at the end. */
export const DOOR_ORDER = [7, 15, 2, 21, 11, 4, 18, 9, 13, 1, 23, 6, 16, 10, 19, 3, 12, 20, 5, 14, 22, 8, 17, 24];

export interface AdventLog {
  /** The year of the December. */
  year: number;
  opened: number[];
}

/**
 * Where the calendar stands today: its year, and up to which door can be
 * opened (0 before December, 24 from Christmas Eve to January 6). null
 * outside the season.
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
