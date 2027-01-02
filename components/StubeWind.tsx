import React, { useEffect, useRef } from 'react';
import { isPowerMode, phoneTooSlow } from '../lib/powerMode';
import type { RoomShot } from '../lib/daylight';

// Wind in the Stube (Marco, 2026-12-22: "Die Stube ist einfach ein Standbild.
// Hier sollte auch ein bisschen Bewegung sein. Beispielsweise wegen einem
// gekippten Fenster. Die Windstärke soll zufällig variieren"). The window is
// tilted open; the lace billows into the room, the heavy curtains, the plants
// and the calendar follow, the ceiling lamp sways along. A small WebGL layer
// over the photo bends only those spots, guided by wind.webp (made by
// scripts/stube-window.py). Without WebGL the plain photo stays.
//
// Rooms with a depth map (Marco, 2026-12-23: "parallax Effekt in der Stube …
// für mehr Tiefe") are drawn whole by the same layer: looking around (tilt,
// swipe, mouse) moves what is near one way and what is far the other. The whole
// picture is only drawn while the look changes; otherwise just the wind's spots.

export interface WindRoom {
  /** Red: how far it bends, green: lace, blue: its own rhythm. */
  map: string;
  /** Left and right lace: x at the wall side and at the opening (photo pixels). */
  lace: [number, number, number, number];
  /** The spots that move at all; only these are drawn (left, top, width, height). */
  spots: [number, number, number, number][];
  /** How near everything is (scripts/stube-depth.py); without it the room stays flat. */
  depth?: string;
}

/** A room is 1024 photo pixels wide, a wide one 2048 (scripts/stube-wide.py). */
export const roomWidth = (wide?: boolean) => (wide ? 2 * W : W);

/** Where one looks: -1 … 1 each way. */
export interface Look { x: number; y: number; /** What of the room's width is in its frame (0 … 1); only that is drawn. */ from?: number; to?: number; /** The view drifts by itself, very slowly (useStubePan). */ drift?: boolean }
/** Set on the room while it is drawn with depth; an attribute, as React rewrites its classes. */
export const DEEP_ATTR = 'data-deep';
/** How far something moves per unit of nearness, in photo pixels, and the nearness that stays put. */
const SHIFT = 34;
const PIVOT = 1.47;
/** One walks further through a wide room, so its depth shows more. */
const shiftOf = (width: number) => (width > 1024 ? 54 : SHIFT);
/** Up and down moves less than sideways: that is where the photo knows least behind things. */
const UPDOWN = 0.6;
const NEAR = 2.5; // white in the depth map, the same number in scripts/stube-depth.py
/** --rm-deep for things lying over the photo (1 = back wall), so they move along with it. */
export const deepVar = (near: number, width = 1024): React.CSSProperties =>
  ({ ['--rm-deep' as string]: ((-shiftOf(width) * (near - PIVOT) * 106) / width).toFixed(3) }) as React.CSSProperties;
/** Wind spots are drawn this much larger, as the look moves them. */
const ROAM = 36;

interface Shots { from: RoomShot; to: RoomShot; t: number }

const W = 1024;
const H = 1536;
const FADE_MS = 5200; // twice --rm-fade in stubeHub.css (the old photos leave after the new ones came)
const WALL = [42 / 255, 29 / 255, 20 / 255]; // behind the photos: #2a1d14
const FRAME_MS = 1000 / 30;
const LEAN_FRAME_MS = 1000 / 20;
/** While one looks around; without a limit a 90 Hz phone drew the whole room 90 times a second. */
const MOVE_MS = 1000 / 60;
const LEAN_MOVE_MS = 1000 / 30;
const ORDER: RoomShot[] = ['morning', 'day', 'evening', 'night'];

const vert = (W: number) => `attribute vec2 a; varying vec2 q;
void main() { q = a; gl_Position = vec4(a.x / ${W / 2}. - 1., 1. - a.y / ${H / 2}., 0., 1.); }`;

