import React, { useEffect, useRef } from 'react';
import { isPowerMode } from '../lib/powerMode';

// Rust, dirt and sparks for the start screen (Marco, 2026-12-22: "Was auch
// noch sein sollte: Motorenöl, Rost, Dreck und Funken"). Rust and dirt are
// still pictures (public/splash); the sparks move on one canvas. The oil runs
// down the logo (LogoOil.tsx).

const FULL_FRAME_MS = 32;
const LEAN_FRAME_MS = 50;
const GRAVITY = 900;

interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number }

/** Rusted corners and grime on the wall behind everything. */
export const RustAndDirt: React.FC = () => (
  <div aria-hidden="true" className="rm-grime">
    <img src="/splash/rust-corner-a.webp" alt="" className="is-tl" draggable={false} />
    <img src="/splash/rust-corner-b.webp" alt="" className="is-tr" draggable={false} />
    <img src="/splash/rust-corner-b.webp" alt="" className="is-bl" draggable={false} />
    <img src="/splash/rust-corner-a.webp" alt="" className="is-br" draggable={false} />
  </div>
);

/** Rust on the start button's edges. */
export const ButtonGrime: React.FC = () => (
  <span aria-hidden="true" className="rm-button-grime">
    <span className="rm-button-rust" />
  </span>
);

/**
 * Sparks. Idling: a few spit from the pipes or the ignition lock now and then.
 * `blast`: the start tap, a shower of sparks.
 * `travel`: "Go back in time", sparks from that button and the time circuits
 * while the clock pulls everything in (Marco, 2026-12-22).
 */
export const Sparks: React.FC<{ blast?: boolean; travel?: boolean }> = ({ blast = false, travel = false }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    let w = 0;
    let h = 0;
    // The start button's key throws sparks.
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
    let nextSpark = 700;
    let volley = 0;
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
      } else {
        if (t >= nextSpark) {
          fit();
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
  }, [blast, travel]);
  return <canvas ref={ref} aria-hidden="true" className={`rm-exhaust-smoke ${blast ? 'is-blast' : ''} ${travel ? 'is-travel' : ''}`} />;
};
