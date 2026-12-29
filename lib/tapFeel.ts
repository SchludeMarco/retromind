import { vibrate, vibrateSoftly, vibrateTick } from './haptics';
import { isNativeApp } from './nativeApp';

// The phone answers every action with a short buzz (Marco, 2026-12-29: "es
// sollte eigentlich immer vibrieren bei irgendeiner Aktion … dass man einfach
// das immersive Gefühl hat, da geht irgendwas"). One layer for the whole
// page, installed by the Zeitreise (App.tsx) and the Gaming edition
// (gaming/GamingApp.tsx). Moments with a buzz of their own play it on top.

const TAPPABLE =
  'button, a[href], [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="menuitem"], [role="option"], summary, label, select, input[type="checkbox"], input[type="radio"], .rm-tap, input, textarea';
const MOVE_TOLERANCE = 12;
const SLIDER_TICK_MS = 110;
/** Swiping and scrolling: one tick per this many pixels of finger travel. */
const SWIPE_TICK_PX = 120;
const TEXT_FIELD = 'textarea, input:not([type="range"], [type="checkbox"], [type="radio"])';
/** Away at least this long: coming back feels like a new start. */
const AWAY_MS = 5000;

/** Buttons for exact work (aiming at pool): they tick, and the picture stays still. */
const STILL = '[data-still]';

let installed = false;

function reacts(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const el = target.closest<HTMLElement>(TAPPABLE);
  if (el) return !(el as HTMLButtonElement).disabled && el.getAttribute('aria-disabled') !== 'true';
  // Things one can tap without being a button (cards, pictures, the room).
  return getComputedStyle(target).cursor === 'pointer';
}

export function installTapFeel() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  let down: { x: number; y: number; at: number } | null = null;
  const passive = { capture: true, passive: true } as const;
  document.addEventListener(
    'pointerdown',
    (e) => {
      down = e.pointerType !== 'mouse' && reacts(e.target) ? { x: e.clientX, y: e.clientY, at: performance.now() } : null;
    },
    passive
  );
  // Only once the finger lifts without moving, so scrolling stays quiet.
  document.addEventListener(
    'pointerup',
    (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < MOVE_TOLERANCE && performance.now() - down.at < 900) {
        if (e.target instanceof Element && e.target.closest(STILL)) vibrateTick();
        else vibrateSoftly(20);
      }
      down = null;
    },
    passive
  );
  document.addEventListener('pointercancel', () => (down = null), passive);

  // Sliders tick under the finger while they move, and so does every letter typed.
  let lastTick = 0;
  document.addEventListener(
    'input',
    (e) => {
      if (!(e.target instanceof Element) || !e.isTrusted) return;
      if (!e.target.matches(TEXT_FIELD) && !e.target.matches('input[type="range"]')) return;
      const now = performance.now();
      if (now - lastTick < SLIDER_TICK_MS) return;
      lastTick = now;
      vibrateTick();
    },
    passive
  );

  // Swiping through the room or scrolling a page ticks like a notched wheel.
  // Touch events, because pointer events end once the browser scrolls. The
  // games on a canvas have their own buzzes, sliders tick above.
  let swipe: { x: number; y: number; way: number } | null = null;
  document.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      const own = e.target instanceof Element && e.target.closest('canvas, input[type="range"]');
      swipe = e.touches.length === 1 && !own ? { x: t.clientX, y: t.clientY, way: 0 } : null;
    },
    passive
  );
  document.addEventListener(
    'touchmove',
    (e) => {
      if (!swipe) return;
      const t = e.touches[0];
      swipe.way += Math.hypot(t.clientX - swipe.x, t.clientY - swipe.y);
      swipe.x = t.clientX;
      swipe.y = t.clientY;
      const now = performance.now();
      if (swipe.way < SWIPE_TICK_PX || now - lastTick < SLIDER_TICK_MS) return;
      swipe.way = 0;
      lastTick = now;
      vibrateTick();
    },
    passive
  );

  // Android keeps the app alive in the background, so reopening it often
  // isn't a fresh start: it still says hello.
  if (isNativeApp()) {
    let hiddenAt = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) vibrate([70, 60, 160]);
    });
  }
}
