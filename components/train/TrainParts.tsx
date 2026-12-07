import React, { ReactNode, useEffect, useRef, useState } from 'react';
import { tr } from '../../lib/i18n';
import { WeatherEvent } from '../../lib/trainWeather';
import './train.css';

// The train ride's pieces (design: Lovable, "Stationen der Erinnerung",
// 2026-12-02): the station clock, the round enamel sign, and the window with
// one moving landscape per station. All CSS/SVG, animations in train.css.

// --- the station clock -------------------------------------------------------------

/** A round railway clock showing `time`. Every change of `turns` spins the
 *  hands once more around the dial; `rewinding` turns them backwards fast. */
export const StationClock: React.FC<{ time: string; turns: number; size?: number; rewinding?: boolean }> = ({ time, turns, size = 64, rewinding }) => {
  const [hs, ms] = time.split(':');
  const h = Number(hs ?? 0);
  const m = Number(ms ?? 0);
  const minDeg = m * 6 + turns * 720;
  const hourDeg = (h % 12) * 30 + m * 0.5 + turns * 360;
  return (
    <div className={`rmt-clock ${rewinding ? 'is-rewinding' : ''}`} style={{ width: size }} role="img" aria-label={tr(`Station clock, ${time}`, `Bahnhofsuhr ${time} Uhr`)}>
      <div className="rmt-clock-hook" />
      <div className="rmt-clock-bar" />
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <circle cx="50" cy="50" r="48" fill="#1b1b1b" />
        <circle cx="50" cy="50" r="42" fill="#ffffff" />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x="48" y="11" width="4" height={i % 3 === 0 ? 11 : 7} rx="2" fill="#1b1b1b" transform={`rotate(${i * 30} 50 50)`} />
        ))}
        <g className="rmt-hand rmt-hand-h" style={{ transform: `rotate(${hourDeg}deg)` }}>
          <rect x="45.5" y="26" width="9" height="28" rx="4.5" fill="#1b1b1b" />
        </g>
        <g className="rmt-hand rmt-hand-m" style={{ transform: `rotate(${minDeg}deg)` }}>
          <rect x="46.5" y="14" width="7" height="40" rx="3.5" fill="#1b1b1b" />
        </g>
        <g className="rmt-second">
          <rect x="49" y="20" width="2" height="38" rx="1" fill="#d9302b" />
          <circle cx="50" cy="22" r="5" fill="#d9302b" />
        </g>
        <circle cx="50" cy="50" r="4" fill="#1b1b1b" />
      </svg>
    </div>
  );
};

// --- the station sign ---------------------------------------------------------------

export const StationSign: React.FC<{ label: string; sub?: string; size?: number }> = ({ label, sub, size = 96 }) => (
  <div className="rmt-sign-wrap">
    <div className="rmt-sign-strings"><i /><i /></div>
    <div key={label} className="rmt-sign" style={{ width: size, height: size }}>
      <div>
        <div className="rmt-sign-label">{label}</div>
        {sub && <div className="rmt-sign-sub">{sub}</div>}
      </div>
    </div>
  </div>
);

// --- the window ---------------------------------------------------------------------

/** How long the ride between two stations takes, and the slow crossfade
 *  of the landscape at the end of it (Marco: "fließender Wechsel, ganz
 *  entspannt"). */
export const TRAVEL_MS = 2600;
/** A short hop between two questions at the same station. */
export const HOP_MS = 1700;
const FADE_MS = 2400;
const WEATHER_FADE_MS = 4000;

export type Departure = { name: string; sub: string };

