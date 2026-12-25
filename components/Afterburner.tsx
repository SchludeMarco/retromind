import React, { useEffect, useRef } from 'react';
import { effectLevel } from '../lib/powerMode';
import { tr } from '../lib/i18n';

// The fire of the afterburner over the room (lib/landing.ts): while the button
// is held (level, 0 … 1) flames climb from the bottom edge; when stage 2
// lights, two blue-white jets with their shock diamonds shoot up, streaks of
// speed fly out of the middle and sparks rain. Drawn small and added on top of
// the room from a few ready-made spots of light, so a phone keeps up.
// TAME: smaller flames and jets since 2026-12-25 (Marco: "nicht mehr so brutal").

const TAME = 0.55;
const SCALE = { eco: 0.25, normal: 0.36, power: 0.5 };
const MANY = { eco: 0.45, normal: 0.8, power: 1.8 };
interface Bit { x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; hot: number }

function spot(stops: [number, string][]): HTMLCanvasElement {
  const s = document.createElement('canvas');
  s.width = s.height = 64;
  const c = s.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return s;
}

export const Afterburner: React.FC<{ level: React.RefObject<number>; lit: boolean; ms: number }> = ({ level, lit, ms }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const litAt = useRef(0);
  useEffect(() => {
    litAt.current = lit ? performance.now() : 0;
  }, [lit]);
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext('2d');
    if (!canvas || !c) return;
    const level_ = effectLevel();
    const scale = SCALE[level_];
    const px = scale / 0.5; // the sizes below are meant for half size
    let w = 1;
    let h = 1;
    // The room shrinks back into its card while it burns: measured again, or
    // the flames were squeezed.
    const fit = () => {
      // The card reaches below the bar at the bottom: the fire stands on what one sees of it.
      const room = canvas.parentElement!.getBoundingClientRect();
      const bar = document.documentElement.classList.contains('rm-landing') ? null : document.querySelector('.rm-album-tabs')?.getBoundingClientRect();
      const floor = Math.min(window.innerHeight, bar?.height ? bar.top : window.innerHeight);
      const cut = Math.max(0, room.bottom - floor);
      canvas.style.height = cut > 0 && cut < room.height * 0.6 ? `${Math.round(room.height - cut)}px` : '';
      const [nw, nh] = [Math.max(1, Math.round(canvas.clientWidth * scale)), Math.max(1, Math.round(canvas.clientHeight * scale))];
      if (nw === w && nh === h) return;
      bits = bits.map((b) => ({ ...b, x: (b.x * nw) / w, y: (b.y * nh) / h }));
      canvas.width = w = nw;
      canvas.height = h = nh;
    };
    let bits: Bit[] = [];
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(canvas.parentElement!);
    window.addEventListener('scroll', fit, { passive: true });
    const fire = spot([[0, 'rgba(255,240,190,.95)'], [0.25, 'rgba(255,170,50,.7)'], [0.6, 'rgba(255,70,10,.28)'], [1, 'rgba(160,10,0,0)']]);
    const blue = spot([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(120,200,255,.8)'], [0.6, 'rgba(50,90,255,.3)'], [1, 'rgba(40,20,200,0)']]);
    // The jet itself is deep blue, so the white diamonds in it stand out.
    const jet = spot([[0, 'rgba(120,190,255,.75)'], [0.3, 'rgba(40,110,255,.6)'], [0.65, 'rgba(70,40,255,.28)'], [1, 'rgba(90,10,200,0)']]);
    const many = MANY[level_];
    let last = performance.now();
    let owed = 0;
    let raf = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      const t = litAt.current ? (now - litAt.current) / 1000 : -1;
      const long = ms / 1000;
      // Stage 2 burns at full power and dies down at the end.
      const power = t < 0 ? 0 : Math.max(0, Math.min(1, (long - t) / 1.2));
      const k = t < 0 ? level.current : 0;
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.clearRect(0, 0, w, h);
      if (k <= 0 && power <= 0 && !bits.length) return;
      c.globalCompositeOperation = 'lighter';
      // A glow from below.
      if (k > 0 || power > 0) {
        const up = h * (0.12 + 0.4 * k + 0.5 * power) * TAME;
        const g = c.createLinearGradient(0, h, 0, h - up);
        g.addColorStop(0, power ? `rgba(90,150,255,${0.55 * power})` : `rgba(255,110,20,${0.55 * k})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(0, h - up, w, up);
      }
      owed += dt * many * (k > 0 ? 30 + 110 * k : power * 130);
      while (owed > 1) {
        owed--;
        if (power > 0) {
          // Sparks out of the jets.
          const side = Math.random() < 0.5 ? 0.16 : 0.84;
          bits.push({ x: w * side, y: h * (0.75 + Math.random() * 0.22), vx: (Math.random() - 0.5) * w, vy: -h * TAME * (0.3 + Math.random() * 1.1), r: (2 + Math.random() * 4) * px, life: 0.5 + Math.random() * 0.6, age: 0, hot: Math.random() < 0.5 ? 1 : 0 });
        } else {
          bits.push({ x: Math.random() * w, y: h + 8, vx: (Math.random() - 0.5) * w * 0.12, vy: -h * TAME * (0.16 + 0.95 * k * k) * (0.6 + Math.random() * 0.8), r: Math.min(w, h * 0.55) * (0.06 + 0.1 * Math.random() + 0.06 * k), life: 0.55 + Math.random() * 0.45, age: 0, hot: k > 0.85 && Math.random() < 0.4 ? 1 : 0 });
        }
      }
      bits = bits.filter((b) => (b.age += dt) < b.life);
      for (const b of bits) {
        const a = b.age / b.life;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const r = b.r * (1 - a * 0.7);
        c.globalAlpha = Math.min(1, a * 6) * (1 - a);
        c.drawImage(b.hot ? blue : fire, b.x - r, b.y - r * 1.5, r * 2, r * 3);
      }
      if (power > 0) {
        // Speed: streaks out of the middle.
        c.strokeStyle = '#cfe6ff';
        c.lineWidth = 1.2 * px;
        const reach = Math.hypot(w, h) / 2;
        c.beginPath();
        for (let i = 0; i < 46; i++) {
          const a = i * 2.399;
          const z = (i * 0.137 + t * (1.4 + (i % 5) * 0.25)) % 1;
          const r0 = reach * (0.3 + z * z);
          const r1 = r0 + reach * 0.22 * z;
          c.moveTo(w / 2 + Math.cos(a) * r0, h * 0.45 + Math.sin(a) * r0);
          c.lineTo(w / 2 + Math.cos(a) * r1, h * 0.45 + Math.sin(a) * r1);
        }
        c.globalAlpha = 0.25 * power;
        c.stroke();
        // The two jets, thrown up from the bottom, with their diamonds.
        const grow = Math.min(1, t / 0.18);
        for (const side of [0.16, 0.84]) {
          const x = w * side;
          const tall = h * 0.92 * TAME * grow * (0.35 + 0.65 * power) * (0.96 + 0.04 * Math.sin(now / 17));
          const wide = w * 0.17 * (0.5 + 0.5 * power);
          c.globalAlpha = 0.4 * power;
          c.drawImage(fire, x - wide * 1.6, h - tall * 0.55, wide * 3.2, tall);
          c.globalAlpha = power;
          c.drawImage(jet, x - wide * 0.85, h - tall, wide * 1.7, tall * 1.7);
          for (let i = 0; i < 6; i++) {
            const y = h - tall * (0.06 + i * 0.135);
            const r = wide * (0.42 - i * 0.045) * (0.9 + 0.1 * Math.sin(now / 23 + i));
            c.drawImage(blue, x - r * 0.75, y - r * 0.5, r * 1.5, r);
          }
        }
        // The blast wave.
        for (const [late, color] of [[0, '#ffffff'], [0.12, '#7fc4ff'], [0.26, '#ff8a1f']] as const) {
          const q = (t - late) / 0.8;
          if (q <= 0 || q >= 1) continue;
          c.globalAlpha = 0.45 * (1 - q) ** 1.5;
          c.strokeStyle = color;
          c.lineWidth = (3 + 12 * q) * px;
          c.beginPath();
          c.arc(w / 2, h * 0.8, reach * 1.7 * q ** 0.6, 0, Math.PI * 2);
          c.stroke();
        }
      }
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      window.removeEventListener('scroll', fit);
    };
  }, [level, ms]);
  return (
    <>
      <canvas ref={ref} className="rm-burner" aria-hidden="true" />
      {lit && <p className="rm-burner-stage" aria-hidden="true">{tr('Stage 2', 'Stufe 2')}</p>}
    </>
  );
};
