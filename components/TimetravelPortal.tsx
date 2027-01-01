import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getLang, tr } from '../lib/i18n';
import { useTheme } from '../lib/theme';
import { isMuted } from '../lib/mute';
import { vibrateFor } from '../lib/haptics';
import { downloadApp, speakNative, stopNativeVoice, voiceState } from '../lib/nativeVoice';
import { loadRecording, sharedAudioContext } from '../lib/clockSounds';
import { duckMusic, holdMusic } from '../lib/musicDuck';
import { pausePreload } from '../lib/preload';
import {
  TIMETRAVEL_ORIGIN,
  closeTimetravel,
  timetravelEmbedSrc,
  timetravelHref,
  useTimetravelRequest,
  type TimetravelArea,
} from '../lib/timetravelLink';
import { GAMING_ORIGIN, closeGaming, gamingEmbedSrc, gamingHref, useGamingRequest } from '../lib/gamingLink';
import './timetravelPortal.css';

// Back to the Future as part of RetroMind (Marco, 2026-12-16; before that the
// same layer opened RetroMind Horizon, since 2026-12-14: "wie eine einzige App,
// auch mit entsprechender Animation beim Wechsel"). Back to the Future is its
// own app (repo retromind-back-to-the-future), but it opens here, over this
// page, in an iframe:
//
//  1. A tap on a link: the page dims and a time jump opens from the spot that
//     was tapped (a circle growing to full screen, a neon grid racing towards
//     the horizon, rings and light streaks rushing past, the year counter
//     racing from today into the future, a whoosh and a white flash).
//     Since 2026-12-16 (Marco: "ein audielles Signal … die Animation ist mir
//     zu dürftig, das sollte spektakulärer sein"): a rising charge-up sound,
//     lightning arcs around the core, star streaks from the middle, the screen
//     shaking as the energy peaks, and on arrival a thunder boom with a
//     chime, a white flash, a shockwave ring and two fire trails.
//  2. Behind it the app loads through this domain's guest door (one-time
//     pass). When it says "ready" the flash fades into it. It keeps its own
//     neon look in every design.
//  3. "RetroMind" at the top of the app, the phone's back button or Esc run
//     it backwards: the app fades into the tunnel and the circle closes onto
//     the spot it came from.
//     Since 2026-12-16 (Marco: "wenn man wieder zurück zu RetroMind geht,
//     sollte ebenfalls ein Audiosignal und eine entsprechende Animation
//     kommen") the way back is a jump of its own: the machine powers down
//     with a falling hum, the tunnel, lightning and stars run backwards, the
//     year counter races from the future back to today with the RetroMind
//     symbol in the middle, and on landing a boom with a falling chime, a
//     flash and a shockwave as the circle closes onto the tapped spot.
//
// The music keeps playing because this page never goes away. The layer stays
// loaded after closing, so opening it again is quick and the app is where you
// left it. If something else answers (a note from the guest door, the
// sign-in), it is shown with a way back; if nothing answers it offers to try
// again or open a new tab. (Internal names still say "Timetravel".)

type Phase = 'closed' | 'opening' | 'open' | 'closing';

// The same layer also carries RetroMind Gaming (Marco, 2026-12-19: "RetroMind
// Gaming sollte gleich mit RetroMind verbunden sein wie zurück in die
// Zukunft"). Gaming jumps the other way: the counter races back into the
// golden arcade years, with the joystick in the middle; the way back races
// forward to today. Gaming loads from this origin's /gaming/.
type PortalKind = 'future' | 'gaming';

type PortalConfig = {
  name: string;
  origin: string;
  useRequest: () => { open: boolean; area?: TimetravelArea; from: { x: number; y: number } | null; seq: number };
  close: () => void;
  embedSrc: (area?: TimetravelArea) => string;
  href: (area?: TimetravelArea) => string;
  historyKey: string;
  icon: string;
  /** The year the counter races to. */
  targetYear: number;
  frameBg: string;
  /** Whether the app follows RetroMind's design (Back to the Future does). */
  followsTheme: boolean;
};

const ARCADE_YEAR = 1982;

