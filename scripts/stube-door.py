"""The entrance of the corner pub, at the old end of the street (components/PubDoor.tsx).

Marco, 2026-12-28: "Um in den Hobbyraum zu kommen muss man erst durch eine
Tür". The sign on it is his own picture and is hung there by the app, a little
crooked; the door leaf is cut out of these pictures and swings.

Marco, 2026-12-31, when the street was built: "Der Kneipeneingang sollte auch
entsprechend verratzt sein". Until then it was a hall with wallpaper and boards
(_removed_content/stube-tuer-hausflur/).

  python3 scripts/stube-door.py OUT_DIR [samples] [scale]

Writes OUT_DIR/{morning,day,evening,night}.webp (820 x 1536), with the bulb out,
and OUT_DIR/licht.webp, the light of the bulb alone.
"""
import importlib.util
import math
from pathlib import Path

import random

import bpy
import numpy as np
from PIL import Image, ImageDraw

spec = importlib.util.spec_from_file_location('strasse', Path(__file__).with_name('stube-strasse.py'))
street = importlib.util.module_from_spec(spec)
spec.loader.exec_module(street)
h = street.h
h.W = 820
WALL = -0.9  # this wall stands a little nearer than those of the Stube
X = 0.27     # middle of the door
DW, DH = 0.98, 2.1
BULB = (X, WALL - 0.5, 2.2)  # the app draws the bulb and its cord (PubDoor.tsx)
FILL = []  # what glows apart from the bulb: the pub behind the glass, the Stube's lamps


