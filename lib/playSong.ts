import { useSyncExternalStore } from 'react';
import { findTrack, type SpotifyHit } from './spotifyApi';

// Plays one song in full, from anywhere in the app: App.tsx hands in its Spotify
// player while there is one (components/StreetRadio.tsx asks for it).
type Player = (hit: SpotifyHit) => void;
let player: Player | null = null;
const listeners = new Set<() => void>();
export function setSongPlayer(p: Player | null) {
  if (!!p === !!player) {
    player = p;
    return;
  }
  player = p;
  listeners.forEach((l) => l());
}
export const useSongPlayer = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => !!player, () => false);

/** The song on Spotify, or null. Only one that is really by that artist. */
export async function findSong(title: string, artist: string): Promise<SpotifyHit | null> {
  const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const hit = await findTrack(`track:${title.replace(/['’]/g, '')} artist:${artist}`) ?? await findTrack(`${title} ${artist}`);
  return hit && plain(hit.sub).includes(plain(artist)) ? hit : null;
}
export const playFull = (hit: SpotifyHit) => player?.(hit);
