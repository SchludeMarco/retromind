import React, { useEffect, useRef } from 'react';
import { tr } from '../../../lib/i18n';

// On-screen controls for the mini games (Davie's feedback, 2026-11-29:
// "Gamepad bei den Games ist noch Müll … unnatürliche Steuerung").
// Buttons react the moment a finger lands (not when it lifts, like a plain
// click), held direction buttons repeat like a real joypad, and a long press
// never opens the phone's copy or context menu.

const noMenu = (e: React.SyntheticEvent) => e.preventDefault();

/** A button that acts on touch-down. Keyboard (Enter/Space) still works through click. */
export const press = (act: () => void) => ({
  onPointerDown: (e: React.PointerEvent) => {
    if (e.button > 0) return;
    e.preventDefault();
    act();
  },
  // A click with detail 0 comes from the keyboard; pointer clicks already acted.
  onClick: (e: React.MouseEvent) => {
    if (e.detail === 0) act();
  },
  onContextMenu: noMenu,
});

/** Like press, but keeps going while held: first repeat after 170 ms, then every 75 ms. */
export function useRepeat() {
  const timer = useRef<number | undefined>(undefined);
  const stop = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  };
  useEffect(() => stop, []);
  return (act: () => void, first = 170, every = 75) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button > 0) return;
      e.preventDefault();
      stop();
      act();
      const again = (wait: number) => {
        timer.current = window.setTimeout(() => {
          act();
          again(every);
        }, wait);
      };
      again(first);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onClick: (e: React.MouseEvent) => {
      if (e.detail === 0) act();
    },
    onContextMenu: noMenu,
  });
}

/** A button held down like a key: on while the finger is on it. */
export const holdKey = (set: (down: boolean) => void) => ({
  onPointerDown: (e: React.PointerEvent) => {
    if (e.button > 0) return;
    e.preventDefault();
    // Sliding the thumb off the button lets go of it, as on a real pad.
    (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
    set(true);
  },
  onPointerUp: () => set(false),
  onPointerLeave: () => set(false),
  onPointerCancel: () => set(false),
  onContextMenu: noMenu,
});

type Dir = 'up' | 'down' | 'left' | 'right';

/** A cross-shaped D-pad like on a real controller, with an optional middle button. */
export const DPad: React.FC<{
  onDir: (d: Dir) => void;
  repeat?: boolean;
  mid?: React.ReactNode;
  onMid?: () => void;
}> = ({ onDir, repeat, mid, onMid }) => {
  const rep = useRepeat();
  const btn = (d: Dir) => (repeat ? rep(() => onDir(d)) : press(() => onDir(d)));
  return (
    <div className="game-pad dpad">
      <button className="px-btn pad-up" {...btn('up')} aria-label={tr('Up', 'Hoch')}>
        ▲
      </button>
      <button className="px-btn pad-left" {...btn('left')} aria-label={tr('Left', 'Links')}>
        ◄
      </button>
      {onMid ? (
        <button className="px-btn pad-mid" {...press(onMid)}>
          {mid}
        </button>
      ) : (
        <span className="pad-mid pad-hub" aria-hidden="true" />
      )}
      <button className="px-btn pad-right" {...btn('right')} aria-label={tr('Right', 'Rechts')}>
        ►
      </button>
      <button className="px-btn pad-down" {...btn('down')} aria-label={tr('Down', 'Runter')}>
        ▼
      </button>
    </div>
  );
};