const CONFIGS: Record<PortalKind, PortalConfig> = {
  future: {
    name: 'Back to the Future',
    origin: TIMETRAVEL_ORIGIN,
    useRequest: useTimetravelRequest,
    close: closeTimetravel,
    embedSrc: timetravelEmbedSrc,
    href: timetravelHref,
    historyKey: 'rmTimetravel',
    icon: '/bttf-emblem-metal.webp',
    targetYear: new Date().getFullYear() + 30,
    frameBg: '#07040f',
    followsTheme: true,
  },
  gaming: {
    name: 'RetroMind Gaming',
    origin: GAMING_ORIGIN,
    useRequest: useGamingRequest,
    close: closeGaming,
    embedSrc: () => gamingEmbedSrc(),
    href: () => gamingHref(),
    historyKey: 'rmGaming',
    icon: '/gaming/emblem-metal.webp',
    targetYear: ARCADE_YEAR,
    frameBg: '#0b0716',
    followsTheme: false,
  },
};

const TUNNEL_MS = 3400;
/** Shorter when Timetravel is already loaded from before. */
const TUNNEL_AGAIN_MS = 2600;
const CALM_MS = 250;
/** After the arrival: flash, shockwave and fire trails are over. */
const SETTLE_MS = 1800;
/** The jump back: the tunnel runs backwards until the landing, then the circle closes. */
const CLOSE_LAND_MS = 2800;
const CLOSE_MS = 3500;
const CALM_CLOSE_MS = 260;
const GIVE_UP_MS = 15000;
const FOREIGN_AFTER_LOAD_MS = 3000;

const prefersCalm = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/** The audio context, woken up if the browser paused it (a tap allows that). */
function audio(): AudioContext | null {
  if (isMuted()) return null;
  const c = sharedAudioContext();
  if (!c) return null;
  if (c.state === 'suspended') void c.resume().catch(() => {});
  return c.state === 'closed' ? null : c;
}

// The jump's sounds were drowned out by the music (Marco, 2026-12-17: "die
// Soundeffekte gehen ziemlich unter wegen der Musik. Diese sollten lauter sein
// und die Musik während dem Wechsel leiser", both ways). So they all go
// through one louder output, with a limiter so the boom does not distort, and
// the music steps back (lib/musicDuck) while the jump runs.
const SFX_BOOST = 2.4;
const sfxOuts = new WeakMap<AudioContext, AudioNode>();

/** The jump sounds' shared output: boosted, then limited. */
function sfxOut(c: AudioContext): AudioNode {
  const known = sfxOuts.get(c);
  if (known) return known;
  const boost = c.createGain();
  boost.gain.value = SFX_BOOST;
  const limit = c.createDynamicsCompressor();
  limit.threshold.value = -6;
  limit.knee.value = 4;
  limit.ratio.value = 12;
  limit.attack.value = 0.002;
  limit.release.value = 0.2;
  boost.connect(limit).connect(c.destination);
  sfxOuts.set(c, boost);
  return boost;
}

/** How long the music stays turned down after the last jump sound. */
const DUCK_TAIL_MS = 1200;
/** Music stays down through Back to the Future's start sound (about 3 s after the flash). */
const BOOT_DUCK_MS = 3600;

function noise(c: AudioContext, seconds: number) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  return src;
}

/** The time machine charging up (forward) or powering down (back): a rising
 *  buzzing tone with a growing whoosh. Silent when sound is off. */
function chargeSound(back: boolean, seconds: number) {
  const c = audio();
  if (!c) return;
  try {
    const t = c.currentTime + 0.02;
    const end = t + seconds;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(back ? 0.16 : 0.05, t + 0.15);
    out.gain.exponentialRampToValueAtTime(back ? 0.0001 : 0.2, end);
    out.connect(sfxOut(c));

    // The buzzing engine: sawtooth sweeping up, wobbling faster and faster.
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(back ? 700 : 70, t);
    osc.frequency.exponentialRampToValueAtTime(back ? 60 : 880, end);
    const wob = c.createOscillator();
    wob.frequency.setValueAtTime(8, t);
    wob.frequency.linearRampToValueAtTime(back ? 6 : 34, end);
    const wobDepth = c.createGain();
    wobDepth.gain.value = 0.45;
    const trem = c.createGain();
    trem.gain.value = 0.55;
    wob.connect(wobDepth).connect(trem.gain);
    const low = c.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.setValueAtTime(back ? 2400 : 500, t);
    low.frequency.exponentialRampToValueAtTime(back ? 300 : 4200, end);
    osc.connect(trem).connect(low).connect(out);

    // The rushing air.
    const air = noise(c, seconds + 0.1);
    const band = c.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.8;
    band.frequency.setValueAtTime(back ? 3200 : 250, t);
    band.frequency.exponentialRampToValueAtTime(back ? 250 : 3800, end);
    const airGain = c.createGain();
    airGain.gain.value = 0.9;
    air.connect(band).connect(airGain).connect(out);

    for (const n of [osc, wob, air]) {
      n.start(t);
      n.stop(end + 0.05);
    }
  } catch {
    /* no sound then */
  }
}

