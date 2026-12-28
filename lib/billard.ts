// Pool in the pub S'Kneiple (Marco, 2026-12-28: "Billard sollte dann natürlich
// auch drin sein"): how the balls roll, the rules of eight-ball as one plays
// them in a pub, and the other player. Drawn and played in
// components/roomgames/Billard.tsx.

export const W = 360;
export const H = 640;
/** The wooden rail with the cushion. */
export const M = 26;
export const R = 8.6;
export const MAX_V = 1250;
const SLOW = 165;
const STEP = 1 / 360;
export const HEAD_Y = M + (H - 2 * M) * 0.76;
const FOOT = { x: W / 2, y: M + (H - 2 * M) * 0.27 };

export interface Ball { n: number; x: number; y: number; vx: number; vy: number; in: boolean }
export const POCKETS = [
  { x: M + 1, y: M + 1, r: 15.5 }, { x: W - M - 1, y: M + 1, r: 15.5 },
  { x: M - 6, y: H / 2, r: 14.5 }, { x: W - M + 6, y: H / 2, r: 14.5 },
  { x: M + 1, y: H - M - 1, r: 15.5 }, { x: W - M - 1, y: H - M - 1, r: 15.5 },
];
export const CORNER = 23;
export const MID = 16.5;
/** The ends of the cushions. */
const JAWS = [
  [M, M + CORNER], [M + CORNER, M], [W - M, M + CORNER], [W - M - CORNER, M],
  [M, H - M - CORNER], [M + CORNER, H - M], [W - M, H - M - CORNER], [W - M - CORNER, H - M],
  [M, H / 2 - MID], [M, H / 2 + MID], [W - M, H / 2 - MID], [W - M, H / 2 + MID],
];

