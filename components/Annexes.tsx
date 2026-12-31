import React from 'react';
import type { RoomShot } from '../lib/daylight';
import './annexes.css';

// More space (Marco, 2026-12-31: "Die Stube in RetroMind kommt mir wirklich
// ziemlich eingeengt vor … das sollte viel weitläufiger sein, zumal der extra
// s Kneiple Bereich ebenfalls zu winzig erscheint"): between the Stube and the
// hall it goes on into a room with an open fire, and in the pub a taproom lies
// between the bar and the pool table. Both open into the depth, their back walls
// metres behind the others. Rendered by scripts/stube-weite.py, 1536 pixels high.

export const HEARTH_W = 1400;
export const TAPROOM_W = 1800;
const H = 1536;

type Rect = [number, number, number, number];
const at = (W: number) => ([x, y, w, h]: Rect): React.CSSProperties => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });
const hearth = at(HEARTH_W);
const taproom = at(TAPROOM_W);

interface Props {
  /** Where it begins and how wide it is, as shares of what it lies in. */
  left: number;
  width: number;
  shots: { s: RoomShot; style: React.CSSProperties }[];
  load: boolean;
}

const Pictures: React.FC<Pick<Props, 'shots' | 'load'> & { dir: string }> = ({ shots, load, dir }) => (
  <>{load && shots.map(({ s, style }) => <img key={s} src={`/stube/${dir}/${s}.webp`} alt="" decoding="async" className="rm-stube-photo" style={style} />)}</>
);

/** An old post in front of the seam of two rooms (scripts/stube-balken.py, 160 pixels wide
 *  with its shadow): `at` in pixels of `all`, `bright` as the walls beside it. */
export const Post: React.FC<{ at: number; all: number; bright: number }> = ({ at: x, all, bright }) => (
  <img className="rm-post" src="/stube/balken.webp" alt="" aria-hidden="true" decoding="async" style={{ left: `${(x / all) * 100}%`, width: `${(160 / all) * 100}%`, filter: `brightness(${bright.toFixed(2)})` }} />
);

/** The room with the open fire. dim: how much the Stube is darkened, this room with it. */
export const Hearth: React.FC<Props & { dim: number; paused: boolean }> = ({ left, width, shots, load, dim, paused }) => (
  <div className={`rm-annex${paused ? ' is-paused' : ''}`} style={{ left: `${left * 100}%`, width: `${width * 100}%` }} aria-hidden="true">
    <Pictures dir="kamin" shots={shots} load={load} />
    <div className="rm-annex-dim" style={{ opacity: dim }} />
    {load && (
      <>
        <i className="rm-hearth-glow" style={hearth([200, 480, 1000, 760])} />
        <div className="rm-hearth-fire" style={hearth([612, 742, 176, 134])}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <i key={i} style={{ ['--rm-i' as string]: i }} />)}
        </div>
        <i className="rm-hearth-lamp" style={hearth([931, 409, 400, 400])} />
      </>
    )}
  </div>
);

/** Lamps over the tables and the stove door, in the pixels of the picture. */
const LAMPS: Rect[] = [[404, 464, 240, 240], [802, 465, 240, 240], [521, 379, 320, 320], [1160, 400, 300, 300]];

export const Taproom: React.FC<Props> = ({ left, width, shots, load }) => (
  <div className="rm-annex is-taproom" style={{ left: `${left * 100}%`, width: `${width * 100}%` }} aria-hidden="true">
    <Pictures dir="gaststube" shots={shots} load={load} />
    {load && (
      <div className="rm-pub-air">
        {LAMPS.map((r, i) => <i key={i} className="rm-taproom-lamp" style={{ ...taproom(r), ['--rm-i' as string]: i }} />)}
        <i className="rm-taproom-stove" style={taproom([1191, 700, 300, 300])} />
        <img className="rm-pub-smoke" src="/stube/hobby/schwaden.webp" alt="" />
        <img className="rm-pub-smoke is-second" src="/stube/hobby/schwaden.webp" alt="" />
      </div>
    )}
  </div>
);