// The power-up when Gaming or Back to the Future is clicked (Marco,
// 2026-12-19: "Dieser Sound soll kommen wenn man auf Gaming oder back to the
// future klickt"), then swapped for a real level-up sound (Marco, same day:
// "der klingt wirklich nach Level up oder Level Wechsel"): "Strong Select/
// Level Up Sound" by ImATaco (freesound.org, sound 674208, CC0), turned up
// to full level. It replaces the synthetic charge-up on the way in; where the
// recording cannot play, the charge-up sounds instead.
const POWERUP_URL = '/audio/retromind-powerup.mp3';

// The jump to Back to the Future has its own sound (Marco, 2026-12-21: "Das
// soll der Sound für Retromind sein", for the switch to Future): "Sad
// Dramatic Time Loop" by AudioCoffee (freesound.org), its first 16 seconds.
// It starts with the tap, carries the tunnel and the loading, and fades out
// after the arrival so Back to the Future's own start sound is heard.
// Gaming keeps the level-up power-up.
const FUTURE_JUMP_URL = '/audio/future-time-loop.mp3';
const FUTURE_JUMP_GAIN = 0.5;
/** How long the time loop fades out after the arrival. */
const FUTURE_FADE_S = 1.6;

let futureJump: { c: AudioContext; src: AudioBufferSourceNode; gain: GainNode } | null = null;

/** Fades the jump's time loop out (on arrival, or when the jump is cut short). */
function fadeFutureJump(seconds = FUTURE_FADE_S) {
  const j = futureJump;
  futureJump = null;
  if (!j) return;
  try {
    const t = j.c.currentTime;
    j.gain.gain.cancelScheduledValues(t);
    j.gain.gain.setValueAtTime(j.gain.gain.value, t);
    j.gain.gain.linearRampToValueAtTime(0.0001, t + seconds);
    j.src.stop(t + seconds + 0.05);
  } catch {
    /* already over */
  }
}

/** Fetches the jump sounds ahead, so they play the moment the button is tapped. */
function preloadPowerUp(kind: PortalKind) {
  const c = sharedAudioContext();
  if (c) void loadRecording(c, kind === 'future' ? FUTURE_JUMP_URL : POWERUP_URL);
}

/** The time loop for the jump into Back to the Future; the power-up where it cannot play. */
function futureJumpSound(fallbackSeconds: number) {
  const c = audio();
  if (!c) return;
  fadeFutureJump(0.1);
  let played = false;
  const fallback = window.setTimeout(() => {
    if (!played) {
      played = true;
      powerUpSound(fallbackSeconds);
    }
  }, 350);
  loadRecording(c, FUTURE_JUMP_URL).then((buffer) => {
    if (played) return;
    played = true;
    window.clearTimeout(fallback);
    if (!buffer) {
      powerUpSound(fallbackSeconds);
      return;
    }
    if (isMuted()) return;
    try {
      const src = c.createBufferSource();
      src.buffer = buffer;
      const gain = c.createGain();
      const t = c.currentTime + 0.01;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(FUTURE_JUMP_GAIN, t + 0.15);
      src.connect(gain).connect(sfxOut(c));
      src.start(t);
      const me = { c, src, gain };
      futureJump = me;
      src.onended = () => {
        if (futureJump === me) futureJump = null;
      };
    } catch {
      /* no sound then */
    }
  });
}

function powerUpSound(fallbackSeconds: number) {
  const c = audio();
  if (!c) return;
  let played = false;
  // Not decoded yet after a short wait: the charge-up answers the tap instead.
  const fallback = window.setTimeout(() => {
    if (!played) {
      played = true;
      chargeSound(false, fallbackSeconds);
    }
  }, 250);
  loadRecording(c, POWERUP_URL).then((buffer) => {
    if (played) return;
    played = true;
    window.clearTimeout(fallback);
    if (!buffer || isMuted()) {
      if (!buffer) chargeSound(false, fallbackSeconds);
      return;
    }
    try {
      const src = c.createBufferSource();
      src.buffer = buffer;
      const gain = c.createGain();
      gain.gain.value = 0.55;
      src.connect(gain).connect(sfxOut(c));
      src.start(c.currentTime + 0.01);
    } catch {
      /* no sound then */
    }
  });
}

