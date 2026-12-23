import React, { useEffect, useRef } from 'react';
import { isPowerMode } from '../lib/powerMode';

// Engine oil running slowly down the logo on the start screen (Marco,
// 2026-12-23: "Das Öl sollte langsam schön flüssig am Logo … runter laufen").
// One small WebGL picture the size of the logo: the streams melt into each
// other, shine like wet oil and are cut to the logo's own shape. Without
// WebGL the logo simply stays clean.

const LOGO = '/retromind-logo-metal.webp';
const LOGO_W = 1056;
const LOGO_H = 680;
// Room below the logo for the drop that falls off its tip.
const BELOW = 50;
const FULL_FRAME_MS = 32;
const LEAN_FRAME_MS = 50;
// The oil has already started to run when the screen appears.
const HEAD_START_S = 3;
// With reduced motion: one still picture of the oil, this far along.
const STILL_S = 16;

// Each stream in logo pixels: x, top, end, half width; then seconds until it
// starts, speed (pixels per second), width of the oil welling over the top.
const STREAMS = [
  // The clock's steel ring, and the spike under it.
  [462, 62, 128, 8, 0, 7, 26], [592, 62, 330, 9, 1.5, 15, 24],
  // The letters, from the R to the d.
  [72, 384, 552, 9, 0, 13, 20], [150, 386, 566, 12, 1, 17, 26], [216, 446, 520, 8, 5, 9, 24],
  [322, 408, 548, 10, 2, 14, 14], [388, 446, 545, 7, 6, 10, 16], [492, 446, 552, 10, 0.5, 11, 26],
  [580, 388, 566, 12, 2.5, 18, 20], [708, 390, 560, 10, 0, 14, 22], [776, 386, 556, 8, 4.5, 15, 12],
  [858, 440, 520, 9, 1.5, 9, 22], [1004, 380, 560, 11, 1, 16, 16],
  // The long tip in the middle, where it gathers and drips.
  [528, 556, 664, 9, 5, 10, 10],
];
const N = STREAMS.length;

const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform sampler2D logo;
uniform vec4 stream[${N}];
uniform vec3 pace[${N}];

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

// Distance to the oil's edge, negative inside.
float oil(vec2 p) {
  float d = 1e3;
  for (int i = 0; i < ${N}; i++) {
    vec4 s = stream[i];
    vec3 c = pace[i];
    float t = time - c.x;
    if (t <= 0.0) continue;
    float id = float(i);
    float len = s.z - s.y;
    // Creeps off, runs, and slows down towards the end.
    float run = len * (1.0 - exp(-pow(t * c.y / len, 1.6)));
    float grown = smoothstep(0.0, 3.0, t);
    float tip = s.y + run;
    float y = clamp(p.y, s.y, tip);
    // Not dead straight, like oil finding its way.
    float x = s.x + 4.0 * sin(y * 0.031 + id * 1.7) + 1.8 * sin(y * 0.083 + id);
    // Thin where it has run through, thick at the tip, with fresh oil
    // following down the stream in slow swells.
    float r = s.w * (0.5 + 0.12 * sin(y * 0.05 + id * 2.3));
    r += s.w * 0.55 * exp(-pow((y - tip) / (s.w * 1.7), 2.0));
    float gap = 95.0;
    float w = mod(y - time * c.y * 1.25 + id * 37.0, gap) - gap * 0.5;
    r += s.w * 0.42 * exp(-w * w / 190.0) * smoothstep(0.0, 40.0, run);
    d = smin(d, length(vec2(p.x - x, p.y - y)) - r * grown, 13.0);
    // The oil welling over the top edge.
    // thinning out to both sides, with a short run of its own on one.
    float wide = c.z * 1.25 * grown;
    float side = clamp(p.x - s.x, -wide, wide);
    float thin = 1.0 - abs(side) / max(wide, 1.0);
    vec2 q = p - vec2(s.x + side, s.y - 2.0 + 7.0 * thin * thin + 2.0 * sin(p.x * 0.13 + id));
    d = smin(d, length(q) - s.w * (0.28 + 0.62 * thin) * grown, 24.0);
    float x2 = s.x + (mod(id, 2.0) < 0.5 ? 0.75 : -0.75) * c.z;
    float low = s.y + 4.0 + (14.0 + 9.0 * sin(id * 2.1)) * smoothstep(2.0, 16.0, t);
    float y2 = clamp(p.y, s.y, low);
    d = smin(d, length(vec2(p.x - x2, p.y - y2)) - s.w * (0.3 + 0.2 * smoothstep(low - 9.0, low, y2)) * grown, 15.0);
  }
  return d;
}

// The drop that gathers on the tip, lets go and falls.
float drop(vec2 p, out float fade) {
  float t = time - 17.0;
  fade = 0.0;
  if (t <= 0.0) return 1e3;
  float k = mod(t, 6.5);
  float grow = smoothstep(0.0, 4.6, k);
  float fall = max(0.0, k - 4.8);
  float y = 664.0 + 9.0 * grow + 260.0 * fall * fall;
  fade = 1.0 - smoothstep(698.0, 722.0, y);
  vec2 q = p - vec2(528.0, y);
  if (q.y < 0.0) q.y *= 0.55;
  return length(q) - 8.0 * grow;
}

