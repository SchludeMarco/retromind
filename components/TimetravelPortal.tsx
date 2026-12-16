import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getLang, tr } from '../lib/i18n';
import { useTheme } from '../lib/theme';
import { isMuted } from '../lib/mute';
import { sharedAudioContext } from '../lib/clockSounds';
import {
  TIMETRAVEL_ORIGIN,
  closeTimetravel,
  timetravelEmbedSrc,
  timetravelHref,
  useTimetravelRequest,
} from '../lib/timetravelLink';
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
//  2. Behind it the app loads through this domain's guest door (one-time
//     pass). When it says "ready" the flash fades into it. It keeps its own
//     neon look in every design.
//  3. "RetroMind" at the top of the app, the phone's back button or Esc run
//     it backwards: the app fades into the tunnel and the circle closes onto
//     the spot it came from.
//
// The music keeps playing because this page never goes away. The layer stays
// loaded after closing, so opening it again is quick and the app is where you
// left it. If something else answers (a note from the guest door, the
// sign-in), it is shown with a way back; if nothing answers it offers to try
// again or open a new tab. (Internal names still say "Timetravel".)

type Phase = 'closed' | 'opening' | 'open' | 'closing';

const TUNNEL_MS = 1150;
/** Shorter when Timetravel is already loaded from before. */
const TUNNEL_AGAIN_MS = 750;
const CALM_MS = 250;
const CLOSE_MS = 900;
const CALM_CLOSE_MS = 260;
const GIVE_UP_MS = 15000;
const FOREIGN_AFTER_LOAD_MS = 3000;
/** How far the counter races ahead while the jump runs (Back to the Future, 2026-12-16). */
const JUMP_YEARS = 30;

/** Back to the Future keeps its own neon night look in every design. */
const FRAME_BG = '#07040f';

const prefersCalm = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

/** A soft whoosh through time (Web Audio, quiet, silent when sound is off). */
function whoosh(back: boolean) {
  if (isMuted()) return;
  const c = sharedAudioContext();
  if (!c || c.state !== 'running') return;
  try {
    const len = Math.floor(c.sampleRate * 0.95);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const band = c.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.9;
    const t = c.currentTime;
    band.frequency.setValueAtTime(back ? 2600 : 260, t);
    band.frequency.exponentialRampToValueAtTime(back ? 260 : 2600, t + 0.85);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.13, t + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.92);
    src.connect(band).connect(gain).connect(c.destination);
    src.start(t);
    src.stop(t + 0.95);
  } catch {
    /* no sound then */
  }
}

