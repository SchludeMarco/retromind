import { playTap } from './uiSounds';
import { vibrate } from './haptics';
import { isPowerMode } from './powerMode';

// The Zeitreise answers every touch (Marco, 2026-10-14: "Es passiert
// wirklich nichts die meiste Zeit … es fehlt gänzlich an Responsivität").
// One layer for the whole app, installed once from App.tsx, so every button,
// card and link reacts the same way in all three designs without each
// component wiring it up:
//
// - Tap: a soft "tock" (lib/uiSounds), a short buzz where phones can, and a
//   ring of light spreading from the finger. On touch screens it waits for
//   the finger to lift without moving, so scrolling over a card stays quiet.
// - Reveal: cards and sections drift up into place as they scroll into view,
//   the ones already on screen one after another.
// - Idle: after a while without a touch the page's "next step" button starts
//   to breathe, so something always invites the next move.
// - Firework: every button press sets off a small firework (Marco, 2026-12-19).
// - Celebrate: a small burst of stars and hearts where a memory was saved.
//
// Elements (or their parents) with data-quiet make no tap sound (they have
// their own, like the time machine's start button); data-no-reveal keeps an
// area out of the reveal. Under prefers-reduced-motion only the sound and
// a calm colour flash remain.

const TAPPABLE =
  'button, a[href], [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="menuitem"], summary, label, select, input[type="checkbox"], input[type="radio"], .rm-tap';
const REVEAL =
  '.retro-card, .rm-stop-header, .rm-phase-nav, .rm-reveal, section, article, [class*="grid"] > button, [class*="grid"] > a, [class*="grid"] > div, ul > li';
const IDLE_MS = 14000;
const MOVE_TOLERANCE = 12;
const MAX_STAGGER = 8;

let installed = false;

const reducedMotion = () => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

function tappable(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const el = target.closest<HTMLElement>(TAPPABLE);
  if (!el) return null;
  if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return null;
  // Text fields and sliders aren't buttons; typing makes no taps.
  if (el.matches('label') && el.querySelector('input[type="text"], input[type="range"], textarea')) return null;
  return el;
}

function ripple(x: number, y: number, el: HTMLElement) {
  const ring = document.createElement('span');
  ring.className = reducedMotion() ? 'rm-ripple is-calm' : 'rm-ripple';
  const rect = el.getBoundingClientRect();
  // A ring as big as the thing tapped (within limits), so a card gets a big
  // soft wave and an icon button a small crisp one.
  const size = Math.max(36, Math.min(220, Math.max(rect.width, rect.height) * 0.9));
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  ring.style.width = ring.style.height = `${size}px`;
  ring.addEventListener('animationend', () => ring.remove());
  document.body.appendChild(ring);
  window.setTimeout(() => ring.remove(), 1000);
}

// Every button press sets off a little firework where the finger was (Marco,
// 2026-12-19: "wenn man auf einen Button klickt, dass quasi sowas wie ein
// Feuerwerk … kommt"): sparks in RetroMind's fire colours shoot out, trail,
// fall with gravity, twinkle and fade, with a short flash in the middle.
// Bigger buttons get a bigger firework. One shared canvas over the page that
// only draws while sparks fly; none at all under prefers-reduced-motion.
const FIREWORK_COLORS = ['#ffd23f', '#ff9a3c', '#ff5a36', '#fff4d6', '#ffb347', '#6fe3ff'];
type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; px: number; py: number };
let fwCanvas: HTMLCanvasElement | null = null;
let fwCtx: CanvasRenderingContext2D | null = null;
let sparks: Spark[] = [];
let flashes: { x: number; y: number; life: number; r: number }[] = [];
let fwRunning = false;
let fwLast = 0;

function fwSurface(): CanvasRenderingContext2D | null {
  if (fwCtx && fwCanvas?.isConnected) return fwCtx;
  const c = document.createElement('canvas');
  c.className = 'rm-firework';
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  fwCanvas = c;
  fwCtx = c.getContext('2d');
  return fwCtx;
}

