import { isEcoAuto, leaveEco, setEffectLevel, useEffectLevel, watchSpeed } from '../lib/powerMode';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MantelClock } from './MantelClock';
import { RetroCar } from './RetroCar';
import { DecadeGhosts } from './DecadeGhosts';
import { BLAST_MS, ExhaustSmoke, Tailpipes } from './Exhaust';
import { ButtonGrime, Sparks, RustAndDirt } from './EngineGrime';
import { LogoOil } from './LogoOil';
import { startTicking, introPending, playWarp, playThunder, WARP_SECONDS, INTRO_NAME_AT, INTRO_NAME_END, INTRO_SLOGAN_AT, INTRO_SLOGAN_END, INTRO_START, GATE_OPEN_MS, KEY_MS, KEY_ROAR_MS, turnKey } from '../lib/clockSounds';
import { setMuted, useMuted } from '../lib/mute';
import { LoudSign } from './LoudSign';
import { ToggleKnob } from './fx/ToggleKnob';
import { tr } from '../lib/i18n';
import { PRIVACY_URL, setConsent, useConsent } from '../lib/privacy';
import { TimeCircuitRow, type Stamp } from './ArrivalShow';
import { TravelDatePicker } from './TravelDatePicker';
import { setFullSongsWanted, useFullSongsCheck, useFullSongsWanted } from '../lib/fullSongs';
import { openSpotifyApp } from '../lib/spotifyConnect';
import { beginSpotifyLogin } from '../lib/spotifyAuth';
import { holdPreload, preloadFinished, usePreload } from '../lib/preload';
import { PreloadLine, PreloadNoteSlot, PreloadStatus } from './PreloadStatus';
import { useVibrationOff, setVibrationOff, vibrate, vibrateJolt, vibrateSlogan } from '../lib/haptics';

// After the start button the time machine pulls you in (Marco, 2026-10-14):
// everything spirals into the clock's face while rings rush towards its
// centre (WARP_MS), a bright light swallows the screen
// (FLASH_MS), and the light opens from the middle like an iris onto what
// lies on the other side, the time machine's ticket or the living room
// (IRIS_MS). The sound to it is lib/clockSounds playWarp.
const WARP_MS = WARP_SECONDS * 1000;
const FLASH_MS = 320;
const IRIS_MS = 1700;
// Without motion: a calm fade through the light instead.
const CALM_WARP_MS = 500;
// And the start screen just fades instead of rolling up.
const CALM_GATE_MS = 650;
// How long the "the clock is running" note stays after the first tap.
const HEARD_NOTE_MS = 6000;
// The speed the time machine needs, reached as the warp swallows everything.
const TIME_SPEED = 88;
// The start button waits until the start's sounds are loaded (lib/preload.ts). Only
// if the loading makes no progress at all for this long (a dead connection)
// does it let you start anyway, so nobody is locked out.
const PRELOAD_STUCK_MS = 30_000;
// The engine and the jingle after the key: the preloading pauses meanwhile.
const IGNITION_HOLD_MS = KEY_MS + 3000;

// A time-travel film's look for the welcome screen (Marco, 2026-10-18: "viel
// mehr dem Thema entsprechend … gerne dem Film zurück in die Zukunft
// entsprechend", "animierte Blitze dürfen natürlich nicht fehlen"): lightning
// over the clock, a chrome-and-fire title, time circuits showing where the
// journey goes, a flux button whose speedometer races to 88 and leaves two
// trails of fire. Only the mood is borrowed, no logo, font or film picture.

// Where in its cycle a bolt flashes (the rmBolt keyframes in index.css), and
// how far away each one sounds: bolt a strikes the clock, b and c are farther.
const FLASH_AT = 0.81;
const BOLT_DISTANCE = { a: 0, b: 0.6, c: 0.9 } as const;
const BOLTS = {
  a: ['M520 -10 L494 90 L534 112 L478 210 L520 228 L496 330', 'M534 112 L590 160 L576 196 L626 250'],
  b: ['M150 -10 L196 110 L150 140 L232 270 L190 290 L262 430', 'M150 140 L96 230 L118 262 L70 340'],
  c: ['M880 -10 L842 96 L890 126 L800 250 L846 272 L772 400', 'M890 126 L940 210 L912 236 L960 320'],
} as const;

/**
 * "Full songs" (lib/fullSongs): with the switch on, the welcome screen checks
 * before the journey whether the decade's hits will play in full and offers
 * what helps if not: sign in to Spotify, open the Spotify app first (phones,
 * like at the gaming door: Marco, 2026-11-29), or says that Spotify Free and
 * some browsers only get 30-second previews. Marco, 2026-12-15.
 */
