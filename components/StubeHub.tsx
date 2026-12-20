import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../lib/i18n';
import { playPop, playTap } from '../lib/uiSounds';
import { clock, useDaylight, type Daylight } from '../lib/daylight';
import { useWindowWeather, type WeatherKind } from '../lib/weather';
import './stubeHub.css';

// The Stube as the start page (Marco, 2026-12-20, from the design canvas
// "RetroMind Stube": "Sehr cool! Bauen bitte"). Instead of one long scroll,
// a pixel living room: every thing in it is an area, and a tap zooms into
// it and shows what it holds (the calendar: today's games, the TV: the
// arcade, the radio: music, the photo album: your memories and the journey,
// the window: Back to the Future, the phone: your friends). The light
// follows the real sun, hour by hour (lib/daylight.ts).

export type StubeArea = 'calendar' | 'tv' | 'radio' | 'album' | 'window' | 'phone';

export interface StubePanel {
  title: string;
  kicker: string;
  intro?: string;
  body: React.ReactNode;
}

interface Thing {
  id: StubeArea;
  label: string;
  /** Position in the 390 × 560 room. */
  x: number;
  y: number;
  w: number;
  art: (d: Daylight, weather: WeatherKind | null) => React.ReactNode;
  color: string;
}

const HISTORY_KEY = 'rmStube';
const W = 390;
const H = 560;
const box = (x: number, y: number, w: number): React.CSSProperties => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%` });

const Calendar = () => (
  <svg viewBox="0 0 86 96" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="40" y="0" width="6" height="6" fill="#9a8f80" />
    <rect x="6" y="8" width="74" height="84" fill="#f1e6cf" />
    <rect x="6" y="8" width="74" height="22" fill="#d9483b" />
    <text x="43" y="24" textAnchor="middle" className="rm-stube-px" fontSize="11" fill="#fff">
      {new Date().toLocaleDateString(tr('en-US', 'de-DE'), { month: 'short' }).replace('.', '').toUpperCase()}
    </text>
    <g fill="#c8baa0">
      {[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}-${c}`} x={14 + c * 14} y={38 + r * 14} width="10" height="9" />))}
    </g>
    <rect x="40" y="50" width="14" height="13" fill="none" stroke="#d9483b" strokeWidth="3" />
  </svg>
);

const Window = (d: Daylight, weather: WeatherKind | null) => {
  const day = d.sun > 0;
  const bodyX = 24 + d.arc * 76;
  const bodyY = 70 - Math.abs(d.sun) * 52;
  const cloudy = weather === 'clouds' || weather === 'rain' || weather === 'storm' || weather === 'fog' || weather === 'snow';
  return (
    <svg viewBox="0 0 124 120" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <linearGradient id="rm-stube-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={d.sky[0]} />
          <stop offset="1" stopColor={d.sky[1]} />
        </linearGradient>
      </defs>
      <rect x="14" y="4" width="96" height="104" fill="#8a5530" />
      <rect x="20" y="10" width="84" height="92" fill="url(#rm-stube-sky)" />
      {d.sun < -0.3 && (
        <g fill="#fff6c9">
          <rect x="30" y="20" width="3" height="3" /><rect x="70" y="16" width="3" height="3" /><rect x="90" y="40" width="3" height="3" /><rect x="44" y="40" width="3" height="3" /><rect x="58" y="28" width="2" height="2" />
        </g>
      )}
      <circle cx={bodyX} cy={bodyY} r={day ? 9 : 7} fill={day ? (d.sun < 0.35 ? '#ffb347' : '#fff1a8') : '#ffe9a8'} />
      {!day && <circle cx={bodyX + 3} cy={bodyY - 2} r="6" fill={d.sky[0]} />}
      {cloudy && (
        <g fill={weather === 'storm' || weather === 'rain' ? '#7d8393' : '#e9ecf2'} opacity={day ? 0.95 : 0.6}>
          <rect x="26" y="24" width="30" height="8" /><rect x="32" y="18" width="16" height="8" /><rect x="64" y="34" width="34" height="8" /><rect x="72" y="28" width="16" height="8" />
        </g>
      )}
      {(weather === 'rain' || weather === 'storm') && (
        <g stroke="#a9c7ff" strokeWidth="2">
          {[28, 40, 52, 66, 78, 92].map((x, i) => <line key={x} className="rm-stube-rain" style={{ animationDelay: `${i * 0.13}s` }} x1={x} y1="44" x2={x - 3} y2="54" />)}
        </g>
      )}
      {weather === 'snow' && (
        <g fill="#fff">
          {[30, 44, 58, 72, 86, 96].map((x, i) => <rect key={x} className="rm-stube-snow" style={{ animationDelay: `${i * 0.4}s` }} x={x} y="44" width="3" height="3" />)}
        </g>
      )}
      <rect x="20" y="78" width="84" height="24" fill="#2b1d3d" opacity={day ? 0.55 : 1} />
      <rect x="46" y="64" width="40" height="10" fill="#b9c0c8" />
      <rect x="52" y="58" width="22" height="7" fill="#8e98a3" />
      <rect x="50" y="73" width="7" height="6" fill="#222" /><rect x="76" y="73" width="7" height="6" fill="#222" />
      <rect x="20" y="70" width="26" height="3" fill="#ff8a1f" /><rect x="20" y="76" width="30" height="3" fill="#ffb347" />
      <rect x="61" y="10" width="2" height="92" fill="#8a5530" /><rect x="20" y="55" width="84" height="2" fill="#8a5530" />
      <rect x="0" y="0" width="16" height="114" fill="#7a2f3a" /><rect x="108" y="0" width="16" height="114" fill="#7a2f3a" />
    </svg>
  );
};

