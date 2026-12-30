import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { SpotifyEmbedController } from './spotifyEmbed';
import { isNativeApp } from './nativeApp';
import { getRedirectUri, getSpotifyClientId } from './spotifyAuth';
import { isMusicHeld } from './musicDuck';

// Spotify in the background, only in the RetroMind Android app (Marco,
// 2026-12-20: "Jetzt sollte es doch auch möglich sein Spotify im Hintergrund
// zu öffnen, oder?"). The app's own plugin (android-app/native/
// SpotifyRemotePlugin.java, Spotify's App Remote SDK) talks to the Spotify
// app running as a background service: RetroMind stays in front, Spotify
// plays full songs, and the Spotify app no longer has to be opened first.
// The very first time Spotify asks once for permission (its own screen).
// Older APKs without the plugin, browsers and phones without Spotify get
// false/null everywhere, and everything works as before (Spotify Connect,
// lib/spotifyConnect).

interface RemoteTrack {
  name: string;
  uri: string;
  duration: number;
  artists: string;
  image: string | null;
}

interface RemoteState {
  isPaused: boolean;
  position: number;
  track?: RemoteTrack;
}

interface SpotifyRemotePlugin {
  isInstalled(): Promise<{ installed: boolean }>;
  connect(options: { clientId: string; redirectUri: string; showAuthView?: boolean }): Promise<void>;
  play(options: { uri: string }): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  seekTo(options: { positionMs: number }): Promise<void>;
  skipNext(): Promise<void>;
  skipPrevious(): Promise<void>;
  disconnect(): Promise<void>;
  /** Android turns Spotify down while RetroMind asks for it (APKs since 2026-12-28; older ones reject). */
  duck(): Promise<void>;
  unduck(): Promise<void>;
  addListener(event: 'playerState', cb: (state: RemoteState) => void): Promise<PluginListenerHandle>;
  addListener(event: 'disconnected', cb: (e: { reason: string }) => void): Promise<PluginListenerHandle>;
}

const SpotifyRemote = registerPlugin<SpotifyRemotePlugin>('SpotifyRemote');

let connected = false;
/** Why the last connection failed (Spotify's own words), or null. */
export let lastRemoteError: string | null = null;
let connecting: Promise<boolean> | null = null;
/** Spotify's own permission screen is open (or about to be). */
let asking = false;
// Spotify wants its one-time permission: only a tap can bring that, so the
// quiet attempts stop until then instead of holding the music up each time.
let permissionMissing = false;
export const needsSpotifyPermission = () => permissionMissing;
// Spotify sometimes never answers; nobody waits for it for good (Marco,
// 2026-12-25: "Jetzt ladts unendlich lang").
const QUIET_MS = 8000;
const ASK_MS = 120000;
const within = (p: Promise<void>, ms: number): Promise<void> =>
  new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then(resolve, reject).finally(() => clearTimeout(t));
  });
let watching = false;
// Android glides down within about a second; a moment quiet, then the pause.
const FADE_MS = 1900;

// Waking Spotify in the background can make it carry on with whatever it
// played last, straight away (Marco, 2026-12-20: "die Mukke läuft sofort
// los. Es sollte am Anfang beim Gitarrenspiel bleiben und erst wenn man rein
// geht sollte RetroMind gesungen werden"). Until RetroMind starts its own
// music (after the welcome screen), anything Spotify plays is paused.
let ownMusic = false;
let guarding = false;

function guardStart() {
  if (guarding) return;
  guarding = true;
  SpotifyRemote.addListener('playerState', (s) => {
    if (!ownMusic && !s.isPaused) SpotifyRemote.pause().catch(() => undefined);
  }).catch(() => undefined);
}

function watchDisconnect() {
  if (watching) return;
  watching = true;
  SpotifyRemote.addListener('disconnected', () => {
    connected = false;
  }).catch(() => undefined);
}

/**
 * Connects to the Spotify app in the background (starting it unseen if it
 * isn't running). Resolves false where that isn't possible. Only with
 * `askPermission` (a tap on "open Spotify") may Spotify come to the front,
 * to ask once for permission; otherwise it stays out of sight (Marco,
 * 2026-12-20: "Das soll einfach im Hintergrund geöffnet werden und mich in
 * Ruhe lassen").
 */
export function connectSpotifyRemote(askPermission = false): Promise<boolean> {
  if (!isNativeApp()) return Promise.resolve(false);
  if (connected) return Promise.resolve(true);
  const clientId = getSpotifyClientId();
  if (!clientId) return Promise.resolve(false);
  if (!askPermission && (asking || permissionMissing)) return Promise.resolve(false);
  // A quiet attempt still runs: it can't ask, so the tap asks after it.
  if (askPermission && connecting && !asking) return connecting.then((ok) => ok || connectSpotifyRemote(true));
  if (!connecting) {
    watchDisconnect();
    asking = askPermission;
    connecting = within(
      SpotifyRemote.connect({ clientId, redirectUri: getRedirectUri(), showAuthView: askPermission }),
      askPermission ? ASK_MS : QUIET_MS
    )
      .then(() => {
        lastRemoteError = null;
        permissionMissing = false;
        guardStart();
        if (!ownMusic) SpotifyRemote.pause().catch(() => undefined);
        return (connected = true);
      })
      .catch((e: unknown) => {
        lastRemoteError = String((e as { message?: string })?.message ?? e);
        permissionMissing = /NotAuthorized|Explicit user authorization/i.test(lastRemoteError);
        return false;
      })
      .finally(() => {
        connecting = null;
        asking = false;
      });
  }
  return connecting;
}

