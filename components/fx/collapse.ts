/** What is deleted slides away, and the rest closes up smoothly. */
export function collapse(el: HTMLElement | null | undefined): Promise<void> {
  if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();
  const s = getComputedStyle(el);
  el.style.overflow = 'hidden';
  const full = { height: `${el.offsetHeight}px`, marginTop: s.marginTop, marginBottom: s.marginBottom, paddingTop: s.paddingTop, paddingBottom: s.paddingBottom };
  const none = { height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' };
  return el
    .animate(
      [
        { ...full, opacity: 1, transform: 'none' },
        { ...full, opacity: 0, transform: 'translateX(40px) scale(0.96)', offset: 0.45 },
        { ...none, opacity: 0, transform: 'translateX(40px) scale(0.96)' },
      ],
      { duration: 420, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'forwards' }
    )
    .finished.then(() => undefined, () => undefined);
}
