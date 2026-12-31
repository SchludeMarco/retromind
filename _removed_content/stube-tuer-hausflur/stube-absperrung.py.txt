"""What parts the Stube from the hall in front of the corner pub (components/PubDoor.tsx).

Marco, 2026-12-30: "zwischen der Stube und dem Kneiple einfach eine Absperrung
oder sowas … dass man einfach sieht, hey, ich bin jetzt in einem anderen Gebiet".
A brick pillar with a lit sign, and at its foot a red rope between brass posts.

  python3 scripts/stube-absperrung.py OUT_DIR [samples] [scale]

Writes OUT_DIR/absperrung.webp (440 x 1536, transparent): its left edge lies
80 pixels before the hall begins.
"""
import importlib.util
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

spec = importlib.util.spec_from_file_location('hobby', Path(__file__).with_name('stube-hobby.py'))
h = importlib.util.module_from_spec(spec)
spec.loader.exec_module(h)
h.W = 440
Y = -1.35
PX = h.PXM * h.EYE / (Y + h.EYE)
at = lambda px: (px - h.W / 2) / PX


def bricks(w=400, hh=4860):
    rng = np.random.default_rng(7)
    im = Image.new('RGB', (w, hh), '#8d8275')
    d = ImageDraw.Draw(im)
    bh = 92
    for r in range(hh // bh + 1):
        for c in range(-1, 3):
            x = c * 208 + (104 if r % 2 else 0)
            k = 0.72 + 0.5 * rng.random()
            d.rounded_rectangle([x + 6, r * bh + 6, x + 202, r * bh + bh - 6], 7, fill=tuple(int(v * k) for v in (134, 62, 42)))
    im = h.tint(im, '#2a1812', 0.6 * h.blotches(w, hh, 90, 3))
    return h.tint(im, '#1a0f0a', 0.45 * h.blotches(w, hh, 14, 4))


def sign(lit):
    """S'KNEIPLE from top to bottom, and an arrow to the door."""
    w, hh = 200, 1500
    im = Image.new('RGB', (w, hh), '#000000' if lit else '#171009')
    d = ImageDraw.Draw(im)
    col = '#ffb648'
    d.rounded_rectangle([12, 12, w - 13, hh - 13], 26, outline='#ff5a2c', width=9)
    f = h.font('epilogue', 700, 150)
    for i, c in enumerate('KNEIPLE'):
        d.text((w / 2, 130 + i * 176), c, font=f, fill=col, anchor='mm')
    y = hh - 115
    d.line([(45, y), (150, y)], fill='#ff5a2c', width=16)
    d.line([(108, y - 44), (152, y), (108, y + 44)], fill='#ff5a2c', width=16, joint='curve')
    return im


def build():
    import bpy
    l, r = at(28), at(142)
    m, wide = (l + r) / 2, r - l
    front = Y - 0.16
    h.box(m, Y, 2, wide, 0.3, 4, h.mat('#5a2f22', 0.9), 0.004)
    h.sheet([(l, front, 0), (r, front, 0), (r, front, 4), (l, front, 4)], h.mat(image=bricks(), rough=0.92))
    wood = h.mat('#3a2010', 0.45, coat=0.3, wood=True)
    h.box(m, Y, 0.07, wide + 0.03, 0.36, 0.14, wood)
    sw = wide * 0.72
    sh = sw * 7.5
    z = 1.62
    h.box(m, front - 0.03, z, sw + 0.02, 0.06, sh + 0.02, h.mat('#1c130c', 0.4, coat=0.4), 0.008)
    glow = h.mat(image=sign(True), rough=0.4, glow=2.6)
    h.sheet([(m - sw / 2, front - 0.064, z - sh / 2), (m + sw / 2, front - 0.064, z - sh / 2), (m + sw / 2, front - 0.064, z + sh / 2), (m - sw / 2, front - 0.064, z + sh / 2)], glow)
    h.light('AREA', (m, front - 0.35, z), (m, front, z), 0.5, 4, (1, 0.5, 0.2), [])
    # The rope: two posts, and it hangs between them.
    brass = h.mat('#c79a45', 0.22, 1)
    y = Y - 0.12
    posts = (at(178), at(368))
    for x in posts:
        h.rod((x, y, 0.0), (x, y, 0.025), 0.085, brass, 64)
        h.rod((x, y, 0.02), (x, y, 0.72), 0.014, brass, 32)
        h.ball(x, y, 0.745, 0.032, brass)
    red = h.mat('#8c1218', 0.75)
    a, b = posts
    pts = [(a + (b - a) * t, y - 0.02, 0.67 - 0.2 * (1 - (2 * t - 1) ** 2)) for t in np.linspace(0.02, 0.98, 41)]
    for p, q in zip(pts, pts[1:]):
        h.rod(p, q, 0.02, red, 20)
        h.ball(*q, 0.02, red)
    for p, q in ((pts[0], pts[2]), (pts[-3], pts[-1])):
        h.rod(p, q, 0.024, brass)
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, Y, 0))
    bpy.context.object.is_shadow_catcher = True
    h.light('AREA', (0.9, -4.2, 2.5), (0, Y, 1.0), 1.4, 75, (1, 0.86, 0.68), [])
    h.light('AREA', (1.5, -2.2, 2.3), (0, Y, 1.0), 0.4, 14, (1, 0.7, 0.4), [])


h.stage()
import bpy
s = bpy.context.scene
s.render.film_transparent = True
s.render.image_settings.color_mode = 'RGBA'
s.world.node_tree.nodes['Background'].inputs[1].default_value = 0.12
build()
s.render.filepath = '/tmp/absperrung.exr'
bpy.ops.render.render(write_still=True)
im = bpy.data.images.load('/tmp/absperrung.exr', check_existing=False)
a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32)
im.pixels.foreach_get(a)
a = a.reshape(im.size[1], im.size[0], im.channels)[::-1]
alpha = np.clip(a[..., 3:4], 0, 1)
c = a[..., :3] / np.maximum(alpha, 1e-4)
c = np.where(c < 0.55, c, 0.55 + 0.45 * (1 - np.exp(-(c - 0.55) / 0.45)))
v = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-6), 1 / 2.4) - 0.055)
out = Image.fromarray((np.concatenate([np.clip(v, 0, 1), alpha], 2) * 255 + 0.5).astype('uint8'), 'RGBA').resize((h.W, h.H), Image.LANCZOS)
h.OUT.mkdir(parents=True, exist_ok=True)
out.save(h.OUT / 'absperrung.webp', quality=86, method=6)
