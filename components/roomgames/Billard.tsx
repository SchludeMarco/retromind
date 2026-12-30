import React, { useEffect, useRef, useState } from 'react';
import { canPlace, CORNER, H, housePlan, judge, kindOf, left, look, M, MAX_V, MID, moving, newGame, POCKETS, R, step, STEPS_PER_SECOND, targets, W, type Ball, type Game, type Shot, type Verdict } from '../../lib/billard';
import { vibrate, vibrateTick } from '../../lib/haptics';
import { tr } from '../../lib/i18n';
import { cheer, noise, poolStreak, tone } from '../../lib/roomGames';
import type { KickerMode } from './Kicker';
import { clamp, Fx, spotOn, useStill, useTable } from './table';

// Eight-ball from above, on the table of the pub's back room. A finger on the
// table sets the cue behind the white ball, the cue below sets the power, plus and
// minus do the last bit. Only the button shoots, so nothing goes off by accident.
// How it rolls, the rules and the other player: lib/billard.ts.

const COLORS = ['#f7f1df', '#f2c021', '#2458d8', '#dc2a22', '#6b35a0', '#f0761d', '#17803f', '#8c1a24', '#15151a'];
const colorOf = (n: number) => COLORS[n > 8 ? n - 8 : n];

// --- the balls really roll: a small sphere per ball, turned and lit pixel by pixel

