import React from 'react';
import type { RoomShot } from '../lib/daylight';
import { tr } from '../lib/i18n';
import type { DoorState } from './PubDoor';
import { STREET_W } from './Street';
import './frontDoor.css';

// The end of the house, right of the room with the fire. Marco, 2026-12-31: "Rechts am
// Kaminzimmer sollte eine Tür sein, die man öffnen muss, um nach draußen zu kommen, um
// dann Richtung Kneipe zu laufen". Until one opens it the view ends here. Rendered by
// scripts/stube-weite.py (diele); as with the pub's door, the leaf is the same picture
// once more, cut out, so it can swing (components/pubDoor.css).

/** The hallway, in the pixels of the photos (1536 high). */
export const FRONT_W = 900;
const H = 1536;
const LEAF = { x: 415, y: 474, w: 266, h: 566 };
/** The middle of the door, as shares of the hallway. */
export const FRONT_AT = { x: (LEAF.x + LEAF.w / 2) / FRONT_W, y: (LEAF.y + LEAF.h / 2) / H };
const pc = (v: number) => `${v * 100}%`;
const leafBox: React.CSSProperties = { left: pc(LEAF.x / FRONT_W), top: pc(LEAF.y / H), width: pc(LEAF.w / FRONT_W), height: pc(LEAF.h / H) };

export const FrontDoor: React.FC<{
  left: number;
  width: number;
  shots: { s: RoomShot; style: React.CSSProperties }[];
  weight: (s: RoomShot) => number;
  /** How much the Stube is darkened, the hallway with it. */
  dim: number;
  state: DoorState;
  load: boolean;
  /** One is outside: nothing of it can be reached. */
  away: boolean;
  onOpen: () => void;
}> = ({ left, width, shots, weight, dim, state, load, away, onOpen }) => {
  const bright = (1 * weight('day') + 0.9 * weight('morning') + 0.8 * weight('evening') + 0.6 * weight('night')).toFixed(2);
  const pictures = (dir: string) => load && shots.map(({ s, style }) => <img key={s} src={`/stube/${dir}/${s}.webp`} alt="" decoding="async" className="rm-stube-photo" style={style} />);
  const box = { left: pc(left), width: pc(width) };
  return (
    <>
      <div className={`rm-pubdoor rm-front is-${state}`} style={{ ...box, transformOrigin: `${pc(FRONT_AT.x)} ${pc(FRONT_AT.y)}` }} aria-hidden="true">
        <div className="rm-pubdoor-wall">{pictures('diele')}</div>
        <div className="rm-pubdoor-hole" style={leafBox}>
          {/* What one sees through it: the new end of the street. */}
          {state !== 'shut' && <div className="rm-front-street" style={{ width: pc((STREET_W / LEAF.w) * 0.6) }}>{pictures('strasse')}</div>}
          <div className="rm-pubdoor-leaf">
            <div className="rm-pubdoor-cut">
              <div style={{ position: 'absolute', left: pc(-LEAF.x / LEAF.w), top: pc(-LEAF.y / LEAF.h), width: pc(FRONT_W / LEAF.w), height: pc(H / LEAF.h) }}>{pictures('diele')}</div>
            </div>
            <i className="rm-pubdoor-handle" style={{ filter: `brightness(${bright})` }} />
          </div>
        </div>
        <div className="rm-pubdoor-dim" style={{ opacity: dim }} />
      </div>
      <div className={`rm-pubdoor-front rm-front-call is-${state}`} style={box} inert={away}>
        <button type="button" className="rm-stube-thing is-door" style={{ ...leafBox, ['--rm-area' as string]: '#ffd36b' }} onClick={onOpen} disabled={state !== 'shut'} aria-label={tr('Front door: open it and go out onto the street', 'Haustür: öffnen und raus auf die Straße')}>
          <span className="rm-stube-label">🚪 {tr('Open up!', 'Mach auf!')}</span>
        </button>
      </div>
    </>
  );
};
