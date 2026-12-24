import React, { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { deepVar } from './StubeWind';
import { isPowerMode } from '../lib/powerMode';
import { playTap } from '../lib/uiSounds';
import { tr } from '../lib/i18n';
import { useLanding } from '../lib/landing';
import type { StubeRoomId } from '../lib/stubeRoom';
import './stubeGlow.css';

// What glows and moves in the room (Marco, 2026-12-23: "Es fehlt in der App
// definitiv noch an Sachen, die leuchten … animierte Dinge … echt coole und
// krasse Farben"): the TV and the computer really run and light up the wall
// behind them, fairy lights chase along the wall, posters wear neon, the
// speakers pump, the station house is lit and the signal blinks. All of it is
// drawn here, nothing touches the photos. To stay light on a phone, only
// opacity and transform are animated, and the screens are tiny canvases.

type Rect = [number, number, number, number];
type Dot = [number, number];

interface Glow {
  colors: [string, string, string, string];
  /** What runs on the TV, in turn, and on the computer. */
  tv: Scene[];
  pc?: { at: Rect; scenes: Scene[]; near: number };
  /** Fairy lights: from, to (x) at the top of the wall; the 2000s teen room has real ones in the photo. */
  garlands: [number, number][];
  bulbs?: Dot[];
  /** Neon tubes round the posters, with the colour (index into colors). */
  frames?: [Rect, number][];
  sign?: 'sunset' | 'moon';
  speakers: { at: [Dot, Dot]; r: number };
  /** The display of the radio, where the equalizer runs. */
  display?: Rect;
  train?: { windows: Dot[]; signal: [Dot, Dot]; loco: Dot };
  /** Glow-in-the-dark stars on the ceiling. */
  stars?: Dot[];
}

type Scene = 'drive' | 'stars' | 'plasma' | 'bars' | 'shooter' | 'maze' | 'waves' | 'paddles';

const H = 1536;

const GLOWS: Record<StubeRoomId, Glow> = {
  wohnzimmer80: {
    colors: ['#ff2fa0', '#19f0ff', '#ffb01f', '#9a4bff'],
    tv: ['drive', 'bars', 'stars'],
    garlands: [[8, 640]],
    sign: 'sunset',
    speakers: { at: [[826, 802], [943, 802]], r: 22 },
    display: [849, 767, 70, 9],
  },
  kinderzimmer: {
    colors: ['#ff4d4d', '#ffd21f', '#37e36b', '#3fa2ff'],
    tv: ['bars', 'stars', 'waves'],
    garlands: [[8, 640]],
    sign: 'moon',
    speakers: { at: [[823, 802], [925, 802]], r: 20 },
  },
  jugendzimmer70: {
    colors: ['#ff7a1a', '#ff2f7d', '#ffd21f', '#8be02b'],
    tv: ['plasma', 'bars', 'stars'],
    pc: { at: [1402, 715, 112, 84], scenes: ['paddles'], near: 1.12 },
    garlands: [[8, 640], [1066, 1730]],
    frames: [[[341, 385, 139, 190], 0], [[500, 429, 112, 164], 1], [[1081, 412, 262, 168], 2], [[1367, 377, 158, 227], 1], [[1545, 380, 184, 247], 0]],
    speakers: { at: [[814, 802], [930, 802]], r: 25 },
    display: [842, 755, 59, 12],
    train: { windows: [[1562, 1286], [1621, 1286]], signal: [[1692, 1217], [1692, 1240]], loco: [1540, 1352] },
  },
  jugendzimmer80: {
    colors: ['#ff2fa0', '#19f0ff', '#ffb01f', '#9a4bff'],
    tv: ['drive', 'plasma', 'bars'],
    pc: { at: [1452, 697, 128, 96], scenes: ['shooter'], near: 1.12 },
    garlands: [[8, 640], [1066, 1730]],
    frames: [[[283, 434, 171, 191], 1], [[489, 432, 118, 165], 0], [[1139, 416, 288, 166], 0], [[1444, 373, 145, 147], 1], [[1610, 450, 143, 187], 3]],
    speakers: { at: [[808, 803], [940, 803]], r: 27 },
    display: [817, 756, 109, 14],
    train: { windows: [[1683, 1297], [1726, 1297]], signal: [[1777, 1223], [1777, 1243]], loco: [1650, 1350] },
  },
  wohnzimmer2000: {
    colors: ['#2f8bff', '#b14bff', '#19f0c8', '#ff4fb0'],
    tv: ['waves', 'drive', 'plasma'],
    pc: { at: [1407, 674, 129, 103], scenes: ['waves', 'stars'], near: 1.12 },
    garlands: [[1066, 1730]],
    frames: [[[1081, 408, 285, 147], 0], [[1387, 344, 229, 162], 1]],
    speakers: { at: [[803, 797], [948, 797]], r: 23 },
    display: [849, 751, 54, 16],
    train: { windows: [[1685, 1289], [1724, 1289]], signal: [[1775, 1227], [1775, 1246]], loco: [1705, 1345] },
  },
  jugendzimmer2000: {
    colors: ['#2f8bff', '#ff3f9e', '#39ff88', '#ffc21f'],
    tv: ['plasma', 'waves', 'drive'],
    pc: { at: [1412, 646, 166, 120], scenes: ['maze', 'waves'], near: 1.12 },
    garlands: [[1066, 1730]],
    bulbs: [[39, 386], [91, 361], [143, 329], [187, 355], [243, 363], [298, 383], [352, 361], [399, 348], [441, 352], [488, 338]],
    frames: [[[1079, 412, 287, 143], 0], [[1391, 346, 225, 160], 1]],
    speakers: { at: [[802, 799], [957, 799]], r: 23 },
    display: [844, 749, 49, 17],
    train: { windows: [[1684, 1291], [1724, 1291]], signal: [[1778, 1230], [1778, 1246]], loco: [1705, 1343] },
  },
  jugendzimmer90: {
    colors: ['#ff3b4e', '#39ff6a', '#3f7bff', '#ffe11f'],
    tv: ['drive', 'plasma'],
    pc: { at: [1454, 697, 108, 88], scenes: ['maze', 'stars'], near: 1.12 },
    garlands: [[8, 640], [1066, 1730]],
    frames: [[[1171, 420, 271, 137], 0], [[1477, 379, 139, 192], 2], [[1634, 426, 113, 178], 1]],
    speakers: { at: [[768, 783], [905, 783]], r: 26 },
    display: [813, 738, 52, 20],
    train: { windows: [[1675, 1290], [1717, 1290]], signal: [[1769, 1230], [1769, 1250]], loco: [1672, 1343] },
    stars: [[76, 41], [266, 31], [672, 41], [834, 94], [117, 119], [1143, 41], [1327, 35], [1536, 72], [1868, 102], [1505, 162]],
  },
};

/* ---------- the little pictures on TV and computer ---------- */

const SW = 64;
const SH = 48;
const ALIEN = ['0011100', '0111110', '1101011', '1111111', '0101010', '1010101'];
// A small maze of its own, walked through by itself.
const MAZE = ['11111111', '10000001', '10110101', '10010001', '11010111', '10000001', '10101101', '11111111'];
const WALK: Dot[] = [[1.5, 1.5], [6.5, 1.5], [6.5, 3.5], [4.5, 3.5], [4.5, 5.5], [1.5, 5.5], [1.5, 6.5], [1.5, 5.5], [2.5, 5.5], [2.5, 3.5], [1.5, 3.5], [1.5, 1.5]];

function paint(c: CanvasRenderingContext2D, scene: Scene, t: number, col: string[]) {
  const R = (x: number, y: number, w: number, h: number, f: string) => {
    c.fillStyle = f;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  };
  if (scene === 'bars') {
    const b = ['#f4f4f4', '#ffe600', '#16e8ff', '#26e84a', '#ff35d0', '#ff2f3a', '#2f4bff', '#101018'];
    b.forEach((f, i) => R(((i * 8 + t * 5) % 72) - 8, 0, 9, SH, f));
    R(0, 36, SW, 12, '#101018');
    for (let i = 0; i < 16; i++) R(i * 4, 47 - Math.abs(Math.sin(t * 3 + i * 0.7)) * 10, 3, 11, col[i % 4]);
  } else if (scene === 'stars') {
    R(0, 0, SW, SH, '#05031a');
    for (let i = 0; i < 46; i++) {
      const z = 1 - ((i * 0.137 + t * 0.35) % 1);
      const a = i * 2.4;
      const s = z < 0.35 ? 2 : 1;
      R(32 + (Math.cos(a) * (3 + (i % 9))) / z, 24 + (Math.sin(a) * (2 + (i % 7))) / z, s, s, z < 0.5 ? '#ffffff' : col[i % 4]);
    }
  } else if (scene === 'plasma') {
    for (let y = 0; y < 24; y++)
      for (let x = 0; x < 32; x++) {
        const v = Math.sin(x / 5 + t) + Math.sin(y / 4 - t * 1.3) + Math.sin((x + y) / 6 + t * 0.7) + Math.sin(Math.hypot(x - 16, y - 12) / 4 - t * 2);
        R(x * 2, y * 2, 2, 2, `hsl(${(v * 60 + t * 40 + 720) % 360} 95% 56%)`);
      }
  } else if (scene === 'waves') {
    R(0, 0, SW, SH, '#050a2a');
    for (let k = 0; k < 4; k++)
      for (let x = 0; x < SW; x++) {
        const y = 24 + Math.sin(x / (9 + k * 2) + t * (1 + k * 0.3) + k) * (7 + 4 * Math.sin(t * 0.6 + k));
        c.globalAlpha = 0.35;
        R(x, y - 3, 1, 7, col[k]);
        c.globalAlpha = 1;
        R(x, y, 1, 1, '#ffffff');
      }
  } else if (scene === 'drive') {
    // Into the sunset over a glowing grid.
    for (let y = 0; y < 26; y++) R(0, y, SW, 1, `hsl(${262 + y * 3} 80% ${10 + y * 1.4}%)`);
    for (let y = -11; y <= 11; y++) {
      if (y > 0 && (y + Math.floor(t * 3)) % 4 === 0) continue;
      const w = Math.round(Math.sqrt(121 - y * y));
      R(32 - w, 16 + y, w * 2, 1, `hsl(${48 - (y + 11) * 3} 100% 58%)`);
    }
    R(0, 26, SW, 22, '#12042a');
    for (let i = 0; i < 7; i++) {
      const p = (i + ((t * 1.6) % 1)) / 7;
      R(0, 26 + p * p * 22, SW, 1, col[1]);
    }
    c.strokeStyle = col[0];
    c.lineWidth = 1;
    c.beginPath();
    for (let i = -6; i <= 6; i++) {
      c.moveTo(32 + i * 3, 26);
      c.lineTo(32 + i * 16, 48);
    }
    c.stroke();
    // Hills passing by left and right.
    for (let x = 0; x < SW; x++) {
      const e = Math.abs(x - 32) / 32;
      const h = Math.max(0, e * 9 * (0.6 + 0.4 * Math.sin(x / 3 + Math.floor(t * 2) * 0.4)));
      R(x, 26 - h, 1, Math.ceil(h), '#1c0838');
    }
  } else if (scene === 'paddles') {
    // The TV game of the 70s: two paddles, one ball, a dotted line. Both play
    // well, so the ball always meets them.
    R(0, 0, SW, SH, '#0c1a12');
    const tri = (v: number, n: number) => Math.abs((((v % (2 * n)) + 2 * n) % (2 * n)) - n);
    const x = 5 + tri(t * 30, 52);
    const y = 3 + tri(t * 19 + 9, 40);
    const paddle = (at: number) => Math.max(1, Math.min(SH - 11, at + Math.sin(t * 1.7) * 3 - 4));
    for (let i = 0; i < 8; i++) R(31, 1 + i * 6, 2, 3, '#5f7a68');
    const left = x < 32;
    R(2, paddle(left ? y : 24 + (y - 24) * 0.4), 3, 10, col[0]);
    R(SW - 5, paddle(left ? 24 + (y - 24) * 0.4 : y), 3, 10, col[2]);
    R(x, y, 3, 3, '#ffffff');
  } else if (scene === 'shooter') {
    R(0, 0, SW, SH, '#04021a');
    const s = Math.floor(t * 2);
    const dx = Math.abs((s % 16) - 8);
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 5; k++) {
        if ((k * 7 + r * 3 + Math.floor(t / 6)) % 6 === 0) continue;
        ALIEN.forEach((row, y) => {
          for (let x = 0; x < 7; x++) if (row[(s % 2 && y > 3) ? 6 - x : x] === '1') R(2 + dx + k * 10 + x, 5 + r * 9 + y, 1, 1, col[r]);
        });
      }
    const px = 32 + Math.sin(t * 0.9) * 22;
    R(px - 4, 43, 9, 3, '#39ff88');
    R(px, 41, 1, 2, '#39ff88');
    const by = (t * 34) % 44;
    R(32 + Math.sin((t - by / 34) * 0.9) * 22, 41 - by, 1, 4, '#ffffff');
    for (let i = 0; i < 4; i++) R(2, 1, 12 + (Math.floor(t) % 6), 1, '#ffe11f');
  } else {
    // A walk through the maze, wall slice by wall slice.
    const n = WALK.length - 1;
    const u = (t * 0.7) % n;
    const i = Math.floor(u);
    const f = u - i;
    const [ax, ay] = WALK[i];
    const [bx, by] = WALK[i + 1];
    const x = ax + (bx - ax) * f;
    const y = ay + (by - ay) * f;
    const dir = Math.atan2(by - ay, bx - ax);
    const next = WALK[(i + 2) % WALK.length];
    let turn = Math.atan2(next[1] - by, next[0] - bx) - dir;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const a0 = dir + (f > 0.7 ? (turn * (f - 0.7)) / 0.3 : 0);
    R(0, 0, SW, 24, '#160a3a');
    R(0, 24, SW, 24, '#2a1238');
    for (let sx = 0; sx < SW; sx += 2) {
      const a = a0 + ((sx - 32) / 32) * 0.55;
      let d = 0;
      while (d < 8 && MAZE[Math.floor(y + Math.sin(a) * d)]?.[Math.floor(x + Math.cos(a) * d)] !== '1') d += 0.06;
      const hx = x + Math.cos(a) * d;
      const hy = y + Math.sin(a) * d;
      const side = Math.abs(hx - Math.round(hx)) < Math.abs(hy - Math.round(hy));
      const h = Math.min(48, 26 / Math.max(0.3, d * Math.cos(a - a0)));
      c.globalAlpha = Math.max(0.2, 1 - d / 7);
      R(sx, 24 - h / 2, 2, Math.round(h), side ? col[0] : col[2]);
      c.globalAlpha = 1;
    }
  }
}