/** Arrival: a deep boom, a crack of thunder and a bright chime. */
function arrivalSound() {
  const c = audio();
  if (!c) return;
  try {
    const t = c.currentTime + 0.01;
    // Boom.
    const boom = c.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(140, t);
    boom.frequency.exponentialRampToValueAtTime(38, t + 0.6);
    const boomGain = c.createGain();
    boomGain.gain.setValueAtTime(0.5, t);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    boom.connect(boomGain).connect(sfxOut(c));
    boom.start(t);
    boom.stop(t + 0.95);
    // Crack.
    const crack = noise(c, 0.5);
    const high = c.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 1400;
    const crackGain = c.createGain();
    crackGain.gain.setValueAtTime(0.32, t);
    crackGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    crack.connect(high).connect(crackGain).connect(sfxOut(c));
    crack.start(t);
    crack.stop(t + 0.5);
    // Chime: a bright rising triad.
    [1318.5, 1760, 2637].forEach((f, i) => {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      const g = c.createGain();
      const s0 = t + 0.12 + i * 0.07;
      g.gain.setValueAtTime(0.0001, s0);
      g.gain.exponentialRampToValueAtTime(0.09, s0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s0 + 0.7);
      o.connect(g).connect(sfxOut(c));
      o.start(s0);
      o.stop(s0 + 0.75);
    });
  } catch {
    /* no sound then */
  }
}

/** The machine on the way back: a hum falling from high to low under a
 *  rush that swells towards the landing. Silent when sound is off. */
function returnSound(seconds: number) {
  const c = audio();
  if (!c) return;
  try {
    const t = c.currentTime + 0.02;
    const end = t + seconds;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.2, t + 0.12);
    out.gain.setValueAtTime(0.2, end - 0.25);
    out.gain.exponentialRampToValueAtTime(0.0001, end + 0.05);
    out.connect(sfxOut(c));

    const low = c.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.setValueAtTime(4200, t);
    low.frequency.exponentialRampToValueAtTime(500, end);
    const trem = c.createGain();
    trem.gain.value = 0.55;
    const wob = c.createOscillator();
    wob.frequency.setValueAtTime(34, t);
    wob.frequency.linearRampToValueAtTime(7, end);
    const wobDepth = c.createGain();
    wobDepth.gain.value = 0.45;
    wob.connect(wobDepth).connect(trem.gain);
    const oscs = [-9, 8].map((det) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.detune.value = det;
      o.frequency.setValueAtTime(900, t);
      o.frequency.exponentialRampToValueAtTime(65, end);
      o.connect(trem);
      return o;
    });
    trem.connect(low).connect(out);

    const air = noise(c, seconds + 0.1);
    const band = c.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.9;
    band.frequency.setValueAtTime(3600, t);
    band.frequency.exponentialRampToValueAtTime(220, end);
    const airGain = c.createGain();
    airGain.gain.setValueAtTime(0.3, t);
    airGain.gain.exponentialRampToValueAtTime(1.1, end);
    air.connect(band).connect(airGain).connect(out);

    for (const n of [...oscs, wob, air]) {
      n.start(t);
      n.stop(end + 0.1);
    }
  } catch {
    /* no sound then */
  }
}

/** Back in RetroMind: a deep boom, a short crack and a falling chime. */
function landSound() {
  const c = audio();
  if (!c) return;
  try {
    const t = c.currentTime + 0.01;
    const boom = c.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(160, t);
    boom.frequency.exponentialRampToValueAtTime(40, t + 0.55);
    const boomGain = c.createGain();
    boomGain.gain.setValueAtTime(0.5, t);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
    boom.connect(boomGain).connect(sfxOut(c));
    boom.start(t);
    boom.stop(t + 0.9);
    const crack = noise(c, 0.35);
    const high = c.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 1200;
    const crackGain = c.createGain();
    crackGain.gain.setValueAtTime(0.26, t);
    crackGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    crack.connect(high).connect(crackGain).connect(sfxOut(c));
    crack.start(t);
    crack.stop(t + 0.35);
    // The chime falls this time: back home.
    [2637, 1760, 1318.5].forEach((f, i) => {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      const g = c.createGain();
      const s0 = t + 0.1 + i * 0.08;
      g.gain.setValueAtTime(0.0001, s0);
      g.gain.exponentialRampToValueAtTime(0.085, s0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s0 + 0.8);
      o.connect(g).connect(sfxOut(c));
      o.start(s0);
      o.stop(s0 + 0.85);
    });
  } catch {
    /* no sound then */
  }
}

