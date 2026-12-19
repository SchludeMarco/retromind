import { useSyncExternalStore } from 'react';
import { tr } from './i18n';

// Spotify Web API for signed-in visitors (Marco, 2026-10-07: with a Spotify
// login the player should do much more, play music matching the topic on
// its own and search for tracks, albums and artists). The login
// (hooks/useSpotifyAuth) registers its token source here; without a login
// none of this shows up and the music runs as before.

const API = 'https://api.spotify.com/v1';

type TokenSource = () => Promise<string | null>;
let tokenSource: TokenSource | null = null;
/** Permissions the login granted (space separated). */
let grantedScope = '';
/** The visitor's Spotify user id (for telling own playlists apart). */
let myId: string | null = null;
const listeners = new Set<() => void>();

export function setSpotifyApiToken(source: TokenSource | null, scope = '') {
  if (source === tokenSource && scope === grantedScope) return;
  tokenSource = source;
  grantedScope = source ? scope : '';
  myId = null;
  // Another account (or none): what was known about its Liked Songs is gone.
  liked.clear();
  asked.clear();
  likedVersion++;
  likedListeners.forEach((l) => l());
  listeners.forEach((l) => l());
}

/** true while someone is signed in with Spotify. */
export function useSpotifyApi(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => !!tokenSource
  );
}

