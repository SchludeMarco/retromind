import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MusicBar, musicPanelOpen } from './MusicBar';
import { tr } from '../lib/i18n';
import { playPop, playTap } from '../lib/uiSounds';
import { clock, roomShots, useDaylight, useStreetLight, type Daylight, type RoomShot } from '../lib/daylight';
import { useWindowWeather } from '../lib/weather';
import { setStubeRoom, stubeRoomKind, useStubeRoom, type StubeRoomId, type StubeRoomKind } from '../lib/stubeRoom';
import { useStubeTime, useStubeTints, type StubeTints } from '../lib/stubeStyle';
import { useEffectLevel } from '../lib/powerMode';
import { WallPaperButtons, WallThings } from './WallThings';
import { StubeWind, deepVar, roomWidth, type WindRoom } from './StubeWind';
import { useStubePan } from './useStubePan';
import { EngineSwitch } from './EngineSwitch';
import { PartySwitch, StubeGlow } from './StubeGlow';
import { FilmLayer } from './FilmLayer';
import { Afterburner } from './Afterburner';
import { LandingCall } from './LandingCall';
import { BlitzMission } from './BlitzMission';
import { TopicCheck } from './TopicCheck';
import { tuneTv } from './StubeTv';
import { CeilingTv } from './CeilingTv';
import { Hearth, Post, HEARTH_W } from './Annexes';
import { HOBBY_THINGS, HOBBY_W, HobbyRoom, TAPROOM_AT } from './HobbyRoom';
import { Street, STREET_W } from './Street';
import { vibrate } from '../lib/haptics';
import { gustFelt, gustSound, readyGust, setStreet, streetStep } from '../lib/streetSound';
import { pushWind, useStreetRain } from '../lib/streetWeather';
import { SongCard } from './StreetRadio';
import { MusicAsk } from './MusicAsk';
import { restartStreetSongs, setStreetBirthYear } from '../lib/streetSongs';
import { saveYouthMusic, youthMusic } from '../lib/youthBands';
import { WayCard } from './WayThings';
import { wayMemoryId, type WayThing } from '../lib/wayThings';
import { ExitAsk, StreetWeather } from './StreetWeather';
import { FRONT_AT, FRONT_W, FrontDoor } from './FrontDoor';
import { DOOR_AT, DOOR_W, PubDoor, type DoorState } from './PubDoor';
import './pubDoor.css';
import { frontSound, gateSound, leaveSound, openSound, setNearPub, setPubOpening, stepSound } from '../lib/pubSound';
import { useTopic, type Place } from '../lib/topics';
import type { Sparte } from '../phases/ExplorationPhase';
import type { CapturedMemory } from '../types';
import { anythingToAsk, hasGameYouth, useGameYouth } from '../lib/gameYouth';
import { Speedometer, type SpeedTask } from './Speedometer';
import { useBackStep } from '../lib/backStep';
import { YearPicker, type JumpProps } from './YearPicker';
import { gas, useSpeedo, type GasId } from '../lib/speedo';
import { redThread } from '../lib/redThread';
import './redThread.css';
import { loadThingFilms, playThingFilm, warmThingFilm } from '../lib/thingFilms';
import { BURN_MS, endLanding, fireNos, landingFull, roomMounted, skipLights, startMission, startTopics, useLanding } from '../lib/landing';
import { lazyLoad } from '../lib/lazyLoad';
import type { TourId } from '../lib/quickTour';
import './stubeHub.css';
import { TourButton } from './TourButton';
import { useRoomCall, type Caller } from './useRoomCall';
import './landing.css';
import './roomCall.css';
import './darkAreas.css';

// The quick tour through everything, only loaded when it is started.
const QuickTour = lazyLoad(() => import('./QuickTour').then((m) => m.QuickTour));

// The Stube as the start page (Marco, 2026-12-20, from the design canvas
// "RetroMind Stube": "Sehr cool! Bauen bitte"; the same evening: "zu künstlich
// und lieblos … lieber etwas fotorealistisches, das aber trotzdem noch
// beweglich und antippbar ist"). Instead of one long scroll, a photo of an
// early-80s living room in four lights (made with ChatGPT, public/stube/):
// every thing in it is an area, and a tap zooms into it and shows what it holds (the calendar: the present with today's games and live news, the TV: videos
// of the time, the computer: the arcade, the radio: music, the photo album: your memories and the journey,
// the window: Back to the Future, the phone: your friends). The light
// stays dark; tapping the lamp changes it, also to the real sun, hour by hour
// (lib/daylight.ts).

/** The light picked by tapping the lamp. 'dark', the night with only neon and
 * screens glowing, is what the room starts with and keeps (Marco, 2026-12-30:
 * "Es sollte aber bei dunkel bleiben"); 'auto' follows the real sun. */
type LightPick = 'dark' | 'auto' | RoomShot;
const LIGHT_CYCLE: LightPick[] = ['dark', 'auto', 'morning', 'day', 'evening', 'night'];
/** How much of the photos the dark covers: about as dark as the landing's film ends. */
const DIM = 0.25;
const LIGHT_NAME: Record<LightPick, string> = {
  dark: tr('Dark', 'Dunkel'),
  auto: tr('Auto', 'Auto'),
  morning: tr('Morning', 'Morgen'),
  day: tr('Day', 'Tag'),
  evening: tr('Evening', 'Abend'),
  night: tr('Night', 'Nacht'),
};
const LIGHT_PHASE: Record<RoomShot, Daylight['phase']> = { morning: 'morning', day: 'day', evening: 'dusk', night: 'night' };
/** The ceiling lamp, the same in both rooms (1024 × 1536). */
const LAMP: Rect = [405, 120, 220, 290];
/** Where the cut-out lamp images sit in the photo; it swings from the ceiling rose at (532, 72). */
const LAMP_BOX: Rect = [380, 0, 310, 440];

export type StubeArea = 'calendar' | 'tv' | 'games' | 'pc' | 'shelf' | 'board' | 'train' | 'radio' | 'album' | 'window' | 'phone';

export interface StubePanel {
  title: string;
  kicker: string;
  intro?: string;
  body: React.ReactNode;
  /** Set for a thing that starts something right away instead of opening its
   *  panel (Marco, 2026-12-21: the time travel should start straight away). */
  go?: (e: React.MouseEvent<HTMLElement>) => void;
}

type Rect = [number, number, number, number];

interface Thing {
  id: StubeArea;
  label: string;
  color: string;
}

const H = 1536;
const place = (W: number) => (x: number, y: number, w: number, h: number): React.CSSProperties => ({
  left: `${(x / W) * 100}%`,
  top: `${(y / H) * 100}%`,
  width: `${(w / W) * 100}%`,
  height: `${(h / H) * 100}%`,
});

const THINGS: Thing[] = [
  { id: 'calendar', label: tr('Present', 'Gegenwart'), color: '#ff6b5b' },
  { id: 'window', label: tr('Future', 'Zukunft'), color: '#7aa7ff' },
  { id: 'phone', label: tr('Friends', 'Freunde'), color: '#ff7aa8' },
  { id: 'tv', label: tr('TV', 'Fernsehen'), color: '#8fd0ff' },
  // After the TV: the console stands in front of it.
  { id: 'games', label: tr('My games', 'Meine Games'), color: '#ff4fd8' },
  { id: 'pc', label: tr('Arcade', 'Spielhalle'), color: '#39ff88' },
  { id: 'radio', label: 'Radio', color: '#ffb347' },
  { id: 'board', label: tr('Heroes', 'Helden'), color: '#c9a3ff' },
  { id: 'shelf', label: tr('Then & Now', 'Damals & heute'), color: '#8fe0c0' },
  { id: 'train', label: tr('Train ride', 'Zugfahrt'), color: '#ff9f6b' },
  { id: 'album', label: tr('Memories', 'Erinnerungen'), color: '#ffd36b' },
];

/** How near the things are (1 = back wall), so their tap areas move along with
 *  the photo (scripts/stube-depth.py). */
const THING_NEAR: Record<StubeArea, number> = { calendar: 1, window: 1, phone: 1.12, tv: 1.1, games: 1.12, pc: 1.1, board: 1, shelf: 1.13, train: 1.6, radio: 1.08, album: 1.82 };
const LAMP_NEAR = 1.33;
/** How near the TV under the ceiling hangs. */
const CEILING_TV_NEAR = 1.25;
const TINT_NEAR: Record<keyof StubeTints, number> = { wall: 1, curtain: 1, seat: 2.25 };


/** The ceiling lamp is the last light of the landing. */
const LANDING_LAMP = 5;

/** Things only some rooms have. */
type Extra = 'games' | 'pc' | 'shelf' | 'board' | 'train';

