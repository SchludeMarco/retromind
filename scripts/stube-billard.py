"""The back room of the corner pub with the pool table (components/HobbyRoom.tsx).

Marco, 2026-12-28, whose sign on the door promises it: "Billard sollte dann
natürlich auch drin sein". It joins the pub on the right, with the green lamp
of the sign over the table.

  python3 scripts/stube-billard.py OUT_DIR [samples] [scale]

Writes OUT_DIR/{morning,day,evening,night}.webp (1000 x 1536).
"""
import importlib.util
import math
import random
from pathlib import Path

import bpy
import numpy as np
from PIL import Image, ImageDraw

spec = importlib.util.spec_from_file_location('hobby', Path(__file__).with_name('stube-hobby.py'))
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
h.W = 1000
Y = -1.5  # middle of the table
TOP = 0.8
COLORS = ['#f2c021', '#1f4fc4', '#d3231d', '#5b2a86', '#e8701a', '#146b3a', '#7d1620', '#111114']


def ball_picture(n):
    c = COLORS[(n - 1) % 8]
    im = Image.new('RGB', (256, 128), c if n <= 8 else '#f6efdc')
    d = ImageDraw.Draw(im)
    if n > 8:
        d.rectangle([0, 34, 256, 94], fill=c)
    for x in (64, 192):
        d.ellipse([x - 17, 47, x + 17, 81], fill='#f6efdc')
        d.text((x, 64), str(n), font=h.font('epilogue', 900, 22), fill='#111', anchor='mm')
    return im


def table():
    wood = h.mat('#4a2410', 0.3, coat=0.6, wood=True)
    brass = h.mat('#b88f3e', 0.25, 1)
    black = h.mat('#070605', 0.9)
    cloth = h.tint(Image.new('RGB', (1000, 1800), '#15703f'), '#0a3f22', 0.45 * h.blotches(1000, 1800, 260, 3))
    d = ImageDraw.Draw(cloth)
    d.line([(0, 1350), (1000, 1350)], fill='#5f9c78', width=4)
    d.ellipse([492, 442, 508, 458], fill='#5f9c78')
    w, l = 1.3, 2.05
    a, b = Y - l / 2, Y + l / 2
    h.box(0, Y, TOP - 0.13, w - 0.06, l - 0.06, 0.22, wood, 0.012)
    for x in (-w / 2 + 0.14, w / 2 - 0.14):
        for y in (a + 0.16, b - 0.16):
            h.box(x, y, 0.29, 0.15, 0.15, 0.58, wood, 0.02)
            h.box(x, y, 0.03, 0.19, 0.19, 0.06, wood, 0.012)
    h.sheet([(-w / 2 + 0.08, a + 0.08, TOP), (w / 2 - 0.08, a + 0.08, TOP), (w / 2 - 0.08, b - 0.08, TOP), (-w / 2 + 0.08, b - 0.08, TOP)], h.mat(image=cloth, rough=0.95))
    rubber = h.mat('#0f5a31', 0.9)
    for s in (-1, 1):
        h.box(s * (w / 2 - 0.045), Y, TOP + 0.012, 0.1, l + 0.01, 0.065, wood, 0.014)
        h.box(0, Y + s * (l / 2 - 0.045), TOP + 0.012, w + 0.01, 0.1, 0.065, wood, 0.014)
        h.box(s * (w / 2 - 0.108), Y, TOP + 0.014, 0.034, l - 0.24, 0.04, rubber, 0.01)
        h.box(0, Y + s * (l / 2 - 0.108), TOP + 0.014, w - 0.24, 0.034, 0.04, rubber, 0.01)
    for x in (-w / 2 + 0.1, w / 2 - 0.1):
        for y in (a + 0.1, Y, b - 0.1):
            h.rod((x, y, TOP + 0.02), (x, y, TOP + 0.047), 0.062, black, 40)
            bpy.ops.mesh.primitive_torus_add(major_radius=0.064, minor_radius=0.007, major_segments=40, location=(x, y, TOP + 0.047))
            h.keep(bpy.context.object, brass, smooth=True)
    for s in (-1, 1):
        for k in (-0.3, 0, 0.3):
            h.rod((k, Y + s * (l / 2 - 0.045), TOP + 0.044), (k, Y + s * (l / 2 - 0.045), TOP + 0.047), 0.009, h.mat('#e8dcc0', 0.4))
    # A game somebody has just left.
    random.seed(6)
    r = 0.032
    for n, x, y in ((1, -0.2, -1.25), (11, 0.12, -1.05), (3, 0.33, -1.42), (8, 0.02, -1.33), (14, -0.36, -1.62), (6, -0.08, -0.85), (10, 0.26, -1.8), (4, -0.27, -0.95), (0, 0.06, -2.05)):
        m = h.mat('#fbf5e4', 0.12, coat=0.9) if n == 0 else h.mat(image=ball_picture(n), rough=0.12, coat=0.9)
        o = h.ball(x, y, TOP + r, r, m)
        o.rotation_euler = (math.pi / 2 + random.uniform(-0.5, 0.5), random.uniform(-0.4, 0.4), random.uniform(-0.5, 0.5))
    # A cue across the near corner, chalk on the rail.
    cue((-0.52, -2.72, TOP + 0.09), (0.02, -2.15, TOP + 0.045))
    h.box(0.24, a + 0.045, TOP + 0.058, 0.026, 0.026, 0.026, h.mat('#2a62b8', 0.9), 0.002)
    h.place('tisch', 0, 0)