/** A screen that runs, and the light it throws on the wall. */
const Screen: React.FC<{ at: React.CSSProperties; halo: React.CSSProperties; deep: React.CSSProperties; scenes: Scene[]; colors: string[]; flat?: boolean; paused: boolean; lit: number }> = ({ at, halo, deep, scenes, colors, flat, paused, lit }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const clock = useRef(Math.random() * 20);
  useEffect(() => {
    const c = canvas.current?.getContext('2d', { willReadFrequently: true });
    if (!c) return;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let n = 0;
    const draw = () => {
      const t = clock.current;
      paint(c, scenes[Math.floor(t / 9) % scenes.length], t, colors);
      // The wall takes the colour of the picture, a few times a second.
      if (n++ % 5 === 0 && light.current) {
        const d = c.getImageData(0, 0, SW, SH).data;
        let r = 0, g = 0, b = 0, k = 0;
        for (let i = 0; i < d.length; i += 4 * 37) {
          r += d[i]; g += d[i + 1]; b += d[i + 2]; k++;
        }
        // More colour than the picture has, so the wall never looks milky.
        const grey = Math.min(r, g, b) * 0.75;
        const up = Math.min(5 / k, 235 / Math.max(r - grey, g - grey, b - grey, 1));
        light.current.style.color = `rgb(${[r, g, b].map((v) => Math.round((v - grey) * up)).join(', ')})`;
      }
    };
    draw();
    if (paused || still) return;
    const fps = isPowerMode() ? 20 : 12;
    const id = window.setInterval(() => {
      if (document.hidden || document.documentElement.classList.contains('rm-splash-up')) return;
      clock.current += 1 / fps;
      draw();
    }, 1000 / fps);
    return () => window.clearInterval(id);
  }, [scenes, colors, paused]);
  return (
    <>
      <div ref={light} className="rm-glow-halo rm-deep rm-stube-fx" style={{ ...halo, ...deep, opacity: 0.25 + lit * 0.5 }} />
      <canvas ref={canvas} width={SW} height={SH} className={`rm-glow-screen rm-deep${flat ? ' is-flat' : ''}`} style={{ ...at, ...deep }} />
    </>
  );
};