const frag = (deep: boolean, W: number) => `precision highp float;
varying vec2 q;
uniform sampler2D s0, s1, s2, s3, map;
uniform vec4 mixw, lace;
uniform vec3 back;
uniform float wind, beat;
const vec2 SIZE = vec2(${W}., ${H}.);
${deep ? deepCode(shiftOf(W)) : ''}vec3 photo(vec2 p) {
  vec2 u = p / SIZE;
  vec3 c = back;
  if (mixw.x > 0.) c += mixw.x * texture2D(s0, u).rgb;
  if (mixw.y > 0.) c += mixw.y * texture2D(s1, u).rgb;
  if (mixw.z > 0.) c += mixw.z * texture2D(s2, u).rgb;
  if (mixw.w > 0.) c += mixw.w * texture2D(s3, u).rgb;
  return c;
}
void main() {
  // Where in the photo this point is; the lace always hangs at the wall.
  vec2 p0 = ${deep ? 'seen(q)' : 'q'};
  vec2 w = ${deep ? 'q - moved(1.)' : 'q'};
  vec4 m = texture2D(map, p0 / SIZE);
  // Plants, heavy curtains, calendar: lean away from the window and tremble.
  float r = m.b * 20.;
  float lean = 0.45 + 0.55 * sin(beat * (0.8 + m.b * 0.5) + r + p0.y * 0.008);
  float shiver = sin(beat * 2.6 + r * 2. + (p0.x + p0.y) * 0.045);
  vec2 d = m.r * wind * vec2(-9.5 * lean - 2.2 * shiver, 2. * shiver);
  vec4 col = vec4(photo(p0 - d), 1.)${deep ? '' : ' * smoothstep(0., 0.03, m.r)'};
  // Lace: fixed at the rail and the wall, its free edge blows over the opening.
  bool left = w.x < 0.5 * (lace.y + lace.w);
  vec2 e = left ? lace.xy : lace.zw;
  float span = e.y - e.x;
  float u = clamp((w.x - e.x) / span, 0., 1.);
  float down = pow(clamp((w.y - 325.) / 375., 0., 1.), 1.4);
  float swell = 0.55 + 0.45 * sin(beat * 0.9 - w.y * 0.011 + (left ? 0. : 1.7));
  float fold = w.x * 0.17 + w.y * 0.012 - beat * 2.1;
  float push = u * down * wind;
  vec2 l = vec2(span * 0.52 * push * swell + 1.7 * push * sin(fold), 6. * push * swell);
  vec2 p = w - l;
  float cover = texture2D(map, p / SIZE).g;
  if (cover > 0.003) {
    vec3 c = photo(p) * (1. + 0.17 * down * wind * cos(fold) * (0.3 + 0.7 * u));
    col = mix(col, vec4(min(c, 1.), 1.), cover);
  }
  gl_FragColor = col;
}`;

// Finds what one sees at a point from the shifted view: going from near to far,
// the first surface in the way.
const deepCode = (shift: number) => `uniform sampler2D depth;
uniform vec2 look;
vec2 moved(float n) { return -look * ${shift}. * (n - ${PIVOT}); }
float nearAt(vec2 p) { return texture2D(depth, p / SIZE).r * ${NEAR}; }
vec2 seen(vec2 q) {
  float hi = 2.45, lo = 2.45;
  for (int i = 0; i < 12; i++) {
    lo = hi - 0.1667;
    if (nearAt(q - moved(lo)) >= lo) break;
    hi = lo;
  }
  for (int i = 0; i < 4; i++) {
    float mid = 0.5 * (hi + lo);
    if (nearAt(q - moved(mid)) >= mid) lo = mid; else hi = mid;
  }
  vec2 edge = q - moved(lo);
  // Uncovered behind something near: the photo knows nothing of it, so what is
  // beside it is mirrored in instead of smeared.
  float behind = nearAt(q - moved(hi + 0.12));
  return lo - behind > 0.14 ? 2. * edge - q + moved(behind) : edge;
}
`;

/** Now and then the view wanders a little by itself, so the depth shows without tilting. */
const WANDER_MS = 5200;
const WANDER_EVERY = 20000;