const Phone = () => (
  <svg viewBox="0 0 96 130" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="8" y="58" width="80" height="10" fill="#8a5530" />
    <rect x="16" y="68" width="8" height="62" fill="#6b3f22" /><rect x="72" y="68" width="8" height="62" fill="#6b3f22" />
    <rect x="20" y="30" width="56" height="28" rx="4" fill="#c0392b" />
    <rect x="14" y="20" width="68" height="12" rx="5" fill="#a52d22" />
    <circle cx="48" cy="44" r="11" fill="#f1e6cf" /><circle cx="48" cy="44" r="4" fill="#c0392b" />
    <path d="M74 50 C 90 60, 92 80, 84 98" stroke="#a52d22" strokeWidth="3" fill="none" />
  </svg>
);

const Tv = () => (
  <svg viewBox="0 0 152 176" shapeRendering="crispEdges" aria-hidden="true">
    <line x1="76" y1="26" x2="54" y2="2" stroke="#9a8f80" strokeWidth="3" /><line x1="76" y1="26" x2="100" y2="4" stroke="#9a8f80" strokeWidth="3" />
    <rect x="14" y="24" width="124" height="96" rx="8" fill="#3a3340" />
    <rect className="rm-stube-crt" x="24" y="34" width="84" height="76" rx="10" fill="#0f3d2a" />
    <text x="66" y="72" textAnchor="middle" className="rm-stube-px" fontSize="20" fill="#39ff88">PLAY</text>
    <text x="66" y="92" textAnchor="middle" className="rm-stube-px" fontSize="13" fill="#9dffc4">INSERT COIN</text>
    <circle cx="124" cy="52" r="6" fill="#ffb347" /><circle cx="124" cy="74" r="6" fill="#d9d2c5" />
    <rect x="4" y="120" width="144" height="56" fill="#6b3f22" /><rect x="4" y="120" width="144" height="6" fill="#8a5530" />
    <rect x="16" y="136" width="56" height="30" fill="#5a3319" /><rect x="80" y="136" width="56" height="30" fill="#5a3319" />
    <rect x="40" y="148" width="8" height="4" fill="#d9b25a" /><rect x="104" y="148" width="8" height="4" fill="#d9b25a" />
  </svg>
);

const Radio = () => (
  <svg viewBox="0 0 112 96" shapeRendering="crispEdges" aria-hidden="true">
    <line x1="78" y1="22" x2="104" y2="0" stroke="#9a8f80" strokeWidth="2" />
    <rect x="6" y="22" width="100" height="52" rx="6" fill="#2b2b33" />
    <circle cx="28" cy="50" r="14" fill="#9aa1ab" /><circle className="rm-stube-woofer" cx="28" cy="50" r="6" fill="#2b2b33" />
    <circle cx="84" cy="50" r="14" fill="#9aa1ab" /><circle className="rm-stube-woofer" cx="84" cy="50" r="6" fill="#2b2b33" />
    <rect x="46" y="38" width="20" height="18" fill="#1a1a20" /><rect x="50" y="44" width="12" height="5" fill="#ffb347" />
    <rect x="44" y="28" width="24" height="4" fill="#39ff88" />
    <rect x="0" y="74" width="112" height="10" fill="#8a5530" />
  </svg>
);

const Album = () => (
  <svg viewBox="0 0 170 92" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="10" y="40" width="150" height="14" fill="#8a5530" />
    <rect x="22" y="54" width="10" height="36" fill="#6b3f22" /><rect x="138" y="54" width="10" height="36" fill="#6b3f22" />
    <rect x="104" y="22" width="30" height="22" fill="#f1e6cf" transform="rotate(-8 119 33)" />
    <rect x="40" y="10" width="70" height="32" fill="#2d5d8a" /><rect x="40" y="10" width="6" height="32" fill="#244b70" />
    <text x="78" y="32" textAnchor="middle" className="rm-stube-px" fontSize="14" fill="#ffd36b">ALBUM</text>
  </svg>
);