export const TrainWindow: React.FC<{ station: number; stopped?: boolean; ding?: string | null; weather?: WeatherEvent; hop?: { n: number; dir: 'fwd' | 'back' }; depart?: Departure | null }> = ({ station, stopped = false, ding, weather = 'calm', hop, depart }) => {
  // The ride: the old landscape races past (backwards when going back),
  // then the new one slowly fades in.
  const [shown, setShown] = useState(station);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [travel, setTravel] = useState<'' | 'fwd' | 'back'>('');
  const shownRef = useRef(station);
  useEffect(() => {
    if (station === shownRef.current) return;
    const from = shownRef.current;
    shownRef.current = station;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(station); setLeaving(null); setTravel(''); return; }
    setTravel(station > from ? 'fwd' : 'back');
    setLeaving(from);
    const t1 = window.setTimeout(() => { setShown(station); setTravel(''); }, TRAVEL_MS);
    const t2 = window.setTimeout(() => setLeaving(null), TRAVEL_MS + FADE_MS);
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); setShown(station); setLeaving(null); setTravel(''); };
  }, [station]);

  // "All aboard" at the same station: the landscape speeds up for a moment.
  const hopN = hop?.n ?? 0;
  useEffect(() => {
    if (!hopN || leaving !== null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setTravel(hop?.dir ?? 'fwd');
    const t = window.setTimeout(() => setTravel(''), HOP_MS);
    return () => { window.clearTimeout(t); setTravel(''); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hopN]);

  // The weather drifts in and out slowly; the old one fades while the new one comes.
  const [wx, setWx] = useState<{ kind: WeatherEvent; id: number; out?: boolean }[]>(() => [{ kind: weather, id: 0 }]);
  useEffect(() => {
    setWx((list) => {
      if (list[list.length - 1]?.kind === weather) return list;
      const id = Date.now();
      window.setTimeout(() => setWx((l) => l.filter((x) => !x.out || x.id > id)), WEATHER_FADE_MS);
      return [...list.map((x) => ({ ...x, out: true })), { kind: weather, id }];
    });
  }, [weather]);

  const Old = leaving !== null ? SCENES[leaving] ?? SCENES[0] : null;
  const Scene = SCENES[shown] ?? SCENES[0];
  const moving = !stopped || travel !== '';
  return (
    <div className={`rmt-window-wrap ${moving ? 'rmt-rumble' : ''}`}>
      <div className="rmt-window">
        <div className={`rmt-glass ${moving ? '' : 'is-paused'} ${travel ? `is-travel is-${travel}` : ''}`} aria-hidden="true">
          {Old && travel !== '' ? (
            <div className="absolute inset-0"><Old /></div>
          ) : (
            <>
              {Old && <div className="absolute inset-0"><Old /></div>}
              <div key={shown} className="rmt-scene-in absolute inset-0" style={{ animationDuration: `${Old ? FADE_MS : 800}ms` }}>
                <Scene />
              </div>
            </>
          )}
          {travel && <div className="rmt-streaks" />}
          {wx.map((x) => x.kind !== 'calm' && (
            <div key={x.id} className={`rmt-wx-layer ${x.out ? 'is-out' : ''}`}><WeatherOverlay kind={x.kind} /></div>
          ))}
          <div className="rmt-glare" />
          <div className="rmt-vignette" />
        </div>
        {depart && (
          <div className="rmt-depart" role="status">
            <div className="rmt-depart-warn"><i aria-hidden="true" />{tr('The train is leaving – mind the doors!', 'Der Zug fährt ab – Vorsicht!')}</div>
            <div className="rmt-depart-label">{tr('Next stop:', 'Nächster Halt:')}</div>
            <div className="rmt-depart-name">{depart.name}</div>
            {depart.sub && <div className="rmt-depart-sub">{depart.sub}</div>}
          </div>
        )}
        {ding && !travel && !depart && (
          <div key={ding} className="rmt-ding" role="status">
            <div className="rmt-ding-title">{tr('Ding-dong!', 'Ding-dong!')} 🔔</div>
            <div className="rmt-ding-sub">{tr(`Next stop: ${ding}`, `Nächster Halt: ${ding}`)}</div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- surprise weather (lib/trainWeather.ts) -----------------------------------------

const WeatherOverlay: React.FC<{ kind: WeatherEvent }> = ({ kind }) => (
  <div className={`rmt-wx rmt-wx-${kind}`}>
    {kind === 'storm' && (
      <>
        <div className="rmt-wx-dark" />
        {particles(14).map((p, i) => (
          <span key={i} className="rmt-gust" style={{ top: `${(i * 31) % 90}%`, width: 40 + p.size * 18, animationDelay: `${p.delay / 3}s`, animationDuration: `${0.5 + p.dur / 3}s` }} />
        ))}
        {particles(8).map((p, i) => (
          <span key={`l${i}`} className="rmt-leaf absolute -right-6 rounded-[0_70%_0_70%]" style={{ top: `${(i * 37) % 85}%`, width: 10 + p.size * 2, height: 8 + p.size * 2, background: ['#6b8f3a', '#a5531f', '#c9a35a'][i % 3], animationDelay: `${p.delay / 2}s`, animationDuration: `${0.9 + p.dur / 2}s` }} />
        ))}
      </>
    )}
    {kind === 'hail' && (
      <>
        <div className="rmt-wx-dark is-light" />
        {particles(50).map((p, i) => (
          <span key={i} className="rmt-hail" style={{ left: `${p.left}%`, width: p.size + 3, height: p.size + 3, animationDelay: `${p.delay / 3}s`, animationDuration: `${0.45 + p.dur / 6}s` }} />
        ))}
      </>
    )}
    {kind === 'thunder' && (
      <>
        <div className="rmt-wx-dark is-heavy" />
        <svg viewBox="0 0 60 120" className="rmt-bolt" aria-hidden="true"><path d="M34 0 L12 58 H28 L18 120 L50 46 H33 L44 0Z" fill="#fff6b0" /></svg>
        <div className="rmt-flash" />
        <Rain />
      </>
    )}
    {kind === 'snow' && <Snow />}
    {kind === 'magicRain' && (
      <>
        <div className="rmt-wx-dark is-magic" />
        <div className="rmt-rainbow" />
        {particles(36).map((p, i) => (
          <span key={i} className="rmt-magic-drop" style={{ left: `${p.left}%`, animationDelay: `${p.delay / 3}s`, animationDuration: `${0.9 + p.dur / 3}s`, background: ['#bfe9ff', '#ffe9a8', '#e7c9ff', '#c8ffe4'][i % 4] }} />
        ))}
        {particles(10).map((p, i) => (
          <span key={`g${i}`} className="rmt-glass-drop" style={{ left: `${(p.left * 3) % 95}%`, top: `${(i * 23) % 50}%`, width: p.size * 3 + 4, height: p.size * 3.6 + 5, animationDelay: `${p.delay}s`, animationDuration: `${5 + p.dur * 2}s` }} />
        ))}
        {particles(16).map((p, i) => (
          <span key={`s${i}`} className="rmt-sparkle" style={{ left: `${(p.left * 7) % 100}%`, top: `${(i * 41) % 90}%`, animationDelay: `${p.delay}s` }}>✦</span>
        ))}
      </>
    )}
  </div>
);

// --- the landscapes ---------------------------------------------------------------

/** A seamlessly looping parallax strip: two copies of one 400x260 SVG tile. */
function Layer({ dur, children }: { dur: number; children: ReactNode }) {
  const tile = (
    <svg viewBox="0 0 400 260" preserveAspectRatio="none" className="h-full w-1/2 shrink-0">
      {children}
    </svg>
  );
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="rmt-scroll flex h-full w-[200%]" style={{ animationDuration: `${dur}s` }}>
        {tile}
        {tile}
      </div>
    </div>
  );
}

const Static = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 400 260" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
    {children}
  </svg>
);

const Cloud = ({ x, y, s = 1, fill = '#fff' }: { x: number; y: number; s?: number; fill?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
    <ellipse cx="0" cy="0" rx="26" ry="12" />
    <circle cx="-10" cy="-8" r="11" />
    <circle cx="8" cy="-10" r="14" />
  </g>
);

const House = ({ x, y, roof = '#c9442a', wall = '#fff1dc', lit = false, snow = false }: { x: number; y: number; roof?: string; wall?: string; lit?: boolean; snow?: boolean }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="0" y="0" width="26" height="20" rx="3" fill={wall} />
    <path d="M-4 2 L13 -14 L30 2 Z" fill={snow ? '#ffffff' : roof} strokeLinejoin="round" stroke={snow ? '#ffffff' : roof} strokeWidth="3" />
    <rect x="5" y="6" width="7" height="7" rx="1.5" fill={lit ? '#ffd36b' : '#8fc3e8'} />
    <rect x="15" y="8" width="6" height="12" rx="1.5" fill="#7a4a30" />
  </g>
);

const Tree = ({ x, y, c = '#4f9a4a', s = 1 }: { x: number; y: number; c?: string; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-2" y="0" width="4" height="12" rx="2" fill="#7a4a30" />
    <circle cx="0" cy="-6" r="11" fill={c} />
  </g>
);

const Poles = ({ color = '#5a3a28', wire = '#3a2a20' }: { color?: string; wire?: string }) => (
  <>
    <path d="M0 96 Q50 112 100 92 Q200 118 300 92 Q350 112 400 96" stroke={wire} strokeWidth="1.5" fill="none" />
    <path d="M0 106 Q50 122 100 102 Q200 128 300 102 Q350 122 400 106" stroke={wire} strokeWidth="1.5" fill="none" />
    {[100, 300].map((x) => (
      <g key={x}>
        <rect x={x - 3} y="86" width="6" height="174" rx="3" fill={color} />
        <rect x={x - 14} y="90" width="28" height="5" rx="2.5" fill={color} />
      </g>
    ))}
  </>
);

const Flowers = ({ c = '#ffd23f', ground = '#5fae4f' }: { c?: string; ground?: string }) => (
  <>
    <path d="M0 238 Q100 226 200 236 T400 238 V260 H0Z" fill={ground} />
    {Array.from({ length: 12 }, (_, i) => (
      <g key={i} transform={`translate(${i * 34 + 12} ${236 - (i % 3) * 3})`}>
        <rect x="-0.8" y="0" width="1.6" height="10" fill="#3f7a35" />
        <circle r="4" fill={c} />
        <circle r="1.6" fill="#fff6d6" />
      </g>
    ))}
  </>
);

/** Deterministic particles, so every render looks the same. */
const particles = (n: number) => Array.from({ length: n }, (_, i) => ({ left: (i * 37) % 100, delay: ((i * 53) % 40) / 10, dur: 1 + ((i * 17) % 20) / 10, size: 2 + (i % 4) }));

function Stars({ n = 24 }: { n?: number }) {
  return (
    <>
      {particles(n).map((p, i) => (
        <span key={i} className="rmt-twinkle absolute rounded-full bg-white" style={{ left: `${p.left}%`, top: `${(i * 29) % 55}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s` }} />
      ))}
    </>
  );
}

function Rain() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles(40).map((p, i) => (
        <span key={i} className="rmt-rain absolute -top-8 h-6 w-0.5 rounded-full bg-white/50" style={{ left: `${p.left}%`, animationDelay: `${p.delay / 4}s`, animationDuration: `${0.5 + p.dur / 4}s` }} />
      ))}
      {particles(14).map((p, i) => (
        <span key={`d${i}`} className="rmt-drop absolute rounded-full border border-white/40 bg-white/20" style={{ left: `${(p.left * 7) % 100}%`, top: `${(i * 41) % 80}%`, width: p.size * 3, height: p.size * 3.6, animationDelay: `${p.delay}s` }} />
      ))}
    </div>
  );
}

function Snow() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles(45).map((p, i) => (
        <span key={i} className="rmt-snow absolute -top-3 rounded-full bg-white" style={{ left: `${p.left}%`, width: p.size + 2, height: p.size + 2, animationDelay: `${p.delay}s`, animationDuration: `${3 + p.dur * 2}s` }} />
      ))}
    </div>
  );
}