/* ---------- party lights ---------- */

const PARTY_KEY = 'retromind.stubeParty';
const listeners = new Set<() => void>();
let party = false;
try {
  party = localStorage.getItem(PARTY_KEY) === '1';
} catch {
  /* off */
}
const useParty = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => party,
    () => false
  );

/** The button under the room that switches the party lights. */
export const PartySwitch: React.FC = () => {
  const on = useParty();
  return (
    <button
      type="button"
      aria-pressed={on}
      className={`rm-stube-roombtn is-party${on ? ' is-on' : ''}`}
      aria-label={on ? tr('Switch the party lights off', 'Partylichter ausschalten') : tr('Switch the party lights on', 'Partylichter einschalten')}
      onClick={() => {
        playTap();
        party = !party;
        try {
          localStorage.setItem(PARTY_KEY, party ? '1' : '0');
        } catch {
          /* for this visit only */
        }
        listeners.forEach((fn) => fn());
      }}
    >
      <span aria-hidden="true">🪩</span> Party
    </button>
  );
};

/* ---------- the room ---------- */

/** Bulbs hanging from a cable in soft bows. */
function garland([from, to]: [number, number]): { path: string; dots: Dot[] } {
  const bows = Math.max(2, Math.round((to - from) / 210));
  const w = (to - from) / bows;
  let path = `M${from} 304`;
  const dots: Dot[] = [];
  for (let b = 0; b < bows; b++) {
    const x = from + b * w;
    path += ` Q${x + w / 2} 350 ${x + w} 304`;
    for (let i = 0; i < 4; i++) {
      const u = (i + 0.5) / 4;
      dots.push([x + u * w, 304 + 2 * u * (1 - u) * 46 + 7]);
    }
  }
  return { path, dots };
}