/** One room: its four photos and where things are in them (1024 × 1536: left, top, width, height). */
interface Room {
  name: string;
  icon: string;
  src: Record<RoomShot, string>;
  /** The ceiling lamp cut out of each photo, so it can swing (box LAMP_BOX). */
  lamp: Record<RoomShot, string>;
  /** pc: what one plays on, as the time had it (home computer, console, laptop);
   *  rooms without one reach the arcade through the bar at the bottom. */
  things: Record<Exclude<StubeArea, Extra>, Rect> & Partial<Record<Extra, Rect>>;
  /** Twice as wide, with a second photo joined on the right (scripts/stube-wide.py, scripts/stube-join.py):
   *  things there have x from 1024 to 2048. */
  wide?: boolean;
  /** How near the pc is, where it does not stand at the wall. */
  pcNear?: number;
  glass: Rect;
  screen: Rect;
  /** A flat screen shines blue, the old tubes green. */
  flat?: boolean;
  notes: Rect;
  /** The lava lamp of the 90s room glows and bubbles. */
  lava?: Rect;
  /** Cut-outs of what changes colour with the time (scripts/stube-colors.py). */
  tints: Partial<Record<keyof StubeTints, string>>;
  /** What the wind from the tilted window moves. */
  wind: WindRoom;
}

const shotsIn = (dir: string): Record<RoomShot, string> => ({
  morning: `${dir}/morning.webp`,
  day: `${dir}/day.webp`,
  evening: `${dir}/evening.webp`,
  night: `${dir}/night.webp`,
});

const ROOMS: Record<StubeRoomId, Room> = {
  // The early-80s living room (Marco, 2026-12-20).
  wohnzimmer80: {
    name: tr('Living room', 'Wohnzimmer'),
    icon: '🛋️',
    src: shotsIn('/stube'),
    lamp: shotsIn('/stube/lampe'),
    things: {
      calendar: [105, 405, 160, 180],
      window: [630, 310, 394, 400],
      phone: [80, 830, 170, 110],
      tv: [350, 590, 250, 290],
      radio: [770, 735, 220, 115],
      album: [400, 1080, 245, 135],
    },
    glass: [770, 395, 172, 278],
    screen: [378, 720, 166, 142],
    notes: [800, 640, 160, 110],
    tints: { wall: '/stube/tapete.webp', curtain: '/stube/vorhang.webp', seat: '/stube/sessel.webp' },
    wind: {
      map: '/stube/wind.webp',
      depth: '/stube/tiefe.webp',
      lace: [700, 772, 1011, 942],
      spots: [[605, 300, 419, 430], [90, 440, 190, 155], [0, 535, 205, 310], [0, 870, 115, 180], [265, 770, 110, 90], [585, 730, 180, 150], [770, 875, 254, 215]],
    },
  },
  // The children's room and the teen rooms of the 70s and 80s (Marco,
  // 2026-12-22, day photos made with ChatGPT; the other lights and the masks
  // by scripts/stube-rooms.py and scripts/stube-colors.py).
  kinderzimmer: {
    name: tr("Children's room", 'Kinderzimmer'),
    icon: '🧸',
    src: shotsIn('/stube/kind'),
    lamp: shotsIn('/stube/kind/lampe'),
    things: {
      calendar: [105, 405, 160, 180],
      window: [630, 310, 394, 400],
      phone: [80, 825, 170, 115],
      tv: [350, 590, 250, 290],
      radio: [760, 730, 230, 120],
      album: [345, 1095, 345, 115],
    },
    glass: [770, 395, 172, 278],
    screen: [378, 720, 166, 142],
    notes: [790, 620, 160, 110],
    tints: { wall: '/stube/kind/tapete.webp' },
    wind: {
      map: '/stube/kind/wind.webp',
      lace: [697, 772, 1008, 942],
      spots: [[605, 300, 419, 430], [90, 440, 190, 155], [0, 535, 205, 310], [0, 870, 115, 180], [265, 770, 110, 90], [585, 720, 180, 160]],
    },
  },
  jugendzimmer70: {
    name: tr('Teen room', 'Jugendzimmer'),
    icon: '🛏️',
    wide: true,
    src: shotsIn('/stube/70er/raum'),
    lamp: shotsIn('/stube/kind/lampe'),
    things: {
      calendar: [105, 405, 150, 180],
      window: [630, 310, 394, 415],
      phone: [80, 830, 170, 110],
      tv: [350, 590, 250, 290],
      radio: [760, 725, 230, 125],
      album: [350, 1100, 300, 110],
      // No computer yet: a portable TV with a paddle game.
      pc: [1386, 694, 350, 146],
      board: [1093, 594, 262, 160],
      shelf: [1805, 367, 185, 780],
      train: [1300, 1200, 632, 195],
    },
    pcNear: 1.12,
    glass: [770, 395, 172, 278],
    screen: [378, 720, 166, 142],
    notes: [790, 615, 160, 110],
    tints: { wall: '/stube/70er/raum/tapete.webp' },
    wind: {
      map: '/stube/70er/raum/wind.webp',
      depth: '/stube/70er/raum/tiefe.webp',
      lace: [706, 772, 990, 942],
      spots: [[605, 300, 419, 440], [90, 440, 190, 155], [0, 535, 205, 310], [0, 870, 115, 180], [580, 725, 185, 155]],
    },
  },
  jugendzimmer80: {
    name: tr('Teen room', 'Jugendzimmer'),
    icon: '🛏️',
    wide: true,
    src: shotsIn('/stube/80er/raum'),
    lamp: shotsIn('/stube/kind/lampe'),
    things: {
      calendar: [105, 405, 155, 180],
      window: [630, 310, 394, 415],
      phone: [75, 828, 150, 110],
      tv: [405, 610, 215, 270],
      pc: [1400, 685, 330, 168],
      board: [1143, 591, 266, 152],
      shelf: [1805, 362, 185, 780],
      train: [1448, 1205, 552, 177],
      radio: [755, 720, 235, 130],
      album: [355, 1100, 255, 95],
    },
    pcNear: 1.12,
    glass: [770, 395, 172, 278],
    screen: [426, 726, 140, 122],
    notes: [790, 610, 160, 110],
    tints: { wall: '/stube/80er/raum/tapete.webp' },
    wind: {
      map: '/stube/80er/raum/wind.webp',
      depth: '/stube/80er/raum/tiefe.webp',
      lace: [706, 772, 990, 942],
      spots: [[605, 300, 419, 435], [90, 440, 190, 155], [0, 535, 205, 310], [0, 870, 115, 180], [595, 725, 165, 155]],
    },
  },
  // The 2000s (Marco, 2026-12-23, made with ChatGPT; missing lights, lamps and
  // masks by scripts/stube-rooms-2000.py and scripts/stube-colors.py).
  wohnzimmer2000: {
    name: tr('Living room', 'Wohnzimmer'),
    icon: '🛋️',
    wide: true,
    src: shotsIn('/stube/wohn2000/raum'),
    lamp: shotsIn('/stube/wohn2000/lampe'),
    things: {
      calendar: [105, 405, 160, 180],
      window: [625, 305, 399, 415],
      phone: [78, 808, 165, 105],
      tv: [300, 658, 295, 225],
      radio: [742, 732, 262, 160],
      album: [385, 1122, 230, 130],
      pc: [1388, 645, 410, 205],
      board: [1137, 575, 250, 162],
      shelf: [1815, 362, 175, 750],
      train: [1476, 1222, 552, 140],
    },
    glass: [757, 397, 184, 277],
    screen: [326, 676, 246, 149],
    pcNear: 1.12,
    flat: true,
    notes: [790, 620, 160, 110],
    tints: { wall: '/stube/wohn2000/raum/tapete.webp' },
    wind: {
      map: '/stube/wohn2000/raum/wind.webp',
      depth: '/stube/wohn2000/raum/tiefe.webp',
      lace: [700, 758, 992, 940],
      spots: [[605, 300, 419, 430], [90, 440, 190, 155], [0, 530, 190, 325], [0, 825, 110, 215], [725, 880, 175, 120]],
    },
  },
  jugendzimmer2000: {
    name: tr('Teen room', 'Jugendzimmer'),
    icon: '🛏️',
    wide: true,
    src: shotsIn('/stube/jugend2000/raum'),
    lamp: shotsIn('/stube/jugend2000/lampe'),
    things: {
      calendar: [105, 405, 160, 180],
      window: [620, 305, 404, 430],
      phone: [82, 815, 160, 105],
      tv: [362, 685, 250, 198],
      games: [238, 818, 150, 74],
      radio: [748, 732, 262, 145],
      album: [330, 1145, 320, 98],
      pc: [1394, 632, 396, 215],
      board: [1139, 575, 247, 162],
      shelf: [1815, 362, 175, 750],
      train: [1480, 1222, 552, 140],
    },
    glass: [757, 397, 184, 277],
    screen: [386, 706, 202, 127],
    pcNear: 1.12,
    flat: true,
    notes: [790, 620, 160, 110],
    tints: { wall: '/stube/jugend2000/raum/tapete.webp' },
    wind: {
      map: '/stube/jugend2000/raum/wind.webp',
      depth: '/stube/jugend2000/raum/tiefe.webp',
      lace: [694, 758, 1000, 940],
      spots: [[600, 300, 424, 445], [90, 440, 190, 155], [0, 530, 190, 325], [0, 825, 110, 215], [595, 705, 175, 165]],
    },
  },
  // A 90s teenager's room with the usual mess (Marco, 2026-12-21, photos
  // made with ChatGPT from the living room, so everything stays in place).
  jugendzimmer90: {
    name: tr('Teen room', 'Jugendzimmer'),
    icon: '🛏️',
    wide: true,
    src: shotsIn('/stube/90er/raum'),
    lamp: shotsIn('/stube/90er/lampe'),
    things: {
      calendar: [108, 400, 160, 180],
      window: [640, 310, 384, 410],
      phone: [55, 812, 145, 105],
      tv: [345, 690, 180, 150],
      games: [366, 834, 184, 62],
      radio: [720, 712, 290, 115],
      album: [378, 1240, 295, 165],
      pc: [1436, 670, 368, 190],
      board: [1218, 573, 246, 156],
      shelf: [1805, 362, 185, 750],
      train: [1448, 1218, 550, 146],
    },
    pcNear: 1.12,
    glass: [768, 398, 178, 292],
    screen: [370, 728, 126, 110],
    notes: [780, 625, 170, 110],
    tints: { wall: '/stube/90er/raum/tapete.webp' },
    lava: [262, 720, 90, 170],
    wind: {
      map: '/stube/90er/raum/wind.webp',
      depth: '/stube/90er/raum/tiefe.webp',
      lace: [716, 768, 975, 945],
      spots: [[615, 300, 409, 420], [90, 440, 195, 65], [0, 505, 285, 310], [0, 875, 105, 170], [543, 730, 180, 135], [755, 855, 220, 175]],
    },
  },
};

