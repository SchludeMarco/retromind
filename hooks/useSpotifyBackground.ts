import { useCallback, useEffect, useRef, useState } from 'react';
import {
  playlistTracksWithin,
  playlistUri,
  previousSong,
  randomTrack,
  rememberSong,
  songEnded,
  SongHistory,
  trackName,
  trackUri,
  SpotifyEmbedController,
} from '../lib/spotifyEmbed';
import { DECADES_DB } from '../constants';
import { createSpotifyController, useConnectPlayback, usePremiumPlayback } from '../lib/spotifyPremium';
import { retryConnect, useConnectAttempt } from '../lib/spotifyConnect';
import { isMuted, setMuted, useMuted } from '../lib/mute';
import { useConsent } from '../lib/privacy';
import { createMusicStatus, reportPlayback } from '../lib/musicStatus';
import { SpotifyHit, useSpotifyApi } from '../lib/spotifyApi';
import { youthPool } from '../lib/youthMusic';
import { afterChristmasEve, METAL_XMAS_PLAYLIST, useChristmas } from '../lib/season';
import { tr } from '../lib/i18n';
import { holdMusicFor, isMusicDucked, isMusicHeld, isMusicQuiet, onMusicDuck, onMusicHold, onMusicQuiet, QUIET } from '../lib/musicDuck';

// In the Christmas season (lib/season.ts, Marco 2026-10-14: "im Radio soll
// automatisch Weihnachtsmusik laufen") the radio plays Spotify's editorial
// "Christmas Hits" instead of the decade's playlist, and once Christmas Eve is
// over "Metal Christmas", the same as in the arcade (Marco, 2026-12-25).
const XMAS_MUSIC = 'xmas';
const XMAS_PLAYLIST = '37i9dQZF1DX0Yxoavh5qJV';
const METAL_XMAS_MUSIC = 'xmas-metal';
const isXmasMusic = (key: string) => key === XMAS_MUSIC || key === METAL_XMAS_MUSIC;
const playlistOf = (key: string): string | undefined =>
  key === XMAS_MUSIC ? XMAS_PLAYLIST : key === METAL_XMAS_MUSIC ? METAL_XMAS_PLAYLIST : DECADES_DB[key]?.spotifyPlaylistId;

// Auto-plays the current decade's official Spotify playlist in the
// background, starting the moment the visitor's first tap/click/keypress
// unlocks audio (browsers block any audio before a user gesture, Spotify's
// embed included). Spotify exposes no volume control for this API, so
// playback always runs at whatever level the visitor's own Spotify session
// is set to. The app-wide speaker switch (lib/mute) pauses it instead.
// Nothing from Spotify loads until the visitor allowed it (lib/privacy).
// Nor does anything play before `enabled` (the welcome screen with its
// ticking clock and gong has to finish first, see App.tsx).
//
// The songs come in random order (Marco, 2026-10-05: always hearing the
// same first song got boring), right from the first one. The embed has no
// shuffle, so the hook plays one random song of the playlist after the
// other (lib/spotifyEmbed: playlistTracks, randomTrack); if the track list
// can't be loaded, the playlist runs from the top as before.
// (The fixed opening song "Back to Back" by Pretty Maids was taken out the
// same day at Marco's request, see _removed_content/.)
// Back / play / next live in the small player bar at the bottom centre
// (components/SpotifyBar, 2026-10-06): next = another random song, back =
// the song heard before.

// Signed in with Spotify, the songs come from "hits of <year>" playlists of
// the years the visitor grew up in (lib/youthMusic), not only from the
// decade's one playlist; `youthLabel` then names those years.

/** Music fading out when Gaming opens, and back in afterwards (ms). */
/** The level when no voice speaks and nothing holds the music. */
const usual = () => (isMusicQuiet() ? QUIET : 1);
const HOLD_FADE_MS = 2500;
const HOLD_RETURN_MS = 2500;
/** This long after it was told to play, music counts as playing even if the player hasn't said so yet. */
const ASKED_MS = 10000;
/** Spotify's player gets this long to report ready (ms). */
const READY_MS = 25000;