function Leaves() {
  const colors = ['#e3742b', '#c9442a', '#f0b23a', '#a5531f'];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles(18).map((p, i) => (
        <span key={i} className="rmt-leaf absolute -right-6 rounded-[0_70%_0_70%]" style={{ top: `${(i * 23) % 90}%`, width: 10 + p.size * 2, height: 8 + p.size * 2, background: colors[i % 4], animationDelay: `${p.delay}s`, animationDuration: `${2 + p.dur}s` }} />
      ))}
    </div>
  );
}

function Scene0() {
  return (
    <div className="absolute inset-0" style={{ background: 'linear-gradient(#8fb4e8,#f6b3c4 60%,#ffd7a8)' }}>
      <div className="rmt-glow absolute bottom-[34%] left-[18%] h-16 w-16 rounded-full" style={{ background: 'radial-gradient(#fff6c8,#ffb36b)', boxShadow: '0 0 60px 20px #ffc98a' }} />
      <Layer dur={60}><Cloud x={80} y={40} fill="#fde3ec" /><Cloud x={290} y={60} s={0.8} fill="#fde3ec" /></Layer>
      <Layer dur={45}>
        {[60, 76, 92].map((x, i) => <path key={x} d={`M${x} ${50 + i * 6} q5 -5 10 0 q5 -5 10 0`} stroke="#5a4a6a" strokeWidth="2" fill="none" />)}
      </Layer>
      <Layer dur={30}><path d="M0 190 Q100 150 200 180 T400 190 V260 H0Z" fill="#9a8fb8" /><House x={150} y={164} roof="#8a5a7a" wall="#e8d8e8" /></Layer>
      <div className="rmt-mist absolute inset-x-0 bottom-[22%] h-12 bg-white/50 blur-md" />
      <Layer dur={8}><Poles color="#4a3a50" wire="#4a3a50" /><path d="M0 240 Q200 228 400 240 V260 H0Z" fill="#6d6b8f" /></Layer>
      <div className="rmt-mist absolute inset-x-0 bottom-0 h-16 bg-white/40 blur-lg" style={{ animationDelay: '-4s' }} />
    </div>
  );
}

