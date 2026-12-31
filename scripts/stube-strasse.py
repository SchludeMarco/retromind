"""The street between the room with the fire and the corner pub (components/Street.tsx).

Marco, 2026-12-31: "Zwischen Kaminzimmer und s Kneiple sollte eine straße sein, die
von neu und sauber zu alt, gebraucht und dreckig wird. Man soll es hören und sehen".
From left to right: a new house on fresh asphalt, one of the nineties, a video
shop of the eighties, and one that nobody has painted for a long time.

  python3 scripts/stube-strasse.py OUT_DIR [samples] [scale]

Writes OUT_DIR/{morning,day,evening,night}.webp (3200 x 1536), licht.webp (what the
old street lamp and the neon sign light up, for the flicker), himmel.webp (where the
sky is, for the fireworks) and prints where the things to tap are.
"""
import importlib.util
import math
import random
from pathlib import Path

import bpy
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

spec = importlib.util.spec_from_file_location('hobby', Path(__file__).with_name('stube-hobby.py'))
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
W = h.W = 3200
F = 3.2  # the fronts of the houses
K = lambda y: h.PXM * h.EYE / (y + h.EYE)
X = lambda px, y: (px - W / 2) / K(y)  # where a thing at depth y has to stand to be seen at px
FLICKER = []
rng = random.Random(12)
smooth = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
age = lambda px: smooth((np.asarray(px, np.float32) / W - 0.14) / 0.74)
say = lambda n, *p: print(n, [round(v) for q in p for v in h.seen(h.Vector(q))], flush=True)


def flat(c, w, hh):
    return Image.new('RGB', (w, hh), c)


