import './magicFx.css';

// The ten small animations Marco wanted all over RetroMind (2026-12-23, from a
// reel about website animations). This file holds the ones that work for a
// whole app at once, installed from App.tsx and gaming/GamingApp.tsx:
//
// - Magnetic button: big buttons lean towards the mouse, or follow the finger
//   while it rests on them, and spring back.
// - Tab pill glide: in every tab list (and every [data-glide] row) the
//   highlight slides over to the tab you picked.
// - Velocity tilt: cards in a [data-tilt] row or grid lean into the scrolling,
//   the faster the more.
// - Origin-aware window: growFromTap() lets a window grow out of the spot that
//   was tapped (components/Modal).
//
// The others are components: ToggleKnob (squash), HoldButton (hold to
// confirm), ProgressButton, Skeleton (handoff), LiquidHeart in FavoriteSongs,
// and the search in phases/GlossarySection.
//
// Everything only moves, turns, scales and fades, so it also runs lightly with
// the power mode off, and nothing runs while nothing is touched.
// Under prefers-reduced-motion none of it moves.

export const reducedMotion = (): boolean => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

const SPRING = 'cubic-bezier(0.3, 1.7, 0.5, 1)';

// --- magnetic button -------------------------------------------------------

const MAGNETIC = '.retro-button, .rm-next, .rm-cta-breathe, .rmt-go, .rm-lq-go, .rm-magnetic, .px-btn.big';
const PULL = 0.22;
const MAX_PULL = 9;

function installMagnet() {
  let held: HTMLElement | null = null;
  let home = { x: 0, y: 0 };
  const letGo = () => {
    const el = held;
    held = null;
    if (!el) return;
    const from = el.style.translate;
    el.style.translate = '';
    if (from) el.animate([{ translate: from }, { translate: '0px 0px' }], { duration: 420, easing: SPRING });
  };
  const follow = (e: PointerEvent) => {
    if (!held) return;
    const cap = (n: number) => Math.max(-MAX_PULL, Math.min(MAX_PULL, n * PULL));
    held.style.translate = `${cap(e.clientX - home.x).toFixed(1)}px ${cap(e.clientY - home.y).toFixed(1)}px`;
  };
  const grab = (e: PointerEvent) => {
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>(MAGNETIC) : null;
    if (el === held) return;
    letGo();
    if (!el || (el as HTMLButtonElement).disabled || el.classList.contains('rm-hold') || reducedMotion()) return;
    // A button that is already placed with `translate` keeps its place.
    if (getComputedStyle(el).translate !== 'none') return;
    const r = el.getBoundingClientRect();
    home = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    held = el;
  };
  const opts = { capture: true, passive: true };
  document.addEventListener('pointerover', (e) => e.pointerType === 'mouse' && grab(e), opts);
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    grab(e);
    follow(e);
  }, opts);
  document.addEventListener('pointermove', follow, opts);
  document.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && letGo(), opts);
  document.addEventListener('pointercancel', letGo, opts);
  document.documentElement.addEventListener('pointerleave', letGo);
}

// --- tab pill glide --------------------------------------------------------

const ON = ':is([aria-selected="true"], [aria-pressed="true"])';

function installTabGlide() {
  document.addEventListener(
    'click',
    (e) => {
      if (!(e.target instanceof Element) || reducedMotion()) return;
      const tab = e.target.closest<HTMLElement>('button');
      const row = tab?.closest<HTMLElement>('[role="tablist"], [data-glide]');
      const old = row?.querySelector<HTMLElement>(ON);
      if (!tab || !row || !old || old === tab) return;
      const from = old.getBoundingClientRect();
      const scrolled = row.scrollLeft;
      // The app has drawn the new tab by the next frame.
      requestAnimationFrame(() => {
        const now = row.isConnected ? row.querySelector<HTMLElement>(ON) : null;
        if (!now || now === old) return;
        glide(row, from, now, scrolled - row.scrollLeft);
      });
    },
    { capture: true }
  );
}