const S = 56;
type Turn = number[];
const START: Turn = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** Turned on by a way of (dx, dy) over the cloth. */
const roll = (m: Turn, dx: number, dy: number): Turn => {
  const l = Math.hypot(dx, dy);
  if (!l) return m;
  const a = l / R;
  const x = -dy / l;
  const y = dx / l;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const t = 1 - c;
  const q = [t * x * x + c, t * x * y, s * y, t * x * y, t * y * y + c, -s * x, -s * y, s * x, c];
  const out: number[] = [];
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) out.push(q[i * 3] * m[k] + q[i * 3 + 1] * m[3 + k] + q[i * 3 + 2] * m[6 + k]);
  return out;
};
let digits: Map<number, Uint8ClampedArray> | null = null;
const D = 40;
function digit(n: number) {
  digits ??= new Map();
  let d = digits.get(n);
  if (!d) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = D;
    const c = cv.getContext('2d')!;
    c.font = `900 ${n > 9 ? 23 : 29}px Epilogue, system-ui, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(n), D / 2, D / 2 + 2);
    const px = c.getImageData(0, 0, D, D).data;
    d = new Uint8ClampedArray(D * D);
    for (let i = 0; i < D * D; i++) d[i] = px[i * 4 + 3];
    digits.set(n, d);
  }
  return d;
}
function paintBall(cv: HTMLCanvasElement, n: number, m: Turn) {
  const c = cv.getContext('2d')!;
  const im = c.createImageData(S, S);
  const px = im.data;
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const col = rgb(colorOf(n));
  const cream = rgb(COLORS[0]);
  const num = n ? digit(n) : null;
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const x = ((i + 0.5) / S) * 2 - 1;
      const y = ((j + 0.5) / S) * 2 - 1;
      const rr = x * x + y * y;
      if (rr > 1) continue;
      const z = Math.sqrt(1 - rr);
      // Where on the ball that is.
      const lx = m[0] * x + m[3] * y + m[6] * z;
      const ly = m[1] * x + m[4] * y + m[7] * z;
      const lz = m[2] * x + m[5] * y + m[8] * z;
      let p = n > 8 && Math.abs(ly) > 0.56 ? cream : col;
      let ink = 0;
      if (num && Math.abs(lz) > 0.86) {
        p = cream;
        const u = Math.floor(((lz > 0 ? lx : -lx) / 0.5 / 2 + 0.5) * D);
        const v = Math.floor((ly / 0.5 / 2 + 0.5) * D);
        if (u >= 0 && v >= 0 && u < D && v < D) ink = num[v * D + u] / 255;
      }
      // The cue ball shows its rolling with small red dots.
      if (!n && (Math.abs(lx) > 0.965 || Math.abs(ly) > 0.965 || Math.abs(lz) > 0.965)) p = [200, 40, 30];
      const light = 0.42 + 0.66 * Math.max(0, -0.32 * x - 0.42 * y + 0.85 * z);
      const shine = Math.max(0, -0.3 * x - 0.4 * y + 0.866 * z) ** 60 * 230;
      const o = (j * S + i) * 4;
      for (let k = 0; k < 3; k++) px[o + k] = (p[k] * (1 - ink) + 15 * ink) * light + shine;
      px[o + 3] = Math.min(1, (1 - Math.sqrt(rr)) * S * 0.5) * 255;
    }
  c.putImageData(im, 0, 0);
}

const FOUL: Partial<Record<Verdict, string>> = {
  'foul-white': tr('White is down!', 'Weiße versenkt!'),
  'foul-none': tr('Nothing hit!', 'Nichts getroffen!'),
  'foul-wrong': tr('Wrong ball first!', 'Falsche Kugel zuerst!'),
};
const kindName = (k: 'full' | 'half') => (k === 'full' ? tr('solids', 'die Vollen') : tr('stripes', 'die Halben'));

/** Power at the start of every turn. */
const START_FORCE = 0.5;
/** One tap on plus or minus turns the cue by about a fifth of a degree. */
const FINE = 0.0035;

type Phase = 'aim' | 'roll' | 'think' | 'over';

export const Billard: React.FC<{ mode: KickerMode; onDone: (won: boolean, line?: string) => void }> = ({ mode, onDone }) => {
  const fx = useRef(new Fx());
  const g = useRef<Game>(newGame());
  const s = useRef({ phase: 'aim' as Phase, angle: -Math.PI / 2, pull: 0, strike: 0, shot: { first: null, potted: [] } as Shot, before: [] as number[], rest: 0, t: 0, plan: null as ReturnType<typeof housePlan> | null, moveWhite: false, sinking: [] as { x: number; y: number; n: number; t: number }[] });
  const turns = useRef(new Map<number, { m: Turn; x: number; y: number; cv: HTMLCanvasElement; fresh: boolean }>());
  const [, show] = useState(0);
  const redraw = () => show((n) => n + 1);
  // How hard: set beforehand, only the button shoots.
  const force = useRef(START_FORCE);
  const setForce = (v: number) => {
    if (s.current.phase !== 'aim') return;
    const next = clamp(Math.round(v * 100) / 100, 0.01, 1);
    if (next === force.current) return;
    if (Math.floor(next * 10) !== Math.floor(force.current * 10)) vibrateTick(true);
    force.current = next;
    redraw();
  };
  // What there is to say stands in a line of its own above the table, never on it
  // (Marco, 2026-12-30: "So sehe ich leider nicht, wo die Weiße ist").
  const [note, setNote] = useState<{ text: string; color: string } | null>(null);
  const noteOff = useRef(0);
  const tell = (text: string, color: string) => {
    window.clearTimeout(noteOff.current);
    setNote({ text, color });
    noteOff.current = window.setTimeout(() => setNote(null), 1900);
  };
  useEffect(() => () => window.clearTimeout(noteOff.current), []);
  const done = useRef(onDone);
  done.current = onDone;
  const mine = () => g.current.turn === 0 || mode === 'two';

  const shoot = (angle: number, power: number) => {
    const q = s.current;
    const c = g.current.balls[0];
    q.before = targets(g.current).map((b) => b.n);
    q.shot = { first: null, potted: [] };
    c.vx = Math.cos(angle) * power * MAX_V;
    c.vy = Math.sin(angle) * power * MAX_V;
    q.phase = 'roll';
    q.rest = 0;
    q.pull = 0;
    q.strike = 0.16;
    force.current = START_FORCE;
    g.current.hand = false;
    noise(1500, 0.05, 0.2 + power * 0.4, 1.6);
    tone(310, 190, 0.05, 'triangle', 0.1 + power * 0.14);
    if (mine()) vibrate(8 + Math.round(power * 22));
    redraw();
  };

  /** Points at the nearest ball one may play, so a turn never starts off into nowhere. */
  const greet = () => {
    const c = g.current.balls[0];
    const near = targets(g.current).reduce<Ball | null>((a, b) => (!a || Math.hypot(b.x - c.x, b.y - c.y) < Math.hypot(a.x - c.x, a.y - c.y) ? b : a), null);
    if (near) s.current.angle = Math.atan2(near.y - c.y, near.x - c.x);
  };

  const settle = () => {
    const q = s.current;
    const before = g.current.turn;
    const { verdict, kind } = judge(g.current, q.shot, q.before);
    const f = fx.current;
    const me = before === 0 || mode === 'two';
    if (verdict === 'won' || verdict === 'lost') {
      q.phase = 'over';
      const won = g.current.winner === 0;
      f.say(won || mode === 'two' ? tr('The black 8!', 'Die schwarze 8!') : verdict === 'won' ? tr('House wins', 'Der Wirt gewinnt') : tr('8 too early!', '8 zu früh!'), W / 2, H / 2, '#ffd23f', 34);
      if (won || mode === 'two') cheer();
      f.shake = 7;
      const line = verdict === 'lost' ? tr('The black 8 went down too early or with a foul.', 'Die schwarze 8 fiel zu früh oder mit einem Foul.') : undefined;
      window.setTimeout(() => done.current(won, line), 1500);
      return redraw();
    }
    const word = FOUL[verdict];
    if (word) {
      tell(word, '#ff8f80');
      tone(196, 110, 0.4, 'sawtooth', 0.06);
      if (me) vibrate([40, 40, 40]);
    } else if (kind) tell(before === 0 && mode !== 'two' ? tr(`You play ${kindName(kind)}!`, `Du spielst ${kindName(kind)}!`) : mode === 'two' ? tr(`Player ${before + 1}: ${kindName(kind)}`, `Spieler ${before + 1}: ${kindName(kind)}`) : tr(`House plays ${kindName(kind)}`, `Der Wirt spielt ${kindName(kind)}`), '#ffd23f');
    else if (verdict === 'again' && me) tell([tr('Nice!', 'Schön!'), tr('Sweet!', 'Sauber!'), tr('What a shot!', 'Was für ein Stoß!')][Math.floor(Math.random() * 3)], '#7dffb0');
    if (g.current.turn === 1 && mode === 'house') {
      q.phase = 'think';
      q.t = 0;
      q.plan = null;
    } else {
      q.phase = 'aim';
      greet();
    }
    redraw();
  };

  const tick = (dt: number) => {
    const q = s.current;
    const balls = g.current.balls;
    q.strike = Math.max(0, q.strike - dt);
    q.sinking = q.sinking.filter((k) => (k.t -= dt) > 0);
    if (q.phase === 'think') {
      q.t += dt;
      // First it looks, then it draws the cue back.
      if (!q.plan && q.t > 0.5) {
        q.plan = housePlan(g.current, poolStreak());
        balls[0].x = q.plan.x;
        balls[0].y = q.plan.y;
        q.angle = q.plan.angle + 0.5;
      }
      if (q.plan) {
        q.angle += (q.plan.angle - q.angle) * Math.min(1, dt * 6);
        q.pull = clamp((q.t - 1.3) / 0.5, 0, 1) * q.plan.power;
        if (q.t > 1.95) {
          q.angle = q.plan.angle;
          shoot(q.plan.angle, q.plan.power);
        }
      }
      return;
    }
    if (q.phase !== 'roll') return;
    let clack = 0;
    let rail = 0;
    q.rest += dt * STEPS_PER_SECOND;
    for (; q.rest >= 1; q.rest--)
      step(balls, q.shot, (kind, v, b) => {
        if (kind === 'ball') clack = Math.max(clack, v);
        else if (kind === 'rail') rail = Math.max(rail, v);
        else {
          q.sinking.push({ x: b.x, y: b.y, n: b.n, t: 0.28 });
          noise(240, 0.16, 0.5, 0.9);
          tone(150, 70, 0.2, 'sine', 0.25, 0.05);
          fx.current.burst(b.x, b.y, colorOf(b.n), 12, 150);
          vibrate(18);
        }
      });
    if (clack > 14) {
      const k = Math.min(1, clack / 700);
      vibrateTick(true);
      noise(3400, 0.03, 0.08 + k * 0.45, 2.4);
      tone(2300, 1700, 0.03, 'triangle', 0.03 + k * 0.12);
    }
    if (rail > 60) noise(300, 0.06, Math.min(0.3, rail / 1800), 1);
    if (!moving(balls)) settle();
  };

  const still = useStill(W, H, (c) => {
    const wood = c.createLinearGradient(0, 0, W, H);
    ['#5d2f16', '#7b4523', '#4b2410', '#6d3a1b'].forEach((k, i) => wood.addColorStop(i / 3, k));
    c.fillStyle = wood;
    c.beginPath();
    c.roundRect(0, 0, W, H, 16);
    c.fill();
    // Cushions, then the cloth under the lamp.
    c.fillStyle = '#0d5a30';
    c.fillRect(M - 8, M - 8, W - 2 * M + 16, H - 2 * M + 16);
    const cloth = c.createRadialGradient(W / 2, H * 0.45, 30, W / 2, H * 0.45, H * 0.62);
    cloth.addColorStop(0, '#2aa35d');
    cloth.addColorStop(0.55, '#1a7d45');
    cloth.addColorStop(1, '#0c4a29');
    c.fillStyle = cloth;
    c.fillRect(M, M, W - 2 * M, H - 2 * M);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.035)';
      c.fillRect(M + Math.random() * (W - 2 * M), M + Math.random() * (H - 2 * M), 1.6, 1);
    }
    c.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(M, M + (H - 2 * M) * 0.76);
    c.lineTo(W - M, M + (H - 2 * M) * 0.76);
    c.stroke();
    // The cushions throw a shadow.
    for (const [x0, y0, x1, y1] of [[M, 0, M + 9, 0], [W - M, 0, W - M - 5, 0], [0, M, 0, M + 9], [0, H - M, 0, H - M - 5]]) {
      const e = c.createLinearGradient(x0, y0, x1, y1);
      e.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
      e.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = e;
      c.fillRect(M, M, W - 2 * M, H - 2 * M);
    }
    // Pockets: open towards the cloth.
    for (const p of POCKETS) {
      const mid = p.r < 15;
      c.fillStyle = '#050403';
      c.beginPath();
      if (mid) c.rect(p.x < W / 2 ? M - 10 : W - M, p.y - MID, 10, MID * 2);
      else {
        const sx = p.x < W / 2 ? 1 : -1;
        const sy = p.y < H / 2 ? 1 : -1;
        const x = p.x < W / 2 ? M : W - M;
        const y = p.y < H / 2 ? M : H - M;
        c.moveTo(x - sx * 9, y + sy * (CORNER - 8));
        c.lineTo(x, y + sy * (CORNER - 3));
        c.lineTo(x + sx * (CORNER - 3), y);
        c.lineTo(x + sx * (CORNER - 8), y - sy * 9);
      }
      c.fill();
      const hole = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, 16);
      hole.addColorStop(0, '#000');
      hole.addColorStop(0.8, '#0b0806');
      hole.addColorStop(1, '#2a1c10');
      c.fillStyle = hole;
      c.beginPath();
      c.arc(p.x, p.y, 15.5, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#c79a45';
      c.lineWidth = 2;
      c.beginPath();
      const out = Math.atan2(p.y - H / 2, p.x - W / 2);
      const mdl = mid ? (p.x < W / 2 ? Math.PI : 0) : out;
      c.arc(p.x, p.y, 16.5, mdl - 1.75, mdl + 1.75);
      c.stroke();
    }
    c.fillStyle = '#eadfc4';
    for (const k of [0.25, 0.5, 0.75])
      for (const [x, y] of [[M + (W - 2 * M) * k, 9], [M + (W - 2 * M) * k, H - 9]]) {
        c.beginPath();
        c.arc(x, y, 1.8, 0, Math.PI * 2);
        c.fill();
      }
    for (const k of [0.125, 0.25, 0.375, 0.625, 0.75, 0.875])
      for (const x of [9, W - 9]) {
        c.beginPath();
        c.arc(x, M + (H - 2 * M) * k, 1.8, 0, Math.PI * 2);
        c.fill();
      }
  });

  const draw = (c: CanvasRenderingContext2D, scale: number) => {
    const q = s.current;
    const balls = g.current.balls;
    still(c, scale);
    const white = balls[0];
    const aiming = (q.phase === 'aim' || (q.phase === 'think' && !!q.plan)) && !white.in;
    if (q.phase === 'aim' && g.current.kinds[g.current.turn] !== null)
      for (const b of targets(g.current)) {
        c.strokeStyle = 'rgba(255, 226, 120, 0.55)';
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(b.x, b.y, R + 2.6, 0, Math.PI * 2);
        c.stroke();
      }
    c.fillStyle = 'rgba(0, 0, 0, 0.32)';
    for (const b of balls) {
      if (b.in) continue;
      c.beginPath();
      c.ellipse(b.x + (b.x - W / 2) * 0.012 + 1.5, b.y + (b.y - H * 0.45) * 0.01 + 3, R * 1.02, R * 0.96, 0, 0, Math.PI * 2);
      c.fill();
    }
    if (aiming && q.phase === 'aim') {
      const l = look(balls, q.angle);
      const ok = !l.hit || targets(g.current).includes(l.hit) || !g.current.broken;
      c.strokeStyle = ok ? 'rgba(255, 255, 255, 0.85)' : 'rgba(255, 120, 100, 0.9)';
      c.lineWidth = 1.3;
      c.setLineDash([6, 5]);
      c.beginPath();
      c.moveTo(white.x + Math.cos(q.angle) * R, white.y + Math.sin(q.angle) * R);
      c.lineTo(l.x, l.y);
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      c.arc(l.x, l.y, R, 0, Math.PI * 2);
      c.stroke();
      if (l.hit) {
        // Where the hit ball sets off to.
        const a = Math.atan2(l.hit.y - l.y, l.hit.x - l.x);
        const far = 22 + 50 * Math.max(0, Math.cos(a - q.angle));
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(l.hit.x + Math.cos(a) * R, l.hit.y + Math.sin(a) * R);
        c.lineTo(l.hit.x + Math.cos(a) * (R + far), l.hit.y + Math.sin(a) * (R + far));
        c.stroke();
      }
    }
    for (const b of balls) {
      let t = turns.current.get(b.n);
      if (!t) {
        const cv = document.createElement('canvas');
        cv.width = cv.height = S;
        // Everyone lies a little differently.
        t = { m: roll(roll(START, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9), 0, 0), x: b.x, y: b.y, cv, fresh: true };
        turns.current.set(b.n, t);
      }
      if (b.in) continue;
      const dx = b.x - t.x;
      const dy = b.y - t.y;
      if (t.fresh || Math.abs(dx) + Math.abs(dy) > 0.02) {
        if (q.phase === 'roll') t.m = roll(t.m, dx, dy);
        t.x = b.x;
        t.y = b.y;
        paintBall(t.cv, b.n, t.m);
        t.fresh = false;
      }
      c.drawImage(t.cv, b.x - R, b.y - R, R * 2, R * 2);
    }
    for (const k of q.sinking) {
      const p = k.t / 0.28;
      c.globalAlpha = p;
      const cv = turns.current.get(k.n)?.cv;
      if (cv) c.drawImage(cv, k.x - R * p, k.y - R * p, R * 2 * p, R * 2 * p);
      c.globalAlpha = 1;
    }
    if (q.phase === 'aim' && g.current.hand && mine()) {
      c.strokeStyle = '#ffd23f';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(white.x, white.y, R + 7 + Math.sin(performance.now() / 180) * 2, 0, Math.PI * 2);
      c.stroke();
    }
    if (aiming || q.strike > 0) {
      const back = q.strike > 0 ? -4 : 5 + (q.phase === 'aim' ? force.current : q.pull) * 66;
      c.save();
      c.translate(white.x, white.y);
      c.rotate(q.angle + Math.PI);
      if (q.strike > 0 && q.phase === 'roll') c.globalAlpha = q.strike / 0.16;
      if (q.phase !== 'roll') {
        const at = R + back;
        c.fillStyle = 'rgba(0, 0, 0, 0.25)';
        c.fillRect(at + 3, 2, 270, 5);
        const cue = c.createLinearGradient(at, 0, at + 270, 0);
        cue.addColorStop(0, '#3b7fd1');
        cue.addColorStop(0.012, '#3b7fd1');
        cue.addColorStop(0.013, '#f4ecd8');
        cue.addColorStop(0.05, '#f4ecd8');
        cue.addColorStop(0.051, '#e2b877');
        cue.addColorStop(0.6, '#cf9a52');
        cue.addColorStop(0.605, '#e9d6a5');
        cue.addColorStop(0.62, '#3a100c');
        cue.addColorStop(1, '#5e1a14');
        c.fillStyle = cue;
        c.beginPath();
        c.moveTo(at, -1.7);
        c.lineTo(at + 270, -4);
        c.lineTo(at + 270, 4);
        c.lineTo(at, 1.7);
        c.fill();
        c.fillStyle = 'rgba(255, 255, 255, 0.28)';
        c.fillRect(at + 4, -1, 262, 0.9);
      }
      c.restore();
    }
  };

  const canvas = useTable(W, H, (dt, ctx, scale) => {
    if (dt > 0) tick(dt);
    draw(ctx, scale);
  }, fx);

  // Aiming: the finger holds the butt of the cue, the shot goes the other way; from afar it is finer.
  useEffect(() => {
    const area = canvas.current!.parentElement!;
    let id: number | null = null;
    let off = 0;
    // A mere touch changes nothing, only a finger that moves does.
    let from = { x: 0, y: 0 };
    let dragged = false;
    const at = (e: PointerEvent) => {
      const p = spotOn(e, canvas.current!, W, H);
      const c = g.current.balls[0];
      return { ...p, d: Math.hypot(p.x - c.x, p.y - c.y), a: Math.atan2(c.y - p.y, c.x - p.x) };
    };
    const down = (e: PointerEvent) => {
      const q = s.current;
      if (id !== null || q.phase !== 'aim') return;
      e.preventDefault();
      id = e.pointerId;
      from = { x: e.clientX, y: e.clientY };
      dragged = false;
      const p = at(e);
      q.moveWhite = g.current.hand && p.d < 34;
      // Near the cue it is taken along, elsewhere the cue jumps there. The line in
      // front can be turned too: a white ball on the cushion leaves no room behind it.
      off = q.angle - p.a;
      off = Math.atan2(Math.sin(off), Math.cos(off));
      if (Math.abs(off) > 0.35 && Math.abs(off) < Math.PI - 0.35) off = 0;
    };
    const move = (e: PointerEvent) => {
      const q = s.current;
      if (e.pointerId !== id || q.phase !== 'aim') return;
      if (!dragged && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 8) return;
      dragged = true;
      const p = at(e);
      if (q.moveWhite) {
        // A little above the finger, so one sees it.
        const y = p.y - (e.pointerType === 'touch' ? 26 : 0);
        const x = clamp(p.x, M + R + 0.5, W - M - R - 0.5);
        const yy = clamp(y, M + R + 0.5, H - M - R - 0.5);
        if (canPlace(g.current.balls, x, yy)) {
          g.current.balls[0].x = x;
          g.current.balls[0].y = yy;
        }
      } else if (p.d > R) q.angle = p.a + off;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = null;
      if (s.current.moveWhite && dragged) greet();
      s.current.moveWhite = false;
    };
    const key = (e: KeyboardEvent) => {
      const q = s.current;
      if (q.phase !== 'aim' || !['ArrowLeft', 'ArrowRight'].includes(e.key) || (e.target as HTMLElement).closest('.rm-rg-cue')) return;
      e.preventDefault();
      q.angle += (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 0.003 : 0.018);
    };
    area.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    greet();
    return () => {
      area.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const game = g.current;
  const q = s.current;
  const ready = q.phase === 'aim';
  const hint = !ready ? null : game.hand ? tr('Drag the white ball where you like', 'Leg die Weiße hin, wo du willst') : !game.broken ? tr('Turn the cue, set the power, shoot!', 'Queue drehen, Kraft wählen, stoßen!') : null;
  const turn = (n: number) => {
    if (s.current.phase === 'aim') s.current.angle += n * FINE;
  };
  const names = mode === 'two' ? [tr('Player 1', 'Spieler 1'), tr('Player 2', 'Spieler 2')] : [tr('You', 'Du'), tr('Landlord', 'Wirt')];
  const side = (i: 0 | 1) => {
    const kind = game.kinds[i];
    const own = kind ? game.balls.filter((b) => !b.in && kindOf(b.n) === kind) : [];
    return (
      <div className={`rm-rg-pool${game.turn === i && q.phase !== 'over' ? ' is-on' : ''}`}>
        <b>{names[i]}</b>
        <span aria-label={kind ? `${kindName(kind)}: ${left(game, i)}` : undefined}>
          {!kind ? tr('open', 'offen') : own.length ? own.map((b) => <i key={b.n} style={{ background: kind === 'full' ? colorOf(b.n) : `linear-gradient(#f7f1df 24%, ${colorOf(b.n)} 24% 76%, #f7f1df 76%)` }} />) : <i className="is-black">8</i>}
        </span>
      </div>
    );
  };
  return (
    <>
      <div className="rm-rg-hud is-pool" role="status">
        {side(0)}
        {side(1)}
      </div>
      <p className={`rm-rg-hint${!note && hint ? ' is-tip' : ''}`} style={note ? { color: note.color } : undefined} role="status">{note?.text ?? hint}</p>
      <div className="rm-rg-table">
        <canvas ref={canvas} role="img" aria-label={tr('Pool table', 'Billardtisch')} />
      </div>
      <div className={`rm-rg-fine${ready ? '' : ' is-off'}`}>
        <Nudge sign="−" label={tr('Aim a little to the left', 'Ein wenig nach links zielen')} ready={ready} onStep={(n) => turn(-n)} />
        <span>{tr('Direction', 'Richtung')}</span>
        <Nudge sign="+" label={tr('Aim a little to the right', 'Ein wenig nach rechts zielen')} ready={ready} onStep={turn} />
      </div>
      <div className={`rm-rg-fine${ready ? '' : ' is-off'}`}>
        <Nudge sign="−" label={tr('Less power', 'Weniger Kraft')} ready={ready} onStep={(n) => setForce(force.current - n / 100)} />
        <CuePull ready={ready} value={force.current} onChange={setForce} />
        <Nudge sign="+" label={tr('More power', 'Mehr Kraft')} ready={ready} onStep={(n) => setForce(force.current + n / 100)} />
      </div>
      <button type="button" className="rm-rg-shoot is-pool" disabled={!ready} onClick={() => s.current.phase === 'aim' && shoot(s.current.angle, 0.05 + 0.95 * force.current ** 1.35)}>
        {ready ? (mode === 'two' ? tr(`${names[game.turn]}: shoot!`, `${names[game.turn]}: Stoß!`) : tr('Shoot!', 'Stoß!')) : q.phase === 'think' ? tr('The landlord is aiming …', 'Der Wirt zielt …') : '…'}
      </button>
    </>
  );
};

