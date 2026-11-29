import { useEffect, useState } from 'react';
import { checkSpotifyApp, useConnectPlayback, useLoginLost } from '../lib/spotifyPremium';

/**
 * On phones the full songs play in the visitor's Spotify app (lib/spotifyConnect).
 * Before the music starts (gaming door, Zeitreise welcome screen) this checks
 * whether the app is there: 'ready', 'missing' (offer to open it), 'login'
 * (sign in again) or null where it doesn't matter (no Premium login, or a
 * computer with the browser player). Looks again when the visitor comes back
 * from the Spotify app, and every few seconds meanwhile.
 * Marco, 2026-11-28 (gaming door) and 2026-11-29 ("das sollte im Hauptspiel
 * auch so sein").
 */
export function useSpotifyAppCheck(active: boolean): 'ready' | 'missing' | 'login' | null {
  const connect = useConnectPlayback();
  const lost = useLoginLost();
  const [app, setApp] = useState<'ready' | 'missing' | 'login' | null>(null);
  useEffect(() => {
    if (!connect || !active) return setApp(null);
    let alive = true;
    const check = () => {
      if (document.hidden) return;
      checkSpotifyApp().then((r) => alive && setApp(r));
    };
    check();
    const poll = window.setInterval(check, 6000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      alive = false;
      window.clearInterval(poll);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, [connect, active]);
  if (!active || !connect) return null;
  return lost ? 'login' : app;
}