def cue(a, b):
    m = [a[i] + (b[i] - a[i]) * 0.32 for i in range(3)]
    t = [a[i] + (b[i] - a[i]) * 0.985 for i in range(3)]
    h.rod(a, m, 0.0145, h.mat('#4a1410', 0.25, coat=0.7))
    h.rod(m, t, 0.0095, h.mat('#d9ad6c', 0.35, coat=0.5))
    h.rod(t, b, 0.0095, h.mat('#eadfce', 0.6))


def room():
    # Wallpaper, panel, floor and ceiling go on as in the pub.
    h.sheet([(-6, 0, 0), (6, 0, 0), (6, 0, 2.6), (-6, 0, 2.6)], h.mat(image=h.wallpaper(), rough=0.8))
    h.sheet([(-4, -0.037, 0), (4, -0.037, 0), (4, -0.037, 1.0), (-4, -0.037, 1.0)], h.mat(image=h.planks('#2c180c', '#573319', 40, 2048, 512), rough=0.38, coat=0.35))
    dark = h.mat('#3a2010', 0.4, coat=0.3, wood=True)
    h.box(0, -0.04, 1.02, 12, 0.07, 0.05, dark)
    h.box(0, -0.045, 0.05, 12, 0.03, 0.1, dark)
    h.sheet([(-6, -9, 0), (6, -9, 0), (6, 0, 0), (-6, 0, 0)], h.mat(image=h.worn_floor(), rough=0.42, coat=0.12))
    top = h.tint(Image.new('RGB', (2048, 1536), '#a88a58'), '#3b250f', 0.25 + 0.6 * h.blotches(2048, 1536, 420, 8))
    h.sheet([(-6, 0, 2.6), (6, 0, 2.6), (6, -9, 2.6), (-6, -9, 2.6)], h.mat(image=top, rough=0.9))
    # The passage from the bar.
    h.box(-1.0, -1.6, 1.3, 0.14, 0.16, 2.6, dark, 0.01)
    # Cues on the wall.
    h.box(-0.92, -0.03, 1.78, 0.62, 0.05, 0.07, dark, 0.01)
    h.box(-0.92, -0.05, 1.14, 0.62, 0.09, 0.05, dark, 0.01)
    for i in range(5):
        if i != 3:
            cue((-1.14 + i * 0.11, -0.075, 1.16), (-1.14 + i * 0.11, -0.065, 2.2 - 0.02 * i))
    # A slate with the score of the evening.
    im = Image.new('RGB', (560, 640), '#1d2422')
    im = h.tint(im, '#59625e', 0.35 * h.blotches(560, 640, 120, 4))
    d = ImageDraw.Draw(im)
    f = h.font('baloo-2', 700, 70)
    d.text((150, 70), 'Gast', font=f, fill='#e9e6da', anchor='mm')
    d.text((420, 70), 'Wirt', font=f, fill='#e9e6da', anchor='mm')
    d.line([(30, 122), (530, 122)], fill='#e9e6da', width=5)
    d.line([(285, 30), (285, 600)], fill='#e9e6da', width=5)
    for x0, rows in ((60, (5, 5, 2)), (325, (5, 3))):
        for r, n in enumerate(rows):
            for k in range(min(4, n)):
                d.line([(x0 + k * 40, 160 + r * 145), (x0 + 6 + k * 40, 260 + r * 145)], fill='#e9e6da', width=8)
            if n == 5:
                d.line([(x0 - 16, 246 + r * 145), (x0 + 150, 172 + r * 145)], fill='#e9e6da', width=8)
    h.box(0.86, -0.025, 1.78, 0.6, 0.04, 0.68, dark, 0.01)
    h.sheet([(0.59, -0.048, 1.47), (1.13, -0.048, 1.47), (1.13, -0.048, 2.09), (0.59, -0.048, 2.09)], h.mat(image=im, rough=0.9))
    h.place(None, 0, 0)
    # A small shelf with a beer and an ashtray for those who wait.
    h.box(0.86, -0.12, 1.2, 0.6, 0.22, 0.035, dark, 0.006)
    h.ashtray(0.76, -0.13, 1.218, 3, 0.08)
    h.beer(1.0, -0.13, 1.218, True)
    h.place(None, 0, 0)