const SpotifyAppCheck: React.FC<{ active: boolean }> = ({ active }) => {
  const state = useFullSongsCheck(active);
  if (!state) return null;
  if (state === 'ready')
    return (
      <p className="rm-splash-spotify is-ready relative" aria-live="polite">
        {tr('♪ Spotify ready: full songs on your journey', '♪ Spotify bereit: auf der Reise ganze Songs')}
      </p>
    );
  // Spotify Free: say so, and offer to sign in with another (Premium)
  // account, in case Spotify picked the wrong one (Marco, 2026-12-15).
  if (state === 'free')
    return (
      <div className="relative flex flex-col items-center gap-2">
        <p className="rm-splash-spotify is-note" aria-live="polite">
          {tr('♪ This Spotify account is not Premium, so you hear 30-second previews.', '♪ Dieses Spotify-Konto hat kein Premium, darum hörst du 30-Sekunden-Ausschnitte.')}
        </p>
        <button
          type="button"
          className="rm-splash-spotify"
          style={{ marginTop: 0 }}
          onClick={() => beginSpotifyLogin({ switchAccount: true }).catch(() => undefined)}
        >
          {tr('♪ Sign in with your Premium account', '♪ Mit Premium-Konto anmelden')}
        </button>
      </div>
    );
  if (state === 'browser')
    return (
      <p className="rm-splash-spotify is-note relative" aria-live="polite">
        {tr('♪ This browser only plays 30-second previews. Chrome, Edge or Firefox play full songs.', '♪ Dieser Browser spielt nur 30-Sekunden-Ausschnitte. Chrome, Edge oder Firefox spielen ganze Songs.')}
      </p>
    );
  return (
    <button
      type="button"
      className="rm-splash-spotify relative"
      onClick={() => {
        if (state === 'login') beginSpotifyLogin().catch(() => undefined);
        else openSpotifyApp();
      }}
    >
      {state === 'login'
        ? tr('♪ Sign in to Spotify for full songs', '♪ Für ganze Songs bei Spotify anmelden')
        : tr('♪ Open your Spotify app first for full songs, then come back', '♪ Für ganze Songs erst die Spotify-App öffnen, dann zurückkommen')}
    </button>
  );
};

/**
 * Lightning: three bolts flicker now and then (one strikes the clock) and
 * light up the room, each with its thunder; during the warp they strike
 * non-stop (the warp's own sound carries that part, so no thunder then).
 */
const Storm = React.memo(({ thunder }: { thunder: boolean }) => {
  const thunderRef = useRef(thunder);
  thunderRef.current = thunder;
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // Each cycle of a flash's animation: thunder at the moment it lights up.
  const onCycle = (bolt: keyof typeof BOLT_DISTANCE) => (e: React.AnimationEvent<HTMLSpanElement>) => {
    const seconds = parseFloat(getComputedStyle(e.currentTarget).animationDuration) || 0;
    timers.current.push(
      window.setTimeout(() => thunderRef.current && playThunder(BOLT_DISTANCE[bolt]), seconds * FLASH_AT * 1000),
    );
  };
  return (
  <div aria-hidden="true" className="rm-storm">
    {/* Each flash is one layer, its bolt drawn inside it, so a flash only
        fades that layer instead of repainting the sky. */}
    {(['a', 'b', 'c'] as const).map((b) => (
      <span key={b} className={`rm-sky-flash is-${b}`} onAnimationStart={onCycle(b)} onAnimationIteration={onCycle(b)}>
        <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMin slice" className="rm-storm-bolts rm-bolt">
          {BOLTS[b].map((d) => <path key={d} d={d} />)}
        </svg>
      </span>
    ))}
  </div>
  );
});

/**
 * The pull into the clock, drawn on one canvas at screen size (Marco,
 * 2026-10-19: the start asked so much of the graphics chip and memory that
 * it stuttered). Before, the swirl and six rings were each a CSS layer one
 * and a half screens wide, which at a phone's pixel density meant hundreds
 * of megabytes of graphics memory. Same picture: a swirl turning faster and
 * faster, rings of light rushing to the centre, a bright core that grows
 * until it fills the screen.
 */
