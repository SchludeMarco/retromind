// Removed 2026-12-18 from components/MusicDock.tsx (banner covered the logo).
// Its CSS was .music-full-hint* in components/musicDock.css.

// Only previews play although the visitor has Premium (no Spotify app found,
// or a login from before the needed permission): said right on the screen,
// not only inside the music panel behind the handle (Marco, 2026-10-18:
// "Dass immer volle Titel gespielt werden sollen ist irgendwie vergessen
// worden"). One tap opens the Spotify app (or the login); back in RetroMind
// the app is found on its own (lib/spotifyConnect) and full songs play.
const HINT_KEY = 'rm-full-songs-hint-closed';
// A web page can't start another app in the background: opening Spotify
// always brings it to the front (Marco, 2026-10-19: "Mach du das, aber
// verliert den Fokus auf RetroMind nicht"). On Android the Spotify app can
// stay reachable while closed, through its own setting; iPhones have none.
const ANDROID = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
const ANDROID_TIP = () =>
  tr(
    'Tip: in the Spotify app under Settings → Devices, switch on “Spotify Connect in background”. Then RetroMind finds the app even when it is closed, and you don’t have to open it any more.',
    'Tipp: In der Spotify-App unter Einstellungen → Geräte „Spotify Connect im Hintergrund“ einschalten. Dann findet RetroMind die App auch, wenn sie zu ist, und du musst sie nicht mehr öffnen.'
  );
const FullSongsHint: React.FC = () => {
  const { state: connectState } = useConnectState();
  // The Premium login got lost on its own (Marco, 2026-11-23: "immer nur
  // kurze Ausschnitte"): same "sign in again" hint, on phones and computers.
  const lost = useLoginLost();
  // Premium, but this browser has no Widevine: say so (lib/spotifyPremium).
  const noDrm = useNoDrm();
  const state = lost ? 'login' : noDrm ? 'no-drm' : connectState;
  // Closed for this state ("no-device" or "login") until the tab is closed.
  const [closedFor, setClosedFor] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(HINT_KEY);
    } catch {
      return null;
    }
  });
  if ((state !== 'no-device' && state !== 'login' && state !== 'no-drm') || closedFor === state) return null;
  const close = () => {
    setClosedFor(state);
    try {
      sessionStorage.setItem(HINT_KEY, state);
    } catch {
      /* private mode */
    }
  };
  return createPortal(
    <div className="music-full-hint no-print" role="status">
      {state === 'no-drm' ? (
        <p className="music-full-hint-go">
          {tr(
            '♪ Only previews: this browser can’t play full Spotify songs. Open RetroMind in Chrome, Edge or Firefox.',
            '♪ Nur Ausschnitte: Dieser Browser kann keine ganzen Spotify-Songs abspielen. Öffne RetroMind in Chrome, Edge oder Firefox.'
          )}
        </p>
      ) : (
      <button
        type="button"
        className="music-full-hint-go"
        onClick={() => (state === 'login' ? beginSpotifyLogin().catch(() => undefined) : openSpotifyApp())}
      >
        {state === 'login'
          ? tr('♪ Only previews: sign in to Spotify again for full songs', '♪ Nur Ausschnitte: für ganze Songs neu bei Spotify anmelden')
          : tr('♪ Only previews: open your Spotify app for full songs', '♪ Nur Ausschnitte: für ganze Songs Spotify-App öffnen')}
      </button>
      )}
      {state === 'no-device' && ANDROID && <p className="music-full-hint-tip">{ANDROID_TIP()}</p>}
      <button type="button" className="music-full-hint-x" onClick={close} aria-label={tr('Close', 'Schließen')}>
        ×
      </button>
    </div>,
    document.body
  );
};