function glide(row: HTMLElement, from: DOMRect, now: HTMLElement, shift: number) {
  row.querySelectorAll('.rm-glide-pill').forEach((p) => p.remove());
  const to = now.getBoundingClientRect();
  const box = row.getBoundingClientRect();
  const look = getComputedStyle(now);
  const pill = document.createElement('span');
  pill.className = 'rm-glide-pill';
  pill.setAttribute('aria-hidden', 'true');
  pill.style.background = look.backgroundColor;
  pill.style.borderRadius = look.borderRadius;
  pill.style.left = `${to.left - box.left - row.clientLeft + row.scrollLeft}px`;
  pill.style.top = `${to.top - box.top - row.clientTop + row.scrollTop}px`;
  pill.style.width = `${to.width}px`;
  pill.style.height = `${to.height}px`;
  // Only now: measuring above needs the real background.
  row.classList.add('rm-gliding');
  row.appendChild(pill);
  const run = pill.animate(
    [
      { transform: `translate(${from.left + shift - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})` },
      { transform: 'none' },
    ],
    { duration: 300, easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)' }
  );
  const done = () => {
    pill.remove();
    if (!row.querySelector('.rm-glide-pill')) row.classList.remove('rm-gliding');
  };
  run.onfinish = done;
  run.oncancel = done;
}

// --- velocity tilt ---------------------------------------------------------

const MAX_TILT = 14;

function installTilt() {
  const last = new WeakMap<EventTarget, { pos: number; at: number }>();
  const tilt = new Map<HTMLElement, number>();
  let running = false;

  const frame = () => {
    tilt.forEach((deg, el) => {
      const next = deg * 0.86;
      if (Math.abs(next) < 0.15 || !el.isConnected) {
        el.style.removeProperty('--rm-tilt');
        el.classList.remove('is-tilting');
        tilt.delete(el);
        return;
      }
      tilt.set(el, next);
      el.style.setProperty('--rm-tilt', `${next.toFixed(2)}deg`);
    });
    running = tilt.size > 0;
    if (running) requestAnimationFrame(frame);
  };

  document.addEventListener(
    'scroll',
    (e) => {
      if (!e.target) return;
      const page = e.target === document;
      const el = e.target as HTMLElement;
      if (!page && el.dataset?.tilt !== 'x') return;
      const pos = page ? window.scrollY : el.scrollLeft;
      const at = performance.now();
      const before = last.get(e.target);
      last.set(e.target, { pos, at });
      // After a pause (or a jump of the page) there is no speed to show yet.
      if (!before || at - before.at > 120 || reducedMotion()) return;
      const speed = (pos - before.pos) / Math.max(8, at - before.at);
      const want = Math.max(-MAX_TILT, Math.min(MAX_TILT, speed * 5));
      const rows = page ? document.querySelectorAll<HTMLElement>('[data-tilt="y"]') : [el];
      rows.forEach((row) => {
        if (page) {
          const r = row.getBoundingClientRect();
          if (r.bottom < 0 || r.top > window.innerHeight) return;
        }
        tilt.set(row, (tilt.get(row) ?? 0) * 0.6 + want * 0.4);
        row.classList.add('is-tilting');
      });
      if (!running && tilt.size) {
        running = true;
        requestAnimationFrame(frame);
      }
    },
    { capture: true, passive: true }
  );
}

// --- origin-aware window ---------------------------------------------------

let tap: { x: number; y: number; at: number } | null = null;

/** Lets a window that just opened grow out of the spot that was tapped. */
export function growFromTap(node: HTMLElement | null) {
  if (!node || !tap || performance.now() - tap.at > 1200 || reducedMotion()) return;
  const r = node.getBoundingClientRect();
  // Its middle stays put whatever the opening animation does to its size.
  const x = tap.x - (r.left + r.width / 2) + node.offsetWidth / 2;
  const y = tap.y - (r.top + r.height / 2) + node.offsetHeight / 2;
  node.style.transformOrigin = `${x}px ${y}px`;
  node.animate(
    [
      { transform: 'scale(0.12)', opacity: 0 },
      { opacity: 1, offset: 0.45 },
      { transform: 'scale(1)', opacity: 1 },
    ],
    { duration: 340, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' }
  );
}

let installed = false;

/** Installs the app-wide animations once per page. */
export function installMagicFx() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  document.addEventListener('pointerdown', (e) => (tap = { x: e.clientX, y: e.clientY, at: performance.now() }), { capture: true, passive: true });
  // The keyboard opens windows from the button it is on.
  document.addEventListener(
    'keydown',
    (e) => {
      if ((e.key !== 'Enter' && e.key !== ' ') || !(e.target instanceof Element)) return;
      const r = e.target.getBoundingClientRect();
      tap = { x: r.left + r.width / 2, y: r.top + r.height / 2, at: performance.now() };
    },
    { capture: true }
  );
  if (typeof Element.prototype.animate !== 'function') return;
  installMagnet();
  installTabGlide();
  installTilt();
}