/** A new wind strength every few seconds: mostly a breeze, sometimes calm, now and then a gust. */
function nextWind(stormy: boolean): { strength: number; hold: number } {
  const r = Math.random();
  const strength = r < 0.2 ? 0.04 + Math.random() * 0.12 : r < 0.72 ? 0.25 + Math.random() * 0.35 : 0.7 + Math.random() * 0.3;
  return { strength: stormy ? 0.45 + strength * 0.55 : strength, hold: 2000 + Math.random() * 5000 };
}

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, no) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = no;
    img.src = src;
  });

export const StubeWind: React.FC<{
  room: WindRoom;
  src: Record<RoomShot, string>;
  shots: Shots;
  paused: boolean;
  stormy: boolean;
  /** The landing or NOS Injection runs: the phone is needed there, the room
   *  is drawn once in full width and then rests (not in the power mode). */
  resting: boolean;
  /** The photos underneath (img data-shot), to fade exactly like them. */
  photosRef: React.RefObject<HTMLDivElement | null>;
  /** Gets --rm-wind-lamp, the sway of the ceiling lamp. */
  lampRef: React.RefObject<HTMLDivElement | null>;
  /** Where one looks right now, and the room that gets it as CSS variables. */
  lookRef: React.RefObject<Look>;
  wide?: boolean;
  roomRef: React.RefObject<HTMLDivElement | null>;
}> = ({ room, src, shots, paused, stormy, resting, photosRef, lampRef, lookRef, roomRef, wide }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const live = useRef({ shots, paused, stormy, resting });
  live.current = { shots, paused, stormy, resting };

  useEffect(() => {
    const host = hostRef.current;
    if (!host || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: !!room.depth });
    if (!gl) return;
    const lamp = lampRef.current;
    const roomEl = roomRef.current;
    const deep = !!room.depth;
    const W = roomWidth(wide);

    const prog = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, vert(W)], [gl.FRAGMENT_SHADER, frag(deep, W)]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const spots = deep
      ? [[0, 0, W, H], ...room.spots.map(([x, y, w, h]) => [x - ROAM, y - ROAM, w + 2 * ROAM, h + 2 * ROAM])]
      : room.spots;
    const corners = spots.flatMap(([x, y, w, h]) => [x, y, x + w, y, x, y + h, x, y + h, x + w, y, x + w, y + h]);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
    const at = (n: string) => gl.getUniformLocation(prog, n);
    ['s0', 's1', 's2', 's3', 'map', 'depth'].forEach((n, i) => gl.uniform1i(at(n), i));
    gl.uniform4f(at('lace'), ...room.lace);
    const uMix = at('mixw');
    const uBack = at('back');
    const uWind = at('wind');
    const uBeat = at('beat');
    const uLook = at('look');

    const upload = (unit: number, img: HTMLImageElement) => {
      const tex = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      // The photos are no power of two, so: no mipmaps, no repeating.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    };

    let dead = false;
    let raf = 0;
    let mapReady = false;
    const photos: Partial<Record<RoomShot, WebGLTexture | 'loading'>> = {};
    const ready = (s: RoomShot) => !!photos[s] && photos[s] !== 'loading';
    const need = (s: RoomShot) => {
      if (photos[s]) return;
      photos[s] = 'loading';
      load(src[s]).then(
        (img) => {
          if (!dead) photos[s] = upload(ORDER.indexOf(s), img);
        },
        () => stop()
      );
    };
    Promise.all([load(room.map), room.depth ? load(room.depth) : null]).then(
      ([map, depth]) => {
        if (dead) return;
        upload(4, map);
        if (depth) upload(5, depth);
        mapReady = true;
      },
      () => stop()
    );

    // Without the power mode fewer pixels from the start (lib/powerMode.ts).
    const power = isPowerMode();
    const frameMs = power ? FRAME_MS : LEAN_FRAME_MS;
    const moveMs = power ? MOVE_MS : LEAN_MOVE_MS;
    let scale = power ? 1 : 0.65;
    let rests = false; // drawn once in full, nothing more to do
    let whole = true; // the whole picture has to be drawn, not only the spots
    // With depth the whole picture is redrawn while swiping: not more pixels than needed.
    const resize = () => {
      const w = Math.min(deep ? 0.84 * W : W, Math.round(host.clientWidth * Math.min(window.devicePixelRatio || 1, 2) * scale));
      if (!w || w === canvas.width) return;
      canvas.width = w;
      canvas.height = Math.round((w * H) / W);
      gl.viewport(0, 0, canvas.width, canvas.height);
      whole = true;
    };
    canvas.width = 1;
    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(host);
    let visible = true;
    const sight = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    sight.observe(host);

    // How much of each light is on screen right now: read from the photos
    // underneath, so both fade as one, however fast the lamp is tapped.
    const mixNow = (): number[] => {
      const imgs = Array.from(photosRef.current?.querySelectorAll('img') ?? [])
        .filter((img) => img.complete)
        .map((img, i) => {
          const st = getComputedStyle(img);
          return { shot: img.dataset.shot as RoomShot, z: Number(st.zIndex) || 0, i, o: Number(st.opacity) };
        })
        .sort((p, n) => n.z - p.z || n.i - p.i);
      const w = [0, 0, 0, 0];
      let rest = 1;
      for (const { shot, o } of imgs) {
        w[ORDER.indexOf(shot)] += rest * o;
        rest *= 1 - o;
      }
      return w.map((v) => (v < 0.002 ? 0 : v));
    };
    let shown: number[] | null = null;
    let goal = '';
    let fadeAt = 0;

    let wind = 0;
    let target = 0.3;
    let until = 0;
    let beat = Math.random() * 50;
    let last = 0;
    let slow = 0;
    const look: Look = { x: 0, y: 0 };
    let moving = false;
    const drawn: Look = { x: 0, y: 0 }; // the look the picture was last drawn with
    let wanderAt = 0;
    let still: Look = { x: 0, y: 0 };
    let seenFrom = 0;
    let seenTo = 1;
    // On the Stube alone, as in useStubePan.
    const stube = host.closest<HTMLElement>('.rm-stube-main') ?? roomEl;
    const showLook = (l: Look) => {
      stube?.style.setProperty('--rm-look-x', l.x.toFixed(4));
      stube?.style.setProperty('--rm-look-y', l.y.toFixed(4));
    };

    const stop = (softly = false) => {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      // The still photo beneath comes through instead of popping in.
      if (softly) canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }).onfinish = () => canvas.remove();
      else canvas.remove();
      lamp?.style.removeProperty('--rm-wind-lamp');
      if (deep) {
        roomEl?.removeAttribute(DEEP_ATTR);
        showLook(lookRef.current);
      }
    };

    const frame = (now: number) => {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      const gap = now - last;
      // The slow drift does not need every frame either.
      const pace = moving && !lookRef.current.drift ? moveMs : frameMs;
      if (gap < pace - 4) return;
      last = now;
      if (!visible || live.current.paused || document.hidden || document.documentElement.classList.contains('rm-splash-up')) return;
      const rest = live.current.resting && !power;
      if (!rest && rests) {
        rests = false;
        seenFrom = -1; // all of it once more
      }

      const { shots: s } = live.current;
      const key = `${s.from}${s.to}${s.t.toFixed(3)}`;
      if (key !== goal) {
        goal = key;
        fadeAt = now;
      }
      const fading = now - fadeAt < FADE_MS;
      if (!shown || fading) {
        const mix = mixNow();
        ORDER.forEach((o, i) => mix[i] && need(o));
        const ok = mapReady && mix.some(Boolean) && ORDER.every((o, i) => !mix[i] || ready(o));
        canvas.style.visibility = ok ? '' : 'hidden';
        if (!ok) return;
        if (!shown) {
          host.appendChild(canvas);
          if (deep) roomEl?.setAttribute(DEEP_ATTR, '');
          wanderAt = now + 1500;
        }
        if (!shown || mix.some((v, i) => v !== shown![i])) whole = true;
        shown = mix;
      } else {
        // Lights that are gone free their memory.
        ORDER.forEach((o, i) => {
          if (!shown![i] && ready(o)) {
            gl.deleteTexture(photos[o] as WebGLTexture);
            delete photos[o];
          }
        });
      }

      if (rest && rests && !whole) return;

      // A phone that cannot keep up gets fewer pixels, then the still photo.
      if (gap < 1000) slow = gap > Math.max(50, pace * 1.75) ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 25) {
        if (scale < 0.65) {
          phoneTooSlow();
          return stop(true);
        }
        scale = 0.6;
        slow = 0;
        resize();
      }

      if (now > until) {
        const n = nextWind(live.current.stormy);
        target = n.strength;
        until = now + n.hold;
      }
      const dt = Math.min(gap, 100) / 1000;
      // A gust comes quickly and dies down slowly.
      wind += (target - wind) * (1 - Math.exp(-dt / (target > wind ? 0.9 : 2.2)));
      beat += dt * (0.7 + wind * 2);

      if (deep) {
        const goalLook = lookRef.current;
        const drift = !!goalLook.drift;
        // Someone looking around by hand puts off the wandering.
        if (Math.hypot(goalLook.x - still.x, goalLook.y - still.y) > 0.12) {
          still = { ...goalLook };
          if (now < wanderAt || now > wanderAt + WANDER_MS) wanderAt = now + WANDER_EVERY / 2;
        }
        const w = (now - wanderAt) / WANDER_MS;
        if (w > 1) wanderAt = now + WANDER_EVERY;
        const way = power && w > 0 && w < 1 ? Math.sin(w * 2 * Math.PI) * Math.sin(w * Math.PI) : 0;
        const tx = Math.max(-1, Math.min(1, goalLook.x + way * 0.7));
        const ty = Math.max(-1, Math.min(1, goalLook.y * UPDOWN + way * 0.12));
        moving = way !== 0 || Math.abs(tx - look.x) > 0.004 || Math.abs(ty - look.y) > 0.004;
        if (moving && !rest) {
          const k = 1 - Math.exp(-dt / 0.16);
          look.x += (tx - look.x) * k;
          look.y += (ty - look.y) * k;
        }
        // Drifting, the whole picture is only drawn again once it would show
        // (a fraction of a pixel): the moving itself is plain CSS.
        if (Math.abs(look.x - drawn.x) + Math.abs(look.y - drawn.y) > (drift ? (power ? 0.005 : 0.012) : 0)) {
          drawn.x = look.x;
          drawn.y = look.y;
          showLook(drawn);
          whole = true;
        }
        gl.uniform2f(uLook, drawn.x, drawn.y);
      }

      // Only what the frame shows is drawn (the canvas reaches 3% over the room).
      if (deep) {
        const { from = 0, to = 1 } = lookRef.current;
        const share = (v: number) => Math.max(0, Math.min(1, (v + 0.03) / 1.06));
        const a = rest ? 0 : share(from - 0.02);
        const b = rest ? 1 : share(to + 0.02);
        if (Math.abs(a - seenFrom) + Math.abs(b - seenTo) > (lookRef.current.drift ? 0.015 : 0.0005)) {
          seenFrom = a;
          seenTo = b;
          whole = true;
        }
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(Math.floor(a * canvas.width), 0, Math.ceil((b - a) * canvas.width), canvas.height);
      }

      gl.uniform4f(uMix, shown[0], shown[1], shown[2], shown[3]);
      const bare = Math.max(0, 1 - shown.reduce((p, n) => p + n, 0));
      gl.uniform3f(uBack, WALL[0] * bare, WALL[1] * bare, WALL[2] * bare);
      gl.uniform1f(uWind, wind);
      gl.uniform1f(uBeat, beat);
      if (!deep) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2);
      } else if (whole) gl.drawArrays(gl.TRIANGLES, 0, 6);
      else gl.drawArrays(gl.TRIANGLES, 6, corners.length / 2 - 6);
      whole = false;
      rests = rest;
      canvas.dataset.wind = wind.toFixed(2);
      lamp?.style.setProperty('--rm-wind-lamp', `${(wind * (0.4 + 0.9 * Math.sin(beat * 1.1))).toFixed(3)}deg`);
    };
    canvas.addEventListener('webglcontextlost', () => stop());
    raf = requestAnimationFrame(frame);
    return () => {
      stop();
      sizes.disconnect();
      sight.disconnect();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [room, src, photosRef, lampRef, lookRef, roomRef, wide]);

  return <div ref={hostRef} className="rm-stube-wind" aria-hidden="true" />;
};