export const WarpVortex: React.FC<{ ms: number }> = ({ ms }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);
    const cx = w / 2;
    const cy = h / 2;
    const vmax = Math.max(w, h);
    const reach = Math.hypot(cx, cy);
    const t0 = performance.now();
    let frame = 0;
    const draw = (now: number) => {
      const elapsed = now - t0;
      const k = Math.min(1, elapsed / ms);
      ctx.clearRect(0, 0, w, h);
      // The swirl: amber spokes turning ever faster, dark towards the rim.
      const turn = -1260 * k * k * (Math.PI / 180);
      const swirlR = vmax * 0.85 * (1.3 - 0.7 * k);
      ctx.globalAlpha = Math.min(1, k / 0.25);
      ctx.fillStyle = 'rgba(232, 168, 56, 0.22)';
      ctx.beginPath();
      for (let a = 0; a < 360; a += 24) {
        const a0 = turn + ((a + 13) * Math.PI) / 180;
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, swirlR, a0, a0 + (3 * Math.PI) / 180);
        ctx.closePath();
      }
      ctx.fill();
      const shade = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(swirlR, reach));
      shade.addColorStop(0, 'rgba(4, 3, 2, 0)');
      shade.addColorStop(0.18, 'rgba(4, 3, 2, 0)');
      shade.addColorStop(0.62, 'rgba(4, 3, 2, 0.85)');
      shade.addColorStop(1, 'rgba(4, 3, 2, 0.85)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
      // Rings rushing inwards, one after another.
      for (let i = 0; i < 6; i++) {
        const local = elapsed - i * 160;
        if (local < 0) continue;
        const p = (local % 950) / 950;
        const r = vmax * 0.75 * (1 - 0.98 * p * p);
        const alpha = p < 0.3 ? (p / 0.3) * 0.9 : 0.9 - ((p - 0.3) / 0.7) * 0.7;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(232, 168, 56, 0.25)';
        ctx.lineWidth = 14;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(240, 196, 120, 0.7)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      // The bright core, from halfway on, growing until it fills the screen.
      if (k > 0.5) {
        const q = (k - 0.5) / 0.5;
        const coreR = vmax * 0.2 * 4.5 * q * q * q;
        if (coreR > 1) {
          const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
          core.addColorStop(0, '#fffaf0');
          core.addColorStop(0.3, '#ffe4a8');
          core.addColorStop(0.55, 'rgba(232, 168, 56, 0.55)');
          core.addColorStop(0.72, 'rgba(232, 168, 56, 0)');
          ctx.globalAlpha = 1;
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      if (k < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [ms]);
  return <canvas ref={ref} aria-hidden="true" className="splash-vortex" />;
};

/** The flux button's emblem: three glowing tubes meeting in the middle, light running inwards. */
const FluxIcon: React.FC = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true" className="rm-flux-icon">
    <rect x="2" y="2" width="44" height="44" rx="6" className="rm-flux-box" />
    <g className="rm-flux-tubes">
      <path d="M10 10 L24 25" />
      <path d="M38 10 L24 25" />
      <path d="M24 42 L24 25" />
    </g>
    <g className="rm-flux-glow">
      <path d="M10 10 L24 25" />
      <path d="M38 10 L24 25" />
      <path d="M24 42 L24 25" />
    </g>
    <circle cx="24" cy="25" r="3.2" className="rm-flux-core" />
  </svg>
);

function toStamp(date?: string): Stamp | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date ?? '');
  if (!m) return null;
  return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
}

