// Thin wrapper around Spotify's public iFrame API
// (https://developer.spotify.com/documentation/embeds/reference) — lets us
// load a decade's playlist and call play()/pause() from our own code.
//
// Important limitation: this API exposes no volume control at all (that
// only exists in the Web Playback SDK, which needs a Premium OAuth login).
// So unlike the ambient synth, we can never fade or cap how loud Spotify
// plays — it always plays at whatever level the visitor's own Spotify
// session is set to.

export interface SpotifyEmbedController {
  play: () => void;
  pause: () => void;
  resume: () => void;
  loadUri: (uri: string) => void;
  seek: (seconds: number) => void;
  addListener: (event: string, cb: (e: any) => void) => void;
  removeListener: (event: string, cb?: (e: any) => void) => void;
  destroy: () => void;
  // Only the Premium browser player (lib/spotifyPremium) has these.
  /** 0..1, kept for the next visit. */
  setVolume?: (volume: number) => void;
  getVolume?: () => number;
  /**
   * Scales the volume without touching the saved slider value, gliding
   * there over `rampMs` (the gaming hall: quiet outside the door, loud inside).
   */
  setLevel?: (factor: number, rampMs: number) => void;
  /** Only the Android app (lib/spotifyRemote): glides down, then pauses. resume() brings it back. */
  fadeOut?: () => void;
  /** Only the Android app: turned down for as long as it is on, without a pause. */
  hush?: (on: boolean) => void;
  /** Skip within an album, artist or playlist. */
  nextTrack?: () => void;
  previousTrack?: () => void;
}

interface SpotifyIFrameAPI {
  createController: (
    element: HTMLElement,
    options: { uri: string; width?: string; height?: string },
    callback: (controller: SpotifyEmbedController) => void
  ) => void;
}

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (IFrameAPI: SpotifyIFrameAPI) => void;
  }
}

let apiPromise: Promise<SpotifyIFrameAPI> | null = null;

// Loads https://open.spotify.com/embed/iframe-api/v1 exactly once, however
// many controllers end up being created.
function loadSpotifyIframeApi(): Promise<SpotifyIFrameAPI> {
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      // Not loaded (no connection, a blocker): say so, and load it anew next time.
      const fail = () => {
        window.clearTimeout(timer);
        apiPromise = null;
        script.remove();
        reject(new Error('Spotify embed not loaded'));
      };
      const timer = window.setTimeout(fail, 12000);
      window.onSpotifyIframeApiReady = (IFrameAPI) => {
        window.clearTimeout(timer);
        resolve(IFrameAPI);
      };
      const script = document.createElement('script');
      script.src = 'https://open.spotify.com/embed/iframe-api/v1';
      script.async = true;
      script.onerror = fail;
      document.head.appendChild(script);
    });
  }
  return apiPromise;
}

export function playlistUri(playlistId: string): string {
  return `spotify:playlist:${playlistId}`;
}

export function trackUri(trackId: string): string {
  return `spotify:track:${trackId}`;
}

/** `uri` is a full Spotify URI (see playlistUri / trackUri). */
export function createSpotifyEmbedController(
  element: HTMLElement,
  uri: string
): Promise<SpotifyEmbedController> {
  // Spotify replaces the element it is given with its iframe. Handing it the
  // host itself left a detached host behind, and the next player built on it
  // (after a Spotify login came or went, or the Spotify app wasn't found)
  // never appeared: the music hung on "Loading" (Marco, 2026-10-14). So each
  // player gets its own box inside the host, and destroy() removes that box
  // (only its own: an older player shut down late leaves a newer one alone).
  return loadSpotifyIframeApi().then(
    (IFrameAPI) =>
      new Promise((resolve, reject) => {
        const box = document.createElement('div');
        const slot = document.createElement('div');
        box.appendChild(slot);
        element.appendChild(box);
        try {
          IFrameAPI.createController(slot, { uri }, (controller) => {
            const destroy = controller.destroy.bind(controller);
            controller.destroy = () => {
              try {
                destroy();
              } finally {
                box.remove();
              }
            };
            resolve(controller);
          });
        } catch (e) {
          box.remove();
          reject(e);
        }
      })
  );
}

// --- Random order ---------------------------------------------------------
// The embed has no shuffle: a playlist always starts with its first song and
// then runs in order. So the app asks its own server for the playlist's
// track ids (api/spotify-tracks.js) and plays one random song after the
// other. An empty list (server unreachable, Spotify changed its page) means:
// play the playlist itself, as before.

const trackLists = new Map<string, Promise<string[]>>();
// "Title · Artist" per track id, for the small player bar (SpotifyBar).
const trackNames = new Map<string, string>();

/** Track ids of a playlist, loaded once per visit. Never rejects. */
export function playlistTracks(playlistId: string): Promise<string[]> {
  let list = trackLists.get(playlistId);
  if (!list) {
    list = fetch(`/api/spotify-tracks?playlist=${encodeURIComponent(playlistId)}`)
      .then((r) => (r.ok ? r.json() : { tracks: [] }))
      .then((d) => {
        const names = d?.names && typeof d.names === 'object' ? d.names : {};
        for (const [id, name] of Object.entries(names)) if (typeof name === 'string') trackNames.set(id, name);
        return Array.isArray(d?.tracks) ? d.tracks.filter((t: unknown) => typeof t === 'string') : [];
      })
      .catch(() => [])
      .then((tracks: string[]) => {
        // Nothing came back (server or Spotify hiccup): ask again next time.
        if (!tracks.length) trackLists.delete(playlistId);
        return tracks;
      });
    trackLists.set(playlistId, list);
  }
  return list;
}

/** "Title · Artist" of a track, if the server could read it. */
export function trackName(id: string | null): string | null {
  return (id && trackNames.get(id)) || null;
}

/** Waits at most `ms` for the track list, so the music never hangs on it. */
export function playlistTracksWithin(playlistId: string, ms: number): Promise<string[]> {
  return Promise.race([playlistTracks(playlistId), new Promise<string[]>((r) => setTimeout(() => r([]), ms))]);
}

const recent: string[] = [];

/** A random track id, avoiding the songs heard most recently. */
export function randomTrack(ids: string[]): string | null {
  if (!ids.length) return null;
  const fresh = ids.filter((id) => !recent.includes(id));
  const pool = fresh.length ? fresh : ids;
  const id = pool[Math.floor(Math.random() * pool.length)];
  recent.push(id);
  if (recent.length > 40) recent.shift();
  return id;
}

/**
 * Whether a playback_update says the current single song is over: it either
 * reached its end or Spotify stopped it and jumped back to 0 (that is how a
 * 30-second preview without login ends). `heard` = it played > 1 s already.
 */
export function songEnded(data: { isPaused?: boolean; position?: number; duration?: number }, heard: boolean): boolean {
  const position = Number(data.position) || 0;
  const duration = Number(data.duration) || 0;
  return heard && ((duration > 0 && position >= duration - 500) || (!!data.isPaused && position === 0));
}

// --- Back and forth (player bar) ---------------------------------------------
// "Weiter" plays the next random song, "Zurück" goes back through the songs
// heard before (one history per player). A player keeps one of these.

export interface SongHistory {
  /** Ids of the songs played, oldest first; the last one is playing. */
  ids: string[];
}

export function rememberSong(history: SongHistory, id: string) {
  history.ids.push(id);
  if (history.ids.length > 50) history.ids.shift();
}

/** The song before the current one (and forgets the current one), or null. */
export function previousSong(history: SongHistory): string | null {
  if (history.ids.length < 2) return null;
  history.ids.pop();
  return history.ids[history.ids.length - 1];
}
