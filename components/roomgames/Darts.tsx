import React, { useEffect, useRef, useState } from 'react';
import { tr } from '../../lib/i18n';
import { vibrate } from '../../lib/haptics';
import { cheer, noise, tone } from '../../lib/roomGames';
import { clamp, Fx, spotOn, useStill, useTable } from './table';

// 301 down to exactly nothing, three darts a round; a round that goes below
// is void. The finger aims a little above itself so it does not hide the
// spot, and the hand shakes more the longer one holds.

const W = 360;
const H = 520;
const CX = 180;
const CY = 196;
const START = 301;
/** The rings, outside in: double, treble, bull. */
const RING = { double: [138, 148], treble: [86, 96], outer: 15, bull: 7 } as const;
const NUMS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const SLICE = Math.PI / 10;
const LIFT = 92;
const FLY_S = 0.2;

interface Hit { points: number; name: string }
function hitAt(x: number, y: number): Hit {
  const r = Math.hypot(x - CX, y - CY);
  if (r <= RING.bull) return { points: 50, name: 'BULL’S EYE' };
  if (r <= RING.outer) return { points: 25, name: '25' };
  if (r > RING.double[1]) return { points: 0, name: tr('Miss', 'Daneben') };
  const n = NUMS[Math.round((Math.atan2(x - CX, CY - y) + Math.PI * 2) / SLICE) % 20];
  if (r >= RING.double[0]) return { points: n * 2, name: tr(`Double ${n}`, `Doppel ${n}`) };
  if (r >= RING.treble[0] && r <= RING.treble[1]) return { points: n * 3, name: tr(`Triple ${n}`, `Triple ${n}`) };
  return { points: n, name: String(n) };
}

/** Where to aim: what ends the game with this dart, else the treble 20. */
type Aim = { n: number; from: number; to: number; text: string };
function aimFor(rest: number): Aim {
  const at = (n: number, from: number, to: number, text: string): Aim => ({ n, from, to, text });
  if (rest <= 20) return at(rest, RING.treble[1], RING.double[0], String(rest));
  if (rest === 50) return at(0, 0, RING.bull, 'Bull’s Eye');
  if (rest === 25) return at(0, 0, RING.outer, '25');
  if (rest <= 40 && rest % 2 === 0) return at(rest / 2, ...RING.double, tr(`Double ${rest / 2}`, `Doppel ${rest / 2}`));
  if (rest <= 60 && rest % 3 === 0) return at(rest / 3, ...RING.treble, `Triple ${rest / 3}`);
  if (rest < 60) {
    // One dart to a number that a second one can end.
    const n = clamp(rest - 40 > 0 ? rest - 40 : rest - 20, 1, 20);
    return at(n, RING.treble[1], RING.double[0], String(n));
  }
  return at(20, ...RING.treble, 'Triple 20');
}

