import { SpotifyUser } from '../types';

// Spotify OAuth via Authorization Code + PKCE — the flow meant for public
// clients (SPAs) that can't keep a secret. Unlike Google Identity Services,
// Spotify has no popup/silent-token API: signing in means a full-page
// redirect to accounts.spotify.com and back, so state has to survive that
// round trip. The verifier/state go in sessionStorage (gone once this tab's
// session ends); the refresh token goes in localStorage, because it's the
// only way to stay signed in across a reload — there's no silent renewal
// like Google's. It never leaves the browser except straight to Spotify's
// own token endpoint.
const AUTH_ENDPOINT = 'https://accounts.spotify.com/authorize';
const TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';
// streaming + user-modify-playback-state: Spotify's browser player for
// Premium accounts (lib/spotifyPremium), which fades the music in.
// user-read-playback-state: on phones the Zeitreise plays through the
// visitor's own Spotify app and has to see what it plays (lib/spotifyConnect).
// user-library-modify + playlist-*: the song that plays goes into the
// visitor's own playlists or Liked Songs (lib/spotifyApi, Marco 2026-12-16).
// user-library-read: the heart in the player shows whether the song already
// is in the Liked Songs (Marco, 2026-12-19).
const SCOPES =
  'user-read-private user-read-email streaming user-modify-playback-state user-read-playback-state ' +
  'user-library-modify user-library-read playlist-read-private playlist-read-collaborative playlist-modify-public playlist-modify-private';
const VERIFIER_KEY = 'retromind.spotify.verifier';
const STATE_KEY = 'retromind.spotify.state';
const REFRESH_TOKEN_KEY = 'retromind.spotify.refresh_token';
/** sessionStorage: the page to come back to after Spotify's redirect (it always lands on "/"). */
const RETURN_KEY = 'retromind.spotify.return';

export interface SpotifyToken {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number;
  /** Permissions granted (space separated), e.g. "streaming". */
  scope: string;
}

export function getSpotifyClientId(): string | undefined {
  return import.meta.env.VITE_SPOTIFY_CLIENT_ID || undefined;
}

export function getRedirectUri(): string {
  return `${window.location.origin}/`;
}

function base64UrlEncode(bytes: ArrayBuffer): string {
  let str = '';
  for (const b of new Uint8Array(bytes)) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

async function codeChallengeFor(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64UrlEncode(digest);
}

// Kicks off sign-in by navigating the whole page to Spotify's consent
// screen. Never resolves — the browser leaves this page.
// `switchAccount` makes Spotify ask which account to use instead of silently
// reusing the one already signed in there (e.g. a Free account when the
// Premium one is wanted).
export async function beginSpotifyLogin(options: { switchAccount?: boolean } = {}): Promise<void> {
  const clientId = getSpotifyClientId();
  if (!clientId) throw new Error('not_configured');
  const verifier = randomString(64);
  const state = randomString(16);
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  sessionStorage.setItem(STATE_KEY, state);
  sessionStorage.setItem(RETURN_KEY, window.location.pathname + window.location.search);
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: getRedirectUri(),
    code_challenge_method: 'S256',
    code_challenge: await codeChallengeFor(verifier),
    scope: SCOPES,
    state,
  });
  if (options.switchAccount) params.set('show_dialog', 'true');
  window.location.assign(`${AUTH_ENDPOINT}?${params.toString()}`);
}

export type SpotifyRedirectResult =
  | { kind: 'none' }
  | { kind: 'token'; token: SpotifyToken }
  | { kind: 'error' };

// Call once on app mount: picks up `?code=…&state=…` (or `?error=…`) left in
// the URL by Spotify's redirect back, exchanges the code for a token pair,
// and always scrubs those params from the address bar/history afterwards.
export async function consumeSpotifyRedirect(): Promise<SpotifyRedirectResult> {
  const url = new URL(window.location.href);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');
  const state = url.searchParams.get('state');
  if (!code && !error) return { kind: 'none' };

  const cleanUp = () => {
    url.searchParams.delete('code');
    url.searchParams.delete('state');
    url.searchParams.delete('error');
    // Back to the page the login started from (Spotify always returns to "/").
    const back = sessionStorage.getItem(RETURN_KEY);
    sessionStorage.removeItem(RETURN_KEY);
    const target = back && back.startsWith('/') && !back.startsWith('//') && url.pathname === '/' && !url.search ? back : null;
    window.history.replaceState({}, '', target ? `${target}${url.hash}` : url.toString());
  };

  const expectedState = sessionStorage.getItem(STATE_KEY);
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  sessionStorage.removeItem(STATE_KEY);
  sessionStorage.removeItem(VERIFIER_KEY);

  if (error || !code || !verifier || !state || state !== expectedState) {
    cleanUp();
    return { kind: 'error' };
  }

  try {
    const token = await exchangeCodeForToken(code, verifier);
    cleanUp();
    return { kind: 'token', token };
  } catch {
    cleanUp();
    return { kind: 'error' };
  }
}

async function exchangeCodeForToken(code: string, verifier: string): Promise<SpotifyToken> {
  const clientId = getSpotifyClientId();
  if (!clientId) throw new Error('not_configured');
  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: getRedirectUri(),
      client_id: clientId,
      code_verifier: verifier,
    }),
  });
  if (!res.ok) throw new Error('token_exchange_failed');
  return parseTokenResponse(await res.json());
}

// Spotify hands out a new refresh token with every renewal and retires the
// old one. When the access token runs out, several parts (the browser
// player, the Spotify-app player, search) ask for a new one at the same
// moment: they must share ONE renewal, or the second one, sent with the
// already retired token, fails and that part drops back to 30-second
// previews (Marco, 2026-11-23: "immer nur kurze Ausschnitte").
const renewals = new Map<string, Promise<SpotifyToken>>();

