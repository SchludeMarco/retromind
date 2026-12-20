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
// Spotify is never brought to the front here, not even when that fails.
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
    .then(async (m) => {
      if (await m.connectSpotifyRemote()) return;
      // Spotify never comes to the front by itself (Marco, 2026-12-20: "Das
      // soll einfach im Hintergrund geöffnet werden und mich in Ruhe
      // lassen"). Say why it didn't connect; a tap on "open Spotify" asks
      // for the permission once.
      showNote(
        `Spotify im Hintergrund nicht verbunden (${m.lastRemoteError ?? 'unbekannt'}). ` +
          'Einmal im Musik-Bereich auf „Spotify öffnen“ tippen und erlauben.',
      );
    })
    .catch(() => undefined);
}

function showNote(text: string) {
  const el = document.createElement('div');
  el.textContent = text;
  el.setAttribute('role', 'status');
  el.style.cssText =
    'position:fixed;left:12px;right:12px;bottom:84px;z-index:2000;padding:10px 14px;border-radius:12px;' +
    'background:rgba(20,20,20,.92);color:#fff;font:13px/1.4 system-ui,sans-serif;word-break:break-word;';
  el.addEventListener('click', () => el.remove());
  document.body.appendChild(el);
  window.setTimeout(() => el.remove(), 12000);
}
