import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../lib/i18n';
import { vibrate } from '../lib/haptics';
import { playTone } from '../lib/uiSounds';
import { THINGS_OF_YEARS, type ChallengeId } from '../lib/challenges';

// The eight games of the challenges (lib/challenges.ts). Each starts right
// away and calls onDone once with its value, in the unit the list there shows.

type Game = React.FC<{ onDone: (value: number) => void }>;

const shuffle = <T,>(list: readonly T[]): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const good = () => { playTone(784, 0.14); vibrate(12); };
const bad = () => { playTone(140, 0.25, 'sawtooth', 0.06); vibrate([40, 30, 40]); };
const isKey = (e: React.KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

/** Timers that end with the game. */
function useLater() {
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  return (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
}
/** Calls back on every frame with the milliseconds since the start. */
function useFrame(fn: (ms: number) => void, on = true) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return;
    const t0 = performance.now();
    let raf = requestAnimationFrame(function step(t) {
      raf = requestAnimationFrame(step);
      ref.current(Math.max(0, t - t0));
    });
    return () => cancelAnimationFrame(raf);
  }, [on]);
}

const TAPE_MS = 8000;
const Tape: Game = ({ onDone }) => {
  const [n, setN] = useState(0);
  const count = useRef(0);
  const bar = useRef<HTMLSpanElement>(null);
  const over = useRef(false);
  useFrame((ms) => {
    if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0, 1 - ms / TAPE_MS)})`;
    if (ms < TAPE_MS || over.current) return;
    over.current = true;
    onDone(Math.min(200, count.current));
  });
  const turn = () => {
    if (over.current) return;
    setN(++count.current);
    playTone(300 + Math.min(500, count.current * 8), 0.04, 'square', 0.025);
    vibrate(4);
  };
  const loose = Math.max(0, 1 - n / 60);
  return (
    <button type="button" className="rm-chg-tape" onPointerDown={turn} onKeyDown={(e) => isKey(e) && !e.repeat && turn()} aria-label={tr('Wind the tape', 'Band aufwickeln')}>
      <span className="rm-chg-time"><span ref={bar} /></span>
      <b className="rm-chg-big">{n}</b>
      <svg viewBox="0 0 300 250" aria-hidden="true">
        <path d="M95 168 C 40 230, 120 250, 130 205 S 190 190, 180 232 S 250 245, 205 168" fill="none" stroke="#8a5a38" strokeWidth="6" strokeLinecap="round" pathLength="1" strokeDasharray={`${loose} 2`} />
        <rect x="20" y="10" width="260" height="164" rx="14" fill="#241a3d" stroke="var(--cc)" strokeWidth="4" />
        <rect x="42" y="28" width="216" height="92" rx="8" fill="#f3e6c8" />
        <text x="150" y="50" textAnchor="middle" fontSize="17" fontWeight="800" fill="#3b2412">MIXTAPE</text>
        <rect x="70" y="60" width="160" height="48" rx="24" fill="#1a1228" />
        {[98, 202].map((x) => (
          <g key={x} transform={`rotate(${n * 47} ${x} 84)`} className="rm-chg-reel">
            <circle cx={x} cy="84" r="19" fill="#fff" />
            {[0, 60, 120].map((a) => <rect key={a} x={x - 3} y="68" width="6" height="32" fill="#1a1228" transform={`rotate(${a} ${x} 84)`} />)}
          </g>
        ))}
        <path d="M80 174 L95 140 H205 L220 174 Z" fill="#3a2b5e" />
      </svg>
      <span className="rm-chg-hint">{tr('Tap, tap, tap!', 'Tippen, tippen, tippen!')}</span>
    </button>
  );
};

const START_DIGITS = 4;
const MAX_DIGITS = 20;
const Dial: Game = ({ onDone }) => {
  const [num, setNum] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [mode, setMode] = useState<'look' | 'dial' | 'right' | 'wrong'>('look');
  const later = useLater();
  const ask = (len: number) => {
    setNum(Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join(''));
    setTyped('');
    setMode('look');
    later(() => setMode('dial'), 700 + len * 420);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => ask(START_DIGITS), []);
  const press = (d: string) => {
    if (mode !== 'dial' || !num) return;
    playTone(500 + Number(d) * 55, 0.12, 'sine');
    vibrate(8);
    const now = typed + d;
    setTyped(now);
    if (!num.startsWith(now)) {
      setMode('wrong');
      bad();
      return later(() => onDone(num.length === START_DIGITS ? 0 : num.length - 1), 1700);
    }
    if (now !== num) return;
    setMode('right');
    later(good, 120);
    later(() => (num.length >= MAX_DIGITS ? onDone(num.length) : ask(num.length + 1)), 800);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => /^\d$/.test(e.key) && press(e.key);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  const text = mode === 'look' || mode === 'wrong' ? num : typed.padEnd(num?.length ?? 0, '·');
  return (
    <>
      <p className="rm-chg-hint" aria-live="polite">
        {mode === 'look' ? tr('Remember it …', 'Merken …') : mode === 'dial' ? tr('Now dial!', 'Jetzt wählen!') : mode === 'right' ? tr('Right! One more digit.', 'Richtig! Eine Ziffer mehr.') : tr('Wrong number. It was:', 'Verwählt. Richtig war:')}
      </p>
      <p className={`rm-chg-display is-${mode}`}>{text}</p>
      <div className="rm-chg-keys">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
          <button key={d} type="button" disabled={mode !== 'dial'} onPointerDown={() => press(d)} onClick={(e) => e.detail === 0 && press(d)}>{d}</button>
        ))}
      </div>
    </>
  );
};

/** Things from different years, at least two apart. */
function pickThings(n: number) {
  const out: (typeof THINGS_OF_YEARS)[number][] = [];
  for (const t of shuffle(THINGS_OF_YEARS)) if (out.length < n && out.every((o) => Math.abs(o[0] - t[0]) > 1)) out.push(t);
  return out;
}
const Sort: Game = ({ onDone }) => {
  const things = useMemo(() => pickThings(6), []);
  const order = useMemo(() => [...things].sort((a, b) => a[0] - b[0]), [things]);
  const [n, setN] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const clock = useRef<HTMLElement>(null);
  const time = useRef(0);
  const penalty = useRef(0);
  const later = useLater();
  useFrame((ms) => {
    time.current = ms + penalty.current;
    if (clock.current) clock.current.textContent = (time.current / 1000).toFixed(1);
  }, n < 6);
  const tap = (year: number) => {
    if (n >= 6) return;
    if (order[n][0] !== year) {
      penalty.current += 3000;
      setWrong(year);
      later(() => setWrong(null), 450);
      return bad();
    }
    good();
    setN(n + 1);
    if (n === 5) {
      const value = Math.min(9999, time.current / 100);
      later(() => onDone(value), 1300);
    }
  };
  return (
    <>
      <p className="rm-chg-clock"><b ref={clock}>0.0</b> s</p>
      <p className="rm-chg-hint">{tr('Oldest first', 'Das Älteste zuerst')}</p>
      <div className="rm-chg-list">
        {things.map(([year, en, de]) => {
          const at = order.findIndex((o) => o[0] === year);
          return (
            <button key={year} type="button" disabled={at < n} className={`${at < n ? 'is-right' : ''}${wrong === year ? ' is-wrong' : ''}`} onClick={() => tap(year)}>
              {tr(en, de)}{at < n && <b>{year}</b>}
            </button>
          );
        })}
      </div>
    </>
  );
};

const ZAPS = 3;
const Zap: Game = ({ onDone }) => {
  const [round, setRound] = useState(0);
  const [mode, setMode] = useState<'snow' | 'on' | 'hit' | 'early'>('snow');
  const [last, setLast] = useState(0);
  const total = useRef(0);
  const at = useRef(0);
  const later = useLater();
  const timer = useRef(0);
  useEffect(() => {
    if (round >= ZAPS) return onDone(total.current / ZAPS);
    setMode('snow');
    timer.current = window.setTimeout(() => {
      setMode('on');
      at.current = performance.now();
      // Counted from the moment the picture is on the screen.
      requestAnimationFrame(() => { at.current = performance.now(); });
      timer.current = window.setTimeout(() => count(1000, 'early'), 1500);
    }, 1200 + Math.random() * 2600);
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round]);
  const count = (ms: number, to: 'hit' | 'early') => {
    window.clearTimeout(timer.current);
    total.current += Math.max(100, Math.min(1000, ms));
    setLast(Math.round(ms));
    setMode(to);
    if (to === 'hit') good();
    else bad();
    later(() => setRound((r) => r + 1), 1100);
  };
  const tap = () => {
    if (mode === 'snow') count(1000, 'early');
    else if (mode === 'on') count(performance.now() - at.current, 'hit');
  };
  return (
    <>
      <p className="rm-chg-hint">{tr('Round', 'Runde')} {Math.min(ZAPS, round + 1)}/{ZAPS}</p>
      <button type="button" className={`rm-chg-tv is-${mode}`} onPointerDown={tap} onKeyDown={(e) => isKey(e) && !e.repeat && tap()} aria-live="polite">
        <span>
          {mode === 'snow' ? tr('Wait …', 'Warten …') : mode === 'on' ? tr('NOW!', 'JETZT!') : mode === 'hit' ? `${last} ms` : tr('Missed: 1000 ms', 'Daneben: 1000 ms')}
        </span>
      </button>
    </>
  );
};

const TARGET = 88;
const TOP = 176;
const Mph: Game = ({ onDone }) => {
  const [tries, setTries] = useState<number[]>([]);
  const [held, setHeld] = useState(false);
  const mph = useRef(0);
  const pull = useRef(2.4);
  const needle = useRef<SVGGElement>(null);
  const text = useRef<SVGTextElement>(null);
  const later = useLater();
  const resting = useRef(false);
  const draw = (v: number) => {
    mph.current = v;
    needle.current?.setAttribute('transform', `rotate(${-120 + (v / TOP) * 240} 130 130)`);
    if (text.current) text.current.textContent = v.toFixed(1);
  };
  useFrame((ms) => {
    draw(Math.min(TOP, TARGET * Math.pow(ms / 1000 / pull.current, 1.5)));
    if (mph.current >= TOP) release();
  }, held);
  const press = () => {
    if (held || resting.current || tries.length >= 3) return;
    // Every run pulls away a little differently.
    pull.current = 1.9 + Math.random() * 1.4;
    draw(0);
    setHeld(true);
    playTone(70, 0.6, 'sawtooth', 0.07);
    vibrate(30);
  };
  const release = () => {
    if (!held || resting.current) return;
    resting.current = true;
    setHeld(false);
    const off = Math.round(Math.abs(mph.current - TARGET) * 10);
    const all = [...tries, off];
    setTries(all);
    if (off <= 20) good();
    else bad();
    later(() => {
      resting.current = false;
      if (all.length >= 3) onDone(all.reduce((a, b) => a + b, 0));
      else draw(0);
    }, 1300);
  };
  const mark = (v: number, r: number): [number, number] => {
    const a = ((-120 + (v / TOP) * 240 - 90) * Math.PI) / 180;
    return [130 + Math.cos(a) * r, 130 + Math.sin(a) * r];
  };
  return (
    <>
      <svg viewBox="0 0 260 230" className="rm-chg-dial" aria-hidden="true">
        <circle cx="130" cy="130" r="98" fill="#0c0918" stroke="var(--cc)" strokeWidth="4" />
        {Array.from({ length: 9 }, (_, i) => i * 22).map((v) => {
          const [x1, y1] = mark(v, 90);
          const [x2, y2] = mark(v, v === TARGET ? 70 : 80);
          return <line key={v} x1={x1} y1={y1} x2={x2} y2={y2} stroke={v === TARGET ? '#39ff88' : '#fff'} strokeWidth={v === TARGET ? 7 : 3} />;
        })}
        <text x="130" y="82" textAnchor="middle" fontSize="19" fontWeight="900" fill="#39ff88">88</text>
        <g ref={needle} transform="rotate(-120 130 130)"><line x1="130" y1="138" x2="130" y2="52" stroke="#ff4b3e" strokeWidth="5" strokeLinecap="round" /></g>
        <circle cx="130" cy="130" r="9" fill="#ff4b3e" />
        <text ref={text} x="130" y="186" textAnchor="middle" fontSize="32" fontWeight="900" fill="#fff">0.0</text>
        <text x="130" y="206" textAnchor="middle" fontSize="14" fontWeight="700" fill="#cfc6f5">MPH</text>
      </svg>
      <p className="rm-chg-tries">
        {[0, 1, 2].map((i) => <span key={i}>{tries[i] === undefined ? '–' : (tries[i] / 10).toFixed(1)}</span>)}
      </p>
      <button
        type="button"
        className={`rm-chg-gas${held ? ' is-held' : ''}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); press(); }}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => isKey(e) && !e.repeat && press()}
        onKeyUp={(e) => isKey(e) && release()}
      >
        {held ? tr('Let go at 88!', 'Bei 88 loslassen!') : tr('Hold the gas', 'Gas halten')}
      </button>
    </>
  );
};

