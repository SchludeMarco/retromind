import React, { useEffect, useRef } from 'react';
import type { RoomShot } from '../lib/daylight';
import { tr } from '../lib/i18n';
import { bulbSound } from '../lib/pubSound';
import { HOBBY_H, PUB_W } from './HobbyRoom';

// The entrance of the corner pub at the old end of the street (Street.tsx), as run
// down as the street there ("Der Kneipeneingang sollte auch entsprechend verratzt
// sein", 2026-12-31). The door between the Stube and the pub (Marco, 2026-12-28: "Um in den
// Hobbyraum zu kommen muss man erst durch eine Tür"), with the sign he made for
// it, "ruhig ein kleines bisschen schief". Rendered by scripts/stube-door.py;
// the leaf is the same picture once more, cut out, so it can swing.

/** The piece of hall with the door, in the pixels of the photos (1536 high). */
export const DOOR_W = 820;
const LEAF = { x: 328, y: 408, w: 366, h: 777 };
/** The middle of the door, as shares of its piece of hall. */
export const DOOR_AT = { x: (LEAF.x + LEAF.w / 2) / DOOR_W, y: (LEAF.y + LEAF.h / 2) / HOBBY_H };
/** Where the cord comes out of the ceiling; the bulb hangs CORD below (scripts/stube-door.py). */
const ROSE = { x: 524, y: 180 };
const CORD = 153;
const pc = (v: number) => `${v * 100}%`;

export type DoorState = 'shut' | 'opening' | 'closing';

// The loose contact (Marco, 2026-12-30: "so eine alte Glühbirne die runter hängt
// vom Eingang und flackert oder manchmal so wackelkontaktmäßig"): how bright the
// bulb is, and for how long (ms). Never more than three flashes a second.
type Step = [number, number];
const FLICKERS: Step[][] = [
  [[0.35, 90], [1, 0]],
  [[0.2, 110], [0.85, 260], [0.45, 120], [1, 0]],
  [[0.08, 140], [0.7, 240], [0.05, 200], [0.9, 320], [0.4, 100], [1, 0]],
  // Out for a while; then it thinks better of it.
  [[0.3, 120], [0.8, 260], [0, 1150], [0.5, 130], [0.12, 260], [1, 0]],
];

/** The bulb and its light on the walls; the brightness is set past React. */
export function useLooseContact(ref: React.RefObject<HTMLDivElement | null>, on: boolean, sound: (out: boolean) => void = bulbSound) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    let t = 0;
    const set = (v: number) => el.style.setProperty('--rm-bulb', String(v));
    const wait = () => (t = window.setTimeout(() => run(FLICKERS[Math.floor(Math.random() * FLICKERS.length)], 0), 900 + Math.random() * 4200));
    const run = (steps: Step[], i: number) => {
      const [v, ms] = steps[i];
      set(v);
      if (i === 0 || v === 0 || v === 1) sound(v < 1);
      if (i === steps.length - 1) wait();
      else t = window.setTimeout(() => run(steps, i + 1), ms);
    };
    wait();
    return () => {
      window.clearTimeout(t);
      set(1);
    };
  }, [ref, on, sound]);
}

