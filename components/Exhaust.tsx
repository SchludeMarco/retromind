import React, { useEffect, useRef } from 'react';
import { isPowerMode } from '../lib/powerMode';

// The start screen idles like a real engine (Marco, 2026-12-22: "sollte alles
// vibrieren wie bei einem richtigen Motor. Gerne auch ein Auspuff aus dem auch
// Rauch kommt. Extra wenn man auf start klickt"). The shaking itself is CSS
// (rmIdle, rmRev in index.css); here are the tailpipes and their smoke.

/** How long the big cloud after the start tap takes to clear. */
export const BLAST_MS = 2600;
// Where the smoke leaves the pipes, from the screen's bottom left corner
// (the mouths of the drawing below, see .rm-exhaust in index.css).
const MOUTHS = [{ x: 96, y: 62 }, { x: 116, y: 34 }] as const;
// The backfires after the tap: when, and how long each one glows.
const BANGS = [60, 330] as const;
const BANG_MS = 170;
// The smoke is soft anyway: a small canvas and 30 pictures a second are
// plenty, and the phone is busy preloading meanwhile.
const FULL_SCALE = 0.5;
const FULL_FRAME_MS = 32;
// Without the power mode still coarser and calmer.
const LEAN_SCALE = 0.3;
const LEAN_FRAME_MS = 50;

interface Puff { x: number; y: number; vx: number; vy: number; r: number; grow: number; age: number; life: number; alpha: number; spin: number }

/** One soft, slightly lumpy cloud, drawn once and stamped for every puff. */
function cloudSprite(): HTMLCanvasElement {
  const s = document.createElement('canvas');
  s.width = s.height = 128;
  const g = s.getContext('2d');
  if (!g) return s;
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI * 2;
    const d = i === 8 ? 0 : 22 + (i % 3) * 5;
    const x = 64 + Math.cos(a) * d;
    const y = 64 + Math.sin(a) * d;
    const r = i === 8 ? 44 : 24 + (i % 4) * 4;
    const c = g.createRadialGradient(x, y, 0, x, y, r);
    c.addColorStop(0, 'rgba(206, 198, 188, 0.42)');
    c.addColorStop(1, 'rgba(206, 198, 188, 0)');
    g.fillStyle = c;
    g.fillRect(0, 0, 128, 128);
  }
  return s;
}

/**
 * The smoke. Idling: small puffs in the engine's beat, drifting up and away.
 * `blast`: the start tap, two backfires and a cloud that rolls over the
 * screen and clears again.
 */