export function useSpotifyBackground(decade: string, enabled = true, birthYear: number | null = null, decadeOverXmas = false) {
  // `decadeOverXmas`: a destination was picked, so its decade plays even in the Christmas season.
  const christmas = useChristmas() && !decadeOverXmas;
  const currentDecade = christmas ? (afterChristmasEve() ? METAL_XMAS_MUSIC : XMAS_MUSIC) : decade;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SpotifyEmbedController | null>(null);
  const unlockedRef = useRef(false);
  const [isReady, setIsReady] = useState(false);
  // Spotify's player never got ready: the panel says so and offers another
  // try instead of loading for good (Marco, 2026-12-25).
  const [stalled, setStalled] = useState(false);
  const triedAgainRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const playingRef = useRef(false);
  playingRef.current = isPlaying;
  const muted = useMuted();
  const startedRef = useRef(false);
  // Paused with the player's own button: coming back from the background
  // (or switching sound back on) must not restart it.
  const userPausedRef = useRef(false);
  const allowed = useConsent('spotify') === true;
  // Signed in with Premium: Spotify's own player, which fades in.
  const premium = usePremiumPlayback();
  // On phones Premium plays through the visitor's Spotify app instead
  // (lib/spotifyConnect); "Try again" in the music panel builds it anew.
  const connect = useConnectPlayback();
  const connectAttempt = useConnectAttempt();
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const decadeRef = useRef(currentDecade);
  decadeRef.current = currentDecade;
  // The current single song played > 1 s (so a stop at 0 means it is over).
  const heardRef = useRef(false);
  // true while a single random song of the decade plays (not the whole
  // playlist): its end starts the next random one.
  const shuffleRef = useRef(false);
  // Track ids per decade playlist, filled as they arrive.
  const tracksRef = useRef<Record<string, string[]>>({});
  // The single song playing right now (null: whole playlist) and the ones
  // before it, for the player bar.
  const [song, setSong] = useState<string | null>(null);
  const historyRef = useRef<SongHistory>({ ids: [] });
  // Position, song and volume for the open player panel.
  const statusRef = useRef(createMusicStatus());
  // Something other than the decade's songs plays (Marco, 2026-10-07): a
  // search pick from the player, or (auto) the song to a music word that is
  // open. null: the decade's own music.
  const [special, setSpecial] = useState<(SpotifyHit & { auto: boolean }) | null>(null);
  const signedIn = useSpotifyApi();
  // "Hits von 1983–1989" while the songs come from the person's years.
  const [youthLabel, setYouthLabel] = useState<string | null>(null);
  // Song pools per decade from those years (lib/youthMusic).
  const youthRef = useRef<Record<string, string[]>>({});
  const specialRef = useRef(special);
  specialRef.current = special;
  // When the player was last told to play: it says so itself only a moment
  // later, and a TV switched on meanwhile must still know there was music.
  const askedRef = useRef(0);
  // First playback uses play(); afterwards resume() continues the track.
  const start = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller || !enabledRef.current || !unlockedRef.current || isMuted()) return;
    // Gaming is open (holdMusic): the hall plays its own music on the same
    // Spotify account. Starting here would take it away from the hall.
    if (isMusicHeld()) return;
    startedRef.current = true;
    userPausedRef.current = false;
    askedRef.current = Date.now();
    controller.play();
  }, []);

  // A random song of the current decade (the next one follows when it
  // ends), or its whole playlist when there is no track list.
  const playDecade = useCallback(() => {
    const controller = controllerRef.current;
    const playlistId = playlistOf(decadeRef.current);
    if (!controller || !playlistId) return;
    setSpecial(null);
    const id = randomTrack(youthRef.current[decadeRef.current] ?? tracksRef.current[playlistId] ?? []);
    if (id) rememberSong(historyRef.current, id);
    setSong(id);
    shuffleRef.current = !!id;
    heardRef.current = false;
    controller.loadUri(id ? trackUri(id) : playlistUri(playlistId));
    startedRef.current = false;
    start();
  }, [start]);

  // "Zurück" in the player bar: the song before, or this one from the start.
  const playPrevious = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (specialRef.current) {
      if (specialRef.current.kind !== 'track' && controller.previousTrack) controller.previousTrack();
      else controller.seek(0);
      return;
    }
    const id = previousSong(historyRef.current);
    userPausedRef.current = false;
    if (!id) {
      controller.seek(0);
      if (isMuted()) setMuted(false);
      else start();
      return;
    }
    setSong(id);
    shuffleRef.current = true;
    heardRef.current = false;
    controller.loadUri(trackUri(id));
    startedRef.current = false;
    if (isMuted()) setMuted(false);
    else start();
  }, [start]);

  // "Weiter" in the player bar: another random song of the decade.
  const playNext = useCallback(() => {
    userPausedRef.current = false;
    if (isMuted()) setMuted(false);
    const sp = specialRef.current;
    if (sp && sp.kind !== 'track' && controllerRef.current?.nextTrack) controllerRef.current.nextTrack();
    else playDecade();
  }, [playDecade]);

  // A search pick (or, with `auto`, the song to the topic on screen):
  // plays it instead of the decade's songs. A single song goes back to the
  // decade when it ends; an album, artist or playlist keeps running.
  const playUri = useCallback(
    (hit: SpotifyHit, auto = false) => {
      const controller = controllerRef.current;
      if (!controller) return;
      setSpecial({ ...hit, auto });
      setSong(null);
      shuffleRef.current = false;
      heardRef.current = false;
      controller.loadUri(hit.uri);
      startedRef.current = false;
      if (!auto) {
        userPausedRef.current = false;
        if (isMuted()) setMuted(false);
      }
      if (!userPausedRef.current) start();
    },
    [start]
  );

  /** Back to the decade's own music. */
  const backToTheme = useCallback(() => {
    if (specialRef.current) playDecade();
  }, [playDecade]);

  const seek = useCallback((seconds: number) => controllerRef.current?.seek(seconds), []);
  const setVolume = useCallback((v: number) => {
    controllerRef.current?.setVolume?.(v);
    statusRef.current.set({ volume: v });
  }, []);

  // Created once consent is there; later decade changes reuse it via
  // loadUri below. Withdrawing consent removes the player again.
  useEffect(() => {
    if (!allowed || !containerRef.current) return;
    const playlistId = playlistOf(currentDecade);
    if (!playlistId) return;
    let cancelled = false;
    let gotReady = false;
    setStalled(false);
    const giveUp = () => {
      window.clearTimeout(readyTimer);
      if (cancelled || gotReady) return;
      // Once by itself, then only when asked to.
      if (!triedAgainRef.current) {
        triedAgainRef.current = true;
        retryConnect();
      } else setStalled(true);
    };
    const readyTimer = window.setTimeout(giveUp, READY_MS);
    const host = containerRef.current;
    // The first song is already a random one: wait (briefly) for the list.
    playlistTracksWithin(playlistId, 3000)
      .then((tracks) => {
        if (tracks.length) tracksRef.current[playlistId] = tracks;
        // The visitor may have switched decades in the meantime.
        const id = playlistOf(decadeRef.current) === playlistId ? randomTrack(tracks) : null;
        if (id) rememberSong(historyRef.current, id);
        // A new player (e.g. the embed taking over) starts with the own music.
        setSpecial(null);
        setSong(id);
        shuffleRef.current = !!id;
        heardRef.current = false;
        return createSpotifyController(host, id ? trackUri(id) : playlistUri(playlistId), { connect: true });
      })
      .then((controller) => {
        if (cancelled) {
          controller.destroy();
          return;
        }
        controllerRef.current = controller;
        statusRef.current.set({ volume: controller.getVolume?.() ?? null, track: null });
        controller.addListener('ready', () => {
          gotReady = true;
          window.clearTimeout(readyTimer);
          triedAgainRef.current = false;
          setStalled(false);
          setIsReady(true);
          // play() before the player was ready gets lost: try again now.
          if (startedRef.current && !userPausedRef.current) start();
        });
        controller.addListener('playback_update', (e: any) => {
          const data = e?.data ?? {};
          setIsPlaying(!data.isPaused);
          reportPlayback(statusRef.current, data);
          const position = Number(data.position) || 0;
          if (position > 1000) heardRef.current = true;
          const single = shuffleRef.current || specialRef.current?.kind === 'track';
          // A song paused with the player's button is not over, even if
          // Spotify reports it back at 0 (Marco, 2026-10-14: pause had no
          // effect because a new song started right away).
          // While Gaming is open its hall plays on the same Spotify account,
          // so this player sees its own song stop or vanish. That is not the
          // end of a song: picking a new one here took the music away from
          // the hall, whose player then did the same, and both kept skipping
          // to new songs every second (Marco, 2026-12-19).
          if (isMusicHeld()) return;
          if (single && !userPausedRef.current && songEnded(data, heardRef.current)) playDecade();
        });
        start();
      })
      .catch(giveUp);
    return () => {
      cancelled = true;
      window.clearTimeout(readyTimer);
      controllerRef.current?.destroy();
      controllerRef.current = null;
      setIsReady(false);
      setIsPlaying(false);
    };
    // Only consent (or a Premium login coming or going, or the Spotify app
    // being found or lost) recreates the controller — decade switches are
    // handled by the effect below via loadUri.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, premium, connect, connectAttempt]);

  useEffect(() => {
    const playlistId = playlistOf(currentDecade);
    if (!allowed || !playlistId) return;
    const switching = !!controllerRef.current;
    playlistTracksWithin(playlistId, 3000).then((tracks) => {
      if (tracks.length) tracksRef.current[playlistId] = tracks;
      // A search pick keeps playing; the decade takes over when it is done.
      if (switching && decadeRef.current === currentDecade && !specialRef.current) playDecade();
    });
  }, [currentDecade, allowed, playDecade]);

  // The person's own years, once signed in: their songs take over from the
  // next song on (the one playing keeps going).
  useEffect(() => {
    if (!allowed || !signedIn || isXmasMusic(currentDecade)) {
      youthRef.current = {};
      setYouthLabel(null);
      return;
    }
    let live = true;
    youthPool(currentDecade, birthYear).then((pool) => {
      if (!live) return;
      if (pool) youthRef.current[currentDecade] = pool.tracks;
      else delete youthRef.current[currentDecade];
      setYouthLabel(pool ? pool.label : null);
    });
    return () => {
      live = false;
    };
  }, [allowed, signedIn, currentDecade, birthYear]);

  useEffect(() => {
    const unlock = () => {
      if (unlockedRef.current) return;
      unlockedRef.current = true;
      start();
    };
    const events: (keyof DocumentEventMap)[] = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((evt) => document.addEventListener(evt, unlock, { once: true, capture: true }));
    return () => events.forEach((evt) => document.removeEventListener(evt, unlock, { capture: true }));
  }, [start]);

  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (muted) controller.pause();
    else if (userPausedRef.current || !enabledRef.current || isMusicHeld()) return;
    else if (startedRef.current) {
      askedRef.current = Date.now();
      controller.resume();
    } else start();
  }, [muted, start]);

  // The welcome screen just finished: start now (its button press already
  // unlocked audio). Going back to the welcome screen (settings) pauses the
  // music; leaving it again carries on with the same song.
  useEffect(() => {
    const controller = controllerRef.current;
    if (!enabled) {
      if (startedRef.current) controller?.pause();
      return;
    }
    if (userPausedRef.current || isMusicHeld()) return;
    if (!startedRef.current) start();
    else if (!isMuted()) controller?.resume();
  }, [enabled, start]);

  // A voice speaks ("Welcome back", lib/robotVoice): the music steps back.
  // Premium glides quieter and back; the embed, which has no volume, pauses
  // for that moment and carries on.
  const duckPausedRef = useRef(false);
  useEffect(
    () =>
      onMusicDuck((on) => {
        const controller = controllerRef.current;
        if (!controller) return;
        // Faded out for Gaming: the end of a duck must not bring it back.
        if (isMusicHeld()) return;
        if (controller.setLevel) {
          controller.setLevel(on ? Math.min(0.2, usual()) : usual(), on ? 350 : 1500);
          return;
        }
        if (on) {
          if (!playingRef.current) return;
          duckPausedRef.current = true;
          controller.pause();
          return;
        }
        if (!duckPausedRef.current) return;
        duckPausedRef.current = false;
        if (!userPausedRef.current && enabledRef.current && !isMuted()) controller.resume();
      }),
    []
  );

  // In front of the pub's door the music goes very quiet, and comes back as one
  // walks on (lib/pubSound.ts). A pause or a voice in between has the last word.
  useEffect(
    () =>
      onMusicQuiet((on) => {
        const controller = controllerRef.current;
        // Only Spotify's browser player has a volume. The Spotify app on the phone
        // just played on as loud as before (Marco, 2026-12-30: "die Musik bleibt immer
        // genau gleich laut"), so there it fades out and waits, like inside the pub.
        holdMusicFor('pub-door', on && !!controller && !controller.setLevel);
        if (!isMusicHeld() && !isMusicDucked()) controller?.setLevel?.(usual(), on ? 1400 : 1800);
      }),
    []
  );

  // Gaming opens (components/TimetravelPortal, kind "gaming"): the music
  // fades out over a few seconds and stops; back in RetroMind it fades in
  // again, if it was playing and nobody paused it meanwhile.
  const holdPausedRef = useRef(false);
  useEffect(() => {
    let stopTimer: number | null = null;
    let checks: number[] = [];
    const unsub = onMusicHold((on) => {
      const controller = controllerRef.current;
      checks.forEach((t) => window.clearTimeout(t));
      checks = [];
      if (stopTimer !== null) {
        window.clearTimeout(stopTimer);
        stopTimer = null;
      }
      if (!controller) return;
      if (on) {
        const asked = !userPausedRef.current && Date.now() - askedRef.current < ASKED_MS;
        if (!playingRef.current && !duckPausedRef.current && !asked) {
          // The Spotify app may play without having said so: quiet all the same.
          if (startedRef.current) controller.fadeOut?.();
          return;
        }
        holdPausedRef.current = true;
        duckPausedRef.current = false;
        if (controller.setLevel) {
          controller.setLevel(0, HOLD_FADE_MS);
          stopTimer = window.setTimeout(() => {
            stopTimer = null;
            if (isMusicHeld()) controller.pause();
          }, HOLD_FADE_MS + 100);
        } else if (controller.fadeOut) {
          controller.fadeOut();
        } else {
          controller.pause();
        }
        return;
      }
      if (!holdPausedRef.current) {
        // It was to begin just while something else had the sound.
        if (!startedRef.current && !userPausedRef.current) start();
        return;
      }
      holdPausedRef.current = false;
      if (userPausedRef.current || !enabledRef.current || isMuted()) {
        controller.setLevel?.(usual(), 0);
        return;
      }
      askedRef.current = Date.now();
      controller.resume();
      controller.setLevel?.(usual(), HOLD_RETURN_MS);
      // The phone may still have given the sound to the video, and Spotify
      // stops again: look twice whether the music really came back.
      checks = [2500, 6000].map((ms) =>
        window.setTimeout(() => {
          if (playingRef.current || controllerRef.current !== controller || userPausedRef.current || !enabledRef.current || isMuted() || isMusicHeld()) return;
          controller.resume();
        }, ms)
      );
    });
    return () => {
      checks.forEach((t) => window.clearTimeout(t));
      if (stopTimer !== null) window.clearTimeout(stopTimer);
      unsub();
    };
  }, [start]);

  const togglePlay = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (isPlaying) {
      userPausedRef.current = true;
      controller.pause();
      // Show it at once; Spotify's own report can lag behind.
      setIsPlaying(false);
      // Some players swallow a pause that comes right after a start: if the
      // song still runs a moment later, pause again.
      window.setTimeout(() => {
        if (userPausedRef.current && controllerRef.current === controller && playingRef.current) controller.pause();
      }, 1200);
      return;
    }
    userPausedRef.current = false;
    // Pressing play while everything is muted switches the sound back on
    // (the effect above then resumes the playlist).
    if (isMuted()) setMuted(false);
    else if (startedRef.current) controller.resume();
    else start();
  }, [isPlaying, start]);

  return {
    containerRef,
    isReady,
    /** Spotify doesn't answer; `retry` builds the player anew. */
    stalled,
    retry: retryConnect,
    isPlaying,
    togglePlay,
    allowed,
    playNext,
    playPrevious,
    /** "Title · Artist" of the song playing, when known. */
    songTitle: special ? `${special.name} · ${special.sub}` : trackName(song),
    /** spotify:track:… of that song, when one single song plays. */
    songUri: special ? (special.kind === 'track' ? special.uri : null) : song ? `spotify:track:${song}` : null,
    /** "Hits von 1983–1989" while the songs come from the person's own years. */
    youthLabel: currentDecade === METAL_XMAS_MUSIC ? 'Metal Christmas' : christmas ? tr('Christmas songs', 'Weihnachtslieder') : youthLabel,
    /** A single random song plays, so next/back can switch songs. */
    canSkip: !!song || !!special,
    status: statusRef.current,
    playUri,
    backToTheme,
    special,
    seek,
    setVolume,
  };
}