const Bulb: React.FC = () => (
  <svg className="rm-pubdoor-bulb" viewBox="-60 0 120 240" style={{ left: pc((ROSE.x - 60) / DOOR_W), top: pc(ROSE.y / HOBBY_H), width: pc(120 / DOOR_W), height: pc(240 / HOBBY_H) }}>
    <defs>
      <radialGradient id="rm-bulb-glass" cx="0.36" cy="0.32" r="0.75">
        <stop offset="0" stopColor="#e9d9b8" stopOpacity="0.55" /><stop offset="0.55" stopColor="#8a6a3c" stopOpacity="0.42" /><stop offset="1" stopColor="#2c1c0c" stopOpacity="0.75" />
      </radialGradient>
      <radialGradient id="rm-bulb-lit" cy="0.55">
        <stop offset="0" stopColor="#fffbe6" /><stop offset="0.45" stopColor="#ffdf94" /><stop offset="1" stopColor="#f39a34" stopOpacity="0.9" />
      </radialGradient>
      <linearGradient id="rm-bulb-brass"><stop offset="0" stopColor="#4a3312" /><stop offset="0.35" stopColor="#d9b25c" /><stop offset="1" stopColor="#3b270c" /></linearGradient>
    </defs>
    <path d={`M0 0 C2.5 ${CORD * 0.3} -2.5 ${CORD * 0.55} 0 ${CORD - 52}`} fill="none" stroke="#17100b" strokeWidth="5" />
    <path d={`M0 0 C2.5 ${CORD * 0.3} -2.5 ${CORD * 0.55} 0 ${CORD - 52}`} fill="none" stroke="#6b5233" strokeWidth="1.6" strokeDasharray="3 4" />
    <g transform={`translate(0 ${CORD})`}>
      <path d="M-7 -56 h14 l5 9 v21 h-24 v-21z" fill="url(#rm-bulb-brass)" />
      <path d="M-12 -40 h24 M-12 -33 h24" stroke="#2c1d09" strokeWidth="1.6" />
      <path d="M-11 -26 C-12 -14 -29 -8 -29 13 A29 29 0 0 0 29 13 C29 -8 12 -14 11 -26z" fill="url(#rm-bulb-glass)" stroke="#d8b987" strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M-4 -24 L-11 8 M4 -24 L11 8" stroke="#3a2a18" strokeWidth="1.4" />
      <path d="M-11 8 L-7 18 L-3.5 6 L0 18 L3.5 6 L7 18 L11 8" fill="none" stroke="#7a4a1c" strokeWidth="1.8" />
      <g className="rm-pubdoor-lit">
        <path d="M-11 -26 C-12 -14 -29 -8 -29 13 A29 29 0 0 0 29 13 C29 -8 12 -14 11 -26z" fill="url(#rm-bulb-lit)" opacity="0.82" />
        <path d="M-11 8 L-7 18 L-3.5 6 L0 18 L3.5 6 L7 18 L11 8" fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
      </g>
      <path d="M-20 4 C-19 -4 -13 -9 -9 -13" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  </svg>
);

