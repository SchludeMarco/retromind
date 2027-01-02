import { pooledPortrait } from './heroes';
import { viaProxy } from './privacy';

// The things on the way to the pub as stickers: cut out, without a frame, with a thick
// line around them (Marco, 2027-01-02: "die Symbole ausgeschnitten darzustellen … Nur
// eine dicke Linie um das symbol"). A picture with one plain backdrop, or none, is cut
// out here on the phone, once. A photo full of scenery can't be; then the thing's emoji
// is the sticker, and the photo waits in the large card.

const SIZE = 210;
/** Width of the line, in pixels of the finished sticker. */
const LINE = 9;
/** Around what is left: room for the line. */
const PAD = LINE + 3;

const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, x: c.getContext('2d', { willReadFrequently: true })! };
};

/** Takes the backdrop away in `d`; false if there is no plain one. */
export function cutOut(d: Uint8ClampedArray, w: number, h: number): boolean {
  const n = w * h;
  const border: number[] = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) border.push(y * w, y * w + w - 1);
  const clear = border.filter((i) => d[i * 4 + 3] < 40).length;
  // Cut out already, as most logos are.
  if (clear > border.length * 0.6) return true;
  const middle = (k: number) => border.map((i) => d[i * 4 + k]).sort((a, b) => a - b)[border.length >> 1];
  const bg = [middle(0), middle(1), middle(2)];
  const far = (i: number, r: number, g: number, b: number) => Math.hypot(d[i * 4] - r, d[i * 4 + 1] - g, d[i * 4 + 2] - b);
  // Plain means: nearly the whole edge has one color; the thing itself may touch it a little.
  const plain = border.filter((i) => far(i, bg[0], bg[1], bg[2]) < 42).length;
  if (plain < border.length * 0.8) return false;
  // From the edge inwards, as far as the color stays or only fades, as in a soft shadow.
  const gone = new Uint8Array(n);
  const queue = border.filter((i) => far(i, bg[0], bg[1], bg[2]) < 42);
  queue.forEach((i) => { gone[i] = 1; });
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const x = i % w;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
      if (j < 0 || j >= n || gone[j]) continue;
      const off = far(j, bg[0], bg[1], bg[2]);
      if (off < 30 || (off < 62 && far(j, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) < 9)) {
        gone[j] = 1;
        queue.push(j);
      }
    }
  }
  // Only whole pieces stay, no crumbs.
  const piece = new Int32Array(n).fill(-1);
  const sizes: number[] = [];
  for (let s = 0; s < n; s++) {
    if (gone[s] || piece[s] >= 0) continue;
    const id = sizes.length;
    const stack = [s];
    piece[s] = id;
    let size = 0;
    while (stack.length) {
      const i = stack.pop()!;
      size++;
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < n && !gone[j] && piece[j] < 0) {
          piece[j] = id;
          stack.push(j);
        }
      }
    }
    sizes.push(size);
  }
  const big = Math.max(0, ...sizes);
  for (let i = 0; i < n; i++) if (!gone[i] && sizes[piece[i]] < big * 0.04) gone[i] = 1;
  const left = n - gone.reduce((a, v) => a + v, 0);
  if (left < n * 0.06 || left > n * 0.93) return false;
  // A soft edge, one pixel inside, where the backdrop still shines through.
  for (let i = 0; i < n; i++) {
    if (gone[i]) {
      d[i * 4 + 3] = 0;
      continue;
    }
    const x = i % w;
    let open = 0;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && gone[j]) open++;
    if (open) d[i * 4 + 3] = open > 1 ? 60 : 140;
  }
  return true;
}

/** Cropped to the thing, with the line around it. */
function outlined(src: HTMLCanvasElement, d: Uint8ClampedArray): string | null {
  const { width: w, height: h } = src;
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let i = 0; i < w * h; i++) {
    if (d[i * 4 + 3] < 50) continue;
    const x = i % w;
    const y = (i - x) / w;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (x1 < x0) return null;
  const [cw, ch] = [x1 - x0 + 1, y1 - y0 + 1];
  const k = Math.min(SIZE / cw, SIZE / ch);
  const [tw, th] = [Math.round(cw * k), Math.round(ch * k)];
  const thing = canvasOf(tw + 2 * PAD, th + 2 * PAD);
  thing.x.imageSmoothingQuality = 'high';
  thing.x.drawImage(src, x0, y0, cw, ch, PAD, PAD, tw, th);
  const shape = canvasOf(thing.c.width, thing.c.height);
  shape.x.drawImage(thing.c, 0, 0);
  shape.x.globalCompositeOperation = 'source-in';
  shape.x.fillStyle = '#fff';
  shape.x.fillRect(0, 0, shape.c.width, shape.c.height);
  const out = canvasOf(thing.c.width, thing.c.height);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    out.x.drawImage(shape.c, Math.cos(a) * LINE, Math.sin(a) * LINE);
    out.x.drawImage(shape.c, Math.cos(a) * LINE * 0.5, Math.sin(a) * LINE * 0.5);
  }
  out.x.drawImage(thing.c, 0, 0);
  return out.c.toDataURL('image/png');
}

function fromEmoji(emoji: string): string | null {
  const { c, x } = canvasOf(SIZE + 40, SIZE + 40);
  x.font = `${SIZE * 0.82}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(emoji, c.width / 2, c.height / 2 + 8);
  return outlined(c, x.getImageData(0, 0, c.width, c.height).data);
}

async function fromPicture(file: string): Promise<string | null> {
  const p = await pooledPortrait(file, 240);
  if (!p) throw new Error('no picture');
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = viaProxy(p.src);
  await img.decode();
  const k = Math.min(1, 260 / Math.max(img.naturalWidth, img.naturalHeight));
  const { c, x } = canvasOf(Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k));
  x.drawImage(img, 0, 0, c.width, c.height);
  const data = x.getImageData(0, 0, c.width, c.height);
  if (!cutOut(data.data, c.width, c.height)) return null;
  x.putImageData(data, 0, 0);
  return outlined(c, data.data);
}

const made = new Map<string, Promise<string | null>>();
/** The sticker of a thing, as the address of a picture; null if not even the emoji worked. */
export function sticker(emoji: string, file?: string): Promise<string | null> {
  const key = file ?? emoji;
  let s = made.get(key);
  if (!s) {
    const late = new Promise<null>((_, no) => { window.setTimeout(() => no(new Error('late')), 6000); });
    s = (file ? Promise.race([fromPicture(file), late]).catch(() => {
      made.delete(key); // no connection just now: tried again next time
      return null;
    }) : Promise.resolve(null)).then((url) => url ?? fromEmoji(emoji));
    made.set(key, s);
  }
  return s;
}
