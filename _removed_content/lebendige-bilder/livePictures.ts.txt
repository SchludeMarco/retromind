import { tr } from './i18n';
import { noise, tone } from './roomGames';
import SIZES from './pictureSizes.json';

// The living pictures on the walls (Marco, 2026-12-28: "Mach die doch bitte
// besser. Hübscher", "Mehr Action und Spaß möchte ich", "Bessere Anlehnungen an
// echte Dinge", "Auch den Bereich Gaming nicht vergessen"): real places and
// events of their time as framed posters in which something moves. A tap, and it
// leaves the frame. Drawn ahead by scripts/stube-pictures.py; how the parts
// move is in components/livePicture.css.

export type PictureId = 'matterhorn' | 'apollo' | 'italia' | 'nessie' | 'ring' | 'tor' | 'sofi' | 'sommer06' | 'ballon' | 'tromso' | 'dino' | 'arcade' | 'rucker';
export type FrameId = 'gold' | 'teak' | 'kiefer' | 'weiss' | 'chrom' | 'schwarz';

export interface Part {
  /** public/stube/bild/<src>.webp; without one it is a plain sheet of colour (CSS). */
  src?: string;
  /** Its name in the CSS: rm-part is-<cls>. */
  cls: string;
  /** Left and top in the picture of 300 × 200. */
  x: number;
  y: number;
  /** It may leave the frame. */
  out?: boolean;
}

export interface LivePicture {
  name: string;
  /** How long the action takes. */
  ms: number;
  parts: Part[];
  sound: () => void;
}

const sizes = SIZES as Record<string, number[]>;
export const partBox = ({ src, x, y }: Part): React.CSSProperties => {
  const [w, h] = src ? sizes[src] : [300, 200];
  return { left: `${x / 3}%`, top: `${y / 2}%`, width: `${w / 3}%`, height: `${h / 2}%` };
};

const later = (ms: number, f: () => void) => void window.setTimeout(f, ms);

