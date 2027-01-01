"""Two rooms that open into the depth, for more space (components/Annexes.tsx).

Marco, 2026-12-31: "Die Stube in RetroMind kommt mir wirklich ziemlich eingeengt
vor … Vor allem sollte das viel weitläufiger sein, zumal der extra s Kneiple
Bereich ebenfalls zu winzig erscheint". So the Stube goes on into a room with an
open fire (kamin), and the pub has a taproom between the bar and the pool table
(gaststube). Their back walls stand metres behind those of the other rooms.

And the end of the house, right of the fire (diele), with the front door one has to
open to get out onto the street (Marco, 2026-12-31: "Rechts am Kaminzimmer sollte
eine Tür sein, die man öffnen muss, um nach draußen zu kommen"). Since 2027-01-01 the
door is in the side wall ("Der Ausgang sollte seitlich sein"), and the eye stands
further left, where it stands for the room with the fire.

  python3 scripts/stube-weite.py kamin|gaststube|diele OUT_DIR [samples] [scale]

Writes OUT_DIR/{morning,day,evening,night}.webp (1400, 1800 or 900 x 1536).
"""
import importlib.util
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

WHICH = sys.argv.pop(1)
spec = importlib.util.spec_from_file_location('hobby', Path(__file__).with_name('stube-hobby.py'))
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
h.W = {'kamin': 1400, 'gaststube': 1800, 'diele': 900}[WHICH]
HALF = h.W / 2 / h.PXM  # half the opening, in metres at the front wall
D = {'kamin': 2.6, 'gaststube': 3.0, 'diele': 2.4}[WHICH]  # how far behind it the back wall is
Z = 2.6


def shell(wall, panel, floor, ceiling, dark, high):
    """Floor, ceiling, back wall and the two side walls, with a panel all round."""
    x = HALF - 0.12
    h.sheet([(-9, -5, 0), (9, -5, 0), (9, D, 0), (-9, D, 0)], floor)
    h.sheet([(-9, D, Z), (9, D, Z), (9, -5, Z), (-9, -5, Z)], ceiling)
    for a, b in (((-x, D), (x, D)), ((-x, 0), (-x, D)), ((x, D), (x, 0))):
        h.sheet([(*a, 0), (*b, 0), (*b, Z), (*a, Z)], wall)
    e = 0.02
    for a, b in (((-x, D - e), (x, D - e)), ((-x + e, 0), (-x + e, D)), ((x - e, D), (x - e, 0))):
        h.sheet([(*a, 0), (*b, 0), (*b, high), (*a, high)], panel)
    h.box(0, D - 0.04, high, 2 * x, 0.06, 0.05, dark)
    h.box(0, D - 0.04, 0.05, 2 * x, 0.04, 0.1, dark)
    for s in (-1, 1):
        h.box(s * (x - 0.03), D / 2, high, 0.06, D, 0.05, dark)
        h.box(s * (x - 0.03), D / 2, 0.05, 0.04, D, 0.1, dark)
        # The posts one passes: they stand where the picture joins the next one.
        h.box(s * (HALF - 0.07), -0.05, Z / 2, 0.2, 0.22, Z, dark, 0.012)
    h.box(0, -0.05, Z - 0.1, 2 * HALF, 0.18, 0.2, dark, 0.012)
    for y in (D * 0.36, D * 0.72):
        h.box(0, y, Z - 0.07, 2 * x, 0.16, 0.14, dark, 0.012)
    h.place(None, 0, 0)


