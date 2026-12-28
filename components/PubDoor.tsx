import React from 'react';
import type { RoomShot } from '../lib/daylight';
import { tr } from '../lib/i18n';
import { HOBBY_H, HOBBY_W } from './HobbyRoom';

// The door between the Stube and the corner pub (Marco, 2026-12-28: "Um in den
// Hobbyraum zu kommen muss man erst durch eine Tür"), with the sign he made for
// it, "ruhig ein kleines bisschen schief". Rendered by scripts/stube-door.py;
// the leaf is the same picture once more, cut out, so it can swing.

/** The piece of hall with the door, in the pixels of the photos (1536 high). */
export const DOOR_W = 820;
const LEAF = { x: 328, y: 408, w: 366, h: 777 };
/** The middle of the door, as shares of its piece of hall. */
export const DOOR_AT = { x: (LEAF.x + LEAF.w / 2) / DOOR_W, y: (LEAF.y + LEAF.h / 2) / HOBBY_H };
const pc = (v: number) => `${v * 100}%`;

export type DoorState = 'shut' | 'opening' | 'closing';

export const PubDoor: React.FC<{
  left: number;
  width: number;
  shots: { s: RoomShot; style: React.CSSProperties }[];
  weight: (s: RoomShot) => number;
  state: DoorState;
  load: boolean;
  onOpen: () => void;
}> = ({ left, width, shots, weight, state, load, onOpen }) => {
  const bright = (0.96 * weight('day') + 0.9 * weight('morning') + 0.72 * weight('evening') + 0.5 * weight('night')).toFixed(2);
  const pictures = (style?: React.CSSProperties) => load && shots.map(({ s, style: own }) => <img key={s} src={`/stube/tuer/${s}.webp`} alt="" decoding="async" className="rm-stube-photo" style={{ ...own, ...style }} />);
  return (
    <div className={`rm-pubdoor is-${state}`} style={{ left: pc(left), width: pc(width), transformOrigin: `${pc(DOOR_AT.x)} ${pc(DOOR_AT.y)}` }}>
      <div className="rm-pubdoor-wall" aria-hidden="true">{pictures()}</div>
      <div className="rm-pubdoor-hole" style={{ left: pc(LEAF.x / DOOR_W), top: pc(LEAF.y / HOBBY_H), width: pc(LEAF.w / DOOR_W), height: pc(LEAF.h / HOBBY_H) }} aria-hidden="true">
        {/* What one sees through it: the counter under the bulb. */}
        {load && state !== 'shut' && <img className="rm-pubdoor-pub" src="/stube/hobby/evening.webp" alt="" style={{ width: pc((HOBBY_W / LEAF.w) * 0.62) }} />}
        <div className="rm-pubdoor-leaf">
          <div className="rm-pubdoor-cut">
            {/* The whole picture, moved so that only the leaf shows. */}
            <div style={{ position: 'absolute', left: pc(-LEAF.x / LEAF.w), top: pc(-LEAF.y / LEAF.h), width: pc(DOOR_W / LEAF.w), height: pc(HOBBY_H / LEAF.h) }}>{pictures()}</div>
          </div>
          {load && <img className="rm-pubdoor-sign" src="/stube/hobby/schild.webp" alt="" style={{ filter: `brightness(${bright})` }} />}
          <i className="rm-pubdoor-handle" style={{ filter: `brightness(${bright})` }} />
        </div>
      </div>
      <i className="rm-pubdoor-slit" style={{ left: pc((LEAF.x - 20) / DOOR_W), top: pc((LEAF.y + LEAF.h - 14) / HOBBY_H), width: pc((LEAF.w + 40) / DOOR_W), height: pc(70 / HOBBY_H) }} aria-hidden="true" />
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
  );
};