function Scene1() {
  return (
    <div className="absolute inset-0" style={{ background: 'linear-gradient(#5db7f0,#bfe6ff)' }}>
      <svg viewBox="0 0 100 100" className="rmt-spin absolute right-[10%] top-[8%] h-20 w-20">
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x="47" y="2" width="6" height="16" rx="3" fill="#ffc93c" transform={`rotate(${i * 36} 50 50)`} />)}
        <circle cx="50" cy="50" r="24" fill="#ffd23f" />
      </svg>
      <Layer dur={70}><Cloud x={60} y={40} /><Cloud x={250} y={30} s={1.2} /><Cloud x={360} y={70} s={0.7} /></Layer>
      <div className="rmt-bob absolute left-[22%] top-[12%]">
        <svg viewBox="0 0 60 110" className="h-24 w-14"><path d="M30 0 L52 26 L30 52 L8 26Z" fill="#d9542b" /><path d="M30 0 V52 M8 26 H52" stroke="#fff" strokeWidth="2" /><path d="M30 52 q-10 15 4 28 q12 12 -4 30" stroke="#3a2a20" strokeWidth="1.5" fill="none" /></svg>
      </div>
      <Layer dur={28}>
        <path d="M0 185 Q60 140 130 175 T260 165 T400 185 V260 H0Z" fill="#7cc35e" />
        <House x={70} y={160} /><House x={240} y={150} /><Tree x={130} y={164} /><Tree x={300} y={150} c="#3f8a3f" />
        <g transform="translate(180 178)"><ellipse rx="12" ry="8" fill="#fff" /><circle cx="11" cy="-3" r="5" fill="#3a2a20" /><rect x="-7" y="5" width="2.5" height="6" fill="#3a2a20" /><rect x="5" y="5" width="2.5" height="6" fill="#3a2a20" /></g>
      </Layer>
      <Layer dur={14}><path d="M0 215 Q100 195 200 212 T400 215 V260 H0Z" fill="#5fae4f" /><Tree x={50} y={205} s={1.3} /><Tree x={260} y={208} s={1.1} c="#3f8a3f" /></Layer>
      <Layer dur={6}><Poles /><Flowers /></Layer>
    </div>
  );
}

