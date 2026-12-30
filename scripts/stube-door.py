"""The door between the Stube and the corner pub (components/PubDoor.tsx).

Marco, 2026-12-28: "Um in den Hobbyraum zu kommen muss man erst durch eine
Tür". The sign on it is his own picture and is hung there by the app, a little
crooked; the door leaf is cut out of these pictures and swings.

  python3 scripts/stube-door.py OUT_DIR [samples] [scale]

Writes OUT_DIR/{morning,day,evening,night}.webp (820 x 1536), with the bulb out,
and OUT_DIR/licht.webp, the light of the bulb alone.
"""
import importlib.util
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

spec = importlib.util.spec_from_file_location('hobby', Path(__file__).with_name('stube-hobby.py'))
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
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
    mask = np.clip((n - 0.3 - worn) * 11, 0, 1)[..., None]
    a = np.asarray(im, np.float32) * (1 - mask) + np.asarray(paint, np.float32) * mask
    im = Image.fromarray(a.astype('uint8'))
    d = ImageDraw.Draw(im)
    for i in range(1, 6):
        d.line([(i * w // 6, 0), (i * w // 6, hh)], fill='#0b130f', width=5)
    return im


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
    return im


def build():
    y = WALL
    wall = h.tint(Image.new('RGB', (1400, 1300), '#c9b48c'), '#7d6238', 0.15 + 0.5 * h.blotches(1400, 1300, 300, 4))
    h.sheet([(-3, y, 0), (3, y, 0), (3, y, 2.6), (-3, y, 2.6)], h.mat(image=wall, rough=0.9))
    dark = h.mat('#3a2010', 0.4, coat=0.3, wood=True)
    for a, b in ((-3, X - DW / 2 - 0.1), (X + DW / 2 + 0.1, 3)):
        h.sheet([(a, y - 0.012, 0), (b, y - 0.012, 0), (b, y - 0.012, 0.98), (a, y - 0.012, 0.98)], h.mat(image=h.planks('#3a2010', '#6b4020', 24, 2048, 512), rough=0.4, coat=0.3))
        h.box((a + b) / 2, y - 0.025, 1.0, b - a, 0.05, 0.05, dark)
        h.box((a + b) / 2, y - 0.02, 0.05, b - a, 0.035, 0.1, dark)
    h.sheet([(-4, -9, 0), (4, -9, 0), (4, y, 0), (-4, y, 0)], h.mat(image=h.planks('#8a5a34', '#b98352', 44, 4096, 2048, True), rough=0.35, coat=0.2))
    h.sheet([(-4, y, 2.6), (4, y, 2.6), (4, -9, 2.6), (-4, -9, 2.6)], h.mat('#e6d8c2', 0.9))
    # The edge of the Stube's wall.
    h.box(-1.075, y - 0.55, 1.3, 0.06, 1.1, 2.6, h.mat('#cbb692', 0.85), 0.004)
    # Frame, leaf, its window, brass.
    for x in (X - DW / 2 - 0.05, X + DW / 2 + 0.05):
        h.box(x, y - 0.03, DH / 2, 0.1, 0.08, DH, dark, 0.012)
    h.box(X, y - 0.03, DH + 0.05, DW + 0.2, 0.08, 0.1, dark, 0.012)
    z0 = 0.015
    h.sheet([(X - DW / 2, y - 0.02, z0), (X + DW / 2, y - 0.02, z0), (X + DW / 2, y - 0.02, DH), (X - DW / 2, y - 0.02, DH)], h.mat(image=leaf(), rough=0.5, coat=0.15))
    paint = h.mat('#1c3427', 0.5, coat=0.15)
    for z in (1.955, 1.665):
        h.box(X, y - 0.03, z, 0.78, 0.03, 0.035, paint, 0.006)
    for x in (X - 0.375, X + 0.375):
        h.box(x, y - 0.03, 1.81, 0.035, 0.03, 0.32, paint, 0.006)
    glass = h.mat(image=window(), rough=0.45, glow=0.85)
    FILL.append(glass)
    h.sheet([(X - 0.36, y - 0.026, 1.68), (X + 0.36, y - 0.026, 1.68), (X + 0.36, y - 0.026, 1.94), (X - 0.36, y - 0.026, 1.94)], glass)
    brass = h.mat('#b88f3e', 0.24, 1)
    h.box(X, y - 0.026, 0.15, 0.86, 0.012, 0.2, brass, 0.004)
    h.box(X + 0.415, y - 0.03, 1.0, 0.05, 0.02, 0.24, brass, 0.006)  # plate; the handle is the app's
    h.rod((X + 0.415, y - 0.04, 0.93), (X + 0.415, y - 0.044, 0.93), 0.009, h.mat('#0a0705', 0.8))
    for z in (0.35, 1.05, 1.75):
        h.rod((X - DW / 2 - 0.004, y - 0.055, z - 0.05), (X - DW / 2 - 0.004, y - 0.055, z + 0.05), 0.012, brass)
    # Doormat, the rose the bulb hangs from, a hook with an old cap and an umbrella.
    h.box(X, y - 0.36, 0.012, 0.86, 0.46, 0.022, h.mat('#5b4a30', 1), 0.004)
    import bpy
    h.rod((X, BULB[1], 2.6), (X, BULB[1], 2.565), 0.05, h.mat('#2a2019', 0.5), 48)
    x = -0.66
    h.box(x, y - 0.02, 1.62, 0.42, 0.03, 0.09, dark, 0.008)
    for q in (-0.13, 0.13):
        h.rod((x + q, y - 0.03, 1.62), (x + q, y - 0.1, 1.64), 0.009, brass)
        h.ball(x + q, y - 0.1, 1.64, 0.014, brass)
    felt = h.mat('#5c564c', 0.95)
    h.ball(x - 0.13, y - 0.1, 1.6, 0.12, felt, (1, 0.5, 0.62))
    h.ball(x - 0.13, y - 0.17, 1.55, 0.1, felt, (0.95, 0.6, 0.12))
    red = h.mat('#7d1f1a', 0.7)
    bpy.ops.mesh.primitive_cone_add(radius1=0.012, radius2=0.04, depth=0.52, location=(x + 0.13, y - 0.08, 1.2), vertices=10)
    h.keep(bpy.context.object, red)
    h.rod((x + 0.13, y - 0.08, 0.86), (x + 0.13, y - 0.08, 0.95), 0.005, brass)
    h.rod((x + 0.13, y - 0.08, 1.45), (x + 0.13, y - 0.08, 1.58), 0.009, dark)
    a = [(x + 0.13 + 0.03 - 0.03 * math.cos(t), y - 0.08, 1.58 + 0.05 * math.sin(t)) for t in np.linspace(0, math.pi, 9)]
    for p, q in zip(a, a[1:]):
        h.rod(p, q, 0.009, dark)
    h.place(None, 0, 0)
    h.light('AREA', (-1.6, -4.6, 2.3), (0.2, y, 1.0), 2.4, 150, (1, 0.96, 0.9), h.DAY)
    h.light('AREA', (1.4, -4.4, 2.4), (0.2, y, 1.0), 1.8, 70, (1, 0.94, 0.86), h.DAY)
    h.light('AREA', (-0.4, -4.6, 2.2), (0.2, y, 1.0), 2.0, 26, (1, 0.72, 0.45), FILL)
    h.light('POINT', BULB, (X, y, 0), 0.035, 13, (1, 0.62, 0.3), h.LAMPS)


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
# hängt vom Eingang und flackert". So the hall is dim even by day, and what the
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