export const ExhaustSmoke: React.FC<{ blast?: boolean }> = ({ blast = false }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const SCALE = isPowerMode() ? FULL_SCALE : LEAN_SCALE;
    const FRAME_MS = isPowerMode() ? FULL_FRAME_MS : LEAN_FRAME_MS;
    let w = 0;
    let h = 0;
    const fit = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * SCALE);
      canvas.height = Math.round(h * SCALE);
    };
    fit();
    window.addEventListener('resize', fit);
    const sprite = cloudSprite();
    const puffs: Puff[] = [];
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const puff = (m: (typeof MOUTHS)[number]) => {
      puffs.push(
        blast
          ? { x: m.x, y: h - m.y, vx: rand(0.35, 1.5) * w, vy: -rand(0.1, 1.25) * h, r: rand(16, 30), grow: rand(110, 190), age: 0, life: rand(1.1, 1.7), alpha: 0.85, spin: rand(-1, 1) }
          : { x: m.x, y: h - m.y, vx: rand(50, 95), vy: -rand(14, 34), r: rand(7, 11), grow: rand(22, 34), age: 0, life: rand(1.8, 2.8), alpha: 0.6, spin: rand(-0.6, 0.6) },
      );
    };
    const t0 = performance.now();
    let last = t0;
    let next = 0;
    let frame = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < FRAME_MS - 4) return;
      // After a pause (tab in the background) go on calmly, without a jump.
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      const t = now - t0;
      if (blast) {
        if (t < 750) for (let i = 0; i < 2; i++) puff(MOUTHS[i]);
      } else if (t >= next) {
        puff(MOUTHS[Math.random() < 0.5 ? 0 : 1]);
        next = t + rand(90, 190);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.age += dt;
        if (p.age >= p.life) { puffs.splice(i, 1); continue; }
        // The push from the pipe fades, the warm smoke rises on.
        const drag = Math.exp(-dt * (blast ? 1.9 : 0.8));
        p.vx *= drag;
        p.vy = p.vy * drag - (blast ? 60 : 26) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.grow * dt;
        const k = p.age / p.life;
        ctx.globalAlpha = p.alpha * Math.min(1, k * 8) * (1 - k) ** 1.3;
        const a = p.spin * p.age;
        const cos = Math.cos(a) * SCALE;
        const sin = Math.sin(a) * SCALE;
        ctx.setTransform(cos, sin, -sin, cos, p.x * SCALE, p.y * SCALE);
        ctx.drawImage(sprite, -p.r, -p.r, p.r * 2, p.r * 2);
      }
      if (blast) {
        ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
        ctx.globalCompositeOperation = 'lighter';
        for (const at of BANGS) {
          const k = (t - at) / BANG_MS;
          if (k < 0 || k > 1) continue;
          ctx.globalAlpha = 1 - k;
          for (const m of MOUTHS) {
            // A tongue of flame, longer than it is wide.
            const len = 50 + 60 * k;
            ctx.save();
            ctx.translate(m.x + len * 0.55, h - m.y);
            ctx.scale(1, 0.32);
            const f = ctx.createRadialGradient(-len * 0.35, 0, 0, 0, 0, len);
            f.addColorStop(0, '#fff6d8');
            f.addColorStop(0.3, '#ffb03a');
            f.addColorStop(0.65, 'rgba(226, 74, 20, 0.6)');
            f.addColorStop(1, 'rgba(226, 74, 20, 0)');
            ctx.fillStyle = f;
            ctx.fillRect(-len, -len, len * 2, len * 2);
            ctx.restore();
          }
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.globalAlpha = 1;
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', fit);
    };
  }, [blast]);
  return <canvas ref={ref} aria-hidden="true" className={`rm-exhaust-smoke ${blast ? 'is-blast' : ''}`} />;
};

/** Two chrome tailpipes reaching in from the bottom left. */
export const Tailpipes: React.FC = () => (
  <svg viewBox="0 0 130 96" width={130} height={96} aria-hidden="true" className="rm-exhaust">
    <defs>
      <linearGradient id="rmPipeChrome" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3b3e45" />
        <stop offset="0.16" stopColor="#f4f1ea" />
        <stop offset="0.34" stopColor="#a9adb5" />
        <stop offset="0.52" stopColor="#2b2d33" />
        <stop offset="0.68" stopColor="#8a6a48" />
        <stop offset="0.86" stopColor="#d9c3a0" />
        <stop offset="1" stopColor="#1a1b1f" />
      </linearGradient>
      <radialGradient id="rmPipeMouth">
        <stop offset="0" stopColor="#4a1c08" />
        <stop offset="0.55" stopColor="#160a05" />
        <stop offset="1" stopColor="#050403" />
      </radialGradient>
      <pattern id="rmPipeRust" width={90} height={90} patternUnits="userSpaceOnUse">
        <image href="/splash/rust-patch.webp" width={90} height={90} />
      </pattern>
    </defs>
    {MOUTHS.map(({ x, y }) => (
      <g key={x} transform={`translate(${x} ${96 - y})`}>
        <rect x={-x - 4} y={-11} width={x - 12} height={22} fill="url(#rmPipeChrome)" opacity={0.8} />
        <rect x={-36} y={-14} width={36} height={28} fill="url(#rmPipeChrome)" />
        <ellipse cx={-36} cy={0} rx={5} ry={14} fill="url(#rmPipeChrome)" />
        {/* Rust eats at the chrome (Marco, 2026-12-22). */}
        <rect x={-x - 4} y={-11} width={x - 32} height={22} fill="url(#rmPipeRust)" />
        <rect x={-36} y={-14} width={36} height={28} fill="url(#rmPipeRust)" opacity={0.9} />
        <ellipse cx={0} cy={0} rx={7} ry={14} fill="#c98d5c" />
        <ellipse cx={0.6} cy={0} rx={5.2} ry={11.6} fill="url(#rmPipeMouth)" />
      </g>
    ))}
  </svg>
);