const THINGS: Thing[] = [
  { id: 'calendar', label: tr('Today', 'Heute'), x: 22, y: 34, w: 86, art: () => <Calendar />, color: '#ff6b5b' },
  { id: 'window', label: tr('Future', 'Zukunft'), x: 246, y: 28, w: 124, art: Window, color: '#7aa7ff' },
  { id: 'phone', label: tr('Friends', 'Freunde'), x: 14, y: 241, w: 96, art: () => <Phone />, color: '#ff7aa8' },
  { id: 'tv', label: tr('Arcade', 'Spielhalle'), x: 118, y: 201, w: 152, art: () => <Tv />, color: '#39ff88' },
  { id: 'radio', label: 'Radio', x: 264, y: 211, w: 112, art: () => <Radio />, color: '#ffb347' },
  { id: 'album', label: tr('Memories', 'Erinnerungen'), x: 110, y: 431, w: 170, art: () => <Album />, color: '#ffd36b' },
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

export const StubeHub: React.FC<{
  panels: Record<StubeArea, StubePanel>;
  badges?: Partial<Record<StubeArea, { text: string; tone?: 'red' | 'green' }>>;
}> = ({ panels, badges = {} }) => {
  const light = useDaylight();
  const weather = useWindowWeather();
  const [open, setOpen] = useState<{ id: StubeArea; origin: string } | null>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  openRef.current = open;

  // The phone's back button leads back into the room: an area is one step
  // in the history (pushed when it opens, like the Back to the Future layer).
  const openAt = (id: StubeArea, origin: string) => {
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

  const dim = 1 - light.dark;
  const beam = !light.lamp && light.sun < 0.75;
  return (
    <section aria-label={tr('Your living room', 'Deine Stube')} className="rm-stube">
      <div
        ref={roomRef}
        className={`rm-stube-room is-${light.phase}`}
        style={{ ['--rm-dim' as string]: String(dim), ['--rm-sat' as string]: String(0.7 + dim * 0.3) }}
      >
        <div className="rm-stube-wall rm-stube-dim" />
        <div className="rm-stube-base rm-stube-dim" />
        <div className="rm-stube-floor rm-stube-dim" />
        <div className="rm-stube-rug rm-stube-dim" />
        {beam && <div className="rm-stube-beam" style={{ opacity: 0.2 + (1 - light.sun) * 0.25 }} aria-hidden="true" />}
        <div className={`rm-stube-lamp${light.lamp ? ' is-on' : ''}`} aria-hidden="true">
          <span className="rm-stube-cord" />
          <span className="rm-stube-shade" />
        </div>
        {light.lamp && <div className="rm-stube-glow" aria-hidden="true" />}
        {THINGS.map((t) => {
          const p = panels[t.id];
          const b = badges[t.id];
          return (
            <button
              key={t.id}
              type="button"
              className={`rm-stube-thing is-${t.id}`}
              style={box(t.x, t.y, t.w)}
              onClick={(e) => show(t.id, e.currentTarget)}
              aria-label={`${t.label}: ${p.title}${b ? ` (${b.text})` : ''}`}
            >
              <span className={t.id === 'window' ? 'rm-stube-art' : 'rm-stube-art rm-stube-dim'}>{t.art(light, weather)}</span>
              <span className="rm-stube-label">{t.label}</span>
              {b && <span className={`rm-stube-badge is-${b.tone ?? 'red'}`}>{b.text}</span>}
            </button>
          );
        })}
      </div>
      <p className="rm-stube-light">
        <span aria-hidden="true">{light.sun > 0 ? '☀️' : '🌙'}</span> {PHASE[light.phase]}
        {light.times.rise != null && (
          <>
            {' · '}
            {tr('sunrise', 'Sonnenaufgang')} {clock(light.times.rise)} · {tr('sunset', 'Sonnenuntergang')} {clock(light.times.set)}
          </>
        )}
      </p>
      <p className="rm-stube-hint">{tr('Tap something in your living room', 'Tippe auf etwas in deiner Stube')}</p>
      {open && (
        <AreaSheet
          panel={panels[open.id]}
          color={THINGS.find((t) => t.id === open.id)!.color}
          origin={open.origin}
          onClose={close}
        />
      )}
    </section>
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
      if (e.key === 'Escape' && !document.querySelector('.rm-sheet-backdrop')) close();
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