def lamp():
    """The green one of the sign, low over the table."""
    z = 1.98
    brass = h.mat('#a98236', 0.3, 1)
    for i in range(9):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.02, minor_radius=0.005, major_segments=16, location=(0, Y, 2.58 - i * 0.034), rotation=(math.pi / 2, 0, (i % 2) * math.pi / 2))
        h.keep(bpy.context.object, brass, smooth=True)
    h.rod((0, Y, z + 0.23), (0, Y, z + 0.32), 0.035, brass)
    green = h.mat('#17713f', 0.16, coat=1)
    inside = h.mat('#6e5c36', 0.8)
    p = [(0.345 * math.sin(t), z + 0.24 * math.cos(t) - 0.0) for t in np.linspace(0.1, math.pi / 2, 14)]
    for rr, m in ((1, green), (0.965, inside)):
        v, f = [], []
        for x, q in p:
            for k in range(72):
                a = k / 72 * 2 * math.pi
                v.append((x * rr * math.cos(a), Y + x * rr * math.sin(a), z + (q - z) * rr))
        for i in range(len(p) - 1):
            for k in range(72):
                f.append((i * 72 + k, i * 72 + (k + 1) % 72, (i + 1) * 72 + (k + 1) % 72, (i + 1) * 72 + k))
        me = bpy.data.meshes.new('dome')
        me.from_pydata(v, [], f)
        o = bpy.data.objects.new('dome', me)
        bpy.context.collection.objects.link(o)
        h.keep(o, m, smooth=True)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.345, minor_radius=0.007, major_segments=72, location=(0, Y, z))
    h.keep(bpy.context.object, brass, smooth=True)
    o = h.ball(0, Y, z + 0.035, 0.055, h.glowing('#ffd38a', 7))
    o.visible_shadow = False
    h.place('lampe', 0, 0)
    h.light('SPOT', (-0.9, Y - 1.9, 2.5), (0, Y, z + 0.12), 0.1, 60, (1, 0.8, 0.55), h.LAMPS)
    h.LAMPS[-1].data.spot_size = math.radians(24)
    h.light('POINT', (0, Y, z + 0.02), (0, Y, 0), 0.05, 95, (1, 0.7, 0.4), h.LAMPS)


h.stage()
room()
table()
lamp()
h.light('AREA', (-1.4, -4.6, 2.3), (0.2, -0.8, 0.9), 2.4, 150, (1, 0.96, 0.9), h.DAY)
h.light('AREA', (-1.9, -2.4, 2.2), (0, -1, 1), 0.8, 16, (1, 0.6, 0.28), h.LAMPS)
print(h.BOXES, flush=True)
day, lamps = h.render('day'), h.render('lamps')
warm = lambda *c: np.array(c, np.float32)
hh, ww = lamps.shape[:2]
y, x = np.mgrid[0:hh, 0:ww].astype(np.float32) * (h.W / ww)
haze = (0.05 * np.exp(-np.hypot((x - 500) * 1.1, (y - 560) * 0.8) / 280) + 0.012)[..., None] * warm(1, 0.72, 0.4)
edge = (1 - 0.3 * np.clip(np.hypot((x - 500) / 800, (y - 720) / 1050) - 0.45, 0, 1))[..., None]
for name, a, b in (('day', warm(0.36, 0.33, 0.29), 0.9), ('morning', warm(0.27, 0.25, 0.24), 0.9), ('evening', warm(0.06, 0.052, 0.05), 1.05), ('night', warm(0.015, 0.017, 0.024), 0.86)):
    h.develop((day * a + lamps * b + haze * b) * edge, name)
