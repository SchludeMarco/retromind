"""The three boom boxes on the street to the corner pub (components/StreetRadio.tsx).

Marco, 2027-01-01: music was everything in his youth, so it is "Teil der Reise zur
Kneipe". Like the street they grow old on the way: new and silver, black and full of
stickers, rusty and taped together.

  python3 scripts/strasse-radio.py OUT_DIR [samples]

Writes OUT_DIR/radio{1,2,3}.webp, 480 x 340. The middles of the speakers are at
(118, 222) and (362, 222) with a radius of 62.
"""
import math
import random
import sys
from pathlib import Path

import bpy
from PIL import Image, ImageDraw, ImageFont

OUT = Path(sys.argv[1])
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 64
W, H = 480, 340


def lin(c):
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v) + (1,)


def stage():
    """One unit is 100 pixels; x right, z up, the eye in front at negative y."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine, s.cycles.samples, s.cycles.use_denoising = 'CYCLES', SAMPLES, True
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    s.render.resolution_x, s.render.resolution_y = W, H
    s.render.image_settings.file_format, s.render.image_settings.color_mode = 'PNG', 'RGBA'
    s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True
    bg = s.world.node_tree.nodes['Background'].inputs
    bg[0].default_value, bg[1].default_value = (0.8, 0.88, 1, 1), 0.6
    cam = bpy.data.cameras.new('c')
    cam.type, cam.ortho_scale = 'ORTHO', W / 100
    o = bpy.data.objects.new('c', cam)
    s.collection.objects.link(o)
    o.location, o.rotation_euler, s.camera = (0, -20, 1.7), (math.pi / 2, 0, 0), o
    sun = bpy.data.lights.new('s', 'SUN')
    sun.energy, sun.angle = 3, 0.2
    o = bpy.data.objects.new('s', sun)
    o.rotation_euler = (math.radians(48), math.radians(-24), 0)
    s.collection.objects.link(o)


def mat(c, rough=0.5, metal=0.0, rust=0.0, image=None, glow=0):
    m = bpy.data.materials.new('m')
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value, p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value = lin(c), rough, metal
    if glow:
        p.inputs['Emission Color'].default_value, p.inputs['Emission Strength'].default_value = lin(c), glow
    if image:
        t = n.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(image)
        l.new(t.outputs[0], p.inputs['Base Color'])
    if rust:
        t, no, r = (n.new('ShaderNode' + k) for k in ('TexCoord', 'TexNoise', 'ValToRGB'))
        no.inputs['Scale'].default_value, no.inputs['Detail'].default_value = 1.9, 9
        l.new(t.outputs['Object'], no.inputs['Vector'])
        l.new(no.outputs[0], r.inputs[0])
        a, b = r.color_ramp.elements
        a.position, b.position = 0.62 - rust * 0.25, 0.68 - rust * 0.2
        a.color, b.color = lin(c), lin('#6d3a1c')
        l.new(r.outputs[0], p.inputs['Base Color'])
    return m


def add(o, m, bevel=0.0):
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments = bevel, 4
    for f in o.data.polygons:
        f.use_smooth = bool(bevel)
    return o


def box(x, y, z, w, d, h, m, bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    o = bpy.context.object
    o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, scale=True)
    return add(o, m, bevel)


def disc(x, y, z, r, d, m, bevel=0.02):
    bpy.ops.mesh.primitive_cylinder_add(vertices=72, radius=r, depth=d, location=(x, y, z), rotation=(math.pi / 2, 0, 0))
    return add(bpy.context.object, m, bevel)


def ring(x, y, z, r, t, m):
    bpy.ops.mesh.primitive_torus_add(major_segments=72, minor_segments=14, major_radius=r, minor_radius=t, location=(x, y, z), rotation=(math.pi / 2, 0, 0))
    return add(bpy.context.object, m, 0.001)


def sticker(text, bg, fg, x, z, w, h, turn):
    im = Image.new('RGB', (360, int(360 * h / w)), bg)
    d = ImageDraw.Draw(im)
    f = ImageFont.load_default(size=int(im.height * 0.56))
    d.text((im.width / 2, im.height / 2), text, fill=fg, font=f, anchor='mm', stroke_width=3, stroke_fill=fg)
    p = f'/tmp/sticker-{abs(hash(text)) % 9999}.png'
    im.save(p)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, -0.512, z), rotation=(math.pi / 2, turn, 0))
    o = bpy.context.object
    o.scale = (w, h, 1)
    add(o, mat('#ffffff', 0.5, image=p))


def radio(i):
    stage()
    rng = random.Random(i)
    body = (mat('#b9bec4', 0.28, 0.75), mat('#1d1e22', 0.42), mat('#54514c', 0.75, 0.2, 0.8))[i]
    trim = (mat('#2b2e33', 0.4), mat('#8b1a1a', 0.45), mat('#2a2521', 0.8, 0, 0.5))[i]
    steel = (mat('#e4e8ec', 0.15, 1), mat('#9da1a6', 0.3, 1), mat('#6f6257', 0.7, 0.6, 0.7))[i]
    black = mat('#0c0c0e', 0.85)
    cone = mat('#26272b', 0.7)
    box(0, 0, 1.18, 4.4, 1, 2.1, body, 0.1)
    box(0, -0.5, 1.98, 4.1, 0.03, 0.3, trim, 0.01)
    for s in (-1, 1):
        x = s * 1.22
        disc(x, -0.5, 1.18, 0.7, 0.06, steel)
        disc(x, -0.535, 1.18, 0.62, 0.04, black)
        ring(x, -0.56, 1.18, 0.54, 0.05, cone)
        ring(x, -0.55, 1.18, 0.36, 0.045, cone)
        o = disc(x, -0.55, 1.18, 0.2, 0.05, steel if i < 2 else black, 0.03)
        for a in range(4):
            q = a * math.pi / 2 + math.pi / 4
            disc(x + 0.665 * math.cos(q), -0.54, 1.18 + 0.665 * math.sin(q), 0.025, 0.04, black, 0.005)
    # The cassette deck, its window and keys; the dial over it, lit.
    box(0, -0.5, 1.02, 0.86, 0.08, 0.78, trim, 0.03)
    box(0, -0.545, 1.08, 0.64, 0.03, 0.42, mat('#15181c', 0.12), 0.02)
    for s in (-1, 1):
        ring(s * 0.16, -0.565, 1.08, 0.075, 0.018, mat('#d8d2c4', 0.5))
    for k in range(6):
        if i == 2 and k == 3:
            continue
        box(-0.34 + k * 0.136, -0.56, 0.5, 0.11, 0.1, 0.13, steel if k != 5 else mat('#c2261d', 0.4), 0.012)
    box(-0.35, -0.525, 1.98, 1.7, 0.02, 0.15, mat('#ffb648' if i < 2 else '#8a5a22', 0.3, glow=1.4 if i < 2 else 0.3), 0.005)
    box(-0.1 - i * 0.3, -0.54, 1.98, 0.025, 0.02, 0.18, mat('#c2261d', 0.4), 0.002)
    for k in range(3):
        disc(0.95 + k * 0.36, -0.55, 1.98, 0.105, 0.14, steel, 0.02)
    # Handle and aerial.
    for s in (-1, 1):
        box(s * 1.85, 0, 2.48, 0.16, 0.24, 0.66, trim, 0.03)
    o = box(0, 0, 2.78, 3.86, 0.26, 0.16, steel, 0.05)
    if i == 2:
        o.rotation_euler = (0, math.radians(2.4), 0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.018, depth=1.5, location=(1.72 - 0.35 * (i < 2), 0.3, 2.66), rotation=(0, math.radians(-38 if i < 2 else 62), 0))
    add(bpy.context.object, steel)
    for s in (-1, 1):
        box(s * 1.6, 0, 0.08, 0.4, 0.7, 0.1, black, 0.02)
    if i == 1:
        sticker('EMO', '#e8186d', '#ffffff', -1.9, 0.38, 0.46, 0.2, 0.18)
        sticker('METAL', '#f2f2f2', '#111111', 1.74, 0.36, 0.62, 0.22, -0.12)
        sticker('XXX', '#111111', '#ffe14a', 0.02, 1.62, 0.5, 0.2, -0.05)
        sticker('LOUD!', '#ffe14a', '#b3131b', -0.58, 0.34, 0.5, 0.18, -0.08)
    if i == 2:
        tape = mat('#8f9496', 0.45, 0.3)
        for x, z, a in ((-0.56, 1.1, 0.1), (0.57, 0.9, -0.14), (2.0, 1.75, 0.7)):
            box(x, -0.505, z, 0.2, 0.03, 1.1 if abs(x) < 1 else 0.7, tape, 0.004).rotation_euler = (0, a, 0)
    s = bpy.context.scene
    s.render.filepath = f'/tmp/radio{i}.png'
    bpy.ops.render.render(write_still=True)
    OUT.mkdir(parents=True, exist_ok=True)
    im = Image.open(s.render.filepath)
    im.save(OUT / f'radio{i + 1}.webp', quality=86, method=6)
    print('radio', i + 1, im.getbbox(), flush=True)


for i in range(3):
    radio(i)