def leaf():
    """Old green paint, worn down to the wood where hands and boots go."""
    w, hh = 800, 1714
    im = h.planks('#4a2a14', '#7c4d28', 6, w, hh)
    paint = Image.new('RGB', (w, hh), '#23402f')
    paint = h.tint(paint, '#10211a', 0.6 * h.blotches(w, hh, 200, 2))
    n = 0.55 * h.blotches(w, hh, 46, 12, 5) + 0.45 * h.blotches(w, hh, 9, 13, 3)
    y, x = np.mgrid[0:hh, 0:w].astype(np.float32)
    worn = 0.52 * np.exp(-(((x - 700) / 130) ** 2 + ((y - 930) / 230) ** 2)) + 0.4 * np.exp(-((y - 1700) / 170) ** 2) + 0.16 * (np.abs(x - 400) > 372)
    mask = np.clip((n - 0.4 - worn) * 11, 0, 1)[..., None]
    a = np.asarray(im, np.float32) * (1 - mask) + np.asarray(paint, np.float32) * mask
    im = Image.fromarray(a.astype('uint8'))
    d = ImageDraw.Draw(im)
    for i in range(1, 6):
        d.line([(i * w // 6, 0), (i * w // 6, hh)], fill='#0b130f', width=5)
    # Stickers, half scratched off, names cut in with a knife, the marks of boots.
    r = random.Random(4)
    for x, y, t, bg, fg, a in ((165, 640, 'PUNK', '#111111', '#f2e04a', -9), (640, 610, "'82", '#c4261c', '#f6efe0', 12), (130, 1290, 'BIER', '#e9c23a', '#5a1408', 7), (300, 1370, 'ROCK', '#e8e2d2', '#1b1b1b', -14), (610, 1330, 'SV 09', '#1d5fae', '#ffffff', 5)):
        q = Image.new('RGBA', (170, 92), bg)
        street.text(ImageDraw.Draw(q), (85, 48), t, 46, fg, weight=900)
        k = np.asarray(q).copy()
        k[..., 3] = np.where(h.blotches(170, 92, 30, x) > 0.66, 0, 235)
        q = Image.fromarray(k).rotate(a, expand=True, resample=Image.BICUBIC)
        im.paste(q, (x - q.width // 2, y - q.height // 2), q)
    d = ImageDraw.Draw(im)
    for t, x, y, z in (('TOM + EVI', 330, 1160, 40), ('1979', 560, 1215, 44)):
        d.text((x, y), t, font=h.font('epilogue', 500, z), fill='#b98a58', anchor='mm')
    im = street.weathered(im, 0.65, 5, '#0c0906')
    k = h.blotches(w, hh, 55, 40)
    return h.tint(im, '#0c0907', np.clip(k - 0.5, 0, 1) * 1.6 * np.clip((y_of(hh) - 1180) / 300, 0, 1) * np.ones((1, w), np.float32))


def y_of(hh):
    return np.arange(hh, dtype=np.float32)[:, None]


def window():
    """Bottle glass, the pub glows behind it."""
    w, hh = 900, 300
    im = Image.new('RGB', (w, hh), '#7a3f0c')
    d = ImageDraw.Draw(im)
    for r in range(3):
        for c in range(9):
            x, y = 50 + c * 100, 50 + r * 100
            for q, col in ((49, '#a65a12'), (42, '#d98a26'), (33, '#c0721a'), (20, '#eda63c'), (9, '#ffd27a')):
                d.ellipse([x - q, y - q, x + q, y + q], fill=col)
            d.rectangle([x - 50, y - 50, x + 50, y + 50], outline='#1a120c', width=5)
    # Two panes are gone, one is mended with tape; smoke has browned the rest.
    d.rectangle([603, 103, 697, 197], fill='#0b0705')
    d.polygon([(603, 103), (640, 103), (618, 150), (603, 197)], fill='#a65a12')
    d.rectangle([203, 203, 297, 297], fill='#6d5233')
    im = h.tint(im, '#2a1206', 0.7 * h.blotches(w, hh, 120, 6))
    d = ImageDraw.Draw(im)
    for a, b in (((405, 5), (498, 96)), ((498, 5), (405, 96))):
        d.line([a, b], fill='#8a7a5c', width=17)
    return im


def facade():
    """Plaster that has given up, bricks full of soot, and what people wrote on it."""
    w, hh = 2400, 1300
    p = np.asarray(h.tint(Image.new('RGB', (w, hh), '#857656'), '#3d3323', 0.85 * h.blotches(w, hh, 230, 4)), np.float32)
    b = np.asarray(h.tint(street.brick(w, hh, (122, 56, 40), 8, 34), '#120c09', 0.65 * h.blotches(w, hh, 170, 3)), np.float32)
    off = np.clip((h.blotches(w, hh, 260, 44, 6) + 0.22 * y_of(hh) / hh - 0.56) * 24, 0, 1)
    rim = street.cv2.GaussianBlur(off, (0, 0), 7) * (1 - off)
    c = p * (1 - off[..., None]) + b * off[..., None]
    c *= (1 - 1.1 * np.clip(rim, 0, 0.7))[..., None]
    c *= (1 - 0.8 * street.cracks(w, hh, 17, 21, lambda x, y: 1, 3))[..., None]
    im = Image.fromarray(np.clip(c, 0, 255).astype('uint8'))
    # In pixels of this picture a metre is 400 wide and 500 high; the door is from 912 to 1304.
    im = street.spray(im, 'DURST!', (700, 640), 84, '#c22a1c', 8, 4)
    im = street.spray(im, 'PROST', (1500, 760), 92, '#d9d2c0', -7, 6)
    return street.weathered(im, 1.0, 17, '#0f0b08')


def poster(x, z, s, a, title, bg, fg, y):
    im = Image.new('RGB', (300, 400), bg)
    d = ImageDraw.Draw(im)
    street.text(d, (150, 66), title, min(80, 420 / len(title)), fg, weight=900)
    d.ellipse([80, 120, 220, 260], fill=fg)
    d.rectangle([128, 150, 172, 232], fill=bg)
    for i in range(4):
        d.rectangle([40, 292 + i * 23, 262 - i * 24, 300 + i * 23], fill=fg)
    im = street.weathered(h.tint(im, '#4a3a22', 0.6 * h.blotches(300, 400, 90, int(z * 100))), 0.8, int(z * 90))
    q = [(-s, -s * 1.33), (s, -s * 1.28), (s * 0.94, s * 1.33), (-s, s * 1.3)]
    c, n = math.cos(a), math.sin(a)
    h.sheet([(x + u * c - v * n, y - 0.012 - (0.05 if i == 1 else 0), z + u * n + v * c) for i, (u, v) in enumerate(q)], h.mat(image=im, rough=0.95))


def build():
    y = WALL
    r = random.Random(3)
    h.sheet([(-3, y, 0), (3, y, 0), (3, y, 2.72), (-3, y, 2.72)], h.mat(image=facade(), rough=0.92))
    # The ground: the last of the pavement, broken, wet, never swept.
    w, hh = 3000, 3000
    c = np.asarray(h.tint(Image.new('RGB', (w, hh), '#6d6353'), '#2a241c', 0.9 * h.blotches(w, hh, 420, 6)), np.float32).copy()
    ys, xs = np.mgrid[0:hh, 0:w].astype(np.float32)
    q = 230
    u, v = xs / q, ys / q + 0.5 * (np.floor(xs / q) % 2)
    gap = np.minimum(np.minimum(u % 1, 1 - u % 1), np.minimum(v % 1, 1 - v % 1)) * q
    k = np.sin(np.floor(u) * 12.9898 + np.floor(v) * 78.233) * 43758.5453
    k -= np.floor(k)
    c *= (1 - 0.35 * k)[..., None]
    c = np.where((gap < 7)[..., None], c * 0.3, c)
    c = np.where((k > 0.9)[..., None], np.array([40, 31, 22], np.float32) * (0.5 + h.blotches(w, hh, 60, 8))[..., None], c)
    c *= (1 - 0.85 * street.cracks(w, hh, 46, 9, lambda x, y: 1, 6))[..., None]
    c *= (1 - 0.55 * np.clip((h.blotches(w, hh, 200, 12) - 0.6) * 5, 0, 1))[..., None]
    for _ in range(150):
        a, b = r.randrange(w), r.randrange(hh)
        street.cv2.ellipse(c, (a, b), (r.randint(8, 17), r.randint(8, 15)), 0, 0, 360, [r.uniform(18, 44)] * 3, -1)
    h.sheet([(-3, y - 6, 0), (3, y - 6, 0), (3, y, 0), (-3, y, 0)], h.mat(image=Image.fromarray(np.clip(c, 0, 255).astype('uint8')), rough=0.75))
    # A roof of corrugated iron over the door, rusted through here and there.
    rust = h.tint(Image.new('RGB', (1200, 500), '#7d7a72'), '#6a2f12', np.clip(h.blotches(1200, 500, 130, 5) * 2.2 - 0.55, 0, 1))
    rust = h.mat(image=h.tint(rust, '#140c08', 0.6 * h.blotches(1200, 500, 60, 9)), rough=0.7, metal=0.35)
    n = 240
    vs = [(-1.6 + 3.2 * i / n, yy, 2.6 + 0.022 * math.sin(i * 0.95) + zz) for i in range(n + 1) for yy, zz in ((y, 0.03), (y - 1.15, -0.03))]
    me = bpy.data.meshes.new('roof')
    me.from_pydata(vs, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)])
    uv = me.uv_layers.new()
    for i in range(n):
        for j, (a, b) in enumerate(((i, 0), (i + 1, 0), (i + 1, 1), (i, 1))):
            uv.data[4 * i + j].uv = (a / n, b)
    o = bpy.data.objects.new('roof', me)
    bpy.context.collection.objects.link(o)
    h.keep(o, rust, smooth=True)
    old = h.mat('#2c1b10', 0.85, wood=True)
    h.box(0, y - 1.16, 2.64, 3.2, 0.05, 0.16, old)
    for a in (-0.42, 0.95):
        h.rod((a, y, 2.15), (a, y - 0.6, 2.57), 0.022, h.mat('#4a2a18', 0.8, 0.5))
    h.box(0, y - 0.55, 2.585, 3.2, 0.06, 0.05, old)
    # Frame, leaf, its window, brass that nobody polishes.
    frame = h.mat('#3a2412', 0.8, wood=True)
    for x in (X - DW / 2 - 0.05, X + DW / 2 + 0.05):
        h.box(x, y - 0.03, DH / 2, 0.1, 0.08, DH, frame, 0.012)
    o = h.box(X, y - 0.03, DH + 0.05, DW + 0.22, 0.08, 0.1, frame, 0.012)
    o.rotation_euler = (0, 0.012, 0)
    z0 = 0.015
    h.sheet([(X - DW / 2, y - 0.02, z0), (X + DW / 2, y - 0.02, z0), (X + DW / 2, y - 0.02, DH), (X - DW / 2, y - 0.02, DH)], h.mat(image=leaf(), rough=0.65))
    paint = h.mat('#16261d', 0.7)
    for z in (1.955, 1.665):
        h.box(X, y - 0.03, z, 0.78, 0.03, 0.035, paint, 0.006)
    for x in (X - 0.375, X + 0.375):
        h.box(x, y - 0.03, 1.81, 0.035, 0.03, 0.32, paint, 0.006)
    glass = h.mat(image=window(), rough=0.45, glow=0.85)
    FILL.append(glass)
    h.sheet([(X - 0.36, y - 0.026, 1.68), (X + 0.36, y - 0.026, 1.68), (X + 0.36, y - 0.026, 1.94), (X - 0.36, y - 0.026, 1.94)], glass)
    dull = h.tint(Image.new('RGB', (900, 220), '#8a6c34'), '#1f2a1e', np.clip(h.blotches(900, 220, 90, 3) * 1.7 - 0.35, 0, 0.9))
    dull = h.mat(image=dull, rough=0.5, metal=0.75)
    o = h.sheet([(X - 0.43, y - 0.036, 0.05), (X + 0.43, y - 0.03, 0.06), (X + 0.42, y - 0.04, 0.25), (X - 0.43, y - 0.03, 0.245)], dull)
    brass = h.mat('#6f5628', 0.5, 0.9)
    h.box(X + 0.415, y - 0.03, 1.0, 0.05, 0.02, 0.24, brass, 0.006)  # plate; the handle is the app's
    h.rod((X + 0.415, y - 0.04, 0.93), (X + 0.415, y - 0.044, 0.93), 0.009, h.mat('#0a0705', 0.8))
    for z in (0.35, 1.05, 1.75):
        h.rod((X - DW / 2 - 0.004, y - 0.055, z - 0.05), (X - DW / 2 - 0.004, y - 0.055, z + 0.05), 0.012, h.mat('#5a2f18', 0.8, 0.5))
    # A trodden step and a mat in rags; the rose the bulb hangs from.
    h.box(X, y - 0.13, 0.0, 1.25, 0.3, 0.03, h.mat('#5d554a', 0.95), 0.012)
    v = [(X - 0.42 + 0.84 * i / 40, y - (0.32 if j else 0.7 + r.uniform(-0.05, 0.04)), 0.012) for i in range(41) for j in (0, 1)]
    me = bpy.data.meshes.new('mat')
    me.from_pydata(v, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(40)])
    o = bpy.data.objects.new('mat', me)
    bpy.context.collection.objects.link(o)
    h.keep(o, h.mat('#33291b', 1))
    h.rod((X, BULB[1], 2.6), (X, BULB[1], 2.565), 0.05, h.mat('#2a2019', 0.5), 48)
    poster(-0.72, 1.98, 0.17, 0.07, 'LIVE', '#c9862e', '#1c0f0a', y)
    poster(-0.5, 1.72, 0.15, -0.1, 'SKAT', '#d8cba6', '#7a1712', y)
    poster(1.07, 1.75, 0.14, 0.06, 'DISCO', '#3a1c5a', '#e85ab0', y)
    # An ashtray on the wall that has seen better days.
    tin = h.mat('#6d6a64', 0.5, 0.8)
    h.box(-0.36, y - 0.05, 1.02, 0.12, 0.09, 0.22, tin, 0.012)
    h.box(-0.36, y - 0.1, 1.1, 0.1, 0.01, 0.03, h.mat('#0c0a09', 1), 0)
    h.GROUP.clear()
    # Crates with empties, one on the other.
    for i, (cz, a, col) in enumerate(((0.0, 4, '#8a2014'), (0.3, -7, '#a8761c'))):
        m = h.mat(col, 0.6)
        for dx, dy, bw, bd in ((0, -0.145, 0.4, 0.02), (0, 0.145, 0.4, 0.02), (-0.2, 0, 0.02, 0.3), (0.2, 0, 0.02, 0.3)):
            for z in (0.045, 0.14, 0.25):
                h.box(dx, dy, cz + z, bw, bd, 0.06 if z != 0.14 else 0.035, m, 0.004)
        for bx in range(4):
            for by in range(3):
                if (bx * 5 + by * 3 + i) % 5 == 0:
                    continue
                g = h.mat(('#3a1f0c', '#17401f')[(bx + i) % 2], 0.08, coat=1)
                px, py = -0.14 + bx * 0.093, -0.09 + by * 0.09
                h.rod((px, py, cz + 0.02), (px, py, cz + 0.2), 0.033, g)
                h.rod((px, py, cz + 0.2), (px, py, cz + 0.31), 0.013, g)
        h.place(None, -0.7, y - 0.3, a)
    for bx, by, a in ((-0.35, y - 0.42, 30), (0.95, y - 0.3, 100), (-0.15, y - 1.25, 160)):
        g = h.mat('#3a1f0c', 0.08, coat=1)
        h.rod((0, 0, 0.034), (0.18, 0, 0.034), 0.034, g)
        h.rod((0.18, 0, 0.034), (0.28, 0, 0.034), 0.013, g)
        h.place(None, bx, by, a)
    # Cigarette ends, caps, bits of glass, weeds.
    for _ in range(70):
        a, b = r.uniform(-1.3, 1.3), y - r.uniform(0.08, 1.9)
        kind = r.random()
        if kind < 0.55:
            h.rod((0, 0, 0.006), (0.03, 0, 0.006), 0.005, h.mat(r.choice(['#e8e0cc', '#c98a4a']), 0.9), 10)
        elif kind < 0.8:
            h.rod((0, 0, 0.002), (0, 0, 0.008), 0.014, h.mat(r.choice(['#c9a53a', '#b8bcc0', '#a02a1c']), 0.35, 0.8), 14)
        else:
            s = r.uniform(0.01, 0.028)
            h.sheet([(-s, -s, 0.004), (s, -s * 0.6, 0.008), (s * 0.3, s, 0.004), (-s * 0.7, s * 0.4, 0.01)], h.mat('#1f5a30', 0.05, coat=1))
        h.place(None, a, b, r.uniform(0, 360))
    vs, fs = [], []
    for _ in range(46):
        a = r.choice([r.uniform(-1.3, X - DW / 2 - 0.15), r.uniform(X + DW / 2 + 0.15, 1.4)])
        for _ in range(9):
            t, l, i = r.uniform(0, 6.3), r.uniform(0.04, 0.15), len(vs)
            b = a + r.uniform(-0.03, 0.03)
            vs += [(b - 0.004, y - 0.03, 0), (b + 0.004, y - 0.03, 0), (b + math.cos(t) * l * 0.5, y - 0.03 - abs(math.sin(t)) * l * 0.5, l)]
            fs.append((i, i + 1, i + 2))
    me = bpy.data.meshes.new('weeds')
    me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new('weeds', me)
    bpy.context.collection.objects.link(o)
    h.keep(o, h.mat('#4f5a26', 0.85))
    h.place(None, 0, 0)
    h.light('AREA', (-1.6, -4.6, 2.3), (0.2, y, 1.0), 2.4, 150, (1, 0.96, 0.9), h.DAY)
    h.light('AREA', (1.4, -4.4, 2.4), (0.2, y, 1.0), 1.8, 70, (1, 0.94, 0.86), h.DAY)
    h.light('AREA', (-0.4, -4.6, 2.2), (0.2, y, 1.0), 2.0, 26, (1, 0.6, 0.32), FILL)
    h.light('POINT', BULB, (X, y, 0), 0.035, 32, (1, 0.62, 0.3), h.LAMPS)


h.stage()
build()
for n, p in (('leaf', (X - DW / 2, WALL - 0.02, DH)), ('leaf end', (X + DW / 2, WALL - 0.02, 0.015)), ('handle', (X + 0.415, WALL - 0.02, 1.04)), ('rose', (X, BULB[1], 2.565)), ('bulb', BULB)):
    print(n, h.seen(h.Vector(p)), flush=True)
bulb = h.LAMPS[:]
h.LAMPS[:] = bulb + FILL
day = h.render('day')
for o in bulb:
    o.hide_render = True
h.LAMPS[:] = FILL
fill = h.render('lamps')
for o in FILL[1:]:
    o.hide_render = True
FILL[0].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
h.LAMPS[:] = bulb
glow = h.render('lamps')
warm = lambda *c: np.array(c, np.float32)
# Marco, 2026-12-30: "dunkler und nebliger … so eine alte Glühbirne die runter
# hängt vom Eingang und flackert". So it is dim there even by day, and what the
# bulb gives lies over it as a picture of its own (blend mode screen).
shots = {
    'day': day * warm(0.4, 0.4, 0.42) + fill * 0.3,
    'morning': day * warm(0.33, 0.3, 0.27) + fill * 0.35,
    'evening': day * warm(0.1, 0.08, 0.07) + fill * 0.42,
    'night': day * warm(0.02, 0.028, 0.045) + fill * 0.3,
}
for n, a in shots.items():
    h.develop(a, n)
h.develop(shots['evening'] + glow, 'on')
off, on = (np.asarray(Image.open(h.OUT / f'{n}.webp').convert('RGB'), np.float32) / 255 for n in ('evening', 'on'))
(h.OUT / 'on.webp').unlink()
g = np.clip(1 - (1 - on) / np.maximum(1 - off, 0.02), 0, 1)
Image.fromarray((g * 255 + 0.5).astype('uint8')).save(h.OUT / 'licht.webp', quality=84, method=6)
