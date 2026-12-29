import { vibrate, vibrateSoftly, vibrateTick } from './haptics';
import { isNativeApp } from './nativeApp';

// The phone answers every action with a short buzz (Marco, 2026-12-29: "es
// sollte eigentlich immer vibrieren bei irgendeiner Aktion … dass man einfach
// das immersive Gefühl hat, da geht irgendwas"). One layer for the whole
// page, installed by the Zeitreise (App.tsx) and the Gaming edition
// (gaming/GamingApp.tsx). Moments with a buzz of their own play it on top.

// Really every action (Marco, 2026-12-29: "Habe doch gesagt ALLE Aktionen,
// oder?"): a tap next to a button, a long press, a swipe over a game, a
// choice in a list and the back button answer too.

const TAPPABLE =
  'button, a[href], [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="menuitem"], [role="option"], summary, label, select, input, textarea, .rm-tap';
const MOVE_TOLERANCE = 12;
const TICK_EVERY_MS = 110;
/** Swiping and scrolling: one tick per this many pixels of finger travel. */
const SWIPE_TICK_PX = 70;
const TYPED = 'textarea, input:not([type="checkbox"], [type="radio"])';
/** Away at least this long: coming back feels like a new start. */
const AWAY_MS = 5000;

/** Exact work (aiming at pool, games drawn on a canvas): it ticks, and the picture stays still. */
const STILL = '[data-still], canvas';

let installed = false;

function feel(target: EventTarget | null) {
  const el = target instanceof Element ? target : null;
  if (el?.closest(STILL)) return vibrateTick(true);
  const button = el?.closest<HTMLElement>(TAPPABLE);
  const works = button
    ? !(button as HTMLButtonElement).disabled && button.getAttribute('aria-disabled') !== 'true'
    : !!el && getComputedStyle(el).cursor === 'pointer';
  // Things that do something push, everything else gives a light tick.
  if (works) vibrateSoftly(20);
  else vibrateTick();
}

export function installTapFeel() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  let down: { x: number; y: number } | null = null;
  const passive = { capture: true, passive: true } as const;
  document.addEventListener(
    'pointerdown',
    (e) => {
      down = null;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // Where nothing can scroll (game pads), the press itself is the action.
      if (e.pointerType !== 'mouse' && e.target instanceof Element && getComputedStyle(e.target).touchAction !== 'none') down = { x: e.clientX, y: e.clientY };
      else feel(e.target);
    },
    passive
  );
  // Elsewhere once the finger lifts without moving: a swipe has its own ticks.
  document.addEventListener(
    'pointerup',
    (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < MOVE_TOLERANCE) feel(e.target);
      down = null;
    },
    passive
  );
  // A long press on a picture or a text opens the phone's own menu.
  document.addEventListener(
    'pointercancel',
    () => (down = null),
    passive
  );
  document.addEventListener(
    'contextmenu',
    (e) => {
      if (down) feel(e.target);
      down = null;
    },
    passive
  );

  let lastTick = 0;
  const tick = (still = false) => {
    const now = performance.now();
    if (now - lastTick < TICK_EVERY_MS) return false;
    lastTick = now;
    vibrateTick(still);
    return true;
  };

  // Sliders tick under the finger while they move, and so does every letter typed.
  document.addEventListener(
    'input',
    (e) => {
      if (e.isTrusted && e.target instanceof Element && e.target.matches(TYPED)) tick();
    },
    passive
  );
  // A choice from a list: the phone shows it outside the page.
  document.addEventListener(
    'change',
    (e) => {
      if (e.isTrusted && e.target instanceof HTMLSelectElement) vibrateSoftly(20);
    },
    passive
  );
  // The phone's back button or gesture.
  window.addEventListener('popstate', () => vibrateSoftly(20));

  // Swiping through the room or scrolling a page ticks like a notched wheel.
  // Touch events, because pointer events end once the browser scrolls.
  let swipe: { x: number; y: number; way: number; still: boolean } | null = null;
  document.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      // Sliders tick above.
      const slider = e.target instanceof Element && e.target.closest('input[type="range"]');
      swipe = slider ? null : { x: t.clientX, y: t.clientY, way: 0, still: e.target instanceof Element && !!e.target.closest(STILL) };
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
      if (swipe.way >= SWIPE_TICK_PX && tick(swipe.still)) swipe.way = 0;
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
