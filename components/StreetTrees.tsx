import React, { useEffect, useRef } from 'react';
import type { RoomShot } from '../lib/daylight';
import { wind } from '../lib/streetWeather';

// Trees along the street to the corner pub, whose branches hang down and move with the
// wind one hears (Marco, 2027-01-01). Trunk, crown and four branches are pictures
// (scripts/strasse-baeume.py); a canvas per tree bends each branch in slices. Only the
// trees in sight are drawn, 30 times a second.

const W = 3200;
const H = 1536;
type Box = [number, number, number, number];
const at = ([x, y, w, h]: Box): React.CSSProperties => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });

interface Branch { kind: number; x: number; y: number; size: number; phase: number; pace: number; flip: boolean }
interface Tree { box: Box; branches: Branch[]; crown?: number; near?: boolean }

/** Always the same trees: a small random number generator with a seed. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const branchesOf = (r: () => number, n: number, width: number, top: (x: number) => number, size: [number, number]): Branch[] =>
  Array.from({ length: n }, (_, i) => {
    const x = (i + 0.5 + (r() - 0.5) * 0.7) / n;
    return { kind: Math.floor(r() * 4), x: x * width, y: top(x), size: size[0] + r() * (size[1] - size[0]), phase: r() * 6.3, pace: 0.8 + r() * 0.5, flip: r() < 0.5 };
  });

const TRUNKS = [[490, 1], [1222, 0.94], [2690, 1.04]] as const;
const BASE = 962;
const TREES: Tree[] = [
  ...TRUNKS.map(([x, s], i): Tree => {
    const r = dice(11 + i * 7);
    const width = 1000 * s;
    return {
      box: [x - width / 2, 0, width, 700],
      crown: s,
      branches: branchesOf(r, 17, width * 0.86, (v) => 20 + 110 * Math.sin(v * Math.PI) + r() * 40, [0.58, 0.9]).map((b) => ({ ...b, x: b.x + width * 0.07 })),
    };
  }),
  // Close to the eye, from a tree on this side of the street.
  ...[[10, 380, 4], [1745, 420, 4], [2950, 250, 3]].map(([x, width, n], i): Tree => {
    const r = dice(91 + i * 5);
    return { near: true, box: [x - 60, 0, width + 120, 600], branches: branchesOf(r, n, width, () => -90 - r() * 130, [0.9, 1.25]).map((b) => ({ ...b, x: b.x + 60 })) };
  }),
];

const NAMES = ['ast1', 'ast2', 'ast3', 'ast4', 'krone', 'stamm'] as const;
let pictures: Promise<HTMLImageElement[]> | null = null;
const loadPictures = () =>
  (pictures ??= Promise.all(NAMES.map((n) => {
    const img = new Image();
    img.src = `/stube/strasse/baum/${n}.webp`;
    return img.decode().then(() => img);
  })).catch((e) => {
    pictures = null;
    throw e;
  }));

/** A picture in the light of the hour, in the size it is drawn. */
function lightUp(img: HTMLImageElement, [r, g, b]: number[], scale: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * scale));
  c.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const x = c.getContext('2d')!;
  x.drawImage(img, 0, 0, c.width, c.height);
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = `rgb(${r} ${g} ${b})`;
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

const LIGHT: Record<RoomShot, number[]> = { day: [255, 252, 244], morning: [236, 196, 160], evening: [116, 92, 104], night: [72, 76, 102] };
const SLICES = 11;

