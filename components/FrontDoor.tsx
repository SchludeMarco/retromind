import React, { useLayoutEffect, useRef } from 'react';
import type { RoomShot } from '../lib/daylight';
import { tr } from '../lib/i18n';
import type { DoorState } from './PubDoor';
import { STREET_W } from './Street';
import './frontDoor.css';

// The end of the house, right of the room with the fire. Marco, 2026-12-31: "Rechts am
// Kaminzimmer sollte eine Tür sein, die man öffnen muss, um nach draußen zu kommen, um
// dann Richtung Kneipe zu laufen"; 2027-01-01: "Der Ausgang sollte seitlich sein". So
// the door is in the side wall, seen at an angle. Rendered by scripts/stube-weite.py
// (diele), which prints its corners; the leaf is the same picture once more, cut out,
// and turns on its hinges by the same perspective.

/** The hallway, in the pixels of the photos (1536 high). */
export const FRONT_W = 900;
const H = 1536;
type Point = readonly [number, number];
// The script's measures, in metres: the eye, the plane of the leaf, where it hangs.
const EYE = { x: -3, y: -5, z: 1.45 };
const LEAF = { x: 1.2803, near: 0.35, wide: 1.3, top: 2.12, foot: 0.012 };
const seen = (x: number, y: number, z: number): Point => {
  const k = (304 * 5) / (y - EYE.y);
  return [FRONT_W / 2 + EYE.x * 304 + (x - EYE.x) * k, 650 - (z - EYE.z) * k];
};
/** The corners of the leaf, opened so far: far top, near top, near foot, far foot. */
const corners = (angle: number): Point[] => {
  const x = LEAF.x + LEAF.wide * Math.sin(angle);
  const y = LEAF.near + LEAF.wide * Math.cos(angle);
  return [seen(x, y, LEAF.top), seen(LEAF.x, LEAF.near, LEAF.top), seen(LEAF.x, LEAF.near, LEAF.foot), seen(x, y, LEAF.foot)];
};
const SHUT = corners(0);
/** From here on it is hidden behind its own frame. */
const GONE = 0.64;
const PANE = [seen(LEAF.x, 1.4, 1.95), seen(LEAF.x, 0.6, 1.95), seen(LEAF.x, 0.6, 1.37), seen(LEAF.x, 1.4, 1.37)];
// Its light on the floorboards.
const SPILL: Point[] = [SHUT[3], SHUT[2], [420, 1400], [90, 1180]];
const cut = (p: readonly Point[]) => `polygon(${p.map(([x, y]) => `${((x / FRONT_W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`).join(', ')})`;
const LEFT = SHUT[0][0];
const WIDE = SHUT[1][0] - LEFT;
/** The middle of the door, as shares of the hallway. */
export const FRONT_AT = { x: (LEFT + WIDE / 2) / FRONT_W, y: (SHUT[0][1] + SHUT[3][1]) / 2 / H };
const pc = (v: number) => `${v * 100}%`;
const hit: React.CSSProperties = { left: pc(LEFT / FRONT_W), top: pc(SHUT[1][1] / H), width: pc(WIDE / FRONT_W), height: pc((SHUT[2][1] - SHUT[1][1]) / H) };

// The projective map that takes four points to four others, as matrix3d.
const adj = (m: number[]) => [
  m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
  m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
  m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
];
const times = (a: number[], b: number[]) => a.map((_, i) => [0, 1, 2].reduce((v, k) => v + a[Math.floor(i / 3) * 3 + k] * b[k * 3 + (i % 3)], 0));
const basis = (p: Point[]) => {
  const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
  const a = adj(m);
  const v = [0, 3, 6].map((i) => a[i] * p[3][0] + a[i + 1] * p[3][1] + a[i + 2]);
  return m.map((n, i) => n * v[i % 3]);
};
const turned = (angle: number, px: number) => {
  const scale = (p: Point[]) => p.map(([x, y]) => [x * px, y * px] as const);
  const m = times(basis(scale(corners(angle))), adj(basis(scale(SHUT)))).map((v, _, all) => v / all[8]);
  return `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, 1].map((v) => v.toFixed(8)).join(',')})`;
};

export const FrontDoor: React.FC<{
  left: number;
  width: number;
  shots: { s: RoomShot; style: React.CSSProperties }[];
  /** The light outside, which has its own clock (useStreetLight). */
  street: { s: RoomShot; style: React.CSSProperties }[];
  /** How bright it is out there, 0 … 1. */
  bright: number;
  /** How much the Stube is darkened, the hallway with it. */
  dim: number;
  state: DoorState;
  load: boolean;
  /** One is outside: nothing of it can be reached. */
  away: boolean;
  onOpen: () => void;
}> = ({ left, width, shots, street, bright, dim, state, load, away, onOpen }) => {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || state === 'shut' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const px = el.clientWidth / FRONT_W;
    const out = state === 'opening';
    const N = 24;
    const frames: Keyframe[] = Array.from({ length: N + 1 }, (_, i) => {
      const t = i / N;
      const v = out ? t : 1 - t;
      return { transform: turned(GONE * v * v, px), opacity: v === 1 ? 0 : 1 };
    });
    const turns = [...el.querySelectorAll<HTMLElement>('[data-leaf]')].map((leaf) => leaf.animate(frames, { duration: out ? 620 : 420, delay: out ? 300 : 0, fill: 'both' }));
    return () => turns.forEach((a) => a.cancel());
  }, [state]);
  const pictures = load && shots.map(({ s, style }) => <img key={s} src={`/stube/diele/${s}.webp?v=2`} alt="" decoding="async" className="rm-stube-photo" style={style} />);
  const box = { left: pc(left), width: pc(width) };
  return (
    <>
      <div ref={ref} className={`rm-pubdoor rm-front is-${state}`} style={{ ...box, transformOrigin: `${pc(FRONT_AT.x)} ${pc(FRONT_AT.y)}`, ['--rm-out' as string]: bright }} aria-hidden="true">
        <div className="rm-pubdoor-wall">{pictures}</div>
        <div className="rm-pubdoor-dim" style={{ opacity: dim }} />
        {state !== 'shut' && (
          <>
            {/* What one sees through it: the new end of the street, in the light of the hour. */}
            <div className="rm-front-hole" style={{ clipPath: cut(SHUT) }}>
              <div className="rm-front-street" style={{ width: pc(STREET_W / FRONT_W) }}>
                {load && street.map(({ s, style }) => <img key={s} src={`/stube/strasse/${s}.webp`} alt="" className="rm-stube-photo" style={style} />)}
              </div>
            </div>
            <i className="rm-front-spill" style={{ clipPath: cut(SPILL) }} />
          </>
        )}
        <div data-leaf className="rm-front-leaf" style={{ clipPath: cut(SHUT) }}>
          {pictures}
          <div className="rm-pubdoor-dim" style={{ opacity: dim }} />
        </div>
        {/* Through its panes one sees the real time of day, whatever lamp is on inside. */}
        {load && (
          <div data-leaf className="rm-front-leaf" style={{ clipPath: cut(PANE) }}>
            <img src="/stube/diele/night.webp?v=2" alt="" decoding="async" className="rm-stube-photo" />
            <img src="/stube/diele/day.webp?v=2" alt="" decoding="async" className="rm-stube-photo" style={{ opacity: bright }} />
          </div>
        )}
      </div>
      <div className={`rm-pubdoor-front rm-front-call is-${state}`} style={box} inert={away}>
        <button type="button" className="rm-stube-thing is-door" style={{ ...hit, ['--rm-area' as string]: '#ffd36b' }} onClick={onOpen} disabled={state !== 'shut'} aria-label={tr('Front door: go out onto the street', 'Haustür: raus auf die Straße')}>
          <span className="rm-stube-label">🚪 {tr('Open up!', 'Mach auf!')}</span>
        </button>
      </div>
    </>
  );
};