async function get(path: string): Promise<any | null> {
  const token = await tokenSource?.();
  if (!token) return null;
  try {
    const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export interface SpotifyHit {
  uri: string;
  /** What to show: song, album or artist name. */
  name: string;
  /** Second line: artists, or "Album · Artist", or "Künstler:in". */
  sub: string;
  image: string | null;
  kind: 'track' | 'album' | 'artist' | 'playlist';
}

const smallestImage = (images: any[] | undefined): string | null => {
  if (!Array.isArray(images) || !images.length) return null;
  const sorted = [...images].sort((a, b) => (a.width || 0) - (b.width || 0));
  return (sorted.find((i) => (i.width || 0) >= 64) || sorted[sorted.length - 1])?.url ?? null;
};
const artistNames = (artists: any[] | undefined) => (artists ?? []).map((a) => a?.name).filter(Boolean).join(', ');

/** Tracks, albums and artists for the search box in the player. */
export async function searchSpotify(query: string): Promise<SpotifyHit[]> {
  const q = query.trim();
  if (!q) return [];
  const data = await get(`/search?type=track,album,artist&limit=6&q=${encodeURIComponent(q)}`);
  if (!data) return [];
  const tracks: SpotifyHit[] = (data.tracks?.items ?? []).filter(Boolean).map((t: any) => ({
    uri: t.uri,
    name: t.name,
    sub: artistNames(t.artists),
    image: smallestImage(t.album?.images),
    kind: 'track',
  }));
  const artists: SpotifyHit[] = (data.artists?.items ?? []).filter(Boolean).slice(0, 3).map((a: any) => ({
    uri: a.uri,
    name: a.name,
    sub: tr('Artist', 'Künstler:in'),
    image: smallestImage(a.images),
    kind: 'artist',
  }));
  const albums: SpotifyHit[] = (data.albums?.items ?? []).filter(Boolean).slice(0, 4).map((a: any) => ({
    uri: a.uri,
    name: a.name,
    sub: `Album · ${artistNames(a.artists)}`,
    image: smallestImage(a.images),
    kind: 'album',
  }));
  return [...tracks, ...artists, ...albums];
}

/** Ids and names of public playlists for a search (signed-in visitors only). */
export async function searchPlaylists(query: string, limit = 10): Promise<{ id: string; name: string }[]> {
  const data = await get(`/search?type=playlist&limit=${limit}&q=${encodeURIComponent(query)}`);
  return (data?.playlists?.items ?? [])
    .filter((p: any) => p && typeof p.id === 'string' && typeof p.name === 'string')
    .map((p: any) => ({ id: p.id as string, name: p.name as string }));
}

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

/**
 * The soundtrack of a video game: an album (or playlist) whose name
 * contains the game's title, preferring "soundtrack"/"OST" in the name.
 */
export async function findSoundtrack(title: string): Promise<SpotifyHit | null> {
  const need = words(title);
  if (!need.length) return null;
  const data = await get(`/search?type=album,playlist&limit=10&q=${encodeURIComponent(`${title} soundtrack`)}`);
  if (!data) return null;
  const candidates: SpotifyHit[] = [
    ...(data.albums?.items ?? []).filter(Boolean).map((a: any) => ({
      uri: a.uri,
      name: a.name,
      sub: `Soundtrack · ${artistNames(a.artists)}`,
      image: smallestImage(a.images),
      kind: 'album' as const,
    })),
    ...(data.playlists?.items ?? []).filter(Boolean).map((p: any) => ({
      uri: p.uri,
      name: p.name,
      sub: 'Soundtrack-Playlist',
      image: smallestImage(p.images),
      kind: 'playlist' as const,
    })),
  ];
  const matches = candidates.filter((c) => {
    const have = words(c.name);
    return need.every((w) => have.includes(w));
  });
  const ost = (c: SpotifyHit) => /soundtrack|\bost\b|music from|original/i.test(c.name);
  return matches.find(ost) ?? matches[0] ?? null;
}

/** The best matching song for a word like an artist or a hit of the time. */
export async function findTrack(query: string, decade?: string): Promise<SpotifyHit | null> {
  const year = decade && /^\d{4}$/.test(decade) ? ` year:${decade}-${Number(decade) + 9}` : '';
  const pick = async (q: string) => {
    const data = await get(`/search?type=track&limit=5&q=${encodeURIComponent(q)}`);
    const t = (data?.tracks?.items ?? []).filter(Boolean)[0];
    return t
      ? ({ uri: t.uri, name: t.name, sub: artistNames(t.artists), image: smallestImage(t.album?.images), kind: 'track' } as SpotifyHit)
      : null;
  };
  return (year && (await pick(query + year))) || pick(query);
}

// --- "Musik zum Thema" switch ---------------------------------------------
// On by default: a music word in the Zeitreise plays its song, a game page
// in the gaming hall plays the game's soundtrack. Kept per device.

const AUTO_KEY = 'retromind.spotify.autoTheme';
const autoListeners = new Set<() => void>();
function readAuto(): boolean {
  try {
    return localStorage.getItem(AUTO_KEY) !== '0';
  } catch {
    return true;
  }
}
let autoTheme = typeof window === 'undefined' ? true : readAuto();

export function setAutoTheme(on: boolean) {
  autoTheme = on;
  try {
    localStorage.setItem(AUTO_KEY, on ? '1' : '0');
  } catch {
    /* only for this visit */
  }
  autoListeners.forEach((l) => l());
}

export function useAutoTheme(): boolean {
  return useSyncExternalStore(
    (cb) => {
      autoListeners.add(cb);
      return () => autoListeners.delete(cb);
    },
    () => autoTheme
  );
}

// ---------------------------------------------------------------------------
// The song that plays into the visitor's own Spotify (Marco, 2026-12-16:
// "über den Radio-Button zu Spotify kommen, um den Song meiner Playlist
// hinzuzufügen"). Needs the playlist and library permissions of the login;
// logins from before them are asked to sign in once more. Endpoints as of
// Spotify's February 2026 Web API: POST /playlists/{id}/items and
// PUT /me/library (the old /tracks ones are gone).

const LIBRARY_SCOPES = ['user-library-modify', 'playlist-read-private', 'playlist-modify-public', 'playlist-modify-private'];

/** true when the login may add songs to playlists and Liked Songs. */
export function canAddToPlaylists(): boolean {
  const granted = grantedScope.split(/\s+/);
  return LIBRARY_SCOPES.every((s) => granted.includes(s));
}

/** https://open.spotify.com/track/… for a spotify:track:… (opens the Spotify app on phones). */
export function spotifyWebUrl(uri: string): string | null {
  const m = /^spotify:(track|album|artist|playlist):([A-Za-z0-9]+)$/.exec(uri);
  return m ? `https://open.spotify.com/${m[1]}/${m[2]}` : null;
}


async function send(method: 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<boolean> {
  const token = await tokenSource?.();
  if (!token) return false;
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export interface MyPlaylist {
  id: string;
  name: string;
  image: string | null;
}

/** The visitor's playlists a song can go into (own ones and collaborative ones). */
export async function myPlaylists(): Promise<MyPlaylist[] | null> {
  if (!myId) myId = (await get('/me'))?.id ?? null;
  const out: MyPlaylist[] = [];
  let path: string | null = '/me/playlists?limit=50';
  for (let page = 0; path && page < 4; page++) {
    const data = await get(path);
    if (!data) return page ? out : null;
    for (const p of data.items ?? []) {
      if (!p || typeof p.id !== 'string') continue;
      if (myId && p.owner?.id !== myId && !p.collaborative) continue;
      out.push({ id: p.id, name: p.name || tr('Untitled playlist', 'Playlist ohne Namen'), image: smallestImage(p.images) });
    }
    path = typeof data.next === 'string' ? data.next.replace(API, '') : null;
  }
  return out;
}

/** Adds a song to one of the visitor's playlists. */
export function addToPlaylist(playlistId: string, uri: string): Promise<boolean> {
  return send('POST', `/playlists/${encodeURIComponent(playlistId)}/items`, { uris: [uri] });
}

/** Saves a song to the visitor's Liked Songs. */
export async function saveToLikedSongs(uri: string): Promise<boolean> {
  const ok = await send('PUT', `/me/library?uris=${encodeURIComponent(uri)}`);
  if (ok) setLiked(uri, true);
  return ok;
}

// --- The heart in the player -> Spotify's Liked Songs ----------------------
// (Marco, 2026-12-19: "einen zu meinen Lieblingssongs auf Spotify hinzufügen
// Button im Radio Player anstatt einfach zu den Lieblingssongs in der App").
// Signed in with Spotify, the heart next to the song saves it straight into
// the visitor's Liked Songs, and tapping it again takes it out, like the
// heart in Spotify itself. What is known per song is shared by every heart
// on the page (music panel, mini player, gaming hall).

const liked = new Map<string, boolean>();
const asked = new Set<string>();
const likedListeners = new Set<() => void>();
let likedVersion = 0;

function setLiked(uri: string, on: boolean) {
  liked.set(uri, on);
  likedVersion++;
  likedListeners.forEach((l) => l());
}

/** true/false when known for this song, null while unknown. Asks Spotify once per song. */
export function useLikedOnSpotify(uri: string | null): boolean | null {
  useSyncExternalStore(
    (cb) => {
      likedListeners.add(cb);
      return () => likedListeners.delete(cb);
    },
    () => likedVersion
  );
  if (!uri || !uri.startsWith('spotify:track:')) return null;
  if (!asked.has(uri) && tokenSource && grantedScope.split(/\s+/).includes('user-library-read')) {
    asked.add(uri);
    get(`/me/library/contains?uris=${encodeURIComponent(uri)}`).then((data) => {
      if (Array.isArray(data) && typeof data[0] === 'boolean' && !liked.has(uri)) setLiked(uri, data[0]);
    });
  }
  return liked.has(uri) ? liked.get(uri)! : null;
}

/** Takes a song out of the visitor's Liked Songs again. */
export async function removeFromLikedSongs(uri: string): Promise<boolean> {
  const ok = await send('DELETE', `/me/library?uris=${encodeURIComponent(uri)}`);
  if (ok) setLiked(uri, false);
  return ok;
}

/** true when the heart in the player saves to Spotify (signed in, with permission for the Liked Songs). */
export function likesGoToSpotify(): boolean {
  return !!tokenSource && grantedScope.split(/\s+/).includes('user-library-modify');
}