function draw(ctx: CanvasRenderingContext2D, tree: Tree, pics: HTMLCanvasElement[], scale: number, now: number, still: boolean) {
  const t = now / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const blow = (x: number) => (still ? 0.3 : wind(now - (tree.box[0] + x) * 0.35));
  const hang = (b: Branch) => {
    const pic = pics[b.kind];
    const w = blow(b.x);
    const size = b.size;
    const step = pic.height / SLICES;
    let x = b.x * scale;
    let y = b.y * scale;
    for (let i = 0; i < SLICES; i++) {
      const s = (i + 1) / SLICES;
      // How far it leans there: more towards its thin end, and it never hangs quite still.
      const lean = still ? 0.05 : w * 0.72 * s ** 0.8 + Math.sin(t * 1.5 * b.pace + b.phase - s * 1.3) * (0.05 + 0.16 * w) * s + Math.sin(t * 5.2 * b.pace + b.phase * 2 - s * 4) * 0.1 * w * s;
      const dx = Math.sin(lean) * size;
      const dy = Math.cos(lean) * size;
      ctx.setTransform(b.flip ? -size : size, 0, dx, dy, x, y);
      ctx.drawImage(pic, 0, i * step, pic.width, Math.min(step + 1, pic.height - i * step), -pic.width / 2, 0, pic.width, Math.min(step + 1, pic.height - i * step));
      x += dx * step;
      y += dy * step;
    }
  };
  tree.branches.forEach((b, i) => i % 2 === 0 && hang(b));
  if (tree.crown) {
    const w = blow(tree.box[2] / 2);
    const c = pics[4];
    const k = (tree.box[2] * scale) / c.width;
    const sway = still ? 0 : (w * 16 + Math.sin(t * 1.2) * (3 + 7 * w)) * scale;
    ctx.setTransform(k, 0, sway / (c.height * 1), k, -sway * 0.3, -105 * scale);
    ctx.drawImage(c, 0, 0);
  }
  tree.branches.forEach((b, i) => i % 2 === 1 && hang(b));
}

export const StreetTrees: React.FC<{
  weight: (s: RoomShot) => number;
  /** One is out there and things may move. */
  run: boolean;
}> = ({ weight, run }) => {
  const ref = useRef<HTMLDivElement>(null);
  const shots = ['day', 'morning', 'evening', 'night'] as const;
  const light = [0, 1, 2].map((i) => Math.round(shots.reduce((v, s) => v + LIGHT[s][i] * weight(s), 0)));
  const key = light.join();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let gone = false;
    let raf = 0;
    let stop = () => {};
    const set = (pics: HTMLImageElement[]) => {
      if (gone || !el.clientHeight) return;
      // As sharp as the screen shows it, and no sharper.
      const scale = Math.min(1, (el.clientHeight * Math.min(2, window.devicePixelRatio || 1)) / H);
      const own = pics.map((p) => lightUp(p, light, scale));
      const dark = pics.slice(0, 4).map((p) => lightUp(p, light.map((v) => v * 0.5), scale));
      const canvases = [...el.querySelectorAll<HTMLCanvasElement>('canvas[data-tree]')];
      const ctxs = canvases.map((c, i) => {
        c.width = Math.round(TREES[i].box[2] * scale);
        c.height = Math.round(TREES[i].box[3] * scale);
        return c.getContext('2d')!;
      });
      const one = (i: number, now: number) => draw(ctxs[i], TREES[i], TREES[i].near ? dark : own, scale, now, !run);
      el.querySelectorAll<HTMLCanvasElement>('canvas[data-trunk]').forEach((c) => {
        c.width = own[5].width;
        c.height = own[5].height;
        c.getContext('2d')!.drawImage(own[5], 0, 0);
      });
      TREES.forEach((_, i) => one(i, performance.now()));
      if (!run) return;
      const seen = new Set<number>();
      const io = new IntersectionObserver((list) => list.forEach((e) => {
        const i = canvases.indexOf(e.target as HTMLCanvasElement);
        if (e.isIntersecting) seen.add(i);
        else seen.delete(i);
      }));
      canvases.forEach((c) => io.observe(c));
      let last = 0;
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        if (now - last < 30) return;
        last = now;
        seen.forEach((i) => one(i, now));
      };
      raf = requestAnimationFrame(frame);
      stop = () => io.disconnect();
    };
    loadPictures().then(set, () => undefined);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, run]);
  return (
    <div ref={ref} className="rm-street-trees">
      {TRUNKS.map(([x, s]) => <canvas key={x} data-trunk style={at([x - 260 * s, BASE - 998 * s, 520 * s, 1010 * s])} />)}
      {TREES.map((t, i) => <canvas key={i} data-tree className={t.near ? 'is-near' : undefined} style={at(t.box)} />)}
    </div>
  );
};
