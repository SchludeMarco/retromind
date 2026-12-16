import React, { useRef, useState } from 'react';

// Swipe sideways to skip songs (Marco, 2026-12-16: "Im Player möchte ich auch
// durch Wischen vor und zurückschalten können"): to the left plays the next
// song, to the right the one before, like in music apps. Used by the music bar
// (components/MusicMini) and the music panel (components/MusicDock), so it
// works in the Zeitreise, the gaming hall and Back to the Future alike.
// A swipe that counted swallows the click that follows, so the bar's title
// doesn't open the panel at the end of a swipe. The element gets
// `touch-action: pan-y` (class rm-swipe), so pages still scroll up and down.

const MIN_DX = 45; // px sideways before it counts
const RATIO = 1.4; // clearly more sideways than up or down

export type SwipeDir = 'next' | 'prev';

export function useSwipe(onNext: () => void, onPrev: () => void, enabled: boolean) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const swallow = useRef(false);
  // Last swipe, for a short slide of the song line.
  const [swiped, setSwiped] = useState<{ dir: SwipeDir; n: number } | null>(null);

  const handlers = {
    onPointerDown: (e: React.PointerEvent) => {
      if (!enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      // Sliders (song position, volume) and scrolling lists keep their own drag.
      if ((e.target as Element | null)?.closest?.('input, textarea, select, .music-dock-hits, .rm-no-swipe')) return;
      start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    },
    onPointerUp: (e: React.PointerEvent) => {
      const s = start.current;
      start.current = null;
      if (!enabled || !s || s.id !== e.pointerId) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.abs(dx) < MIN_DX || Math.abs(dx) < Math.abs(dy) * RATIO) return;
      const dir: SwipeDir = dx < 0 ? 'next' : 'prev';
      swallow.current = true;
      window.setTimeout(() => (swallow.current = false), 400);
      try {
        navigator.vibrate?.(8);
      } catch {
        /* not supported */
      }
      setSwiped((old) => ({ dir, n: (old?.n ?? 0) + 1 }));
      if (dir === 'next') onNext();
      else onPrev();
    },
    onPointerCancel: () => {
      start.current = null;
    },
    onClickCapture: (e: React.MouseEvent) => {
      if (!swallow.current) return;
      swallow.current = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };

  return { handlers, swiped };
}
