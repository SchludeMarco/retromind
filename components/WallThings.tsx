import React from 'react';
import type { RoomShot } from '../lib/daylight';
import type { StubeRoomId } from '../lib/stubeRoom';
import { SHINES, wallOf } from '../lib/wallThings';
import { LivePicture, PictureButton, useRestlessPictures } from './LivePicture';
import SIZES from '../lib/wallSizes.json';

const sizes = SIZES as Record<string, number[]>;
const SHOTS: RoomShot[] = ['morning', 'day', 'evening', 'night'];
/** How bright and how warm the wall is in each photo, compared with the day. */
const LIGHT: Record<RoomShot, [bright: number, warm: number]> = { morning: [0.88, 0.22], day: [1, 0], evening: [0.8, 0.32], night: [0.34, 0.3] };

export const lightOf = (weight: (s: RoomShot) => number): [bright: number, warm: number] =>
  [0, 1].map((k) => SHOTS.reduce((sum, s) => sum + LIGHT[s][k] * weight(s), 0)) as [number, number];

/** The things of the decade on the walls (lib/wallThings.ts). `pct` and `deep` place them like the rest of the room. */
export const WallThings: React.FC<{
  roomId: StubeRoomId;
  year: number;
  weight: (s: RoomShot) => number;
  pct: (x: number, y: number, w: number, h: number) => React.CSSProperties;
  deep: React.CSSProperties;
  /** The colour of the wallpaper and how strongly it lies over the photo. */
  tint: string | null;
  tinted: number;
  /** Something lies over the room: the pictures rest. */
  paused: boolean;
}> = ({ roomId, year, weight, pct, deep, tint, tinted, paused }) => {
  const { things, pictures, bare = [] } = wallOf(roomId, year);
  useRestlessPictures(pictures.map(([id]) => id), !paused);
  const [bright, warm] = lightOf(weight);
  return (
    <div className="rm-wall-things" aria-hidden="true">
      {bare.map((name) => {
        const [x, y, w, h] = sizes[name];
        return SHOTS.filter((s) => weight(s) > 0).map((s) => (
          <img key={`${name}-${s}`} src={`/stube/wand/${name}-${s}.webp`} alt="" decoding="async" className="rm-wall-thing rm-deep" style={{ ...pct(x, y, w, h), ...deep, opacity: weight(s) > 0.5 ? 1 : weight(s) * 2 }} />
        ));
      })}
      {tint && bare.map((name) => {
        const [x, y, w, h] = sizes[name];
        const mask = `url(/stube/wand/${name}-day.webp)`;
        return <div key={`${name}-tint`} className="rm-stube-tint rm-wall-thing rm-deep" style={{ inset: 'auto', ...pct(x, y, w, h), ...deep, backgroundColor: tint, opacity: tinted, WebkitMaskImage: mask, maskImage: mask }} />;
      })}
      {things.map(([name, x, y, size]) => {
        const [w, h] = sizes[name].map((v) => v * size);
        const own = SHINES.has(name);
        const b = own ? Math.max(bright < 0.6 ? 1.12 : 0.95, bright) : bright;
        return (
          <img
            key={`${name}-${x}`}
            src={`/stube/wand/${name}.webp`}
            alt=""
            decoding="async"
            className="rm-wall-thing rm-deep"
            style={{ ...pct(x - w / 2, y - h / 2, w, h), ...deep, filter: `brightness(${b.toFixed(2)}) sepia(${(own ? 0 : warm).toFixed(2)})${own && bright < 0.6 ? ' drop-shadow(0 0 10px rgb(255 190 240 / 0.75))' : ''}` }}
          />
        );
      })}
      {pictures.map(([id, frame, x, y, w, h]) => (
        <LivePicture key={id} id={id} frame={frame} w={w} h={h} className="rm-deep" style={{ ...pct(x, y, w, h), ...deep }} bright={bright} warm={warm} still={paused} />
      ))}
    </div>
  );
};

/** Where one taps the living pictures; they lie in the layer of the tap areas. */
export const WallPictureButtons: React.FC<{ roomId: StubeRoomId; year: number; pct: (x: number, y: number, w: number, h: number) => React.CSSProperties; deep: React.CSSProperties; onPlay: (x: number) => void }> = ({ roomId, year, pct, deep, onPlay }) => (
  <>
    {wallOf(roomId, year).pictures.map(([id, , x, y, w, h]) => (
      <PictureButton key={id} id={id} className="rm-stube-thing rm-deep is-picture" style={{ ...pct(x, y, w, h), ...deep, ['--rm-area' as string]: '#ffd36b' }} onPlay={() => onPlay(x + w / 2)} />
    ))}
  </>
);