const Train: Game = ({ onDone }) => {
  const [stops, setStops] = useState(0);
  const [mode, setMode] = useState<'ride' | 'stop' | 'miss'>('ride');
  const spot = useRef(0);
  const engine = useRef<HTMLSpanElement>(null);
  const x = useRef(0);
  const later = useLater();
  // Where the platform is (percent of the track), how wide, and how long the ride takes.
  const { mid, half, ms } = useMemo(() => ({
    mid: 42 + Math.random() * 42,
    half: Math.max(4.5, 11 - stops * 0.65),
    ms: Math.max(850, 2600 * Math.pow(0.9, stops)),
  }), [stops]);
  useFrame((t) => {
    x.current = (t / ms) * 100;
    if (engine.current) engine.current.style.left = `${x.current}%`;
    if (x.current >= 100) end(false);
  }, mode === 'ride');
  const end = (hit: boolean) => {
    if (mode !== 'ride' || spot.current === stops + 1) return;
    spot.current = stops + 1;
    setMode(hit ? 'stop' : 'miss');
    if (!hit) {
      bad();
      return later(() => onDone(Math.min(99, stops)), 1300);
    }
    playTone(622, 0.35, 'square', 0.04);
    playTone(740, 0.35, 'square', 0.04);
    vibrate(20);
    later(() => {
      setStops(stops + 1);
      setMode('ride');
    }, 750);
  };
  const brake = () => end(Math.abs(x.current - mid) <= half);
  return (
    <button type="button" className="rm-chg-rail" onPointerDown={brake} onKeyDown={(e) => isKey(e) && !e.repeat && brake()}>
      <b className="rm-chg-big">{stops + (mode === 'stop' ? 1 : 0)}</b>
      <span className="rm-chg-track" aria-hidden="true">
        <span className={`rm-chg-platform is-${mode}`} style={{ left: `${mid - half}%`, width: `${half * 2}%` }} />
        <span ref={engine} className="rm-chg-engine">🚂</span>
      </span>
      <span className="rm-chg-hint" aria-live="polite">{mode === 'ride' ? tr('Tap to brake!', 'Tippen zum Bremsen!') : mode === 'stop' ? tr('Perfect stop!', 'Sauber gehalten!') : tr('Missed the platform', 'Am Bahnsteig vorbei')}</span>
    </button>
  );
};

