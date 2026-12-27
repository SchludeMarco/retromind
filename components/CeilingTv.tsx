import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { RoomShot } from '../lib/daylight';
import { tr } from '../lib/i18n';
import { holdMusic } from '../lib/musicDuck';
import { setMuted, useMuted } from '../lib/mute';
import { setEffectLevel, useEffectLevel } from '../lib/powerMode';
import { PRIVACY_URL, setConsent, useConsent } from '../lib/privacy';
import { playTvOn } from '../lib/roomSounds';
import { playTap } from '../lib/uiSounds';
import { Modal } from './Modal';
import { musicVideosOf, Player, type Video } from './StubeTv';
import { lightOf } from './WallThings';
import './ceilingTv.css';

// The TV under the ceiling of the Stube (Marco, 2026-12-27: "Es sollte auch ein
// Fernseher von der Decke hängen, in dem immer Musikvideos von früher laufen.
// Die ganze Zeit. Toujours."), and only with full effects ("nur sinnvoll, wenn
// man volle Power eingestellt hat"): on a weaker step it hangs there switched
// off, and a tap offers the switch. It runs without sound beside the visitor's
// music; a tap turns its sound on, and the music waits meanwhile.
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

/** Less data and less movement are asked for: it waits for a tap. */
const holdsBack = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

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
    if (!failed) ran.current = true;
    if (at.n + 1 < videos.length) setAt({ ...at, n: at.n + 1 });
    else nextYear();
  };
  return { video: videos[at.n] as Video | undefined, next };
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
}> = ({ roomRef, hitsRef, year, wide, flat, weight, pct, deep, paused }) => {
  const power = useEffectLevel() === 'power';
  const allowed = useConsent('youtube') === true;
  const [started, setStarted] = useState(() => !holdsBack());
  const [asking, setAsking] = useState(false);
  const [sound, setSound] = useState(false);
  const muted = useMuted();
  const inRoom = useInRoom(roomRef);
  const watching = inRoom && !paused;
  const on = power && allowed && started;
  // The player only loads once one really stands in the room, then it stays.
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (watching) setSeen(true);
  }, [watching]);
  const { video, next } = useProgram(on && seen, year);

  const loud = on && !!video && sound && !muted && watching;
  useEffect(() => {
    if (!loud) return;
    holdMusic(true, 'ceiling-tv');
    return () => holdMusic(false, 'ceiling-tv');
  }, [loud]);

  // The button goes into another layer, which is there after the first render.
  const [hits, setHits] = useState<HTMLElement | null>(null);
  useEffect(() => setHits(hitsRef.current), [hitsRef]);

  const switchOn = () => {
    playTvOn();
    setConsent('youtube', true);
    setEffectLevel('power');
    setStarted(true);
    setAsking(false);
  };
  const tap = () => {
    playTap();
    if (!power || !allowed) return setAsking(true);
    if (!started) {
      playTvOn();
      return setStarted(true);
    }
    const louder = !sound || muted;
    if (louder) setMuted(false);
    setSound(louder);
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
            {on && !video && <div className="rm-ctv-snow" />}
            {on && video && <Player key={video.id} video={video} onNext={next} bare quiet={!loud} still={!watching} />}
          </div>
        </div>
      </div>
      {hits && createPortal(
        <button
          type="button"
          className="rm-stube-thing rm-deep is-ceiling-tv"
          style={{ ...place, ['--rm-area' as string]: '#ff4fd8' }}
          onClick={tap}
          aria-label={!on ? tr('Ceiling TV: switch on the music videos', 'Deckenfernseher: Musikvideos einschalten') : loud ? tr('Ceiling TV: sound off', 'Deckenfernseher: Ton aus') : tr('Ceiling TV: sound on', 'Deckenfernseher: Ton an')}
        >
          <span className="rm-stube-label">{on ? (loud ? '🔊' : '🔇') : '▶'} {name}</span>
        </button>,
        hits
      )}
      {asking && createPortal(
        <Modal label={name} onClose={() => setAsking(false)}>
          <h3 className="text-2xl font-bold mb-3">{tr('Music videos around the clock', 'Musikvideos rund um die Uhr')}</h3>
          <p className="mb-3">
            {tr(
              `The TV under the ceiling plays music videos from around ${year}, one after another, for as long as you are in the room. A tap on it turns the sound on or off.`,
              `Der Fernseher unter der Decke spielt Musikvideos aus der Zeit um ${year}, eins nach dem anderen, solange du im Zimmer bist. Ein Tipp darauf schaltet den Ton an oder aus.`
            )}
          </p>
          {!power && <p className="mb-3">{tr('It only runs with the effects on “⚡ Full”. That needs a strong phone, more battery and more data.', 'Er läuft nur, wenn die Effekte auf „⚡ Voll“ stehen. Das braucht ein starkes Handy, mehr Akku und mehr Datenvolumen.')}</p>}
          {!allowed && (
            <p className="text-sm mb-3">
              {tr(
                'The videos come from YouTube (Google), which then gets your IP address and may store data in your browser. You can undo it in the settings. ',
                'Die Videos kommen von YouTube (Google). YouTube bekommt dann deine IP-Adresse und kann Daten im Browser speichern. Widerrufen kannst du es in den Einstellungen. '
              )}
              <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer" className="underline">{tr('Privacy', 'Datenschutz')}</a>
            </p>
          )}
          <div className="flex flex-wrap gap-3 mt-5">
            <button type="button" onClick={switchOn} className="retro-button px-5 py-3 border-2 border-retro-ink font-bold bg-retro-ink text-white">
              {power ? tr('Switch on', 'Einschalten') : tr('⚡ Full effects and switch on', '⚡ Volle Effekte und einschalten')}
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
