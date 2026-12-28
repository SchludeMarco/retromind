"""The hobby room next to the Stube (components/HobbyRoom.tsx).

Marco, 2026-12-27: "Pinball und Tischfußball wäre ganz cool in der Stube", "Eine
Dartscheibe wäre sicherlich auch voll geil", then "Vielleicht sollte die Stube
auch dementsprechend größer gemacht werden … ein Tresen mit vielleicht einer
Kaffeemaschine oder weiterem Inventar", and "Hinter dem Tresen wären Poster von
Marken, die früher sehr interessant waren". The brands on the posters are made
up, in the look of their time; the real ones are told in lib/oldBrands.ts.

Modelled and rendered with Blender (pip install bpy opencv-python). The room is
drawn twice, by daylight and by its own lamps, and the four lights of the Stube
are mixed from the two.

  python3 scripts/stube-hobby.py OUT_DIR [samples] [scale]

Writes OUT_DIR/{morning,day,evening,night}.webp (2048 × 1536, like the photos)
and prints where the things to tap are.
"""
import math
import random
import sys
from pathlib import Path

import bpy
import cv2
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(sys.argv[1])
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 128
SCALE = float(sys.argv[3]) if len(sys.argv) > 3 else 1
FONTS = Path(__file__).resolve().parent.parent / 'node_modules/@fontsource'
W, H = 2048, 1536


def font(name, weight, size):
    return ImageFont.truetype(str(FONTS / name / 'files' / f'{name}-latin-{weight}-normal.woff'), int(size))


def lin(c):
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v) + (1,)


def mat(color='#ffffff', rough=0.5, metal=0.0, glow=0.0, coat=0.0, image=None, wood=False):
    m = bpy.data.materials.new('m')
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    for k, v in (('Base Color', lin(color)), ('Roughness', rough), ('Metallic', metal), ('Coat Weight', coat)):
        p.inputs[k].default_value = v
    out = None
    if image is not None:
        a = np.asarray(image.convert('RGBA'), np.float32)[::-1] / 255
        im = bpy.data.images.new('i', image.width, image.height)
        im.pixels.foreach_set(a.ravel())
        im.pack()
        t = n.new('ShaderNodeTexImage')
        t.image = im
        out = t.outputs['Color']
    if wood:
        c, s, w, r = (n.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB'))
        s.inputs['Scale'].default_value = (2, 14, 14)
        l.new(c.outputs['Object'], s.inputs['Vector'])
        l.new(s.outputs['Vector'], w.inputs['Vector'])
        w.inputs['Detail'].default_value = 6
        a = lin(color)
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.32, 0.7
        r.color_ramp.elements[0].color = tuple(x * 0.5 for x in a[:3]) + (1,)
        r.color_ramp.elements[1].color = tuple(min(1, x * 1.2) for x in a[:3]) + (1,)
        l.new(w.outputs[0], r.inputs[0])
        out = r.outputs['Color']
    if out:
        l.new(out, p.inputs['Base Color'])
    if glow:
        p.inputs['Emission Strength'].default_value = glow
        p.inputs['Emission Color'].default_value = lin(color)
        if out:
            l.new(out, p.inputs['Emission Color'])
    return m


GROUP = []


def keep(o, m, bevel=0.0, smooth=False):
    o.data.materials.append(m)
    if smooth:
        for f in o.data.polygons:
            f.use_smooth = True
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments = bevel, 3
    GROUP.append(o)
    return o


def box(x, y, z, w, d, h, m, bevel=0.006):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    o = bpy.context.object
    o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return keep(o, m, bevel)


def rod(a, b, r, m, n=24):
    v = [b[i] - a[i] for i in range(3)]
    ln = math.sqrt(sum(q * q for q in v))
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=ln, vertices=n, location=[(a[i] + b[i]) / 2 for i in range(3)])
    o = bpy.context.object
    from mathutils import Vector
    o.rotation_euler = Vector(v).to_track_quat('Z', 'Y').to_euler()
    return keep(o, m, smooth=True)


def ball(x, y, z, r, m, s=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=32, ring_count=16, location=(x, y, z))
    o = bpy.context.object
    o.scale = s
    return keep(o, m, smooth=True)