/** The rooms to pick from; teen and living room look like their time. */
const KINDS: { kind: StubeRoomKind; name: string; icon: string }[] = [
  { kind: 'child', name: ROOMS.kinderzimmer.name, icon: '🧸' },
  { kind: 'teen', name: ROOMS.jugendzimmer90.name, icon: '🛏️' },
  { kind: 'living', name: ROOMS.wohnzimmer80.name, icon: '🛋️' },
];

const PHASE: Record<Daylight['phase'], string> = {
  night: tr('Night', 'Nacht'),
  dawn: tr('Dawn', 'Morgendämmerung'),
  morning: tr('Morning light', 'Morgenlicht'),
  day: tr('Daylight', 'Tageslicht'),
  golden: tr('Golden hour', 'Goldene Stunde'),
  dusk: tr('Dusk', 'Abenddämmerung'),
};

/** Opens an area of the Stube from anywhere (e.g. the year riddle from the side panel). */
export const STUBE_EVENT = 'rm-stube-open';
export function openStubeArea(id: StubeArea) {
  window.dispatchEvent(new CustomEvent<StubeArea>(STUBE_EVENT, { detail: id }));
}
/** Back into the room (e.g. before the guest chat opens). */
export function closeStubeArea() {
  window.dispatchEvent(new CustomEvent<null>(STUBE_EVENT, { detail: null }));
}

/** Which area is open right now (null: the room), for the bar at the bottom. */
export const STUBE_STATE_EVENT = 'rm-stube-state';
let openNow: StubeArea | null = null;
export function useStubeOpenArea(): StubeArea | null {
  const [area, setArea] = useState<StubeArea | null>(openNow);
  useEffect(() => {
    const on = (e: Event) => setArea((e as CustomEvent<StubeArea | null>).detail);
    window.addEventListener(STUBE_STATE_EVENT, on);
    setArea(openNow);
    return () => window.removeEventListener(STUBE_STATE_EVENT, on);
  }, []);
  return area;
}
const announce = (id: StubeArea | null) => {
  openNow = id;
  window.dispatchEvent(new CustomEvent<StubeArea | null>(STUBE_STATE_EVENT, { detail: id }));
};

const HISTORY_KEY = 'rmStube';

// Deep in the night the room gets a little darker every hour towards 2 a.m.
function nightDepth(d: Daylight): number {
  if (d.sun > -0.95) return 0;
  const away = Math.min(Math.abs(d.hour - 2), 24 - Math.abs(d.hour - 2));
  return Math.max(0, 1 - away / 4) * 0.3;
}

const CALL_TEXT: Record<Caller, string> = {
  phone: tr('☎️ Ring, ring!', '☎️ Ring, ring!'),
  tv: tr('📺 Switch me on!', '📺 Schalt mich ein!'),
  train: tr('🚂 All aboard!', '🚂 Alle einsteigen!'),
};

/** Having a look at a thing gives a little gas; calendar and album are only doors. */
const look = (id: StubeArea) => {
  if (id === 'pc') gas('arcade');
  // My games count once a question is answered (components/GameRound.tsx).
  else if (id !== 'calendar' && id !== 'album' && id !== 'games') gas(id);
};