function fwResize() {
  if (!fwCanvas || !fwCtx) return;
  const dpr = isPowerMode() ? Math.min(2, window.devicePixelRatio || 1) : 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (fwCanvas.width !== Math.round(w * dpr) || fwCanvas.height !== Math.round(h * dpr)) {
    fwCanvas.width = Math.round(w * dpr);
    fwCanvas.height = Math.round(h * dpr);
  }
  fwCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function fwFrame(t: number) {
  const ctx = fwCtx;
  if (!ctx || !fwCanvas) {
    fwRunning = false;
    return;
  }
  const dt = Math.min(0.05, (t - fwLast) / 1000 || 0.016);
  fwLast = t;
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.globalCompositeOperation = 'lighter';
  for (const f of flashes) {
    f.life -= dt;
    const k = Math.max(0, f.life / 0.18);
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
    g.addColorStop(0, `rgba(255,244,214,${0.9 * k})`);
    g.addColorStop(1, 'rgba(255,154,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  flashes = flashes.filter((f) => f.life > 0);
  for (const p of sparks) {
    p.px = p.x;
    p.py = p.y;
    p.vx *= 0.985;
    p.vy = p.vy * 0.985 + 420 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    const k = Math.max(0, p.life / p.max);
    // Twinkle near the end.
    const a = k < 0.35 ? k * (0.6 + 0.4 * Math.sin(t / 30 + p.size * 7)) * 2.8 : 1;
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.lineWidth = p.size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.px - p.vx * dt * 1.5, p.py - p.vy * dt * 1.5);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  sparks = sparks.filter((p) => p.life > 0);
  if (sparks.length || flashes.length) requestAnimationFrame(fwFrame);
  else {
    fwRunning = false;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
}

/** A small firework where a button was pressed. */
export function firework(x: number, y: number, scale = 1) {
  if (typeof document === 'undefined' || reducedMotion()) return;
  if (!fwSurface()) return;
  fwResize();
  const count = Math.round((26 + 22 * scale) * (isPowerMode() ? 1 : 0.5));
  const speed = 170 + 150 * scale;
  const palette = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.25;
    const v = speed * (0.55 + Math.random() * 0.45);
    const max = 0.55 + Math.random() * 0.45 + 0.2 * scale;
    sparks.push({
      x,
      y,
      px: x,
      py: y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 60,
      life: max,
      max,
      // Mostly one colour per burst, sprinkled with the others.
      color: Math.random() < 0.6 ? palette : FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
      size: 1.4 + Math.random() * 1.6,
    });
  }
  // Too many at once (fast tapping) would only cost frames.
  if (sparks.length > 600) sparks = sparks.slice(-600);
  flashes.push({ x, y, life: 0.18, r: 26 + 18 * scale });
  if (!fwRunning) {
    fwRunning = true;
    fwLast = performance.now();
    requestAnimationFrame(fwFrame);
  }
}

function feel() {
  vibrate(6);
}

function respond(el: HTMLElement, x: number, y: number, touch: boolean) {
  if (!el.closest('[data-quiet]')) playTap(true);
  if (touch) feel();
  ripple(x, y, el);
  // Buttons (not cards, links or switches) set off a firework.
  if (el.matches('button, [role="button"]') && !el.closest('[data-no-firework]')) {
    const rect = el.getBoundingClientRect();
    firework(x, y, Math.max(0.6, Math.min(1.6, Math.max(rect.width, rect.height) / 160)));
  }
  // Spring back: a short "boing" after the press (index.css .rm-sprung).
  if (!reducedMotion() && (el.classList.contains('rm-sprung') || getComputedStyle(el).animationName === 'none')) {
    el.classList.remove('rm-sprung');
    void el.offsetWidth;
    el.classList.add('rm-sprung');
    window.setTimeout(() => el.classList.remove('rm-sprung'), 450);
  }
}

function installTaps() {
  let down: { el: HTMLElement; x: number; y: number; at: number } | null = null;
  document.addEventListener(
    'pointerdown',
    (e) => {
      const el = tappable(e.target);
      if (!el) {
        down = null;
        return;
      }
      if (e.pointerType === 'mouse') {
        // A mouse doesn't scroll by dragging: answer at once.
        if (e.button === 0) respond(el, e.clientX, e.clientY, false);
        down = null;
        return;
      }
      down = { el, x: e.clientX, y: e.clientY, at: performance.now() };
    },
    { capture: true, passive: true }
  );
  document.addEventListener(
    'pointerup',
    (e) => {
      if (!down || e.pointerType === 'mouse') return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      if (moved < MOVE_TOLERANCE && performance.now() - down.at < 900) respond(down.el, e.clientX, e.clientY, true);
      down = null;
    },
    { capture: true, passive: true }
  );
  document.addEventListener('pointercancel', () => (down = null), { capture: true, passive: true });
  // iPhones only show :active presses when the page listens for touches.
  document.addEventListener('touchstart', () => {}, { passive: true });
  // Keyboard: Enter / Space on a button sounds like a tap too.
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const el = tappable(e.target);
      if (el && !el.closest('[data-quiet]')) playTap(true);
    },
    { capture: true }
  );
}

function installReveal() {
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      let i = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        io.unobserve(el);
        el.style.setProperty('--rm-rv-delay', `${Math.min(i++, MAX_STAGGER) * 70}ms`);
        el.classList.add('rm-rv-in');
        el.classList.remove('rm-rv');
        const done = () => {
          el.classList.remove('rm-rv-in');
          el.style.removeProperty('--rm-rv-delay');
        };
        el.addEventListener('animationend', done, { once: true });
        window.setTimeout(done, 1600);
      });
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
  );

  const seen = new WeakSet<Element>();
  const scan = (root: ParentNode) => {
    if (reducedMotion()) return;
    root.querySelectorAll<HTMLElement>(REVEAL).forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (el.closest('[data-no-reveal], .rm-fixed, [role="dialog"], .rm-modal')) return;
      // Something nested in an element that reveals itself already moves with it.
      if (el.parentElement?.closest('.rm-rv, .rm-rv-in')) return;
      const style = getComputedStyle(el);
      if (style.position === 'fixed' || style.position === 'sticky') return;
      if (style.animationName && style.animationName !== 'none') return;
      if (style.display === 'contents' || el.offsetHeight === 0) return;
      el.classList.add('rm-rv');
      io.observe(el);
    });
  };

  let queued = false;
  const queueScan = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const root = document.getElementById('rm-stage');
      if (root) scan(root);
    });
  };
  new MutationObserver(queueScan).observe(document.body, { childList: true, subtree: true });
  queueScan();
}

