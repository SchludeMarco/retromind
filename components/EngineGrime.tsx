import React, { useEffect, useRef } from 'react';
import { isPowerMode } from '../lib/powerMode';
import { BLAST_MS } from './Exhaust';

// Engine oil, rust, dirt and sparks for the start screen (Marco, 2026-12-22:
// "Was auch noch sein sollte: Motorenöl, Rost, Dreck und Funken"). Rust and
// dirt are still pictures (public/splash); oil and sparks move on one canvas.

const FULL_FRAME_MS = 32;
const LEAN_FRAME_MS = 50;
const GRAVITY = 900;

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number }
interface Splat { x: number; y: number; r: number; at: number; run: number; blobs: { x: number; y: number; r: number }[] }

/** Rusted corners and grime on the wall behind everything. */
export const RustAndDirt: React.FC = () => (
  <div aria-hidden="true" className="rm-grime">
    <img src="/splash/rust-corner-a.webp" alt="" className="is-tl" draggable={false} />
    <img src="/splash/rust-corner-b.webp" alt="" className="is-tr" draggable={false} />
    <img src="/splash/rust-corner-b.webp" alt="" className="is-bl" draggable={false} />
    <img src="/splash/rust-corner-a.webp" alt="" className="is-br" draggable={false} />
  </div>
);

/** Rust on the start button's edges and oil oozing out from under it. */
export const ButtonGrime: React.FC = () => (
  <span aria-hidden="true" className="rm-button-grime">
    <span className="rm-button-rust" />
    <svg viewBox="0 0 160 34" preserveAspectRatio="none" className="rm-button-oil">
      <path d="M0 0 H160 C156 5 151 4 148 9 C146 13 142 12 140 7 C134 3 126 5 120 5 C114 5 113 20 109 20 C105 20 105 6 98 5 C84 3 70 5 58 5 C50 5 51 14 46 14 C42 14 43 6 37 6 C31 6 32 31 27 31 C22 31 24 8 18 6 C11 4 5 6 0 0Z" fill="#0b0805" />
      <path d="M25.5 9 V25 M108 8 V16 M45.5 8 V11" stroke="#b98a4c" strokeOpacity="0.75" strokeWidth="1.3" strokeLinecap="round" fill="none" />
    </svg>
  </span>
);

/**
 * Oil and sparks. Idling: a drop falls from the start button into the puddle
 * now and then, and a few sparks spit from the pipes or the ignition lock.
 * `blast`: the start tap, a shower of sparks and oil splashing on the glass.
 * `travel`: "Go back in time", sparks from that button and the time circuits
 * while the clock pulls everything in (Marco, 2026-12-22).
 */