function Skyline({ lit }: { lit: string }) {
  const b = [[0, 120, 40], [44, 90, 34], [82, 140, 46], [132, 70, 30], [166, 110, 52], [222, 80, 36], [262, 130, 44], [310, 95, 40], [354, 115, 46]] as const;
  return (
    <>
      {b.map(([x, h, w]) => (
        <g key={x}>
          <rect x={x} y={220 - h} width={w} height={h + 40} rx="4" fill="#2f2346" />
          {Array.from({ length: Math.floor(h / 22) }, (_, r) => Array.from({ length: Math.floor(w / 14) }, (_, c) => (
            <rect key={`${r}-${c}`} x={x + 5 + c * 13} y={228 - h + r * 20} width="6" height="8" rx="1.5" fill={(r + c + x) % 3 === 0 ? '#3f3358' : lit} />
          )))}
        </g>
      ))}
    </>
  );
}

function Scene2() {
  return (
    <div className="absolute inset-0" style={{ background: 'linear-gradient(#5b3f8f,#c0608a 55%,#f39a4f)' }}>
      <Layer dur={60}><Cloud x={100} y={40} fill="#7a5aa0" s={1.3} /><Cloud x={300} y={55} fill="#8a609e" /></Layer>
      <Layer dur={24}><Skyline lit="#ffd36b" /></Layer>
      <Layer dur={7}>
        <rect x="0" y="230" width="400" height="30" fill="#2a2036" />
        {[60, 260].map((x) => (
          <g key={x}><rect x={x - 2} y="120" width="4" height="110" fill="#1d1628" /><path d={`M${x} 122 q14 -10 24 0`} stroke="#1d1628" strokeWidth="4" fill="none" /><circle cx={x + 24} cy="128" r="6" fill="#ffe08a" /><path d={`M${x + 12} 134 L${x + 36} 134 L${x + 52} 230 L${x - 4} 230Z`} fill="#ffe08a" opacity="0.18" /></g>
        ))}
      </Layer>
      <Rain />
    </div>
  );
}