export const TimetravelPortal: React.FC<{
  /** The music bar of the bottom edge (components/MusicMini), shown under
   *  the app too (Marco, 2026-12-15); null while there is no music. */
  music?: React.ReactNode;
  /** Which app this layer carries (default: Back to the Future). */
  kind?: PortalKind;
  /** The year RetroMind's time machine has put you in: the counter starts
   *  there, not at today (Marco, 2026-12-19: "eher von 1989 bis 1982 …
   *  weil ich ja schon in der Zeit zurückgereist bin"), and lands back there. */
  fromYear?: number;
}> = ({ music = null, kind = 'future', fromYear }) => {
  const cfg = CONFIGS[kind];
  const req = cfg.useRequest();
  // Fetched ahead, so the power-up plays the moment the button is tapped.
  useEffect(() => {
    const t = window.setTimeout(() => preloadPowerUp(kind), 3000);
    return () => window.clearTimeout(t);
  }, [kind]);
  const theme = useTheme();
  const [phase, setPhase] = useState<Phase>('closed');
  const [src, setSrc] = useState('');
  const [frameKey, setFrameKey] = useState(0);
  const [ready, setReady] = useState(false);
  const [foreign, setForeign] = useState(false);
  const [failed, setFailed] = useState(false);
  const [calm] = useState(prefersCalm);
  const thisYear = fromYear && fromYear > 1000 && fromYear < 3000 ? fromYear : new Date().getFullYear();
  const JUMP_YEARS = cfg.targetYear - thisYear;
  const [year, setYear] = useState(thisYear);
  const [from, setFrom] = useState<{ x: number; y: number } | null>(null);
  // The moment of landing back in RetroMind (flash, shockwave, the circle closes).
  const [landing, setLanding] = useState(false);

  const frame = useRef<HTMLIFrameElement>(null);
  // The jump and the app loading behind it get the phone to themselves: the
  // preloading (lib/preload.ts) pauses until the jump has landed, either way.
  useEffect(() => {
    if (phase !== 'opening' && phase !== 'closing') return;
    return pausePreload();
  }, [phase]);
  const srcLang = useRef('');
  const opener = useRef<HTMLElement | null>(null);
  const openedAt = useRef(0);
  const tunnelMs = useRef(TUNNEL_MS);
  const pushed = useRef(false);
  const phaseRef = useRef<Phase>('closed');
  phaseRef.current = phase;
  const readyRef = useRef(false);
  readyRef.current = ready;
  const keyRef = useRef(0);
  keyRef.current = frameKey;
  const seenSeq = useRef(0);

  const post = useCallback((msg: object) => {
    try {
      frame.current?.contentWindow?.postMessage(msg, cfg.origin);
    } catch {
      /* frame gone */
    }
    // cfg is fixed per layer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Loads Timetravel afresh through the guest door. */
  const reload = useCallback((area?: TimetravelArea) => {
    setReady(false);
    setForeign(false);
    setFailed(false);
    srcLang.current = getLang();
    setSrc(cfg.embedSrc(area));
    setFrameKey((k) => k + 1);
  }, []);

  /** Back into RetroMind; also takes back the history step of opening. */
  const requestClose = useCallback(() => {
    if (pushed.current && window.history.state?.[cfg.historyKey]) {
      pushed.current = false;
      window.history.back();
    }
    cfg.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Open and close requests from the links (lib/timetravelLink.ts).
  useEffect(() => {
    if (req.open && req.seq !== seenSeq.current) {
      seenSeq.current = req.seq;
      const p = phaseRef.current;
      if (p === 'open' || p === 'opening') {
        post({ type: 'rm-tt:go', area: req.area });
        return;
      }
      opener.current = document.activeElement as HTMLElement | null;
      setFrom(req.from);
      openedAt.current = Date.now();
      const fresh = !src || !ready || srcLang.current !== getLang();
      tunnelMs.current = fresh ? TUNNEL_MS : TUNNEL_AGAIN_MS;
      setPhase('opening');
      // Music down for the whole jump (it may wait for loading); the arrival
      // shortens it to the arrival sound's tail.
      duckMusic(GIVE_UP_MS);
      // Gaming has its own sound: RetroMind's music fades out and stops
      // (Marco, 2026-12-19), and comes back once the jump has landed.
      if (kind === 'gaming') holdMusic(true);
      // A frame kept from the last visit was told to stay silent: it may sound again.
      if (!fresh) post({ type: 'rm-tt:unhidden' });
      if (kind === 'future') futureJumpSound((fresh ? TUNNEL_MS : TUNNEL_AGAIN_MS) / 1000);
      else powerUpSound((fresh ? TUNNEL_MS : TUNNEL_AGAIN_MS) / 1000);
      if (fresh) reload(req.area);
      else if (req.area) post({ type: 'rm-tt:go', area: req.area });
      try {
        window.history.pushState({ ...(window.history.state || {}), [cfg.historyKey]: true }, '');
        pushed.current = true;
      } catch {
        pushed.current = false;
      }
    } else if (!req.open && (phaseRef.current === 'open' || phaseRef.current === 'opening')) {
      setPhase('closing');
      setLanding(false);
      // The frame stays loaded but hidden: its sound (Gaming's hall music on
      // the same Spotify account) must stop, or it fights RetroMind's music.
      post({ type: 'rm-tt:hidden' });
      if (kind === 'future') fadeFutureJump(0.4);
      duckMusic((calm ? CALM_CLOSE_MS : CLOSE_MS) + DUCK_TAIL_MS);
      if (calm) chargeSound(true, CALM_CLOSE_MS / 1000);
      else returnSound(CLOSE_LAND_MS / 1000);
      const land = window.setTimeout(() => {
        setLanding(true);
        landSound();
      }, calm ? CALM_CLOSE_MS : CLOSE_LAND_MS);
      const t = window.setTimeout(() => {
        setPhase('closed');
        setLanding(false);
        if (kind === 'gaming') holdMusic(false);
        try {
          opener.current?.focus({ preventScroll: true });
        } catch {
          /* gone */
        }
      }, calm ? CALM_CLOSE_MS : CLOSE_MS);
      return () => {
        window.clearTimeout(land);
        window.clearTimeout(t);
      };
    }
    // Only the request itself decides.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req.open, req.seq]);

  // The energy peaks: the screen shakes and the lightning gets wild.
  const [surge, setSurge] = useState(false);
  useEffect(() => {
    if ((phase !== 'opening' && phase !== 'closing') || calm) {
      setSurge(false);
      return;
    }
    setSurge(false);
    const t = window.setTimeout(() => setSurge(true), phase === 'closing' ? CLOSE_LAND_MS * 0.6 : tunnelMs.current * 0.55);
    return () => window.clearTimeout(t);
  }, [phase, calm]);

  // Arrival: boom, crack, chime (with the flash and the shockwave in CSS).
  const prevPhase = useRef<Phase>('closed');
  useEffect(() => {
    if (phase === 'open' && prevPhase.current === 'opening') {
      arrivalSound();
      if (kind === 'future') fadeFutureJump();
      // Back to the Future now plays its own start (animation and start
      // sound, Marco 2026-12-18: "ein klares Audiosignal … ein Startton")
      // right after the flash: tell it, and keep the music down until it is over.
      if (readyRef.current) post({ type: 'rm-tt:shown' });
      duckMusic(readyRef.current ? BOOT_DUCK_MS : DUCK_TAIL_MS);
    }
    prevPhase.current = phase;
  }, [phase]);

  // The years race from today into the future while the jump runs, and on
  // the way back from the future to today.
  useEffect(() => {
    if (phase === 'closing' && !calm) {
      const start = Date.now() + 150;
      const span = CLOSE_LAND_MS - 300;
      setYear(thisYear + JUMP_YEARS);
      let raf = 0;
      const tick = () => {
        const k = Math.min(1, Math.max(0, (Date.now() - start) / span));
        // slow start, races in the middle, settles on today (every year visible)
        const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        setYear(Math.round(thisYear + JUMP_YEARS * (1 - eased)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }
    // Arrived: the counter stays on the target year while the flash fades
    // (it used to jump back to today at that moment, Marco 2026-12-19:
    // "2026 bis 1980 irgendwas und dann auf einmal wieder 2026").
    if (phase === 'open' && !calm) {
      setYear(thisYear + JUMP_YEARS);
      return;
    }
    if (phase !== 'opening' || calm) {
      setYear(thisYear);
      return;
    }
    const start = Date.now() + 200; // once the circle has opened a little
    const span = tunnelMs.current - 350;
    setYear(thisYear);
    let raf = 0;
    const tick = () => {
      const k = Math.min(1, Math.max(0, (Date.now() - start) / span));
      // slow start, races in the middle, brakes before the target
      const eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      setYear(Math.round(thisYear + JUMP_YEARS * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, calm, thisYear, JUMP_YEARS]);

  // Reveal once Timetravel (or whatever answered) is there and the tunnel has had its moment.
  useEffect(() => {
    if (phase !== 'opening' || !(ready || foreign)) return;
    const wait = Math.max(0, (calm ? CALM_MS : tunnelMs.current) - (Date.now() - openedAt.current));
    const t = window.setTimeout(() => setPhase('open'), wait);
    return () => window.clearTimeout(t);
  }, [phase, ready, foreign, calm]);

  // Arrived and the flash is over: RetroMind's page and the tunnel lie unseen
  // behind the app, but the phone still held them in graphics memory (about
  // 200 MB). It ran out, and the arcade showed black patches instead of its
  // pictures (Marco, 2026-12-22: "Das sieht alles sehr, naja, komisch aus").
  // While the layer is open they are not drawn at all (timetravelPortal.css).
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (phase !== 'open' || foreign) return;
    const root = document.documentElement;
    const t = window.setTimeout(() => {
      setSettled(true);
      root.classList.add('rm-tt-settled');
    }, SETTLE_MS);
    return () => {
      window.clearTimeout(t);
      setSettled(false);
      root.classList.remove('rm-tt-settled');
    };
  }, [phase, foreign]);

  // Nothing answers: offer to try again or open a tab.
  useEffect(() => {
    if (phase !== 'opening' || ready || foreign) return;
    const t = window.setTimeout(() => setFailed(true), GIVE_UP_MS);
    return () => window.clearTimeout(t);
  }, [phase, ready, foreign, frameKey]);

  // Messages from Timetravel (only from its own address and this frame).
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== cfg.origin || e.source !== frame.current?.contentWindow) return;
      const type = e.data && typeof e.data === 'object' ? e.data.type : '';
      if (type === 'rm-tt:ready') {
        setReady(true);
        setForeign(false);
        setFailed(false);
        // In the Android app this page lends the layer the phone's voice.
        const voice = voiceState();
        if (voice) post({ type: 'rm-tt:voice', state: voice });
      } else if (type === 'rm-tt:say') {
        const { id, text, lang } = e.data;
        if (phaseRef.current === 'open') void speakNative(text, lang).then((result) => post({ type: 'rm-tt:said', id, result }));
      } else if (type === 'rm-tt:hush') {
        stopNativeVoice();
      } else if (type === 'rm-tt:get-app') {
        if (phaseRef.current === 'open') downloadApp();
      } else if (type === 'rm-tt:buzz') {
        if (phaseRef.current === 'open') vibrateFor(e.data.pattern, e.data.tick);
      } else if (type === 'rm-tt:close') {
        requestClose();
      } else if (type === 'rm-tt:expired') {
        // The guest token ran out (12 h): a fresh pass, behind the tunnel if it is open.
        if (phaseRef.current === 'open') {
          openedAt.current = Date.now();
          tunnelMs.current = TUNNEL_MS;
          setPhase('opening');
        }
        reload();
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [reload, requestClose, post]);

  // Nobody keeps talking once the layer closes.
  useEffect(() => {
    if (phase === 'closing') stopNativeVoice();
  }, [phase]);

  // The phone's back button closes it, like a page of the app.
  useEffect(() => {
    const onPop = () => {
      if (!window.history.state?.[cfg.historyKey]) {
        pushed.current = false;
        cfg.close();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Esc closes it; the page below does not scroll meanwhile.
  useEffect(() => {
    if (phase === 'closed') return;
    const root = document.documentElement;
    root.classList.add('rm-tt-lock');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      root.classList.remove('rm-tt-lock');
      window.removeEventListener('keydown', onKey);
    };
  }, [phase, requestClose]);

  // In Timetravel itself, the keyboard focus goes into it.
  useEffect(() => {
    if (phase === 'open' && ready) frame.current?.focus();
  }, [phase, ready]);

  // A new design here: Timetravel changes with it.
  useEffect(() => {
    if (ready && cfg.followsTheme) post({ type: 'rm-tt:theme', theme });
  }, [theme, ready, post]);

  const onFrameLoad = () => {
    // A page arrived; if it is not Timetravel saying hello, it is a note
    // (e.g. from the guest door) that should be visible, with a way back.
    const key = keyRef.current;
    window.setTimeout(() => {
      if (!readyRef.current && key === keyRef.current) setForeign(true);
    }, FOREIGN_AFTER_LOAD_MS);
  };

  // The shell is always there (hidden), so the tunnel can animate from "closed".
  const x = from ? `${from.x}px` : '50%';
  const y = from ? `${from.y}px` : '50%';
  const shown = phase === 'open';
  const hasMusic = !!music && !foreign;
  const frameBg = foreign ? '#fff' : cfg.frameBg;

  return (
    <div
      className={`rm-tt-portal is-${kind} is-${phase}${calm ? ' is-calm' : ''}${surge ? ' is-surge' : ''}${landing ? ' is-landing' : ''}${settled ? ' is-settled' : ''}${hasMusic ? ' has-music' : ''} no-print`}
      style={{ ['--tt-x' as string]: x, ['--tt-y' as string]: y }}
      role={phase === 'closed' ? undefined : 'dialog'}
      aria-modal={phase === 'closed' ? undefined : true}
      aria-label={cfg.name}
      aria-hidden={phase === 'closed' ? true : undefined}
    >
      <div className="rm-tt-veil" aria-hidden="true" />
      <div className="rm-tt-iris" aria-hidden={shown ? true : undefined}>
        <div className="rm-tt-grid" aria-hidden="true" />
        <div className="rm-tt-tunnel" aria-hidden="true" />
        <div className="rm-tt-stars" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <span key={i} style={{ ['--a' as string]: `${(i * 137.5) % 360}deg`, ['--d' as string]: `${(i % 7) * -0.09}s` }} />
          ))}
        </div>
        <svg className="rm-tt-bolts" viewBox="-100 -100 200 200" aria-hidden="true">
          <polyline points="0,-30 8,-45 -4,-55 10,-72 2,-95" />
          <polyline points="28,10 44,4 52,18 70,12 94,22" />
          <polyline points="-24,20 -40,32 -36,48 -58,58 -80,82" />
          <polyline points="-28,-14 -46,-8 -52,-26 -72,-24 -96,-40" />
          <polyline points="14,30 10,48 26,58 22,76 34,96" />
        </svg>
        <div className="rm-tt-streaks" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <span key={i} style={{ ['--i' as string]: i }} />
          ))}
        </div>
        <div className="rm-tt-core">
          <img className="rm-tt-core-icon" src={phase === 'closing' ? '/icon-192.png' : cfg.icon} alt="" width={96} height={96} />
          <span className="rm-tt-core-year" aria-hidden="true">
            {year}
          </span>
          <span className="rm-tt-core-label">{phase === 'closing' ? 'RetroMind' : kind === 'gaming' ? 'Gaming' : cfg.name}</span>
          {phase === 'closing' && <span className="sr-only">{tr('Jumping back to RetroMind…', 'Sprung zurück zu RetroMind…')}</span>}
          {phase === 'opening' && !failed && <span className="sr-only">{tr(`Jumping to ${cfg.name}…`, `Sprung zu ${cfg.name}…`)}</span>}
          {failed && (
            <div className="rm-tt-fail" role="alert">
              <p>{tr(`${cfg.name} is not answering right now.`, `${cfg.name} antwortet gerade nicht.`)}</p>
              <div className="rm-tt-fail-actions">
                <button
                  type="button"
                  onClick={() => {
                    openedAt.current = Date.now();
                    reload(req.area);
                  }}
                >
                  {tr('Try again', 'Nochmal versuchen')}
                </button>
                <a href={cfg.href(req.area)} target="_blank" rel="noopener" onClick={requestClose}>
                  {tr('Open in a new tab', 'In neuem Tab öffnen')}
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="rm-tt-flash" aria-hidden="true" />
      <div className="rm-tt-shock" aria-hidden="true" />
      <div className="rm-tt-trails" aria-hidden="true">
        <span />
        <span />
      </div>
      {src && (
        <iframe
          key={frameKey}
          ref={frame}
          src={src}
          title={cfg.name}
          className={`rm-tt-frame${shown ? ' is-shown' : ''}`}
          style={{ background: frameBg }}
          tabIndex={shown ? 0 : -1}
          onLoad={onFrameLoad}
          allow="clipboard-write; autoplay; encrypted-media; picture-in-picture"
        />
      )}
      {/* The music bar at the bottom edge, as in RetroMind: the app ends above
          it, so nothing of it (its tab bar) lies under it. The music
          itself keeps playing in RetroMind below. */}
      {hasMusic && (
        <div className={`rm-tt-music${shown ? ' is-shown' : ''}`} style={{ background: frameBg }} aria-hidden={shown ? undefined : true}>
          {music}
        </div>
      )}
      {phase !== 'closed' && phase !== 'closing' && (!shown || foreign) && (
        <button type="button" className="rm-tt-close" onClick={requestClose}>
          <span aria-hidden="true">‹</span> RetroMind
        </button>
      )}
    </div>
  );
};
