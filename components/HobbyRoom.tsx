import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBackStep } from '../lib/backStep';
import type { RoomShot } from '../lib/daylight';
import { vibrate } from '../lib/haptics';
import { tr } from '../lib/i18n';
import { isEco } from '../lib/powerMode';
import { noise, ROOM_GAMES, tone, type RoomGameId } from '../lib/roomGames';
import { playTap } from '../lib/uiSounds';
import { LivePicture, PictureButton, useRestlessPictures } from './LivePicture';
import { NoticeList } from './NoticeList';
import { GamePlay } from './RoomGames';
import './hobbyRoom.css';

// The hobby room to the right of the Stube (Marco, 2026-12-27: "Vielleicht
// sollte die Stube auch dementsprechend größer gemacht werden … ein Tresen mit
// vielleicht einer Kaffeemaschine oder weiterem Inventar"): pinball, table
// football and darts to play, a counter whose coffee machine really brews, posters,
// and a notice with everything of back then to page through. One simply swipes on into it.
// Rendered by scripts/stube-hobby.py in the four lights of the Stube.

/** As wide as a wide Stube, in the pixels of the photos (1536 high). */
export const HOBBY_W = 2048;
const HOBBY_H = 1536;

type HobbyId = RoomGameId | 'coffee' | 'brands' | 'notice';
type Rect = [number, number, number, number];
/** From left to right; what is listed later lies in front. */
export const HOBBY_THINGS: { id: HobbyId; label: string; icon: string; color: string; at: Rect }[] = [
  { id: 'flipper', label: ROOM_GAMES.flipper.title, icon: ROOM_GAMES.flipper.icon, color: ROOM_GAMES.flipper.color, at: [95, 510, 480, 760] },
  { id: 'dart', label: ROOM_GAMES.dart.title, icon: ROOM_GAMES.dart.icon, color: ROOM_GAMES.dart.color, at: [622, 492, 208, 208] },
  { id: 'kicker', label: ROOM_GAMES.kicker.title, icon: ROOM_GAMES.kicker.icon, color: ROOM_GAMES.kicker.color, at: [335, 845, 632, 450] },
  { id: 'notice', label: tr('Notice', 'Aushang'), icon: '📌', color: '#fff1c4', at: [866, 486, 150, 200] },
  { id: 'brands', label: tr('Brands of old', 'Marken von früher'), icon: '🏷️', color: '#ffb347', at: [1046, 342, 724, 240] },
  { id: 'coffee', label: tr('Coffee', 'Kaffee'), icon: '☕', color: '#ffd9a0', at: [1186, 582, 280, 212] },
];
const pct = ([x, y, w, h]: Rect): React.CSSProperties => ({ left: `${(x / HOBBY_W) * 100}%`, top: `${(y / HOBBY_H) * 100}%`, width: `${(w / HOBBY_W) * 100}%`, height: `${(h / HOBBY_H) * 100}%` });

/** The living picture of the gaming corner, above the pinball machine. */
const PICTURE: Rect = [112, 306, 286, 186];

const BREW_MS = 4200;
const SAYINGS = [
  tr('Strong as a V8.', 'Stark wie ein V8.'),
  tr('Coffee’s ready!', 'Kaffee ist fertig!'),
  tr('Black as the night drive home.', 'Schwarz wie die Nachtfahrt nach Hause.'),
  tr('One sip and it’s 1985.', 'Ein Schluck, und es ist 1985.'),
  tr('With foam, like at the good café.', 'Mit Schaum, wie im guten Café.'),
];

/** Hiss, gurgle, drip, and a bell at the end; silent when sound is off. */
function brewSound(): number[] {
  noise(3200, 1.1, 0.12, 0.7, 0.25);
  const timers = Array.from({ length: 9 }, (_, i) => window.setTimeout(() => tone(150 + Math.random() * 130, 90, 0.09, 'sine', 0.13), 900 + i * 260 + Math.random() * 90));
  timers.push(window.setTimeout(() => noise(5200, 0.7, 0.08, 0.8, 0.1), 3200));
  timers.push(window.setTimeout(() => { tone(1568, 1568, 0.5, 'triangle', 0.12); vibrate(20); }, BREW_MS));
  return timers;
}

