import React, { useEffect, useRef, useState } from 'react';
import { tr } from '../../lib/i18n';
import { vibrate } from '../../lib/haptics';
import { cheer, kickerStreak, noise, tone } from '../../lib/roomGames';
import { clamp, Fx, useStill, useTable } from './table';

// Table football seen from above: red plays upwards. One finger slides all
// rods of a side at once. Alone against the house, or two on one phone, each
// at their end of the table.

const W = 360;
const H = 600;
const M = 14; // the wooden edge
const R = 8;
const GOAL = 58; // half its width
const GOALS = 5;
const SWING_S = 0.24;
const MEN_GAP: Record<number, number> = { 1: 0, 2: 122, 3: 96, 5: 62 };
/** Rods from the bottom to the top: side and number of men. */
const LINES: [side: 0 | 1, men: number][] = [[0, 1], [0, 2], [1, 3], [0, 5], [1, 5], [0, 3], [1, 2], [1, 1]];

interface Rod { side: 0 | 1; y: number; men: number; way: number; at: number; v: number; swing: number; kicked: boolean; wait: number }
const makeRods = (): Rod[] =>
  LINES.map(([side, men], i) => ({
    side, men, y: H - M - 38 - i * ((H - 2 * M - 76) / 7),
    way: men === 1 ? 52 : (W - 2 * M - MEN_GAP[men] * (men - 1) - 26) / 2,
    at: 0, v: 0, swing: 0, kicked: false, wait: 0,
  }));
const manX = (r: Rod, k: number) => W / 2 + (k - (r.men - 1) / 2) * MEN_GAP[r.men] + r.at * r.way;
/** Which way a side plays. */
const ahead = (side: 0 | 1) => (side ? 1 : -1);
const footY = (r: Rod) => r.y + ahead(r.side) * Math.sin(Math.min(1, r.swing) * Math.PI) * 20;

export type KickerMode = 'house' | 'two';

