import React, { useEffect, useRef, useState } from 'react';
import { tr } from '../../lib/i18n';
import { vibrate } from '../../lib/haptics';
import { fanfare, noise, tone } from '../../lib/roomGames';
import { clamp, Fx, useStill, useTable } from './table';

// The pinball table: three bumpers, two slingshots, the letters of RETRO on
// top and a lane with a plunger. All letters lit: the points count more, and
// one more ball comes.

const W = 360;
const H = 640;
const R = 8;
const GRAVITY = 640;
const MAX = 1080;
const SUB = 10;
const BALLS = 3;
const SAVE_S = 9;
/** Pulled back this long, the plunger is at its strongest. */
const PULL_S = 0.9;

type P = [number, number];
type Seg = [number, number, number, number];

const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n: number): Seg[] =>
  Array.from({ length: n }, (_, i) => {
    const at = (k: number): P => {
      const a = from + ((to - from) * k) / n;
      return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    };
    return [...at(i), ...at(i + 1)] as Seg;
  });
const WALLS: Seg[] = [
  ...arc(180, 116, 168, 98, Math.PI, Math.PI * 2, 28),
  [12, 116, 12, 470],
  [12, 470, 104, 552],
  [348, 116, 348, 640],
  [328, 158, 328, 470],
  [328, 470, 236, 552],
  [328, 470, 328, 640],
];
/** Shut once the ball has left the lane. */
const GATE: Seg = [328, 158, 348, 122];
const SLINGS: { tri: [P, P, P]; hit: Seg; out: P }[] = [
  { tri: [[54, 410], [54, 466], [94, 502]], hit: [54, 410, 94, 502], out: [0.92, -0.4] },
  { tri: [[286, 410], [286, 466], [246, 502]], hit: [286, 410, 246, 502], out: [-0.92, -0.4] },
];
const BUMPERS = [
  { x: 108, y: 196, r: 25, color: '#ff3ea5' },
  { x: 232, y: 196, r: 25, color: '#29d4ff' },
  { x: 170, y: 276, r: 25, color: '#ffd23f' },
];
/** Little targets on the side walls. */
const TARGETS = [{ x: 16, y: 330 }, { x: 324, y: 330 }];
const LETTERS = 'RETRO'.split('').map((c, i) => ({ c, x: 82 + i * 44, y: 122 - Math.abs(i - 2) * -6 }));
const FLIP = 53;
const FLIP_R = 7;
const FLIP_SPEED = 17;
const deg = (d: number) => (d * Math.PI) / 180;

interface Ball { x: number; y: number; vx: number; vy: number; lane: boolean; calm: number; tail: P[] }
const inLane = (): Ball => ({ x: 338, y: 596, vx: 0, vy: 0, lane: true, calm: 0, tail: [] });

function near(x: number, y: number, [ax, ay, bx, by]: Seg): P {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return [ax + t * dx, ay + t * dy];
}

/** Out of a round thing and off it; ux/uy: how the thing itself moves there. */
function bounce(b: Ball, q: P, r: number, spring: number, ux = 0, uy = 0): boolean {
  const dx = b.x - q[0];
  const dy = b.y - q[1];
  const d = Math.hypot(dx, dy);
  if (d >= r || d === 0) return false;
  const nx = dx / d;
  const ny = dy / d;
  b.x += nx * (r - d);
  b.y += ny * (r - d);
  const vn = (b.vx - ux) * nx + (b.vy - uy) * ny;
  if (vn < 0) {
    b.vx -= (1 + spring) * vn * nx;
    b.vy -= (1 + spring) * vn * ny;
  }
  return true;
}