export const TimetravelPortal: React.FC<{
  /** The music bar of the bottom edge (components/MusicMini), shown under
   *  the app too (Marco, 2026-12-15); null while there is no music. */
  music?: React.ReactNode;
}> = ({ music = null }) => {
  const req = useTimetravelRequest();
  const theme = useTheme();
  const [phase, setPhase] = useState<Phase>('closed');
  const [src, setSrc] = useState('');
  const [frameKey, setFrameKey] = useState(0);
  const [ready, setReady] = useState(false);
  const [foreign, setForeign] = useState(false);
  const [failed, setFailed] = useState(false);
  const [calm] = useState(prefersCalm);
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [from, setFrom] = useState<{ x: number; y: number } | null>(null);

  const frame = useRef<HTMLIFrameElement>(null);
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
      frame.current?.contentWindow?.postMessage(msg, TIMETRAVEL_ORIGIN);
    } catch {
      /* frame gone */
    }
  }, []);

  /** Loads Timetravel afresh through the guest door. */
  const reload = useCallback((area?: Parameters<typeof timetravelEmbedSrc>[0]) => {
    setReady(false);
    setForeign(false);
    setFailed(false);
    srcLang.current = getLang();
    setSrc(timetravelEmbedSrc(area));
    setFrameKey((k) => k + 1);
  }, []);

  /** Back into RetroMind; also takes back the history step of opening. */
  const requestClose = useCallback(() => {
    if (pushed.current && window.history.state?.rmTimetravel) {
      pushed.current = false;
      window.history.back();
    }
    closeTimetravel();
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
      whoosh(false);
      if (fresh) reload(req.area);
      else if (req.area) post({ type: 'rm-tt:go', area: req.area });
      try {
        window.history.pushState({ ...(window.history.state || {}), rmTimetravel: true }, '');
        pushed.current = true;
      } catch {
        pushed.current = false;
      }
    } else if (!req.open && (phaseRef.current === 'open' || phaseRef.current === 'opening')) {
      setPhase('closing');
      whoosh(true);
      const t = window.setTimeout(() => {
        setPhase('closed');
        try {
          opener.current?.focus({ preventScroll: true });
        } catch {
          /* gone */
        }
      }, calm ? CALM_CLOSE_MS : CLOSE_MS);
      return () => window.clearTimeout(t);
    }
    // Only the request itself decides.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [req.open, req.seq]);

  // The years race from today into the future while the jump runs.
  useEffect(() => {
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
      const eased = k * k * k; // slow start, then it races
      setYear(Math.round(thisYear + JUMP_YEARS * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, calm, thisYear]);

  // Reveal once Timetravel (or whatever answered) is there and the tunnel has had its moment.
  useEffect(() => {
    if (phase !== 'opening' || !(ready || foreign)) return;
    const wait = Math.max(0, (calm ? CALM_MS : tunnelMs.current) - (Date.now() - openedAt.current));
    const t = window.setTimeout(() => setPhase('open'), wait);
    return () => window.clearTimeout(t);
  }, [phase, ready, foreign, calm]);

  // Nothing answers: offer to try again or open a tab.
  useEffect(() => {
    if (phase !== 'opening' || ready || foreign) return;
    const t = window.setTimeout(() => setFailed(true), GIVE_UP_MS);
    return () => window.clearTimeout(t);
  }, [phase, ready, foreign, frameKey]);

  // Messages from Timetravel (only from its own address and this frame).
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== TIMETRAVEL_ORIGIN || e.source !== frame.current?.contentWindow) return;
      const type = e.data && typeof e.data === 'object' ? e.data.type : '';
      if (type === 'rm-tt:ready') {
        setReady(true);
        setForeign(false);
        setFailed(false);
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
  }, [reload, requestClose]);

  // The phone's back button closes it, like a page of the app.
  useEffect(() => {
    const onPop = () => {
      if (!window.history.state?.rmTimetravel) {
        pushed.current = false;
        closeTimetravel();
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
    if (ready) post({ type: 'rm-tt:theme', theme });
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
  const frameBg = foreign ? '#fff' : FRAME_BG;

  return (
    <div
      className={`rm-tt-portal is-${phase}${calm ? ' is-calm' : ''}${hasMusic ? ' has-music' : ''} no-print`}
      style={{ ['--tt-x' as string]: x, ['--tt-y' as string]: y }}
      role={phase === 'closed' ? undefined : 'dialog'}
      aria-modal={phase === 'closed' ? undefined : true}
      aria-label="Back to the Future"
      aria-hidden={phase === 'closed' ? true : undefined}
    >
      <div className="rm-tt-veil" aria-hidden="true" />
      <div className="rm-tt-iris" aria-hidden={shown ? true : undefined}>
        <div className="rm-tt-grid" aria-hidden="true" />
        <div className="rm-tt-tunnel" aria-hidden="true" />
        <div className="rm-tt-streaks" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <span key={i} style={{ ['--i' as string]: i }} />
          ))}
        </div>
        <div className="rm-tt-core">
          <img className="rm-tt-core-icon" src="/bttf-icon.webp" alt="" width={96} height={96} />
          <span className="rm-tt-core-year" aria-hidden="true">
            {year}
          </span>
          <span className="rm-tt-core-label">Back to the Future</span>
          {phase === 'opening' && !failed && <span className="sr-only">{tr('Jumping to Back to the Future…', 'Sprung zu Back to the Future…')}</span>}
          {failed && (
            <div className="rm-tt-fail" role="alert">
              <p>{tr('Back to the Future is not answering right now.', 'Back to the Future antwortet gerade nicht.')}</p>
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
                <a href={timetravelHref(req.area)} target="_blank" rel="noopener" onClick={requestClose}>
                  {tr('Open in a new tab', 'In neuem Tab öffnen')}
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="rm-tt-flash" aria-hidden="true" />
      {src && (
        <iframe
          key={frameKey}
          ref={frame}
          src={src}
          title="Back to the Future"
          className={`rm-tt-frame${shown ? ' is-shown' : ''}`}
          style={{ background: frameBg }}
          tabIndex={shown ? 0 : -1}
          onLoad={onFrameLoad}
          allow="clipboard-write"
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