export function refreshSpotifyAccessToken(refreshToken: string): Promise<SpotifyToken> {
  let renewal = renewals.get(refreshToken);
  if (!renewal) {
    renewal = renew(refreshToken).finally(() => {
      // Kept a moment longer: a late caller with the same token gets the result too.
      window.setTimeout(() => renewals.delete(refreshToken), 30_000);
    });
    renewals.set(refreshToken, renewal);
  }
  return renewal;
}

/** Spotify said the refresh token is no good any more (not a network hiccup). */
export class SpotifyLoginExpired extends Error {}

async function renew(refreshToken: string): Promise<SpotifyToken> {
  const clientId = getSpotifyClientId();
  if (!clientId) throw new Error('not_configured');
  const res = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: clientId,
    }),
  });
  if (res.status === 400 || res.status === 401) throw new SpotifyLoginExpired('token_refresh_rejected');
  if (!res.ok) throw new Error('token_refresh_failed');
  return parseTokenResponse(await res.json(), refreshToken);
}

function parseTokenResponse(data: any, fallbackRefreshToken: string | null = null): SpotifyToken {
  return {
    accessToken: data.access_token,
    // Spotify doesn't always rotate the refresh token on refresh — keep the
    // previous one when a new one isn't sent back.
    refreshToken: data.refresh_token || fallbackRefreshToken,
    expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
    scope: typeof data.scope === 'string' ? data.scope : '',
  };
}

// Spotify no longer tells apps whether an account is Premium: since its
// February 2026 Web API changes, GET /me has no "product" field, so every
// login came back as 'unknown' and RetroMind treated even Premium accounts
// as Free (Marco, 2026-12-15: "Dieses Spotify-Konto hat kein Premium", with
// Premium). Only an explicit Free answer counts as Free now; for everyone
// else the Premium player is tried, and if Spotify refuses to play, the
// regular player takes over by itself (lib/spotifyPremium).
export function isSpotifyPremium(product: string | null | undefined): boolean {
  return !!product && product !== 'free' && product !== 'open';
}

export async function fetchSpotifyProfile(accessToken: string): Promise<SpotifyUser> {
  const res = await fetch('https://api.spotify.com/v1/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error('profile_failed');
  const data = await res.json();
  return {
    id: data.id,
    name: data.display_name || data.id,
    email: data.email || '',
    picture: data.images?.[0]?.url || '',
    product: data.product || 'unknown',
  };
}

export function persistSpotifyRefreshToken(token: string | null) {
  try {
    if (token) localStorage.setItem(REFRESH_TOKEN_KEY, token);
    else localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    /* storage unavailable — non-fatal, just means no silent re-login */
  }
}

// Set while a Premium login is (or was) there, cleared only by signing out
// on purpose: if the login gets lost on its own, the music player says so
// instead of quietly playing previews (lib/spotifyPremium: useLoginLost).
const PREMIUM_KEY = 'retromind.spotify.premium';

export function rememberPremiumLogin(on: boolean) {
  try {
    if (on) localStorage.setItem(PREMIUM_KEY, '1');
    else localStorage.removeItem(PREMIUM_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function hadPremiumLogin(): boolean {
  try {
    return localStorage.getItem(PREMIUM_KEY) === '1';
  } catch {
    return false;
  }
}

export function loadPersistedSpotifyRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Signing in again by itself (Marco, 2026-12-19: "Die App soll sich merken,
// ob ich als Spotify Premium Nutzer mal angemeldet war, weil das muss ich
// immer wieder neu machen"). When a device had a Spotify login (the Premium
// mark above, which also travels to other devices through lib/sync) but the
// login is gone (refresh token missing, or Spotify no longer accepts it,
// e.g. after its six months), the app goes to Spotify's sign-in on its own.
// Spotify sends someone who is still signed in there and already agreed
// straight back without asking anything, so it only looks like a short
// reload. Kept per device and spaced out, so it can never loop: at most once
// every 10 minutes, and after a sign-in that didn't work (cancelled, error)
// not again for a day.
const AUTO_KEY = 'retromind.spotify.autoLogin';
const AUTO_GAP = 10 * 60_000;
const AUTO_PAUSE = 24 * 60 * 60_000;

function autoState(): { at: number; pauseUntil: number } {
  try {
    const v = JSON.parse(localStorage.getItem(AUTO_KEY) || '{}');
    return { at: Number(v.at) || 0, pauseUntil: Number(v.pauseUntil) || 0 };
  } catch {
    return { at: 0, pauseUntil: 0 };
  }
}

function writeAuto(v: { at: number; pauseUntil: number }) {
  try {
    localStorage.setItem(AUTO_KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable: then no automatic sign-in either (see below) */
  }
}

/**
 * Starts Spotify's sign-in by itself when this device had a login that got
 * lost. Returns true when the page is on its way to Spotify.
 */
export async function trySilentSpotifyLogin(): Promise<boolean> {
  if (!getSpotifyClientId() || !hadPremiumLogin()) return false;
  const now = Date.now();
  const st = autoState();
  if (now < st.pauseUntil || now - st.at < AUTO_GAP) return false;
  writeAuto({ at: now, pauseUntil: 0 });
  // Without working storage the guard above can't hold: don't risk a loop.
  if (autoState().at !== now) return false;
  try {
    await beginSpotifyLogin();
    return true;
  } catch {
    return false;
  }
}

/** The sign-in came back with an error: no automatic attempt for a day. */
export function pauseSilentSpotifyLogin() {
  const st = autoState();
  if (Date.now() - st.at < AUTO_GAP) writeAuto({ at: st.at, pauseUntil: Date.now() + AUTO_PAUSE });
}
