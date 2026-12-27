import { useEffect, useRef } from 'react';
import { isPowerMode } from '../../lib/powerMode';
import { musicPanelOpen } from '../MusicBar';

// What the three games share: a canvas in its own units that fits its place on
// the screen, a clock that rests in the background, sparks and flying words.

export interface Spark { x: number; y: number; vx: number; vy: number; t: number; color: string }
export interface Word { x: number; y: number; t: number; text: string; color: string; size: number }

export class Fx {
  sparks: Spark[] = [];
  words: Word[] = [];
  shake = 0;
  burst(x: number, y: number, color: string, n = 10, speed = 170) {
    if (!isPowerMode()) n = Math.ceil(n / 2);
    for (let i = 0; i < n && this.sparks.length < 140; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.35 + Math.random() * 0.35, color });
    }
  }
  say(text: string, x: number, y: number, color = '#fff', size = 18) {
    this.words = [...this.words.slice(-5), { x, y, t: 1.1, text, color, size }];
  }
  step(dt: number) {
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 1 - 2 * dt;
      s.vy *= 1 - 2 * dt;
      s.t -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.t > 0);
    for (const w of this.words) {
      w.t -= dt;
      w.y -= 26 * dt;
    }
    this.words = this.words.filter((w) => w.t > 0);
    this.shake = Math.max(0, this.shake - dt * 24);
  }
  draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.min(1, s.t * 3);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const w of this.words) {
      ctx.globalAlpha = Math.min(1, w.t * 2.5);
      ctx.font = `900 ${w.size}px Epilogue, system-ui, sans-serif`;
      ctx.lineWidth = w.size / 5;
      ctx.strokeStyle = 'rgba(12, 5, 30, 0.9)';
      ctx.strokeText(w.text, w.x, w.y);
      ctx.fillStyle = w.color;
      ctx.fillText(w.text, w.x, w.y);
    }
    ctx.restore();
  }
}

/** Steps and draws a canvas of W × H units as large as its box allows. */
export function useTable(W: number, H: number, frame: (dt: number, ctx: CanvasRenderingContext2D, scale: number) => void, fx: React.RefObject<Fx>) {
  const ref = useRef<HTMLCanvasElement>(null);
  const run = useRef(frame);
  run.current = frame;
  useEffect(() => {
    const cv = ref.current!;
    const box = cv.parentElement!;
    const ctx = cv.getContext('2d')!;
    let scale = 1;
    const fit = () => {
      const css = Math.max(0.3, Math.min(box.clientWidth / W, box.clientHeight / H));
      cv.style.width = `${W * css}px`;
      cv.style.height = `${H * css}px`;
      scale = css * Math.min(window.devicePixelRatio || 1, isPowerMode() ? 3 : 2);
      cv.width = Math.round(W * scale);
      cv.height = Math.round(H * scale);
    };
    const sizes = new ResizeObserver(fit);
    sizes.observe(box);
    fit();
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.034, (now - last) / 1000));
      last = now;
      if (document.hidden || musicPanelOpen()) return;
      const f = fx.current;
      f.step(dt);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      if (f.shake > 0) ctx.translate((Math.random() - 0.5) * f.shake, (Math.random() - 0.5) * f.shake);
      run.current(dt, ctx, scale);
      f.draw(ctx);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      sizes.disconnect();
    };
  }, [W, H, fx]);
  return ref;
}

/** A picture that stays the same is drawn once per size. */
export function useStill(W: number, H: number, paint: (ctx: CanvasRenderingContext2D) => void) {
  const kept = useRef<{ scale: number; cv: HTMLCanvasElement } | null>(null);
  return (ctx: CanvasRenderingContext2D, scale: number) => {
    if (kept.current?.scale !== scale) {
      const cv = document.createElement('canvas');
      cv.width = Math.round(W * scale);
      cv.height = Math.round(H * scale);
      const c = cv.getContext('2d')!;
      c.scale(scale, scale);
      paint(c);
      kept.current = { scale, cv };
    }
    ctx.drawImage(kept.current.cv, 0, 0, W, H);
  };
}

/** Where a finger is, in the table's units. */
export const spotOn = (e: { clientX: number; clientY: number }, cv: HTMLCanvasElement, W: number, H: number) => {
  const r = cv.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
};

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