export const Darts: React.FC<{ onDone: (darts: number) => void }> = ({ onDone }) => {
  const fx = useRef(new Fx());
  const g = useRef({
    rest: START, before: START, thrown: 0, round: [] as (Hit & { x: number; y: number })[],
    aim: null as { x: number; y: number; t: number } | null,
    fly: null as { x: number; y: number; t: number } | null,
    clear: 0, over: false, t: 0,
  });
  const [hud, setHud] = useState({ rest: START, thrown: 0, round: [] as Hit[] });
  const [seen, setSeen] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  const show = () => setHud({ rest: g.current.rest, thrown: g.current.thrown, round: [...g.current.round] });

  const shaky = () => {
    const a = g.current.aim!;
    const wide = 5 + Math.max(0, a.t - 1) * 5;
    const k = Math.min(26, wide);
    const t = g.current.t;
    return { x: a.x + k * (Math.sin(t * 3.1) + 0.5 * Math.sin(t * 7.3 + 1)), y: a.y + k * (Math.cos(t * 2.6 + 0.7) + 0.5 * Math.sin(t * 6.1)) };
  };

  const land = (x: number, y: number) => {
    const s = g.current;
    const hit = hitAt(x, y);
    s.round.push({ ...hit, x, y });
    s.thrown++;
    noise(hit.points ? 260 : 900, 0.07, 0.6, 1.2);
    if (hit.points) tone(150, 70, 0.09, 'triangle', 0.3);
    vibrate(hit.points ? 60 : 20);
    const left = s.rest - hit.points;
    const big = hit.points >= 40;
    fx.current.say(hit.points ? `${hit.name}${big ? '!' : ''}` : hit.name, clamp(x, 90, W - 90), clamp(y - 24, 30, 400), big ? '#ffd23f' : '#fff', big ? 28 : 20);
    if (big) {
      fx.current.burst(x, y, '#ffd23f', 16);
      tone(660, 1320, 0.2, 'square', 0.06);
    }
    if (left < 0) {
      s.rest = s.before;
      s.clear = 1.5;
      fx.current.say(tr('Too much! The round is void', 'Überworfen! Runde zählt nicht'), CX, 430, '#ff6b7b', 20);
      tone(247, 110, 0.5, 'sawtooth', 0.08);
    } else {
      s.rest = left;
      if (left === 0) {
        s.over = true;
        cheer();
        vibrate([40, 40, 100]);
        for (let i = 0; i < 5; i++) fx.current.burst(60 + i * 60, 120 + (i % 2) * 120, ['#ff3ea5', '#ffd23f', '#39ff88', '#29d4ff', '#ff8a1f'][i], 18, 260);
        window.setTimeout(() => done.current(s.thrown), 1500);
      } else if (s.round.length === 3) {
        s.clear = 1.3;
        const sum = s.round.reduce((a, h) => a + h.points, 0);
        fx.current.say(sum === 180 ? '180!!!' : tr(`Round: ${sum}`, `Runde: ${sum}`), CX, 430, sum >= 100 ? '#ffd23f' : '#cdbcff', sum >= 100 ? 40 : 24);
        if (sum >= 100) {
          cheer();
          fx.current.shake = 8;
        }
      }
    }
    show();
  };

  const throwIt = () => {
    const s = g.current;
    if (!s.aim) return;
    const { x, y } = shaky();
    s.aim = null;
    s.fly = { x: x + (Math.random() - 0.5) * 5, y: y + (Math.random() - 0.5) * 5, t: 0 };
    noise(2400, 0.16, 0.12, 0.8, 0.05);
    vibrate(15);
    setSeen(true);
  };
  const ready = () => !g.current.over && !g.current.fly && g.current.clear <= 0;

  const still = useStill(W, H, (c) => {
    const wall = c.createRadialGradient(CX, CY - 40, 60, CX, CY, 420);
    wall.addColorStop(0, '#5a3020');
    wall.addColorStop(1, '#150a1c');
    c.fillStyle = wall;
    c.fillRect(0, 0, W, H);
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.8)';
    c.shadowBlur = 26;
    c.shadowOffsetY = 10;
    c.fillStyle = '#0d0d10';
    c.beginPath();
    c.arc(CX, CY, 176, 0, Math.PI * 2);
    c.fill();
    c.restore();
    const part = (i: number, from: number, to: number, color: string) => {
      const a = (i - 0.5) * SLICE - Math.PI / 2;
      c.beginPath();
      c.arc(CX, CY, to, a, a + SLICE);
      c.arc(CX, CY, from, a + SLICE, a, true);
      c.closePath();
      c.fillStyle = color;
      c.fill();
    };
    NUMS.forEach((n, i) => {
      part(i, 0, RING.double[1], i % 2 ? '#f0e2bd' : '#1b1b1f');
      for (const [a, b] of [RING.treble, RING.double]) part(i, a, b, i % 2 ? '#1f8a45' : '#d02a22');
      const a = i * SLICE - Math.PI / 2;
      c.fillStyle = '#fff';
      c.font = '800 17px Plus Jakarta Sans, system-ui, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(n), CX + Math.cos(a) * 162, CY + Math.sin(a) * 162);
    });
    c.strokeStyle = 'rgba(214, 218, 228, 0.8)';
    c.lineWidth = 1;
    c.beginPath();
    for (let i = 0; i < 20; i++) {
      const a = (i + 0.5) * SLICE;
      c.moveTo(CX + Math.cos(a) * RING.outer, CY + Math.sin(a) * RING.outer);
      c.lineTo(CX + Math.cos(a) * RING.double[1], CY + Math.sin(a) * RING.double[1]);
    }
    for (const r of [...RING.treble, ...RING.double]) {
      c.moveTo(CX + r, CY);
      c.arc(CX, CY, r, 0, Math.PI * 2);
    }
    c.stroke();
    for (const [r, color] of [[RING.outer, '#1f8a45'], [RING.bull, '#d02a22']] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(CX, CY, r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  });

  const dart = (c: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) => {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    c.fillStyle = 'rgba(0, 0, 0, 0.35)';
    c.beginPath();
    c.ellipse(9, 14, 5, 17, -0.5, 0, Math.PI * 2);
    c.fill();
    c.rotate(0.28);
    c.lineCap = 'round';
    for (const [col, w, from, to] of [['#dfe3ec', 2, 0, 12], ['#c98d2b', 6, 10, 28], ['#2a2a30', 3, 28, 38]] as const) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(0, from);
      c.lineTo(0, to);
      c.stroke();
    }
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 32);
    c.lineTo(11, 42);
    c.lineTo(11, 56);
    c.lineTo(0, 50);
    c.lineTo(-11, 56);
    c.lineTo(-11, 42);
    c.fill();
    c.restore();
  };
  const FEATHERS = ['#ff3ea5', '#29d4ff', '#39ff88'];

  const canvas = useTable(W, H, (dt, c, scale) => {
    const s = g.current;
    s.t += dt;
    if (s.aim) s.aim.t += dt;
    if (s.clear > 0) {
      s.clear -= dt;
      if (s.clear <= 0) {
        s.round = [];
        s.before = s.rest;
        show();
      }
    }
    still(c, scale);
    if (!s.over && s.clear <= 0) {
      const a = aimFor(s.rest);
      const i = NUMS.indexOf(a.n);
      const w = (i - 0.5) * SLICE - Math.PI / 2;
      c.globalAlpha = 0.35 + 0.3 * Math.sin(s.t * 5);
      c.fillStyle = '#fff36b';
      c.beginPath();
      if (i < 0) c.arc(CX, CY, a.to, 0, Math.PI * 2);
      else {
        c.arc(CX, CY, a.to, w, w + SLICE);
        c.arc(CX, CY, a.from, w + SLICE, w, true);
      }
      c.fill();
      c.globalAlpha = 1;
    }
    s.round.forEach((h, i) => dart(c, h.x, h.y, 0.9, FEATHERS[i]));
    if (s.aim) {
      const { x, y } = shaky();
      c.strokeStyle = '#fff';
      c.lineWidth = 2;
      c.shadowColor = '#000';
      c.shadowBlur = 4;
      c.beginPath();
      c.arc(x, y, 13, 0, Math.PI * 2);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        c.moveTo(x + dx * 6, y + dy * 6);
        c.lineTo(x + dx * 20, y + dy * 20);
      }
      c.stroke();
      c.shadowBlur = 0;
      dart(c, x + 6, y + 58, 1.9, FEATHERS[s.round.length % 3]);
    }
    if (s.fly) {
      const f = s.fly;
      f.t += dt / FLY_S;
      const k = Math.min(1, f.t);
      dart(c, f.x + 6 * (1 - k), f.y + 58 * (1 - k) - Math.sin(k * Math.PI) * 26, 1.9 - k, FEATHERS[s.round.length % 3]);
      if (f.t >= 1) {
        s.fly = null;
        land(f.x, f.y);
      }
    }
  }, fx);

  useEffect(() => {
    const area = canvas.current!.parentElement!;
    let finger: number | null = null;
    const at = (e: PointerEvent) => {
      const p = spotOn(e, canvas.current!, W, H);
      return { x: clamp(p.x, 0, W), y: clamp(p.y - (e.pointerType === 'mouse' ? 0 : LIFT), 0, H - 60) };
    };
    const down = (e: PointerEvent) => {
      e.preventDefault();
      if (finger !== null || !ready()) return;
      finger = e.pointerId;
      g.current.aim = { ...at(e), t: 0 };
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId === finger && g.current.aim) Object.assign(g.current.aim, at(e));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      finger = null;
      if (e.type === 'pointerup') throwIt();
      else g.current.aim = null;
    };
    const key = (e: KeyboardEvent) => {
      const way = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
      if (!way && e.key !== ' ') return;
      e.preventDefault();
      const s = g.current;
      if (!s.aim) {
        if (ready()) s.aim = { x: CX, y: CY, t: 0 };
      } else if (way) {
        s.aim.x = clamp(s.aim.x + way[0], 0, W);
        s.aim.y = clamp(s.aim.y + way[1], 0, H - 60);
      } else if (!e.repeat) throwIt();
    };
    area.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    return () => {
      area.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div className="rm-rg-hud" role="status">
        <b className="rm-rg-dmd">{hud.rest}</b>
        <span>{tr(`${hud.thrown} darts`, `${hud.thrown} Pfeile`)}</span>
        <span>{[0, 1, 2].map((i) => hud.round[i]?.points ?? '–').join(' · ')}</span>
      </div>
      {hud.rest > 0 && <p className="rm-rg-aim">{tr('Aim for:', 'Ziel auf:')} <b>{aimFor(hud.rest).text}</b></p>}
      <div className="rm-rg-table">
        <canvas ref={canvas} role="img" aria-label={tr('Dartboard', 'Dartscheibe')} />
        {!seen && <p className="rm-rg-tip">{tr('Finger down, aim, let go', 'Finger auflegen, zielen, loslassen')}</p>}
      </div>
    </>
  );
};