function installIdle() {
  let timer = 0;
  const root = document.documentElement;
  const wake = () => {
    if (root.classList.contains('rm-idle')) root.classList.remove('rm-idle');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => root.classList.add('rm-idle'), IDLE_MS);
  };
  ['pointerdown', 'keydown', 'scroll', 'wheel'].forEach((type) =>
    window.addEventListener(type, wake, { passive: true, capture: true })
  );
  wake();
}

let lastPoint: { x: number; y: number } | null = null;

/** A little burst of stars and hearts at the last tap (or the middle of the screen). */
export function celebrate(point = lastPoint) {
  if (typeof document === 'undefined' || reducedMotion()) return;
  const x = point?.x ?? window.innerWidth / 2;
  const y = point?.y ?? window.innerHeight / 2;
  const burst = document.createElement('div');
  burst.className = 'rm-burst';
  burst.setAttribute('aria-hidden', 'true');
  burst.style.left = `${x}px`;
  burst.style.top = `${y}px`;
  const shapes = ['★', '♥', '✦', '★', '♥', '✧'];
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('span');
    s.textContent = shapes[i % shapes.length];
    const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const dist = 50 + Math.random() * 60;
    s.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    s.style.setProperty('--dy', `${Math.sin(angle) * dist - 30}px`);
    s.style.setProperty('--rot', `${Math.round(Math.random() * 240 - 120)}deg`);
    s.style.animationDelay = `${Math.random() * 60}ms`;
    s.style.fontSize = `${12 + Math.random() * 10}px`;
    burst.appendChild(s);
  }
  document.body.appendChild(burst);
  window.setTimeout(() => burst.remove(), 1300);
}

/** Installs the tap, reveal and idle layer once for the whole page. */
export function installMicroFx() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener(
    'pointerdown',
    (e) => {
      lastPoint = { x: e.clientX, y: e.clientY };
    },
    { capture: true, passive: true }
  );
  installTaps();
  installReveal();
  installIdle();
}
