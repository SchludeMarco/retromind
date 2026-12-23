// Scrolls to a part of a page that is only just being built. What lies above it
// (the next step, the year, a lazily loaded corner) still grows for a moment,
// so the part is held at the top until things settle or someone takes over.
const HOLD = 2500;
const TAKE_OVER = ['pointerdown', 'wheel', 'touchstart', 'keydown'] as const;

/** @returns stops holding it (for an effect's cleanup). */
export function bringIntoView(id: string): () => void {
  const show = () => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'instant' });
  const sizes = new ResizeObserver(show);
  const stop = () => {
    sizes.disconnect();
    window.clearTimeout(timer);
    TAKE_OVER.forEach((t) => window.removeEventListener(t, stop));
  };
  const timer = window.setTimeout(stop, HOLD);
  TAKE_OVER.forEach((t) => window.addEventListener(t, stop, { passive: true }));
  show();
  sizes.observe(document.body);
  return stop;
}
