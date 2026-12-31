import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useBackStep } from '../lib/backStep';
import type { RoomShot } from '../lib/daylight';
import { vibrate, vibrateTick } from '../lib/haptics';
import { tr } from '../lib/i18n';
import { noise, ROOM_GAMES, tone, type RoomGameId } from '../lib/roomGames';
import { burp, clink, doorSound, setInPub, togglePubMusic, usePubMusic } from '../lib/pubSound';
import { playTap } from '../lib/uiSounds';
import { Post, Taproom, TAPROOM_W } from './Annexes';
import { FramedPaper, PaperButton } from './Newspaper';
import { NoticeList } from './NoticeList';
import { OldPosters } from './OldPosters';
import { PoolBoard, PoolBoardSheet, usePoolTable } from './PoolBoard';
import { PubGuests } from './PubGuests';
import { GamePlay } from './RoomGames';
import './hobbyRoom.css';

// The hobby room to the right of the Stube (Marco, 2026-12-27: "Vielleicht
// sollte die Stube auch dementsprechend größer gemacht werden … ein Tresen mit
// vielleicht einer Kaffeemaschine oder weiterem Inventar"): pinball, table
// football and darts to play, a counter whose coffee machine really brews, posters,
// and a notice with everything of back then to page through. One simply swipes on into it.
// Since 2026-12-28 it is a small corner pub ("Wenn man in den Hobbyraum geht,
// soll es sein als ob man in eine kleine Eckkneipe in einer Stadt geht"): one
// old bulb, smoke in the air, ashtrays, a beer tap, worn stools and a music box
// (lib/pubSound.ts), one to three regulars at the counter (components/PubGuests.tsx)
// and, in the back room, a pool table. Outside everything is as before.
// Rendered by scripts/stube-hobby.py in the four lights of the Stube.

/** The bar: as wide as a wide Stube, in the pixels of the photos (1536 high). */
export const PUB_W = 2048;
/** On its right the taproom (components/Annexes.tsx), then the back room with the pool table (scripts/stube-billard.py). */
const BACK_AT = PUB_W + TAPROOM_W;
const BACK_W = 1000;
export const HOBBY_W = BACK_AT + BACK_W;
/** The middle of the taproom. */
export const TAPROOM_AT = PUB_W + TAPROOM_W / 2;
export const HOBBY_H = 1536;

type HobbyId = RoomGameId | 'board' | 'coffee' | 'brands' | 'notice' | 'beer' | 'music';
type Rect = [number, number, number, number];
/** The slate behind the pool table, in the pixels of the back room (scripts/stube-billard.py). */
const BOARD_AT: Rect = [353, 487, 294, 263];
/** From left to right; what is listed later lies in front. */
export const HOBBY_THINGS: { id: HobbyId; label: string; icon: string; color: string; at: Rect }[] = [
  { id: 'flipper', label: ROOM_GAMES.flipper.title, icon: ROOM_GAMES.flipper.icon, color: ROOM_GAMES.flipper.color, at: [95, 510, 480, 760] },
  { id: 'dart', label: ROOM_GAMES.dart.title, icon: ROOM_GAMES.dart.icon, color: ROOM_GAMES.dart.color, at: [622, 492, 208, 208] },
  { id: 'kicker', label: ROOM_GAMES.kicker.title, icon: ROOM_GAMES.kicker.icon, color: ROOM_GAMES.kicker.color, at: [335, 845, 632, 450] },
  { id: 'notice', label: tr('Notice', 'Aushang'), icon: '📌', color: '#fff1c4', at: [866, 486, 150, 200] },
  { id: 'brands', label: tr('Brands of old', 'Marken von früher'), icon: '🏷️', color: '#ffb347', at: [1046, 310, 724, 272] },
  { id: 'coffee', label: tr('Coffee', 'Kaffee'), icon: '☕', color: '#ffd9a0', at: [1186, 582, 280, 212] },
  { id: 'beer', label: tr('Beer tap', 'Zapfhahn'), icon: '🍺', color: '#f0a52a', at: [1474, 600, 230, 196] },
  { id: 'music', label: tr('Music box', 'Musikbox'), icon: '🎶', color: '#ff8a1f', at: [1792, 562, 242, 584] },
  { id: 'board', label: tr('Best players', 'Bestenliste'), icon: '🏆', color: '#ffd23f', at: [BACK_AT + BOARD_AT[0], ...BOARD_AT.slice(1)] as Rect },
  { id: 'billard', label: ROOM_GAMES.billard.title, icon: ROOM_GAMES.billard.icon, color: ROOM_GAMES.billard.color, at: [BACK_AT + 97, 851, 806, 460] },
];
const place = (full: number, from = 0) => ([x, y, w, h]: Rect): React.CSSProperties => ({ left: `${((x - from) / full) * 100}%`, top: `${(y / HOBBY_H) * 100}%`, width: `${(w / full) * 100}%`, height: `${(h / HOBBY_H) * 100}%` });