def cracks(w, hh, n, seed, where, width=2, step=9):
    """Lines that wander and fork; where(x) is how likely one begins there."""
    r = random.Random(seed)
    im = Image.new('L', (w, hh), 0)
    d = ImageDraw.Draw(im)
    left = n
    for _ in range(n * 30):
        if left <= 0:
            break
        x, y = r.uniform(0, w), r.uniform(0, hh)
        if r.random() > where(x, y):
            continue
        left -= 1
        todo = [(x, y, r.uniform(0, 6.3), r.randint(20, 70), width)]
        while todo:
            x, y, a, k, q = todo.pop()
            for _ in range(k):
                a += r.uniform(-0.55, 0.55)
                nx, ny = x + math.cos(a) * step, y + math.sin(a) * step
                d.line([(x, y), (nx, ny)], fill=255, width=max(1, round(q)))
                x, y = nx, ny
                if r.random() < 0.05 and q > 0.8:
                    todo.append((x, y, a + r.choice((-1, 1)) * r.uniform(0.6, 1.3), k // 2, q * 0.7))
    return np.asarray(im, np.float32) / 255


def ground(x0, x1, y0, y1, w, hh):
    """How old every spot of a piece of ground is, going by where one sees it."""
    xs = np.linspace(x0, x1, w, dtype=np.float32)[None]
    ys = np.linspace(y1, y0, hh, dtype=np.float32)[:, None]
    return xs, ys, age(W / 2 + xs * h.PXM * h.EYE / (ys + h.EYE))


def road():
    x0, x1, y0, y1, w, hh = -9, 9, -3.2, 1.2, 6144, 1500
    xs, ys, a = ground(x0, x1, y0, y1, w, hh)
    fine = np.random.default_rng(1).random((hh, w)).astype(np.float32)
    fine = cv2.GaussianBlur(fine, (0, 0), 1.1)
    fine = (fine - fine.mean()) / fine.std()
    big, mid = h.blotches(w, hh, 700, 2), h.blotches(w, hh, 120, 3)
    c = np.array([46, 48, 53], np.float32) * (1 - a[..., None]) + np.array([92, 86, 78], np.float32) * a[..., None]
    c *= (1 + fine * (0.035 + 0.1 * a))[..., None]
    c *= (1 - a * (0.5 * big + 0.3 * mid - 0.15))[..., None]
    # Mended with patches of other tar.
    r = random.Random(5)
    for _ in range(15):
        cx, cy = r.uniform(-2, 9), r.uniform(-2.4, 1.0)
        q = float(age(W / 2 + cx * K(cy)))
        if q < 0.3:
            continue
        i, j = int((cx - x0) / (x1 - x0) * w), int((y1 - cy) / (y1 - y0) * hh)
        pw, ph = r.randint(130, 480), r.randint(70, 220)
        c[max(0, j):j + ph, i:i + pw] = c[max(0, j):j + ph, i:i + pw] * 0.35 + np.array([34, 33, 34], np.float32) * r.uniform(0.75, 1.15) * 0.65
        cv2.rectangle(c, (i, max(0, j)), (i + pw, j + ph), (20, 19, 19), 6)
    # The dashed line in the middle: like painted this morning, then worn away.
    line = (np.abs(ys + 0.95) < 0.06) & ((xs + 100.2) % 1.5 < 0.85)
    keep = np.clip(1.25 - a * 1.35 - 1.5 * a * np.clip(mid - 0.42, 0, 1) - 0.18 * a * np.clip(fine, 0, 3), 0, 1)
    c = c * (1 - (line * keep)[..., None]) + np.array([238, 238, 232], np.float32) * (line * keep)[..., None]
    px = lambda x, y: a[min(hh - 1, int(y)), min(w - 1, int(x))]
    c *= (1 - 0.85 * np.maximum(cracks(w, hh, 95, 3, lambda x, y: px(x, y) ** 1.7, 5), 0.8 * cracks(w, hh, 160, 4, lambda x, y: px(x, y) ** 2.4, 3)))[..., None]
    # Oil, and holes with the old cobbles showing.
    oil = np.clip(h.blotches(w, hh, 230, 8) - 0.66, 0, 1) * 5 * smooth((a - 0.35) * 2)
    c *= (1 - 0.6 * np.clip(oil, 0, 1))[..., None]
    for hx, hy, hr in ((2120, 0.35, 0.34), (2530, -0.75, 0.42), (2980, 0.5, 0.4)):
        cx = X(hx, hy)
        dist = np.hypot((xs - cx) / hr, (ys - hy) / (hr * 0.62)) + 0.55 * (mid - 0.5)
        hole = np.clip((1 - dist) * 9, 0, 1)
        bx, by = (xs * 9) % 1, (ys * 9 + 0.5 * (np.floor(xs * 9) % 2)) % 1
        stone = np.minimum(np.minimum(bx, 1 - bx), np.minimum(by, 1 - by)) > 0.1
        cob = np.where(stone[..., None], np.array([98, 88, 78], np.float32), np.array([26, 22, 19], np.float32)) * (0.6 + 0.6 * mid)[..., None]
        rim = np.clip(1 - np.abs(dist - 1.04) * 9, 0, 1)
        c = c * (1 - hole[..., None]) + cob * hole[..., None]
        c *= (1 - 0.7 * rim)[..., None]
    c = c * (1 - 0.35 * smooth(a * 1.4 - 0.5))[..., None] + np.array([44, 30, 17], np.float32) * (0.35 * smooth(a * 1.4 - 0.5) * (0.5 + mid))[..., None]
    m = h.mat(image=Image.fromarray(np.clip(c, 0, 255).astype('uint8')), rough=0.72)
    h.sheet([(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], m)


def pavement():
    x0, x1, y0, y1, w, hh = -10.5, 10.5, 1.32, 3.3, 6144, 720
    xs, ys, a = ground(x0, x1, y0, y1, w, hh)
    mid, big = h.blotches(w, hh, 90, 13), h.blotches(w, hh, 420, 14)
    # Large pale slabs, then smaller and smaller ones.
    def slabs(q, seed):
        i, j = np.floor(xs / q), np.floor(ys / q)
        u, v = xs / q - i, ys / q - j
        gap = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) * q
        n = np.sin(i * 12.9898 + j * 78.233 + seed) * 43758.5453
        return gap, n - np.floor(n)
    g1, n1 = slabs(0.62, 1)
    g2, n2 = slabs(0.31, 2)
    old = a > 0.42
    g, n = np.where(old, g2, g1), np.where(old, n2, n1)
    c = np.array([196, 192, 184], np.float32) * (1 - a[..., None]) + np.array([104, 94, 80], np.float32) * a[..., None]
    c *= (1 - (0.05 + 0.34 * a) * n)[..., None]
    c *= (1 - a * (0.55 * big + 0.45 * mid - 0.2))[..., None]
    c = np.where((g < 0.006 + 0.007 * a)[..., None], c * 0.42, c)
    gone = old & (n > 0.9) & (a > 0.6)
    c = np.where(gone[..., None], np.array([44, 33, 23], np.float32) * (0.6 + 0.8 * mid)[..., None], c)
    c *= (1 - 0.8 * cracks(w, hh, 90, 6, lambda x, y: a[int(y) % hh, min(w - 1, int(x))] ** 1.8, 3, 7))[..., None]
    # Chewing gum, trodden flat.
    r = random.Random(4)
    for _ in range(330):
        x, y = r.randrange(w), r.randrange(hh)
        if r.random() < a[y, x]:
            cv2.ellipse(c, (x, y), (r.randint(4, 10), r.randint(3, 7)), 0, 0, 360, [r.uniform(24, 60)] * 3, -1)
    m = h.mat(image=Image.fromarray(np.clip(c, 0, 255).astype('uint8')), rough=0.8)
    z = 0.12
    h.sheet([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], m)
    # The kerb, stone by stone: straight, then chipped and sunk.
    x = -9.0
    while x < 9:
        q = float(age(W / 2 + x * K(1.26)))
        v = 205 * (1 - q) + 98 * q - rng.uniform(0, 34) * q
        o = h.box(x + 0.49, 1.26 + rng.uniform(-0.02, 0.02) * q, 0.06 - rng.uniform(0, 0.035) * q, 0.985, 0.14, 0.13, h.mat('#%02x%02x%02x' % (int(v), int(v * 0.97), int(v * 0.91)), 0.8), 0.008 + 0.018 * q)
        o.rotation_euler = (rng.uniform(-0.06, 0.06) * q, rng.uniform(-0.02, 0.02) * q, rng.uniform(-0.012, 0.012) * q)
        x += 1.0
    h.sheet([(-22, 3.3, 0.1), (22, 3.3, 0.1), (22, 16, 0.1), (-22, 16, 0.1)], h.mat('#3b3a2c', 1))


def weathered(im, much, seed, soot='#1d1712'):
    """Rain streaks, soot under the roof, splashes over the ground."""
    w, hh = im.size
    st = cv2.resize(np.random.default_rng(seed).random((3, w // 34)).astype(np.float32), (w, hh), interpolation=cv2.INTER_CUBIC)
    y = np.linspace(0, 1, hh, dtype=np.float32)[:, None]
    q = much * (0.6 * np.clip(st - 0.5, 0, 1) + 0.55 * np.clip(h.blotches(w, hh, 260, seed) - 0.35, 0, 1) + 0.5 * np.exp(-(1 - y) / 0.07) + 0.25 * np.exp(-y / 0.12))
    return h.tint(im, soot, q)


def brick(w, hh, c, seed, bh=22):
    r = random.Random(seed)
    im = flat('#7f7467', w, hh)
    d = ImageDraw.Draw(im)
    bw = int(bh * 2.9)
    for j in range(hh // bh + 1):
        for i in range(-1, w // bw + 2):
            x = i * bw + (bw // 2 if j % 2 else 0)
            k = r.uniform(0.7, 1.12)
            d.rectangle([x + 2, j * bh + 2, x + bw - 2, j * bh + bh - 2], fill=tuple(int(v * k) for v in c))
    return im


def front(px0, px1, z1, im, depth=3.5, side='#8a8078'):
    """A house: its picture on the front, plain sides."""
    a, b = X(px0, F), X(px1, F)
    h.sheet([(a, F, 0), (b, F, 0), (b, F, z1), (a, F, z1)], h.mat(image=im, rough=0.88))
    m = h.mat(side, 0.9)
    for x in (a, b):
        h.sheet([(x, F, 0), (x, F + depth, 0), (x, F + depth, z1), (x, F, z1)], m)
    return a, b


def pane(px0, px1, z0, z1, pic, frame, glow, bars=1, bar_z=None, group=None, t=0.05, y=F):
    """A window or a door leaf: a picture in a frame."""
    a, b = X(px0, y), X(px1, y)
    m = h.mat(image=pic, rough=0.12, glow=glow, coat=0.8)
    if glow:
        (h.LAMPS if group is None else group).append(m)
    h.sheet([(a, y - 0.012, z0), (b, y - 0.012, z0), (b, y - 0.012, z1), (a, y - 0.012, z1)], m)
    for x in [a, b] + [a + (b - a) * i / bars for i in range(1, bars)]:
        h.box(x, y - 0.02, (z0 + z1) / 2, t, 0.07, z1 - z0 + t, frame, 0.006)
    for z in [z0, z1] + ([bar_z] if bar_z else []):
        h.box((a + b) / 2, y - 0.02, z, b - a + t, 0.07, t, frame, 0.006)
    return a, b


def home(w, hh, wall, lamp, seed, net=0.0):
    """Through a lit window: a wall, a lamp, a shelf, a plant."""
    r = random.Random(seed)
    im = flat(wall, w, hh)
    d = ImageDraw.Draw(im)
    d.rectangle([0, int(hh * 0.82), w, hh], fill=tuple(int(v * 0.5) for v in im.getpixel((0, 0))))
    lx = int(w * 0.3)
    d.rectangle([lx - 3, 0, lx + 3, int(hh * 0.22)], fill='#2a2018')
    d.pieslice([lx - w // 8, int(hh * 0.14), lx + w // 8, int(hh * 0.4)], 180, 360, fill=lamp)
    sx = int(w * 0.6)
    for k in range(3):
        y = int(hh * (0.28 + 0.17 * k))
        d.rectangle([sx, y, int(w * 0.94), y + 6], fill='#4a3020')
        x = sx + 8
        while x < w * 0.88:
            q, t = r.randint(7, 18), r.randint(28, 58)
            d.rectangle([x, y - t, x + q, y], fill=r.choice(['#8f2f25', '#2f5d73', '#c99a3a', '#e8dcc0', '#4a6b45']))
            x += q + r.randint(1, 7)
    for _ in range(26):
        px, py = w * 0.12, hh * 0.82
        d.line([(px, py), (px + r.uniform(-w * 0.12, w * 0.12), py - r.uniform(hh * 0.12, hh * 0.36))], fill=r.choice(['#2c5a30', '#3f7a3c']), width=max(3, w // 90))
    g = np.hypot((np.arange(w)[None] - lx) / w, (np.arange(hh)[:, None] - hh * 0.32) / hh * 1.1)
    im = h.tint(im, '#1a1009', np.clip(g * 1.1 - 0.12, 0, 0.72))
    if net:
        im = Image.blend(im, flat('#e8dcc4', w, hh), net)
    return im.filter(ImageFilter.GaussianBlur(1.6))


def text(d, at, s, size, fill, name='epilogue', weight=800, **k):
    d.text(at, s, font=h.font(name, weight, size), fill=fill, anchor='mm', **k)


def house_new():
    w, hh = 2200, 1560
    im = h.tint(flat('#f3f1ec', w, hh), '#d9d6cf', 0.25 * h.blotches(w, hh, 500, 1))
    im.paste(h.planks('#9a6636', '#c48a50', 26, 640, hh), (0, 0))
    a, b = front(50, 890, 3.25, im, side='#e4e1da')
    dark = h.mat('#24272b', 0.35, coat=0.4)
    h.box((a + b) / 2 - 0.05, F - 0.12, 3.31, b - a + 0.3, 0.75, 0.13, dark, 0.01)
    # The door, a strip of glass beside it, a canopy with a light in it.
    door = flat('#2e343b', 300, 700)
    d = ImageDraw.Draw(door)
    for y in range(90, 700, 122):
        d.line([(0, y), (300, y)], fill='#1f2429', width=5)
    pane(125, 262, 0.16, 2.32, door, dark, 0)
    pane(272, 304, 0.16, 2.32, flat('#ffdca6', 60, 700), dark, 0.9)
    h.rod((X(243, F), F - 0.09, 0.75), (X(243, F), F - 0.09, 1.65), 0.017, h.mat('#d6dade', 0.2, 1))
    h.box(X(215, F), F - 0.42, 2.5, 1.15, 0.85, 0.07, dark)
    h.box(X(215, F), F - 0.42, 2.462, 0.8, 0.05, 0.008, h.glowing('#fff2d8', 9), 0)
    h.light('AREA', (X(215, F), F - 0.42, 2.44), (X(215, F), F - 0.42, 0), 0.7, 26, (1, 0.9, 0.74), h.LAMPS)
    h.box(X(200, F), F - 0.45, 0.135, 0.8, 0.45, 0.025, h.mat('#33363a', 1), 0.005)
    # The bell with its ring of light.
    bx = X(332, F)
    h.box(bx, F - 0.03, 1.35, 0.1, 0.04, 0.2, dark)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.03, minor_radius=0.005, major_segments=40, location=(bx, F - 0.055, 1.37), rotation=(math.pi / 2, 0, 0))
    h.keep(bpy.context.object, h.glowing('#58c8ff', 9), smooth=True)
    say('klingel', (bx, F, 1.37))
    # Glass from the floor to the roof.
    pane(400, 820, 0.28, 2.72, home(1200, 860, '#e2c79c', '#fff0c4', 4), dark, 0.85, 3)
    h.light('AREA', (X(610, F), F - 0.15, 1.5), (X(610, F), 0, 0.0), 1.9, 60, (1, 0.8, 0.52), h.LAMPS)
    # Box trees in square pots, freshly cut.
    for px, y in ((368, 2.75), (856, 2.75)):
        x = X(px, y)
        h.box(x, y, 0.33, 0.36, 0.36, 0.42, h.mat('#3a3e44', 0.5), 0.012)
        leaf(x, y, 0.8, 0.27, 1500, ('#3f8a3a', '#4f9c45', '#2f7030'))


def leaf(x, y, z, r, n, colors, squash=1.0, size=0.034):
    """A bush: many small leaves on a ball."""
    q = random.Random(int(x * 100) + n)
    for k, c in enumerate(colors):
        v, f = [], []
        for _ in range(n // len(colors)):
            a, b = q.uniform(0, math.tau), math.acos(q.uniform(-1, 1))
            rr = r * q.uniform(0.86, 1.05)
            p = h.Vector((x + rr * math.sin(b) * math.cos(a), y + rr * math.sin(b) * math.sin(a), z + rr * math.cos(b) * squash))
            u = h.Vector((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, 1))).normalized()
            t = u.orthogonal().normalized()
            i = len(v)
            v += [p - u * size, p + t * size * 0.5, p + u * size, p - t * size * 0.5]
            f.append((i, i + 1, i + 2, i + 3))
        me = bpy.data.meshes.new('l')
        me.from_pydata(v, [], f)
        o = bpy.data.objects.new('l', me)
        bpy.context.collection.objects.link(o)
        h.keep(o, h.mat(c, 0.6))
    h.ball(x, y, z, r * 0.86, h.mat('#1d3a1c', 1), (1, 1, squash))


def bike(px, y):
    steel, black, teal = h.mat('#d5d8dc', 0.2, 1), h.mat('#17181a', 0.6), h.mat('#12a08c', 0.25, coat=0.8)
    z, r = 0.46, 0.33
    for x in (-0.52, 0.52):
        for q, m, t in ((r, black, 0.019), (r - 0.026, steel, 0.008)):
            bpy.ops.mesh.primitive_torus_add(major_radius=q, minor_radius=t, major_segments=72, location=(x, 0, z), rotation=(math.pi / 2, 0, 0))
            h.keep(bpy.context.object, m, smooth=True)
        for i in range(14):
            a = i / 14 * math.tau
            h.rod((x, 0, z), (x + math.cos(a) * r, 0, z + math.sin(a) * r), 0.0018, steel, 6)
        h.rod((x, -0.05, z), (x, 0.05, z), 0.022, steel)
    n = {'rear': (-0.52, 0, z), 'crank': (-0.07, 0, z - 0.04), 'seat': (-0.2, 0, z + 0.44), 'head': (0.33, 0, z + 0.4), 'neck': (0.31, 0, z + 0.52), 'front': (0.52, 0, z)}
    for a, b, t in (('rear', 'crank', 0.013), ('rear', 'seat', 0.011), ('crank', 'seat', 0.019), ('crank', 'head', 0.023), ('seat', 'neck', 0.019), ('neck', 'front', 0.017)):
        h.rod(n[a], n[b], t, teal)
    h.rod(n['seat'], (-0.235, 0, z + 0.58), 0.013, steel)
    h.box(-0.25, 0, z + 0.6, 0.25, 0.13, 0.055, h.mat('#7a4a28', 0.6), 0.025)
    h.rod(n['neck'], (0.27, 0, z + 0.66), 0.013, steel)
    h.rod((0.27, -0.27, z + 0.68), (0.27, 0.27, z + 0.68), 0.011, steel)
    for s in (-1, 1):
        h.rod((0.27, s * 0.27, z + 0.68), (0.15, s * 0.28, z + 0.67), 0.017, h.mat('#7a4a28', 0.6))
    h.rod((-0.07, -0.05, z - 0.04), (-0.07, -0.056, z - 0.04), 0.085, steel, 40)
    h.rod((-0.07, -0.08, z - 0.04), (0.04, -0.08, z - 0.15), 0.009, steel)
    h.box(0.04, -0.12, z - 0.15, 0.09, 0.07, 0.02, black)
    h.rod((-0.1, 0.02, z - 0.04), (-0.18, -0.17, 0.12), 0.009, steel)
    h.ball(0.26, -0.13, z + 0.72, 0.03, steel)
    h.place('fahrrad', X(px, y), y, -6)


def lamp_new(px, y):
    m = h.mat('#33383e', 0.35, 0.6)
    x = X(px, y)
    h.rod((x, y, 0.12), (x, y, 3.95), 0.045, m, 32)
    h.box(x - 0.42, y, 3.98, 0.95, 0.15, 0.045, m, 0.01)
    h.box(x - 0.55, y, 3.952, 0.55, 0.1, 0.012, h.glowing('#f4f8ff', 24), 0)
    h.light('SPOT', (x - 0.55, y, 3.9), (x - 0.55, y - 0.6, 0), 0.2, 420, (0.93, 0.97, 1), h.LAMPS)
    h.LAMPS[-1].data.spot_size = math.radians(125)
    say('laterne-neu', (x - 0.55, y, 3.95))


def house_nineties():
    w, hh = 1700, 1450
    im = weathered(h.tint(flat('#eacb86', w, hh), '#b98f4c', 0.3 * h.blotches(w, hh, 300, 3)), 0.32, 3)
    d = ImageDraw.Draw(im)
    d.rectangle([0, hh - 190, w, hh], fill='#9d8d78')
    im = h.tint(im, '#4b3d2c', 0.55 * np.clip(h.blotches(w, hh, 60, 21) - 0.55, 0, 1) + 0.3 * np.exp(-(1 - np.linspace(0, 1, hh)[:, None]) / 0.05).astype(np.float32) * np.ones((1, w), np.float32))
    a, b = front(1010, 1640, 2.95, im, side='#c9ab70')
    white = h.mat('#e9e4d8', 0.5)
    # The roof: tiles in rows, moss coming.
    tw, th = 1700, 900
    tiles = flat('#5c2a1c', tw, th)
    dr = ImageDraw.Draw(tiles)
    r = random.Random(8)
    for j in range(16):
        for i in range(-1, 40):
            k = r.uniform(0.75, 1.12)
            x = i * 44 + (22 if j % 2 else 0)
            dr.rounded_rectangle([x + 1, j * 58 - 14, x + 43, j * 58 + 54], 16, fill=(int(166 * k), int(74 * k), int(48 * k)))
    tiles = h.tint(tiles, '#4d5a2c', 0.7 * np.clip(h.blotches(tw, th, 130, 5) - 0.55, 0, 1) * 2)
    h.sheet([(a - 0.2, F - 0.32, 2.88), (b + 0.2, F - 0.32, 2.88), (b + 0.2, F + 1.9, 4.3), (a - 0.2, F + 1.9, 4.3)], h.mat(image=tiles, rough=0.8))
    h.rod((a - 0.2, F - 0.36, 2.87), (b + 0.2, F - 0.36, 2.87), 0.055, h.mat('#8d9298', 0.4, 0.8))
    h.rod((b - 0.09, F - 0.08, 2.85), (b - 0.09, F - 0.08, 0.15), 0.036, h.mat('#8d9298', 0.4, 0.8))
    door = h.planks('#5f3a1c', '#8a5a30', 7, 300, 700)
    ImageDraw.Draw(door).rectangle([70, 90, 230, 300], fill='#e8c988')
    pane(1062, 1180, 0.16, 2.2, door, white, 0)
    h.ball(X(1167, F), F - 0.07, 1.12, 0.028, h.mat('#c79a45', 0.25, 1))
    pane(1262, 1450, 0.95, 2.22, home(620, 420, '#e6b878', '#ffd98a', 9, 0.2), white, 0.75, 2)
    h.box(X(1356, F), F - 0.12, 0.9, 1.15, 0.26, 0.05, white)
    # Flowers on the sill, not all of them alive.
    for i in range(5):
        x = X(1288 + i * 34, F - 0.14)
        h.rod((x, F - 0.14, 0.93), (x, F - 0.14, 1.03), 0.05, h.mat('#a8562f', 0.8))
        leaf(x, F - 0.14, 1.1, 0.075, 130, ('#4f7a35', '#c2342e' if i != 3 else '#7a6a35'), size=0.022)
    # A street sign of enamel.
    sg = flat('#1b4a94', 760, 150)
    ds = ImageDraw.Draw(sg)
    ds.rounded_rectangle([8, 8, 751, 141], 14, outline='white', width=6)
    text(ds, (380, 78), 'Kneiplesgasse', 78, 'white', weight=700)
    x = X(1560, F)
    h.sheet([(x - 0.42, F - 0.03, 2.42), (x + 0.26, F - 0.03, 2.42), (x + 0.26, F - 0.03, 2.56), (x - 0.42, F - 0.03, 2.56)], h.mat(image=weathered(sg, 0.25, 4), rough=0.25, coat=0.8))
    # The chewing gum machine, two of them side by side.
    red, chrome = h.mat('#c01f1c', 0.35, coat=0.6), h.mat('#cfd2d6', 0.25, 1)
    x, y = X(1545, F), F - 0.13
    for i, s in enumerate((-0.155, 0.155)):
        h.box(x + s, y, 1.22, 0.29, 0.22, 0.62, red, 0.02)
        h.box(x + s, y - 0.108, 1.36, 0.21, 0.02, 0.25, h.mat('#191410', 0.3), 0.01)
        q = random.Random(i)
        for _ in range(60):
            gx, gz = q.uniform(-0.09, 0.09), q.uniform(0, 1) ** 1.5 * 0.17
            h.ball(x + s + gx, y - 0.112, 1.255 + gz, 0.0155, h.mat(q.choice(['#e8322c', '#f6c21c', '#2f9e46', '#2b6fd0', '#f4f1ea', '#f07ab0']), 0.25, coat=0.6))
        h.rod((x + s, y - 0.11, 1.12), (x + s, y - 0.135, 1.12), 0.05, chrome, 40)
        h.box(x + s, y - 0.145, 1.12, 0.085, 0.02, 0.018, chrome, 0.005)
        h.box(x + s, y - 0.115, 0.99, 0.09, 0.02, 0.06, chrome, 0.008)
    say('kaugummi', (x - 0.31, y - 0.1, 1.54), (x + 0.31, y - 0.1, 0.9))


def phone_box(px, y):
    yel, black = h.mat('#f2b705', 0.35, coat=0.5), h.mat('#141414', 0.5)
    x, s, z = X(px, y), 0.45, 2.2
    for i in (-1, 1):
        for j in (-1, 1):
            h.box(x + i * s, y + j * s, z / 2 + 0.1, 0.07, 0.07, z, yel, 0.01)
    h.box(x, y, 0.16, 0.97, 0.97, 0.1, black)
    h.box(x, y, 2.4, 1.02, 1.02, 0.3, yel, 0.04)
    im = flat('#f2b705', 700, 170)
    text(ImageDraw.Draw(im), (350, 90), 'TELEFON', 120, '#161616', weight=900)
    m = h.mat(image=im, rough=0.4, glow=0.9)
    h.LAMPS.append(m)
    h.sheet([(x - 0.47, y - 0.516, 2.29), (x + 0.47, y - 0.516, 2.29), (x + 0.47, y - 0.516, 2.52), (x - 0.47, y - 0.516, 2.52)], m)
    for zz in (0.85, 1.55):
        for q in (-1, 1):
            h.box(x + q * s, y, zz, 0.04, 0.86, 0.04, yel)
        h.box(x, y - s, zz, 0.86, 0.04, 0.04, yel)
    h.box(x, y + s - 0.02, 1.25, 0.86, 0.03, 2.2, h.mat('#5f625f', 0.7))
    # The telephone, its receiver, the directories below.
    h.box(x + 0.02, y + s - 0.14, 1.42, 0.34, 0.2, 0.5, h.mat('#2b2d30', 0.4, 0.4), 0.02)
    h.box(x + 0.09, y + s - 0.25, 1.5, 0.13, 0.02, 0.17, h.mat('#c9ccd0', 0.3, 0.9))
    h.rod((x - 0.19, y + s - 0.25, 1.24), (x - 0.19, y + s - 0.25, 1.57), 0.019, black)
    for q in (1.24, 1.57):
        h.ball(x - 0.19, y + s - 0.265, q, 0.036, black)
    for i, c in enumerate(('#e0b23c', '#c9c2b0', '#d8a020')):
        h.box(x - 0.14 + i * 0.12, y + s - 0.16, 0.92, 0.07, 0.2, 0.27, h.mat(c, 0.9))
    tube = h.glowing('#f3f7e8', 7)
    h.box(x, y, 2.235, 0.6, 0.12, 0.012, tube, 0)
    h.light('AREA', (x, y - 0.1, 2.2), (x, y, 0), 0.5, 40, (0.95, 1, 0.86), h.LAMPS)
    say('telefon', (x - 0.5, y - 0.5, 2.55), (x + 0.5, y - 0.5, 0.12))


def column(px, y):
    """A round pillar for posters, one pasted over the other."""
    x, r = X(px, y), 0.38
    w, hh = 1900, 1300
    im = flat('#b8a98c', w, hh)
    d = ImageDraw.Draw(im)
    q = random.Random(6)
    ads = [('ZIRKUS', '#d8261c', '#ffe04a'), ('DISCO', '#25105a', '#ff54c8'), ('1. MAI', '#1f6b3a', '#f7f0d8'), ('KINO', '#111111', '#f4c22a'), ('ROCK', '#e8792a', '#201008'), ('FLOHMARKT', '#f0e4bc', '#9a1c18'), ('TANZ', '#1c5f8f', '#fff2c8'), ('RetroMind', '#1a0c30', '#ff8a2a')]
    for k in range(22):
        t, bg, fg = ads[k % 8]
        pw, ph = q.randint(300, 400), q.randint(420, 560)
        p = flat(bg, pw, ph)
        dp = ImageDraw.Draw(p)
        dp.ellipse([pw * 0.2, ph * 0.36, pw * 0.8, ph * 0.36 + pw * 0.6], fill=fg)
        dp.ellipse([pw * 0.32, ph * 0.36 + pw * 0.12, pw * 0.68, ph * 0.36 + pw * 0.48], fill=bg)
        text(dp, (pw / 2, ph * 0.18), t, min(110, pw * 1.35 / len(t)), fg, weight=900)
        for i in range(3):
            dp.rectangle([pw * 0.18, ph * (0.86 + i * 0.035), pw * q.uniform(0.6, 0.84), ph * (0.872 + i * 0.035)], fill=fg)
        dp.rectangle([0, 0, pw - 1, ph - 1], outline='#efe6d0', width=5)
        p = p.convert('RGBA').rotate(q.uniform(-3, 3), expand=True)
        im.paste(p, (k * 245 % w - 60, 30 + (k * 387) % 760), p)
    # Torn off in strips.
    for _ in range(26):
        cx, cy = q.uniform(0, w), q.uniform(200, hh)
        d.polygon([(cx + q.uniform(-60, 60), cy + j * q.uniform(8, 26)) for j in range(9)], fill=q.choice(['#d8ccb2', '#a8987c', '#cfc2a6']))
    im = weathered(im, 0.6, 9)
    n = 96
    v = [(x + r * math.cos(a), y + r * math.sin(a), z) for a in [i / n * math.tau for i in range(n + 1)] for z in (0.42, 2.5)]
    me = bpy.data.meshes.new('c')
    me.from_pydata(v, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)])
    uv = me.uv_layers.new()
    for i in range(n):
        for k, (u, t) in enumerate(((i, 0), (i + 1, 0), (i + 1, 1), (i, 1))):
            uv.data[4 * i + k].uv = (u / n * 2 % 2.00001, t)
    o = bpy.data.objects.new('c', me)
    bpy.context.collection.objects.link(o)
    h.keep(o, h.mat(image=im, rough=0.85), smooth=True)
    st, gr = h.mat('#6f675b', 0.95), h.mat('#2f4a3a', 0.6)
    h.rod((x, y, 0.1), (x, y, 0.43), r + 0.05, st, 96)
    h.rod((x, y, 2.5), (x, y, 2.58), r + 0.11, gr, 96)
    h.ball(x, y, 2.57, r + 0.05, gr, (1, 1, 0.42))
    h.ball(x, y, 2.8, 0.06, gr)
    say('saeule', (x - r, y, 2.8), (x + r, y, 0.1))


def spray(im, s, at, size, c, turn, seed):
    """Written with a spray can: soft edges, and it runs."""
    w, hh = im.size
    q = Image.new('L', (w, hh), 0)
    d = ImageDraw.Draw(q)
    d.text(at, s, font=h.font('permanent-marker', 400, size) if (h.FONTS / 'permanent-marker').exists() else h.font('epilogue', 900, size), fill=255, anchor='mm')
    q = q.rotate(turn, center=at)
    r = random.Random(seed)
    a = np.asarray(q)
    d = ImageDraw.Draw(q)
    ys, xs = np.nonzero(a)
    for _ in range(9):
        i = r.randrange(len(ys))
        d.line([(int(xs[i]), int(ys[i])), (int(xs[i]), int(ys[i]) + r.randint(20, 90))], fill=235, width=r.randint(3, 6))
    q = Image.fromarray(np.maximum(np.asarray(q.filter(ImageFilter.GaussianBlur(1.5))), (np.asarray(q.filter(ImageFilter.GaussianBlur(12))) * 0.5).astype('uint8')))
    im.paste(flat(c, w, hh), (0, 0), q)
    return im


def video_shop():
    w, hh = 1700, 2300
    im = weathered(brick(w, hh, (140, 66, 45), 4), 0.75, 6)
    im = spray(im, "'85", (1480, 1420), 170, '#e8e2d0', 9, 3)
    a, b = front(1800, 2440, 5.2, im, side='#6a3a2a')
    old, dark = h.mat('#5a5348', 0.7), h.mat('#26211c', 0.6)
    # The window with films in it, its shutter stuck half way.
    sh = flat('#e9b45c', 900, 640)
    d = ImageDraw.Draw(sh)
    q = random.Random(3)
    for j in range(4):
        d.rectangle([0, 150 * j + 146, 900, 150 * j + 154], fill='#3a2616')
        for i in range(12):
            c = q.choice(['#7a1420', '#14305f', '#111111', '#2f6b3a', '#b5521a', '#5a1f6b', '#c9a227'])
            x = i * 75 + 8
            d.rectangle([x, 150 * j + 20, x + 60, 150 * j + 144], fill=c)
            d.ellipse([x + 14, 150 * j + 40, x + 46, 150 * j + 72], fill=q.choice(['#ffd23f', '#ff5a3c', '#7fd4ff', '#f4f4f4']))
            d.rectangle([x + 8, 150 * j + 100, x + 52, 150 * j + 112], fill='#f1e8d0')
    sh = h.tint(sh, '#22160c', 0.55 * h.blotches(900, 640, 160, 7) + 0.1)
    p, q1 = pane(1960, 2235, 0.62, 2.35, sh, old, 0.55, 2)
    slat = flat('#8b8a80', 900, 420)
    ds = ImageDraw.Draw(slat)
    for y in range(0, 420, 30):
        ds.rectangle([0, y, 900, y + 5], fill='#4a4943')
        ds.rectangle([0, y + 6, 900, y + 10], fill='#a9a89c')
    slat = spray(slat, 'NO FUTURE?', (440, 215), 140, '#c41f5a', 3, 5)
    slat = h.tint(weathered(slat, 0.55, 12), '#6b3515', 0.9 * np.clip(h.blotches(900, 420, 70, 4) - 0.6, 0, 1) * 2)
    h.sheet([(p, F - 0.07, 1.55), (q1, F - 0.07, 1.62), (q1, F - 0.07, 2.4), (p, F - 0.07, 2.4)], h.mat(image=slat, rough=0.6, metal=0.3))
    h.box((p + q1) / 2, F - 0.1, 2.42, q1 - p + 0.14, 0.2, 0.16, old)
    h.box((p + q1) / 2, F - 0.08, 0.57, q1 - p + 0.16, 0.2, 0.08, h.mat('#776c5c', 0.9))
    door = weathered(flat('#3d5a4a', 300, 700), 0.8, 8)
    dd = ImageDraw.Draw(door)
    dd.rectangle([50, 70, 250, 380], fill='#1a1712')
    dd.rectangle([90, 180, 210, 250], fill='#e8dcb8')
    text(dd, (150, 216), 'ZU', 52, '#a01818', weight=900)
    pane(2288, 2398, 0.16, 2.18, door, old, 0)
    # The sign: neon tubes on a rusty board; two letters are dead.
    z, x0, x1 = 2.83, X(1990, F), X(2428, F)
    h.box((x0 + x1) / 2, F - 0.08, z, x1 - x0, 0.1, 0.5, dark, 0.012)
    bw, bh = 1500, 300
    alive, dead = Image.new('RGB', (bw, bh), '#000'), Image.new('RGB', (bw, bh), '#17120f')
    f = h.font('epilogue', 800, 190)
    word = 'VIDEOTHEK'
    q = bw / (len(word) + 0.7)
    for i, c in enumerate(word):
        at = (q * (i + 0.85), bh / 2 + 6)
        ImageDraw.Draw(dead).text(at, c, font=f, fill='#17120f', stroke_width=7, stroke_fill='#6d5148', anchor='mm')
        if i not in (3, 7):
            ImageDraw.Draw(alive).text(at, c, font=f, fill='#000', stroke_width=7, stroke_fill='#ff3a68', anchor='mm')
    m = h.mat(image=dead, rough=0.4)
    n, l = m.node_tree.nodes, m.node_tree.links
    t = n.new('ShaderNodeTexImage')
    im2 = bpy.data.images.new('alive', bw, bh)
    im2.pixels.foreach_set((np.asarray(alive.convert('RGBA'), np.float32)[::-1] / 255).ravel())
    im2.pack()
    t.image = im2
    s = next(k for k in n if k.type == 'BSDF_PRINCIPLED')
    l.new(t.outputs['Color'], s.inputs['Emission Color'])
    s.inputs['Emission Strength'].default_value = 7
    FLICKER.append(m)
    h.sheet([(x0 + 0.02, F - 0.135, z - 0.24), (x1 - 0.02, F - 0.135, z - 0.24), (x1 - 0.02, F - 0.135, z + 0.24), (x0 + 0.02, F - 0.135, z + 0.24)], m)
    h.light('AREA', ((x0 + x1) / 2, F - 0.5, z), ((x0 + x1) / 2, F - 1.6, 0), 1.6, 34, (1, 0.16, 0.34), FLICKER)
    say('neon', (x0, F - 0.13, z + 0.25), (x1, F - 0.13, z - 0.25))
    # Windows upstairs, one lit.
    pane(1880, 2020, 3.65, 4.95, home(420, 420, '#c98f4c', '#ffc46a', 14, 0.45), old, 0.6, 2)
    pane(2150, 2290, 3.65, 4.95, h.tint(flat('#1c2126', 420, 420), '#060708', h.blotches(420, 420, 90, 3)), old, 0, 2)


def derelict():
    w, hh = 1650, 2300
    plaster = h.tint(flat('#8d8168', w, hh), '#4d4434', 0.75 * h.blotches(w, hh, 260, 31))
    n = h.blotches(w, hh, 330, 33, 6)
    y = np.linspace(0, 1, hh, dtype=np.float32)[:, None]
    off = np.clip((n + 0.24 * y - 0.66) * 26, 0, 1)
    under = np.asarray(h.tint(brick(w, hh, (112, 52, 38), 9), '#130d0a', 0.5 * h.blotches(w, hh, 200, 2)), np.float32)
    p = np.asarray(plaster, np.float32)
    rim = cv2.GaussianBlur(off, (0, 0), 7) * (1 - off)
    c = p * (1 - off[..., None]) + under * off[..., None]
    c *= (1 - 1.1 * np.clip(rim, 0, 0.7))[..., None]
    c *= (1 - 0.75 * cracks(w, hh, 26, 11, lambda x, y: 1, 4))[..., None]
    im = weathered(Image.fromarray(np.clip(c, 0, 255).astype('uint8')), 1.0, 15)
    im = spray(im, 'ICH WAR', (290, 1240), 88, '#2c6fd8', 6, 1)
    im = spray(im, 'HIER 1959', (290, 1345), 88, '#2c6fd8', 5, 2)
    front(2600, 3230, 5.2, im, side='#4a4236')
    old = h.mat('#3a3027', 0.9)
    # Boards nailed over a window; behind the gaps it is black.
    a, b = pane(2830, 3010, 0.9, 2.3, flat('#070605', 60, 60), old, 0)
    q = random.Random(7)
    for i in range(5):
        o = h.box((a + b) / 2 + q.uniform(-0.05, 0.05), F - 0.08, 1.04 + i * 0.29, b - a + q.uniform(0.05, 0.4), 0.03, 0.2, h.mat(q.choice(['#6a5136', '#57432c', '#7a6245']), 0.95, wood=True), 0.004)
        o.rotation_euler = (0, q.uniform(-0.09, 0.09), 0)
    # Upstairs a broken pane.
    br = flat('#2b3238', 400, 400)
    d = ImageDraw.Draw(br)
    d.polygon([(120, 90), (190, 130), (270, 60), (290, 190), (350, 250), (240, 270), (200, 350), (160, 260), (60, 240), (130, 180)], fill='#040404')
    for k in range(9):
        t = k / 9 * math.tau
        d.line([(205 + 90 * math.cos(t), 200 + 90 * math.sin(t)), (205 + 300 * math.cos(t), 200 + 300 * math.sin(t))], fill='#7d8a92', width=2)
    pane(2700, 2840, 3.6, 4.95, br, old, 0, 2)
    rust = h.mat('#5b3420', 0.85, 0.4)
    x = X(2624, F)
    h.rod((x, F - 0.09, 5), (x, F - 0.09, 1.3), 0.045, rust)
    h.rod((x, F - 0.09, 1.3), (x + 0.12, F - 0.2, 0.75), 0.045, rust)
    # What hangs there in rags.
    for px, s, bg, fg in ((2740, 'GESUCHT', '#d9c9a0', '#2a1a10'), (3085, 'ABRISS', '#c9b48a', '#8a1a14')):
        im = flat(bg, 300, 400)
        d = ImageDraw.Draw(im)
        text(d, (150, 60), s, 56, fg, weight=900)
        d.ellipse([85, 120, 215, 260], fill=fg)
        for i in range(4):
            d.rectangle([40, 290 + i * 24, 260 - i * 20, 298 + i * 24], fill=fg)
        im = weathered(im, 0.9, px)
        x = X(px, F)
        h.sheet([(x - 0.2, F - 0.02, 1.36), (x + 0.19, F - 0.05, 1.3), (x + 0.21, F - 0.02, 1.9), (x - 0.22, F - 0.02, 1.88)], h.mat(image=im, rough=0.95))


def lamp_old(px, y):
    """It leans, and its light is the yellow of old times."""
    m = h.mat('#2f3a33', 0.6, 0.5)
    x = X(px, y)
    top = (x + 0.12, y, 3.35)
    h.rod((x, y, 0.1), (x, y, 0.75), 0.085, m)
    h.rod((x, y, 0.75), top, 0.045, m)
    h.ball(x, y, 0.76, 0.09, m, (1, 1, 0.6))
    pts = [(top[0] - 0.5 * math.sin(t), y - 0.1 * t, top[2] + 0.32 * math.sin(t * 2) + 0.05 * t) for t in np.linspace(0, math.pi / 2, 14)]
    for p, q in zip(pts, pts[1:]):
        h.rod(p, q, 0.028, m)
    e = pts[-1]
    bpy.ops.mesh.primitive_cone_add(radius1=0.25, radius2=0.05, depth=0.19, location=(e[0], e[1], e[2] - 0.08), vertices=64, end_fill_type='NOTHING')
    h.keep(bpy.context.object, m, smooth=True)
    g = h.mat('#ffb04a', 0.3, glow=26)
    FLICKER.append(g)
    o = h.ball(e[0], e[1], e[2] - 0.15, 0.085, g)
    o.visible_shadow = False
    h.light('SPOT', (e[0], e[1], e[2] - 0.2), (e[0], e[1] - 0.25, 0), 0.09, 620, (1, 0.58, 0.2), FLICKER)
    FLICKER[-1].data.spot_size = math.radians(140)
    say('laterne-alt', (e[0], e[1], e[2] - 0.15))


def rubbish():
    zinc = [h.mat('#7d827f', 0.5, 0.7), h.mat('#6a6258', 0.7, 0.5)]
    for k, (px, y, r, z, lid) in enumerate(((2545, 2.75, 0.27, 0.72, True), (2650, 2.55, 0.29, 0.78, False))):
        x = X(px, y)
        m = zinc[k]
        n = 72
        v = [(x + (r + 0.012 * (i % 6 < 3) + 0.03 * j) * math.cos(i / n * math.tau), y + (r + 0.012 * (i % 6 < 3) + 0.03 * j) * math.sin(i / n * math.tau), 0.12 + z * j) for j in (0, 1) for i in range(n)]
        me = bpy.data.meshes.new('t')
        me.from_pydata(v, [], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
        o = bpy.data.objects.new('t', me)
        bpy.context.collection.objects.link(o)
        h.keep(o, m)
        if lid:
            h.rod((x, y, 0.12 + z), (x, y, 0.15 + z), r + 0.06, m, 72)
            h.ball(x, y, 0.15 + z, r + 0.02, m, (1, 1, 0.18))
            say('katze', (x, y, 0.2 + z))
        else:
            q = random.Random(2)
            for i in range(16):
                h.ball(x + q.uniform(-0.17, 0.17), y + q.uniform(-0.17, 0.12), 0.12 + z + q.uniform(-0.04, 0.14), q.uniform(0.05, 0.11), h.mat(q.choice(['#cfc6b0', '#3f3a32', '#8a2f24', '#2f5a4a', '#c9a040']), 0.8), (1, 1, q.uniform(0.5, 1)))
            o = h.rod((x + 0.42, y - 0.2, 0.36), (x + 0.45, y - 0.24, 0.38), r + 0.05, m, 72)
            say('tonne', (x, y, z))
    # Bags, knotted.
    q = random.Random(9)
    for px, y, r in ((2790, 2.75, 0.3), (2868, 2.5, 0.27), (2935, 2.8, 0.31), (2465, 2.95, 0.22)):
        x = X(px, y)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=64, ring_count=40, location=(x, y, 0.1 + r * 0.72))
        o = bpy.context.object
        for v in o.data.vertices:
            c = v.co
            t = math.atan2(c.y, c.x)
            k = 1 + 0.07 * math.sin(t * 7 + c.z * 14 + px) + 0.05 * math.sin(t * 13 - c.z * 23) + 0.035 * math.sin(c.x * 41 + c.y * 33)
            up = max(0, c.z / r)
            v.co = (c.x * k * (1 - 0.55 * up ** 3), c.y * k * (1 - 0.55 * up ** 3), max(-r * 0.7, c.z * (1.05 + 0.25 * up ** 6)))
        h.keep(o, h.mat(q.choice(['#101113', '#141a22', '#16130f']), 0.22, coat=0.5), smooth=True)
        h.ball(x, y, 0.1 + r * 2.0, 0.05, h.mat('#101113', 0.3), (0.7, 0.7, 1.5))
    h.GROUP.clear()
    # Wet cardboard, bottles, cans, paper.
    card = h.mat('#7a5c38', 0.95)
    for px, y, s, t in ((3035, 2.7, 0.42, 14), (3065, 2.2, 0.3, -20)):
        h.box(0, 0, 0.1 + s * 0.35, s * 1.25, s, s * 0.7, card, 0.004)
        o = h.box(0, -s * 0.66, 0.1 + s * 0.62, s * 1.2, s * 0.4, 0.008, card, 0)
        o.rotation_euler = (0.5, 0, 0)
        h.place(None, X(px, y), y, t)
    for px, y, c, lie in ((2385, 2.95, '#1f5a2c', 0), (2408, 2.9, '#5a3312', 0), (2990, 1.75, '#1f5a2c', 1), (2735, 1.6, '#5a3312', 1), (2600, 0.75, '#1f5a2c', 1), (2370, 1.7, '#5a3312', 1)):
        g = h.mat(c, 0.06, coat=1)
        h.rod((0, 0, 0), (0, 0, 0.17), 0.034, g)
        h.ball(0, 0, 0.17, 0.034, g)
        h.rod((0, 0, 0.17), (0, 0, 0.27), 0.013, g)
        z = 0.12 if y > 1.3 else 0.005
        if lie:
            for o in h.GROUP:
                o.matrix_world = h.Matrix.Translation((0, 0, z + 0.035)) @ h.Matrix.Rotation(math.pi / 2, 4, 'X') @ o.matrix_basis
            bpy.context.view_layer.update()
            h.place(None, X(px, y), y, q.uniform(0, 360))
        else:
            for o in h.GROUP:
                o.location.z += z
            h.place(None, X(px, y), y)
    for _ in range(46):
        px = 1500 + 1700 * q.random() ** 0.6
        y = q.choice([q.uniform(1.4, 3.0), q.uniform(-1.2, 1.1)])
        s = q.uniform(0.03, 0.085)
        o = h.sheet([(-s, -s, 0), (s, -s * 0.8, 0.012), (s * 1.1, s, 0), (-s * 0.9, s, 0.02)], h.mat(q.choice(['#d8d0bc', '#b8ac90', '#c23a2c', '#e8e2d2', '#8a6a3a', '#5a4a30']), 0.9))
        o.location.z = 0.126 if y > 1.3 else 0.006
        h.place(None, X(px, y), y, q.uniform(0, 360))
    # Grass in the cracks, more and more of it.
    v, f = [], []
    for _ in range(150):
        px = 1250 + 1950 * q.random() ** 0.7
        y = q.choice([1.18, 3.12, 3.15, q.uniform(1.4, 3)])
        x = X(px, y)
        for _ in range(q.randint(4, 12)):
            t, l = q.uniform(0, 6.3), q.uniform(0.04, 0.17)
            i = len(v)
            bx, by, z = x + q.uniform(-0.04, 0.04), y + q.uniform(-0.03, 0.03), 0.0 if y < 1.3 else 0.12
            v += [(bx - 0.005, by, z), (bx + 0.005, by, z), (bx + math.cos(t) * l * 0.5, by + math.sin(t) * l * 0.5, z + l)]
            f.append((i, i + 1, i + 2))
    me = bpy.data.meshes.new('g')
    me.from_pydata(v, [], f)
    o = bpy.data.objects.new('g', me)
    bpy.context.collection.objects.link(o)
    h.keep(o, h.mat('#5f6b2c', 0.8))
    h.GROUP.clear()


def puddles():
    m = h.mat('#0c0d0e', 0.02, coat=1)
    for px, y, r in ((1960, 0.72, 0.36), (2330, 0.1, 0.62), (2800, 0.55, 0.52), (2850, -1.0, 0.46), (3060, -0.35, 0.4)):
        q = random.Random(px)
        ph = [q.uniform(0, 6.3) for _ in range(4)]
        n = 120
        v = []
        for i in range(n):
            t = i / n * math.tau
            k = r * (1 + 0.16 * math.sin(2 * t + ph[0]) + 0.12 * math.sin(3 * t + ph[1]) + 0.07 * math.sin(5 * t + ph[2]) + 0.03 * math.sin(9 * t + ph[3]))
            v.append((X(px, y) + k * math.cos(t), y + k * 0.42 * math.sin(t), 0.004))
        me = bpy.data.meshes.new('p')
        me.from_pydata(v, [], [tuple(range(n))])
        o = bpy.data.objects.new('p', me)
        bpy.context.collection.objects.link(o)
        h.keep(o, m)
        say('pfuetze', (X(px, y) - r, y, 0), (X(px, y) + r, y, 0))
    iron = h.mat('#3a322b', 0.5, 0.8)
    x, y = X(2480, -0.45), -0.45
    h.rod((x, y, -0.01), (x, y, 0.012), 0.31, iron, 72)
    for i in range(-4, 5):
        h.box(x + i * 0.06, y, 0.014, 0.022, 2 * math.sqrt(0.27 ** 2 - (i * 0.06) ** 2), 0.008, h.mat('#181410', 0.7, 0.5), 0.002)
    say('gully', (x, y, 0))


def between():
    """What stands in the gaps, and far behind them."""
    white = h.mat('#eceae4', 0.6)
    a, b = X(890, F), X(1010, F)
    for i in range(7):
        h.box(a + (i + 0.5) * (b - a) / 7, F + 0.2, 0.6, 0.07, 0.03, 0.95, white, 0.004)
    for z in (0.35, 0.85):
        h.box((a + b) / 2, F + 0.23, z, b - a, 0.03, 0.06, white, 0.004)
    # A young tree behind the fence.
    tx, ty = X(960, 4.6), 4.6
    h.rod((tx, ty, 0), (tx, ty, 2.1), 0.04, h.mat('#6b5138', 0.9))
    leaf(tx, ty, 2.75, 0.72, 3600, ('#4f8f3a', '#5da346', '#3a7430'), 1.05, 0.055)
    # The wall between the second and the third house, a dead tree over it.
    a, b = X(1635, F + 0.4), X(1810, F + 0.4)
    h.sheet([(a, F + 0.4, 0), (b, F + 0.4, 0), (b, F + 0.4, 2.0), (a, F + 0.4, 2.0)], h.mat(image=weathered(brick(560, 900, (150, 92, 64), 2), 0.6, 2), rough=0.9))
    h.box((a + b) / 2, F + 0.45, 2.02, b - a, 0.3, 0.08, h.mat('#847a6b', 0.9))
    q = random.Random(17)
    bark = h.mat('#2c221a', 1)
    def grow(p, d, l, r):
        e = tuple(p[i] + d[i] * l for i in range(3))
        h.rod(p, e, r, bark, 8)
        if l > 0.34:
            for _ in range(3 if l > 0.5 else 2):
                n = h.Vector((d[0] + q.uniform(-0.75, 0.75), d[1] + q.uniform(-0.4, 0.4), d[2] + q.uniform(-0.15, 0.45))).normalized()
                grow(e, tuple(n), l * q.uniform(0.5, 0.68), r * 0.6)
    grow((X(1735, 5), 5, 0), (0.05, 0, 1), 2.0, 0.1)
    # The alley: a fence with boards missing.
    a, b = X(2430, F + 1.6), X(2610, F + 1.6)
    n = 9
    for i in range(n):
        if i in (3, 6):
            continue
        o = h.box(a + (i + 0.5) * (b - a) / n, F + 1.6, 0.95 + q.uniform(-0.1, 0.08), (b - a) / n - 0.02, 0.03, 1.9, h.mat(q.choice(['#4a3c2c', '#3c3024', '#57462f']), 0.95, wood=True), 0.003)
        o.rotation_euler = (0, q.uniform(-0.04, 0.04), 0)
    # The town behind: new and lit on the left, chimneys on the right.
    for px, y, w, z, c, lit in ((930, 13, 1.6, 7.4, '#4b5866', 0.75), (1010, 15, 1.8, 9.2, '#566475', 0.7), (1240, 14, 2.4, 9.0, '#59616c', 0.55), (1480, 15, 2.6, 8.4, '#544f50', 0.5), (1660, 13, 1.7, 6.4, '#4c4038', 0.35), (1790, 14, 1.6, 7.2, '#453830', 0.3), (2470, 11, 1.3, 5.6, '#33291f', 0.15), (2590, 12, 1.5, 7.0, '#2e2620', 0.12)):
        gw, gh = 10, 26
        im = flat(c, gw * 20, gh * 20)
        em = flat('#000000', gw * 20, gh * 20)
        for i in range(gw):
            for j in range(gh):
                on = q.random() < lit
                for t, k in ((im, '#93a3b2' if on else '#2a3038'), (em, '#ffc873' if on else '#000000')):
                    ImageDraw.Draw(t).rectangle([i * 20 + 5, j * 20 + 5, i * 20 + 14, j * 20 + 15], fill=k)
        x = X(px, y)
        h.sheet([(x - w / 2, y, 0), (x + w / 2, y, 0), (x + w / 2, y, z), (x - w / 2, y, z)], h.mat(image=im, rough=0.9))
        m = h.mat(image=em, rough=1, glow=1.1)
        n_ = m.node_tree
        p = next(k for k in n_.nodes if k.type == 'BSDF_PRINCIPLED')
        p.inputs['Alpha'].default_value = 1
        h.LAMPS.append(m)
        # By lamplight only the windows; by day the front in the sheet before it.
        o = h.sheet([(x - w / 2, y - 0.01, 0), (x + w / 2, y - 0.01, 0), (x + w / 2, y - 0.01, z), (x - w / 2, y - 0.01, z)], m)
        h.LAMPS.append(o)
    for px, y, z in ((1700, 11, 8.6), (2535, 10, 7.6)):
        x = X(px, y)
        bpy.ops.mesh.primitive_cone_add(radius1=0.42, radius2=0.25, depth=z, location=(x, y, z / 2), vertices=48)
        h.keep(bpy.context.object, h.mat('#6a3e30', 0.95), smooth=True)
    h.GROUP.clear()


def look(which):
    """'day', 'lamps' or 'flicker', and how much of every pixel is not sky."""
    s = bpy.context.scene
    for name, group in (('day', h.DAY), ('lamps', h.LAMPS), ('flicker', FLICKER)):
        for o in group:
            if isinstance(o, bpy.types.Object):
                o.hide_render = name != which
            else:
                p = next(n for n in o.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
                if 'full' not in o:
                    o['full'] = p.inputs['Emission Strength'].default_value
                p.inputs['Emission Strength'].default_value = o['full'] if name == which else 0.0
    bg = s.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.62, 0.78, 1, 1)
    bg.inputs[1].default_value = 0.75 if which == 'day' else 0.0
    path = f'/tmp/strasse-{which}.exr'
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path, check_existing=False)
    a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], im.channels)[::-1]
    return a[..., :3].copy(), np.clip(a[..., 3], 0, 1)


def sky(w, hh, name):
    """Clear over the new end, heavy with smoke over the old one."""
    y = (np.arange(hh, dtype=np.float32) / hh / 0.42).clip(0, 1)[:, None, None]
    top, low, cloud = {
        'day': ((0.16, 0.36, 0.75), (0.62, 0.78, 0.92), (0.95, 0.95, 0.93)),
        'morning': ((0.2, 0.3, 0.55), (0.95, 0.6, 0.42), (0.95, 0.66, 0.55)),
        'evening': ((0.035, 0.035, 0.12), (0.62, 0.2, 0.12), (0.32, 0.12, 0.14)),
        'night': ((0.004, 0.007, 0.022), (0.02, 0.028, 0.06), (0.03, 0.032, 0.045)),
    }[name]
    c = np.array(top, np.float32) * (1 - y) + np.array(low, np.float32) * y
    c = np.repeat(c, w, 1)
    a = age(np.linspace(0, W, w))[None, :, None]
    n = cv2.resize(h.blotches(w // 4, hh // 2, 150, 40, 5), (w, hh))[..., None]
    k = np.clip((n - 0.62 + 0.42 * a) * 2.6, 0, 0.92)
    c = c * (1 - k) + np.array(cloud, np.float32) * (1 - 0.62 * a) * k
    if name in ('night', 'evening'):
        r = np.random.default_rng(5)
        for _ in range(500):
            i, j = r.integers(0, w), r.integers(0, int(hh * 0.4))
            c[j, i] += r.uniform(0.1, 0.8) * (1 - float(k[j, i, 0])) * (1 if name == 'night' else 0.35)
        mx, my, mr = 1745 * w / W, 62 * w / W, 30 * w / W
        yy, xx = np.mgrid[0:hh, 0:w].astype(np.float32)
        d = np.hypot(xx - mx, yy - my)
        c += (np.clip(mr - d, 0, 1)[..., None] * 0.85 + 0.07 * np.exp(-d / (mr * 2.2))[..., None]) * np.array([1, 0.96, 0.84], np.float32)
    return c


def main():
    h.stage()
    s = bpy.context.scene
    s.render.film_transparent = True
    s.render.image_settings.color_mode = 'RGBA'
    for part in (road, pavement, house_new, house_nineties, video_shop, derelict, between, puddles):
        part()
        h.GROUP.clear()
    bike(765, 2.3)
    lamp_new(925, 1.55)
    phone_box(1700, 2.55)
    column(1893, 2.0)
    lamp_old(2495, 1.75)
    h.GROUP.clear()
    rubbish()
    bpy.ops.object.light_add(type='SUN', location=(0, 0, 9), rotation=(math.radians(42), 0, math.radians(-38)))
    sun = bpy.context.object
    sun.data.energy, sun.data.color, sun.data.angle = 3.0, (1, 0.92, 0.8), 0.03
    h.DAY.append(sun)
    print(h.BOXES, flush=True)
    if h.SAMPLES:
        (day, solid), (lamps, _), (flick, _) = look('day'), look('lamps'), look('flicker')
        np.savez('/tmp/strasse.npz', day=day, lamps=lamps, flick=flick, solid=solid)
    else:
        z = np.load('/tmp/strasse.npz')
        day, lamps, flick, solid = (z[k] for k in ('day', 'lamps', 'flick', 'solid'))
    hh, w = solid.shape
    warm = lambda *c: np.array(c, np.float32)
    wear = 1 + 0.5 * age(np.linspace(0, W, w))[None, :, None]
    for name, a, b in (('day', warm(0.62, 0.62, 0.62), 0.25), ('morning', warm(0.5, 0.41, 0.36), 0.45), ('evening', warm(0.13, 0.095, 0.105), 0.8), ('night', warm(0.03, 0.038, 0.066), 0.85)):
        h.develop((day * a + lamps * b) * wear + sky(w, hh, name) * (1 - solid[..., None]), name)
    fade = smooth((np.linspace(0, W, w) - 1300) / 620)[None, :, None]
    h.develop(flick * 1.7 * fade, 'licht')
    Image.open(h.OUT / 'licht.webp').crop((1300, 0, W, h.H)).resize((950, 768), Image.LANCZOS).save(h.OUT / 'licht.webp', quality=80, method=6)
    m = Image.fromarray(((1 - solid) * 255).astype('uint8')).resize((800, 384), Image.LANCZOS)
    clear = Image.new('RGBA', m.size, '#ffffff')
    clear.putalpha(m)
    clear.save(h.OUT / 'himmel.webp', quality=70, method=6)


if __name__ == '__main__':
    main()