/** Plus or minus: a tap is one small step, held down it keeps going, faster and faster. */
const Nudge: React.FC<{ sign: string; label: string; ready: boolean; onStep: (n: number) => void }> = ({ sign, label, ready, onStep }) => {
  const step = useRef(onStep);
  step.current = onStep;
  const timer = useRef(0);
  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = 0;
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (!ready) stop();
  }, [ready]);
  return (
    <button
      type="button"
      className="rm-rg-nudge"
      aria-label={label}
      disabled={!ready}
      data-still
      onPointerDown={(e) => {
        if (e.button || timer.current) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        step.current(1);
        let n = 0;
        const again = () => {
          n++;
          step.current(n > 45 ? 4 : n > 20 ? 2 : 1);
          timer.current = window.setTimeout(again, 45);
        };
        timer.current = window.setTimeout(again, 380);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onContextMenu={(e) => e.preventDefault()}
      // From the keyboard or a screen reader there is no pointer.
      onClick={(e) => e.detail === 0 && step.current(1)}
    >
      {sign}
    </button>
  );
};

/** The cue: pulled to the left for more, to the right for less. Letting go keeps the power, a mere touch changes nothing. */
const CuePull: React.FC<{ ready: boolean; value: number; onChange: (p: number) => void }> = ({ ready, value, onChange }) => {
  const from = useRef<{ id: number; x: number; w: number; v: number; on: boolean } | null>(null);
  const end = () => (from.current = null);
  return (
    <div
      className="rm-rg-cue"
      role="slider"
      tabIndex={ready ? 0 : -1}
      aria-label={tr('Cue: strength', 'Queue: Stärke')}
      aria-valuemin={1}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerDown={(e) => {
        if (!ready || from.current) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        from.current = { id: e.pointerId, x: e.clientX, w: e.currentTarget.clientWidth, v: value, on: false };
      }}
      onPointerMove={(e) => {
        const f = from.current;
        if (f?.id !== e.pointerId) return;
        if (!f.on && Math.abs(e.clientX - f.x) < 8) return;
        if (!f.on) {
          // From here on, so it doesn't jump.
          f.on = true;
          f.x = e.clientX;
        }
        onChange(f.v + (f.x - e.clientX) / f.w);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onKeyDown={(e) => {
        const d = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? -1 : 0;
        if (!ready || !d) return;
        e.preventDefault();
        onChange(value + (d * (e.shiftKey ? 10 : 1)) / 100);
      }}
    >
      <i className="rm-rg-cue-fill" style={{ transform: `scaleX(${value})` }} />
      <i className="rm-rg-cue-stick" style={{ transform: `translateX(${value * -34}%)` }} />
      <span>{tr('Power', 'Kraft')} {Math.round(value * 100)} %</span>
    </div>
  );
};
