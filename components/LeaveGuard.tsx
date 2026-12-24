import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../lib/i18n';
import './leaveGuard.css';

// The phone's back button in the Stube (Marco, 2026-12-24): there is nothing
// left to step back to, so it used to close RetroMind at once, even in the
// middle of the landing. One step in the history stands guard: the first press
// only uses it up and says so, the second one leaves. The guard is set up again
// by the next tap; Chrome skips steps that a page adds without one.

const KEY = 'rmHome';
const SHOW_MS = 3000;

export const LeaveGuard: React.FC<{ active: boolean }> = ({ active }) => {
  const [asking, setAsking] = useState(false);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    let timer: number | undefined;
    const hide = () => {
      window.clearTimeout(timer);
      setAsking(false);
    };
    // Before the app itself reacts to the tap: a page or sheet it opens lies on top.
    const onClick = () => {
      if (!activeRef.current) return;
      hide();
      try {
        if (!window.history.state?.[KEY]) window.history.pushState({ ...(window.history.state || {}), [KEY]: true }, '');
      } catch {
        /* no history: the back button leaves as before */
      }
    };
    const onPop = () => {
      window.clearTimeout(timer);
      const ask = activeRef.current && !window.history.state?.[KEY];
      setAsking(ask);
      if (ask) timer = window.setTimeout(hide, SHOW_MS);
    };
    window.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPop);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  return createPortal(
    <div className={`rm-leave${asking ? ' is-on' : ''}`} role="status">
      {asking && tr('Press back again to leave', 'Noch einmal drücken zum Beenden')}
    </div>,
    document.body
  );
};