/** A neon tube: wide faint light, narrower, then the bright core. */
const Tube: React.FC<{ color: string; children: React.ReactElement<React.SVGProps<SVGElement>> }> = ({ color, children }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {([[34, 0.07, color], [22, 0.12, color], [12, 0.28, color], [6, 0.95, color], [2.2, 0.95, '#fff']] as const).map(([w, o, s]) =>
      React.cloneElement(children, { key: w, strokeWidth: w, strokeOpacity: o, stroke: s })
    )}
  </g>
);

export const StubeGlow: React.FC<{
  roomId: StubeRoomId;
  W: number;
  screen: Rect;
  flat?: boolean;
  tvNear: number;
  radioNear: number;
  trainNear: number;
  /** 0 by day … 1 by lamplight and at night. */
  lit: number;
  paused: boolean;
  /** Whether the neon sign hangs (lib/wallThings.ts). */
  sign?: boolean;
}> = ({ roomId, W, screen, flat, tvNear, radioNear, trainNear, lit, paused, sign = true }) => {
  const g = GLOWS[roomId];
  const picked = useParty();
  // Turning up the radio after the landing lights the party for a while.
  const on = useLanding().party || picked;
  const pct = (x: number, y: number, w: number, h: number): React.CSSProperties => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });
  const halo = ([x, y, w, h]: Rect) => pct(x - w * 1.1, y - h * 1.5, w * 3.2, h * 3.9);
  const deep = (near: number) => deepVar(near, W);
  const strings = useMemo(() => {
    const made = g.garlands.map(garland);
    return { paths: made.map((m) => m.path), dots: [...(g.bulbs ?? []), ...made.flatMap((m) => m.dots)] };
  }, [g]);
  const strength = { opacity: 0.6 + lit * 0.4 };
  return (
    <div className={`rm-glow${paused ? ' is-paused' : ''}`} aria-hidden="true">
      {/* Party, by the button below the room: it gets darker, coloured spots wander
          about and light up what they meet, and a mirror ball throws its dots. */}
      {on && (
        <>
          <div className="rm-glow-dim" style={{ opacity: 0.68 - lit * 0.4 }} />
          <div className="rm-glow-party">
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} className={`is-${i % 3}`} style={{ left: `${(i * 37 + 6) % 100}%`, top: `${(i * 29 + 8) % 92}%`, color: g.colors[i % 4], animationDelay: `${-i * 1.3}s`, animationDuration: `${5 + (i % 4) * 1.4}s` }} />
            ))}
            <b className="is-0" style={{ color: g.colors[1] }} />
            <b className="is-1" style={{ color: g.colors[0] }} />
          </div>
        </>
      )}
      {/* On the wall: fairy lights and neon. */}
      <svg className="rm-glow-wall rm-deep" style={{ ...pct(0, 250, W, 170), ...deep(1) }} viewBox={`0 250 ${W} 170`}>
        {strings.paths.map((d) => <path key={d} d={d} fill="none" stroke="#1d2a20" strokeWidth="2.5" />)}
        {strings.dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6.5" fill={g.colors[i % 4]} opacity="0.55" />)}
      </svg>
      {g.colors.map((c, k) => (
        <svg key={k} className={`rm-glow-bulbs rm-deep is-${k}`} style={{ ...pct(0, 250, W, 170), ...deep(1) }} viewBox={`0 250 ${W} 170`}>
          <defs>
            <radialGradient id={`rm-bulb-${k}`}>
              <stop offset="0" stopColor="#fff" />
              <stop offset="0.12" stopColor="#fff" stopOpacity="0.95" />
              <stop offset="0.22" stopColor={c} stopOpacity="0.9" />
              <stop offset="0.45" stopColor={c} stopOpacity={0.2 + lit * 0.15} />
              <stop offset="1" stopColor={c} stopOpacity="0" />
            </radialGradient>
          </defs>
          {strings.dots.map(([x, y], i) => (i % 4 === k ? <circle key={i} cx={x} cy={y} r={34 + lit * 16} fill={`url(#rm-bulb-${k})`} /> : null))}
        </svg>
      ))}
      {(g.frames ?? []).map(([[x, y, w, h], k], i) => (
        <div key={i} className="rm-stube-fx rm-glow-part" style={{ ...pct(x - 40, y - 40, w + 80, h + 80), ...strength }}>
          <svg className={`rm-glow-neon rm-deep is-${i % 3}`} style={deep(1)} viewBox={`${x - 40} ${y - 40} ${w + 80} ${h + 80}`}>
            <Tube color={g.colors[k]}>
              <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx="9" />
            </Tube>
          </svg>
        </div>
      ))}
      {g.sign && sign && (
        <div className="rm-stube-fx rm-glow-part" style={{ ...pct(g.sign === 'moon' ? 245 : 260, g.sign === 'moon' ? 340 : 415, g.sign === 'moon' ? 140 : 200, g.sign === 'moon' ? 130 : 170), ...strength }}>
          {g.sign === 'moon' ? (
            <svg className="rm-glow-neon rm-deep is-1" style={deep(1)} viewBox="0 0 140 130">
              <Tube color={g.colors[1]}><path d="M72 28a38 38 0 1 0 26 62a32 32 0 0 1 -26 -62z" /></Tube>
              <Tube color={g.colors[3]}><path d="M104 32l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" /></Tube>
            </svg>
          ) : (
            <svg className="rm-glow-neon rm-deep is-1" style={deep(1)} viewBox="0 0 200 170">
              <Tube color={g.colors[2]}><path d="M48 104a52 52 0 0 1 104 0" /></Tube>
              <Tube color={g.colors[0]}><path d="M34 104H166M50 120H150M68 136H132" /></Tube>
              <Tube color={g.colors[1]}><path d="M84 104V78M84 78q-14 -12 -26 0M84 78q-4 -16 -20 -14M84 78q4 -16 20 -14M84 78q14 -12 26 0" /></Tube>
            </svg>
          )}
        </div>
      )}
      {g.stars && (
        <div className="rm-stube-fx rm-glow-part" style={{ ...pct(0, 0, W, 220), opacity: lit }}>
          {[0, 1].map((k) => (
            <svg key={k} className={`rm-glow-stars rm-deep is-${k}`} style={deep(1.3)} viewBox={`0 0 ${W} 220`}>
              <defs>
                <radialGradient id={`rm-star-${k}`}>
                  <stop offset="0" stopColor="#d8ffe0" stopOpacity="0.8" />
                  <stop offset="0.3" stopColor="#3dff8c" stopOpacity="0.4" />
                  <stop offset="1" stopColor="#3dff8c" stopOpacity="0" />
                </radialGradient>
              </defs>
              {g.stars!.map(([x, y], i) => (i % 2 === k ? <circle key={i} cx={x} cy={y} r="42" fill={`url(#rm-star-${k})`} /> : null))}
            </svg>
          ))}
        </div>
      )}
      {/* TV and computer. */}
      <Screen key={`${roomId}-tv`} at={pct(...screen)} halo={halo(screen)} deep={deep(tvNear)} scenes={g.tv} colors={g.colors} flat={flat} paused={paused} lit={lit} />
      {g.pc && <Screen key={`${roomId}-pc`} at={pct(...g.pc.at)} halo={halo(g.pc.at)} deep={deep(g.pc.near)} scenes={g.pc.scenes} colors={g.colors} flat={flat} paused={paused} lit={lit} />}
      {/* The radio: pumping speakers and an equalizer. */}
      {g.speakers.at.map(([x, y], i) => (
        <div key={i} className="rm-stube-fx rm-glow-part" style={{ ...pct(x - g.speakers.r * 2, y - g.speakers.r * 2, g.speakers.r * 4, g.speakers.r * 4), ...strength }}>
          <div className={`rm-glow-speaker rm-deep is-${i}`} style={{ ...deep(radioNear), color: g.colors[i] }}><i /></div>
        </div>
      ))}
      {g.display && (
        <div className="rm-glow-eq rm-deep" style={{ ...pct(...g.display), ...deep(radioNear) }}>
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} style={{ background: g.colors[Math.floor(i / 2.3)], animationDuration: `${0.5 + ((i * 7) % 5) * 0.13}s`, animationDelay: `${-i * 0.31}s` }} />
          ))}
        </div>
      )}
      {/* The station: lit windows, the signal, the headlight. */}
      {g.train && (
        <div className="rm-stube-fx rm-glow-part" style={{ ...pct(0, 1150, W, 250), ...strength }}>
          {g.train.windows.map(([x, y], i) => <b key={i} className="rm-glow-dot rm-deep" style={{ left: `${(x / W) * 100}%`, top: `${((y - 1150) / 250) * 100}%`, ...deep(trainNear), color: '#ffc35a' }} />)}
          {g.train.signal.map(([x, y], i) => <b key={i} className={`rm-glow-dot is-signal-${i} rm-deep`} style={{ left: `${(x / W) * 100}%`, top: `${((y - 1150) / 250) * 100}%`, ...deep(trainNear), color: i ? '#3dff7a' : '#ff3131' }} />)}
          <b className="rm-glow-dot is-loco rm-deep" style={{ left: `${(g.train.loco[0] / W) * 100}%`, top: `${((g.train.loco[1] - 1150) / 250) * 100}%`, ...deep(trainNear), color: '#fff3c4' }} />
        </div>
      )}
    </div>
  );
};