function Scene3() {
  return (
    <div className="absolute inset-0" style={{ background: 'linear-gradient(#0d1438,#26305e)' }}>
      <Stars n={30} />
      <div className="absolute right-[12%] top-[10%] h-10 w-10 rounded-full" style={{ background: '#fff3c4', boxShadow: '0 0 30px 6px #fff3c466' }} />
      <Layer dur={30}><Skyline lit="#ffcf5c" /></Layer>
      <div className="rmt-train absolute bottom-[18%] flex gap-1">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex h-8 w-24 items-center justify-around rounded-lg px-1" style={{ background: '#c9442a' }}>
            {[0, 1, 2, 3].map((w) => <span key={w} className="h-3.5 w-4 rounded-sm" style={{ background: '#ffe08a' }} />)}
          </div>
        ))}
      </div>
      <Layer dur={6}><Poles color="#151a33" wire="#151a33" /><rect x="0" y="240" width="400" height="20" fill="#151a33" /></Layer>
    </div>
  );
}

function Scene4() {
  return (
    <div className="absolute inset-0" style={{ background: 'linear-gradient(#9cc8e6,#f5dcb4)' }}>
      <div className="absolute left-[14%] top-[10%] h-14 w-14 rounded-full" style={{ background: '#ffd98a' }} />
      <Layer dur={50}><Cloud x={120} y={45} /><Cloud x={320} y={35} s={0.8} /></Layer>
      <Layer dur={26}>
        <path d="M0 190 Q100 155 200 182 T400 190 V260 H0Z" fill="#c9a35a" />
        <House x={90} y={168} roof="#8a3a22" /><Tree x={170} y={176} c="#e3742b" s={1.2} /><Tree x={290} y={170} c="#c9442a" /><Tree x={330} y={176} c="#f0b23a" s={0.9} />
      </Layer>
      <Layer dur={12}><path d="M0 218 Q100 200 200 214 T400 218 V260 H0Z" fill="#a8743a" /><Tree x={60} y={208} c="#e3742b" s={1.5} /><Tree x={240} y={210} c="#f0b23a" s={1.3} /></Layer>
      <Layer dur={6}><Poles /><Flowers c="#e3742b" ground="#8a5a2a" /></Layer>
      <Leaves />
    </div>
  );
}

function Scene5() {
  return (
    <div className="absolute inset-0" style={{ background: 'linear-gradient(#141b3d,#3a4a7a)' }}>
      <Stars n={22} />
      <div className="absolute left-[14%] top-[10%] h-12 w-12 rounded-full" style={{ background: '#fdf3d0', boxShadow: 'inset -10px -4px 0 #e6d8a8, 0 0 30px 6px #fdf3d055' }} />
      <Layer dur={30}>
        <path d="M0 188 Q100 150 200 180 T400 188 V260 H0Z" fill="#e8eef8" />
        <House x={80} y={164} lit snow wall="#c9b49a" /><House x={250} y={154} lit snow wall="#b89a7a" /><Tree x={160} y={170} c="#2f5a4a" /><Tree x={320} y={162} c="#2f5a4a" />
      </Layer>
      <Layer dur={7}><Poles color="#2a2a40" wire="#2a2a40" /><path d="M0 236 Q200 222 400 236 V260 H0Z" fill="#ffffff" /></Layer>
      <Snow />
    </div>
  );
}

function Scene6() {
  const books = ['#c9442a', '#e8b04a', '#4f8a6a', '#5a6ab0', '#d9542b', '#8a5a7a'];
  return (
    <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 50% 70%,#7a4a24,#2a1a13 70%)' }}>
      <Static>
        {[30, 130, 230, 330].map((x) => <rect key={x} x={x} y="20" width="70" height="160" rx="6" fill="#3a2418" />)}
        {[30, 130, 230, 330].flatMap((x) => [50, 100, 150].map((y) => (
          <g key={`${x}-${y}`}>{[0, 1, 2, 3, 4, 5].map((b) => <rect key={b} x={x + 5 + b * 10} y={y - 24 + (b % 2) * 4} width="8" height={24 - (b % 2) * 4} rx="1.5" fill={books[b]} />)}<rect x={x} y={y} width="70" height="4" fill="#5a3a28" /></g>
        )))}
        <rect x="0" y="210" width="400" height="50" fill="#4a3024" />
        <rect x="190" y="160" width="20" height="50" rx="4" fill="#fff3dc" />
      </Static>
      <div className="rmt-flicker absolute bottom-[19%] left-1/2 h-7 w-4" style={{ borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: 'radial-gradient(#fff6c8,#ffb347)', boxShadow: '0 0 50px 25px #ffb34766' }} />
    </div>
  );
}

export const SCENES = [Scene0, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6];