export const StubeHub: React.FC<{
  panels: Record<StubeArea, StubePanel>;
  badges?: Partial<Record<StubeArea, { text: string; tone?: 'red' | 'green' }>>;
  /** The visitor's own music plays. */
  music?: boolean;
  /** Today's cards that are still open, for the speedometer. */
  today?: { id: 'riddle' | 'memory' | 'poll' | 'habit'; icon: string; text: string; run: () => void }[];
  /** The next time jump (at 88 MPH): choose a year, then go. */
  jump?: JumpProps;
  memories: CapturedMemory[];
  onSave: (memory: CapturedMemory) => void;
  onRemove: (id: string) => void;
  /** Into a section of Explore. */
  onSparte: (s: Sparte) => void;
}> = ({ panels, badges = {}, music = false, today = [], jump, memories, onSave, onRemove, onSparte }) => {
  const light = useDaylight();
  const keptIds = useMemo(() => new Set(memories.map((m) => m.id)), [memories]);
  const roomId = useStubeRoom();
  const birthYear = jump?.birthYear ?? null;
  const gamesOn = hasGameYouth(birthYear);
  const room = useMemo(() => {
    const r = ROOMS[roomId];
    return gamesOn ? r : { ...r, things: { ...r.things, games: undefined } };
  }, [roomId, gamesOn]);
  const youth = useGameYouth();
  const level = useEffectLevel();
  const power = level === 'power';
  const eco = level === 'eco';
  const SHOT_SRC = room.src;
  const stubeTime = useStubeTime();
  const tints = useStubeTints();
  const weather = useWindowWeather();
  const [open, setOpen] = useState<{ id: StubeArea; origin: string } | null>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const photosRef = useRef<HTMLDivElement>(null);
  const lampRef = useRef<HTMLDivElement>(null);
  const hitsRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  openRef.current = open;
  const panRef = useRef<HTMLDivElement>(null);
  // The quick tour lies over the room, which rests meanwhile.
  const [tour, setTour] = useState(false);
  useBackStep('rmTour', tour, () => setTour(false));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const landing = useLanding();
  const full = landingFull(landing.stage);
  const dark = landing.stage === 'dark' || landing.stage === 'lights';
  // While the rendered landing covers the room, the phone draws nothing under
  // it; shortly before the last light the room wakes up.
  // The music videos are open large (CeilingTv): what moves in the room rests.
  const [videosBig, setVideosBig] = useState(false);
  const covered = dark && !!landing.film && landing.lit < 4;
  // After a while without a touch something calls: first a phone with news, else what gives gas.
  const round = useSpeedo();
  const spun = round.done;
  // The red thread: one thing to go to next, as long as nothing is asked or open.
  // In the small rooms the beam at the edge would cut off the sign on the radio.
  const thread = jump ? redThread(round, (id) => !!room.things[id] && (!!room.wide || id !== 'radio')) : null;
  const guide = thread && !full && landing.stage === 'off' ? thread : null;
  const callers = ([badges.phone ? 'phone' : null, 'train', 'tv', 'phone'] as (Caller | null)[])
    .filter((id): id is Caller => !!id && !!room.things[id])
    .sort((a, b) => Number(!(a === 'phone' && badges.phone) && spun.includes(a)) - Number(!(b === 'phone' && badges.phone) && spun.includes(b)));
  // … but not while one is out on the street or stands in front of the pub's door: it would turn the view away.
  const [atDoor, setAtDoor] = useState(false);
  const [outside, setOutside] = useState(false);
  const caller = useRoomCall(roomRef, !thread && !atDoor && !outside && !open && !tour && !full && !landing.calling && !landing.party, callers);
  const W = roomWidth(room.wide);
  // On the right the room with the fire and the hallway with the front door, then the street, its last piece with the pub's door, and behind the door the hobby room.
  const housePx = W + HEARTH_W + FRONT_W;
  const pubPx = housePx + STREET_W + DOOR_W;
  const all = pubPx + HOBBY_W;
  const main = W / all;
  const streetFrom = housePx / all;
  const frontX = (W + HEARTH_W + FRONT_W * FRONT_AT.x) / all;
  const hall = streetFrom + STREET_W / all;
  const pubFrom = pubPx / all;
  const doorX = hall + (DOOR_W * DOOR_AT.x) / all;
  // One is on this side of the door or on the other (Marco, 2026-12-28: "Um in
  // den Hobbyraum zu kommen muss man erst durch eine Tür").
  const wasIn = useRef(false);
  const [inPub, setInPub] = useState(false);
  const [door, setDoor] = useState<DoorState>('shut');
  // The same with the front door (Marco, 2026-12-31: "eine Tür …, die man öffnen
  // muss, um nach draußen zu kommen"). In the pub one is outdoors, too.
  const wasOut = useRef(false);
  const [outdoors, setOutdoors] = useState(false);
  const [front, setFront] = useState<DoorState>('shut');
  const [veil, setVeil] = useState(false);
  const walks = useRef<number[]>([]);
  useEffect(() => () => walks.current.forEach((t) => window.clearTimeout(t)), []);
  const walk = (steps: [number, () => void][]) => {
    walks.current.forEach((t) => window.clearTimeout(t));
    walks.current = steps.map(([ms, fn]) => window.setTimeout(fn, ms));
  };
  const goIn = () => {
    if (inPub || door !== 'shut') return;
    openSound();
    setPubOpening(true);
    lookAt(doorX, 350);
    setDoor('opening');
    // Slow enough to notice one goes in; the sounds fit it (scripts/kneipe-tuer.py).
    walk([[2100, () => setVeil(true)], [2650, () => { setInPub(true); setDoor('shut'); }], [2850, () => setVeil(false)]]);
  };
  const goOut = () => {
    if (!inPub || veil) return;
    leaveSound();
    setVeil(true);
    walk([[480, () => { setInPub(false); setDoor('closing'); }], [560, () => setVeil(false)], [1400, () => setDoor('shut')]]);
  };
  // First one is asked (Marco, 2027-01-01: "Sicher raus? (Vorsicht: Gefährlich) Ja/Nein").
  const [asking, setAsking] = useState(false);
  const [cold, setCold] = useState(false);
  const askOut = () => {
    if (outdoors || front !== 'shut' || veil) return;
    playTap();
    vibrate([90, 70, 90, 70, 160]);
    readyGust();
    setStreetSeen(true);
    lookAt(frontX, 300);
    setAsking(true);
  };
  // "Wenn man raus geht sollte es deutlich spürbar sein": the gust tears the door open,
  // leaves blow in, and outside it takes hold of one.
  // Before the first walk one is asked for the music of one's youth (Marco, 2027-01-02).
  const [musicAsk, setMusicAsk] = useState(false);
  const [songOpen, setSongOpen] = useState(false);
  // One step back for all three: one question follows another, and a step taken back
  // for the first would close the next.
  useBackStep('rmExit', asking || musicAsk || songOpen, () => {
    setAsking(false);
    setMusicAsk(false);
    setSongOpen(false);
  });
  useEffect(() => setStreetBirthYear(birthYear), [birthYear]);
  const leave = () => {
    if (youthMusic()) return goOutdoors();
    setAsking(false);
    playTap();
    vibrate([80, 50, 120]);
    setMusicAsk(true);
  };
  const goOutdoors = () => {
    setAsking(false);
    if (outdoors || front !== 'shut' || veil) return;
    frontSound(true);
    setFront('opening');
    walk([
      [350, () => void gustSound()],
      [1550, () => setVeil(true)],
      [2050, () => { setOutdoors(true); setFront('shut'); }],
      [2200, () => { setVeil(false); setCold(true); pushWind(); }],
      // After the street's own buzz (setStreet), which would cut it short.
      [2420, gustFelt],
      [3800, () => setCold(false)],
    ]);
  };
  const goHome = () => {
    if (!outdoors || inPub || veil || door !== 'shut') return;
    frontSound(false);
    setCold(false);
    setVeil(true);
    walk([[480, () => { wasIn.current = false; setOutdoors(false); setFront('closing'); }], [560, () => setVeil(false)], [1400, () => setFront('shut')]]);
  };
  const zone = inPub ? { from: pubFrom, to: 1, at: 0.12 } : outdoors ? { from: streetFrom, to: pubFrom, at: wasIn.current ? 1 : 0 } : { from: 0, to: streetFrom, at: wasOut.current ? 1 : undefined };
  const { lookRef, view, step, lookAt } = useStubePan(roomRef, panRef, roomId, (room.wide ? 0.25 : 0.5) * main, !!open, full || !!caller || !!guide, eco, main, hall, zone, (side) => side === 'left' && (inPub ? goOut() : goHome()), !inPub && door === 'shut' && !full ? stepSound : undefined, { from: streetFrom, to: hall }, !inPub && door === 'shut' && !full ? streetStep : undefined);
  const pct = place(W);
  const [found, setFound] = useState<WayThing | null>(null);
  useBackStep('rmFound', !!found, () => setFound(null));
  const pubAwake = !full && !open && !tour;
  useEffect(() => {
    if (inPub) wasIn.current = true;
    if (outdoors) wasOut.current = true;
  }, [inPub, outdoors]);
  // Another room, or the landing: one stands in the Stube again.
  useEffect(() => {
    walks.current.forEach((t) => window.clearTimeout(t));
    setPubOpening(false);
    wasIn.current = false;
    wasOut.current = false;
    setInPub(false);
    setOutdoors(false);
    setDoor('shut');
    setFront('shut');
    setVeil(false);
    setAsking(false);
    setCold(false);
    setFound(null);
    setSongOpen(false);
    setMusicAsk(false);
  }, [roomId, full]);
  useBackStep('rmStreet', outdoors, goHome);
  useBackStep('rmPub', inPub, goOut);
  // In front of the door one hears them; drifting past by itself does not count.
  const listen = () => setNearPub(pubAwake && !inPub && !lookRef.current.drift && 1 - view.right > doorX);
  useEffect(listen, [view, doorX, pubAwake, inPub]);
  useEffect(() => () => { setNearPub(false); setPubOpening(false); }, []);
  // On the way to the door it gets darker and foggier, in the pixels of the photos.
  // On a computer the frame shows much more than on a phone: one stands at its left side,
  // and the further right it is, the more at its right side, in front of the door.
  const frameW = 1 - view.left - view.right;
  const along = outdoors && pubFrom - streetFrom > frameW ? Math.max(0, Math.min(1, (view.left - streetFrom) / (pubFrom - streetFrom - frameW))) : 0;
  const aside = Math.max(0, frameW / 2 - 384 / all);
  const standing = (view.left + 1 - view.right) / 2 + aside * (2 * along - 1);
  const doorOff = (doorX - standing) * all;
  // On the street: how far along it (lib/streetSound.ts, components/Street.tsx).
  const walked = (standing - streetFrom) / (hall - streetFrom);
  const onStreet = !full && outdoors && !inPub && (view.left || view.right) && !lookRef.current.drift && walked > -0.02 && walked < 1.02 ? Math.max(0, Math.min(1, walked)) : null;
  useEffect(() => setOutside(outdoors || front !== 'shut'), [outdoors, front]);
  // Its pictures come once one looks towards it.
  const [streetSeen, setStreetSeen] = useState(false);
  const nearStreet = !!(view.left || view.right) && 1 - view.right > main + (0.25 * HEARTH_W) / all;
  useEffect(() => { if (nearStreet) setStreetSeen(true); }, [nearStreet]);
  const gloom = full || !outdoors || !(view.left || view.right) ? 0 : inPub || door !== 'shut' ? 1 : Math.max(0, Math.min(1, (1050 - doorOff) / 800));
  useEffect(() => setAtDoor(gloom > 0.6 && !lookRef.current.drift), [gloom > 0.6, view]);
  // One hears and feels that another area begins there; the door has sounds of its own.
  const wasAtDoor = useRef(false);
  useEffect(() => {
    if (atDoor === wasAtDoor.current) return;
    wasAtDoor.current = atDoor;
    if (pubAwake && !inPub && door === 'shut') gateSound(atDoor);
  }, [atDoor]);
  const deepAt = (near: number) => deepVar(near, W);

  // The Stube, the fire, the street and the pub lie side by side, some seventeen screens wide.
  // What is far from the frame is not drawn at all (data-far, stubeHub.css): its flames,
  // smoke and lamps used to run on unseen (Marco, 2027-01-02: it stutters all the way through).
  useEffect(() => {
    const pan = panRef.current;
    if (!pan) return;
    const sight = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute('data-far', !e.isIntersecting)), { root: roomRef.current, rootMargin: '0px 70%' });
    const watch = () => [...pan.children].forEach((c) => sight.observe(c));
    watch();
    const added = new MutationObserver(watch);
    added.observe(pan, { childList: true });
    return () => {
      added.disconnect();
      sight.disconnect();
    };
  }, []);

  // The landing (lib/landing.ts): the room fills the screen from where it sits
  // in the page, whose layout stays as it is, and shrinks back into its card.
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(roomMounted, []);
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const el = roomRef.current;
    if (!full || !section || !el) return;
    section.style.height = `${section.offsetHeight}px`;
    const fit = () => {
      const r = section.getBoundingClientRect();
      const w = document.documentElement.clientWidth;
      const h = window.innerHeight;
      el.style.setProperty('--land-x', `${-r.left}px`);
      el.style.setProperty('--land-y', `${-r.top}px`);
      el.style.setProperty('--land-w', `${w}px`);
      el.style.setProperty('--land-h', `${h}px`);
      // The whole room, a little higher than the screen and never narrower.
      el.style.setProperty('--rm-room-h', `${Math.ceil(Math.max(h * 1.12, (w * 1.02 * H) / W))}px`);
    };
    fit();
    window.addEventListener('resize', fit);
    // The page may still be sliding in: measured again, unseen behind the show.
    const again = [120, 400, 900, 1500].map((ms) => window.setTimeout(fit, ms));
    return () => {
      again.forEach((t) => window.clearTimeout(t));
      window.removeEventListener('resize', fit);
      const from = el.getBoundingClientRect();
      section.style.height = '';
      ['--land-x', '--land-y', '--land-w', '--land-h', '--rm-room-h'].forEach((p) => el.style.removeProperty(p));
      el.classList.remove('is-landing');
      const to = el.getBoundingClientRect();
      if (!to.width || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const dx = from.left + from.width / 2 - to.left - to.width / 2;
      const dy = from.top + from.height / 2 - to.top - to.height / 2;
      el.animate(
        [{ transform: `translate(${dx}px, ${dy}px) scale(${Math.min(1.6, from.height / to.height)})`, zIndex: 30 }, { transform: 'none', zIndex: 30 }],
        { duration: 650, easing: 'cubic-bezier(0.3, 0, 0.15, 1)' }
      );
    };
  }, [full, W]);
  // The view starts at the TV, whose light strikes first, and travels to the radio.
  const spot = ([x, , w]: Rect) => (x + w / 2) / all;
  useEffect(() => {
    if (landing.stage === 'off') return;
    const radio = spot(room.things.radio);
    // Once the room has its new size.
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (landing.stage === 'dark') lookAt(landing.film ? radio : spot(room.screen), 0, 0.5);
        else if (landing.stage === 'lights') lookAt(radio, landing.quick ? 1150 : 2300);
        else if (landing.stage === 'mission') lookAt(radio, 0, 0.3);
      })
    );
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landing.stage, roomId]);
  useEffect(() => {
    if (caller) lookAt(spot(room.things[caller]!), 1600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caller]);
  // The view goes along with the red thread, once per stop, never while one is elsewhere.
  const led = useRef<string | null>(null);
  const leadTo = guide && !open && !tour && !outside && !inPub ? guide.at : null;
  useEffect(() => {
    if (full) led.current = null;
    if (!leadTo || led.current === `${roomId}-${leadTo}`) return;
    const t = window.setTimeout(() => {
      led.current = `${roomId}-${leadTo}`;
      lookAt(spot(room.things[leadTo]!), reduced ? 0 : 1600, undefined, true);
    }, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadTo, full, roomId]);
  useEffect(() => {
    if (open) endLanding();
  }, [open]);
  useEffect(() => announce(open?.id ?? null), [open?.id]);
  useEffect(() => () => announce(null), []);

  // Tapping the lamp picks the time of day by hand (Marco, 2026-12-21:
  // "Die Tageszeit soll gewechselt werden können indem man auf die Lampe
  // klickt"): the real sun, morning, day, evening, night, then dark again.
  const [pick, setPick] = useState<LightPick>('dark');
  const dim = pick === 'dark';
  const shot: RoomShot | null = pick === 'auto' ? null : pick === 'dark' ? 'night' : pick;
  const shots = shot ? { from: shot, to: shot, t: 0 } : roomShots(light);
  const phase = shot ? LIGHT_PHASE[shot] : light.phase;
  const shade = pick === 'auto' ? nightDepth(light) : 0;
  // Flowing change (Marco: "Aber bitte einen fließenden Übergang"): the next
  // photo is loaded and decoded first, then the room fades over slowly.
  const pickRef = useRef(pick);
  // The lamp swings when tapped (Marco: "Die Lampe sollte sich bewegen wenn
  // man sie antippt"); two classes take turns, so every tap restarts the swing.
  const [swing, setSwing] = useState(0);
  const cycleLight = () => {
    playTap();
    setSwing((n) => n + 1);
    const next = LIGHT_CYCLE[(LIGHT_CYCLE.indexOf(pickRef.current) + 1) % LIGHT_CYCLE.length];
    pickRef.current = next;
    const target = next === 'auto' ? roomShots(light).from : next === 'dark' ? 'night' : next;
    const img = new Image();
    img.src = SHOT_SRC[target];
    const go = () => {
      if (pickRef.current === next) setPick(next);
    };
    (img.decode ? img.decode() : Promise.resolve()).then(go, go);
  };
  const backToDark = () => {
    playTap();
    pickRef.current = 'dark';
    setPick('dark');
  };
  // Photos once shown stay in place, so a change fades over instead of popping.
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => {
    const now = [`${roomId}-${shots.from}`, `${roomId}-${shots.to}`];
    setSeen((prev) => {
      const keep = prev.filter((k) => k.startsWith(`${roomId}-`));
      const next = [...keep, ...now.filter((k) => !keep.includes(k))];
      return next.length === prev.length && next.every((k, i) => k === prev[i]) ? prev : next;
    });
  }, [roomId, shots.from, shots.to]);
  const weight = (s: RoomShot) => (shots.from === s ? 1 - shots.t : 0) + (shots.to === s ? shots.t : 0);
  const lit = weight('evening') + weight('night');
  const sunny = weight('day') + weight('morning');
  // Out there it is always the real time of day, and now and then it rains.
  const outLight = useStreetLight();
  const outShots = [...new Set([outLight.shots.from, outLight.shots.to])].map((s, i) => ({ s, style: { opacity: i ? outLight.shots.t : 1, zIndex: i + 1 } as React.CSSProperties }));
  const outBright = Math.round((outLight.weight('day') + 0.75 * outLight.weight('morning') + 0.25 * outLight.weight('evening')) * 20) / 20;
  const rain = useStreetRain(outdoors);
  useEffect(() => setStreet(pubAwake && door === 'shut' ? onStreet : null, outBright), [onStreet, pubAwake, door, outBright]);
  useEffect(() => () => setStreet(null), []);

  // Only the photos of the current light are loaded; another one comes when
  // the hour or a tap on the lamp asks for it (each takes 6-12 MB of memory).
  // In the power mode the others are fetched ahead.
  useEffect(() => {
    if (!power) return;
    const t = window.setTimeout(() => {
      (Object.keys(SHOT_SRC) as RoomShot[]).forEach((s) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = SHOT_SRC[s];
      });
    }, 4000);
    return () => window.clearTimeout(t);
  }, [SHOT_SRC, power]);

  // The phone's back button leads back into the room: an area is one step
  // in the history (pushed when it opens, like the Back to the Future layer).
  const openAt = (id: StubeArea, origin: string) => {
    look(id);
    if (!window.history.state?.[HISTORY_KEY]) {
      try {
        window.history.pushState({ ...(window.history.state || {}), [HISTORY_KEY]: true }, '');
      } catch {
        /* no history: Esc and the button still close it */
      }
    }
    setOpen({ id, origin });
  };
  const close = () => {
    if (window.history.state?.[HISTORY_KEY]) window.history.back();
    else setOpen(null);
  };
  const closeRef = useRef(close);
  closeRef.current = close;
  const openRef2 = useRef(openAt);
  openRef2.current = openAt;
  useEffect(() => {
    const onPop = () => {
      if (!window.history.state?.[HISTORY_KEY]) setOpen(null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const show = (id: StubeArea, el?: HTMLElement | null) => {
    playTap();
    let origin = '50% 50%';
    const r = el?.getBoundingClientRect();
    if (r) origin = `${Math.round(r.left + r.width / 2)}px ${Math.round(r.top + r.height / 2)}px`;
    openAt(id, origin);
  };

  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<StubeArea | null>).detail;
      if (id === null) return closeRef.current();
      if (!THINGS.some((t) => t.id === id) || openRef.current) return;
      openRef2.current(id, '50% 50%');
    };
    window.addEventListener(STUBE_EVENT, on);
    return () => window.removeEventListener(STUBE_EVENT, on);
  }, []);

  // Where the lights of the landing are: TV, neon, fairy lights, radio, ceiling lamp.
  const flashAt = (n: number): React.CSSProperties => {
    const at = [room.screen, [200, 400, 400, 200], [300, 260, 500, 120], room.things.radio, LAMP][n - 1] as Rect;
    const size = n === LANDING_LAMP ? 3200 : 1300;
    return pct(at[0] + at[2] / 2 - size / 2, at[1] + at[3] / 2 - size / 2, size, size);
  };
  const burnLevel = useRef(0);

  // The speedometer (lib/speedo.ts): the one next thing to do. First what one
  // does, then what one has a look at; the last one that gave gas sends the sparks.
  // Its film grows out of the thing itself, also when the speedometer was tapped.
  const film = (id: StubeArea) => playThingFilm(id, roomRef.current?.querySelector(`.rm-stube-thing.is-${id}`)?.getBoundingClientRect(), music);
  useEffect(() => {
    if (landing.stage !== 'off' && landing.stage !== 'open') return;
    // Only once one really stands in the room: nothing lies over it, no journey runs.
    const t = window.setInterval(() => {
      const r = roomRef.current?.getBoundingClientRect();
      if (!r || document.hidden || !roomRef.current!.contains(document.elementFromPoint(r.left + r.width / 2, Math.min(window.innerHeight * 0.6, r.top + r.height / 2)))) return;
      window.clearInterval(t);
      void loadThingFilms();
    }, 1500);
    return () => window.clearInterval(t);
  }, [landing.stage]);
  const go = (id: StubeArea) => (e: React.MouseEvent<HTMLElement>) => {
    const p = panels[id];
    film(id);
    if (!p.go) return show(id, e.currentTarget);
    playTap();
    look(id);
    p.go(e);
  };
  // The topic one is into right now (lib/topics.ts) and the doors it leads to.
  const topic = useTopic();
  const visit = (p: Place, e: React.MouseEvent<HTMLElement>) => {
    endLanding();
    if ('sparte' in p) return onSparte(p.sparte);
    if (p.channel) tuneTv(p.channel);
    go(p.area)(e);
  };
  const tasks: (SpeedTask & { id: GasId; at: StubeArea })[] = [
    topic
      ? { id: 'topic', at: 'calendar', icon: topic.icon, text: tr(`3 questions: ${topic.name}`, `3 Fragen: ${topic.name}`), run: () => startTopics(topic.id) }
      : { id: 'topic', at: 'calendar', icon: '✨', text: tr('Pick your topic', 'Such dir dein Thema aus'), run: () => startTopics() },
    { id: 'mission', at: 'calendar', icon: '🎯', text: tr('Start the lightning mission', 'Starte die Blitz-Mission'), run: startMission },
    ...today.map((t) => ({ ...t, at: 'calendar' as const })),
    ...(gamesOn && anythingToAsk(birthYear, youth) ? [{ id: 'games' as const, at: 'games' as const, icon: '🎮', text: tr('Your gaming youth', 'Deine Gaming-Jugend'), run: go('games') }] : []),
    { id: 'window', at: 'window', icon: '⚡', text: tr('Look into the future', 'Schau in die Zukunft'), run: go('window') },
    { id: 'arcade', at: 'pc', icon: '🕹️', text: tr('Play in the arcade', 'Spiel in der Spielhalle'), run: go('pc') },
    { id: 'tv', at: 'tv', icon: '📺', text: tr('Switch the TV on', 'Schalt den Fernseher an'), run: go('tv') },
    { id: 'board', at: 'board', icon: '🌟', text: tr('Meet your heroes', 'Triff deine Helden'), run: go('board') },
    { id: 'shelf', at: 'shelf', icon: '📚', text: tr('Then & now', 'Damals & heute'), run: go('shelf') },
    { id: 'radio', at: 'radio', icon: '📻', text: tr('Look at the radio', 'Schau ins Radio'), run: go('radio') },
    { id: 'train', at: 'train', icon: '🚂', text: tr('Board the train', 'Steig in den Zug'), run: go('train') },
    { id: 'phone', at: 'phone', icon: '☎️', text: tr('Pick up the phone', 'Geh ans Telefon'), run: go('phone') },
    // Last: it should not push itself forward (Marco, 2026-12-25).
    ...(reduced ? [] : [{ id: 'nos' as const, at: 'radio' as const, icon: '🔥', text: tr('Fire the NOS Injection', 'NOS Injection zünden'), run: fireNos }]),
  ];
  const task = (thread && tasks.find((t) => t.id === thread.id)) ?? tasks.find((t) => !round.done.includes(t.id) && (t.id === 'arcade' || t.id === 'games' || !!room.things[t.at])) ?? null;
  // What the mission leads on to: never itself, not the button that was just there,
  // and not the future, which has its own button there.
  const afterMission = tasks.find((t) => t.id !== 'nos' && t.id !== 'mission' && t.id !== 'window' && !round.done.includes(t.id) && (t.id === 'arcade' || t.id === 'games' || !!room.things[t.at])) ?? null;
  const sparkFrom = () => {
    const last = round.done[round.done.length - 1];
    const at = last === 'arcade' ? 'pc' : last === 'games' ? 'games' : last === 'nos' ? 'radio' : last in room.things ? last : 'calendar';
    return roomRef.current?.querySelector<HTMLElement>(`.rm-stube-thing.is-${at}`) ?? null;
  };
  const startTour = () => {
    playPop();
    if (!inPub) return setTour(true);
    // First out of the pub, whose step in the history has to be gone.
    goOut();
    window.setTimeout(() => setTour(true), 800);
  };
  // "Try it": the tour's own step in the history goes first, then the thing is
  // tapped as if by hand.
  const tryFromTour = (id: TourId) => {
    let ran = false;
    const run = () => {
      if (ran) return;
      ran = true;
      window.removeEventListener('popstate', soon);
      window.scrollTo({ top: 0 });
      if (id === 'pub') return goIn();
      const el = roomRef.current?.querySelector<HTMLElement>(`.rm-stube-thing.is-${id}`);
      if (el) return el.click();
      // This room does not have it.
      const p = panels[id];
      look(id);
      if (p.go) p.go({ clientX: 0, clientY: 0, currentTarget: roomRef.current, preventDefault: () => {} } as unknown as React.MouseEvent<HTMLElement>);
      else openAt(id, '50% 50%');
    };
    const soon = () => window.setTimeout(run, 30);
    window.addEventListener('popstate', soon);
    window.setTimeout(run, 500);
    setTour(false);
  };
  // Every stop is in the wide rooms; the small ones borrow the 80s teen room.
  const tourRoom = room.wide ? ROOMS[roomId] : ROOMS.jugendzimmer80;
  const [choosing, setChoosing] = useState(false);
  useBackStep('rmYear', choosing, () => setChoosing(false));
  const speedoOn = !!jump && !full && !landing.burning;
  // The small NOS button always hangs in the card.
  const nosOn = !reduced && !full && !landing.burning;

  const rainy = weather === 'rain' || weather === 'storm';
  // The photo of the current light on top, the next one fading over it, the
  // old ones staying until the fade is done.
  const shotStyle = (s: RoomShot): React.CSSProperties => {
    const isFrom = s === shots.from;
    const isTo = s === shots.to && !isFrom;
    return {
      opacity: isFrom ? 1 : isTo ? shots.t : 0,
      zIndex: isFrom ? 1 : isTo ? 2 : 0,
      transitionDelay: isFrom || isTo ? '0s' : 'var(--rm-fade)',
    };
  };
  const shotsShown: RoomShot[] = [shots.from, shots.to, ...seen.filter((k) => k.startsWith(`${roomId}-`)).map((k) => k.slice(roomId.length + 1) as RoomShot)].filter(
    (v, i, a) => a.indexOf(v) === i
  );
  return (
    <>
    {tour && (
      <React.Suspense fallback={null}>
        <QuickTour
          photo={{ src: tourRoom.src[shots.from === 'night' ? 'evening' : shots.from], W: roomWidth(tourRoom.wide), things: tourRoom.things }}
          colors={Object.fromEntries(THINGS.map((t) => [t.id, t.color]))}
          onClose={() => setTour(false)}
          onTry={tryFromTour}
        />
      </React.Suspense>
    )}
    <section ref={sectionRef} aria-label={room.name} className="rm-stube" style={{ ['--rm-room-wide' as string]: (Math.min(housePx, STREET_W + DOOR_W) / H).toFixed(3) }}>
      <div
        ref={roomRef}
        className={`rm-stube-room${covered ? ' is-covered' : ''}${dim ? ' is-dim' : ''}${guide ? ' has-guide' : ''} is-${phase}${full ? ' is-landing' : ''}${landing.calling ? ' is-calling' : ''}${landing.burning ? ' is-drop' : ''}`}
        data-lights={dark ? landing.lit : undefined}
      >
        <div ref={panRef} className="rm-stube-pan" onPointerUp={listen} style={{ aspectRatio: `${all} / ${H}` }}>
        <div className="rm-stube-main" inert={outdoors} style={{ width: `${main * 100}%` }}>
        <div className="rm-stube-scene">
          <div className="rm-stube-breath">
          <div ref={photosRef} className="rm-stube-photos">
          {shotsShown.map((s) => (
            <img key={`${roomId}-${s}`} src={SHOT_SRC[s]} data-shot={s} alt="" aria-hidden="true" className="rm-stube-photo" decoding="async"
              // @ts-expect-error fetchpriority is a valid attribute, not yet typed in this React version
              fetchpriority={s === shots.from ? 'high' : 'low'}
              style={shotStyle(s)}
            />
          ))}
          </div>
          {/* Wind from the tilted window, its strength changing at random. */}
          {!eco && <StubeWind key={`${roomId}-${power}`} resting={full || landing.calling || landing.burning} room={room.wind} src={SHOT_SRC} shots={shots} paused={!!open || tour || covered || videosBig} stormy={weather === 'storm'} photosRef={photosRef} lampRef={lampRef} lookRef={lookRef} roomRef={roomRef} wide={room.wide} />}
          {/* Wallpaper, curtains and armchairs in the colours of the time,
              paler by lamplight and at night. */}
          {(Object.keys(room.tints) as (keyof StubeTints)[]).map((k) =>
            tints[k] ? (
              <div key={`${roomId}-${k}`} className={`rm-stube-tint rm-deep is-${k}`} aria-hidden="true"
                style={{ ...deepAt(TINT_NEAR[k]), backgroundColor: tints[k]!, opacity: 0.85 - weight('evening') * 0.25 - weight('night') * 0.45, WebkitMaskImage: `url(${room.tints[k]})`, maskImage: `url(${room.tints[k]})` }} />
            ) : null
          )}
          {/* Things typical of the decade. */}
          <WallThings key={roomId} roomId={roomId} year={stubeTime?.year ?? 1985} weight={weight} pct={pct} deep={deepAt(1)} tint={tints.wall} tinted={0.85 - weight('evening') * 0.25 - weight('night') * 0.45} />
          <div className={`rm-land-dark${full ? '' : ' is-slow'}`} style={{ opacity: dark && landing.lit < LANDING_LAMP ? [0.93, 0.82, 0.7, 0.58, 0.42][landing.lit] : dim ? DIM : 0 }} aria-hidden="true" />
          {/* Fairy lights, neon, running screens, the radio, party lights. */}
          <StubeGlow roomId={roomId} W={W} screen={room.screen} flat={room.flat} tvNear={THING_NEAR.tv} radioNear={THING_NEAR.radio} trainNear={THING_NEAR.train} lit={dark ? 1 : lit} paused={!!open || tour || covered || eco || videosBig} />
          <div ref={lampRef} className="rm-stube-lamp rm-deep" style={{ ...pct(...LAMP_BOX), ...deepAt(LAMP_NEAR) }} aria-hidden="true">
            <div className={`rm-stube-lamp-swing${swing ? ` is-swing-${swing % 2 ? 'a' : 'b'}` : ''}`}>
              {shotsShown.map((s) => (
                <img key={`${roomId}-${s}`} src={room.lamp[s]} alt="" className="rm-stube-photo" decoding="async" style={shotStyle(s)} />
              ))}
            </div>
          </div>
          {/* Glass of the window: rain or snow from the window weather. */}
          {(rainy || weather === 'snow') && (
            <div className={`rm-stube-glass rm-deep is-${rainy ? 'rain' : 'snow'}`} style={{ ...pct(...room.glass), ...deepAt(1) }} aria-hidden="true" />
          )}
          {/* The tube TV flickers and glows, more so in the dark. */}
          <div className={`rm-stube-tv rm-deep rm-stube-fx${room.flat ? ' is-flat' : ''}`} style={{ ...deepAt(THING_NEAR.tv), ...pct(...room.screen), opacity: 0.35 + lit * 0.5 }} aria-hidden="true" />
          {room.lava && <div className="rm-stube-lava rm-deep rm-stube-fx" style={{ ...deepAt(THING_NEAR.tv), ...pct(...room.lava), opacity: 0.35 + lit * 0.55 }} aria-hidden="true" />}
          {/* The lamp breathes when it is on. */}
          <div className="rm-stube-lampglow rm-deep rm-stube-fx" style={{ ...deepAt(LAMP_NEAR), ...pct(330, 130, 400, 420), opacity: lit * (dim ? 0.25 : 0.55) }} aria-hidden="true" />
          {/* Dust dancing in the sunlight. */}
          {(
            <div className="rm-stube-dust rm-deep rm-stube-fx" style={{ ...deepAt(2), opacity: sunny > 0.3 ? sunny * 0.9 : 0 }} aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <span key={i} style={{ left: `${8 + ((i * 37) % 84)}%`, top: `${22 + ((i * 53) % 50)}%`, animationDelay: `${-i * 1.7}s`, animationDuration: `${9 + (i % 5) * 2}s` }} />
              ))}
            </div>
          )}
          {/* A note now and then from the radio. */}
          <div className="rm-stube-notes rm-deep" style={{ ...pct(...room.notes), ...deepAt(THING_NEAR.radio) }} aria-hidden="true">
            <span>♪</span>
            <span>♫</span>
            <span>♪</span>
          </div>
          {/* Music videos all day long; it comes down once the landing is over. */}
          {!dark && (
            <CeilingTv key={`${roomId}-tv`} roomRef={roomRef} hitsRef={hitsRef} year={stubeTime?.year ?? 1985} wide={!!room.wide} flat={!!room.flat}
              weight={weight} pct={pct} deep={deepAt(CEILING_TV_NEAR)} paused={!!open || tour || full || inPub} onBig={setVideosBig} />
          )}
          {/* The landing: every light that strikes flashes over the room. */}
          {landing.stage === 'lights' && landing.lit > 0 && (
            <div key={landing.lit} className={`rm-land-flash is-${landing.lit}`} style={flashAt(landing.lit)} aria-hidden="true" />
          )}
          <div className="rm-stube-shade rm-stube-fx" style={{ opacity: shade }} aria-hidden="true" />
          </div>
        </div>
        <div ref={hitsRef} className="rm-stube-hits">
        {/* First, so everything else lies over them. */}
        <WallPaperButtons roomId={roomId} year={stubeTime?.year ?? 1985} pct={pct} deep={deepAt(1)} />
        <button
          type="button"
          className={`rm-stube-thing rm-deep is-lamp${!dim ? ' is-picked' : ''}`}
          style={{ ...pct(...LAMP), ...deepAt(LAMP_NEAR), ['--rm-area' as string]: '#ffd36b' }}
          onClick={cycleLight}
          aria-label={tr(`Lamp: time of day ${LIGHT_NAME[pick]}, tap to change`, `Lampe: Tageszeit ${LIGHT_NAME[pick]}, tippen zum Wechseln`)}
        >
          <span className="rm-stube-label">💡 {LIGHT_NAME[pick]}</span>
        </button>
        {THINGS.map((t) => {
          const p = panels[t.id];
          const b = badges[t.id];
          const at = room.things[t.id];
          if (!at) return null;
          const near = (t.id === 'pc' && room.pcNear) || THING_NEAR[t.id];
          return (
            <button
              key={t.id}
              type="button"
              className={`rm-stube-thing rm-deep is-${t.id}${guide?.at === t.id ? ' is-guide' : speedoOn && task?.at === t.id ? ' is-next' : ''}${caller === t.id ? ' is-caller' : ''}`}
              style={{ ...pct(...at), ...deepAt(near), ['--rm-area' as string]: t.color }}
              onPointerDown={() => warmThingFilm(t.id)}
              onClick={go(t.id)}
              aria-label={`${t.label}: ${p.title}${b ? ` (${b.text})` : ''}`}
            >
              <span className="rm-stube-label">{t.label}</span>
              {caller === t.id && <span className="rm-stube-bubble" aria-hidden="true">{CALL_TEXT[t.id as Caller]}</span>}
              {guide?.at === t.id && task && (
                <span className="rm-guide" aria-hidden="true">
                  <small>{guide.done ? tr('Next stop', 'Weiter geht’s hier') : tr('Start here', 'Fang hier an')}</small>
                  <span>{task.icon} {task.text}</span>
                  <span className="rm-guide-dots">{Array.from({ length: guide.of }, (_, i) => <i key={i} className={i < guide.done ? 'is-done' : i === guide.done ? 'is-now' : ''} />)}</span>
                </span>
              )}
              {b && <span className={`rm-stube-badge is-${b.tone ?? 'red'}`}>{b.text}</span>}
            </button>
          );
        })}
        </div>
        </div>
        <div className={`rm-pub-dusk${inPub ? ' is-on' : ''}`} style={{ width: `${pubFrom * 100}%` }} aria-hidden="true" />
        <Hearth left={main} width={HEARTH_W / all} shots={shotsShown.map((s) => ({ s, style: shotStyle(s) }))} load={!full} dim={dim ? DIM : 0} paused={!pubAwake || outdoors} />
        <FrontDoor left={(W + HEARTH_W) / all} width={FRONT_W / all} shots={shotsShown.map((s) => ({ s, style: shotStyle(s) }))} street={outShots} bright={outBright} dim={dim ? DIM : 0} state={front} load={!full} away={outdoors} onOpen={askOut} />
        <Street left={streetFrom} width={STREET_W / all} shots={outShots} weight={outLight.weight} rain={rain} load={!full && streetSeen} at={onStreet} awake={pubAwake && door === 'shut'} still={eco || reduced} away={inPub || !outdoors} onHome={goHome} birthYear={birthYear} kept={keptIds} onThing={(t) => { playTap(); setFound(t); }} onSong={() => setSongOpen(true)} />
        {!full && <Post at={W + HEARTH_W - 80} all={all} bright={(0.55 + sunny * 0.45) * (dim ? 0.8 : 1)} />}
        {!full && <Post at={W - 34} all={all} bright={(0.55 + sunny * 0.45) * (dim ? 0.8 : 1)} />}
        <PubDoor left={hall} width={DOOR_W / all} shots={outShots} weight={outLight.weight} dim={0} state={door} load={!full} awake={pubAwake && !inPub && !eco && !reduced && gloom > 0.3} gloom={gloom} onOpen={goIn} />
        <HobbyRoom left={pubFrom} shots={shotsShown.map((s) => ({ s, style: shotStyle(s) }))} awake={pubAwake} weight={weight} inside={inPub && pubAwake} shut={!inPub} />
        </div>
        {dark && landing.film && <FilmLayer film={landing.film} className={landing.lit === LANDING_LAMP ? 'is-over' : ''} />}
        {landing.stage === 'lights' && landing.film && landing.lit === LANDING_LAMP && <div className="rm-land-lamp" aria-hidden="true" />}
        {dark && <button type="button" className="rm-land-skip" onClick={skipLights} aria-label={tr('Switch all lights on', 'Alle Lichter an')} />}
        {landing.burning && <div className="rm-land-drop" aria-hidden="true" />}
        {(landing.calling || landing.burning) && <Afterburner level={burnLevel} lit={landing.burning} ms={BURN_MS} />}
        {nosOn && <LandingCall roomRef={roomRef} level={burnLevel} music={music} />}
        {landing.stage === 'mission' && landing.ask !== 'mission' && (
          <TopicCheck
            key={landing.ask}
            start={landing.ask === 'topics' ? null : landing.ask}
            birthYear={birthYear}
            year={stubeTime?.year ?? 1985}
            memories={memories}
            onSave={onSave}
            onVisit={visit}
            onMission={startMission}
            onTour={() => { endLanding(); startTour(); }}
            onClose={endLanding}
          />
        )}
        {landing.stage === 'mission' && landing.ask === 'mission' && <BlitzMission year={stubeTime?.year ?? 1985} next={afterMission} onFuture={go('window')} onDone={() => gas('mission')} onClose={endLanding} />}
        {!full && !eco && !reduced && !inPub && (outdoors || front === 'opening') && pubAwake && <StreetWeather rain={rain} bright={outBright} inward={!outdoors} />}
        {cold && <div className="rm-street-cold" aria-hidden="true" />}
        {songOpen && <SongCard onClose={() => { playTap(); setSongOpen(false); }} onChoose={() => { playTap(); setSongOpen(false); setMusicAsk(true); }} />}
        {found && <WayCard key={found.pic} thing={found} memory={memories.find((m) => m.id === wayMemoryId(found))} birthYear={birthYear} onSave={onSave} onRemove={onRemove} onClose={() => { playTap(); setFound(null); }} />}
        {musicAsk && createPortal(
          <MusicAsk
            birthYear={birthYear}
            onTick={() => { playTap(); vibrate([45]); }}
            onClose={() => { playTap(); setMusicAsk(false); }}
            onDone={(v) => {
              playTap();
              saveYouthMusic(v);
              setMusicAsk(false);
              if (outdoors) restartStreetSongs();
              else goOutdoors();
            }}
          />,
          document.body
        )}
        {asking && (
          <ExitAsk
            title={tr('Sure you want out?', 'Sicher raus?')}
            warning={tr('(Caution: dangerous)', '(Vorsicht: Gefährlich)')}
            yes={tr('Yes', 'Ja')}
            no={tr('No', 'Nein')}
            onYes={leave}
            onNo={() => { playTap(); setAsking(false); }}
          />
        )}
        {inPub && <button type="button" className="rm-pub-exit" onClick={() => { playTap(); goOut(); }}>🚪 {tr('Go out', 'Rausgehen')}</button>}
        <div className={`rm-pubdoor-veil${veil ? ' is-on' : ''}`} aria-hidden="true" />
        {/* What lies beyond the edge: swipe there, or tap the arrow. */}
        {(['left', 'right'] as const).map((side) => {
          if (view[side] - (side === 'left' ? zone.from : 1 - zone.to) < 0.015) return null;
          const beyond = (inPub ? [{ id: 'out', label: tr('Way out', 'Ausgang'), at: pubFrom }, ...HOBBY_THINGS.map((t) => ({ id: t.id as string, label: t.label, at: (pubPx + t.at[0] + t.at[2] / 2) / all })), { id: 'taproom', label: tr('Taproom', 'Gaststube'), at: (pubPx + TAPROOM_AT) / all }] : outdoors ? [
            { id: 'home', label: tr('Home', 'Nach Hause'), at: streetFrom + 210 / all },
            { id: 'pub', label: 'S’Kneiple', at: doorX },
          ] : [
            ...THINGS.flatMap((t) => (room.things[t.id] ? [{ id: t.id as string, label: t.label, at: spot(room.things[t.id]!) }] : [])),
            { id: 'hearth', label: tr('Fireside', 'Kaminzimmer'), at: main + HEARTH_W / 2 / all },
            { id: 'front', label: tr('Front door', 'Haustür'), at: frontX },
          ]).filter((t) => {
            const mid = t.at;
            return side === 'left' ? mid < view.left + 0.02 : mid > 1 - view.right - 0.02;
          });
          // The ones next to the edge by name, as many as fit.
          const nearest = [...beyond].sort((p, n) => (side === 'left' ? n.at - p.at : p.at - n.at)).slice(0, 2);
          // … and always the one with a note on it.
          const noted = beyond.find((t) => badges[t.id as StubeArea]);
          if (noted && !nearest.includes(noted)) nearest[nearest.length - 1] = noted;
          else if (noted) nearest.sort((p, n) => Number(p === noted) - Number(n === noted));
          const b = noted && badges[noted.id as StubeArea];
          return (
            <button
              key={side}
              type="button"
              className={`rm-stube-more is-${side}`}
              onClick={() => {
                playTap();
                step(side === 'left' ? -1 : 1);
              }}
              aria-label={`${side === 'left' ? tr('Look left', 'Nach links schauen') : tr('Look right', 'Nach rechts schauen')}${beyond.length ? `: ${beyond.map((t) => t.label).join(', ')}` : ''}${b ? ` (${b.text})` : ''}`}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={side === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} />
              </svg>
              {beyond.length > 0 && (
                <span className="rm-stube-more-text">
                  {nearest.map((t) => <span key={t.id}>{t.label}</span>)}
                  {b && <b className={`is-${b.tone ?? 'red'}`}>{b.text}</b>}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {jump && (
        <div className="rm-speedo-dock">
          {speedoOn && <Speedometer roomRef={roomRef} task={task} source={sparkFrom} year={jump.now} onJump={() => { playTap(); setChoosing(true); }} />}
        </div>
      )}
      {jump && choosing && <YearPicker {...jump} onClose={() => setChoosing(false)} />}
      <div className="rm-stube-rooms" role="radiogroup" aria-label={tr('Room', 'Raum')}>
        {KINDS.map(({ kind, name, icon }) => (
          <button
            key={kind}
            type="button"
            role="radio"
            aria-checked={kind === stubeRoomKind()}
            className={`rm-stube-roombtn${kind === stubeRoomKind() ? ' is-on' : ''}`}
            onClick={() => {
              if (kind === stubeRoomKind()) return;
              playTap();
              setStubeRoom(kind);
            }}
          >
            <span aria-hidden="true">{icon}</span> {name}
          </button>
        ))}
        <button type="button" className="rm-stube-roombtn is-hobby" onClick={() => { playTap(); if (inPub) goOut(); else if (outdoors) lookAt(doorX, 7000); else lookAt(frontX, 2600); }}>
          <span aria-hidden="true">{inPub ? '🚪' : '🍺'}</span> {inPub ? tr('Back to the room', 'Zurück in die Stube') : tr('Hobby room', 'Hobbyraum')}
        </button>
        <EngineSwitch />
        <PartySwitch />
      </div>
      <p className="rm-stube-light">
        <span aria-hidden="true">{shots.from === 'night' || shots.from === 'evening' ? '🌙' : '☀️'}</span> {PHASE[phase]}
        {!dim && (
          <>
            {' · '}
            {pick === 'auto' ? tr('real daylight', 'echtes Tageslicht') : tr('picked at the lamp', 'an der Lampe gewählt')} ·{' '}
            <button type="button" className="rm-stube-lightauto" onClick={backToDark}>
              {tr('back to dark', 'zurück zu dunkel')}
            </button>
          </>
        )}
        {pick === 'auto' && light.times.rise != null && (
          <>
            {' · '}
            {tr('sunrise', 'Sonnenaufgang')} {clock(light.times.rise)} · {tr('sunset', 'Sonnenuntergang')} {clock(light.times.set)}
          </>
        )}
      </p>
      <p className="rm-stube-hint">{tr('Swipe through the room and tap something', 'Wisch durchs Zimmer und tippe etwas an')}</p>
      {open && (
        <AreaSheet
          panel={panels[open.id]}
          color={THINGS.find((t) => t.id === open.id)!.color}
          origin={open.origin}
          onClose={close}
        />
      )}
    </section>
    <TourButton onClick={startTour} disabled={full} />
    </>
  );
};

const AreaSheet: React.FC<{ panel: StubePanel; color: string; origin: string; onClose: () => void }> = ({ panel, color, origin, onClose }) => {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const t = window.setTimeout(playPop, 60);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      // A sheet on top (e.g. a card of today's games) closes first.
      if (e.key === 'Escape' && !musicPanelOpen() && !document.querySelector('.rm-sheet-backdrop')) close();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      before?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = () => {
    playTap();
    closeRef.current();
  };

  return createPortal(
    <div className="rm-stube-sheet-wrap rm-fixed">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={panel.title}
        tabIndex={-1}
        className="rm-stube-sheet"
        style={{ transformOrigin: origin, ['--rm-area' as string]: color }}
      >
        <div className="rm-stube-sheet-head">
          <button type="button" className="rm-stube-back" onClick={close}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            {tr('Back to the living room', 'Zurück in die Stube')}
          </button>
          <p className="rm-stube-kicker">{panel.kicker}</p>
          <h2 className="rm-stube-title">{panel.title}</h2>
          {panel.intro && <p className="rm-stube-intro">{panel.intro}</p>}
        </div>
        <div className="rm-stube-sheet-body">{panel.body}</div>
        {/* An area covers the music of the bottom edge, so it brings its own (Marco, 2026-12-27). */}
        <MusicBar className="rm-stube-sheet-music" />
      </div>
    </div>,
    document.body
  );
};

/** A big tappable row inside an area. */
export const StubeAction: React.FC<{
  icon: string;
  title: string;
  text?: string;
  badge?: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ icon, title, text, badge, onClick }) => (
  <button type="button" className="rm-stube-action" onClick={onClick}>
    <span className="rm-stube-action-icon" aria-hidden="true">{icon}</span>
    <span className="rm-stube-action-text">
      <span className="rm-stube-action-title">{title}</span>
      {text && <span className="rm-stube-action-sub">{text}</span>}
    </span>
    {badge && <span className="rm-stube-action-badge">{badge}</span>}
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="shrink-0 opacity-60">
      <path d="M9 6l6 6-6 6" />
    </svg>
  </button>
);
