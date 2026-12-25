import { getStubeRoom, type StubeRoomId } from './stubeRoom';
import { lifeStage } from './lifeStage';

// The films of the arrival, rendered ahead (scripts/film/), so the phone only
// plays them (Marco, 2026-12-24: "am besten viel Animiertes, das serverseitig
// vorher berechnet wird. Bau diesen Prozess ebenfalls in den Preload ein").
// There is a tunnel per decade and a landing per room. Only the two of the
// chosen destination are loaded, after the start's sounds and while the engine
// and the jingle play (lib/preload.ts); another destination drops them. No
// button waits for them: a film that isn't there in time is not shown, and the
// app draws the tunnel and the lights itself, as before.

const TUNNELS: number[] = [1960, 1970, 1980, 1990, 2000, 2010, 2020];
const LANDINGS: StubeRoomId[] = ['wohnzimmer80', 'kinderzimmer', 'jugendzimmer70', 'jugendzimmer80', 'jugendzimmer90', 'wohnzimmer2000', 'jugendzimmer2000'];

/** When the lights strike in the landing's film (s): the first, then one a beat. */
export const FILM_FIRST_LIGHT_MS = 1000;

interface Film {
  url: string;
  video: HTMLVideoElement | null;
  blob: string | null;
  stop: AbortController;
}
let films: { tunnel: Film | null; landing: Film | null } = { tunnel: null, landing: null };
let wanted: { destination: string; birthDate: string } | null = null;
let free = false;
let turn = 0;
let hold: () => Promise<void> = async () => undefined;

const urlsOf = (destination: string, birthDate: string) => {
  const year = Number(destination.slice(0, 4));
  const decade = Math.min(2020, Math.max(1960, Math.floor(year / 10) * 10));
  const room = getStubeRoom({ destination, year, stage: lifeStage(destination, birthDate) });
  return {
    tunnel: TUNNELS.includes(decade) ? `/film/tunnel-${decade}.mp4` : null,
    landing: LANDINGS.includes(room) ? `/film/landung-${room}.mp4?v=2` : null,
  };
};

function drop(film: Film | null) {
  if (!film) return;
  film.stop.abort();
  film.video?.removeAttribute('src');
  film.video?.load();
  if (film.blob) URL.revokeObjectURL(film.blob);
}

async function load(film: Film) {
  try {
    const res = await fetch(film.url, { signal: film.stop.signal });
    if (!res.ok) return;
    film.blob = URL.createObjectURL(await res.blob());
    if (film.stop.signal.aborted) return URL.revokeObjectURL(film.blob);
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.disablePictureInPicture = true;
    v.className = 'rm-film';
    v.setAttribute('aria-hidden', 'true');
    v.src = film.blob;
    film.video = v;
    v.load();
  } catch {
    /* given up or offline: the app draws it itself */
  }
}

async function update() {
  if (!free || !wanted) return;
  const mine = ++turn;
  const urls = urlsOf(wanted.destination, wanted.birthDate);
  for (const kind of ['tunnel', 'landing'] as const) {
    if (films[kind]?.url === urls[kind]) continue;
    drop(films[kind]);
    films = { ...films, [kind]: null };
  }
  for (const kind of ['tunnel', 'landing'] as const) {
    const url = urls[kind];
    if (!url || films[kind]) continue;
    // Not while an animation of the start runs.
    await hold();
    if (mine !== turn) return;
    const film: Film = { url, video: null, blob: null, stop: new AbortController() };
    films = { ...films, [kind]: film };
    await load(film);
    if (mine !== turn) return;
  }
}

/** From the app: where the next journey goes. */
export function wantFilms(destination: string, birthDate: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(destination) || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Someone who saves data gets the drawn version.
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  wanted = { destination, birthDate };
  void update();
}

/** From the preload: the start's own sounds are there, now the films may load. */
export function freeFilms(whenFree: () => Promise<void>) {
  hold = whenFree;
  free = true;
  void update();
}

/** The film, if it is loaded and ready to play; wound back to its start. */
export function readyFilm(kind: 'tunnel' | 'landing', key: string | number): HTMLVideoElement | null {
  const film = films[kind];
  const url = kind === 'tunnel' ? `/film/tunnel-${key}.mp4` : `/film/landung-${key}.mp4?v=2`;
  if (film?.url !== url || !film.video || film.video.readyState < 3) return null;
  film.video.pause();
  film.video.playbackRate = 1;
  if (film.video.currentTime) film.video.currentTime = 0;
  return film.video;
}