export const Flipper: React.FC<{ onDone: (score: number) => void }> = ({ onDone }) => {
  const fx = useRef(new Fx());
  const g = useRef({
    balls: [inLane()] as Ball[],
    left: BALLS,
    score: 0,
    times: 1,
    lit: LETTERS.map(() => false),
    glow: [0, 0, 0],
    sling: [0, 0],
    target: [0, 0],
    safe: 0,
    pull: -1,
    over: false,
    flips: [
      { x: 104, y: 552, rest: deg(28), up: deg(-28), a: deg(28), w: 0, on: false },
      { x: 236, y: 552, rest: deg(152), up: deg(208), a: deg(152), w: 0, on: false },
    ],
  });
  const [hud, setHud] = useState({ score: 0, left: BALLS, times: 1, waiting: true });
  const done = useRef(onDone);
  done.current = onDone;

  const add = (points: number, x: number, y: number, color: string) => {
    const s = g.current;
    s.score += points * s.times;
    fx.current.say(`${points * s.times}`, x, y - 14, color, 15);
  };

  const step = (dt: number) => {
    const s = g.current;
    const h = dt / SUB;
    if (s.pull >= 0) s.pull = Math.min(PULL_S, s.pull + dt);
    if (s.balls.some((b) => !b.lane)) s.safe = Math.max(0, s.safe - dt);
    for (let k = 0; k < SUB; k++) {
      for (const f of s.flips) {
        const d = (f.on ? f.up : f.rest) - f.a;
        const m = Math.sign(d) * Math.min(Math.abs(d), FLIP_SPEED * h);
        f.a += m;
        f.w = m / h;
      }
      for (const b of s.balls) {
        b.vy += GRAVITY * h;
        b.x += b.vx * h;
        b.y += b.vy * h;
        if (b.lane) {
          if (b.y > 596) {
            b.y = 596;
            b.vy = 0;
          }
          if (b.x < 316) b.lane = false;
        }
        for (const w of WALLS) bounce(b, near(b.x, b.y, w), R, 0.42);
        if (!b.lane) bounce(b, near(b.x, b.y, GATE), R, 0.42);
        BUMPERS.forEach((p, i) => {
          if (!bounce(b, [p.x, p.y], R + p.r, 0.7)) return;
          const nx = (b.x - p.x) / (R + p.r);
          const ny = (b.y - p.y) / (R + p.r);
          b.vx += nx * 210;
          b.vy += ny * 210;
          if (s.glow[i] > 0.12) return;
          s.glow[i] = 0.3;
          add(100, p.x, p.y, p.color);
          fx.current.burst(b.x, b.y, p.color, 9);
          tone([660, 784, 988][i], [990, 1176, 1480][i], 0.14, 'square', 0.06);
          vibrate(10);
        });
        SLINGS.forEach((p, i) => {
          for (let n = 0; n < 3; n++) {
            const [a, c] = [p.tri[n], p.tri[(n + 1) % 3]];
            if (n !== 2) bounce(b, near(b.x, b.y, [...a, ...c]), R, 0.35);
          }
          if (bounce(b, near(b.x, b.y, p.hit), R, 0.4) && s.sling[i] <= 0) {
            s.sling[i] = 0.2;
            b.vx += p.out[0] * 260;
            b.vy += p.out[1] * 260;
            add(20, b.x, b.y, '#39ff88');
            noise(1500, 0.05, 0.3);
            tone(330, 495, 0.08, 'square', 0.05);
          }
        });
        TARGETS.forEach((p, i) => {
          if (Math.abs(b.x - p.x) < R + 6 && Math.abs(b.y - p.y) < 22 && s.target[i] <= 0) {
            s.target[i] = 0.6;
            b.vx = (i ? -1 : 1) * Math.max(200, Math.abs(b.vx));
            add(500, p.x + (i ? -30 : 30), p.y, '#ffb347');
            fx.current.burst(p.x, p.y, '#ffb347', 14);
            tone(880, 1760, 0.18, 'sawtooth', 0.05);
          }
        });
        if (!b.lane)
          LETTERS.forEach((l, i) => {
            if (s.lit[i] || Math.hypot(b.x - l.x, b.y - l.y) > 21) return;
            s.lit[i] = true;
            add(250, l.x, l.y, '#ffd23f');
            tone(587 + i * 90, 880 + i * 90, 0.16, 'triangle', 0.12);
          });
        for (const f of s.flips) {
          const q = near(b.x, b.y, [f.x, f.y, f.x + Math.cos(f.a) * FLIP, f.y + Math.sin(f.a) * FLIP]);
          bounce(b, q, R + FLIP_R, 0.3, -f.w * (q[1] - f.y), f.w * (q[0] - f.x));
        }
        const v = Math.hypot(b.vx, b.vy);
        if (v > MAX) {
          b.vx *= MAX / v;
          b.vy *= MAX / v;
        }
      }
    }
    for (const b of s.balls) {
      b.tail = [...b.tail.slice(-9), [b.x, b.y]];
      // Come to rest somewhere it should not: a nudge.
      b.calm = !b.lane && Math.hypot(b.vx, b.vy) < 14 ? b.calm + dt : 0;
      if (b.calm > 1.6 && !s.flips.some((f) => f.on)) {
        b.vx += (Math.random() - 0.5) * 220;
        b.vy -= 160;
        b.calm = 0;
      }
    }
    if (s.lit.every(Boolean)) {
      s.lit = LETTERS.map(() => false);
      s.times = Math.min(5, s.times + 1);
      add(2000, 180, 150, '#fff');
      fx.current.say(tr('EXTRA BALL!', 'EXTRAKUGEL!'), 180, 330, '#ffd23f', 34);
      fx.current.shake = 8;
      LETTERS.forEach((l) => fx.current.burst(l.x, l.y, '#ffd23f', 8));
      fanfare();
      vibrate([30, 40, 60]);
      if (s.balls.length < 3) s.balls.push({ ...inLane(), lane: false, x: 180, y: 40, vx: (Math.random() - 0.5) * 200 });
    }
    const lost = s.balls.filter((b) => b.y > H + 20);
    if (lost.length) {
      s.balls = s.balls.filter((b) => b.y <= H + 20);
      if (!s.balls.length) {
        if (s.safe > 0) {
          fx.current.say(tr('BALL SAVED', 'KUGEL GERETTET'), 180, 400, '#39ff88', 26);
          tone(440, 880, 0.25, 'triangle', 0.12);
          s.balls = [inLane()];
        } else {
          s.left -= 1;
          tone(392, 98, 0.7, 'sawtooth', 0.07);
          vibrate(80);
          if (s.left > 0) {
            s.balls = [inLane()];
            s.times = 1;
          } else {
            s.over = true;
            window.setTimeout(() => done.current(s.score), 900);
          }
        }
      }
    }
    const fade = (a: number[]) => a.map((v) => Math.max(0, v - dt));
    s.glow = fade(s.glow);
    s.sling = fade(s.sling);
    s.target = fade(s.target);
    const waiting = waits();
    setHud((o) => (o.score === s.score && o.left === s.left && o.times === s.times && o.waiting === waiting ? o : { score: s.score, left: s.left, times: s.times, waiting }));
  };

  const waits = () => g.current.balls.some((b) => b.lane && b.y > 560 && Math.abs(b.vy) < 60);

  const still = useStill(W, H, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1b0b45');
    sky.addColorStop(0.55, '#5a1470');
    sky.addColorStop(0.72, '#d0246f');
    sky.addColorStop(0.721, '#12062f');
    sky.addColorStop(1, '#0a0320');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);
    const sun = c.createLinearGradient(0, 300, 0, 462);
    sun.addColorStop(0, '#ffe27a');
    sun.addColorStop(1, '#ff3ea5');
    c.save();
    c.beginPath();
    c.rect(0, 0, W, 461);
    for (let i = 0; i < 7; i++) c.rect(0, 380 + i * 13, W, 2 + i * 0.9);
    c.clip('evenodd');
    c.fillStyle = sun;
    c.globalAlpha = 0.75;
    c.beginPath();
    c.arc(170, 400, 92, 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.strokeStyle = 'rgba(41, 212, 255, 0.4)';
    c.lineWidth = 1;
    c.beginPath();
    for (let i = -12; i <= 12; i++) {
      c.moveTo(170 + i * 14, 461);
      c.lineTo(170 + i * 62, H);
    }
    for (let i = 0; i < 8; i++) {
      const y = 461 + 179 * (i / 8) ** 1.7;
      c.moveTo(0, y);
      c.lineTo(W, y);
    }
    c.stroke();
    // Outside the table.
    c.fillStyle = '#07031a';
    c.beginPath();
    c.rect(0, 0, W, H);
    c.moveTo(12, H);
    c.lineTo(12, 116);
    c.ellipse(180, 116, 168, 98, 0, Math.PI, Math.PI * 2);
    c.lineTo(348, H);
    c.closePath();
    c.fill('evenodd');
    for (const pts of [[[12, 470], [104, 552], [104, H], [12, H]], [[328, 470], [236, 552], [236, H], [328, H]]] as P[][]) {
      c.beginPath();
      pts.forEach((p) => c.lineTo(...p));
      c.fill();
    }
    c.lineCap = 'round';
    for (const [color, width, blur] of [['#ff3ea5', 6, 18], ['#ffd9ee', 2, 0]] as const) {
      c.strokeStyle = color;
      c.shadowColor = color;
      c.shadowBlur = blur;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(104, 552);
      c.lineTo(12, 470);
      c.lineTo(12, 116);
      c.ellipse(180, 116, 168, 98, 0, Math.PI, Math.PI * 2);
      c.lineTo(348, H);
      c.moveTo(236, 552);
      c.lineTo(328, 470);
      c.moveTo(328, H);
      c.lineTo(328, 158);
      c.stroke();
    }
  });

  const draw = (c: CanvasRenderingContext2D, scale: number) => {
    const s = g.current;
    still(c, scale);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    LETTERS.forEach((l, i) => {
      c.beginPath();
      c.arc(l.x, l.y, 16, 0, Math.PI * 2);
      c.fillStyle = s.lit[i] ? '#ffd23f' : 'rgba(20, 8, 50, 0.75)';
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = '#ffd23f';
      c.stroke();
      c.font = '900 17px Epilogue, system-ui, sans-serif';
      c.fillStyle = s.lit[i] ? '#2a1040' : '#ffe9a8';
      c.fillText(l.c, l.x, l.y + 1);
    });
    SLINGS.forEach((p, i) => {
      c.beginPath();
      p.tri.forEach((q) => c.lineTo(...q));
      c.closePath();
      c.fillStyle = s.sling[i] > 0 ? '#eafff2' : '#0e5a38';
      c.fill();
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.strokeStyle = '#39ff88';
      c.stroke();
    });
    TARGETS.forEach((p, i) => {
      c.fillStyle = s.target[i] > 0 ? '#fff' : '#ffb347';
      c.beginPath();
      c.roundRect(p.x - 5, p.y - 18, 10, 36, 4);
      c.fill();
    });
    BUMPERS.forEach((p, i) => {
      const hot = s.glow[i] / 0.3;
      const r = p.r + hot * 4;
      const halo = c.createRadialGradient(p.x, p.y, r * 0.6, p.x, p.y, r * 1.9);
      halo.addColorStop(0, p.color);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.globalAlpha = 0.35 + hot * 0.6;
      c.fillStyle = halo;
      c.beginPath();
      c.arc(p.x, p.y, r * 1.9, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;
      c.fillStyle = '#f7f2ff';
      c.beginPath();
      c.arc(p.x, p.y, r, 0, Math.PI * 2);
      c.fill();
      const cap = c.createRadialGradient(p.x - 7, p.y - 8, 2, p.x, p.y, r * 0.8);
      cap.addColorStop(0, '#fff');
      cap.addColorStop(0.35, p.color);
      cap.addColorStop(1, hot > 0.2 ? '#fff' : p.color);
      c.fillStyle = cap;
      c.beginPath();
      c.arc(p.x, p.y, r * 0.76, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#1d0c3c';
      c.font = '900 14px Epilogue, system-ui, sans-serif';
      c.fillText('100', p.x, p.y + 1);
    });
    c.lineCap = 'round';
    for (const f of s.flips) {
      const end: P = [f.x + Math.cos(f.a) * FLIP, f.y + Math.sin(f.a) * FLIP];
      for (const [color, w] of [['#5c0716', FLIP_R * 2 + 3], ['#ff2b45', FLIP_R * 2 - 1], ['#ffb3bd', 4]] as const) {
        c.strokeStyle = color;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(f.x, f.y);
        c.lineTo(...end);
        c.stroke();
      }
      c.fillStyle = '#e8e8ef';
      c.beginPath();
      c.arc(f.x, f.y, 5, 0, Math.PI * 2);
      c.fill();
    }
    // The plunger
    const pull = Math.max(0, s.pull) / PULL_S;
    c.strokeStyle = '#c9ccd6';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(338, 608 + pull * 20);
    c.lineTo(338, H);
    c.stroke();
    c.fillStyle = pull > 0 ? `hsl(${50 - pull * 50} 100% 55%)` : '#e8e8ef';
    c.fillRect(330, 605 + pull * 20, 16, 6);
    if (s.safe > 0 && s.balls.some((b) => !b.lane)) {
      c.fillStyle = '#39ff88';
      c.font = '800 12px Plus Jakarta Sans, system-ui, sans-serif';
      c.globalAlpha = s.safe < 3 ? 0.4 + 0.6 * Math.abs(Math.sin(s.safe * 6)) : 1;
      c.fillText(tr('BALL SAFE', 'KUGEL SICHER'), 170, 618);
      c.globalAlpha = 1;
    }
    for (const b of s.balls) {
      b.tail.forEach(([x, y], i) => {
        c.globalAlpha = (i / b.tail.length) * 0.3;
        c.fillStyle = '#9fe8ff';
        c.beginPath();
        c.arc(x, y, (R * i) / b.tail.length, 0, Math.PI * 2);
        c.fill();
      });
      c.globalAlpha = 1;
      const m = c.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, R);
      m.addColorStop(0, '#fff');
      m.addColorStop(0.5, '#cfd4e2');
      m.addColorStop(1, '#6d7387');
      c.fillStyle = m;
      c.beginPath();
      c.arc(b.x, b.y, R, 0, Math.PI * 2);
      c.fill();
    }
  };

  const canvas = useTable(W, H, (dt, ctx, scale) => {
    if (!g.current.over) step(dt);
    draw(ctx, scale);
  }, fx);

  const flip = (side: 0 | 1, on: boolean) => {
    const f = g.current.flips[side];
    if (on && !f.on) noise(420, 0.05, 0.35, 2);
    f.on = on;
  };
  const pull = () => {
    if (waits()) g.current.pull = 0;
  };
  const shoot = () => {
    const s = g.current;
    if (s.pull < 0) return;
    const b = s.balls.find((q) => q.lane && q.y > 560);
    if (b) {
      b.vy = -(870 + (s.pull / PULL_S) * 200 + Math.random() * 12);
      if (s.safe <= 0) s.safe = SAVE_S;
      noise(300, 0.25, 0.5, 0.7);
      tone(140, 520, 0.3, 'sawtooth', 0.06);
      vibrate(25);
    }
    s.pull = -1;
  };

  // Every finger holds the flipper of its half; with a ball in the lane it pulls the plunger too.
  const fingers = useRef(new Map<number, 0 | 1>());
  const refresh = () => ([0, 1] as const).forEach((i) => flip(i, [...fingers.current.values()].includes(i)));
  useEffect(() => {
    const area = canvas.current!.parentElement!;
    const down = (e: PointerEvent) => {
      e.preventDefault();
      const r = area.getBoundingClientRect();
      fingers.current.set(e.pointerId, e.clientX < r.left + r.width / 2 ? 0 : 1);
      pull();
      refresh();
    };
    const up = (e: PointerEvent) => {
      if (!fingers.current.delete(e.pointerId)) return;
      shoot();
      refresh();
    };
    const key = (e: KeyboardEvent) => {
      const on = e.type === 'keydown';
      const side = e.key === 'ArrowLeft' || e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y' ? 0 : e.key === 'ArrowRight' || e.key.toLowerCase() === 'm' ? 1 : null;
      if (side !== null) flip(side, on);
      else if (e.key === ' ' || e.key === 'ArrowDown') {
        if (!on) shoot();
        else if (!e.repeat) pull();
      } else return;
      e.preventDefault();
    };
    area.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    return () => {
      area.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div className="rm-rg-hud">
        <b className="rm-rg-dmd">{String(hud.score).padStart(6, '0')}</b>
        <span>×{hud.times}</span>
        <span aria-label={tr(`${hud.left} balls left`, `noch ${hud.left} Kugeln`)}>{'⚪'.repeat(hud.left)}</span>
      </div>
      <div className="rm-rg-table">
        <canvas ref={canvas} role="img" aria-label={tr('Pinball table', 'Flippertisch')} />
        {hud.waiting && <p className="rm-rg-tip">{tr('Hold, then let go', 'Halten, dann loslassen')}</p>}
      </div>
    </>
  );
};
