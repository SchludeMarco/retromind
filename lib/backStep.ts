import { useEffect, useRef } from 'react';

// The phone's back button leads one step back inside the app instead of out of
// it (2026-12-24: from "Damals & heute" it left RetroMind). While `active`, the
// page is one step in the browser's history; going back closes it, and closing
// it in the app takes the step back again. The Stube's own sheets and the
// portals do the same by themselves (components/StubeHub.tsx,
// components/TimetravelPortal.tsx); every step has its own key in the state.

/** The Stube's sheet, if a page was opened out of it: its step becomes the page's. */
const SHEET_KEY = 'rmStube';

// Going back must not scroll the new page to where the old one was.
try {
  window.history.scrollRestoration = 'manual';
} catch {
  /* old browser */
}

const has = (key: string) => !!window.history.state?.[key];

/** overSheet: a question on top of an open sheet, which stays open when it goes. */
export function useBackStep(key: string, active: boolean, close: () => void, overSheet = false) {
  const closeRef = useRef(close);
  closeRef.current = close;
  const was = useRef(false);

  useEffect(() => {
    try {
      const { [key]: _mine, [SHEET_KEY]: sheet, ...rest } = window.history.state || {};
      if (active && !has(key)) {
        const state = { ...rest, [key]: true };
        if (sheet && overSheet) window.history.pushState({ ...state, [SHEET_KEY]: sheet }, '');
        else if (sheet) window.history.replaceState(state, '');
        else window.history.pushState(state, '');
      } else if (!active && has(key)) {
        if (was.current) window.history.back();
        // Left over from before a reload.
        else window.history.replaceState({ ...rest, ...(sheet ? { [SHEET_KEY]: sheet } : {}) }, '');
      }
    } catch {
      /* no history: the buttons in the app still lead back */
    }
    was.current = active;
    if (!active) return;
    const onPop = () => {
      if (!has(key)) closeRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [key, active, overSheet]);
}
