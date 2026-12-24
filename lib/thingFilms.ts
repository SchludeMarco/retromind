import { sharedAudioContext } from './clockSounds';
import { isMuted } from './mute';
import { playTvOn } from './roomSounds';
import { buildPageTurn, playChime } from './uiSounds';
import './thingFilms.css';

// The things in the Stube wake up (Marco's plan "Der Schwung bleibt", stage 4,
// 2026-12-24): a tap lets a short film grow out of the thing until it fills the
// screen, and the area appears out of its light. The films are rendered ahead
// (scripts/film/things.py) and loaded one by one once one stands in the room.
// The area opens underneath at the same moment, so nobody waits for a film; a
// tap skips it, and from the second time on it runs faster. The window and the
// computer have their own time tunnel (components/TimetravelPortal.tsx).

/** The things with a film, and the colour it starts with until its first picture is there. */
const FILMS = { tv: '#000', radio: '#1b1a20', calendar: '#5a3a20', train: '#000', album: '#3a2015' } as const;
export type ThingFilm = keyof typeof FILMS;
export const hasFilm = (id: string): id is ThingFilm => id in FILMS;

const GROW_MS = 300;
/** Here the film is all light: the area may come through. */
const LIGHT_MS = 1080;
const FADE_MS = 280;
const AGAIN = 1.5;
/** No picture by then: given up. */
const PATIENCE_MS = 450;

const blobs = new Map<ThingFilm, string>();
const seen = new Set<ThingFilm>();
let loading = false;
let warm: { id: ThingFilm; video: HTMLVideoElement } | null = null;
let running: (() => void) | null = null;
let opening: number | undefined;

/** The films are upright; on a wide screen the areas open as before. */
const wanted = () =>
  window.innerWidth / window.innerHeight < 0.8 &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

/** From the room, once the landing is over: one film after another. */
export async function loadThingFilms() {
  if (loading || !wanted()) return;
  loading = true;
  for (const id of Object.keys(FILMS) as ThingFilm[]) {
    if (blobs.has(id)) continue;
    try {
      const res = await fetch(`/film/oeffnen-${id}.mp4`);
      if (res.ok) blobs.set(id, URL.createObjectURL(await res.blob()));
    } catch {
      break; // offline: tried again the next time in the room
    }
  }
  loading = false;
}

/** The finger touches the thing: its film gets ready. */
export function warmThingFilm(id: string) {
  if (!hasFilm(id) || !blobs.has(id) || warm?.id === id || !wanted()) return;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.disablePictureInPicture = true;
  video.src = blobs.get(id)!;
  video.load();
  warm = { id, video };
}

function kicks(rate: number) {
  const c = isMuted() ? null : sharedAudioContext();
  if (!c || c.state !== 'running') return;
  for (let i = 0; i < 3; i++) {
    const t = c.currentTime + 0.02 + (i * 0.4) / rate;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.34);
  }
}

function flutter(pages: number, every: number) {
  const c = isMuted() ? null : sharedAudioContext();
  if (!c || c.state !== 'running') return;
  for (let i = 0; i < pages; i++) buildPageTurn(c, c.destination, c.currentTime + 0.05 + i * every);
}

function sound(id: ThingFilm, rate: number, music: boolean) {
  if (id === 'tv') playTvOn();
  else if (id === 'radio') !music && kicks(rate);
  else if (id === 'calendar') flutter(6, 0.13 / rate);
  else if (id === 'album') {
    flutter(1, 0);
    window.setTimeout(playChime, 300 / rate);
  }
  // The train toots by itself (components/Interview.tsx).
}

/** Plays the film out of the thing at `from`. Whatever it opens is opened by the caller at the same time. */
export function playThingFilm(id: string, from: DOMRect | undefined, music = false) {
  if (!hasFilm(id) || !from || !blobs.has(id) || !wanted()) return;
  running?.();
  warmThingFilm(id);
  const { video } = warm!;
  warm = null;
  const rate = seen.has(id) ? AGAIN : 1;
  seen.add(id);

  const W = window.innerWidth;
  const H = window.innerHeight;
  const left = Math.max(0, Math.min(W - 40, from.left));
  const top = Math.max(0, Math.min(H - 40, from.top));
  const right = Math.max(left + 40, Math.min(W, from.right));
  const bottom = Math.max(top + 40, Math.min(H, from.bottom));
  const layer = document.createElement('div');
  layer.className = 'rm-thing-film';
  layer.setAttribute('aria-hidden', 'true');
  layer.style.background = FILMS[id];
  layer.append(video);
  document.body.append(layer);
  // Longer than the train takes to dissolve in, or it would do so once more.
  document.documentElement.classList.add('rm-thing-opening');
  window.clearTimeout(opening);
  opening = window.setTimeout(() => document.documentElement.classList.remove('rm-thing-opening'), 3200);

  const grow = { duration: GROW_MS / rate, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' };
  layer.animate([{ clipPath: `inset(${top}px ${W - right}px ${H - bottom}px ${left}px round 16px)` }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], grow);
  const small = Math.max(0.2, (right - left) / W, (bottom - top) / H);
  video.animate(
    [{ transform: `translate(${(left + right - W) / 2}px, ${(top + bottom - H) / 2}px) scale(${small})` }, { transform: 'none' }],
    grow
  );

  const timers: number[] = [];
  let over = false;
  const remove = () => {
    timers.forEach((t) => window.clearTimeout(t));
    video.pause();
    video.removeAttribute('src');
    video.load();
    layer.remove();
    running = null;
  };
  const end = () => {
    if (over) return;
    over = true;
    layer.classList.add('is-over');
    timers.push(window.setTimeout(remove, FADE_MS));
  };
  running = remove;
  layer.addEventListener('pointerdown', end);
  const patience = window.setTimeout(end, PATIENCE_MS);
  timers.push(patience);
  video.addEventListener('playing', () => {
    window.clearTimeout(patience);
    timers.push(window.setTimeout(end, LIGHT_MS / rate));
  }, { once: true });
  video.playbackRate = rate;
  video.play().catch(end);
  sound(id, rate, music);
}