export const HobbyRoom: React.FC<{
  /** Where it begins, as a share of the whole width. */
  left: number;
  shots: { s: RoomShot; style: React.CSSProperties }[];
  /** One can stand in it: the landing is over and no area is open. */
  awake: boolean;
  weight: (s: RoomShot) => number;
}> = ({ left, shots, awake, weight }) => {
  const bright = (0.94 * weight('day') + 0.88 * weight('morning') + 0.72 * weight('evening') + 0.5 * weight('night')).toFixed(2);
  const [playing, setPlaying] = useState<RoomGameId | null>(null);
  const [brands, setBrands] = useState(false);
  const [cup, setCup] = useState<{ n: number; ready: boolean } | null>(null);
  const cups = useRef(Math.floor(Math.random() * SAYINGS.length));
  const timers = useRef<number[]>([]);
  useBackStep('rmHobby', !!playing || brands, () => {
    setPlaying(null);
    setBrands(false);
  });
  // Its pictures come once the landing is over: the phone has enough to do before.
  const [load, setLoad] = useState(false);
  useEffect(() => {
    if (awake) setLoad(true);
  }, [awake]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  useRestlessPictures(['rucker'], awake && load && !isEco());

  const brew = () => {
    if (cup && !cup.ready) return;
    timers.current.forEach((t) => window.clearTimeout(t));
    const n = ++cups.current;
    setCup({ n, ready: false });
    timers.current = [...brewSound(), window.setTimeout(() => setCup({ n, ready: true }), BREW_MS), window.setTimeout(() => setCup(null), BREW_MS + 6000)];
  };
  const tap = (id: HobbyId) => {
    playTap();
    if (id === 'coffee') brew();
    else if (id === 'brands' || id === 'notice') setBrands(true);
    else setPlaying(id);
  };

  return (
    <div className="rm-hobby" style={{ left: `${left * 100}%`, width: `${(1 - left) * 100}%` }}>
      {load && shots.map(({ s, style }) => <img key={s} src={`/stube/hobby/${s}.webp`} alt="" aria-hidden="true" decoding="async" className="rm-stube-photo" style={style} />)}
      <div className="rm-hobby-neon" style={pct([470, 330, 480, 130])} aria-hidden="true" />
      <div className="rm-hobby-glass" style={pct([366, 524, 206, 172])} aria-hidden="true" />
      {load && <LivePicture id="rucker" frame="schwarz" w={PICTURE[2]} h={PICTURE[3]} style={{ ...pct(PICTURE), zIndex: 3 }} bright={Number(bright)} still={!awake} />}
      {/* The notice hangs in the light of the room like the rest. */}
      <div className="rm-hobby-note" style={{ ...pct([866, 486, 150, 200]), filter: `brightness(${bright})` }} aria-hidden="true">
        <b>{tr('All of back then', 'Alles von damals')}</b>
        <i /><i /><i /><i /><i />
      </div>
      {cup && (
        <div className={`rm-hobby-steam${cup.ready ? ' is-ready' : ''}`} style={pct([1206, 470, 240, 300])} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ left: `${14 + i * 15}%`, animationDelay: `${i * 0.37}s` }} />)}
        </div>
      )}
      <PictureButton id="rucker" className="rm-stube-thing is-picture" style={{ ...pct(PICTURE), ['--rm-area' as string]: '#ffd36b' }} />
      {HOBBY_THINGS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`rm-stube-thing is-hobby-${t.id}`}
          style={{ ...pct(t.at), ['--rm-area' as string]: t.color }}
          onClick={() => tap(t.id)}
          aria-label={t.id === 'coffee' ? tr('Coffee machine: make a coffee', 'Kaffeemaschine: Kaffee kochen') : t.id === 'notice' ? tr('Notice: all of back then', 'Aushang: alles von damals') : t.id === 'brands' ? tr('Posters: brands of old', 'Plakate: Marken von früher') : tr(`Play ${t.label}`, `${t.label} spielen`)}
        >
          <span className="rm-stube-label">{t.icon} {t.label}</span>
        </button>
      ))}
      {cup?.ready && <p className="rm-hobby-say" role="status" style={{ left: `${(1326 / HOBBY_W) * 100}%`, top: `${(560 / HOBBY_H) * 100}%` }}>☕ {SAYINGS[cup.n % SAYINGS.length]}</p>}
      {playing && createPortal(<GamePlay key={playing} id={playing} onClose={() => { playTap(); setPlaying(null); }} />, document.body)}
      {brands && createPortal(<NoticeList onClose={() => setBrands(false)} />, document.body)}
    </div>
  );
};