export const OilAndSparks: React.FC<{ blast?: boolean; travel?: boolean }> = ({ blast = false, travel = false }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let w = 0;
    let h = 0;
    // The start button is where the oil drips from and the key throws sparks.
    let button = { left: 0, bottom: 0, keyX: 0, keyY: 0, width: 0 };
    const fit = () => {
      w = canvas.width = canvas.clientWidth;
      h = canvas.height = canvas.clientHeight;
      const b = document.querySelector(travel ? '.splash-start-row .rm-flux-start' : '.rm-go-button')?.getBoundingClientRect();
      button = b
        ? { left: b.left, bottom: b.bottom, keyX: b.left + 46, keyY: b.top + b.height / 2, width: b.width }
        : { left: w * 0.3, bottom: h * 0.6, keyX: w * 0.35, keyY: h * 0.58, width: w * 0.4 };
    };
    fit();
    // Measured once, before the pull carries the time circuits away.
    const circuits = travel ? document.querySelector('.splash-content .rm-tc-mini')?.getBoundingClientRect() : undefined;
    window.addEventListener('resize', fit);
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const sparks: Spark[] = [];
    const spray = (x: number, y: number, n: number, speed: number, from: number, to: number) => {
      for (let i = 0; i < n; i++) {
        const a = rand(from, to);
        const v = speed * rand(0.25, 1);
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: rand(0.35, blast || travel ? 1.2 : 0.8) });
      }
    };
    const splats: Splat[] = blast
      ? [[0.17, 0.2, 26], [0.82, 0.13, 19], [0.7, 0.44, 32], [0.27, 0.6, 21], [0.9, 0.7, 24], [0.5, 0.31, 12], [0.1, 0.42, 11]].map(([x, y, r], i) => ({
          x: x * w, y: y * h, r, at: 90 + i * 45, run: rand(40, 110),
          blobs: Array.from({ length: 11 }, () => {
            const a = rand(0, Math.PI * 2);
            const d = rand(0.7, 1.9);
            return { x: Math.cos(a) * d * r, y: Math.sin(a) * d * r, r: r * rand(0.08, 0.42) / Math.max(1, d * 0.8) };
          }),
        }))
      : [];
    let drop: { x: number; y: number; v: number; grow: number } | null = null;
    let nextDrop = 900;
    let nextSpark = 700;
    let ripple = 9;
    let volley = 0;
    const puddleY = () => h - 13;
    const puddleX = () => button.left + button.width * (27 / 160);

    const oilDrop = (x: number, y: number, r: number, stretch: number) => {
      ctx.fillStyle = '#0b0805';
      ctx.beginPath();
      ctx.moveTo(x, y - r * (1 + stretch));
      ctx.quadraticCurveTo(x + r, y - r * 0.3, x + r, y);
      ctx.arc(x, y, r, 0, Math.PI);
      ctx.quadraticCurveTo(x - r, y - r * 0.3, x, y - r * (1 + stretch));
      ctx.fill();
      ctx.strokeStyle = 'rgba(214, 160, 88, 0.85)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.6, Math.PI * 0.75, Math.PI * 1.3);
      ctx.stroke();
    };
    const puddle = () => {
      const x = puddleX();
      ctx.save();
      ctx.translate(x, puddleY());
      ctx.scale(1, 0.13);
      const R = 74;
      ctx.fillStyle = '#060403';
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.arc(52, 14, 40, 0, Math.PI * 2);
      ctx.fill();
      // The rainbow film oil has on the ground.
      const sheen = ctx.createRadialGradient(-14, -10, 8, 0, 0, R);
      sheen.addColorStop(0, 'rgba(255, 190, 90, 0.05)');
      sheen.addColorStop(0.45, 'rgba(190, 80, 160, 0.3)');
      sheen.addColorStop(0.62, 'rgba(60, 130, 190, 0.34)');
      sheen.addColorStop(0.78, 'rgba(80, 170, 110, 0.28)');
      sheen.addColorStop(0.92, 'rgba(230, 170, 70, 0.34)');
      sheen.addColorStop(1, 'rgba(230, 170, 70, 0)');
      ctx.fillStyle = sheen;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fill();
      if (ripple < 1) {
        ctx.strokeStyle = `rgba(240, 200, 130, ${0.8 * (1 - ripple)})`;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 8 + ripple * 60, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    const FRAME_MS = isPowerMode() ? FULL_FRAME_MS : LEAN_FRAME_MS;
    const t0 = performance.now();
    let last = t0;
    let frame = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < FRAME_MS - 4) return;
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      const t = now - t0;
      ctx.clearRect(0, 0, w, h);
      if (travel) {
        // A burst on the tap, then the button keeps grinding out sparks.
        if (volley < 1) {
          spray(button.keyX, button.keyY, 46, 950, -Math.PI, 0);
          volley++;
        }
        if (t < 850) {
          spray(button.left, button.bottom - 8, 3, 700, -Math.PI * 0.95, -Math.PI * 0.5);
          spray(button.left + button.width, button.bottom - 8, 3, 700, -Math.PI * 0.5, -Math.PI * 0.05);
          // The time circuits short out at their edges.
          if (circuits?.width && Math.random() < 0.55) {
            const right = Math.random() < 0.5;
            spray(right ? circuits.right : circuits.left, rand(circuits.top, circuits.bottom), 8, 480, right ? -1.3 : -Math.PI, right ? 0.4 : -1.9);
          }
        }
      } else if (blast) {
        // The key grinds in the lock, both backfires spit sparks from the pipes.
        if (t < 520) spray(button.keyX, button.keyY, 5, 620, -Math.PI, 0.3);
        if (volley < 2 && t > [60, 330][volley]) {
          spray(110, h - 48, 34, 900, -1.25, 0.1);
          volley++;
        }
        const fade = Math.min(1, Math.max(0, (BLAST_MS - 100 - t) / 900));
        for (const s of splats) {
          const k = (t - s.at) / 1000;
          if (k < 0) continue;
          const pop = Math.min(1, k * 9);
          const run = s.run * (1 - Math.exp(-k * 1.6));
          ctx.globalAlpha = 0.93 * fade;
          ctx.fillStyle = '#0b0805';
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * pop, 0, Math.PI * 2);
          for (const b of s.blobs) {
            ctx.moveTo(s.x + b.x * pop + b.r, s.y + b.y * pop);
            ctx.arc(s.x + b.x * pop, s.y + b.y * pop, b.r, 0, Math.PI * 2);
          }
          // It runs down the glass.
          ctx.rect(s.x - s.r * 0.16, s.y, s.r * 0.32, s.r + run);
          ctx.moveTo(s.x + s.r * 0.24, s.y + s.r + run);
          ctx.arc(s.x, s.y + s.r + run, s.r * 0.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(222, 170, 98, 0.8)';
          ctx.lineWidth = Math.max(1.2, s.r * 0.08);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 0.66 * pop, Math.PI * 1.02, Math.PI * 1.42);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else {
        puddle();
        ripple += dt * 1.6;
        if (!drop && t >= nextDrop) {
          fit();
          drop = { x: puddleX(), y: button.bottom + 22, v: 0, grow: 0 };
        }
        if (drop) {
          if (drop.grow < 1) drop.grow = Math.min(1, drop.grow + dt * 1.5);
          else {
            drop.v += GRAVITY * dt;
            drop.y += drop.v * dt;
          }
          if (drop.y >= puddleY()) {
            drop = null;
            ripple = 0;
            nextDrop = t + rand(1300, 3200);
          } else oilDrop(drop.x, drop.y + drop.grow * 5, 1.5 + drop.grow * 2.8, Math.min(2.4, 0.6 + drop.v / 300));
        }
        if (t >= nextSpark) {
          if (Math.random() < 0.6) spray(108, h - (Math.random() < 0.5 ? 34 : 62), 9, 330, -1.1, 0.2);
          else spray(button.keyX - 34, button.keyY + 14, 8, 260, -Math.PI, -1.7);
          nextSpark = t + rand(900, 2300);
        }
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) { sparks.splice(i, 1); continue; }
        s.vy += GRAVITY * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        // They bounce off the ground.
        if (s.y > h - 6 && s.vy > 0) { s.y = h - 6; s.vy *= -0.45; s.vx *= 0.7; }
        const k = s.age / s.life;
        const line = (width: number, color: string, alpha: number) => {
          ctx.globalAlpha = alpha * (1 - k * k);
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
          ctx.stroke();
        };
        line(5, '#ff7a1c', 0.3);
        line(1.6, k < 0.4 ? '#fff3c4' : '#ffb648', 1);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', fit);
    };
  }, [blast]);
  return <canvas ref={ref} aria-hidden="true" className={`rm-exhaust-smoke ${blast ? 'is-blast' : ''} ${travel ? 'is-travel' : ''}`} />;
};
