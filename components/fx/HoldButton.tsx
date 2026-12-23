import React, { useEffect, useRef, useState } from 'react';
import { tr } from '../../lib/i18n';
import { vibrate } from '../../lib/haptics';

/**
 * A button for things that can't be undone: it only acts once it was held
 * until it is full. Works the same with the finger, the mouse and Enter or
 * Space. A screen reader's tap can't hold, so it is asked with `question`.
 */
export const HoldButton: React.FC<{
  onConfirm: () => void;
  /** Leave out when onConfirm asks by itself. */
  question?: string;
  ms?: number;
  className?: string;
  disabled?: boolean;
  label?: string;
  /** What the button says after a tap that was too short. */
  hint?: string;
  children: React.ReactNode;
  'data-nav'?: boolean;
}> = ({ onConfirm, question, ms = 1200, className = '', disabled, label, hint = tr('Keep holding …', 'Gedrückt halten …'), children, ...rest }) => {
  const [holding, setHolding] = useState(false);
  const [short, setShort] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const hintTimer = useRef<number | undefined>(undefined);
  // True from the press until just after its click, which must not ask again.
  const pressed = useRef(false);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(hintTimer.current);
    },
    []
  );

  const start = () => {
    if (disabled || timer.current) return;
    pressed.current = true;
    window.clearTimeout(hintTimer.current);
    setHolding(true);
    setShort(false);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      vibrate(30);
      onConfirm();
    }, ms);
  };
  const stop = (tooShort: boolean) => {
    window.setTimeout(() => (pressed.current = false), 50);
    if (!timer.current) return;
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
    if (!tooShort) return;
    setShort(true);
    hintTimer.current = window.setTimeout(() => setShort(false), 2000);
  };

  return (
    <button
      type="button"
      {...rest}
      disabled={disabled}
      aria-label={label}
      title={tr('Hold to confirm', 'Zum Bestätigen gedrückt halten')}
      className={`rm-hold ${holding ? 'is-holding' : ''} ${className}`}
      style={{ ['--rm-hold-ms' as string]: `${ms}ms` }}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={() => stop(true)}
      onPointerLeave={() => stop(false)}
      onPointerCancel={() => stop(false)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        stop(true);
      }}
      onBlur={() => stop(false)}
      onClick={() => {
        if (!pressed.current && (!question || window.confirm(question))) onConfirm();
      }}
    >
      <span className="rm-hold-fill" aria-hidden="true" />
      <span className="rm-hold-label">{short ? hint : children}</span>
    </button>
  );
};
