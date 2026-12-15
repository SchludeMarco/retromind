import { useEffect, useState, useSyncExternalStore } from 'react';
import { isSpotifyPremium } from './spotifyAuth';
import { checkSpotifyApp, useConnectPlayback, useLoginLost, useNoDrm, usePremiumPlayback } from './spotifyPremium';

// "Ganze Songs" on the welcome screen (Marco, 2026-12-15: "wenn man die App
// startet sollte geprüft werden ob Songs in voller Länge abgespielt werden?
// Falls nicht soll man Spotify öffnen können. Ein Schieberegler soll regeln
// ob man volle Songs möchte"). With the switch on, the welcome screen checks
// before the journey whether full songs will play and, if not, offers the
// step that helps: sign in to Spotify, open the Spotify app, or says that
// only Premium has full songs. With it off, nothing is checked and the
// 30-second previews are fine.

const KEY = 'retromind.music.fullSongs';
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

function readWanted(): boolean {
  try {
    return localStorage.getItem(KEY) !== '0'; // on unless switched off
  } catch {
    return true;
  }
}
let wanted = readWanted();

export function setFullSongsWanted(on: boolean) {
  wanted = on;
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* works for this visit only */
  }
  notify();
}

export function useFullSongsWanted(): boolean {
  return useSyncExternalStore(subscribe, () => wanted, () => true);
}

// --- The Spotify login as far as the check needs it (hooks/useSpotifyAuth) --

export interface SpotifyAccount {
  /** Spotify login available at all (client id set). */
  configured: boolean;
  /** The silent sign-in at start is done (until then the check waits). */
  booted: boolean;
  signedIn: boolean;
  /** 'premium', 'free', … as Spotify reports it. */
  product: string | null;
}
let account: SpotifyAccount = { configured: false, booted: false, signedIn: false, product: null };

export function setSpotifyAccount(patch: Partial<SpotifyAccount>) {
  const next = { ...account, ...patch };
  if (
    next.configured === account.configured &&
    next.booted === account.booted &&
    next.signedIn === account.signedIn &&
    next.product === account.product
  )
    return;
  account = next;
  notify();
}

function useAccount(): SpotifyAccount {
  return useSyncExternalStore(subscribe, () => account, () => account);
}

/**
 * ready: full songs will play. login: sign in to Spotify (or again). app:
 * open the Spotify app first (phones). free: Spotify Free, previews only.
 * browser: Premium, but this browser can't play full songs. null: nothing to
 * say (switch off, not active, still checking, or no Spotify login set up).
 */
export type FullSongsState = 'ready' | 'login' | 'app' | 'free' | 'browser' | null;

export function useFullSongsCheck(active: boolean): FullSongsState {
  const on = useFullSongsWanted();
  const acc = useAccount();
  const premium = usePremiumPlayback();
  const connect = useConnectPlayback();
  const noDrm = useNoDrm();
  const lost = useLoginLost();
  const [app, setApp] = useState<'ready' | 'missing' | 'login' | null>(null);
  const checking = active && on && connect;
  // Never leave the screen without an answer (Marco, 2026-12-15: "keine
  // Möglichkeit Spotify zu öffnen"): if the silent sign-in or the app check
  // hasn't answered after a few seconds, offer the step that helps anyway.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    if (!active || !on) return setWaited(false);
    const t = window.setTimeout(() => setWaited(true), 3000);
    return () => window.clearTimeout(t);
  }, [active, on]);

  // Phones: is the Spotify app there? Again on coming back to the page and every few seconds.
  useEffect(() => {
    if (!checking) return setApp(null);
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
  }, [checking]);

  if (!active || !on || !acc.configured) return null;
  if (lost) return 'login';
  if (!acc.booted && !waited) return null;
  if (!acc.signedIn) return 'login';
  if (acc.product && !isSpotifyPremium(acc.product)) return 'free';
  if (connect) return app === 'login' ? 'login' : app === 'ready' ? 'ready' : app === 'missing' || waited ? 'app' : null;
  if (noDrm) return 'browser';
  if (premium) return 'ready';
  // Premium, but the login is from before the "streaming" permission: sign in once more.
  return 'login';
}