const pct = place(PUB_W);
const back = place(BACK_W, BACK_AT);

/** The newspaper of the gaming corner, above the pinball machine. */
const PICTURE: Rect = [112, 306, 286, 186];

/** Where a cigarette burns, in the pixels of the photo. */
const SMOKES: [number, number, number][] = [[1236, 783, 1], [1493, 784, 0.85], [1026, 1040, 1.15]];
/** The bulb. */
const BULB: Rect = [799, 224, 400, 400];

const TOASTS = [
  tr('Cheers! Next round’s on the house.', 'Prost! Die nächste Runde geht aufs Haus.'),
  tr('A proper Pils takes seven minutes.', 'Ein gutes Pils braucht sieben Minuten.'),
  tr('I’ll put it on your beer mat.', 'Ich mach dir ’nen Strich auf den Deckel.'),
  tr('The usual?', 'Wie immer?'),
  tr('Last orders? Not for a long time yet.', 'Letzte Runde? Noch lange nicht.'),
];
/** The tap opens, it runs into the glass, foam, and the glass on the counter. */
function pourSound(): number[] {
  noise(1500, 0.08, 0.2, 1.5);
  noise(1900, 1.7, 0.11, 0.9, 0.2);
  const timers = Array.from({ length: 10 }, (_, i) => window.setTimeout(() => { tone(260 + i * 38, 300 + i * 42, 0.09, 'sine', 0.07); vibrateTick(); }, 180 + i * 150));
  timers.push(window.setTimeout(() => { tone(2300, 2280, 0.35, 'sine', 0.09); noise(300, 0.07, 0.35, 1); vibrate([90, 60, 160]); }, POUR_MS));
  return timers;
}

const POUR_MS = 1900;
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
  const timers = Array.from({ length: 9 }, (_, i) => window.setTimeout(() => { tone(150 + Math.random() * 130, 90, 0.09, 'sine', 0.13); vibrateTick(); }, 900 + i * 260 + Math.random() * 90));
  timers.push(window.setTimeout(() => noise(5200, 0.7, 0.08, 0.8, 0.1), 3200));
  timers.push(window.setTimeout(() => { tone(1568, 1568, 0.5, 'triangle', 0.12); vibrate([90, 60, 160]); }, BREW_MS));
  return timers;
}

