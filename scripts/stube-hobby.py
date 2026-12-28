"""The hobby room next to the Stube (components/HobbyRoom.tsx).

Marco, 2026-12-27: "Pinball und Tischfußball wäre ganz cool in der Stube", "Eine
Dartscheibe wäre sicherlich auch voll geil", then "Vielleicht sollte die Stube
auch dementsprechend größer gemacht werden … ein Tresen mit vielleicht einer
Kaffeemaschine oder weiterem Inventar", and "Hinter dem Tresen wären Poster von
Marken, die früher sehr interessant waren". Real ones hang there now
(lib/oldPosters.ts); here are only the bare sheets under them.

On 2026-12-28 it became a corner pub: "Wenn man in den Hobbyraum geht, soll es
sein als ob man in eine kleine Eckkneipe in einer Stadt geht. Das Licht wird
dunkler … Zigarettenrauch steht leicht in der Luft. Natürlich dürfen
entsprechend die Aschenbecher nicht fehlen. Zur Beleuchtung dient eine alte
Glühlampe die von der Decke hängt. Am Tresen sollen verratzte Barhocker stehen
mit Gebrauchsspuren am leder". The smoke, the flicker and the real posters are
drawn by the app; the room of before lies in _removed_content/.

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



# --- what is old and worn --------------------------------------------------------

def blotches(w, h, size, seed, octaves=4):
    """Soft cloudy noise, 0 … 1."""
    rng = np.random.default_rng(seed)
    a, f = np.zeros((h, w), np.float32), 1.0
    for _ in range(octaves):
        n = rng.random((max(2, int(h / size) + 2), max(2, int(w / size) + 2))).astype(np.float32)
        a += cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC) * f
        size, f = max(2, size / 2.2), f * 0.55
    a -= a.min()
    return a / a.max()


def tint(im, dark, amount):
    """Darker towards `dark` where `amount` (0 … 1, per pixel) is high."""
    a = np.asarray(im.convert('RGB'), np.float32)
    c = np.array([int(dark[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    q = np.clip(amount, 0, 1)[..., None]
    return Image.fromarray(np.clip(a * (1 - q) + c * q, 0, 255).astype('uint8'))


def wallpaper():
    """Decades of smoke on a wallpaper that was cream once."""
    w, h = 4096, 888
    im = Image.new('RGB', (w, h), '#a9854a')
    d = ImageDraw.Draw(im)
    step = 74
    for i in range(w // step + 1):
        d.rectangle([i * step, 0, i * step + 36, h], fill='#a17c42')
        for j in range(h // 92 + 1):
            x, y = i * step + 18, j * 92 + (46 if i % 2 else 0)
            for r, c in ((25, '#8d6a35'), (17, '#a9854a'), (10, '#7f5d2d')):
                d.polygon([(x, y - r * 1.5), (x + r * 0.8, y), (x, y + r * 1.5), (x - r * 0.8, y)], fill=c)
            d.ellipse([x - 4, y - 48, x + 4, y - 40], fill='#7f5d2d')
    up = np.linspace(1, 0, h, dtype=np.float32)[:, None]
    n = blotches(w, h, 260, 5)
    im = tint(im, '#3d260f', 0.18 + 0.5 * up ** 2 + 0.38 * (n - 0.45))
    # It ran down the wall here and there.
    run = np.zeros((h, w), np.float32)
    rng = np.random.default_rng(6)
    for _ in range(90):
        x, l = rng.integers(0, w), rng.integers(60, 420)
        run[:l, x:x + rng.integers(2, 6)] += np.linspace(0.5, 0, l)[:, None] * rng.random()
    return tint(im, '#2f1b09', cv2.GaussianBlur(run, (0, 0), 1.6))


def worn_floor():
    im = planks('#3b2413', '#6d4727', 64, 4096, 2048, True)
    n = blotches(4096, 2048, 330, 9)
    return tint(im, '#170d06', 0.1 + 0.75 * np.clip(n - 0.42, 0, 1))


def pub_sign():
    """The lettering of Marco's own sign (public/stube/hobby/schild.webp), as a board."""
    src = Image.open(Path(__file__).resolve().parent.parent / 'public/stube/hobby/schild.webp').convert('RGB').resize((1024, 1536), Image.LANCZOS)
    w, h = 1500, 340
    name = src.crop((46, 62, 984, 482)).resize((715, 320), Image.LANCZOS)
    im = Image.new('RGB', (w, h), '#e6c583')
    n = blotches(w, h, 60, 3, 5)
    im = tint(im, '#9a6a2c', 0.75 * np.clip(n - 0.45, 0, 1))
    soft = Image.new('L', name.size, 0)
    ImageDraw.Draw(soft).rectangle([14, 10, name.width - 15, name.height - 11], fill=255)
    im.paste(name, ((w - name.width) // 2, 10), soft.filter(ImageFilter.GaussianBlur(7)))
    d = ImageDraw.Draw(im)
    for x, a, b in ((205, 'Bier', 'Schnaps'), (w - 205, 'Flipper', 'Dart')):
        d.text((x, 118), a, font=font('playfair-display', 900, 78), fill='#17110d', anchor='mm')
        d.text((x, 218), b, font=font('playfair-display', 900, 78), fill='#a3150f', anchor='mm')
    d.rectangle([12, 12, w - 13, h - 13], outline='#a3150f', width=9)
    edge = np.ones((h, w), np.float32)
    edge[16:-16, 16:-16] = 0
    return tint(im, '#3a1c0a', cv2.GaussianBlur(edge, (0, 0), 14) * (0.5 + n))


def leather(kind):
    """The seat of a stool that has seen some evenings: rubbed pale, cracked, torn, mended with tape."""
    w, h = 1000, 330
    rng = np.random.default_rng(20 + kind)
    base = ('#6a1a14', '#54200f', '#611712')[kind]
    im = Image.new('RGB', (w, h), base)
    im = tint(im, '#1c0705', 0.55 * blotches(w, h, 120, 30 + kind))
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    worn = np.exp(-(((x - 500 + 60 * kind) / 330) ** 2 + ((y - 95) / 80) ** 2))
    im = tint(im, '#d6a87c', worn * (0.35 + 0.95 * blotches(w, h, 38, 40 + kind)))
    d = ImageDraw.Draw(im)
    for _ in range(260):
        px, py = rng.normal(500, 260), rng.uniform(15, 310)
        a, pts = rng.normal(0, 0.5), []
        for _ in range(rng.integers(4, 12)):
            pts.append((px, py))
            a += rng.normal(0, 0.55)
            px, py = px + math.cos(a) * 13, py + math.sin(a) * 9
        d.line([(q[0], q[1] + 2) for q in pts], fill='#c79a74', width=2)
        d.line(pts, fill='#1d0806', width=int(rng.integers(3, 8)))
    if kind != 1:  # torn open, the foam comes out
        cx, cy = (330, 185) if kind == 0 else (690, 170)
        ring = [(cx + math.cos(t) * (150 + rng.uniform(-45, 35)), cy + math.sin(t) * (58 + rng.uniform(-18, 16))) for t in np.linspace(0, 6.28, 22)[:-1]]
        d.polygon([(cx + (q[0] - cx) * 1.13, cy + (q[1] - cy) * 1.25) for q in ring], fill='#1a0705')
        d.polygon(ring, fill='#c9a052')
        for _ in range(230):
            t, r = rng.uniform(0, 6.28), math.sqrt(rng.random()) * 0.85
            q = (cx + math.cos(t) * 135 * r, cy + math.sin(t) * 48 * r)
            e = rng.uniform(2, 6)
            d.ellipse([q[0] - e, q[1] - e, q[0] + e, q[1] + e], fill=str(rng.choice(['#e2c276', '#9d7a38', '#d4b062'])))
    if kind != 0:  # and mended
        t = Image.new('RGBA', (330, 78), '#8b8d8c')
        q = ImageDraw.Draw(t)
        for i in range(0, 330, 7):
            q.line([(i, 0), (i, 78)], fill='#7b7d7c', width=2)
        for i in range(7):
            q.polygon([(0, i * 12), (rng.integers(4, 14), i * 12 + 6), (0, i * 12 + 12)], fill=(0, 0, 0, 0))
        t = t.rotate(-14 if kind == 1 else 9, expand=True, resample=Image.BICUBIC)
        im.paste(t, (250, 110) if kind == 1 else (190, 130), t)
    for bx, by in ((610 - 130 * kind, 90), (740 - 60 * kind, 225)):  # burns
        d.ellipse([bx - 15, by - 8, bx + 15, by + 8], fill='#0b0403', outline='#8a5a3a', width=3)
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
    wall = mat(image=wallpaper(), rough=0.8)
    sheet([(-6, 0, 0), (6, 0, 0), (6, 0, 2.6), (-6, 0, 2.6)], wall)
    panel = mat(image=planks('#2c180c', '#573319', 40, 2048, 512), rough=0.38, coat=0.35)
    box(0, -0.02, 0.5, 12, 0.03, 1.0, mat('#3a2010', 0.5))
    sheet([(-4, -0.037, 0), (4, -0.037, 0), (4, -0.037, 1.0), (-4, -0.037, 1.0)], panel)
    box(0, -0.04, 1.02, 12, 0.07, 0.05, mat('#3a2010', 0.4, coat=0.3, wood=True))
    box(0, -0.045, 0.05, 12, 0.03, 0.1, mat('#2c180c', 0.4, coat=0.3))
    sheet([(-6, -9, 0), (6, -9, 0), (6, 0, 0), (-6, 0, 0)], mat(image=worn_floor(), rough=0.42, coat=0.12))
    top = tint(Image.new('RGB', (2048, 1536), '#a88a58'), '#3b250f', 0.25 + 0.6 * blotches(2048, 1536, 420, 8))
    sheet([(-6, 0, 2.6), (6, 0, 2.6), (6, -9, 2.6), (-6, -9, 2.6)], mat(image=top, rough=0.9))
    # The end of the wall between the Stube and this room.
    box(-1.52, -2.7, 1.3, 0.16, 0.1, 4.6, mat('#7a6038', 0.85), 0.004)
    box(-1.425, -2.76, 1.3, 0.035, 0.05, 4.6, mat('#3a2010', 0.4, coat=0.3, wood=True))
    # The sign of the house.
    box(-1.02, -0.03, 2.27, 1.5, 0.05, 0.36, mat('#2c180c', 0.45, coat=0.3, wood=True))
    sheet([(-1.74, -0.058, 2.107), (-0.3, -0.058, 2.107), (-0.3, -0.058, 2.433), (-1.74, -0.058, 2.433)], mat(image=pub_sign(), rough=0.35, coat=0.3))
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

    # Bare old sheets behind the counter; the app hangs the real posters over them.
    for i in range(4):
        x, z = 0.36 + i * 0.6, 2.06
        w, h = 0.265, 0.377
        sheet([(x - w, -0.012, z - h), (x + w, -0.012, z - h), (x + w, -0.012, z + h), (x - w, -0.012, z + h)], mat('#a08a5c', 0.8))
    place('poster', 0, 0)
    oak = mat('#6b3d1f', 0.4, coat=0.3, wood=True)
    box(1.09, -0.14, 1.32, 2.12, 0.24, 0.035, oak)
    glass = mat('#dff3f4', 0.05, coat=1)
    b = next(n for n in glass.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Transmission Weight'].default_value = 0.92
    random.seed(12)
    x = 0.12
    while x < 2.08:
        kind = random.choice('ggbbbb')
        if kind == 'g':
            rod((x, -0.14, 1.338), (x, -0.14, 1.338 + 0.12), 0.034, glass)
            x += 0.09
        elif kind == 'm':
            rod((x, -0.14, 1.338), (x, -0.14, 1.338 + 0.09), 0.04, mat(random.choice(['#d8342c', '#f4c430', '#2b63b5', '#efe6d2']), 0.25, coat=0.6))
            x += 0.11
        elif kind == 'b':
            c = mat(random.choice(['#2f5d2c', '#6d3010', '#1d3a22', '#b98a3a']), 0.08, coat=1)
            rod((x, -0.14, 1.338), (x, -0.14, 1.338 + 0.17), 0.034, c)
            rod((x, -0.14, 1.338 + 0.17), (x, -0.14, 1.338 + 0.245), 0.014, c)
            rod((x, -0.14, 1.375), (x, -0.14, 1.445), 0.0348, mat(random.choice(['#e6d9b0', '#c9b27a', '#9c2a1c']), 0.6))
            rod((x, -0.14, 1.583), (x, -0.14, 1.595), 0.016, mat('#e7c24a', 0.3, 1))
            x += 0.1
        else:
            rod((x + 0.02, -0.14, 1.338), (x + 0.02, -0.14, 1.338 + 0.15), 0.055, mat(random.choice(['#c9a227', '#2f7f86', '#b3261e']), 0.35, 0.4))
            x += 0.16
    place(None, 0, 0)


def jukebox():
    """Music: an arch of glowing tubes over a grille, tapped to switch it off and on."""
    wood = mat('#4a2410', 0.3, coat=0.7, wood=True)
    gold = mat('#c9a24a', 0.2, 1)
    dark = mat('#120b08', 0.5)
    R, zc = 0.33, 1.36
    box(0, 0, zc / 2, 2 * R, 0.5, zc, wood, 0.012)
    rod((0, -0.25, zc), (0, 0.25, zc), R, wood, 96)
    f = -0.262

    def arch(r, thick, m, z0):
        p = [(-r, z0)] + [(-math.cos(a) * r, zc + math.sin(a) * r) for a in np.linspace(0, math.pi, 25)] + [(r, z0)]
        for a, b in zip(p, p[1:]):
            rod((a[0], f, a[1]), (b[0], f, b[1]), thick, m, 16)
            ball(b[0], f, b[1], thick, m)

    arch(0.292, 0.027, glowing('#ff8a1f', 0.95), 0.16)
    arch(0.252, 0.007, gold, 0.16)
    arch(0.228, 0.013, glowing('#d9261a', 1.1), 0.9)
    # The window with the titles and the record behind it.
    im = Image.new('RGB', (440, 520), '#1a0d08')
    d = ImageDraw.Draw(im)
    d.ellipse([70, 20, 370, 320], fill='#0a0a0c', outline='#3a3a40', width=4)
    for r in range(60, 146, 12):
        d.ellipse([220 - r, 170 - r, 220 + r, 170 + r], outline='#25252a', width=2)
    d.ellipse([172, 122, 268, 218], fill='#c8321e')
    d.ellipse([213, 163, 227, 177], fill='#0a0a0c')
    for c in range(2):
        for r in range(6):
            x, y = 26 + c * 200, 340 + r * 29
            d.rectangle([x, y, x + 188, y + 23], fill='#f1e3b8')
            d.line([(x + 14, y + 8), (x + 90 + (r * 37 + c * 23) % 80, y + 8)], fill='#8f1f16', width=4)
            d.line([(x + 14, y + 16), (x + 70 + (r * 53 + c * 41) % 90, y + 16)], fill='#2b211a', width=3)
    sheet([(-0.2, f - 0.004, 0.96), (0.2, f - 0.004, 0.96), (0.2, f - 0.004, 1.46), (-0.2, f - 0.004, 1.46)], mat(image=im, rough=0.15, glow=0.55, coat=0.6))
    box(0, f, 0.9, 0.42, 0.03, 0.05, gold, 0.006)
    for i in range(9):
        box(-0.176 + i * 0.044, f - 0.02, 0.9, 0.028, 0.015, 0.026, mat('#e9dcc0', 0.3), 0.004)
    box(0, f + 0.004, 0.5, 0.42, 0.02, 0.66, dark, 0.01)
    for i in range(9):
        x = -0.18 + i * 0.045
        rod((x, f - 0.012, 0.2), (x, f - 0.012, 0.66 + 0.14 * math.cos(x * 7.5)), 0.007, gold)
    box(0, f - 0.01, 0.1, 2 * R, 0.03, 0.1, gold, 0.008)
    place('musik', 2.6, -0.3)
    light('AREA', (2.6, -0.75, 1.2), (2.6, -3, 0.6), 0.5, 5, (1, 0.45, 0.15), LAMPS)
    LAMPS[-1].visible_glossy = False


def ashtray(x, y, z, seed, r=0.075):
    glass = mat('#8a4a12', 0.08, coat=1)
    white, tan = mat('#e8e0cf', 0.8), mat('#b9742a', 0.8)
    rod((x, y, z), (x, y, z + 0.022), r, glass, 48)
    bpy.ops.mesh.primitive_torus_add(major_radius=r - 0.008, minor_radius=0.011, major_segments=48, location=(x, y, z + 0.026))
    keep(bpy.context.object, glass, smooth=True)
    rod((x, y, z + 0.02), (x, y, z + 0.026), r - 0.014, mat('#4b4744', 0.95), 48)
    random.seed(seed)
    for _ in range(9):
        a, q = random.random() * 6.28, random.random() * (r - 0.035)
        ball(x + math.cos(a) * q, y + math.sin(a) * q, z + 0.028, 0.009, mat(random.choice(['#8c8782', '#5c5753', '#a8a29b']), 0.95), (1, 1, 0.6))
    for i in range(4):  # stubs, crumpled in
        a = i * 1.6 + random.random()
        p = (x + math.cos(a) * 0.03, y + math.sin(a) * 0.03, z + 0.03)
        q = (x + math.cos(a) * 0.052, y + math.sin(a) * 0.052, z + 0.052)
        rod(p, q, 0.0062, tan)
    # One still burns on the rim.
    a = (x - r + 0.022, y - 0.02, z + 0.043)
    b = (x + 0.005, y - 0.028, z + 0.036)
    m = (a[0] + (b[0] - a[0]) * 0.36, a[1] + (b[1] - a[1]) * 0.36, a[2] + (b[2] - a[2]) * 0.36)
    c = tuple(a[i] - (b[i] - a[i]) * 0.75 for i in range(3))
    rod(c, m, 0.0062, tan)
    rod(m, b, 0.0062, white)
    ball(*b, 0.0075, glowing('#ff5a14', 9))


def beer(x, y, z, full):
    rod((x, y, z), (x, y, z + 0.012), 0.034, mat('#e8dcae', 0.05, coat=1))
    if full:
        rod((x, y, z + 0.012), (x, y, z + 0.115), 0.032, mat('#d98a12', 0.08, coat=1), 40)
        rod((x, y, z + 0.115), (x, y, z + 0.145), 0.0335, mat('#fff6df', 0.8), 40)
        ball(x, y, z + 0.143, 0.032, mat('#fff6df', 0.8), (1, 1, 0.45))
    else:
        rod((x, y, z + 0.012), (x, y, z + 0.055), 0.032, mat('#c97a0e', 0.08, coat=1), 40)
        g = mat('#e8efe9', 0.05, coat=1)
        next(n for n in g.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Transmission Weight'].default_value = 0.95
        rod((x, y, z + 0.055), (x, y, z + 0.14), 0.033, g, 40)


def counter():
    dark = mat('#17110f', 0.25, coat=0.8)
    chrome = mat('#cfc9bd', 0.2, 1)
    red = mat('#8f1a14', 0.35, coat=0.5)
    L, x0 = 1.52, 0.16
    mid = x0 + L / 2
    box(mid, -1.28, 0.52, L, 0.5, 1.04, mat('#3a2010', 0.45, coat=0.3))
    sheet([(x0 + 0.02, -1.533, 0.12), (x0 + L, -1.533, 0.12), (x0 + L, -1.533, 1.0), (x0 + 0.02, -1.533, 1.0)], mat(image=planks('#331c0d', '#6b4020', 14, 2048, 1024), rough=0.4, coat=0.4))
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

    # The beer tap: a brass pillar with two taps over a drip tray.
    brass = mat('#c39a42', 0.18, 1)
    box(0, -0.06, t + 0.012, 0.44, 0.26, 0.024, chrome, 0.006)
    rod((0, 0.02, t), (0, 0.02, t + 0.3), 0.05, brass, 48)
    rod((-0.19, 0.02, t + 0.32), (0.19, 0.02, t + 0.32), 0.045, brass, 48)
    for x in (-0.19, 0.19):
        ball(x, 0.02, t + 0.32, 0.047, brass)
    for x in (-0.11, 0.11):
        rod((x, 0, t + 0.32), (x, -0.1, t + 0.32), 0.014, chrome)
        rod((x, -0.095, t + 0.33), (x, -0.095, t + 0.22), 0.011, chrome)
        rod((x, -0.095, t + 0.33), (x, -0.11, t + 0.43), 0.012, mat('#15100d', 0.3, coat=0.6))
        ball(x, -0.111, t + 0.435, 0.018, mat('#15100d', 0.3, coat=0.6))
    rod((0, -0.02, t + 0.32), (0, -0.034, t + 0.32), 0.062, mat('#f2e8cf', 0.2, coat=0.8), 48)
    f = Image.new('RGB', (200, 200), '#f2e8cf')
    d = ImageDraw.Draw(f)
    d.ellipse([12, 12, 188, 188], outline='#7a1410', width=8)
    d.text((100, 98), 'Pils', font=font('playfair-display', 900, 74), fill='#7a1410', anchor='mm')
    sheet([(-0.042, -0.0355, t + 0.278), (0.042, -0.0355, t + 0.278), (0.042, -0.0355, t + 0.362), (-0.042, -0.0355, t + 0.362)], mat(image=f, rough=0.3))
    beer(-0.11, -0.1, t + 0.024, True)
    place('zapfhahn', 1.36, -1.26)

    # Beer mats with the marks of the evening, glasses, ashtrays.
    mats = Image.new('RGB', (300, 300), '#dccb9c')
    d = ImageDraw.Draw(mats)
    d.ellipse([20, 20, 280, 280], outline='#7a1410', width=10)
    for i in range(4):
        d.line([(100 + i * 24, 110), (94 + i * 24, 190)], fill='#26324f', width=8)
    d.line([(76, 180), (204, 118)], fill='#26324f', width=8)
    for x, y in ((0.33, -1.38), (1.62, -1.5), (0.98, -1.4)):
        q = 0.05
        sheet([(x - q, y - q, t + 0.002), (x + q, y - q, t + 0.002), (x + q, y + q, t + 0.002), (x - q, y + q, t + 0.002)], mat(image=mats, rough=0.9))
    beer(0.33, -1.38, t + 0.003, False)
    beer(1.62, -1.5, t + 0.003, True)
    ashtray(0.48, -1.5, t, 2, 0.095)
    ashtray(1.06, -1.52, t, 5, 0.09)
    # One on a stand, for those at the football table.
    rod((0.0, -1.9, 0), (0.0, -1.9, 0.02), 0.12, brass, 48)
    rod((0.0, -1.9, 0.02), (0.0, -1.9, 0.62), 0.012, brass)
    ball(0.0, -1.9, 0.32, 0.024, brass)
    rod((0.0, -1.9, 0.6), (0.0, -1.9, 0.625), 0.095, brass, 48)
    ashtray(0.0, -1.9, 0.625, 8, 0.085)
    place(None, 0, 0)

    # Stools that have seen better days.
    steel = mat('#8d8578', 0.38, 1)
    rust = mat('#6b3a1c', 0.8, 0.3)
    for i, x in enumerate((0.42, 0.92, 1.42)):
        rod((x, -2.0, 0), (x, -2.0, 0.025), 0.19, steel, 64)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.186, minor_radius=0.008, major_segments=64, location=(x, -2.0, 0.012))
        keep(bpy.context.object, rust, smooth=True)
        rod((x, -2.0, 0.02), (x, -2.0, 0.7), 0.028, steel)
        rod((x, -2.0, 0.02), (x, -2.0, 0.06), 0.032, rust)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.15, minor_radius=0.011, major_segments=64, location=(x, -2.0, 0.28), rotation=(0.05, 0.04 * (i - 1), 0))
        keep(bpy.context.object, steel, smooth=True)
        rod((x, -2.0, 0.685), (x, -2.0, 0.715), 0.182, steel, 64)
        o = ball(x, -2.0, 0.755, 0.188, mat(image=leather(i), rough=0.5, coat=0.12), (1, 1, 0.33))
        o.rotation_euler = (0.03, (-0.06, 0.03, 0.07)[i], 0)
        bpy.context.view_layer.update()
        pts = [seen(o.matrix_world @ v.co) for v in o.data.vertices]
        lo, hi = [min(p[k] for p in pts) for k in (0, 1)], [max(p[k] for p in pts) for k in (0, 1)]
        uv = o.data.uv_layers.active
        for lp in o.data.loops:
            p = pts[lp.vertex_index]
            uv.data[lp.index].uv = ((p[0] - lo[0]) / (hi[0] - lo[0]), 1 - (p[1] - lo[1]) / (hi[1] - lo[1]))
    place('hocker', 0, 0)


BULB = (-0.06, -1.3, 2.0)


def bulb():
    """The only lamp: an old bulb on its cord."""
    x, y, z = BULB
    dark = mat('#1a130f', 0.6)
    rod((x, y, 2.6), (x, y, 2.57), 0.05, dark)
    rod((x, y, 2.6), (x, y, z + 0.13), 0.006, dark)
    rod((x, y, z + 0.075), (x, y, z + 0.14), 0.021, mat('#a07a35', 0.3, 1))
    g = mat('#ffd9a0', 0.03, coat=1)
    p = next(n for n in g.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Transmission Weight'].default_value = 1
    p.inputs['IOR'].default_value = 1.05
    p.inputs['Emission Color'].default_value = lin('#ffb050')
    p.inputs['Emission Strength'].default_value = 0.5
    for o in (ball(x, y, z, 0.056, g), rod((x, y, z + 0.035), (x, y, z + 0.08), 0.032, g)):
        o.visible_shadow = False
    wire = glowing('#ffa640', 60)
    q = [(x + (-0.026 + i * 0.013), y, z + (0.024 if i % 2 else -0.018)) for i in range(5)]
    for a, b in zip(q, q[1:]):
        o = rod(a, b, 0.0026, wire)
        o.visible_shadow = False
    place('lampe', 0, 0)
    light('POINT', (x, y, z), (x, y, 0), 0.05, 105, (1, 0.6, 0.27), LAMPS)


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


def stage():
    """An empty scene seen through the eye of the photos."""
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


def main():
    stage()
    room()
    flipper()
    kicker()
    counter()
    jukebox()
    bulb()
    light('AREA', (-2.6, -4.6, 2.3), (0.4, -0.6, 0.9), 2.4, 190, (1, 0.96, 0.9), DAY)
    light('AREA', (1.8, -4.4, 2.5), (1.0, -0.8, 0.8), 2.0, 110, (1, 0.94, 0.86), DAY)
    print(BOXES, flush=True)
    day, lamps = render('day'), render('lamps')
    np.savez_compressed('/tmp/hobby.npz', day=day.astype(np.float16), lamps=lamps.astype(np.float16))
    mix(day, lamps)


def mix(day, lamps):
    """Dark at any hour; by day a little light still finds its way in. Smoke hangs round the bulb."""
    warm = lambda r, g, b: np.array([r, g, b], np.float32)
    h, w = lamps.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32) * (W / w)
    bx, by = seen(Vector(BULB))
    d = np.hypot(x - bx, (y - by) * 1.15)
    haze = (0.055 * np.exp(-d / 330) + 0.012)[..., None] * warm(1, 0.62, 0.3)
    edge = (1 - 0.42 * np.clip(np.hypot((x - 1024) / 1250, (y - 700) / 1050) - 0.45, 0, 1))[..., None]
    for name, a, b in (('day', warm(0.36, 0.33, 0.29), 0.9), ('morning', warm(0.27, 0.25, 0.24), 0.9), ('evening', warm(0.06, 0.052, 0.05), 1.05), ('night', warm(0.015, 0.017, 0.024), 0.86)):
        develop((day * a + lamps * b + haze * b) * edge, name)


if __name__ == '__main__':
    main()
