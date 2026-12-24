import React, { useEffect, useRef } from 'react';
import { isPowerMode } from '../lib/powerMode';

// The tunnel of the time machine, still rushing past behind the time circuits
// and the year (Marco, 2026-12-24: the power of the start "soll erhalten
// bleiben"; before, the board stood in front of an almost empty sky). Streaks
// of light fly out from the middle: full speed while the dials race, slower
// under the year, and once more fast for the flight through it.

const COLORS = ['#ffd36b', '#ff8a1f', '#ffffff', '#19f0ff', '#ff2fa0'];

export const TimeStreaks: React.FC<{ speed: number }> = ({ speed }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const want = useRef(speed);
  want.current = speed;
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext('2d');
    if (!canvas || !c) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const power = isPowerMode();
    const dpr = Math.min(window.devicePixelRatio || 1, power ? 1.5 : 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    c.scale(dpr, dpr);
    c.translate(w / 2, h / 2);
    c.lineCap = 'round';
    const reach = Math.hypot(w, h) / 2;
    const streaks = Array.from({ length: power ? 170 : 110 }, (_, i) => ({
      a: Math.random() * Math.PI * 2,
      z: Math.random(),
      v: 0.6 + Math.random() * 0.8,
      color: COLORS[i % COLORS.length],
    }));
    let now = want.current;
    let last = performance.now();
    let raf = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, Math.max(0, t - last) / 1000);
      last = t;
      now += (want.current - now) * Math.min(1, dt * 6);
      c.clearRect(-w / 2, -h / 2, w, h);
      for (const s of streaks) {
        s.z += dt * s.v * now;
        if (s.z >= 1) {
          s.z %= 1;
          s.a = Math.random() * Math.PI * 2;
        }
        // Near the middle slow and thin, towards the rim fast and wide.
        const r = reach * (0.06 + s.z ** 2.4 * 1.1);
        const tail = Math.max(0.05, 1 - (0.1 + now * 0.16) * (0.4 + s.z));
        c.globalAlpha = Math.min(1, s.z * 2.2) * 0.85;
        c.strokeStyle = s.color;
        c.lineWidth = 0.6 + s.z * 3.4;
        const x = Math.cos(s.a);
        const y = Math.sin(s.a);
        c.beginPath();
        c.moveTo(x * r * tail, y * r * tail);
        c.lineTo(x * r, y * r);
        c.stroke();
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="rm-arrival-streaks" aria-hidden="true" />;
};