def night_street(w, hh, seed, pub):
    """Out of the window: dusk, trees or houses with lit windows, a moon or a street lamp."""
    rng = random.Random(seed)
    im = Image.new('RGB', (w, hh))
    d = ImageDraw.Draw(im)
    for y in range(hh):
        t = y / hh
        d.line([(0, y), (w, y)], fill=(int(10 + 40 * t), int(18 + 48 * t), int(46 + 62 * t)))
    if pub:
        x = -40
        while x < w:
            q, top = rng.randint(130, 210), rng.randint(int(hh * 0.2), int(hh * 0.45))
            d.polygon([(x, top), (x + q // 2, top - 90), (x + q, top)], fill=(16, 13, 20))
            d.rectangle([x, top, x + q, hh], fill=(22, 18, 26))
            for r in range(top + 30, hh - 60, 95):
                for c in range(x + 24, x + q - 40, 58):
                    d.rectangle([c, r, c + 30, r + 46], fill=(255, 196, 96) if rng.random() < 0.4 else (34, 32, 46))
            x += q
    else:
        d.ellipse([w * 0.62, hh * 0.1, w * 0.62 + 64, hh * 0.1 + 64], fill=(244, 240, 218))
        for _ in range(60):
            a, b = rng.randint(0, w), rng.randint(0, hh // 2)
            d.point([(a, b), (a + 1, b)], fill=(200, 210, 240))
        for _ in range(9):
            a, b = rng.randint(0, w), rng.randint(int(hh * 0.35), int(hh * 0.6))
            for k in range(9):
                q = 26 + k * 13
                d.polygon([(a, b + k * 38), (a - q, b + 90 + k * 38), (a + q, b + 90 + k * 38)], fill=(9, 17, 22))
        d.rectangle([0, hh * 0.86, w, hh], fill=(10, 18, 18))
    glow = im.filter(ImageFilter.GaussianBlur(9))
    return Image.blend(im.filter(ImageFilter.GaussianBlur(1.5)), glow, 0.4)


def window(x, z, w, hh, seed, frame, pub, bars=2):
    y = D - 0.03
    pic = h.mat(image=night_street(700, int(700 * hh / w), seed, pub), rough=0.12, glow=0.55, coat=1)
    h.sheet([(x - w / 2, y, z), (x + w / 2, y, z), (x + w / 2, y, z + hh), (x - w / 2, y, z + hh)], pic)
    for s in (-1, 1):
        h.box(x + s * w / 2, y - 0.03, z + hh / 2, 0.08, 0.08, hh + 0.08, frame, 0.008)
    for q in (z, z + hh):
        h.box(x, y - 0.03, q, w + 0.08, 0.08, 0.08, frame, 0.008)
    h.box(x, y - 0.07, z - 0.05, w + 0.24, 0.2, 0.04, frame, 0.008)
    for i in range(1, bars):
        h.box(x - w / 2 + i * w / bars, y - 0.02, z + hh / 2, 0.05, 0.05, hh, frame, 0.005)
    h.box(x, y - 0.02, z + hh * 0.68, w, 0.04, 0.04, frame, 0.005)
    h.place(None, 0, 0)
    return (x - w / 2, y, z + hh), (x + w / 2, y, z)


def curtain(x, z, w, hh, m):
    """Heavy folds."""
    n = 64
    v = [(x - w / 2 + w * i / n, D - 0.17 + 0.045 * math.sin(i * 0.95), q) for i in range(n + 1) for q in (z, z + hh)]
    me = bpy.data.meshes.new('c')
    me.from_pydata(v, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)])
    o = bpy.data.objects.new('c', me)
    bpy.context.collection.objects.link(o)
    h.keep(o, m, smooth=True)


def seat(w, m, legs, cushions, throw=None):
    """An armchair or a sofa, its front towards -y."""
    d = 0.86
    h.box(0, 0, 0.27, w, d, 0.24, m, 0.05)
    h.box(0, d / 2 - 0.1, 0.56, w, 0.24, 0.64, m, 0.09)
    for s in (-1, 1):
        h.box(s * (w / 2 - 0.09), -0.02, 0.42, 0.2, d, 0.46, m, 0.085)
        for y in (-d / 2 + 0.09, d / 2 - 0.09):
            h.rod((s * (w / 2 - 0.1), y, 0), (s * (w / 2 - 0.1), y, 0.16), 0.025, legs)
    q = (w - 0.36) / cushions
    for i in range(cushions):
        x = -w / 2 + 0.18 + q * (i + 0.5)
        h.box(x, -0.1, 0.44, q - 0.012, 0.66, 0.16, m, 0.055)
        o = h.box(x, 0.2, 0.68, q - 0.02, 0.17, 0.44, m, 0.07)
        o.rotation_euler = (-0.16, 0, 0)
    if throw:
        o = h.box(w / 2 - 0.46, 0.06, 0.63, 0.36, 0.13, 0.34, throw, 0.06)
        o.rotation_euler = (-0.35, 0.25, 0.1)


def kamin():
    cream = h.tint(Image.new('RGB', (2048, 1100), '#d9c6a2'), '#a98a5c', 0.1 + 0.35 * h.blotches(2048, 1100, 420, 4))
    dark = h.mat('#4a2812', 0.4, coat=0.3, wood=True)
    top = h.mat('#dccbb0', 0.9)
    shell(h.mat(image=cream, rough=0.9), h.mat(image=h.planks('#4a2a16', '#7a4a26', 30, 2048, 512), rough=0.5), h.mat(image=h.planks('#8a5a34', '#b98352', 90, 4096, 2048, True), rough=0.55), top, dark, 0.9)
    # The chimney breast, brick by brick, with the fire in it.
    y = D - 0.32
    bricks = Image.new('RGB', (1500, 2080), '#8b7c6a')
    d = ImageDraw.Draw(bricks)
    rng = random.Random(3)
    for r in range(33):
        for c in range(-1, 9):
            x0 = c * 180 + (90 if r % 2 else 0)
            t = rng.randint(-20, 20)
            d.rectangle([x0 + 5, r * 64 + 5, x0 + 174, r * 64 + 58], fill=(142 + t, 66 + t // 2, 44 + t // 3))
    bricks = h.tint(bricks, '#2a130b', 0.4 * h.blotches(1500, 2080, 120, 8))
    m = h.mat(image=bricks, rough=0.9)
    side = h.mat('#6e3422', 0.9)
    bw, ow, oh = 1.8, 1.0, 0.78
    f = y - 0.02
    # Round the opening: left, right, above.
    def face(x0, x1, z0, z1):
        o = h.sheet([(x0, f, z0), (x1, f, z0), (x1, f, z1), (x0, f, z1)], m)
        for lp, (u, w) in zip(o.data.uv_layers.active.data, ((x0, z0), (x1, z0), (x1, z1), (x0, z1))):
            lp.uv = ((u + bw / 2) / bw, w / Z)
    face(-bw / 2, -ow / 2, 0, Z); face(ow / 2, bw / 2, 0, Z); face(-ow / 2, ow / 2, 0.3 + oh, Z); face(-ow / 2, ow / 2, 0, 0.3)
    for s in (-1, 1):
        h.sheet([(s * bw / 2, f, 0), (s * bw / 2, D, 0), (s * bw / 2, D, Z), (s * bw / 2, f, Z)], side)
    soot = h.mat('#1a100b', 1)
    h.box(0, D - 0.01, 0.3 + oh / 2, ow, 0.02, oh, soot, 0)
    for s in (-1, 1):
        h.box(s * (ow / 2 + 0.01), (f + D) / 2, 0.3 + oh / 2, 0.02, D - f, oh, soot, 0)
    h.box(0, (f + D) / 2, 0.29, ow, D - f, 0.02, soot, 0)
    h.box(0, f - 0.12, 0.27, bw + 0.16, 0.3, 0.07, h.mat('#5b5149', 0.7), 0.012)
    h.box(0, f - 0.3, 0.02, bw + 0.3, 0.6, 0.04, h.mat('#5b5149', 0.7), 0.012)
    h.box(0, f - 0.09, 1.24, bw + 0.2, 0.26, 0.1, dark, 0.015)
    iron = h.mat('#14110f', 0.5, 0.8)
    for s in (-1, 1):
        h.rod((s * 0.32, f + 0.03, 0.31), (s * 0.32, f + 0.03, 0.5), 0.014, iron)
        h.ball(s * 0.32, f + 0.03, 0.51, 0.026, iron)
    h.rod((-0.4, f + 0.05, 0.37), (0.4, f + 0.05, 0.37), 0.012, iron)
    bark = h.mat('#3a2114', 0.95)
    ember = h.glowing('#ff5a14', 5)
    for a, b, r in (((-0.34, y + 0.1, 0.4), (0.33, y + 0.16, 0.41), 0.06), ((-0.3, y + 0.2, 0.41), (0.36, y + 0.12, 0.42), 0.055), ((-0.22, y + 0.1, 0.5), (0.25, y + 0.2, 0.52), 0.05)):
        h.rod(a, b, r, bark)
    for _ in range(34):
        h.ball(rng.uniform(-0.36, 0.36), y + rng.uniform(0.06, 0.24), rng.uniform(0.32, 0.36), rng.uniform(0.012, 0.03), ember)
    h.place(None, 0, 0)
    # On the mantelpiece: a clock, candles, old books.
    gold = h.mat('#c39a42', 0.25, 1)
    h.box(0, f - 0.09, 1.43, 0.3, 0.12, 0.28, dark, 0.03)
    h.rod((0, f - 0.15, 1.45), (0, f - 0.165, 1.45), 0.1, gold, 48)
    h.rod((0, f - 0.165, 1.45), (0, f - 0.168, 1.45), 0.088, h.mat('#f6efda', 0.4), 48)
    for dx, dz in ((0.0, 0.065), (0.04, 0.02)):
        h.rod((0, f - 0.171, 1.45), (dx, f - 0.171, 1.45 + dz), 0.004, iron)
    for x in (-0.72, -0.6, 0.72):
        t = {-0.72: 0.22, -0.6: 0.15, 0.72: 0.19}[x]
        h.rod((x, f - 0.09, 1.29), (x, f - 0.09, 1.31), 0.05, gold)
        h.rod((x, f - 0.09, 1.31), (x, f - 0.09, 1.31 + t), 0.024, h.mat('#efe3c4', 0.6))
        o = h.ball(x, f - 0.09, 1.335 + t, 0.012, h.glowing('#ffb84a', 22), (1, 1, 2.2)); o.visible_shadow = False
    for i, c in enumerate(('#7d1f1a', '#1f4e5a', '#c08a2a', '#3a4a2a')):
        h.box(0.4 + i * 0.045, f - 0.09, 1.39 + (i % 2) * 0.015, 0.038, 0.14, 0.2 + (i % 2) * 0.03, h.mat(c, 0.6), 0.004)
    h.place(None, 0, 0)
    # A picture in the light over the clock.
    pic = h.sunset(900, 560, '')
    h.box(0, f - 0.02, 1.98, 1.12, 0.04, 0.72, gold, 0.012)
    h.sheet([(-0.52, f - 0.045, 1.66), (0.52, f - 0.045, 1.66), (0.52, f - 0.045, 2.3), (-0.52, f - 0.045, 2.3)], h.mat(image=pic, rough=0.5, glow=0.12))
    # Tall windows left and right of it, with curtains.
    white = h.mat('#e9dfcb', 0.5)
    velvet = h.mat('#7a1f22', 0.9)
    for s in (-1, 1):
        window(s * 1.52, 0.55, 0.78, 1.65, 5 + s, white, False)
        for q in (-1, 1):
            curtain(s * 1.52 + q * 0.47, 0.06, 0.26, 2.27, velvet)
        h.rod((s * 1.52 - 0.64, D - 0.17, 2.36), (s * 1.52 + 0.64, D - 0.17, 2.36), 0.016, gold)
    h.place(None, 0, 0)
    # A carpet, a sofa on the left, an armchair on the right, a low table between them.
    n = h.blotches(1400, 1000, 50, 2)
    rug = Image.new('RGB', (1400, 1000), '#7d2320')
    d = ImageDraw.Draw(rug)
    for q, c in ((30, '#d8b06a'), (52, '#2a3550'), (110, '#d8b06a'), (122, '#7d2320')):
        d.rectangle([q, q, 1399 - q, 999 - q], fill=c)
    for i in range(6):
        for j in range(4):
            cx, cy = 230 + i * 188, 215 + j * 190
            for r, c in ((78, '#d8b06a'), (64, '#2a3550'), (38, '#c8553a'), (16, '#ead9b0')):
                d.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=c)
    rug = h.tint(rug, '#241010', 0.4 * n)
    h.sheet([(-1.35, -0.75, 0.012), (1.35, -0.75, 0.012), (1.35, 1.45, 0.012), (-1.35, 1.45, 0.012)], h.mat(image=rug, rough=1))
    h.place(None, 0, 0)
    cord = h.mat('#6b4a1f', 0.95)
    seat(1.75, cord, dark, 3, h.mat('#d0702a', 0.95)); h.place(None, -1.42, 0.62, 78)
    seat(0.95, h.mat('#274b43', 0.95), dark, 1, h.mat('#d8b06a', 0.95)); h.place(None, 1.3, 0.42, -52)
    h.box(0, 0, 0.4, 0.92, 0.56, 0.05, dark, 0.012)
    for x in (-0.4, 0.4):
        for y0 in (-0.22, 0.22):
            h.rod((x, y0, 0), (x * 0.95, y0 * 0.95, 0.38), 0.022, dark)
    for i, c in enumerate(('#c23b2a', '#2a62b8', '#e9d9a8')):
        o = h.box(-0.22 + 0.01 * i, 0.03, 0.437 + i * 0.024, 0.27, 0.2, 0.022, h.mat(c, 0.7), 0.003)
        o.rotation_euler = (0, 0, 0.1 * i - 0.1)
    cup = h.mat('#fbf7ee', 0.2, coat=0.6)
    for x in (0.14, 0.32):
        h.rod((x, -0.05, 0.425), (x, -0.05, 0.43), 0.06, cup, 40)
        h.rod((x, -0.05, 0.43), (x, -0.05, 0.49), 0.034, cup, 40)
    h.place(None, -0.02, 0.18)
    # A floor lamp by the armchair, a big plant by the window.
    h.rod((0, 0, 0), (0, 0, 0.03), 0.15, gold, 48)
    h.rod((0, 0, 0.03), (0, 0, 1.5), 0.014, gold)
    bpy.ops.mesh.primitive_cone_add(radius1=0.27, radius2=0.17, depth=0.32, location=(0, 0, 1.62), vertices=64, end_fill_type='NOTHING')
    o = h.keep(bpy.context.object, h.mat('#ffce8a', 0.8, glow=1.5), smooth=True)
    o.visible_shadow = False
    h.LAMPS.append(o.data.materials[0])
    h.place(None, 1.8, 1.35)
    h.light('POINT', (1.8, 1.35, 1.62), (1.8, 1.35, 0), 0.1, 42, (1, 0.68, 0.38), h.LAMPS)
    pot = h.mat('#b5652f', 0.7)
    bpy.ops.mesh.primitive_cone_add(radius1=0.15, radius2=0.21, depth=0.36, location=(0, 0, 0.18), vertices=48)
    h.keep(bpy.context.object, pot, smooth=True)
    for i in range(26):
        a, l = i * 2.4, 0.5 + 0.5 * rng.random()
        p = [(math.cos(a) * l * 0.62 * t, math.sin(a) * l * 0.62 * t, 0.36 + l * 1.25 * (t - 0.42 * t * t)) for t in np.linspace(0, 1, 9)]
        v, fc = [], []
        for k, (px, py, pz) in enumerate(p):
            q = 0.055 * math.sin(math.pi * min(1, 0.12 + k / 8 * 0.88))
            v += [(px - math.sin(a) * q, py + math.cos(a) * q, pz), (px + math.sin(a) * q, py - math.cos(a) * q, pz)]
            if k:
                fc.append((2 * k - 2, 2 * k - 1, 2 * k + 1, 2 * k))
        me = bpy.data.meshes.new('leaf'); me.from_pydata(v, [], fc)
        o = bpy.data.objects.new('leaf', me); bpy.context.collection.objects.link(o)
        h.keep(o, h.mat(('#2f6b35', '#3d7f3a', '#28582f')[i % 3], 0.5), smooth=True)
    h.place(None, -1.85, 1.95)
    # Its light: the fire's own, and a warm one from the ceiling.
    h.light('AREA', (0, f - 0.12, 0.62), (0, -1.5, 0.35), 0.6, 95, (1, 0.42, 0.14), h.LAMPS)
    h.light('POINT', (0, y + 0.12, 0.6), (0, 0, 0), 0.08, 9, (1, 0.45, 0.15), h.LAMPS)
    h.light('AREA', (0, 0.9, 2.45), (0, 0.9, 0), 1.6, 26, (1, 0.7, 0.42), h.LAMPS)
    h.light('AREA', (-1.0, -4.4, 2.3), (0, 1.5, 0.9), 2.4, 210, (1, 0.96, 0.9), h.DAY)
    h.light('AREA', (0, 1.0, 2.5), (0, 1.0, 0), 2.6, 90, (1, 0.95, 0.86), h.DAY)
    for n, p in (('fire', (-ow / 2, f, 0.3 + oh)), ('fire end', (ow / 2, f, 0.3)), ('lamp', (1.8, 1.35, 1.62))):
        print(n, [round(v) for v in h.seen(h.Vector(p))], flush=True)


def chair(m):
    for x in (-0.18, 0.18):
        h.rod((x, -0.18, 0), (x * 0.94, -0.16, 0.45), 0.019, m)
        h.rod((x * 1.05, 0.22, 0), (x * 0.94, 0.17, 0.46), 0.019, m)
        h.rod((x * 0.94, 0.17, 0.46), (x, 0.24, 0.92), 0.018, m)
    h.box(0, 0, 0.46, 0.43, 0.41, 0.035, m, 0.015)
    h.box(0, 0.235, 0.88, 0.42, 0.025, 0.13, m, 0.01)
    for x in (-0.09, 0, 0.09):
        h.rod((x, 0.18, 0.47), (x, 0.232, 0.83), 0.009, m)


def pub_table(x, y, m, chairs, glasses, seed, low=1.72):
    """A round table under its own lamp, with what the evening left on it."""
    h.rod((0, 0, 0), (0, 0, 0.03), 0.24, h.mat('#15110f', 0.4, 0.8), 48)
    h.rod((0, 0, 0.03), (0, 0, 0.72), 0.04, h.mat('#15110f', 0.4, 0.8))
    h.rod((0, 0, 0.72), (0, 0, 0.765), 0.43, m, 96)
    for gx, gy, full in glasses:
        h.beer(gx, gy, 0.766, full)
    h.ashtray(-0.1, -0.2, 0.766, seed, 0.075)
    h.rod((0.02, 0.06, 0.766), (0.02, 0.06, 0.78), 0.045, h.mat('#8f1a14', 0.4, coat=0.6), 40)
    h.rod((0.02, 0.06, 0.78), (0.02, 0.06, 0.86), 0.02, h.mat('#efe3c4', 0.6))
    o = h.ball(0.02, 0.06, 0.885, 0.011, h.glowing('#ffb84a', 24), (1, 1, 2.2)); o.visible_shadow = False
    h.place(None, x, y)
    for cx, cy, turn in chairs:
        chair(h.mat('#4a2712', 0.4, coat=0.4, wood=True)); h.place(None, x + cx, y + cy, turn)
    # The lamp: a small dome of enamel.
    h.rod((0, 0, Z), (0, 0, low + 0.18), 0.006, h.mat('#15100c', 0.8))
    bpy.ops.mesh.primitive_cone_add(radius1=0.23, radius2=0.05, depth=0.17, location=(0, 0, low + 0.09), vertices=64, end_fill_type='NOTHING')
    h.keep(bpy.context.object, h.mat('#8f2a1a', 0.25, coat=0.9), smooth=True)
    o = h.ball(0, 0, low + 0.03, 0.045, h.glowing('#ffcf88', 9)); o.visible_shadow = False
    h.place(None, x, y)
    h.light('POINT', (x, y, low + 0.01), (x, y, 0), 0.05, 34, (1, 0.64, 0.32), h.LAMPS)
    print('lamp', [round(v) for v in h.seen(h.Vector((x, y, low + 0.03)))], flush=True)


def gaststube():
    dark = h.mat('#3a2010', 0.4, coat=0.3, wood=True)
    top = h.tint(Image.new('RGB', (2048, 1536), '#a88a58'), '#3b250f', 0.25 + 0.6 * h.blotches(2048, 1536, 420, 8))
    shell(h.mat(image=h.wallpaper(), rough=0.8), h.mat(image=h.planks('#2c180c', '#573319', 34, 2048, 512), rough=0.5), h.mat(image=h.worn_floor(), rough=0.55), h.mat(image=top, rough=0.9), dark, 1.0)
    for i, x in enumerate((-1.45, 0.05)):
        print('window', [[round(v) for v in h.seen(h.Vector(p))] for p in window(x, 1.12, 1.2, 1.12, 11 + i, dark, True, 3)], flush=True)
    # A tiled stove in the corner, warm, with a bench round it.
    tile = h.mat('#1f5a43', 0.12, coat=1)
    joint = h.mat('#0f2d22', 0.6)
    sx, sy = 2.05, D - 0.5
    h.box(sx, sy, 0.98, 0.94, 0.8, 1.96, joint, 0.01)
    for r in range(8):
        for c in range(4):
            if r in (1, 2) and c in (1, 2):
                continue
            h.box(sx - 0.345 + c * 0.23, sy - 0.41, 0.17 + r * 0.23, 0.215, 0.03, 0.215, tile, 0.014)
            h.ball(sx - 0.345 + c * 0.23, sy - 0.424, 0.17 + r * 0.23, 0.065, tile, (1, 0.28, 1))
            h.box(sx - 0.475, sy - 0.29 + c * 0.2, 0.17 + r * 0.23, 0.03, 0.185, 0.215, tile, 0.014)
    h.box(sx, sy, 2.0, 1.02, 0.88, 0.08, tile, 0.02)
    h.box(sx, sy - 0.42, 0.515, 0.42, 0.02, 0.42, h.mat('#14110f', 0.5, 0.8), 0.01)
    door = h.glowing('#ff6a1c', 3.2)
    h.box(sx, sy - 0.434, 0.52, 0.3, 0.008, 0.27, door, 0)
    for q in (-0.09, -0.03, 0.03, 0.09):
        h.box(sx + q, sy - 0.442, 0.52, 0.014, 0.01, 0.29, h.mat('#0d0b0a', 0.5, 0.8), 0.003)
    h.box(sx - 0.02, sy - 0.62, 0.22, 1.05, 0.34, 0.04, dark, 0.01)
    h.place(None, 0, 0)
    print('stove', [round(v) for v in h.seen(h.Vector((sx, sy - 0.44, 0.52)))], flush=True)
    h.light('POINT', (sx, sy - 0.6, 0.5), (sx, 0, 0), 0.08, 12, (1, 0.4, 0.13), h.LAMPS)
    # The long bench under the windows, a shelf with mugs above, plates on the wall.
    bench = h.mat('#4a2712', 0.4, coat=0.4, wood=True)
    red = h.mat('#6a1a14', 0.55, coat=0.15)
    h.box(-0.75, D - 0.3, 0.42, 3.9, 0.46, 0.05, bench, 0.01)
    h.box(-0.75, D - 0.3, 0.48, 3.86, 0.42, 0.08, red, 0.03)
    h.box(-0.75, D - 0.08, 0.76, 3.9, 0.06, 0.46, bench, 0.012)
    for x in (-2.6, -1.4, -0.1, 1.1):
        h.box(x, D - 0.3, 0.2, 0.06, 0.4, 0.4, bench, 0.008)
    for x in (-0.7,):
        h.box(x, D - 0.1, 2.0, 0.24, 0.16, 0.03, dark, 0.005)
        h.rod((x, D - 0.1, 2.015), (x, D - 0.1, 2.16), 0.05, h.mat('#8a8f96', 0.4, 0.2))
    h.place(None, 0, 0)
    wood = h.mat('#6b3a1c', 0.25, coat=0.6, wood=True)
    pub_table(-1.72, 1.95, wood, [(-0.05, -0.62, 175), (0.62, -0.1, -80)], [(-0.2, 0.1, True), (0.22, -0.08, False)], 4)
    pub_table(0.1, 2.0, wood, [(0.1, -0.64, 190), (-0.62, -0.05, 85)], [(0.2, 0.08, True), (-0.18, 0.12, True), (0.16, -0.2, False)], 6)
    pub_table(-0.75, 0.2, wood, [(-0.66, 0.05, 82), (0.64, 0.14, -84), (0.05, 0.66, 4)], [(-0.22, 0.02, True), (0.24, -0.1, True), (0.2, 0.2, False)], 7, 1.8)
    pub_table(1.55, 0.75, wood, [(-0.64, 0.02, 88), (0.12, 0.66, 0), (0.6, -0.3, -120)], [(-0.18, 0.1, True), (0.2, -0.02, True)], 9, 1.8)
    # An old barrel by the post, with the cards of the last round on it.
    oak, iron = h.mat('#7a4a22', 0.6, wood=True), h.mat('#2a2522', 0.45, 0.9)
    p = [(0.24 + 0.075 * math.sin(math.pi * t), t * 0.86) for t in np.linspace(0, 1, 15)]
    v, fc = [], []
    for r, z in p:
        v += [(r * math.cos(k / 48 * math.tau), r * math.sin(k / 48 * math.tau), z) for k in range(48)]
    for i in range(14):
        fc += [(i * 48 + k, i * 48 + (k + 1) % 48, (i + 1) * 48 + (k + 1) % 48, (i + 1) * 48 + k) for k in range(48)]
    me = bpy.data.meshes.new('barrel'); me.from_pydata(v, [], fc)
    o = bpy.data.objects.new('barrel', me); bpy.context.collection.objects.link(o)
    h.keep(o, oak, smooth=True)
    h.rod((0, 0, 0.83), (0, 0, 0.855), 0.24, oak, 48)
    for z, r in ((0.1, 0.268), (0.25, 0.297), (0.6, 0.297), (0.76, 0.268)):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.012, major_segments=64, location=(0, 0, z))
        h.keep(bpy.context.object, iron, smooth=True)
    for i in range(5):
        o = h.box(-0.09 + i * 0.045, -0.06 + 0.01 * i, 0.858 + i * 0.001, 0.055, 0.085, 0.001, h.mat('#f4ecd8', 0.6), 0)
        o.rotation_euler = (0, 0, 0.5 - i * 0.25)
    h.beer(0.1, 0.09, 0.856, True)
    h.place(None, -2.35, 0.55)
    h.light('AREA', (-1.0, -4.4, 2.3), (0, 1.8, 0.9), 2.6, 210, (1, 0.96, 0.9), h.DAY)
    h.light('AREA', (0, 1.2, 2.45), (0, 1.2, 0), 2.6, 60, (1, 0.95, 0.86), h.DAY)
    h.light('AREA', (0, -2.4, 2.3), (0, 0.5, 0.6), 1.6, 12, (1, 0.62, 0.3), h.LAMPS)


def coat(x, z, col, long, m):
    """A coat on its hook, in soft folds."""
    n, k = 40, 12
    v = []
    for j in range(k + 1):
        t = j / k
        w = 0.07 + 0.13 * min(1, t * 3.2) + 0.03 * t
        for i in range(n + 1):
            u = 2 * i / n - 1
            v.append((x + u * w, D - 0.06 - (0.11 + 0.02 * t) * math.sqrt(max(0, 1 - u * u)) - 0.014 * math.sin(u * 11 + z * 9) * t, z - t * long))
    me = bpy.data.meshes.new('coat')
    me.from_pydata(v, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(k) for i in range(n)])
    o = bpy.data.objects.new('coat', me)
    bpy.context.collection.objects.link(o)
    h.keep(o, h.mat(col, 0.95), smooth=True)
    for s in (-1, 1):
        for a, b in (((0.13, 0.12), (0.19, 0.3)), ((0.19, 0.3), (0.2, 0.6))):
            h.rod((x + s * a[0], D - 0.12, z - a[1]), (x + s * b[0], D - 0.13, z - b[1]), 0.047, h.mat(col, 0.95))
        h.ball(x + s * 0.19, D - 0.125, z - 0.3, 0.047, h.mat(col, 0.95))
    h.rod((x, D - 0.02, z + 0.02), (x, D - 0.1, z + 0.035), 0.01, m)


EYE_X = -3.0  # where the eye of the hallway stands, in metres from its middle


def aside(p):
    """h.seen for an eye that far to the left; what is at the front wall stays in place."""
    k = h.PXM * h.EYE / (p[1] + h.EYE)
    return h.W / 2 + EYE_X * h.PXM + (p[0] - EYE_X) * k, 650 - (p[2] - h.HIGH) * k


def outside(w, hh):
    """By day, through the panes: sky, a house, the tree before the door."""
    rng = random.Random(4)
    im = Image.new('RGB', (w, hh))
    d = ImageDraw.Draw(im)
    for y in range(hh):
        t = y / hh
        d.line([(0, y), (w, y)], fill=(int(120 + 90 * t), int(165 + 60 * t), int(215 + 25 * t)))
    d.rectangle([w * 0.3, hh * 0.45, w, hh], fill=(206, 176, 104))
    d.polygon([(w * 0.24, hh * 0.47), (w * 0.4, hh * 0.26), (w, hh * 0.26), (w, hh * 0.47)], fill=(150, 66, 46))
    for _ in range(420):
        a, b = rng.gauss(w * 0.2, w * 0.16), rng.random() ** 1.5 * hh * 0.8
        d.ellipse([a, b, a + 12, b + 26], fill=(70 + rng.randint(-20, 30), 104 + rng.randint(-20, 30), 46))
    return im.filter(ImageFilter.GaussianBlur(3))


def diele():
    """Coats, an umbrella, and in the wall on the right the front door (components/FrontDoor.tsx)."""
    cam = bpy.context.scene.camera
    cam.location.x = EYE_X
    cam.data.shift_x = -EYE_X * h.PXM / h.W
    cream = h.tint(Image.new('RGB', (2048, 1100), '#d9c6a2'), '#a98a5c', 0.1 + 0.35 * h.blotches(2048, 1100, 420, 4))
    dark = h.mat('#4a2812', 0.4, coat=0.3, wood=True)
    shell(h.mat(image=cream, rough=0.9), h.mat(image=h.planks('#4a2a16', '#7a4a26', 30, 2048, 512), rough=0.5), h.mat(image=h.planks('#8a5a34', '#b98352', 90, 4096, 2048, True), rough=0.55), h.mat('#dccbb0', 0.9), dark, 0.9)
    gold = h.mat('#c39a42', 0.25, 1)
    # The door is built facing the eye, then turned into the side wall: w runs along it.
    w, hh, y = 1.3, 2.12, 0.0
    for s in (-1, 1):
        h.box(s * (w / 2 + 0.07), y, hh / 2, 0.14, 0.16, hh, dark, 0.014)
    h.box(0, y, hh + 0.07, w + 0.32, 0.18, 0.14, dark, 0.014)
    y = -0.05
    oak = h.mat(image=h.planks('#6d3a18', '#a5662f', 6, 900, 1900), rough=0.38, coat=0.35)
    trim = h.mat('#7d461d', 0.35, coat=0.4, wood=True)
    h.sheet([(-w / 2, y, 0.012), (w / 2, y, 0.012), (w / 2, y, hh), (-w / 2, y, hh)], oak)
    gz, gw, gh = 1.66, 0.8, 0.58
    pane = lambda q: [(-gw / 2, q, gz - gh / 2), (gw / 2, q, gz - gh / 2), (gw / 2, q, gz + gh / 2), (-gw / 2, q, gz + gh / 2)]
    h.sheet(pane(y - 0.006), h.mat(image=night_street(700, 520, 3, True), rough=0.1, glow=0.7, coat=1))
    h.DAY.append(h.sheet(pane(y - 0.009), h.mat(image=outside(700, 520), rough=0.1, glow=0.8, coat=1)))
    for q in (-1, 0, 1):
        t = 0.032 if q == 0 else 0.06
        h.box(q * gw / 2, y - 0.016, gz, t, 0.03, gh + 0.06, trim, 0.006)
        h.box(0, y - 0.016, gz + q * gh / 2, gw + 0.06, 0.03, t, trim, 0.006)
    for z0, z1 in ((0.2, 0.7), (0.82, 1.26)):
        for s in (-1, 1):
            h.box(s * 0.27, y - 0.014, (z0 + z1) / 2, 0.44, 0.026, z1 - z0, trim, 0.012)
            h.box(s * 0.27, y - 0.03, (z0 + z1) / 2, 0.32, 0.022, z1 - z0 - 0.1, trim, 0.012)
    # Its handle is on the far side; the hinges are near the eye.
    h.box(-0.575, y - 0.014, 1.02, 0.07, 0.016, 0.28, gold, 0.006)
    h.rod((-0.575, y - 0.02, 1.07), (-0.575, y - 0.075, 1.07), 0.014, gold)
    h.rod((-0.59, y - 0.075, 1.07), (-0.42, y - 0.075, 1.065), 0.013, gold)
    for z in (0.3, 1.05, 1.8):
        h.rod((w / 2, y - 0.03, z - 0.05), (w / 2, y - 0.03, z + 0.05), 0.013, gold)
    h.box(0, y - 0.48, 0.012, 1.05, 0.62, 0.022, h.mat('#4a3a24', 1), 0.008)
    h.box(0, y - 0.48, 0.018, 0.92, 0.5, 0.02, h.mat('#7a6238', 1), 0.006)
    wall, mid = HALF - 0.12, 1.0
    h.place(None, wall - 0.03, mid, -90)
    # Coats and a hat on the board, shoes and an umbrella under it.
    ox = 1.02
    h.box(ox - 0.72, D - 0.02, 1.76, 0.86, 0.03, 0.13, dark, 0.01)
    h.box(ox - 0.72, D - 0.12, 1.9, 0.9, 0.24, 0.03, dark, 0.008)
    coat(ox - 1.0, 1.74, '#8c2f22', 0.72, gold)
    coat(ox - 0.49, 1.74, '#2d4a5e', 0.86, gold)
    felt = h.mat('#3a3029', 0.95)
    h.rod((ox - 0.8, D - 0.13, 1.917), (ox - 0.8, D - 0.13, 1.926), 0.13, felt, 48)
    h.rod((ox - 0.8, D - 0.13, 1.926), (ox - 0.8, D - 0.13, 2.02), 0.078, felt, 48)
    for i, c in enumerate(('#a8261c', '#a8261c', '#3b2415', '#3b2415')):
        h.ball(ox - 0.98 + i * 0.12 + (0.08 if i > 1 else 0), D - 0.2, 0.05, 0.05, h.mat(c, 0.5), (0.95, 2.3, 1.0))
    tin = h.mat('#1f5a43', 0.4, coat=0.5)
    ux = 1.13
    h.rod((ux, D - 0.18, 0), (ux, D - 0.18, 0.42), 0.09, tin, 48)
    h.rod((ux, D - 0.18, 0.4), (ux + 0.03, D - 0.17, 0.78), 0.028, h.mat('#b3271e', 0.8))
    h.rod((ux + 0.03, D - 0.17, 0.78), (ux + 0.035, D - 0.168, 0.9), 0.012, dark)
    h.place(None, 0, 0)
    # A lamp between the coats and the door.
    lx, lz = 1.08, 2.12
    h.rod((lx, D, lz - 0.06), (lx, D - 0.13, lz - 0.06), 0.012, gold)
    o = h.ball(lx, D - 0.14, lz + 0.02, 0.075, h.mat('#ffce8a', 0.8, glow=1.8)); o.visible_shadow = False
    h.LAMPS.append(o.data.materials[0])
    h.light('POINT', (lx - 0.1, D - 0.3, lz), (lx, 0, 0), 0.07, 20, (1, 0.68, 0.38), h.LAMPS)
    h.light('AREA', (-0.4, -1.2, 2.45), (0.6, 1.0, 0.9), 1.4, 44, (1, 0.7, 0.42), h.LAMPS)
    h.light('AREA', (-2.4, -4.2, 2.3), (0.8, 1.2, 0.9), 2.4, 230, (1, 0.96, 0.9), h.DAY)
    face = wall - 0.03 - 0.05
    for n, p in (('far top', (mid + w / 2, hh)), ('near top', (mid - w / 2, hh)), ('near foot', (mid - w / 2, 0.012)), ('far foot', (mid + w / 2, 0.012))):
        print(n, [round(v, 1) for v in aside((face, *p))], flush=True)


h.stage()
globals()[WHICH]()
day, lamps = h.render('day'), h.render('lamps')
np.savez_compressed(f'/tmp/{WHICH}.npz', day=day.astype(np.float16), lamps=lamps.astype(np.float16))
warm = lambda *c: np.array(c, np.float32)
if WHICH != 'gaststube':
    mixes = (('day', warm(0.95, 0.93, 0.9), 0.35), ('morning', warm(0.72, 0.64, 0.54), 0.45), ('evening', warm(0.3, 0.24, 0.2), 0.8), ('night', warm(0.035, 0.042, 0.065), 0.62))
else:
    mixes = (('day', warm(0.36, 0.33, 0.29), 1.3), ('morning', warm(0.27, 0.25, 0.24), 1.3), ('evening', warm(0.06, 0.052, 0.05), 1.6), ('night', warm(0.015, 0.017, 0.024), 1.35))
for name, a, b in mixes:
    h.develop(day * a + lamps * b, name)