export const Kicker: React.FC<{ mode: KickerMode; onDone: (won: boolean) => void }> = ({ mode, onDone }) => {
  const fx = useRef(new Fx());
  const level = useRef(mode === 'house' ? kickerStreak() : 0);
  const g = useRef({ rods: makeRods(), ball: { x: W / 2, y: H / 2, vx: 0, vy: 0 }, want: [0, 0], goals: [0, 0], pause: 1.2, start: 0 as 0 | 1, miss: 0, missT: 0, over: false, still: 0 });
  const [goals, setGoals] = useState([0, 0]);
  const done = useRef(onDone);
  done.current = onDone;

  const kick = (side: 0 | 1) => {
    let any = false;
    for (const r of g.current.rods)
      if (r.side === side && r.swing <= 0) {
        r.swing = 0.001;
        r.kicked = false;
        any = true;
      }
    if (any) noise(700, 0.06, 0.16, 1.5);
  };

  const goal = (side: 0 | 1) => {
    const s = g.current;
    s.goals[side]++;
    setGoals([...s.goals]);
    const mine = side === 0 || mode === 'two';
    fx.current.say(tr('GOAL!', 'TOR!'), W / 2, H / 2, side ? '#7fb0ff' : '#ff6b7b', 64);
    for (let i = 0; i < 4; i++) fx.current.burst(W / 2 + (i - 1.5) * 40, side ? H - 30 : 30, ['#ffd23f', '#39ff88', '#ff3ea5', '#29d4ff'][i], 16, 260);
    fx.current.shake = 9;
    vibrate(mine ? [40, 40, 90] : 120);
    if (mine) cheer();
    else tone(294, 147, 0.6, 'sawtooth', 0.08);
    s.ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
    s.pause = 1.4;
    s.start = side ? 0 : 1;
    if (s.goals[side] >= GOALS) {
      s.over = true;
      window.setTimeout(() => done.current(side === 0), 1300);
    }
  };

  /** The other side by itself: slower than a good player, better after every win in a row. */
  const house = (dt: number) => {
    const s = g.current;
    const lv = Math.min(8, level.current);
    s.missT -= dt;
    if (s.missT <= 0) {
      s.missT = 0.35 + Math.random() * 0.5;
      s.miss = (Math.random() - 0.5) * (46 - lv * 4.5);
    }
    for (const r of s.rods) {
      if (r.side !== 1) continue;
      let x = 0;
      let best = 1e9;
      for (let k = 0; k < r.men; k++) {
        const d = s.ball.x + s.miss - (manX(r, k) - r.at * r.way);
        if (Math.abs(d) < best) {
          best = Math.abs(d);
          x = d;
        }
      }
      const to = clamp(x / r.way, -1, 1);
      const pace = (75 + lv * 17) / r.way;
      const old = r.at;
      r.at += clamp(to - r.at, -pace * dt, pace * dt);
      r.v = ((r.at - old) * r.way) / dt;
      const dy = s.ball.y - r.y;
      const reach = Array.from({ length: r.men }, (_, k) => Math.abs(manX(r, k) - s.ball.x)).some((d) => d < 15) && dy > -8 && dy < 24;
      r.wait = reach ? r.wait + dt : 0;
      if (r.wait > 0.34 - lv * 0.028 && r.swing <= 0) {
        r.swing = 0.001;
        r.kicked = false;
        r.wait = -0.2;
      }
    }
  };

  const step = (dt: number) => {
    const s = g.current;
    const b = s.ball;
    for (const r of s.rods) {
      if (r.side === 0 || mode === 'two') {
        const old = r.at;
        r.at += (s.want[r.side] - r.at) * Math.min(1, dt * 26);
        r.v = ((r.at - old) * r.way) / Math.max(dt, 0.001);
      }
      if (r.swing > 0) {
        r.swing += dt / SWING_S;
        if (r.swing >= 1) r.swing = 0;
      }
    }
    if (mode === 'house') house(dt);
    if (s.pause > 0) {
      s.pause -= dt;
      if (s.pause <= 0) {
        b.vx = (Math.random() - 0.5) * 120;
        b.vy = -ahead(s.start) * -70;
        tone(880, 880, 0.12, 'square', 0.05);
      }
      return;
    }
    const n = 6;
    const h = dt / n;
    for (let k = 0; k < n; k++) {
      b.x += b.vx * h;
      b.y += b.vy * h;
      for (const r of s.rods) {
        const dir = ahead(r.side);
        const fy = footY(r);
        for (let m = 0; m < r.men; m++) {
          const x = manX(r, m);
          const dx = b.x - x;
          if (Math.abs(dx) > 26) continue;
          const front = (b.y - r.y) * dir;
          if (r.swing > 0 && r.swing < 0.7 && !r.kicked && Math.abs(dx) < 18 && front > -13 && front < 28) {
            r.kicked = true;
            b.vy = dir * (560 + Math.random() * 130);
            b.vx = dx * 15 + r.v * 0.55 + (Math.random() - 0.5) * 30;
            b.y = r.y + dir * Math.max(front, 16);
            fx.current.burst(b.x, b.y, r.side ? '#7fb0ff' : '#ff6b7b', 8);
            noise(1100, 0.05, 0.5, 1.4);
            tone(190, 90, 0.08, 'triangle', 0.25);
            if (r.side === 0) vibrate(12);
            continue;
          }
          // Own men lift their feet for a ball on its way forward.
          if (b.vy * dir > 90) continue;
          const qx = clamp(b.x, x - 8, x + 8);
          const ex = b.x - qx;
          const ey = b.y - fy;
          const d = Math.hypot(ex, ey);
          const reach = R + 6;
          if (d >= reach || d === 0) continue;
          const nx = ex / d;
          const ny = ey / d;
          b.x += nx * (reach - d);
          b.y += ny * (reach - d);
          const vn = (b.vx - r.v * 0.6) * nx + b.vy * ny;
          if (vn < 0) {
            if (vn < -90) noise(900, 0.03, 0.2, 2);
            b.vx -= 1.32 * vn * nx;
            b.vy -= 1.32 * vn * ny;
          }
        }
      }
      const side = M + R;
      if (b.x < side || b.x > W - side) {
        b.x = clamp(b.x, side, W - side);
        if (Math.abs(b.vx) > 60) noise(500, 0.04, 0.25, 1.5);
        b.vx *= -0.78;
      }
      if (b.y < side || b.y > H - side) {
        if (Math.abs(b.x - W / 2) < GOAL - 3) {
          if (b.y < M - 6 || b.y > H - M + 6) return goal(b.y < H / 2 ? 0 : 1);
        } else {
          b.y = clamp(b.y, side, H - side);
          if (Math.abs(b.vy) > 60) noise(500, 0.04, 0.25, 1.5);
          b.vy *= -0.72;
        }
      }
    }
    const calm = Math.exp(-0.5 * dt);
    b.vx *= calm;
    b.vy *= calm;
    const v = Math.hypot(b.vx, b.vy);
    if (v > 900) {
      b.vx *= 900 / v;
      b.vy *= 900 / v;
    }
    // A slow ball rolls to the feet of the nearest rod: none lies where nobody gets at it.
    if (v < 110) {
      const r = s.rods.reduce((a, q) => (Math.abs(q.y + ahead(q.side) * 15 - b.y) < Math.abs(a.y + ahead(a.side) * 15 - b.y) ? q : a));
      b.vy += clamp(r.y + ahead(r.side) * 15 - b.y, -30, 30) * 7 * dt;
      if (r.men === 1 && Math.abs(b.x - W / 2) > 58) b.vx += Math.sign(W / 2 - b.x) * 130 * dt;
    }
    s.still = v < 12 ? s.still + dt : 0;
    if (s.still > 5) {
      b.vx = (Math.random() - 0.5) * 260;
      b.vy = (Math.random() - 0.5) * 260;
      s.still = 0;
    }
  };

  const still = useStill(W, H, (c) => {
    const wood = c.createLinearGradient(0, 0, W, H);
    wood.addColorStop(0, '#8a4e25');
    wood.addColorStop(0.5, '#5e3115');
    wood.addColorStop(1, '#7c4420');
    c.fillStyle = wood;
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) {
      c.fillStyle = i % 2 ? '#1f9a4a' : '#26ac56';
      c.fillRect(M, M + (i * (H - 2 * M)) / 10, W - 2 * M, (H - 2 * M) / 10 + 0.5);
    }
    c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    c.lineWidth = 2.5;
    c.strokeRect(M + 6, M + 6, W - 2 * M - 12, H - 2 * M - 12);
    c.beginPath();
    c.moveTo(M + 6, H / 2);
    c.lineTo(W - M - 6, H / 2);
    c.moveTo(W / 2 + 46, H / 2);
    c.arc(W / 2, H / 2, 46, 0, Math.PI * 2);
    c.stroke();
    c.strokeRect(W / 2 - 88, M + 6, 176, 76);
    c.strokeRect(W / 2 - 88, H - M - 82, 176, 76);
    c.fillStyle = '#0b0b10';
    c.fillRect(W / 2 - GOAL, 0, GOAL * 2, M);
    c.fillRect(W / 2 - GOAL, H - M, GOAL * 2, M);
    // The edge throws a shadow onto the field.
    const edge = c.createLinearGradient(M, 0, M + 22, 0);
    edge.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
    edge.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = edge;
    c.fillRect(M, M, 22, H - 2 * M);
  });

  const draw = (c: CanvasRenderingContext2D, scale: number) => {
    const s = g.current;
    still(c, scale);
    const b = s.ball;
    c.fillStyle = 'rgba(0, 0, 0, 0.3)';
    c.beginPath();
    c.ellipse(b.x + 3, b.y + 4, R, R * 0.8, 0, 0, Math.PI * 2);
    c.fill();
    const m = c.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, R);
    m.addColorStop(0, '#fff');
    m.addColorStop(1, '#e3d3a4');
    c.fillStyle = m;
    c.beginPath();
    c.arc(b.x, b.y, R, 0, Math.PI * 2);
    c.fill();
    for (const r of s.rods) {
      c.fillStyle = 'rgba(0, 0, 0, 0.22)';
      c.fillRect(0, r.y + 5, W, 4);
      const [main, dark] = r.side ? ['#2f6bff', '#12307f'] : ['#ff2b45', '#7d0b1b'];
      const fy = footY(r);
      for (let k = 0; k < r.men; k++) {
        const x = manX(r, k);
        c.fillStyle = 'rgba(0, 0, 0, 0.25)';
        c.beginPath();
        c.ellipse(x + 4, r.y + 7, 13, 9, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#17121a';
        c.beginPath();
        c.roundRect(x - 8, Math.min(r.y, fy) - 5, 16, Math.abs(fy - r.y) + 10, 4);
        c.fill();
        c.fillStyle = dark;
        c.beginPath();
        c.roundRect(x - 13, r.y - 8, 26, 16, 7);
        c.fill();
        c.fillStyle = main;
        c.beginPath();
        c.roundRect(x - 12, r.y - 8, 24, 13, 6);
        c.fill();
      }
      const steel = c.createLinearGradient(0, r.y - 3, 0, r.y + 3);
      steel.addColorStop(0, '#f6f7fb');
      steel.addColorStop(1, '#8a8e9c');
      c.fillStyle = steel;
      c.fillRect(0, r.y - 2.5, W, 5);
      for (let k = 0; k < r.men; k++) {
        const x = manX(r, k);
        c.fillStyle = '#f0c199';
        c.beginPath();
        c.arc(x, r.y, 6.5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = r.side ? '#2a1a10' : '#7a4a1c';
        c.beginPath();
        c.arc(x, r.y - ahead(r.side) * 1.5, 5.4, 0, Math.PI * 2);
        c.fill();
      }
    }
  };

  const canvas = useTable(W, H, (dt, ctx, scale) => {
    if (!g.current.over && dt > 0) step(dt);
    draw(ctx, scale);
  }, fx);

  useEffect(() => {
    const area = canvas.current!.parentElement!;
    const fingers = new Map<number, { side: 0 | 1; x: number; trail: { t: number; y: number }[]; shot: boolean }>();
    const down = (e: PointerEvent) => {
      e.preventDefault();
      const r = canvas.current!.getBoundingClientRect();
      const side: 0 | 1 = mode === 'two' && e.clientY < r.top + r.height / 2 ? 1 : 0;
      // A second finger of the same side kicks.
      if ([...fingers.values()].some((f) => f.side === side)) kick(side);
      fingers.set(e.pointerId, { side, x: e.clientX, trail: [{ t: e.timeStamp, y: e.clientY }], shot: false });
    };
    const move = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      const s = g.current;
      s.want[f.side] = clamp(s.want[f.side] + (e.clientX - f.x) / (canvas.current!.clientWidth * 0.26), -1, 1);
      f.x = e.clientX;
      f.trail = [...f.trail.filter((p) => e.timeStamp - p.t < 110), { t: e.timeStamp, y: e.clientY }];
      const fast = (e.clientY - f.trail[0].y) * ahead(f.side) > 26;
      if (fast && !f.shot) kick(f.side);
      f.shot = fast;
    };
    const up = (e: PointerEvent) => fingers.delete(e.pointerId);
    const held = new Set<string>();
    let keys = 0;
    const key = (e: KeyboardEvent) => {
      if (![' ', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      if (e.type === 'keyup') held.delete(e.key);
      else {
        held.add(e.key);
        if (!e.repeat && (e.key === ' ' || e.key === 'ArrowUp')) kick(0);
      }
      window.clearInterval(keys);
      if (held.has('ArrowLeft') || held.has('ArrowRight'))
        keys = window.setInterval(() => {
          g.current.want[0] = clamp(g.current.want[0] + (Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'))) * 0.055, -1, 1);
        }, 16);
    };
    area.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    return () => {
      window.clearInterval(keys);
      area.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
      window.removeEventListener('keyup', key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const shoot = (side: 0 | 1) => (
    <button type="button" className={`rm-rg-shoot is-${side ? 'blue' : 'red'}`} onPointerDown={(e) => { e.preventDefault(); kick(side); }} onClick={(e) => e.detail === 0 && kick(side)}>
      {tr('Shoot', 'Schuss')}
    </button>
  );
  return (
    <>
      <div className="rm-rg-hud is-goals" role="status">
        <span className="is-red">{mode === 'two' ? tr('Red', 'Rot') : tr('You', 'Du')}</span>
        <b className="rm-rg-dmd">{goals[0]} : {goals[1]}</b>
        <span className="is-blue">{mode === 'two' ? tr('Blue', 'Blau') : tr('House', 'Gegner')}</span>
      </div>
      {mode === 'two' && <div className="rm-rg-turned">{shoot(1)}</div>}
      <div className="rm-rg-table">
        <canvas ref={canvas} role="img" aria-label={tr('Football table', 'Kickertisch')} />
      </div>
      {shoot(0)}
    </>
  );
};
