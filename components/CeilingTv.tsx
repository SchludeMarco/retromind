import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { RoomShot } from '../lib/daylight';
import { tr } from '../lib/i18n';
import { holdMusicFor } from '../lib/musicDuck';
import { setMuted, useMuted } from '../lib/mute';
import { setEffectLevel, useEffectLevel } from '../lib/powerMode';
import { PRIVACY_URL, setConsent, useConsent } from '../lib/privacy';
import { useBackStep } from '../lib/backStep';
import { playTvOn } from '../lib/roomSounds';
import { playTap } from '../lib/uiSounds';
import { Modal } from './Modal';
import { MusicVideos, type Running } from './MusicVideos';
import { musicVideosOf, Player, type Video } from './StubeTv';
import { lightOf } from './WallThings';
import './ceilingTv.css';

// The TV under the ceiling of the Stube (Marco, 2026-12-27: "Es sollte auch ein
// Fernseher von der Decke hängen, in dem immer Musikvideos von früher laufen.
// Die ganze Zeit. Toujours."), and only with full effects ("nur sinnvoll, wenn
// man volle Power eingestellt hat"): on a weaker step it hangs there switched
// off. It runs without sound beside the visitor's music; the small button on it
// turns its sound on, and the music waits meanwhile. A tap on the TV opens the
// video large, with more to choose from (components/MusicVideos.tsx).
// Rendered by scripts/stube-ceiling-tv.py.

/** Pictures 800 px wide; screen: left, top, width, height in percent. */
const TVS = {
  tube: { src: '/stube/decke/roehre.webp', tall: 880 / 800, screen: [11.96, 34.49, 76.09, 49.41] },
  flat: { src: '/stube/decke/flach.webp', tall: 760 / 800, screen: [6.96, 36.53, 86.09, 50.97] },
} as const;

/** The year first, then the ones around it, and round again. */
const AROUND = [0, -1, 1, -2, 2];
/** Nothing found at all (offline?): another try after this long. */
const RETRY_MS = 60000;

type Rect = [number, number, number, number];
/** Where it hangs in the room's photo: under the bare ceiling, clear of the lamp. */
const hangs = (wide: boolean, flat: boolean): Rect => {
  const [mid, w] = wide ? [1290, flat ? 420 : 380] : [838, 350];
  return [mid - w / 2, 0, w, w * TVS[flat ? 'flat' : 'tube'].tall];
};

/** Someone tapped "run in the room" on this device: from then on it starts by itself. */
const WANTED_KEY = 'retromind.ceilingTv';
const wanted = () => {
  try {
    return localStorage.getItem(WANTED_KEY) === '1';
  } catch {
    return false;
  }
};

/** Less data and less movement are asked for: it waits for a tap, the first time. */
const holdsBack = () =>
  !wanted() && (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData);

/** One stands in the room: it is in sight and nothing lies over it. */
function useInRoom(roomRef: React.RefObject<HTMLElement | null>): boolean {
  const [inRoom, setInRoom] = useState(false);
  useEffect(() => {
    const look = () => {
      const el = roomRef.current;
      const r = el?.getBoundingClientRect();
      if (!el || !r || document.hidden || document.documentElement.classList.contains('rm-splash-up')) return setInRoom(false);
      const top = Math.max(0, r.top);
      const bottom = Math.min(window.innerHeight, r.bottom);
      setInRoom(bottom - top > 60 && el.contains(document.elementFromPoint(r.left + r.width / 2, (top + bottom) / 2)));
    };
    look();
    const t = window.setInterval(look, 700);
    document.addEventListener('visibilitychange', look);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', look);
    };
  }, [roomRef]);
  return inRoom;
}