export const PICTURES: Record<PictureId, LivePicture> = {
  matterhorn: {
    name: tr('Zermatt 1955: cog railway to the Matterhorn', 'Zermatt 1955: Zahnradbahn am Matterhorn'),
    ms: 4600,
    parts: [
      { src: 'wolke', cls: 'cloud', x: 196, y: 26 },
      { src: 'matterhorn-bahn', cls: 'cogtrain', x: 24, y: 141, out: true },
    ],
    sound: () => {
      [0, 0.22].forEach((d) => { tone(880, 860, 0.17, 'triangle', 0.12, d); tone(1110, 1090, 0.17, 'triangle', 0.08, d); });
      for (let i = 0; i < 12; i++) later(500 + i * 170, () => noise(700 + (i % 2) * 350, 0.06, 0.13, 2));
    },
  },
  apollo: {
    name: tr('Apollo 11, July 16, 1969', 'Apollo 11, 16. Juli 1969'),
    ms: 5200,
    parts: [
      { src: 'rauch', cls: 'smoke', x: 44, y: 146, out: true },
      { src: 'apollo-feuer', cls: 'thrust', x: 80, y: 176, out: true },
      { src: 'apollo-rakete', cls: 'saturn', x: 88, y: 54, out: true },
    ],
    sound: () => {
      [0, 0.25, 0.5].forEach((d) => tone(660, 660, 0.09, 'square', 0.05, d));
      later(750, () => { noise(130, 1.9, 0.5, 0.5, 0.5); noise(420, 1.9, 0.2, 0.6, 0.6); });
      tone(60, 190, 2.4, 'sawtooth', 0.05, 0.9);
    },
  },
  italia: {
    name: tr('Bella Italia, Gulf of Naples 1974', 'Bella Italia, Golf von Neapel 1974'),
    ms: 4600,
    parts: [{ src: 'italia-bus', cls: 'bus', x: 92, y: 134, out: true }],
    sound: () => {
      [0, 0.2].forEach((d) => { tone(440, 436, 0.14, 'sawtooth', 0.06, d); tone(554, 550, 0.14, 'sawtooth', 0.05, d); });
      for (let i = 0; i < 24; i++) tone(74 + i * 2, 60, 0.07, 'square', 0.05, 0.5 + i * 0.08);
    },
  },
  nessie: {
    name: tr('Loch Ness 1975', 'Loch Ness 1975'),
    ms: 4800,
    parts: [
      { src: 'nessie-kopf', cls: 'monster', x: 84, y: 76, out: true },
      { src: 'spritzer', cls: 'splash', x: 72, y: 138, out: true },
    ],
    sound: () => {
      noise(900, 0.9, 0.22, 0.6, 0.12);
      tone(120, 330, 0.7, 'sine', 0.16, 0.5);
      tone(330, 160, 0.9, 'sine', 0.14, 1.2);
      later(3500, () => noise(700, 0.7, 0.2, 0.6, 0.1));
    },
  },
  ring: {
    name: tr('Nürburgring Nordschleife 1985', 'Nürburgring-Nordschleife 1985'),
    ms: 4600,
    parts: [
      { src: 'ring-feuer', cls: 'exhaust', x: -8, y: 166, out: true },
      { src: 'ring-auto', cls: 'racer', x: 28, y: 148, out: true },
    ],
    sound: () => {
      [0, 0.3].forEach((d) => tone(80, 210, 0.26, 'sawtooth', 0.09, d));
      tone(90, 340, 0.6, 'sawtooth', 0.1, 0.75);
      tone(170, 420, 0.8, 'sawtooth', 0.07, 1.3);
      later(750, () => noise(2300, 0.6, 0.12, 3, 0.05));
    },
  },
  tor: {
    name: tr('Berlin 1989: the Wall is open', 'Berlin 1989: Die Mauer ist offen'),
    ms: 4800,
    parts: [
      { src: 'funken-rot', cls: 'rocket-a', x: -6, y: -14, out: true },
      { src: 'funken-gold', cls: 'rocket-b', x: 96, y: -34, out: true },
      { src: 'funken-blau', cls: 'rocket-c', x: 196, y: -4, out: true },
    ],
    sound: () => {
      [0, 700, 1400, 2300, 2900].forEach((t, i) => {
        tone(500, 1500, 0.3, 'sine', 0.04, t / 1000);
        later(t + 300, () => { noise(190, 0.5, 0.4, 0.7); noise(4200, 0.8, 0.08, 0.8, 0.12 + i * 0.01); });
      });
      later(500, () => noise(1100, 3.4, 0.13, 0.5, 0.8));
    },
  },
  sofi: {
    name: tr('Solar eclipse over Munich, August 11, 1999', 'Sonnenfinsternis über München, 11. August 1999'),
    ms: 6400,
    parts: [
      { src: 'sofi-sonne', cls: 'sun', x: 68, y: 40 },
      { cls: 'darkness', x: 0, y: 0 },
      { src: 'sofi-korona', cls: 'corona', x: 51, y: 23, out: true },
      { src: 'sofi-mond', cls: 'moon', x: 94, y: 66 },
    ],
    sound: () => {
      [110, 165, 220].forEach((f, i) => tone(f, f * 0.98, 4.6, 'sine', 0.08, i * 0.4));
      [880, 1320, 1760].forEach((f, i) => tone(f, f, 1.6, 'sine', 0.04, 2.3 + i * 0.12));
      later(2400, () => noise(1300, 2, 0.1, 0.5, 0.6));
    },
  },
  sommer06: {
    name: tr('Berlin, summer of 2006', 'Berlin, Sommer 2006'),
    ms: 4200,
    parts: [{ src: 'sommer06-ball', cls: 'ball', x: 128, y: 144, out: true }],
    sound: () => {
      [0, 0.16].forEach((d) => tone(2300, 2250, 0.12, 'square', 0.04, d));
      later(520, () => noise(160, 0.12, 0.6, 0.8));
      later(800, () => noise(1000, 2.8, 0.26, 0.5, 0.35));
    },
  },
  ballon: {
    name: tr('Balloons over Cappadocia 2014', 'Ballons über Kappadokien 2014'),
    ms: 5600,
    parts: [
      { src: 'ballon-blau', cls: 'balloon-b', x: 222, y: 44, out: true },
      { src: 'ballon-feuer', cls: 'burner', x: 160, y: 94, out: true },
      { src: 'ballon-rot', cls: 'balloon-a', x: 138, y: 40, out: true },
    ],
    sound: () => {
      [0, 900, 1800].forEach((t) => later(t, () => noise(520, 0.7, 0.26, 0.5, 0.15)));
      [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.5, 'sine', 0.06, 0.6 + i * 0.35));
    },
  },
  tromso: {
    name: tr('Northern lights over Tromsø 2024', 'Polarlichter über Tromsø 2024'),
    ms: 4600,
    parts: [
      { src: 'tromso-licht1', cls: 'aurora-b', x: -15, y: 0 },
      { src: 'tromso-licht0', cls: 'aurora-a', x: -15, y: 10 },
      { src: 'tromso-wal', cls: 'whale', x: 130, y: 112, out: true },
      { src: 'spritzer', cls: 'splash-in', x: 104, y: 130, out: true },
      { src: 'spritzer', cls: 'splash-off', x: 188, y: 134, out: true },
    ],
    sound: () => {
      tone(190, 520, 0.9, 'sine', 0.13);
      tone(520, 240, 1.1, 'sine', 0.12, 0.9);
      later(300, () => noise(900, 0.6, 0.2, 0.6, 0.1));
      later(2300, () => noise(500, 1, 0.42, 0.5, 0.06));
      [1319, 1568, 2093].forEach((f, i) => tone(f, f, 1.2, 'sine', 0.03, 1 + i * 0.3));
    },
  },
  dino: {
    name: tr('Tyrannosaurus rex and a volcano', 'Tyrannosaurus rex mit Vulkan'),
    ms: 4400,
    parts: [
      { src: 'dino-lava', cls: 'lava', x: 170, y: -2, out: true },
      { src: 'dino-rex', cls: 'rex', x: 54, y: 84, out: true },
    ],
    sound: () => {
      [0, 420].forEach((t) => later(t, () => noise(90, 0.25, 0.7, 0.8)));
      later(850, () => { noise(330, 1.4, 0.4, 0.9, 0.1); noise(130, 1.6, 0.4, 0.6, 0.1); });
      tone(170, 70, 1.3, 'sawtooth', 0.12, 0.85);
    },
  },
  arcade: {
    name: tr('Arcade 1982', 'Spielhalle 1982'),
    ms: 4600,
    parts: [
      { src: 'arcade-gegner0', cls: 'alien-a', x: 137, y: 74 },
      { src: 'arcade-gegner1', cls: 'alien-b', x: 137, y: 98 },
      { src: 'arcade-schuss', cls: 'shot-a', x: 147, y: 110 },
      { src: 'arcade-schuss', cls: 'shot-b', x: 147, y: 110 },
      { src: 'arcade-bumm', cls: 'boom-a', x: 120, y: 76, out: true },
      { src: 'arcade-bumm', cls: 'boom-b', x: 120, y: 52, out: true },
      { src: 'arcade-schiff', cls: 'ship', x: 128, y: 131, out: true },
    ],
    sound: () => {
      [0.1, 0.7].forEach((d) => tone(1500, 180, 0.22, 'square', 0.07, d));
      [450, 1050].forEach((t) => later(t, () => noise(700, 0.35, 0.3, 0.6)));
      tone(110, 900, 1, 'sawtooth', 0.07, 1.5);
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.13, 'square', 0.05, 2.6 + i * 0.1));
    },
  },
  rucker: {
    name: tr('Streetball at Rucker Park, Harlem 2001', 'Streetball im Rucker Park, Harlem 2001'),
    ms: 4400,
    parts: [
      { src: 'rucker-spieler', cls: 'dunker', x: 58, y: 102, out: true },
      { src: 'rucker-ball', cls: 'hoopball', x: 106, y: 88, out: true },
      { src: 'rucker-korb', cls: 'hoop', x: 230, y: 62, out: true },
    ],
    sound: () => {
      [0, 180].forEach((t) => later(t, () => noise(240, 0.07, 0.45, 1)));
      later(1250, () => { noise(3000, 0.25, 0.25, 1); tone(180, 90, 0.3, 'triangle', 0.25); });
      later(1350, () => noise(1100, 2.2, 0.24, 0.5, 0.2));
      [1900, 2250, 2500].forEach((t) => later(t, () => noise(200, 0.08, 0.4, 1)));
    },
  },
};

/** Somebody tapped a picture (or it could not wait, then without `tap`). */
const EVENT = 'rm-picture';
export const playPicture = (id: PictureId, tap = true) => window.dispatchEvent(new CustomEvent(EVENT, { detail: { id, tap } }));
export function onPicture(id: PictureId, run: (tap: boolean) => void) {
  const on = (e: Event) => {
    const d = (e as CustomEvent<{ id: PictureId; tap: boolean }>).detail;
    if (d.id === id) run(d.tap);
  };
  window.addEventListener(EVENT, on);
  return () => window.removeEventListener(EVENT, on);
}