export const HobbyRoom: React.FC<{
  /** Where it begins, as a share of the whole width. */
  left: number;
  shots: { s: RoomShot; style: React.CSSProperties }[];
  /** One can stand in it: the landing is over and no area is open. */
  awake: boolean;
  weight: (s: RoomShot) => number;
  /** One stands in it, having gone through the door (components/PubDoor.tsx). */
  inside: boolean;
  /** The door is shut and one stands outside. */
  shut: boolean;
}> = ({ left, shots, awake, weight, inside, shut }) => {
  const bright = (0.84 * weight('day') + 0.78 * weight('morning') + 0.74 * weight('evening') + 0.6 * weight('night')).toFixed(2);
  const [playing, setPlaying] = useState<RoomGameId | null>(null);
  const [brands, setBrands] = useState(false);
  const [board, setBoard] = useState(false);
  const table = usePoolTable(inside && !playing);
  const [cup, setCup] = useState<{ n: number; ready: boolean; beer?: boolean } | null>(null);
  const cups = useRef(Math.floor(Math.random() * SAYINGS.length));
  const timers = useRef<number[]>([]);
  const music = usePubMusic();
  // The door: bell and light on the way in, everything as before on the way out.
  const was = useRef(false);
  useEffect(() => {
    setInPub(inside);
    if (inside !== was.current) doorSound(inside);
    was.current = inside;
  }, [inside]);
  useEffect(() => () => setInPub(false), []);
  useBackStep('rmHobby', !!playing || brands || board, () => {
    setPlaying(null);
    setBoard(false);
    setBrands(false);
  });
  // Its pictures come once the landing is over: the phone has enough to do before.
  const [load, setLoad] = useState(false);
  useEffect(() => {
    if (awake) setLoad(true);
  }, [awake]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const brew = () => {
    if (cup && !cup.ready) return;
    timers.current.forEach((t) => window.clearTimeout(t));
    const n = ++cups.current;
    setCup({ n, ready: false });
    timers.current = [...brewSound(), window.setTimeout(() => setCup({ n, ready: true }), BREW_MS), window.setTimeout(() => setCup(null), BREW_MS + 6000)];
  };
  const pour = () => {
    if (cup && !cup.ready) return;
    timers.current.forEach((t) => window.clearTimeout(t));
    const n = ++cups.current;
    setCup({ n, ready: false, beer: true });
    timers.current = [...pourSound(), window.setTimeout(() => { setCup({ n, ready: true, beer: true }); void clink(true); }, POUR_MS), window.setTimeout(() => {
      setCup(null);
      // Drunk up, and every other time one hears it.
      if (n % 2) return;
      void burp(true);
      vibrate([220, 40, 160, 40, 120]);
    }, POUR_MS + 5000)];
  };
  const tap = (id: HobbyId) => {
    playTap();
    if (id === 'coffee') brew();
    else if (id === 'beer') pour();
    else if (id === 'music') togglePubMusic();
    else if (id === 'brands' || id === 'notice') setBrands(true);
    else if (id === 'board') setBoard(true);
    else setPlaying(id);
  };

  return (
    <div className={`rm-hobby${inside ? ' is-inside' : ''}${shut ? ' is-shut' : ''}`} style={{ left: `${left * 100}%`, width: `${(1 - left) * 100}%` }}>
      <div className="rm-hobby-main" style={{ width: `${(PUB_W / HOBBY_W) * 100}%` }}>
      {load && shots.map(({ s, style }) => <img key={s} src={`/stube/hobby/${s}.webp`} alt="" aria-hidden="true" decoding="async" className="rm-stube-photo" style={style} />)}
      <div className="rm-hobby-glass" style={pct([366, 524, 206, 172])} aria-hidden="true" />
      {load && <FramedPaper id="pong" frame="schwarz" w={PICTURE[2]} h={PICTURE[3]} style={{ ...pct(PICTURE), zIndex: 3 }} bright={Number(bright)} />}
      {/* The notice hangs in the light of the room like the rest. */}
      <div className="rm-hobby-note" style={{ ...pct([866, 486, 150, 200]), filter: `brightness(${(Number(bright) * 0.86).toFixed(2)}) sepia(0.55) saturate(1.45) hue-rotate(-8deg)` }} aria-hidden="true">
        <b>{tr('All of back then', 'Alles von damals')}</b>
        <i /><i /><i /><i /><i />
      </div>
      {cup && !cup.beer && (
        <div className={`rm-hobby-steam${cup.ready ? ' is-ready' : ''}`} style={pct([1206, 470, 240, 300])} aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ left: `${14 + i * 15}%`, animationDelay: `${i * 0.37}s` }} />)}
        </div>
      )}
      {cup?.beer && !cup.ready && <div className="rm-pub-pour" style={pct([1528, 706, 7, 62])} aria-hidden="true" />}
      {load && !shut && <PubGuests pct={pct} bright={(1.3 * weight('day') + 1.25 * weight('morning') + 1.2 * weight('evening') + weight('night')).toFixed(2)} />}
      {load && (
        <div className="rm-pub-air" aria-hidden="true">
          <i className="rm-pub-bulb" style={pct(BULB)} />
          {music && <i className="rm-pub-box" style={pct([1770, 540, 286, 620])} />}
          {SMOKES.map(([x, y, k], i) => <span key={i} className="rm-pub-thread" style={{ ...pct([x - 40 * k, y - 330 * k, 80 * k, 330 * k]), ['--rm-i' as string]: i }}><img src="/stube/hobby/faden.webp" alt="" /></span>)}
          <img className="rm-pub-smoke" src="/stube/hobby/schwaden.webp" alt="" />
          <img className="rm-pub-smoke is-second" src="/stube/hobby/schwaden.webp" alt="" />
          <i className="rm-pub-dip" />
        </div>
      )}
      <PaperButton id="pong" className="rm-stube-thing is-picture" style={{ ...pct(PICTURE), ['--rm-area' as string]: '#ffd36b' }} />
      {HOBBY_THINGS.filter((t) => t.at[0] < PUB_W).map((t) => (
        <button
          key={t.id}
          type="button"
          className={`rm-stube-thing is-hobby-${t.id}`}
          style={{ ...pct(t.at), ['--rm-area' as string]: t.color }}
          onClick={() => tap(t.id)}
          aria-pressed={t.id === 'music' ? music : undefined}
          aria-label={t.id === 'beer' ? tr('Beer tap: pour a beer', 'Zapfhahn: ein Bier zapfen') : t.id === 'music' ? tr('Music box: pub music', 'Musikbox: Kneipenmusik') : t.id === 'coffee' ? tr('Coffee machine: make a coffee', 'Kaffeemaschine: Kaffee kochen') : t.id === 'notice' ? tr('Notice: all of back then', 'Aushang: alles von damals') : t.id === 'brands' ? tr('Posters: brands of old', 'Plakate: Marken von früher') : tr(`Play ${t.label}`, `${t.label} spielen`)}
        >
          <span className="rm-stube-label">{t.icon} {t.label}{t.id === 'music' && !music ? tr(' (off)', ' (aus)') : ''}</span>
        </button>
      ))}
      {load && <OldPosters pct={pct} bright={bright} inside={inside} onAll={() => setBrands(true)} />}
      {cup?.ready && <p className="rm-hobby-say" role="status" style={{ left: `${((cup.beer ? 1588 : 1326) / PUB_W) * 100}%`, top: `${((cup.beer ? 584 : 560) / HOBBY_H) * 100}%` }}>{cup.beer ? '🍺' : '☕'} {(cup.beer ? TOASTS : SAYINGS)[cup.n % SAYINGS.length]}</p>}
      </div>
      <Taproom left={PUB_W / HOBBY_W} width={TAPROOM_W / HOBBY_W} shots={shots} load={load} />
      {load && [PUB_W - 34, BACK_AT - 126].map((x) => <Post key={x} at={x} all={HOBBY_W} bright={Number(bright) * 0.95} />)}
      <div className="rm-hobby-back" style={{ left: `${(BACK_AT / HOBBY_W) * 100}%`, width: `${(BACK_W / HOBBY_W) * 100}%` }}>
        {load && shots.map(({ s, style }) => <img key={s} src={`/stube/billard/${s}.webp?v=2`} alt="" aria-hidden="true" decoding="async" className="rm-stube-photo" style={style} />)}
        {load && (
          <div className="rm-pub-air" aria-hidden="true">
            <i className="rm-pub-cone" />
            <img className="rm-pub-smoke is-back" src="/stube/hobby/schwaden.webp" alt="" />
            <span className="rm-pub-thread" style={{ ...back([BACK_AT + 706, 440, 66, 272]), ['--rm-i' as string]: 2 }}><img src="/stube/hobby/faden.webp" alt="" /></span>
          </div>
        )}
        {load && <PoolBoard table={table} style={{ ...back([BACK_AT + BOARD_AT[0], ...BOARD_AT.slice(1)] as Rect), filter: `brightness(${(0.4 + Number(bright) * 0.75).toFixed(2)})` }} />}
        {HOBBY_THINGS.filter((t) => t.at[0] >= PUB_W).map((t) => (
          <button key={t.id} type="button" className={`rm-stube-thing is-hobby-${t.id}`} style={{ ...back(t.at), ['--rm-area' as string]: t.color }} onClick={() => tap(t.id)} aria-label={t.id === 'board' ? tr('Best pool players: open the table', 'Bestenliste Billard: genauer ansehen') : tr('Play pool', 'Billard spielen')}>
            <span className="rm-stube-label">{t.icon} {t.label}</span>
          </button>
        ))}
      </div>
      {playing && createPortal(<GamePlay key={playing} id={playing} onClose={() => { playTap(); setPlaying(null); }} />, document.body)}
      {board && createPortal(<PoolBoardSheet table={table} onClose={() => setBoard(false)} onPlay={() => { setBoard(false); setPlaying('billard'); }} />, document.body)}
      {brands && createPortal(<NoticeList onClose={() => setBrands(false)} />, document.body)}
    </div>
  );
};