export function rack(rnd = Math.random): Ball[] {
  const full = [1, 2, 3, 4, 5, 6, 7];
  const half = [9, 10, 11, 12, 13, 14, 15];
  const mix = <T,>(a: T[]) => a.map((v) => [rnd(), v] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const rest = mix([...full.slice(1), ...half.slice(1)]);
  const order: number[] = [];
  // The black in the middle, one of each kind in the back corners.
  for (let i = 0; i < 15; i++) order.push(i === 4 ? 8 : i === 10 ? full[0] : i === 14 ? half[0] : rest.pop()!);
  const balls: Ball[] = [{ n: 0, x: W / 2, y: HEAD_Y, vx: 0, vy: 0, in: false }];
  let i = 0;
  for (let row = 0; row < 5; row++)
    for (let k = 0; k <= row; k++)
      balls.push({ n: order[i++], x: FOOT.x + (k - row / 2) * (2 * R + 0.3) + (rnd() - 0.5) * 0.12, y: FOOT.y - row * (R * Math.sqrt(3) + 0.25), vx: 0, vy: 0, in: false });
  return balls;
}

/** What happened in a shot. */
export interface Shot { first: number | null; potted: number[] }
type Heard = (kind: 'ball' | 'rail' | 'pot', v: number, b: Ball) => void;

export const moving = (balls: Ball[]) => balls.some((b) => !b.in && (b.vx || b.vy));

export function step(balls: Ball[], shot: Shot, heard?: Heard) {
  for (const b of balls) {
    if (b.in || (!b.vx && !b.vy)) continue;
    b.x += b.vx * STEP;
    b.y += b.vy * STEP;
    const v = Math.hypot(b.vx, b.vy);
    const k = Math.max(0, v - (SLOW + v * 0.12) * STEP) / v;
    b.vx = v < 3 ? 0 : b.vx * k;
    b.vy = v < 3 ? 0 : b.vy * k;
    const p = POCKETS.find((q) => Math.hypot(b.x - q.x, b.y - q.y) < q.r) ?? (b.x < M - R || b.x > W - M + R || b.y < M - R || b.y > H - M + R ? POCKETS.reduce((a, q) => (Math.hypot(b.x - q.x, b.y - q.y) < Math.hypot(b.x - a.x, b.y - a.y) ? q : a)) : null);
    if (p) {
      heard?.('pot', v, { ...b, x: p.x, y: p.y });
      b.in = true;
      b.vx = b.vy = 0;
      shot.potted.push(b.n);
      continue;
    }
    // Cushions, open at the pockets.
    const alongY = b.y > M + CORNER && b.y < H - M - CORNER && Math.abs(b.y - H / 2) > MID;
    const alongX = b.x > M + CORNER && b.x < W - M - CORNER;
    if (alongY && (b.x < M + R || b.x > W - M - R)) {
      b.x = b.x < W / 2 ? M + R : W - M - R;
      heard?.('rail', Math.abs(b.vx), b);
      b.vx *= -0.78;
      b.vy *= 0.97;
    }
    if (alongX && (b.y < M + R || b.y > H - M - R)) {
      b.y = b.y < H / 2 ? M + R : H - M - R;
      heard?.('rail', Math.abs(b.vy), b);
      b.vy *= -0.78;
      b.vx *= 0.97;
    }
    for (const [jx, jy] of JAWS) {
      const dx = b.x - jx;
      const dy = b.y - jy;
      const d = Math.hypot(dx, dy);
      if (d >= R || !d) continue;
      b.x = jx + (dx / d) * R;
      b.y = jy + (dy / d) * R;
      const vn = (b.vx * dx + b.vy * dy) / d;
      if (vn < 0) {
        b.vx -= (1.65 * vn * dx) / d;
        b.vy -= (1.65 * vn * dy) / d;
      }
    }
  }
  for (let i = 0; i < balls.length; i++) {
    const a = balls[i];
    if (a.in) continue;
    for (let j = i + 1; j < balls.length; j++) {
      const b = balls[j];
      if (b.in) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (dx > 2 * R || dx < -2 * R || dy > 2 * R || dy < -2 * R) continue;
      const d = Math.hypot(dx, dy);
      if (d >= 2 * R || !d) continue;
      const nx = dx / d;
      const ny = dy / d;
      const gap = (2 * R - d) / 2;
      a.x -= nx * gap;
      a.y -= ny * gap;
      b.x += nx * gap;
      b.y += ny * gap;
      const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (vn <= 0) continue;
      const q = vn * 0.975;
      a.vx -= q * nx;
      a.vy -= q * ny;
      b.vx += q * nx;
      b.vy += q * ny;
      if (a.n === 0 && shot.first === null) shot.first = b.n;
      heard?.('ball', vn, a);
    }
  }
}
export const STEPS_PER_SECOND = Math.round(1 / STEP);

/** Plays a shot to its end, on a copy. */
export function tryShot(balls: Ball[], angle: number, power: number) {
  const copy = balls.map((b) => ({ ...b }));
  const shot: Shot = { first: null, potted: [] };
  copy[0].vx = Math.cos(angle) * power * MAX_V;
  copy[0].vy = Math.sin(angle) * power * MAX_V;
  for (let i = 0; i < 360 * 14 && moving(copy); i++) step(copy, shot);
  return { shot, balls: copy };
}

/** What the cue ball meets on its way: a ball (with where it stands then) or a cushion. */
export function look(balls: Ball[], angle: number) {
  const c = balls[0];
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  let far = Math.min(ux > 0 ? (W - M - R - c.x) / ux : ux < 0 ? (M + R - c.x) / ux : 1e9, uy > 0 ? (H - M - R - c.y) / uy : uy < 0 ? (M + R - c.y) / uy : 1e9);
  let hit: Ball | null = null;
  for (const b of balls.slice(1)) {
    if (b.in) continue;
    const dx = b.x - c.x;
    const dy = b.y - c.y;
    const t = dx * ux + dy * uy;
    const off = dx * dx + dy * dy - t * t;
    if (t <= 0 || off >= 4 * R * R) continue;
    const at = t - Math.sqrt(4 * R * R - off);
    if (at < far) {
      far = Math.max(0, at);
      hit = b;
    }
  }
  return { x: c.x + ux * far, y: c.y + uy * far, hit };
}

// --- the rules ---------------------------------------------------------------------

/** 'full' are 1 to 7, 'half' 9 to 15. */
export type Kind = 'full' | 'half';
export const kindOf = (n: number): Kind | null => (n === 0 || n === 8 ? null : n < 8 ? 'full' : 'half');
export interface Game { balls: Ball[]; turn: 0 | 1; kinds: [Kind | null, Kind | null]; broken: boolean; hand: boolean; winner: 0 | 1 | null }
export const newGame = (turn: 0 | 1 = 0): Game => ({ balls: rack(), turn, kinds: [null, null], broken: false, hand: false, winner: null });
export const left = (g: Game, side: 0 | 1) => g.balls.filter((b) => !b.in && g.kinds[side] && kindOf(b.n) === g.kinds[side]).length;
/** What this side has to hit first. */
export const targets = (g: Game, side = g.turn) => {
  const on = g.balls.filter((b) => !b.in && b.n > 0);
  const kind = g.kinds[side];
  if (!kind) return on.filter((b) => b.n !== 8);
  const own = on.filter((b) => kindOf(b.n) === kind);
  return own.length ? own : on.filter((b) => b.n === 8);
};
const free = (balls: Ball[], x: number, y: number, but = -1) => balls.every((b) => b.in || b.n === but || Math.hypot(b.x - x, b.y - y) > 2 * R + 0.4);
export const canPlace = (balls: Ball[], x: number, y: number) => x > M + R && x < W - M - R && y > M + R && y < H - M - R && free(balls, x, y, 0);

export type Verdict = 'again' | 'next' | 'foul-white' | 'foul-none' | 'foul-wrong' | 'won' | 'lost';
/** After the balls have come to rest: whose turn it is, and why. Changes the game. */
export function judge(g: Game, shot: Shot, before: number[]): { verdict: Verdict; kind?: Kind } {
  const side = g.turn;
  const other = (1 - side) as 0 | 1;
  const breaking = !g.broken;
  g.broken = true;
  const white = shot.potted.includes(0);
  const foul: Verdict | null = white ? 'foul-white' : shot.first === null ? 'foul-none' : !breaking && !before.includes(shot.first) ? 'foul-wrong' : null;
  const spot = (n: number, x: number, y: number) => {
    const b = g.balls.find((q) => q.n === n)!;
    b.in = false;
    b.vx = b.vy = 0;
    let at = y;
    while (!free(g.balls, x, at, n) && at > M + R + 2) at -= 2;
    b.x = x;
    b.y = at;
  };
  if (shot.potted.includes(8)) {
    if (breaking) spot(8, FOOT.x, FOOT.y);
    else {
      const right = !foul && before.length === 1 && before[0] === 8;
      g.winner = right ? side : other;
      return { verdict: right ? 'won' : 'lost' };
    }
  }
  if (foul) {
    if (white) {
      const b = g.balls[0];
      b.in = false;
      b.vx = b.vy = 0;
      b.x = W / 2;
      b.y = HEAD_Y;
      for (let i = 1; !free(g.balls, b.x, b.y, 0) && i < 30; i++) b.x = W / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 9;
    }
    g.turn = other;
    g.hand = true;
    return { verdict: foul };
  }
  g.hand = false;
  const own = shot.potted.filter((n) => kindOf(n));
  let kind: Kind | undefined;
  if (!breaking && !g.kinds[side] && own.length) {
    kind = kindOf(own[0])!;
    g.kinds[side] = kind;
    g.kinds[other] = kind === 'full' ? 'half' : 'full';
  }
  if (own.some((n) => !g.kinds[side] || kindOf(n) === g.kinds[side])) return { verdict: 'again', kind };
  g.turn = other;
  return { verdict: 'next', kind };
}

// --- the other player -----------------------------------------------------------------

const clear = (balls: Ball[], ax: number, ay: number, bx: number, by: number, skip: number[]) => {
  const l = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / l;
  const uy = (by - ay) / l;
  return balls.every((b) => {
    if (b.in || skip.includes(b.n)) return true;
    const t = (b.x - ax) * ux + (b.y - ay) * uy;
    return t < 0 || t > l || Math.abs((b.x - ax) * uy - (b.y - ay) * ux) > 2 * R;
  });
};
interface Idea { angle: number; power: number; ease: number }
/** Shots that could pot something, the easiest first. */
function ideas(balls: Ball[], aims: Ball[]): Idea[] {
  const c = balls[0];
  const out: Idea[] = [];
  for (const b of aims)
    for (const p of POCKETS) {
      const l = Math.hypot(p.x - b.x, p.y - b.y);
      const nx = (p.x - b.x) / l;
      const ny = (p.y - b.y) / l;
      // Into a middle pocket not along the cushion.
      if (p.r < 15 && Math.abs(nx) < 0.5) continue;
      const gx = b.x - nx * 2 * R;
      const gy = b.y - ny * 2 * R;
      const d = Math.hypot(gx - c.x, gy - c.y);
      const cut = ((gx - c.x) * nx + (gy - c.y) * ny) / (d || 1);
      if (cut < 0.35 || !clear(balls, b.x, b.y, p.x, p.y, [0, b.n]) || !clear(balls, c.x, c.y, gx, gy, [0, b.n])) continue;
      out.push({ angle: Math.atan2(gy - c.y, gx - c.x), power: Math.min(0.85, 0.24 + (d + l / cut) / 1500), ease: (cut * cut) / (1 + (d * l) / 45000) });
    }
  return out.sort((p, q) => q.ease - p.ease);
}

/** How the house plays: finds a shot that works, then its hand trembles. Better with `level` (0 … 8). */
export function housePlan(g: Game, level: number, rnd = Math.random): { x: number; y: number; angle: number; power: number } {
  const balls = g.balls.map((b) => ({ ...b }));
  const c = balls[0];
  const aims = targets(g);
  if (!g.broken) return { x: c.x, y: c.y, angle: -Math.PI / 2 + (rnd() - 0.5) * 0.03, power: 0.92 };
  if (g.hand) {
    let best = -1;
    let at = { x: c.x, y: c.y };
    for (let i = 0; i < 90; i++) {
      c.x = M + R + 4 + rnd() * (W - 2 * M - 2 * R - 8);
      c.y = M + R + 4 + rnd() * (H - 2 * M - 2 * R - 8);
      if (!canPlace(balls, c.x, c.y)) continue;
      const ease = ideas(balls, aims)[0]?.ease ?? 0;
      if (ease > best) {
        best = ease;
        at = { x: c.x, y: c.y };
      }
    }
    c.x = at.x;
    c.y = at.y;
  }
  const legal = aims.map((b) => b.n);
  const good = (a: number, p: number) => {
    const { shot } = tryShot(balls, a, p);
    if (shot.potted.includes(0) || shot.first === null || !legal.includes(shot.first)) return -1;
    if (shot.potted.includes(8) && !(legal.length === 1 && legal[0] === 8)) return -2;
    return shot.potted.filter((n) => legal.includes(n)).length;
  };
  let plan: { angle: number; power: number } | null = null;
  for (const i of ideas(balls, aims).slice(0, 7))
    if (good(i.angle, i.power) > 0) {
      plan = i;
      break;
    }
  // Nothing goes in: at least hit the right one.
  for (let i = 0; !plan && i < 70; i++) {
    const near = aims[Math.floor(rnd() * aims.length)];
    const angle = i < 30 && near ? Math.atan2(near.y - c.y, near.x - c.x) + (rnd() - 0.5) * 0.12 : rnd() * Math.PI * 2;
    const power = 0.3 + rnd() * 0.3;
    if (good(angle, power) >= 0) plan = { angle, power };
  }
  plan ??= { angle: Math.atan2(aims[0].y - c.y, aims[0].x - c.x), power: 0.4 };
  const wobble = 0.062 * 0.7 ** Math.min(8, level) + 0.002;
  const bell = rnd() + rnd() + rnd() - 1.5;
  return { x: c.x, y: c.y, angle: plan.angle + bell * wobble, power: Math.min(1, plan.power * (0.94 + rnd() * 0.12)) };
}