float height(float d) {
  float q = clamp(-d / 9.0, 0.0, 1.0);
  return 9.0 * sqrt(1.0 - (1.0 - q) * (1.0 - q));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) * ${LOGO_W}.0 / size.x;
  float fade;
  float fall = drop(p, fade);
  float body = oil(p);
  if (min(body, fall) > 1.5) { gl_FragColor = vec4(0.0); return; }
  float mask = p.y < ${LOGO_H}.0 ? texture2D(logo, p / vec2(${LOGO_W}.0, ${LOGO_H}.0)).a : 0.0;
  float unused;
  float d = min(body, fall);
  float hx = height(min(oil(p + vec2(1.5, 0.0)), drop(p + vec2(1.5, 0.0), unused)));
  float hy = height(min(oil(p + vec2(0.0, 1.5)), drop(p + vec2(0.0, 1.5), unused)));
  float h = height(d);
  vec3 n = normalize(vec3((h - hx) / 1.5, (h - hy) / 1.5, 0.75));
  // Nearly black where it is thick, amber where light gets through the rim.
  float thick = h / 9.0;
  vec3 color = mix(vec3(0.30, 0.13, 0.03), vec3(0.028, 0.016, 0.01), smoothstep(0.15, 0.75, thick));
  // A lamp from the upper left, a warm one from the right, a soft window.
  float key = pow(max(dot(n, normalize(vec3(-0.5, -0.55, 0.85))), 0.0), 30.0);
  float warm = pow(max(dot(n, normalize(vec3(0.75, 0.1, 0.65))), 0.0), 14.0);
  color += vec3(1.0, 0.95, 0.86) * key * 1.15 + vec3(0.85, 0.42, 0.1) * warm * 0.6;
  color += vec3(0.30, 0.28, 0.30) * smoothstep(0.15, 0.75, -n.y) * smoothstep(0.98, 0.7, -n.y);
  float a = max(smoothstep(0.9, -0.9, body) * mask, smoothstep(0.9, -0.9, fall) * fade);
  gl_FragColor = vec4(min(color, 1.0) * a, a) * 0.97;
}`;

function setUp(gl: WebGLRenderingContext, image: HTMLImageElement) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.uniform4fv(gl.getUniformLocation(program, 'stream'), STREAMS.flatMap((s) => s.slice(0, 4)));
  gl.uniform3fv(gl.getUniformLocation(program, 'pace'), STREAMS.flatMap((s) => s.slice(4)));
  return { size: gl.getUniformLocation(program, 'size'), time: gl.getUniformLocation(program, 'time') };
}

/** Lies on top of the logo's <img> in the same parent. `still`: no motion. */
export const LogoOil: React.FC<{ still?: boolean }> = ({ still = false }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const host = ref.current;
    const shown = host?.parentElement?.querySelector('img');
    if (!host || !shown) return;
    let gone = false;
    let frame = 0;
    let gl: WebGLRenderingContext | null = null;
    let observer: ResizeObserver | undefined;
    const canvas = document.createElement('canvas');
    const image = new Image();
    image.onload = () => {
      if (gone) return;
      gl = canvas.getContext('webgl', { antialias: false, depth: false, powerPreference: 'low-power' });
      const at = gl && setUp(gl, image);
      if (!gl || !at) return;
      const g = gl;
      const power = isPowerMode();
      const paint = (seconds: number) => {
        g.uniform1f(at.time, seconds);
        g.drawArrays(g.TRIANGLES, 0, 3);
      };
      const t0 = performance.now();
      const seconds = () => (still ? STILL_S : HEAD_START_S + (performance.now() - t0) / 1000);
      // Exactly over the picture, which is narrower than its box on short screens.
      const fit = () => {
        const w = shown.offsetWidth;
        if (!w) return;
        const h = (w * (LOGO_H + BELOW)) / LOGO_W;
        const sharp = Math.min(window.devicePixelRatio || 1, power ? 2 : 1.5);
        Object.assign(canvas.style, { left: `${shown.offsetLeft}px`, top: `${shown.offsetTop}px`, width: `${w}px`, height: `${h}px` });
        canvas.width = Math.round(w * sharp);
        canvas.height = Math.round(h * sharp);
        g.viewport(0, 0, canvas.width, canvas.height);
        g.uniform2f(at.size, canvas.width, canvas.height);
        paint(seconds());
      };
      fit();
      observer = new ResizeObserver(fit);
      observer.observe(shown);
      host.appendChild(canvas);
      if (still) return;
      const gap = power ? FULL_FRAME_MS : LEAN_FRAME_MS;
      let last = 0;
      const draw = (now: number) => {
        frame = requestAnimationFrame(draw);
        if (now - last < gap - 4) return;
        last = now;
        paint(seconds());
      };
      frame = requestAnimationFrame(draw);
    };
    image.src = LOGO;
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      canvas.remove();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [still]);
  return <span ref={ref} aria-hidden="true" className="rm-logo-oil" />;
};