def sheet(corners, m):
    """A picture on four corners: bottom left, bottom right, top right, top left."""
    me = bpy.data.meshes.new('s')
    me.from_pydata(corners, [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = c
    o = bpy.data.objects.new('s', me)
    bpy.context.collection.objects.link(o)
    return keep(o, m)


BOXES = {}


def place(name, x, y, turn=0.0):
    """Everything built since the last call goes there, turned round its own middle."""
    bpy.context.view_layer.update()
    m = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
    for o in GROUP:
        o.matrix_world = m @ o.matrix_world
    bpy.context.view_layer.update()
    if name:
        pts = [seen(o.matrix_world @ Vector(c)) for o in GROUP for c in o.bound_box]
        BOXES[name] = [round(v) for v in (min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts))]
    GROUP.clear()


# The eye: 5 m before the wall, 1.45 m up; the wall is y = 0, the floor z = 0.
# At the wall a metre is 304 px, so ceiling and floor meet those of the photos.
EYE, HIGH, PXM = 5.0, 1.45, 304


def seen(p):
    k = PXM * EYE / (p.y + EYE)
    return W / 2 + p.x * k, 650 - (p.z - HIGH) * k


def sunset(w, h, title):
    im = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / h
        d.line([(0, y), (w, y)], fill=(int(30 + 200 * t), int(8 + 40 * t), int(90 + 60 * t)))
    r = int(min(w, h) * 0.3)
    cx, cy = w // 2, int(h * 0.62)
    for y in range(-r, r):
        if y > 0 and (y // max(2, r // 9)) % 2:
            continue
        x = int(math.sqrt(r * r - y * y))
        t = (y + r) / (2 * r)
        d.line([(cx - x, cy + y), (cx + x, cy + y)], fill=(255, int(220 - 150 * t), int(60 + 90 * t)))
    hz = int(h * 0.78)
    d.rectangle([0, hz, w, h], fill=(18, 6, 48))
    for i in range(-14, 15):
        d.line([(cx + i * w // 26, hz), (cx + i * w // 5, h)], fill=(41, 212, 255), width=max(1, w // 300))
    for i in range(6):
        y = hz + int((h - hz) * (i / 6) ** 1.6)
        d.line([(0, y), (w, y)], fill=(41, 212, 255), width=max(1, w // 300))
    if title:
        f = font('epilogue', 900, w * 0.155)
        glow = Image.new('RGB', im.size)
        ImageDraw.Draw(glow).text((cx, h * 0.23), title, font=f, fill=(255, 60, 160), anchor='mm', stroke_width=w // 70, stroke_fill=(255, 60, 160))
        im = Image.fromarray(np.clip(np.asarray(im, int) + np.asarray(glow.filter(ImageFilter.GaussianBlur(w // 40)), int), 0, 255).astype('uint8'))
        ImageDraw.Draw(im).text((cx, h * 0.23), title, font=f, fill=(255, 236, 150), anchor='mm', stroke_width=max(2, w // 160), stroke_fill=(120, 10, 60))
    return im


def playfield():
    w, h = 512, 1024
    im = sunset(w, h, '')
    d = ImageDraw.Draw(im)
    random.seed(4)
    for _ in range(26):
        x, y = random.randint(40, w - 40), random.randint(40, h - 260)
        c = random.choice([(255, 210, 63), (57, 255, 136), (255, 79, 216), (41, 212, 255)])
        d.ellipse([x - 13, y - 13, x + 13, y + 13], fill=c, outline=(255, 255, 255), width=3)
    for x, s in ((70, 1), (w - 70, -1)):
        d.polygon([(x, h - 330), (x, h - 190), (x + s * 90, h - 130)], fill=(255, 62, 165), outline=(255, 255, 255))
    return im


def flipper():
    side = mat('#15102e', 0.3, coat=0.6)
    chrome = mat('#d9dbe0', 0.18, 1)
    black = mat('#0b0b0d', 0.35)
    front = mat(image=sunset(600, 400, ''), rough=0.3, coat=0.6)
    red, gold = mat('#e0142c', 0.25, coat=0.6), mat('#ffd23f', 0.3, glow=0.6)
    WD = 0.6
    for x in (-WD / 2 + 0.03, WD / 2 - 0.03):
        rod((x, 0.04, 0), (x, 0.04, 0.72), 0.022, chrome)
        rod((x, 1.22, 0), (x, 1.22, 0.76), 0.022, chrome)
        ball(x, 0.04, 0.015, 0.035, black, (1, 1, 0.5))
    # Cabinet, open on top: the playfield lies tilted in it.
    box(0, 0.03, 0.74, WD, 0.06, 0.38, side)
    sheet([(-WD / 2 + 0.02, -0.002, 0.57), (WD / 2 - 0.02, -0.002, 0.57), (WD / 2 - 0.02, -0.002, 0.9), (-WD / 2 + 0.02, -0.002, 0.9)], front)
    for s in (-1, 1):
        x = s * (WD / 2 - 0.015)
        me = bpy.data.meshes.new('side')
        v = [(x + q * 0.015, y, z) for q in (-1, 1) for y, z in ((0, 0.55), (1.28, 0.6), (1.28, 1.14), (0, 0.95))]
        me.from_pydata(v, [], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)])
        o = bpy.data.objects.new('side', me)
        bpy.context.collection.objects.link(o)
        keep(o, side)
        rod((x, 0, 0.958), (x, 1.28, 1.148), 0.013, chrome)
        ball(s * (WD / 2 + 0.012), 0.12, 0.86, 0.022, red)
    rod((-WD / 2, -0.005, 0.955), (WD / 2, -0.005, 0.955), 0.022, chrome)
    fz = lambda y: 0.86 + y * 0.17
    sheet([(-WD / 2 + 0.03, 0.05, fz(0.05)), (WD / 2 - 0.03, 0.05, fz(0.05)), (WD / 2 - 0.03, 1.26, fz(1.26)), (-WD / 2 + 0.03, 1.26, fz(1.26))], mat(image=playfield(), rough=0.25, glow=0.55, coat=0.8))
    for x, y, c in ((-0.11, 0.86, '#ff3ea5'), (0.12, 0.9, '#29d4ff'), (0.0, 0.7, '#ffd23f')):
        rod((x, y, fz(y)), (x, y, fz(y) + 0.05), 0.045, mat('#f4f4f4', 0.3))
        rod((x, y, fz(y) + 0.05), (x, y, fz(y) + 0.065), 0.066, mat(c, 0.25, glow=1.6))
    for s in (-1, 1):
        rod((s * 0.15, 0.2, fz(0.2) + 0.03), (s * 0.045, 0.15, fz(0.15) + 0.03), 0.016, red)
    ball(0.05, 0.42, fz(0.42) + 0.022, 0.022, chrome)
    # Coin door, plunger, start button.
    box(0, -0.012, 0.68, 0.2, 0.012, 0.2, black)
    for x in (-0.045, 0.045):
        box(x, -0.022, 0.7, 0.05, 0.012, 0.07, mat('#ff5a1f', 0.3, glow=1.2))
    rod((0.24, 0, 0.8), (0.24, -0.07, 0.8), 0.009, chrome)
    ball(0.24, -0.08, 0.8, 0.02, black)
    rod((-0.23, 0, 0.8), (-0.23, -0.014, 0.8), 0.022, gold)
    # Backbox
    box(0, 1.33, 1.1, 0.5, 0.14, 0.2, side)
    box(0, 1.34, 1.52, 0.72, 0.2, 0.74, side, 0.012)
    sheet([(-0.33, 1.237, 1.29), (0.33, 1.237, 1.29), (0.33, 1.237, 1.86), (-0.33, 1.237, 1.86)], mat(image=sunset(900, 780, 'RetroMind'), rough=0.2, glow=0.9))
    box(0, 1.236, 1.225, 0.64, 0.012, 0.1, black)
    f = ImageFont.load_default(76)
    dm = Image.new('RGB', (640, 96), '#120400')
    ImageDraw.Draw(dm).text((320, 46), '8 8 0 0 0 0', font=f, fill='#ff7a1a', anchor='mm')
    sheet([(-0.3, 1.228, 1.185), (0.3, 1.228, 1.185), (0.3, 1.228, 1.265), (-0.3, 1.228, 1.265)], mat(image=dm, glow=1.6))
    for y in (1.232,):
        rod((-0.345, y, 1.165), (-0.345, y, 1.88), 0.008, chrome)
        rod((0.345, y, 1.165), (0.345, y, 1.88), 0.008, chrome)
    place('flipper', -1.86, -1.5, -5)


def kicker():
    wood = mat('#7a4320', 0.35, coat=0.4, wood=True)
    dark = mat('#1a1412', 0.4)
    chrome = mat('#d9dbe0', 0.2, 1)
    grip = mat('#0c0c0e', 0.45)
    L, D, top = 1.36, 0.76, 0.9
    for x in (-L / 2 + 0.06, L / 2 - 0.06):
        for y in (0.06, D - 0.06):
            box(x, y, 0.33, 0.075, 0.075, 0.66, wood, 0.008)
    for y in (0.015, D - 0.015):
        box(0, y, top - 0.15, L, 0.03, 0.3, wood, 0.006)
    for x in (-L / 2 + 0.015, L / 2 - 0.015):
        box(x, D / 2, top - 0.15, 0.03, D, 0.3, wood, 0.006)
    for y in (0.012, D - 0.012):
        box(0, y, top + 0.006, L + 0.02, 0.05, 0.014, dark, 0.004)
    for x in (-L / 2 + 0.012, L / 2 - 0.012):
        box(x, D / 2, top + 0.006, 0.05, D + 0.02, 0.014, dark, 0.004)
    im = Image.new('RGB', (1300, 700), '#1f9a4a')
    d = ImageDraw.Draw(im)
    for i in range(0, 1300, 200):
        d.rectangle([i, 0, i + 100, 700], fill='#25a953')
    ln = dict(outline='white', width=8)
    d.rectangle([14, 14, 1286, 686], **ln)
    d.line([(650, 14), (650, 686)], fill='white', width=8)
    d.ellipse([530, 230, 770, 470], **ln)
    for a, b in ((14, 180), (1120, 1286)):
        d.rectangle([a, 180, b, 520], **ln)
    zf = top - 0.12
    sheet([(-L / 2 + 0.03, 0.03, zf), (L / 2 - 0.03, 0.03, zf), (L / 2 - 0.03, D - 0.03, zf), (-L / 2 + 0.03, D - 0.03, zf)], mat(image=im, rough=0.35, coat=0.3))
    for x in (-L / 2 + 0.032, L / 2 - 0.032):
        box(x, D / 2, zf + 0.045, 0.01, 0.2, 0.09, dark, 0.002)
    colors = (mat('#d8182a', 0.3, coat=0.5), mat('#1c4fd6', 0.3, coat=0.5))
    skin = mat('#e8b48c', 0.5)
    rods = [(0, 1), (0, 2), (1, 3), (0, 5), (1, 5), (0, 3), (1, 2), (1, 1)]
    zr = top - 0.035
    for i, (team, men) in enumerate(rods):
        x = -L / 2 + 0.03 + (i + 0.5) * (L - 0.06) / 8
        near = team == 0
        a, b = (-0.2, D + 0.06) if near else (-0.06, D + 0.2)
        rod((x, a, zr), (x, b, zr), 0.008, chrome)
        e = a if near else b
        s = 1 if near else -1
        rod((x, e, zr), (x, e + s * 0.12, zr), 0.018, grip)
        off = (i * 37 % 7 - 3) * 0.008
        gap = {1: 0, 2: 0.24, 3: 0.2, 5: 0.125}[men]
        for k in range(men):
            y = D / 2 + (k - (men - 1) / 2) * gap + off
            box(x, y, zr - 0.02, 0.026, 0.04, 0.075, colors[team], 0.008)
            box(x, y, zr - 0.075, 0.03, 0.03, 0.03, dark, 0.006)
            ball(x, y, zr + 0.035, 0.018, skin)
    ball(0.05, D / 2 - 0.09, zf + 0.018, 0.018, mat('#fff8e8', 0.3))
    # Score beads
    for s in (-1, 1):
        x = s * (L / 2 + 0.0)
        for k in range(6):
            ball(x, D / 2 + (k - 2.5) * 0.035, top + 0.03, 0.014, colors[0 if s < 0 else 1])
    place('kicker', -0.82, -1.62, 5)



# --- the posters: made-up brands -------------------------------------------------

def poster(kind):
    w, h = 520, 740
    im = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(im)

    def text(s, y, name, weight, size, fill, stroke=0, sf=None):
        f = font(name, weight, size)
        while f.getlength(s) > w - 50:
            size *= 0.95
            f = font(name, weight, size)
        d.text((w / 2, y), s, font=f, fill=fill, anchor='mm', stroke_width=stroke, stroke_fill=sf)

    if kind == 'zisch':  # a 70s lemonade
        for i in range(24):
            a = i * math.pi / 12
            d.polygon([(260, 420)] + [(260 + math.cos(a + q) * 900, 420 + math.sin(a + q) * 900) for q in (0, math.pi / 24)], fill='#f6a21b')
        im.paste(Image.composite(im, Image.new('RGB', (w, h), '#e4572e'), Image.eval(im.convert('L'), lambda v: 255 if v else 0)))
        d.rounded_rectangle([200, 290, 320, 640], 44, fill='#fff3d6', outline='#5a1d0c', width=7)
        d.rounded_rectangle([232, 205, 288, 310], 18, fill='#fff3d6', outline='#5a1d0c', width=7)
        d.rectangle([228, 190, 292, 214], fill='#5a1d0c')
        d.rounded_rectangle([208, 380, 312, 632], 34, fill='#c2321a')
        d.ellipse([196, 420, 324, 548], fill='#ffd23f', outline='#5a1d0c', width=6)
        for x, y, r in ((150, 330, 16), (375, 280, 22), (400, 470, 13), (120, 500, 24), (360, 590, 17)):
            d.ellipse([x - r, y - r, x + r, y + r], fill='#fff3d6')
        text('ZISCH!', 105, 'baloo-2', 800, 150, '#fff3d6', 8, '#5a1d0c')
        text('Die Limo mit dem Knall', 690, 'baloo-2', 700, 40, '#fff3d6', 3, '#5a1d0c')
    if kind == 'bandsalat':  # an 80s cassette
        d.rectangle([0, 0, w, h], fill='#1c1248')
        for i in range(12):
            d.line([(-60, 260 + i * 34), (w + 60, 60 + i * 34)], fill=['#ff3ea5', '#29d4ff', '#ffd23f'][i % 3], width=7)
        c = Image.new('RGBA', (430, 280))
        q = ImageDraw.Draw(c)
        q.rounded_rectangle([0, 0, 429, 279], 24, fill='#15151b', outline='#e8e8f0', width=5)
        q.rounded_rectangle([28, 26, 402, 196], 12, fill='#f4efe0')
        q.rectangle([28, 60, 402, 92], fill='#ff3ea5')
        q.rounded_rectangle([110, 108, 320, 176], 30, fill='#24242c')
        for x in (150, 280):
            q.ellipse([x - 26, 116, x + 26, 168], fill='#f4efe0')
            q.ellipse([x - 10, 132, x + 10, 152], fill='#24242c')
        q.polygon([(90, 279), (115, 212), (315, 212), (340, 279)], fill='#2c2c36')
        c = c.rotate(9, expand=True, resample=Image.BICUBIC)
        im.paste(c, ((w - c.width) // 2, 245), c)
        text('BANDSALAT', 110, 'epilogue', 900, 100, '#ffffff', 5, '#ff3ea5')
        text('90 MINUTEN CHROM', 640, 'space-mono', 700, 42, '#29d4ff')
        text('Klingt wie live. Meistens.', 692, 'space-mono', 400, 30, '#ffffff')
    if kind == 'pixelor':  # a home computer
        d.rectangle([0, 0, w, h], fill='#efe6d2')
        for i, c in enumerate(('#d8342c', '#f08a24', '#f4c430', '#3f9b4a', '#2b63b5')):
            d.rectangle([0, 190 + i * 20, w, 209 + i * 20], fill=c)
        d.rounded_rectangle([110, 250, 410, 480], 20, fill='#cdbf9f', outline='#6b5c42', width=6)
        d.rounded_rectangle([140, 276, 380, 452], 20, fill='#2a2f8c')
        text('HALLO!', 352, 'press-start-2p', 400, 26, '#a9b4ff')
        d.rectangle([186, 384, 206, 404], fill='#a9b4ff')
        d.polygon([(70, 600), (112, 500), (408, 500), (450, 600)], fill='#b9a882', outline='#6b5c42')
        for r in range(4):
            for k in range(12 - r):
                x = 122 + k * 23 + r * 8
                d.rectangle([x, 512 + r * 20, x + 17, 526 + r * 20], fill='#4a3f33')
        text('PIXELOR', 108, 'press-start-2p', 400, 62, '#2b2320')
        text('Der Computer für zu Hause', 660, 'baloo-2', 700, 40, '#2b2320')
        text('Jetzt mit ganzen 16 Farben', 703, 'baloo-2', 700, 28, '#6b5c42')
    if kind == 'flitzer':  # neon sneakers, 90s
        for y in range(h):
            d.line([(0, y), (w, y)], fill=(int(20 + 90 * y / h), int(200 - 120 * y / h), 190))
        random.seed(8)
        for _ in range(26):
            x, y = random.randint(0, w), random.randint(0, h)
            c = random.choice(['#ffe600', '#ff2d95', '#7a2bff', '#ffffff'])
            if random.random() < 0.5:
                d.polygon([(x, y), (x + 44, y + 12), (x + 14, y + 46)], fill=c)
            else:
                d.line([(x, y), (x + 18, y + 16), (x + 36, y), (x + 54, y + 16)], fill=c, width=8)
        shoe = [(92, 480), (100, 330), (170, 318), (196, 372), (290, 402), (390, 430), (438, 470), (440, 500), (92, 500)]
        d.polygon(shoe, fill='#ffffff')
        d.line(shoe + shoe[:1], fill='#241048', width=7, joint='curve')
        d.rounded_rectangle([84, 494, 448, 532], 16, fill='#ff2d95', outline='#241048', width=6)
        d.polygon([(150, 470), (226, 404), (206, 446), (300, 430), (200, 486), (222, 456)], fill='#7a2bff')
        for i in range(4):
            d.line([(206 + i * 26, 372 + i * 9), (188 + i * 28, 404 + i * 8)], fill='#241048', width=7)
        text('FLITZER', 150, 'epilogue', 900, 130, '#ffe600', 8, '#241048')
        text('Lauf dem Alltag davon', 640, 'baloo-2', 800, 44, '#ffffff', 5, '#241048')
    # A little age: paper grain and paler edges.
    a = np.asarray(im, np.float32)
    a = a * (1 + np.random.default_rng(1).normal(0, 0.02, a.shape[:2])[..., None]) * 0.94 + 10
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    ImageDraw.Draw(im).rectangle([0, 0, w - 1, h - 1], outline='#f7f1e2', width=12)
    return im


def board_picture():
    s = 900
    im = Image.new('RGB', (s, s), '#0d0d10')
    d = ImageDraw.Draw(im)
    nums = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
    f = font('epilogue', 900, 46)
    for r, (even, odd) in ((370, ('#d02a22', '#1f8a45')), (345, ('#1b1b1f', '#f0e2bd')), (240, ('#d02a22', '#1f8a45')), (215, ('#1b1b1f', '#f0e2bd'))):
        for i in range(20):
            d.pieslice([450 - r, 450 - r, 450 + r, 450 + r], i * 18 - 99, i * 18 - 81, fill=odd if i % 2 else even)
    for i, n in enumerate(nums):
        a = math.radians(i * 18 - 90)
        d.text((450 + math.cos(a) * 405, 450 + math.sin(a) * 405), str(n), font=f, fill='white', anchor='mm')
        b = a + math.radians(9)
        d.line([(450 + math.cos(b) * 36, 450 + math.sin(b) * 36), (450 + math.cos(b) * 370, 450 + math.sin(b) * 370)], fill='#c9ccd4', width=3)
    for r, c in ((38, '#1f8a45'), (18, '#d02a22')):
        d.ellipse([450 - r, 450 - r, 450 + r, 450 + r], fill=c, outline='#c9ccd4', width=3)
    return im


def planks(c1, c2, n, w=1024, h=1024, along=False):
    """Boards side by side, every one a little different."""
    rng = np.random.default_rng(3)
    a = np.zeros((h, w, 3), np.float32)
    A, B = (np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.float32) for c in (c1, c2))
    grain = cv2.resize(rng.random((h // 90 + 2, w // 2)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    for i in range(n):
        x0, x1 = i * w // n, (i + 1) * w // n
        t = np.clip(rng.random() * 0.6 + grain[:, x0:x1] * 0.45, 0, 1)[..., None]
        a[:, x0:x1] = A * (1 - t) + B * t
        a[:, x0:x0 + 3] *= 0.35
        if along:
            y = rng.integers(0, h)
            a[y:y + 3, x0:x1] *= 0.4
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    return im.rotate(90, expand=True) if along == 'x' else im


# --- the room ----------------------------------------------------------------------

DAY, LAMPS = [], []


def light(kind, at, to, size, watts, color, group):
    bpy.ops.object.light_add(type=kind, location=at)
    o = bpy.context.object
    o.data.energy, o.data.color = watts, color
    if kind == 'AREA':
        o.data.size = size
    else:
        o.data.shadow_soft_size = size
    if kind == 'SPOT':
        o.data.spot_size, o.data.spot_blend = math.radians(62), 0.7
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    group.append(o)


def glowing(color, strength):
    """Something of the lamps' picture only: dark by day."""
    m = mat(color, 0.3, glow=strength)
    LAMPS.append(m)
    return m


def neon(text, x, z, size, color):
    c = bpy.data.curves.new('t', 'FONT')
    c.body, c.size, c.align_x, c.align_y = text, size, 'CENTER', 'CENTER'
    c.font = bpy.data.fonts.load(str(Path('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf')))
    c.fill_mode, c.bevel_depth, c.bevel_resolution, c.space_character = 'NONE', size * 0.022, 4, 1.12
    o = bpy.data.objects.new('t', c)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = (x, -0.06, z), (math.pi / 2, 0, 0)
    c.materials.append(glowing(color, 14))


def room():
    wall = mat('#1f5f66', 0.85)
    sheet([(-6, 0, 0), (6, 0, 0), (6, 0, 2.6), (-6, 0, 2.6)], wall)
    panel = mat(image=planks('#6e3f1f', '#a9683a', 40, 2048, 512), rough=0.45, coat=0.25)
    box(0, -0.02, 0.5, 12, 0.03, 1.0, mat('#7a4826', 0.5))
    sheet([(-4, -0.037, 0), (4, -0.037, 0), (4, -0.037, 1.0), (-4, -0.037, 1.0)], panel)
    box(0, -0.04, 1.02, 12, 0.07, 0.05, mat('#5e3418', 0.4, coat=0.3, wood=True))
    box(0, -0.045, 0.05, 12, 0.03, 0.1, mat('#5e3418', 0.4, coat=0.3))
    sheet([(-6, -9, 0), (6, -9, 0), (6, 0, 0), (-6, 0, 0)], mat(image=planks('#a56a3c', '#d79d66', 64, 4096, 2048, True), rough=0.32, coat=0.2))
    sheet([(-6, 0, 2.6), (6, 0, 2.6), (6, -9, 2.6), (-6, -9, 2.6)], mat('#efe3d6', 0.9))
    # A round rug under the football table.
    for r, c, z in ((1.12, '#b3261e', 0.012), (0.98, '#f1dcae', 0.016), (0.86, '#1b3f73', 0.02), (0.5, '#f1dcae', 0.024), (0.4, '#b3261e', 0.028)):
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=0.012, vertices=128, location=(-0.8, -1.35, z))
        keep(bpy.context.object, mat(c, 0.95), smooth=False)
    # The end of the wall between the Stube and this room.
    box(-1.52, -2.7, 1.3, 0.16, 0.1, 4.6, mat('#b0a08c', 0.85), 0.004)
    box(-1.425, -2.76, 1.3, 0.035, 0.05, 4.6, mat('#6b3d1f', 0.4, coat=0.3, wood=True))
    neon('GAME ON', -1.02, 2.27, 0.33, '#ff2d8a')
    place(None, 0, 0)

    # The dartboard in its ring, with a lamp of its own.
    for r, d, m in ((0.34, 0.035, mat('#15151a', 0.8)), (0.232, 0.06, mat('#0b0b0e', 0.4))):
        rod((0, 0, 0), (0, -d, 0), r, m, 96)
    q = 0.226
    pic = mat(image=board_picture(), rough=0.75)
    bpy.ops.mesh.primitive_circle_add(radius=q, vertices=96, fill_type='NGON', location=(0, -0.062, 0), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object
    uv = o.data.uv_layers.active or o.data.uv_layers.new()
    for lp in o.data.loops:
        v = o.data.vertices[lp.vertex_index].co
        uv.data[lp.index].uv = (0.5 + v.x / q / 2, 0.5 + v.y / q / 2)
    keep(o, pic)
    for x, z, c in ((0.03, 0.13, '#29d4ff'), (-0.05, 0.02, '#ff3ea5'), (0.07, -0.05, '#ffd23f')):
        rod((x, -0.06, z), (x + 0.015, -0.16, z + 0.015), 0.005, mat('#c98d2b', 0.3, 1))
        box(x + 0.02, -0.185, z + 0.02, 0.045, 0.05, 0.003, mat(c, 0.5), 0)
        box(x + 0.02, -0.185, z + 0.02, 0.003, 0.05, 0.045, mat(c, 0.5), 0)
    for o in GROUP:
        o.location.z += 1.63
    place('dart', -0.98, 0)

    # Posters behind the counter, over a shelf with glasses, mugs and tins.
    for i, k in enumerate(('zisch', 'bandsalat', 'pixelor', 'flitzer')):
        x, z = 0.36 + i * 0.6, 2.06
        t = (0.012, -0.014, 0.008, -0.01)[i]
        w, h = 0.265, 0.377
        c = [(x + math.cos(t) * a - math.sin(t) * b, -0.012, z + math.sin(t) * a + math.cos(t) * b) for a, b in ((-w, -h), (w, -h), (w, h), (-w, h))]
        sheet(c, mat(image=poster(k), rough=0.6))
    place('poster', 0, 0)
    oak = mat('#6b3d1f', 0.4, coat=0.3, wood=True)
    box(1.28, -0.14, 1.32, 2.5, 0.24, 0.035, oak)
    glass = mat('#dff3f4', 0.05, coat=1)
    b = next(n for n in glass.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Transmission Weight'].default_value = 0.92
    random.seed(12)
    x = 0.12
    while x < 2.45:
        kind = random.choice('gggmbt')
        if kind == 'g':
            rod((x, -0.14, 1.338), (x, -0.14, 1.338 + 0.12), 0.034, glass)
            x += 0.09
        elif kind == 'm':
            rod((x, -0.14, 1.338), (x, -0.14, 1.338 + 0.09), 0.04, mat(random.choice(['#d8342c', '#f4c430', '#2b63b5', '#efe6d2']), 0.25, coat=0.6))
            x += 0.11
        elif kind == 'b':
            c = mat(random.choice(['#3f7d3a', '#8a3d12', '#c23b22']), 0.08, coat=1)
            rod((x, -0.14, 1.338), (x, -0.14, 1.338 + 0.17), 0.034, c)
            rod((x, -0.14, 1.338 + 0.17), (x, -0.14, 1.338 + 0.245), 0.014, c)
            rod((x, -0.14, 1.583), (x, -0.14, 1.595), 0.016, mat('#e7c24a', 0.3, 1))
            x += 0.1
        else:
            rod((x + 0.02, -0.14, 1.338), (x + 0.02, -0.14, 1.338 + 0.15), 0.055, mat(random.choice(['#c9a227', '#2f7f86', '#b3261e']), 0.35, 0.4))
            x += 0.16
    place(None, 0, 0)

    # A round-shouldered fridge at the end.
    red = mat('#c81e25', 0.18, coat=1)
    chrome = mat('#d9dbe0', 0.15, 1)
    box(0, -0.33, 0.86, 0.68, 0.62, 1.68, red, 0.09)
    box(0, -0.645, 1.24, 0.64, 0.02, 0.012, mat('#5c0a10', 0.5), 0)
    rod((-0.25, -0.69, 0.85), (-0.25, -0.69, 1.17), 0.014, chrome)
    rod((-0.25, -0.69, 1.32), (-0.25, -0.69, 1.5), 0.014, chrome)
    place(None, 3.02, 0)


def counter():
    dark = mat('#17110f', 0.25, coat=0.8)
    chrome = mat('#dcdee4', 0.14, 1)
    red = mat('#b5121b', 0.3, coat=0.6)
    L, x0 = 3.4, 0.16
    mid = x0 + L / 2
    box(mid, -1.28, 0.52, L, 0.5, 1.04, mat('#6e3f1f', 0.45, coat=0.3))
    sheet([(x0 + 0.02, -1.533, 0.12), (x0 + L, -1.533, 0.12), (x0 + L, -1.533, 1.0), (x0 + 0.02, -1.533, 1.0)], mat(image=planks('#7a4522', '#b87443', 30, 2048, 512), rough=0.4, coat=0.4))
    for z in (0.32, 0.56, 0.8):
        box(mid, -1.54, z, L, 0.02, 0.03, chrome, 0.004)
    box(mid, -1.31, 1.075, L + 0.12, 0.66, 0.07, dark, 0.02)
    box(mid, -1.645, 1.075, L + 0.12, 0.012, 0.05, chrome, 0.004)
    rod((x0, -1.66, 0.2), (x0 + L, -1.66, 0.2), 0.022, mat('#c9a24a', 0.2, 1))
    place('tresen', 0, 0)

    # Coffee machine: a shining box with two spouts, a gauge and an eagle-less dome.
    t = 1.11
    box(0, 0, t + 0.05, 0.56, 0.4, 0.08, dark, 0.015)
    box(0, 0.09, t + 0.2, 0.54, 0.2, 0.24, chrome, 0.02)
    box(0, 0, t + 0.38, 0.58, 0.42, 0.15, chrome, 0.045)
    box(0, -0.214, t + 0.38, 0.36, 0.01, 0.085, red, 0.004)
    rod((0.225, -0.2, t + 0.385), (0.225, -0.225, t + 0.385), 0.036, mat('#fbf7ea', 0.3))
    rod((0.225, -0.226, t + 0.385), (0.24, -0.228, t + 0.402), 0.003, dark)
    for x in (-0.13, 0.13):
        rod((x, -0.08, t + 0.31), (x, -0.08, t + 0.255), 0.042, chrome)
        rod((x, -0.09, t + 0.268), (x, -0.27, t + 0.25), 0.014, dark)
        rod((x, -0.08, t + 0.255), (x, -0.08, t + 0.225), 0.011, chrome)
    rod((0.29, -0.1, t + 0.33), (0.31, -0.17, t + 0.12), 0.008, chrome)
    cup = mat('#fbf7ee', 0.2, coat=0.6)
    rod((-0.13, -0.08, t + 0.09), (-0.13, -0.08, t + 0.15), 0.036, cup)
    for x in (-0.2, -0.1, 0.0, 0.1, 0.2):
        rod((x, 0.02, t + 0.457), (x, 0.02, t + 0.51), 0.036, cup if round(x * 10) % 2 else red)
    place('kaffee', 0.72, -1.24)

    # Popcorn machine, all glass with a red roof.
    corn = mat('#ffe9a6', 0.8)
    box(0, 0, t + 0.05, 0.36, 0.34, 0.1, red, 0.015)
    for x in (-0.165, 0.165):
        for y in (-0.155, 0.155):
            rod((x, y, t + 0.1), (x, y, t + 0.5), 0.008, mat('#c9a24a', 0.2, 1))
    random.seed(3)
    for _ in range(190):
        a, r = random.random() * 6.28, math.sqrt(random.random())
        x, y = math.cos(a) * r * 0.14, math.sin(a) * r * 0.13
        ball(x, y, t + 0.115 + random.random() * 0.15 * (1.15 - r), 0.015 + random.random() * 0.007, corn)
    rod((0, 0, t + 0.46), (0, 0, t + 0.36), 0.05, chrome)
    box(0, 0, t + 0.53, 0.4, 0.38, 0.07, red, 0.02)
    f = Image.new('RGB', (420, 70), '#b5121b')
    ImageDraw.Draw(f).text((210, 34), 'POPCORN', font=font('baloo-2', 800, 66), fill='#ffe9a6', anchor='mm')
    sheet([(-0.19, -0.1925, t + 0.5), (0.19, -0.1925, t + 0.5), (0.19, -0.1925, t + 0.56), (-0.19, -0.1925, t + 0.56)], mat(image=f, rough=0.3))
    place(None, 1.72, -1.28)
    for x, c in ((1.2, '#2b63b5'), (1.31, '#f4c430')):
        rod((x, -1.42, 1.11), (x, -1.42, 1.2), 0.04, mat(c, 0.25, coat=0.6), 48)
    place(None, 0, 0)

    # Stools: red leather on chrome.
    for x in (0.5, 1.06, 1.62):
        rod((x, -2.0, 0), (x, -2.0, 0.025), 0.2, chrome, 64)
        rod((x, -2.0, 0.02), (x, -2.0, 0.7), 0.028, chrome)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.15, minor_radius=0.011, major_segments=64, location=(x, -2.0, 0.28))
        keep(bpy.context.object, chrome, smooth=True)
        rod((x, -2.0, 0.69), (x, -2.0, 0.72), 0.185, chrome, 64)
        ball(x, -2.0, 0.745, 0.18, red, (1, 1, 0.24))
    place(None, 0, 0)

    # Lamps over the counter.
    for x in (0.4, 1.15, 1.9):
        rod((x, -1.3, 2.6), (x, -1.3, 2.36), 0.005, dark)
        bpy.ops.mesh.primitive_cone_add(radius1=0.13, radius2=0.035, depth=0.13, location=(x, -1.3, 2.31), vertices=64, end_fill_type='NOTHING')
        keep(bpy.context.object, mat('#d98a1f', 0.25, coat=0.8), smooth=True)
        ball(x, -1.3, 2.27, 0.045, glowing('#ffd9a0', 22))
        light('POINT', (x, -1.3, 2.2), (x, -1.3, 0), 0.05, 26, (1, 0.72, 0.42), LAMPS)
    place(None, 0, 0)


def render(which):
    """which: 'day' or 'lamps'; returns what the camera sees, in linear light."""
    s = bpy.context.scene
    day = which == 'day'
    for o in DAY:
        o.hide_render = not day
    for o in LAMPS:
        if isinstance(o, bpy.types.Object):
            o.hide_render = day
        else:
            p = next(n for n in o.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            if 'full' not in o:
                o['full'] = p.inputs['Emission Strength'].default_value
            p.inputs['Emission Strength'].default_value = 0.0 if day else o['full']
    s.world.node_tree.nodes['Background'].inputs[1].default_value = 0.35 if day else 0.0
    path = f'/tmp/hobby-{which}.exr'
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path, check_existing=False)
    a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(im.size[1], im.size[0], im.channels)[::-1, :, :3].copy()


def develop(a, name):
    """Linear light to a picture: a soft shoulder for the highlights, a little bloom."""
    small = cv2.resize(np.maximum(a - 0.9, 0), None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
    a = a + cv2.resize(cv2.GaussianBlur(np.minimum(small, 6), (0, 0), 9), (a.shape[1], a.shape[0])) * 0.35
    a = np.where(a < 0.55, a, 0.55 + 0.45 * (1 - np.exp(-(a - 0.55) / 0.45)))
    v = np.where(a <= 0.0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-6), 1 / 2.4) - 0.055)
    im = Image.fromarray((np.clip(v, 0, 1) * 255 + 0.5).astype('uint8'))
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    OUT.mkdir(parents=True, exist_ok=True)
    im.save(OUT / f'{name}.webp', quality=84, method=6)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True
    s.cycles.max_bounces, s.cycles.diffuse_bounces = 7, 4
    s.cycles.sample_clamp_indirect = 4
    s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.image_settings.file_format = 'OPEN_EXR'
    s.render.resolution_x, s.render.resolution_y = int(W * SCALE), int(H * SCALE)
    s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True
    s.world.node_tree.nodes['Background'].inputs[0].default_value = (1, 0.93, 0.85, 1)
    cam = bpy.data.cameras.new('c')
    o = bpy.data.objects.new('c', cam)
    s.collection.objects.link(o)
    s.camera = o
    o.location, o.rotation_euler = (0, -EYE, HIGH), (math.pi / 2, 0, 0)
    cam.sensor_fit, cam.sensor_width = 'HORIZONTAL', 36
    cam.lens = 36 * EYE * PXM / W
    cam.shift_y = -(H / 2 - 650) / W
    room()
    flipper()
    kicker()
    counter()
    light('AREA', (-2.6, -4.6, 2.3), (0.4, -0.6, 0.9), 2.4, 190, (1, 0.96, 0.9), DAY)
    light('AREA', (1.8, -4.4, 2.5), (1.0, -0.8, 0.8), 2.0, 110, (1, 0.94, 0.86), DAY)
    light('SPOT', (-0.98, -1.0, 2.5), (-0.98, 0, 1.6), 0.05, 38, (1, 0.85, 0.62), LAMPS)
    light('SPOT', (-0.8, -1.3, 2.55), (-0.8, -1.25, 0.8), 0.08, 70, (1, 0.8, 0.55), LAMPS)
    light('AREA', (-1.0, -0.5, 2.3), (-1.0, -1.2, 1.0), 0.9, 7, (1, 0.2, 0.5), LAMPS)
    print(BOXES)
    day, lamps = render('day'), render('lamps')
    np.savez_compressed('/tmp/hobby.npz', day=day.astype(np.float16), lamps=lamps.astype(np.float16))
    mix(day, lamps)


def mix(day, lamps):
    warm = lambda r, g, b: np.array([r, g, b], np.float32)
    develop(day * warm(1.42, 1.5, 1.6) + lamps * 0.12, 'day')
    develop(day * warm(1.2, 1.12, 1.02) + lamps * 0.25, 'morning')
    develop(day * warm(0.34, 0.25, 0.2) + lamps * 0.8, 'evening')
    develop(day * warm(0.035, 0.05, 0.085) + lamps * 0.75, 'night')


if __name__ == '__main__':
    main()