// "spotify:image:<id>" from the app, as a picture the page can show.
const imageUrl = (raw: string | null | undefined) => {
  const id = raw?.match(/^spotify:image:([A-Za-z0-9]+)$/)?.[1];
  return id ? `https://i.scdn.co/image/${id}` : null;
};

/**
 * The music player through the Spotify app in the background, with the same
 * interface as the embed. Null when the Spotify app can't be reached.
 */
export async function createRemoteController(initialUri: string): Promise<SpotifyEmbedController | null> {
  if (!(await connectSpotifyRemote())) return null;

  let uri = initialUri;
  // A new song or playlist was chosen but not yet sent to the app.
  let pending = true;
  let destroyed = false;
  // Whether music should play right now (play/resume), or not (pause).
  let want = false;
  let stoppedAt = 0;
  let stops = 0;
  let pausedAt = 0;
  let starts = 0;
  // After play() the app may still report the song before for a moment.
  let waitingFor: string | null = null;
  let waitingSince = 0;
  let arrived = false;
  // What Spotify said last. It only speaks up when something changes, so the
  // running position in between is counted on here (tick).
  let last: { state: RemoteState; at: number } | null = null;
  const updateListeners = new Set<(e: any) => void>();
  const emit = (data: any) => updateListeners.forEach((cb) => cb({ data }));

  // An order to Spotify. When the connection broke unnoticed, it is made
  // again: a pause that got lost left the music running while the player
  // said "paused" (Marco, 2026-12-25).
  const order = (send: () => Promise<void>, stillWanted: () => boolean = () => true): Promise<boolean> =>
    send().then(
      () => true,
      async () => {
        connected = false;
        if (!(await connectSpotifyRemote()) || destroyed || !stillWanted()) return false;
        return send().then(
          () => true,
          () => false
        );
      }
    );

  const foreign = (t: RemoteTrack | undefined) => uri.startsWith('spotify:track:') && !!t && t.uri !== uri;

  const stop = () => {
    stoppedAt = Date.now();
    void order(() => SpotifyRemote.pause(), () => !want);
  };

  const show = (s: RemoteState, position = s.position) => {
    const t = s.track;
    emit({
      isPaused: s.isPaused,
      position,
      duration: t?.duration ?? 0,
      track: t ? { name: t.name, artists: t.artists, uri: t.uri, image: imageUrl(t.image) } : null,
    });
  };

  const onState = (s: RemoteState) => {
    if (destroyed) return;
    last = { state: s, at: Date.now() };
    const t = s.track;
    if (waitingFor) {
      if (t?.uri === waitingFor) {
        waitingFor = null;
        arrived = true;
      } else {
        // Spotify played another version of the song (other country):
        // after a while take what plays (tick asks again).
        if (Date.now() - waitingSince < 6000) return;
        waitingFor = null;
        arrived = true;
        if (t) uri = t.uri;
      }
    }
    if (!arrived) return;
    if (foreign(t)) {
      // Gaming is open and plays on the same Spotify: hands off.
      if (isMusicHeld()) return;
      // A single song that is over: Spotify moved on by itself (autoplay).
      if (stops < 3 && !s.isPaused && !document.hidden) {
        stops++;
        stop();
      }
      // It won't stop: then the player shows what really plays.
      if (stops >= 3 && !s.isPaused) return show(s);
      emit({ isPaused: true, position: 0, duration: t!.duration, track: null });
      return;
    }
    show(s);
  };
  const stateHandle = SpotifyRemote.addListener('playerState', onState).catch(() => null);

  // Once a second, like the other players: the position runs on, the end of
  // the song is noticed, and nothing plays on behind a "paused" player.
  const tick = () => {
    if (destroyed || !last || document.hidden) return;
    const { state: s, at } = last;
    if (waitingFor) {
      if (Date.now() - waitingSince < 6000) return;
      if (s.isPaused && s.track?.uri !== waitingFor) {
        // Our song never came: play sends it again.
        waitingFor = null;
        pending = true;
        emit({ isPaused: true, position: 1, duration: 0, track: null });
      } else onState(s.isPaused ? s : { ...s, position: s.position + Date.now() - at });
      return;
    }
    if (s.isPaused || isMusicHeld()) return;
    // Paused here, but started again elsewhere later (headphones, Spotify
    // itself): that is the visitor's wish, and the player shows it.
    const swallowed = !want && Date.now() - pausedAt < 8000;
    if (swallowed || foreign(s.track)) {
      if (Date.now() - stoppedAt < 1200) return;
      if (stops < 3) {
        stops++;
        stop();
      } else show(s, s.position + Date.now() - at);
      return;
    }
    if (!arrived) return;
    const duration = s.track?.duration ?? 0;
    const position = s.position + Date.now() - at;
    show(s, duration ? Math.min(position, duration) : position);
  };
  const ticker = window.setInterval(tick, 1000);

  // Going quiet before a pause; anything else that is ordered ends it.
  let fade: number | null = null;
  let fades = 0;
  let ducked = false;
  // Turned down for longer (in front of the pub's door), whatever is ordered meanwhile.
  let hushed = false;
  const letGo = () => {
    if (!ducked || hushed) return;
    ducked = false;
    SpotifyRemote.unduck().catch(() => undefined);
  };
  const endFade = () => {
    fades++;
    if (fade !== null) window.clearTimeout(fade);
    fade = null;
    letGo();
  };

  const startUri = async () => {
    endFade();
    pending = false;
    ownMusic = true;
    want = true;
    stops = 0;
    const mine = uri;
    const n = ++starts;
    waitingFor = mine.startsWith('spotify:track:') ? mine : null;
    waitingSince = Date.now();
    arrived = !waitingFor;
    const current = () => want && !pending && n === starts;
    const ok = await order(() => SpotifyRemote.play({ uri: mine }), current);
    // Another song, or a pause, came in the meantime.
    if (destroyed || pending || n !== starts) return;
    if (!ok) {
      pending = true;
      waitingFor = null;
      emit({ isPaused: true, position: 1, duration: 0, track: null });
      return;
    }
    // Show "playing" right away; the app's report follows.
    if (want && (waitingFor || !mine.startsWith('spotify:track:'))) emit({ isPaused: false, position: 0, duration: 0, track: null });
  };

  const resume = () => {
    endFade();
    // Something else ran on this Spotify meanwhile (the gaming hall's music):
    // resuming would bring back that song instead of ours.
    if (pending || !arrived || foreign(last?.state.track)) {
      void startUri();
      return;
    }
    ownMusic = true;
    want = true;
    stops = 0;
    void order(() => SpotifyRemote.resume(), () => want).then((ok) => {
      if (!ok && !destroyed && want) void startUri();
    });
  };
  const pause = () => {
    endFade();
    want = false;
    pausedAt = Date.now();
    stops = 0;
    // Nothing of ours was ever sent, and nothing plays.
    if (pending && (!last || last.state.isPaused)) return;
    stop();
  };
  const fadeOut = () => {
    endFade();
    const n = fades;
    // Already turned down: asking again would let it swell up in between.
    (ducked ? Promise.resolve() : SpotifyRemote.duck()).then(
      () => {
        if (n !== fades || destroyed) return void SpotifyRemote.unduck().catch(() => undefined);
        ducked = true;
        fade = window.setTimeout(() => {
          // Stays turned down until the pause has arrived, or it would swell up once more.
          ducked = false;
          pause();
          window.setTimeout(() => {
            if (!ducked) SpotifyRemote.unduck().catch(() => undefined);
          }, 700);
        }, FADE_MS);
      },
      // An older APK: it stops at once, as before.
      () => {
        if (n === fades && !destroyed) pause();
      }
    );
  };
  const hush = (on: boolean) => {
    if (on === hushed) return;
    hushed = on;
    if (!on) {
      // A fade that runs lets go by itself.
      if (fade === null) letGo();
      return;
    }
    if (ducked) return;
    SpotifyRemote.duck().then(
      () => {
        ducked = true;
        if (!hushed && fade === null) letGo();
      },
      // An older APK: it stays as loud as it is.
      () => undefined
    );
  };
  // Leaving the page: Spotify would otherwise keep playing on its own.
  window.addEventListener('pagehide', pause);

  return {
    play: resume,
    resume,
    pause,
    fadeOut,
    hush,
    loadUri: (next: string) => {
      endFade();
      uri = next;
      pending = true;
      arrived = false;
      waitingFor = null;
      // Until it is started: the song before must not play on under its name.
      want = false;
      stops = 0;
      stoppedAt = pausedAt = Date.now();
    },
    seek: (seconds: number) => {
      SpotifyRemote.seekTo({ positionMs: Math.round(seconds * 1000) }).catch(() => undefined);
    },
    nextTrack: () => {
      SpotifyRemote.skipNext().catch(() => undefined);
    },
    previousTrack: () => {
      SpotifyRemote.skipPrevious().catch(() => undefined);
    },
    addListener: (event: string, cb: (e: any) => void) => {
      // Connected already, so "ready" is true right away.
      if (event === 'ready') window.setTimeout(() => cb({}), 0);
      else if (event === 'playback_update') updateListeners.add(cb);
    },
    removeListener: (event: string, cb?: (e: any) => void) => {
      if (event === 'playback_update') {
        if (cb) updateListeners.delete(cb);
        else updateListeners.clear();
      }
    },
    destroy: () => {
      hushed = false;
      pause();
      destroyed = true;
      window.clearInterval(ticker);
      window.removeEventListener('pagehide', pause);
      stateHandle.then((h) => h?.remove());
      updateListeners.clear();
    },
  };
}
