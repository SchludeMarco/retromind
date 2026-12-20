import { Capacitor } from '@capacitor/core';
import { AppLauncher } from '@capacitor/app-launcher';

// RetroMind as an Android app (android-app/, Marco 2026-12-19: "Geht's
// nicht, dass Spotify automatisch öffnet, wenn man die App aufmacht?").
// The app is a thin Capacitor shell around https://retromind.vercel.app, so
// everything else stays the web app; only what a browser can't do happens
// here. In the browser all of this does nothing.

/** True inside the RetroMind Android app, false in any browser. */
export const isNativeApp = (): boolean => Capacitor.isNativePlatform();

/** Opens the Spotify app; resolves false when it isn't installed. */
export async function launchSpotify(): Promise<boolean> {
  try {
    const { completed } = await AppLauncher.openUrl({ url: 'spotify:' });
    return completed;
  } catch {
    return false;
  }
}

// Once per app start (a fresh app process starts with empty sessionStorage):
// RetroMind connects to the Spotify app in the background (lib/spotifyRemote,
// 2026-12-20), so the journey plays full songs and RetroMind stays in front.
// Only where that fails (an APK from before, no permission given) Spotify
// comes to the front as before; back in RetroMind the ignition key is
// waiting, so nothing of the intro is missed.
const LAUNCH_KEY = 'retromind.spotifyLaunched';

export function openSpotifyOnAppStart() {
  if (!isNativeApp()) return;
  try {
    if (sessionStorage.getItem(LAUNCH_KEY)) return;
    sessionStorage.setItem(LAUNCH_KEY, '1');
  } catch {
    // No storage: still open it, at worst once more after a restart.
  }
  void import('./spotifyRemote')
    .then((m) => m.connectSpotifyRemote())
    .catch(() => false)
    .then((ok) => {
      if (!ok) void launchSpotify();
    });
}