const YEARS_MS = 30_000;
const Years: Game = ({ onDone }) => {
  const other = (year: number) => {
    const list = THINGS_OF_YEARS.filter((t) => t[0] !== year && !seen.current.slice(-12).includes(t[0]));
    const t = list[Math.floor(Math.random() * list.length)];
    seen.current.push(t[0]);
    return t;
  };
  const seen = useRef<number[]>([]);
  const [[a, b], setPair] = useState(() => {
    const first = other(0);
    return [first, other(first[0])];
  });
  const [score, setScore] = useState(0);
  const [mark, setMark] = useState<'right' | 'wrong' | null>(null);
  const count = useRef(0);
  const lost = useRef(0);
  const over = useRef(false);
  const bar = useRef<HTMLSpanElement>(null);
  const later = useLater();
  useFrame((ms) => {
    const left = YEARS_MS - ms - lost.current;
    if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0, left / YEARS_MS)})`;
    if (left > 0 || over.current) return;
    over.current = true;
    onDone(count.current);
  });
  const answer = (laterThan: boolean) => {
    if (mark || over.current) return;
    const right = b[0] > a[0] === laterThan;
    if (right) {
      setScore(++count.current);
      good();
    } else {
      lost.current += 3000;
      bad();
    }
    setMark(right ? 'right' : 'wrong');
    later(() => {
      setPair([b, other(b[0])]);
      setMark(null);
    }, 480);
  };
  return (
    <>
      <span className="rm-chg-time"><span ref={bar} /></span>
      <b className="rm-chg-big">{score}</b>
      <div className="rm-chg-card"><small>{a[0]}</small>{tr(a[1], a[2])}</div>
      <div className={`rm-chg-card is-asked${mark ? ` is-${mark}` : ''}`} aria-live="polite"><small>{mark ? b[0] : '????'}</small>{tr(b[1], b[2])}</div>
      <div className="rm-chg-two">
        <button type="button" onClick={() => answer(false)}>{tr('Earlier', 'Früher')}</button>
        <button type="button" onClick={() => answer(true)}>{tr('Later', 'Später')}</button>
      </div>
    </>
  );
};

const FACES: [string, string][] = [
  ['📼', tr('Cassette', 'Kassette')], ['🕹️', 'Joystick'], ['📺', tr('TV', 'Fernseher')], ['💾', tr('Floppy disk', 'Diskette')],
  ['📟', 'Pager'], ['🎸', tr('Guitar', 'Gitarre')], ['🛹', 'Skateboard'], ['🍭', tr('Lollipop', 'Lolli')], ['📷', tr('Camera', 'Kamera')], ['🪩', tr('Disco ball', 'Discokugel')],
];
const Pairs: Game = ({ onDone }) => {
  const cards = useMemo(() => {
    const six = shuffle(FACES).slice(0, 6);
    return shuffle([...six, ...six]);
  }, []);
  const [up, setUp] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const clock = useRef<HTMLElement>(null);
  const time = useRef(0);
  const later = useLater();
  useFrame((ms) => {
    time.current = ms;
    if (clock.current) clock.current.textContent = (ms / 1000).toFixed(1);
  }, found.length < 6);
  const turn = (i: number) => {
    if (up.length >= 2 || up.includes(i) || found.includes(cards[i][0])) return;
    playTone(420, 0.06);
    const now = [...up, i];
    setUp(now);
    if (now.length < 2) return;
    if (cards[now[0]][0] !== cards[i][0]) return later(() => setUp([]), 650);
    good();
    setFound([...found, cards[i][0]]);
    setUp([]);
    if (found.length === 5) {
      const value = Math.min(9999, time.current / 100);
      later(() => onDone(value), 700);
    }
  };
  return (
    <>
      <p className="rm-chg-clock"><b ref={clock}>0.0</b> s</p>
      <div className="rm-chg-cards">
        {cards.map(([icon, name], i) => {
          const open = up.includes(i) || found.includes(icon);
          return (
            <button key={i} type="button" className={`${open ? 'is-up' : ''}${found.includes(icon) ? ' is-found' : ''}`} onClick={() => turn(i)} aria-label={open ? name : tr(`Card ${i + 1}`, `Karte ${i + 1}`)}>
              <span aria-hidden="true">{open ? icon : '?'}</span>
            </button>
          );
        })}
      </div>
    </>
  );
};

export const GAMES: Record<ChallengeId, Game> = { tape: Tape, dial: Dial, sort: Sort, zap: Zap, mph: Mph, train: Train, years: Years, pairs: Pairs };