// The very first thing anyone sees, on top of the whole app (and the
// BootOverlay dissolve reveals it, rather than the intro card underneath).
// Purely a local greeting gate — not part of the persisted session phase —
// so it appears again on every fresh page load. The mantel clock ticks the
// whole time (lib/clockSounds.ts). The screen looks the same in every design
// (.rm-tm-*, .rm-flux-start, .rm-storm in index.css).
// onReveal fires as the white starts giving way to the main menu (music
// begins there), onStart once the splash is gone.
export const SplashScreen: React.FC<{
  onStart: () => void;
  /**
   * The warp is over and the light is at its brightest (with motion): the
   * time circuits come out of it, before the light opens onto the app.
   */
  onLaunch?: () => void;
  onReveal?: () => void;
  /** "YYYY-MM-DD" the time circuits travel to (lib/travelDate.ts: chosen date, else today when you were 16, else 30.12.1989). */
  destinationDate?: string;
  /** A new destination picked on the time circuits. */
  onDestinationChange?: (date: string) => void;
}> = ({ onStart, onLaunch, onReveal, destinationDate, onDestinationChange }) => {
  const [struck, setStruck] = useState(false);
  // 'warp' while being pulled in, 'flash' in the light, 'iris' while it opens.
  const [stage, setStage] = useState<'idle' | 'warp' | 'flash' | 'iris'>('idle');
  const [waitingForTouch, setWaitingForTouch] = useState(false);
  // After the tap that unlocks sound, a short note pulses with every tick, so
  // the tap gets a visible answer even on a phone set to silent.
  const [heard, setHeard] = useState(false);
  // The name lights up yellow while the singer shouts it in the intro.
  const [nameShouted, setNameShouted] = useState(false);
  // The slogan lights up while the singer shouts it, in the song after the
  // intro and after the start button.
  const [sloganShouted, setSloganShouted] = useState(false);
  // The intro jingle plays first, then the clock starts (Marco, 2026-12-18):
  // 'waiting' until sound may play, 'intro' while the jingle plays.
  // 'engine' while the car fails to start after the key is turned.
  const [clock, setClock] = useState<'waiting' | 'engine' | 'intro' | 'running'>('waiting');
  // The failing engine comes first, once per visit, right as the app starts
  // (Marco, 2026-12-19: "Der Motor sollte direkt beim App-Start starten"; the
  // ignition key before it is in _removed_content). Where the browser holds
  // sound back, it starts with the first tap anywhere.
  const enginePendingRef = useRef(introPending());
  // Every time the app is opened, the screen first shows nothing but RetroMind's
  // name and one big start button, whether the browser would let the page
  // sound or not, and with sound on or off (Marco, 2026-12-19: "der Start-Button
  // sollte eigentlich immer kommen … viel cleaner"; earlier "dass einfach
  // nichts anderes dasteht"). Its tap turns the key: the engine cranks and
  // the jingle follows. Later in the visit (back to this screen from the
  // settings) there is no gate.
  const [gate, setGate] = useState(() => enginePendingRef.current);
  const ignitionRef = useRef<{ promise: Promise<void>; fire: () => void } | null>(null);
  if (!ignitionRef.current && enginePendingRef.current) {
    let fire = () => {};
    const promise = new Promise<void>((resolve) => {
      fire = resolve;
    });
    ignitionRef.current = { promise, fire };
  }
  // The key on it simply turns with the tap (Marco, 2026-12-19: "Schlüssel
  // sollte sich einfach umdrehen"), then the screen opens.
  const [keyTurning, setKeyTurning] = useState(false);
  // Only when the engine has roared does the gate open (Marco, 2026-12-23:
  // "Das ist wirklich zu flott"); `roaring` is the cloud and the sparks to it.
  const [gateOpening, setGateOpening] = useState(false);
  const [roaring, setRoaring] = useState(false);
  useEffect(() => {
    if (!roaring) return;
    const t = window.setTimeout(() => setRoaring(false), BLAST_MS);
    return () => window.clearTimeout(t);
  }, [roaring]);
  // As the gate opens, the welcome screen behind it still shakes and settles (Marco, 2026-12-22).
  const [revving, setRevving] = useState(false);
  useEffect(() => {
    if (!revving) return;
    const t = window.setTimeout(() => setRevving(false), BLAST_MS);
    return () => window.clearTimeout(t);
  }, [revving]);
  // The key turns only once what the start needs is loaded (Marco, 2026-12-22:
  // "Der Starten-Button sollte … erst verfügbar bzw. drückbar sein, wenn alles
  // geladen ist"); since 2026-12-23 the areas load only when they are opened.
  const preload = usePreload();
  const [stuck, setStuck] = useState(false);
  const loaded = preloadFinished(preload);
  useEffect(() => {
    if (!gate || loaded) return;
    // Each step forward (a new `preload`) starts the wait anew; in the
    // background the loading rests, so that time doesn't count.
    let still = 0;
    const t = window.setInterval(() => {
      if (document.hidden) return;
      still += 1000;
      if (still >= PRELOAD_STUCK_MS) setStuck(true);
    }, 1000);
    return () => window.clearInterval(t);
  }, [gate, loaded, preload]);
  const keyReady = loaded || stuck;
  // The engine rumbles in the hand as soon as the app opens (Marco,
  // 2026-12-29). Only the Android app can do that before the first touch.
  const rumbled = useRef(false);
  useEffect(() => {
    if (!gate || rumbled.current) return;
    rumbled.current = true;
    vibrate([60, 50, 60, 50, 60, 50, 60, 220, 420, 60, 120]);
  }, [gate]);
  // Everything is loaded and the engine idles: does the phone keep up?
  useEffect(() => {
    if (!gate || !keyReady || keyTurning) return;
    let stop = () => {};
    const t = window.setTimeout(() => (stop = watchSpeed()), 600);
    return () => {
      window.clearTimeout(t);
      stop();
    };
  }, [gate, keyReady, keyTurning]);
  const [beat, setBeat] = useState(0);
  const wasWaiting = useRef(false);
  const heardRef = useRef(false);
  const muted = useMuted();
  const eco = useEffectLevel() === 'eco';
  const vibrationOff = useVibrationOff();
  // The music question lives here, before the journey starts, instead of
  // popping up later in the middle of the form (MusicConsentBanner stays as
  // the fallback for anyone who leaves the switch alone).
  const musicAllowed = useConsent('spotify') === true;
  const fullSongs = useFullSongsWanted();
  // The speedometer is written straight into the page on every frame, so the
  // whole screen doesn't redraw 60 times a second; only reaching 88 re-renders.
  const speedRef = useRef<HTMLElement>(null);
  const [at88, setAt88] = useState(false);
  const destination = toStamp(destinationDate);
  const now = new Date();
  const present: Stamp = { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
  const reduceMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // While the welcome screen covers the app, what lies beneath it (the
  // app-wide old-screen pane, the ticket) has nothing to show and only costs
  // work; it comes back as the light opens.
  const covering = stage !== 'iris';
  useEffect(() => {
    if (!covering) return;
    document.documentElement.classList.add('rm-splash-up');
    return () => document.documentElement.classList.remove('rm-splash-up');
  }, [covering]);

  useEffect(() => {
    if (struck) return;
    let introPlayed = false;
    const nameTimers: number[] = [];
    // The engine waits for the start button's tap.
    const ignition = enginePendingRef.current ? ignitionRef.current?.promise : undefined;
    const stop = startTicking(
      (waiting) => {
        if (wasWaiting.current && !waiting && !introPlayed && !enginePendingRef.current) {
          heardRef.current = true;
          setHeard(true);
        }
        wasWaiting.current = waiting;
        setWaitingForTouch(waiting);
      },
      () => { if (heardRef.current) setBeat((b) => b + 1); },
      (state) => {
        setClock(state);
        if (state !== 'engine') enginePendingRef.current = false;
        if (state === 'intro') {
          introPlayed = true;
          // After the start button the jingle begins just before the shout.
          const from = ignition ? INTRO_START : 0;
          const ms = (t: number) => Math.max(0, t - from) * 1000;
          nameTimers.push(
            window.setTimeout(() => { setNameShouted(true); vibrateJolt(); }, ms(INTRO_NAME_AT)),
            window.setTimeout(() => setNameShouted(false), ms(INTRO_NAME_END)),
            // The song plays on: "The power of your past!" lights the slogan.
            window.setTimeout(() => { setSloganShouted(true); vibrateSlogan(); }, ms(INTRO_SLOGAN_AT)),
            window.setTimeout(() => setSloganShouted(false), ms(INTRO_SLOGAN_END)),
          );
        }
        // The jingle is over and the clock starts: say so with the ticks.
        else if (state === 'running' && introPlayed) {
          heardRef.current = true;
          setHeard(true);
        }
      },
      ignition,
    );
    return () => {
      stop();
      nameTimers.forEach((t) => window.clearTimeout(t));
      setNameShouted(false);
    };
  }, [struck]);

  useEffect(() => {
    if (!heard) return;
    const t = setTimeout(() => { heardRef.current = false; setHeard(false); }, HEARD_NOTE_MS);
    return () => clearTimeout(t);
  }, [heard]);

  const handleStart = () => {
    if (struck) return;
    setStruck(true);
    setStage('warp');
    playWarp({ shout: true });
    // The warp, the flash and the iris ask a lot of the phone: no downloads meanwhile.
    holdPreload((reduceMotion ? CALM_WARP_MS : WARP_MS) + FLASH_MS + IRIS_MS + 500);
    setSloganShouted(true);
    // The whisper lies in the first two seconds of the launch sound; the tap's own buzz comes first.
    window.setTimeout(vibrateSlogan, 200);
    const warp = reduceMotion ? CALM_WARP_MS : WARP_MS;
    // The speedometer: slow off the line, then faster and faster up to 88.
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / (warp * 0.85));
      const mph = Math.round(TIME_SPEED * k * k);
      if (speedRef.current) speedRef.current.textContent = String(mph).padStart(2, '0');
      if (mph >= TIME_SPEED) setAt88(true);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => setStage('flash'), warp);
    setTimeout(() => {
      if (!reduceMotion) onLaunch?.();
      setStage('iris');
      onReveal?.();
    }, warp + FLASH_MS);
    setTimeout(onStart, warp + FLASH_MS + IRIS_MS);
  };

  return (
    <div
      className={`splash-screen fixed inset-0 z-[900] overflow-hidden ${stage === 'iris' ? '' : 'rm-night-room'} ${
        struck ? 'pointer-events-none' : 'animate-fadeIn'
      } ${stage === 'warp' && !reduceMotion ? 'is-warping' : ''} ${clock === 'engine' && !reduceMotion ? 'is-cranking' : ''} ${revving && !struck && !reduceMotion ? 'is-revving' : ''}`}
    >
      {stage !== 'iris' && (
      <>
      <div className="grainy-bg" />
      {stage === 'warp' && !reduceMotion && (
        <>
          <WarpVortex ms={WARP_MS} />
          <DecadeGhosts year={destination?.year ?? null} ms={WARP_MS} />
        </>
      )}
      <Storm thunder={!struck && !reduceMotion} />
      <div className="splash-content relative h-full flex flex-col items-center justify-center text-center px-6">
      <h1 className="rm-tm-title relative">
        {/* English in both languages, like the slogan (Marco, 2026-12-18). */}
        <span className="rm-tm-welcome">Welcome to</span>
        <span className={`rm-tm-logo ${nameShouted ? 'is-shouted' : ''}`}>
          {/* The name alone: the mantel clock below is the clock here. */}
          <img src="/retromind-wordmark-metal.webp" alt="RetroMind" width={1056} height={296} />
          <span aria-hidden="true" className="rm-tm-logo-flash" />
        </span>
        <span aria-hidden="true" className="rm-tm-streak" />
      </h1>
      {/* RetroMind's slogan, the same words the singer shouts in the intro
          jingle; English in both languages, like the jingle (Marco,
          2026-12-18). */}
      <p className={`rm-tm-sub relative ${sloganShouted ? 'is-shouted' : ''}`}>The power of your past</p>
      {onDestinationChange && destinationDate ? (
        <TravelDatePicker mini value={destinationDate} onChange={onDestinationChange} className="splash-circuits relative">
          <TimeCircuitRow label={tr('Present time', 'Gegenwart')} stamp={present} tone="green" />
        </TravelDatePicker>
      ) : (
        <div className="splash-circuits rm-tc rm-tc-mini relative" aria-label={tr('Time circuits', 'Zeitschaltkreise')} role="group">
          <TimeCircuitRow label={tr('Destination time', 'Zielzeit')} stamp={destination} tone="red" />
          <TimeCircuitRow label={tr('Present time', 'Gegenwart')} stamp={present} tone="green" />
        </div>
      )}
      {/* The clock gets its own gap between the time circuits and the start
          button, so nothing covers its face (Marco, 2026-10-18: "Der Button
          sollte die Uhr nicht verdecken!"). */}
      <div className="splash-clock-slot" aria-hidden="true">
        {/* An 80s coupe from behind in the night next to the clock, plate
            "RTRMIND" (Marco, 2026-12-21). */}
        <RetroCar className={stage === 'warp' ? 'is-leaving' : ''} />
        <div className="mantel-clock-wrapper pointer-events-none">
          <MantelClock className="w-full h-full" rewinding={stage === 'warp'} running={clock === 'running' || struck} lightning />
        </div>
      </div>
      <div className="splash-start-row relative">
        <button
          onClick={handleStart}
          disabled={struck}
          className={`rm-flux-start relative ${at88 ? 'is-88' : ''}`}
          data-quiet
        >
          {/* A light running round and round the button (Marco, 2026-12-22). */}
          <span aria-hidden="true" className="rm-ring-light"><i /></span>
          <FluxIcon />
          <span className="rm-flux-text">
            <span className="rm-flux-label">{tr('Go back in time', 'Ab in die Vergangenheit')}</span>
            <span className="rm-flux-speed" aria-hidden="true">
              <b ref={speedRef}>00</b> MPH
            </span>
          </span>
        </button>
        <LoudSign show={!muted && !struck} />
      </div>
      <SpotifyAppCheck active={musicAllowed && !struck} />
      <p
        aria-live="polite"
        className={`relative mt-3 text-sm text-[#c9ab78]/80 transition-opacity duration-500 ${
          (waitingForTouch || heard || clock === 'engine' || clock === 'intro') && !muted && !struck ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {clock === 'engine' ? (
          tr('🔧 Come on, start …', '🔧 Nun spring schon an …')
        ) : clock === 'intro' ? (
          tr('♪ RetroMind … the clock starts in a moment.', '♪ RetroMind … gleich läuft die Uhr.')
        ) : heard ? (
          <>
            <span key={beat} aria-hidden="true" className="inline-block animate-[tickPulse_0.3s_ease-out]">🔊</span>{' '}
            {tr('🤘 RetroMind is rocking … the clock is running. No sound? Turn your volume up.', '🤘 RetroMind rockt … die Uhr läuft. Nichts zu hören? Stell den Ton lauter.')}
          </>
        ) : (
          tr('🔊 Tap anywhere on the screen to start RetroMind.', '🔊 Tippe irgendwo auf den Bildschirm, um RetroMind zu starten.')
        )}
      </p>
      <div className="splash-music relative mt-2 flex flex-col items-center gap-1 max-w-xs">
        <button
          type="button"
          role="switch"
          aria-checked={musicAllowed}
          disabled={struck}
          onClick={() => setConsent('spotify', !musicAllowed)}
          className="flex items-center gap-3 rounded-full border border-[#c9ab78]/50 bg-black/30 pl-4 pr-2 py-2 text-sm font-semibold text-[#f1dfb8] hover:bg-black/45"
        >
          <span>🎵 {tr('Real hits of your decade', 'Echte Hits deines Jahrzehnts')}</span>
          <ToggleKnob on={musicAllowed} onColor="#bf4b28" offColor="#5a4630" />
        </button>
        {musicAllowed && (
          // As big and clear as the music switch above, with a finger-sized
          // tap area (Marco, 2026-12-15: "kaum sichtbar und nicht wirklich
          // anwählbar").
          <button
            type="button"
            role="switch"
            aria-checked={fullSongs}
            disabled={struck}
            onClick={() => setFullSongsWanted(!fullSongs)}
            className={`rm-fullsongs-switch flex items-center gap-3 rounded-full border-2 pl-4 pr-2 py-2 text-sm font-semibold text-[#f1dfb8] ${
              fullSongs ? 'border-[#1db954] bg-[#1db954]/15' : 'border-[#c9ab78]/60 bg-black/40'
            }`}
          >
            <span>🎧 {tr('Full songs (Spotify Premium)', 'Ganze Songs (Spotify Premium)')}</span>
            <ToggleKnob on={fullSongs} onColor="#1db954" offColor="#5a4630" />
          </button>
        )}
        <p className="text-xs leading-snug text-[#c9ab78]/80">
          {tr(
            'The music comes from Spotify. Only once you switch it on does Spotify get your IP address and may set cookies.',
            'Die Musik kommt von Spotify. Erst wenn du sie einschaltest, bekommt Spotify deine IP-Adresse und kann Cookies setzen.'
          )}{' '}
          <a href={PRIVACY_URL} target="_blank" rel="noreferrer" className="underline rm-tap">
            {tr('Privacy', 'Datenschutz')}
          </a>
        </p>
      </div>
      {/* Still preloading after the start button (lib/preload.ts): one quiet line. */}
      {!struck && !gate && <PreloadLine />}
      </div>
      {stage === 'warp' && !reduceMotion && <Sparks travel />}
      {revving && !struck && !reduceMotion && <div aria-hidden="true" className="rm-garage-dark" />}
      {at88 && !reduceMotion && (
        <div aria-hidden="true" className="rm-fire-trails">
          <span />
          <span />
        </div>
      )}
      </>
      )}
      {gate && createPortal(
        // Above everything else on the page (lights, settings tab), so the
        // button really stands alone.
        <div className={`rm-go-gate ${gateOpening ? 'is-opening' : ''} rm-night-room fixed inset-0 z-[2147483000] flex flex-col items-center justify-center gap-10 px-6 text-center`}>
          {/* The idling engine's tailpipes, behind everything one can press. */}
          {/* The garage door the screen turns into when it opens. */}
          {!reduceMotion && (
            <div aria-hidden="true" className="rm-door">
              <span className="rm-door-slats" />
              <span className="rm-door-rail" />
            </div>
          )}
          <RustAndDirt />
          <Tailpipes />
          {!reduceMotion && !eco && <ExhaustSmoke />}
          {!reduceMotion && !eco && <Sparks />}
          {/* RetroMind's own name and slogan, so the gate looks like the app. */}
          <div aria-hidden="true" className="rm-go-brand">
            <span className="rm-tm-title">
              <span className="rm-tm-logo is-full">
                <img src="/retromind-logo-metal.webp" alt="" width={1056} height={680} fetchPriority="high" />
                <LogoOil still={reduceMotion || eco} />
              </span>
            </span>
            <span className="rm-tm-sub">The power of your past</span>
          </div>
          {/* The tap itself lets the browser play sound (lib/clockSounds
              unlocks on any tap); the key and the engine come first, then the
              gate opens and the jingle starts. */}
          <button
            type="button"
            className={`rm-flux-start rm-go-button ${keyTurning ? 'is-turning' : ''} ${keyReady ? '' : 'is-warming'}`}
            aria-disabled={!keyReady}
            onClick={() => {
              if (keyTurning || !keyReady) return;
              setKeyTurning(true);
              // The phone rattles along with the key (Android; iPhones ignore it).
              // Starter, then the engine revs up and settles (Marco, 2026-12-22).
              vibrate([60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 40, 60, 540, 900, 40, 300, 50, 150, 60, 80]);
              holdPreload(IGNITION_HOLD_MS);
              turnKey();
              setTimeout(() => setRoaring(true), KEY_ROAR_MS);
              setTimeout(() => {
                setGateOpening(true);
                setRevving(true);
                ignitionRef.current?.fire();
                setTimeout(() => { setGate(false); setGateOpening(false); setKeyTurning(false); }, reduceMotion ? CALM_GATE_MS : GATE_OPEN_MS);
              }, KEY_MS);
            }}
            data-quiet
            autoFocus
          >
            <ButtonGrime />
            <span aria-hidden="true" className="rm-go-key">🔑</span>
            <span className="rm-flux-label">{keyReady ? tr('Start', 'Starten') : tr('Loading …', 'Lädt noch …')}</span>
          </button>
          <PreloadNoteSlot />
          <PreloadStatus />
          {/* Sound and vibration, switched off and on at once (Marco,
              2026-12-21: "unten rechts … sollen sofort arbeiten"). */}
          <div className="rm-go-toggles">
            {/* Eco (Marco, 2026-12-24: "button um die App auf Sparmodus
                einstellen auf der Startseite"), see lib/powerMode.ts. */}
            <button
              type="button"
              role="switch"
              aria-checked={eco}
              className={`rm-go-eco ${eco ? 'is-on' : ''}`}
              onClick={() => (eco ? leaveEco() : setEffectLevel('eco'))}
              data-quiet
            >
              <span aria-hidden="true">🍃</span>
              <span>
                <b>{tr('Eco mode', 'Sparmodus')}</b>
                <small>{!eco ? tr('off', 'aus') : isEcoAuto() ? tr('on, for your phone', 'an, für dein Handy') : tr('on, runs smoother', 'an, läuft flüssiger')}</small>
              </span>
            </button>
            <button
              type="button"
              className={`rm-go-toggle ${muted ? 'is-off' : ''}`}
              aria-pressed={muted}
              aria-label={muted ? tr('Sound on', 'Ton an') : tr('Sound off', 'Ton aus')}
              title={muted ? tr('Sound on', 'Ton an') : tr('Sound off', 'Ton aus')}
              onClick={() => setMuted(!muted)}
              data-quiet
            >
              <span aria-hidden="true">{muted ? '🔇' : '🔊'}</span>
            </button>
            {/* With its state in words (Marco, 2026-12-29: "ein Button …, um die
                Vibration einfach auszumachen"); on unless switched off. */}
            <button
              type="button"
              role="switch"
              aria-checked={!vibrationOff}
              className={`rm-go-eco rm-go-buzz ${vibrationOff ? 'is-off' : ''}`}
              onClick={() => {
                setVibrationOff(!vibrationOff);
                // Switched back on: a short buzz says so at once.
                if (vibrationOff) vibrate([60, 50, 120]);
              }}
              data-quiet
            >
              <span aria-hidden="true">📳</span>
              <span>
                <b>{tr('Vibration', 'Vibration')}</b>
                <small>{vibrationOff ? tr('off', 'aus') : tr('on', 'an')}</small>
              </span>
            </button>
          </div>
        </div>,
        document.body,
      )}
      {roaring && !reduceMotion && createPortal(<>{!eco && <ExhaustSmoke blast />}<Sparks blast /></>, document.body)}
      {(stage === 'flash' || stage === 'iris' || (stage === 'warp' && reduceMotion)) && (
        <div
          aria-hidden="true"
          className={`rm-time-light fixed inset-0 pointer-events-none ${stage === 'iris' ? 'rm-iris-open' : ''}`}
          style={
            stage === 'iris'
              ? { animationDuration: `${IRIS_MS}ms` }
              : { animation: `splashWhiteIn ${reduceMotion ? CALM_WARP_MS : FLASH_MS}ms ease-out forwards` }
          }
        />
      )}
    </div>
  );
};