export const PubDoor: React.FC<{
  left: number;
  width: number;
  shots: { s: RoomShot; style: React.CSSProperties }[];
  weight: (s: RoomShot) => number;
  /** How much the Stube is darkened; the hall with it. */
  dim: number;
  state: DoorState;
  load: boolean;
  /** One is near it and nothing lies over the room: the bulb flickers. */
  awake: boolean;
  /** 0 … 1: how near one is; so much darker and foggier it gets. */
  gloom: number;
  onOpen: () => void;
}> = ({ left, width, shots, weight, dim, state, load, awake, gloom, onOpen }) => {
  const ref = useRef<HTMLDivElement>(null);
  useLooseContact(ref, awake);
  const bright = (0.74 * weight('day') + 0.7 * weight('morning') + 0.6 * weight('evening') + 0.5 * weight('night')).toFixed(2);
  const pictures = (style?: React.CSSProperties) => load && shots.map(({ s, style: own }) => <img key={s} src={`/stube/tuer/${s}.webp?v=3`} alt="" decoding="async" className="rm-stube-photo" style={{ ...own, ...style }} />);
  const box = { left: pc(left), width: pc(width) };
  return (
    <>
    <div ref={ref} className={`rm-pubdoor is-${state}`} style={{ ...box, transformOrigin: `${pc(DOOR_AT.x)} ${pc(DOOR_AT.y)}` }}>
      <div className="rm-pubdoor-wall" aria-hidden="true">{pictures()}</div>
      <div className="rm-pubdoor-hole" style={{ left: pc(LEAF.x / DOOR_W), top: pc(LEAF.y / HOBBY_H), width: pc(LEAF.w / DOOR_W), height: pc(LEAF.h / HOBBY_H) }} aria-hidden="true">
        {/* What one sees through it: the counter under the bulb. */}
        {load && state !== 'shut' && <img className="rm-pubdoor-pub" src="/stube/hobby/evening.webp" alt="" style={{ width: pc((PUB_W / LEAF.w) * 0.62) }} />}
        <div className="rm-pubdoor-leaf">
          <div className="rm-pubdoor-cut">
            {/* The whole picture, moved so that only the leaf shows. */}
            <div style={{ position: 'absolute', left: pc(-LEAF.x / LEAF.w), top: pc(-LEAF.y / LEAF.h), width: pc(DOOR_W / LEAF.w), height: pc(HOBBY_H / LEAF.h) }}>{pictures()}</div>
          </div>
          {load && <img className="rm-pubdoor-sign" src="/stube/hobby/schild.webp" alt="" style={{ filter: `brightness(${bright})` }} />}
          <i className="rm-pubdoor-handle" style={{ filter: `brightness(${bright})` }} />
        </div>
      </div>
      <div className="rm-pubdoor-dim" style={{ opacity: dim }} aria-hidden="true" />
      <i className="rm-pubdoor-slit" style={{ left: pc((LEAF.x - 20) / DOOR_W), top: pc((LEAF.y + LEAF.h - 14) / HOBBY_H), width: pc((LEAF.w + 40) / DOOR_W), height: pc(70 / HOBBY_H) }} aria-hidden="true" />
      {load && <img className="rm-stube-photo rm-pubdoor-light" src="/stube/tuer/licht.webp?v=3" alt="" decoding="async" />}
      {load && (
        <div className="rm-pubdoor-lamp" aria-hidden="true">
          <Bulb />
          <i className="rm-pubdoor-halo" style={{ left: pc((ROSE.x - 260) / DOOR_W), top: pc((ROSE.y + CORD + 8 - 260) / HOBBY_H), width: pc(520 / DOOR_W), height: pc(520 / HOBBY_H) }} />
        </div>
      )}
    </div>
    {/* The nearer one comes, the darker the Stube behind one and the thicker the fog
        (Marco, 2026-12-30: "dunkler und nebliger"). */}
    <div className="rm-pubfog" style={{ left: pc(left - width * 0.9), width: pc(width * 1.9), opacity: gloom }} aria-hidden="true">
      <i className="rm-pubfog-dark" />
      {load && gloom > 0 && (
        <>
          <img src="/stube/hobby/schwaden.webp" alt="" />
          <img className="is-second" src="/stube/hobby/schwaden.webp" alt="" />
          <img className="is-floor" src="/stube/hobby/schwaden.webp" alt="" />
        </>
      )}
    </div>
    {/* Here the Stube ends (Marco, 2026-12-30: "dass man einfach sieht, hey, ich bin
        jetzt in einem anderen Gebiet"): a pillar with a lit sign and a rusty chain
        (scripts/stube-absperrung.py), 440 pixels wide, 80 of them on the street's side. */}
    {load && (
      <div className="rm-pubgate" style={{ left: pc(left - (width * 80) / DOOR_W), width: pc((width * 440) / DOOR_W) }} aria-hidden="true">
        <i />
        <img src="/stube/tuer/absperrung.webp?v=2" alt="" decoding="async" style={{ filter: `brightness(${(0.4 + Number(bright) * 0.75).toFixed(2)})` }} />
      </div>
    )}
    {/* Over the fog, so it stays easy to read. */}
    <div className={`rm-pubdoor-front is-${state}`} style={box}>
      <button
        type="button"
        className="rm-stube-thing is-door"
        style={{ left: pc(LEAF.x / DOOR_W), top: pc(LEAF.y / HOBBY_H), width: pc(LEAF.w / DOOR_W), height: pc(LEAF.h / HOBBY_H), ['--rm-area' as string]: '#ffb347' }}
        onClick={onOpen}
        disabled={state !== 'shut'}
        aria-label={tr('Door to the pub S’Kneiple: go in', 'Tür zur Kneipe S’Kneiple: reingehen')}
      >
        <span className="rm-stube-label">👉 {tr('Come in!', 'Komm rein!')}</span>
      </button>
    </div>
    </>
  );
};
