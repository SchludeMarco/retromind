import React, { useEffect, useRef } from 'react';
import { wind } from '../lib/streetWeather';
import './streetWeather.css';

// What the wind carries past the eye on the way to the pub: leaves, and at times rain
// (lib/streetWeather.ts). It lies over the view, not over the street. As the front door
// opens, leaves blow into the hallway; outside the first gust brings a whole cloud.

interface Leaf { x: number; y: number; v: number; up: number; turn: number; spin: number; size: number; color: string; born: number }
interface Drop { x: number; y: number; v: number; len: number; floor: number }
const COLORS = ['#8fa03c', '#c0953a', '#a8632a', '#6f8434', '#d0b04a'];

export const StreetWeather: React.FC<{
  rain: boolean;
  /** How bright it is out there, 0 … 1. */
  bright: number;
  /** The door is opening: leaves come in from the right. */
  inward: boolean;
}> = ({ rain, bright, inward }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const now = useRef({ rain, bright, inward });
  now.current = { rain, bright, inward };
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const fit = () => {
      c.width = c.clientWidth;
      c.height = c.clientHeight;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    const leaves: Leaf[] = [];
    const drops: Drop[] = [];
    const rings: { x: number; y: number; age: number }[] = [];
    let wet = 0;
    let last = performance.now();
    let raf = 0;
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.06, (t - last) / 1000);
      if (dt < 0.015) return;
      last = t;
      const { width: w, height: h } = c;
      const s = now.current;
      const u = h / 600;
      const blow = s.inward ? 1.5 : wind(t);
      const dir = s.inward ? -1 : 1;
      ctx.clearRect(0, 0, w, h);
      // Streaks of air, only in the first hard gust.
      if (!s.inward && blow > 0.85) {
        ctx.strokeStyle = `rgb(255 255 255 / ${Math.min(0.28, (blow - 0.85) * 0.5)})`;
        ctx.lineWidth = 1.5 * u;
        ctx.beginPath();
        for (let i = 0; i < 7; i++) {
          const x = ((t * (0.9 + i * 0.13) * u + i * 311) % (w + 500 * u)) - 380 * u;
          const y = h * (0.12 + i * 0.115) + Math.sin(t / 300 + i) * 8 * u;
          ctx.moveTo(x, y);
          ctx.bezierCurveTo(x + 110 * u, y - 16 * u, x + 210 * u, y + 18 * u, x + 340 * u, y - 4 * u);
        }
        ctx.stroke();
      }
      const many = s.inward ? 26 : blow > 0.85 ? 22 * (blow - 0.5) : 0.35 + blow * 1.6;
      if (leaves.length < 42 && Math.random() < many * dt) {
        leaves.push({ x: dir > 0 ? -20 : w * (0.62 + Math.random() * 0.15), y: h * (s.inward ? 0.36 + Math.random() * 0.3 : Math.random() * 0.75), v: 0.7 + Math.random() * 0.7, up: Math.random() * 6.3, turn: Math.random() * 6.3, spin: 3 + Math.random() * 6, size: (4.5 + Math.random() * 6) * u, color: COLORS[Math.floor(Math.random() * COLORS.length)], born: t });
      }
      const shade = 0.3 + 0.7 * s.bright;
      ctx.filter = shade < 0.98 ? `brightness(${shade.toFixed(2)})` : 'none';
      for (let i = leaves.length - 1; i >= 0; i--) {
        const l = leaves[i];
        l.x += dir * l.v * (70 + 430 * blow) * u * dt;
        l.y += (26 + Math.sin(t / 260 + l.up) * 95 * (0.4 + blow)) * u * dt;
        l.turn += l.spin * dt * (0.5 + blow);
        if (l.x > w + 30 || l.x < -40 || l.y > h + 20) {
          leaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.turn);
        ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.sin(l.turn * 1.7)));
        ctx.fillStyle = l.color;
        ctx.beginPath();
        ctx.moveTo(-l.size * 1.5, 0);
        ctx.quadraticCurveTo(0, -l.size * 0.9, l.size * 1.5, 0);
        ctx.quadraticCurveTo(0, l.size * 0.9, -l.size * 1.5, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.filter = 'none';
      // The shower comes and goes within seconds.
      wet = Math.max(0, Math.min(1, wet + (s.rain && !s.inward ? dt / 2.5 : -dt / 2.5)));
      const want = Math.round(Math.min(260, (w * h) / 1500 / (u * u)) * wet);
      while (drops.length < want) drops.push({ x: Math.random() * w * 1.5 - w * 0.5, y: Math.random() * h, v: 0.8 + Math.random() * 0.5, len: 13 + Math.random() * 17, floor: h * (0.6 + Math.random() * 0.4) });
      if (drops.length > want) drops.length = want;
      if (drops.length) {
        const slant = 0.1 + blow * 0.55;
        ctx.strokeStyle = `rgb(${s.bright > 0.5 ? '232 240 250' : '190 205 232'} / ${0.34 + 0.14 * s.bright})`;
        ctx.lineWidth = Math.max(1, 1.3 * u);
        ctx.beginPath();
        for (const d of drops) {
          const fall = d.v * 980 * u * dt;
          d.y += fall;
          d.x += fall * slant;
          if (d.y > d.floor) {
            if (rings.length < 46) rings.push({ x: d.x, y: d.floor, age: 0 });
            d.y = -Math.random() * h * 0.3;
            d.x = Math.random() * w * 1.5 - w * 0.5;
          }
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x - d.len * u * slant, d.y - d.len * u);
        }
        ctx.stroke();
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.age += dt * 3.4;
        if (r.age >= 1) {
          rings.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgb(222 232 245 / ${0.5 * (1 - r.age)})`;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, (1 + r.age * 8) * u, (0.4 + r.age * 2.4) * u, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="rm-street-weather" aria-hidden="true" />;
};

/** Marco, 2027-01-01: "sollte man erstmal gefragt werden: Sicher raus? (Vorsicht: Gefährlich) Ja/Nein". */
export const ExitAsk: React.FC<{ title: string; warning: string; yes: string; no: string; onYes: () => void; onNo: () => void }> = ({ title, warning, yes, no, onYes, onNo }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onNo();
    } else if (e.key === 'Tab') {
      const [a, b] = [...box.current!.querySelectorAll('button')];
      e.preventDefault();
      (document.activeElement === a ? b : a).focus();
    }
  };
  return (
    <div className="rm-exit-ask" onClick={(e) => e.target === e.currentTarget && onNo()}>
      <div ref={box} role="alertdialog" aria-modal="true" aria-labelledby="rm-exit-title" aria-describedby="rm-exit-warning" tabIndex={-1} className="rm-exit-box" onKeyDown={keys}>
        <span className="rm-exit-icon" aria-hidden="true">🌬️</span>
        <h2 id="rm-exit-title">{title}</h2>
        <p id="rm-exit-warning">⚠️ {warning}</p>
        <div>
          <button type="button" className="is-yes" onClick={onYes}>{yes}</button>
          <button type="button" className="is-no" onClick={onNo}>{no}</button>
        </div>
      </div>
    </div>
  );
};