/** What is on: one video after another, without end. */
function useProgram(on: boolean, year: number) {
  const [at, setAt] = useState({ around: 0, n: 0 });
  const [videos, setVideos] = useState<Video[]>([]);
  const [again, setAgain] = useState(0);
  /** Picked in the large view: it runs on here, then the program goes on. */
  const [guest, setGuest] = useState<{ video: Video; start: number } | null>(null);
  // Years in a row without a single video that runs.
  const empty = useRef(0);
  const ran = useRef(false);
  const nextYear = () => {
    empty.current = ran.current ? 0 : empty.current + 1;
    ran.current = false;
    setVideos([]);
    setAt((a) => ({ around: (a.around + 1) % AROUND.length, n: 0 }));
  };
  useEffect(() => {
    empty.current = 0;
    ran.current = false;
    setGuest(null);
    setVideos([]);
    setAt({ around: 0, n: 0 });
  }, [year]);
  useEffect(() => {
    if (!on) return;
    let live = true;
    let t = 0;
    const load = () =>
      musicVideosOf(year + AROUND[at.around]).then((v) => {
        if (!live) return;
        if (v.length) setVideos(v);
        else nextYear();
      });
    if (empty.current >= AROUND.length) {
      t = window.setTimeout(() => {
        empty.current = 0;
        setAgain((n) => n + 1);
      }, RETRY_MS);
    } else void load();
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [on, year, at.around, again]);
  const next = (failed: boolean) => {
    if (guest) return setGuest(null);
    if (!failed) ran.current = true;
    if (at.n + 1 < videos.length) setAt({ ...at, n: at.n + 1 });
    else nextYear();
  };
  return { video: guest?.video ?? (videos[at.n] as Video | undefined), start: guest?.start ?? 0, next, show: (video: Video, start: number) => setGuest({ video, start }) };
}

export const CeilingTv: React.FC<{
  roomRef: React.RefObject<HTMLElement | null>;
  /** The layer with the things to tap; its button hangs there, over the lights of the room. */
  hitsRef: React.RefObject<HTMLElement | null>;
  year: number;
  wide: boolean;
  flat: boolean;
  weight: (s: RoomShot) => number;
  pct: (x: number, y: number, w: number, h: number) => React.CSSProperties;
  deep: React.CSSProperties;
  /** An area is open or the landing has the room. */
  paused: boolean;
  /** The large view opens or closes: the room behind it can rest. */
  onBig: (big: boolean) => void;
}> = ({ roomRef, hitsRef, year, wide, flat, weight, pct, deep, paused, onBig }) => {
  const power = useEffectLevel() === 'power';
  const allowed = useConsent('youtube') === true;
  const [started, setStarted] = useState(() => !holdsBack());
  const [asking, setAsking] = useState(false);
  const [sound, setSound] = useState(false);
  /** The large view is open. */
  const [big, setBig] = useState(false);
  const running = useRef<Running>({ time: 0 });
  const close = () => {
    const { video: v, time } = running.current;
    if (v) show(v, time);
    setBig(false);
    onBig(false);
  };
  useBackStep('rmMusicVideos', big, close);
  const muted = useMuted();
  const inRoom = useInRoom(roomRef);
  const watching = inRoom && !paused;
  const on = power && allowed && started;
  // The player only loads once one really stands in the room, then it stays.
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (watching) setSeen(true);
  }, [watching]);
  const { video, start, next, show } = useProgram(on && seen, year);

  const loud = on && !!video && !big && sound && !muted && watching;
  useEffect(() => {
    holdMusicFor('ceiling-tv', loud);
    return () => holdMusicFor('ceiling-tv', false);
  }, [loud]);

  // The button goes into another layer, which is there after the first render.
  const [hits, setHits] = useState<HTMLElement | null>(null);
  useEffect(() => setHits(hitsRef.current), [hitsRef]);

  const open = () => {
    // Switched off, it goes on with what was seen last, if anything.
    if (on && video) running.current.video = video;
    setBig(true);
    onBig(true);
  };
  const allow = () => {
    playTvOn();
    setConsent('youtube', true);
    setAsking(false);
    open();
  };
  const tap = () => {
    playTap();
    if (!allowed) return setAsking(true);
    playTvOn();
    open();
  };
  const toggleSound = () => {
    playTap();
    const louder = !sound || muted;
    if (louder) setMuted(false);
    setSound(louder);
  };
  const runInRoom = () => {
    playTvOn();
    setEffectLevel('power');
    try {
      localStorage.setItem(WANTED_KEY, '1');
    } catch {
      /* not kept, still runs this time */
    }
    setStarted(true);
  };

  const tv = TVS[flat ? 'flat' : 'tube'];
  const [bright, warm] = lightOf(weight);
  const [left, top, width, height] = tv.screen;
  const place = { ...pct(...hangs(wide, flat)), ...deep };
  const name = tr('Music videos', 'Musikvideos');
  return (
    <>
      <div className={`rm-ctv rm-deep${flat ? ' is-flat' : ''}`} style={place} aria-hidden="true">
        <div className="rm-ctv-drop">
          <img src={tv.src} alt="" decoding="async" style={{ filter: `brightness(${bright.toFixed(2)}) sepia(${(warm * 0.6).toFixed(2)})` }} />
          <div className={`rm-ctv-screen${on ? ' is-on' : ''}`} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}>
            {on && !big && !video && <div className="rm-ctv-snow" />}
            {on && !big && video && <Player key={video.id} video={video} start={start} onTime={(t) => (running.current.time = t)} onNext={next} bare quiet={!loud} still={!watching} />}
          </div>
        </div>
      </div>
      {hits && createPortal(
        <>
          <button
            type="button"
            className="rm-stube-thing rm-deep is-ceiling-tv"
            style={{ ...place, ['--rm-area' as string]: '#ff4fd8' }}
            onClick={tap}
            aria-label={tr('Ceiling TV: open the music videos large', 'Deckenfernseher: Musikvideos groß öffnen')}
          >
            <span className="rm-stube-label">▶ {name}</span>
          </button>
          {on && (
            <div className="rm-ctv-side rm-deep" style={place}>
              <button type="button" className="rm-ctv-sound" onClick={toggleSound} aria-pressed={sound && !muted} aria-label={tr('Sound of the ceiling TV', 'Ton des Deckenfernsehers')}>
                <span aria-hidden="true">{sound && !muted ? '🔊' : '🔇'}</span>
              </button>
            </div>
          )}
        </>,
        hits
      )}
      {big && createPortal(
        <MusicVideos
          year={year}
          running={running}
          onClose={close}
          onQuiet={() => setSound(false)}
          onRoom={power && started ? undefined : runInRoom}
        />,
        document.body
      )}
      {asking && createPortal(
        <Modal label={name} onClose={() => setAsking(false)}>
          <h3 className="text-2xl font-bold mb-3">{tr('Music videos of your time', 'Musikvideos aus deiner Zeit')}</h3>
          <p className="mb-3">
            {tr(
              `Music videos from around ${year}, nice and large, with a list to pick the next one from.`,
              `Musikvideos aus der Zeit um ${year}, schön groß und mit einer Liste, aus der du dir das nächste aussuchst.`
            )}
          </p>
          <p className="text-sm mb-3">
            {tr(
              'The videos come from YouTube (Google), which then gets your IP address and may store data in your browser. You can undo it in the settings. ',
              'Die Videos kommen von YouTube (Google). YouTube bekommt dann deine IP-Adresse und kann Daten im Browser speichern. Widerrufen kannst du es in den Einstellungen. '
            )}
            <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="underline">{tr('Privacy', 'Datenschutz')}</a>
          </p>
          <div className="flex flex-wrap gap-3 mt-5">
            <button type="button" onClick={allow} className="retro-button px-5 py-3 border-2 border-retro-ink font-bold bg-retro-ink text-white">
              ▶ {tr('Watch', 'Ansehen')}
            </button>
            <button type="button" onClick={() => setAsking(false)} className="retro-button px-5 py-3 border-2 border-retro-ink font-bold bg-white">
              {tr('Not now', 'Jetzt nicht')}
            </button>
          </div>
        </Modal>,
        document.body
      )}
    </>
  );
};
