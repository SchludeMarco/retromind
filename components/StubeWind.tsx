import React, { useEffect, useRef } from 'react';
import type { RoomShot } from '../lib/daylight';

// Wind in the Stube (Marco, 2026-12-22: "Die Stube ist einfach ein Standbild.
// Hier sollte auch ein bisschen Bewegung sein. Beispielsweise wegen einem
// gekippten Fenster. Die Windstärke soll zufällig variieren"). The window is
// tilted open; the lace billows into the room, the heavy curtains, the plants
// and the calendar follow, the ceiling lamp sways along. A small WebGL layer
// over the photo bends only those spots, guided by wind.webp (made by
// scripts/stube-window.py). Without WebGL the plain photo stays.

export interface WindRoom {
  /** Red: how far it bends, green: lace, blue: its own rhythm. */
  map: string;
  /** Left and right lace: x at the wall side and at the opening (photo pixels). */
  lace: [number, number, number, number];
  /** The spots that move at all; only these are drawn (left, top, width, height). */
  spots: [number, number, number, number][];
}

interface Shots { from: RoomShot; to: RoomShot; t: number }

const W = 1024;
const H = 1536;
const FADE_MS = 5200; // twice --rm-fade in stubeHub.css (the old photos leave after the new ones came)
const WALL = [42 / 255, 29 / 255, 20 / 255]; // behind the photos: #2a1d14
const FRAME_MS = 1000 / 30;
const ORDER: RoomShot[] = ['morning', 'day', 'evening', 'night'];

const VERT = `attribute vec2 a; varying vec2 q;
void main() { q = a; gl_Position = vec4(a.x / ${W / 2}. - 1., 1. - a.y / ${H / 2}., 0., 1.); }`;

const FRAG = `precision highp float;
varying vec2 q;
uniform sampler2D s0, s1, s2, s3, map;
uniform vec4 mixw, lace;
uniform vec3 back;
uniform float wind, beat;
const vec2 SIZE = vec2(${W}., ${H}.);
vec3 photo(vec2 p) {
  vec2 u = p / SIZE;
  vec3 c = back;
  if (mixw.x > 0.) c += mixw.x * texture2D(s0, u).rgb;
  if (mixw.y > 0.) c += mixw.y * texture2D(s1, u).rgb;
  if (mixw.z > 0.) c += mixw.z * texture2D(s2, u).rgb;
  if (mixw.w > 0.) c += mixw.w * texture2D(s3, u).rgb;
  return c;
}
void main() {
  vec4 m = texture2D(map, q / SIZE);
  // Plants, heavy curtains, calendar: lean away from the window and tremble.
  float r = m.b * 20.;
  float lean = 0.45 + 0.55 * sin(beat * (0.8 + m.b * 0.5) + r + q.y * 0.008);
  float shiver = sin(beat * 2.6 + r * 2. + (q.x + q.y) * 0.045);
  vec2 d = m.r * wind * vec2(-9.5 * lean - 2.2 * shiver, 2. * shiver);
  vec4 col = vec4(photo(q - d), 1.) * smoothstep(0., 0.03, m.r);
  // Lace: fixed at the rail and the wall, its free edge blows over the opening.
  bool left = q.x < 0.5 * (lace.y + lace.w);
  vec2 e = left ? lace.xy : lace.zw;
  float span = e.y - e.x;
  float u = clamp((q.x - e.x) / span, 0., 1.);
  float down = pow(clamp((q.y - 325.) / 375., 0., 1.), 1.4);
  float swell = 0.55 + 0.45 * sin(beat * 0.9 - q.y * 0.011 + (left ? 0. : 1.7));
  float fold = q.x * 0.17 + q.y * 0.012 - beat * 2.1;
  float push = u * down * wind;
  vec2 l = vec2(span * 0.52 * push * swell + 1.7 * push * sin(fold), 6. * push * swell);
  vec2 p = q - l;
  float cover = texture2D(map, p / SIZE).g;
  if (cover > 0.003) {
    vec3 c = photo(p) * (1. + 0.17 * down * wind * cos(fold) * (0.3 + 0.7 * u));
    col = mix(col, vec4(min(c, 1.), 1.), cover);
  }
  gl_FragColor = col;
}`;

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
  /** The photos underneath (img data-shot), to fade exactly like them. */
  photosRef: React.RefObject<HTMLDivElement | null>;
  /** Gets --rm-wind-lamp, the sway of the ceiling lamp. */
  lampRef: React.RefObject<HTMLDivElement | null>;
}> = ({ room, src, shots, paused, stormy, photosRef, lampRef }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const live = useRef({ shots, paused, stormy });
  live.current = { shots, paused, stormy };

  useEffect(() => {
    const host = hostRef.current;
    if (!host || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return;
    const lamp = lampRef.current;

    const prog = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const corners = room.spots.flatMap(([x, y, w, h]) => [x, y, x + w, y, x, y + h, x, y + h, x + w, y, x + w, y + h]);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
    const at = (n: string) => gl.getUniformLocation(prog, n);
    ['s0', 's1', 's2', 's3', 'map'].forEach((n, i) => gl.uniform1i(at(n), i));
    gl.uniform4f(at('lace'), ...room.lace);
    const uMix = at('mixw');
    const uBack = at('back');
    const uWind = at('wind');
    const uBeat = at('beat');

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
    load(room.map).then(
      (img) => {
        if (dead) return;
        upload(4, img);
        mapReady = true;
      },
      () => stop()
    );

    let scale = 1;
    const resize = () => {
      const w = Math.min(W, Math.round(host.clientWidth * Math.min(window.devicePixelRatio || 1, 2) * scale));
      if (!w || w === canvas.width) return;
      canvas.width = w;
      canvas.height = Math.round((w * H) / W);
      gl.viewport(0, 0, canvas.width, canvas.height);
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

    const stop = () => {
      dead = true;
      cancelAnimationFrame(raf);
      canvas.remove();
      lamp?.style.removeProperty('--rm-wind-lamp');
    };

    const frame = (now: number) => {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      const gap = now - last;
      if (gap < FRAME_MS - 4) return;
      last = now;
      if (!visible || live.current.paused || document.hidden) return;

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
        if (!shown) host.appendChild(canvas);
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

      // A phone that cannot keep up gets fewer pixels, then the still photo.
      if (gap < 1000) slow = gap > 90 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 40) {
        if (scale < 1) return stop();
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

      gl.uniform4f(uMix, shown[0], shown[1], shown[2], shown[3]);
      const bare = Math.max(0, 1 - shown.reduce((p, n) => p + n, 0));
      gl.uniform3f(uBack, WALL[0] * bare, WALL[1] * bare, WALL[2] * bare);
      gl.uniform1f(uWind, wind);
      gl.uniform1f(uBeat, beat);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2);
      canvas.dataset.wind = wind.toFixed(2);
      lamp?.style.setProperty('--rm-wind-lamp', `${(wind * (0.4 + 0.9 * Math.sin(beat * 1.1))).toFixed(3)}deg`);
    };
    canvas.addEventListener('webglcontextlost', stop);
    raf = requestAnimationFrame(frame);
    return () => {
      stop();
      sizes.disconnect();
      sight.disconnect();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [room, src, photosRef, lampRef]);

  return <div ref={hostRef} className="rm-stube-wind" aria-hidden="true" />;
};
