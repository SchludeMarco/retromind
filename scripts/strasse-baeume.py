"""The trees along the street to the corner pub (components/StreetTrees.tsx).

Marco, 2027-01-01: "Auf dem Weg sollen Bäume sein und die äste sollen
runterhängen … Die äste sollen sich mit dem wind mit bewegen". Every hanging
branch is a picture of its own, which the app bends with the wind; trunk and crown
are two more. All by plain light: the app colours them by the time of day.

  python3 scripts/strasse-baeume.py OUT_DIR [samples]

Writes OUT_DIR/{stamm,krone,ast1..ast4}.webp, at the size of the street's picture.
"""
import math
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from PIL import Image

OUT = Path(sys.argv[1])
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 48
GREENS = ('#5d7a2c', '#708c35', '#4a6827', '#8a9a3c', '#a39a3a')


def lin(c):
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v) + (1,)


def stage(w, h):
    """One unit is 100 pixels; x to the right, z up, the middle of the picture at 0."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine, s.cycles.samples, s.cycles.use_denoising = 'CYCLES', SAMPLES, True
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.image_settings.file_format, s.render.image_settings.color_mode = 'PNG', 'RGBA'
    s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True
    s.world.node_tree.nodes['Background'].inputs[0].default_value = (0.8, 0.88, 1, 1)
    s.world.node_tree.nodes['Background'].inputs[1].default_value = 0.75
    cam = bpy.data.cameras.new('c')
    cam.type, cam.ortho_scale = 'ORTHO', max(w, h) / 100
    o = bpy.data.objects.new('c', cam)
    s.collection.objects.link(o)
    o.location, o.rotation_euler, s.camera = (0, -30, 0), (math.pi / 2, 0, 0), o
    sun = bpy.data.lights.new('s', 'SUN')
    sun.energy, sun.angle = 3.2, 0.15
    o = bpy.data.objects.new('s', sun)
    o.rotation_euler = (math.radians(38), math.radians(-28), 0)
    s.collection.objects.link(o)


def mat(c, rough=0.8, bark=False):
    m = bpy.data.materials.new('m')
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value, p.inputs['Roughness'].default_value = lin(c), rough
    if bark:
        t, mp, no, r, b = (n.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB', 'Bump'))
        mp.inputs['Scale'].default_value = (9, 9, 1.3)
        no.inputs['Detail'].default_value = 8
        l.new(t.outputs['Object'], mp.inputs['Vector'])
        l.new(mp.outputs['Vector'], no.inputs['Vector'])
        l.new(no.outputs[0], r.inputs[0])
        a = lin(c)
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.38, 0.64
        r.color_ramp.elements[0].color = tuple(x * 0.25 for x in a[:3]) + (1,)
        r.color_ramp.elements[1].color = tuple(x * 1.3 for x in a[:3]) + (1,)
        l.new(r.outputs[0], p.inputs['Base Color'])
        l.new(no.outputs[0], b.inputs['Height'])
        b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = 0.9, 0.12
        l.new(b.outputs[0], p.inputs['Normal'])
    return m


def tube(pts, m):
    """A branch through the points (x, y, z, radius)."""
    c = bpy.data.curves.new('b', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = '3D', 1, 6, True
    sp = c.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for b, (x, y, z, r) in zip(sp.bezier_points, pts):
        b.co, b.radius, b.handle_left_type, b.handle_right_type = (x, y, z), r, 'AUTO', 'AUTO'
    c.materials.append(m)
    bpy.context.collection.objects.link(bpy.data.objects.new('b', c))


def leaves(spots, ms, rng):
    """Slender leaves, each at (x, y, z), hanging along the angle a, so long."""
    v, f, k = [], [], []
    for x, y, z, a, ln in spots:
        t = rng.uniform(-1.1, 1.1)
        dx, dz = math.sin(a), -math.cos(a)
        nx, ny, nz = math.cos(t) * -dz, math.sin(t), math.cos(t) * dx
        q = ln * rng.uniform(0.11, 0.16)
        i = len(v)
        for s, b in ((0, 0), (0.3, 0.85), (0.6, 0.8), (1, 0)):
            cx, cz = x + dx * ln * s, z + dz * ln * s
            v += [(cx - nx * q * b, y - ny * q * b, cz - nz * q * b), (cx + nx * q * b, y + ny * q * b, cz + nz * q * b)]
        f += [(i, i + 1, i + 3, i + 2), (i + 2, i + 3, i + 5, i + 4), (i + 4, i + 5, i + 7, i + 6)]
        k += [rng.choices(range(len(ms)), (5, 5, 4, 2, 1))[0]] * 3
    me = bpy.data.meshes.new('l')
    me.from_pydata(v, [], f)
    for m in ms:
        me.materials.append(m)
    me.polygons.foreach_set('material_index', k)
    bpy.context.collection.objects.link(bpy.data.objects.new('l', me))


def shoot(name):
    s = bpy.context.scene
    s.render.filepath = f'/tmp/baum-{name}.png'
    bpy.ops.render.render(write_still=True)
    OUT.mkdir(parents=True, exist_ok=True)
    im = Image.open(s.render.filepath)
    im.save(OUT / f'{name}.webp', quality=82, alpha_quality=88, method=6)
    print(name, im.size, im.getbbox(), flush=True)


def branch(i):
    """150 x 620: it hangs from the middle of the upper edge."""
    rng = random.Random(40 + i)
    stage(150, 620)
    wood = mat('#4c3c20')
    ms = [mat(c, 0.55) for c in GREENS]
    spots = []
    for n in range(3):
        ln = (6.0, 4.6, 3.3)[n] * rng.uniform(0.92, 1)
        side = (n - 1) * 0.24 + rng.uniform(-0.06, 0.06)
        bend = rng.uniform(-0.12, 0.12)
        line = lambda t: (side * min(1, t * 2.4) + bend * math.sin(t * 5), 0.1 * n, 3.1 - t * ln)
        tube([(*line(t), 0.034 * (1 - 0.8 * t)) for t in np.linspace(0, 1, 9)], wood)
        t = 0.02
        while t < 1:
            x, y, z = line(t)
            s = rng.choice((-1, 1))
            spots.append((x, y + rng.uniform(-0.1, 0.1), z, s * rng.uniform(0.25, 0.85), rng.uniform(0.3, 0.5) * (1 - 0.35 * t)))
            t += rng.uniform(0.006, 0.014)
    leaves([p for p in spots if p[2] - p[4] > -3.08], ms, rng)
    shoot(f'ast{i}')


def crown():
    """940 x 330, thick above, thinning out below; what hangs begins in it."""
    rng = random.Random(9)
    stage(940, 330)
    ms = [mat(c, 0.55) for c in GREENS]
    spots = []
    for _ in range(5200):
        x = rng.uniform(-4.4, 4.4)
        low = 1.5 - 2.5 * math.sqrt(max(0, 1 - (x / 4.5) ** 2)) + 0.3 * math.sin(x * 3.1) + 0.2 * math.sin(x * 7.3)
        z = 1.75 - (1.75 - low) * rng.random() ** 0.8
        spots.append((x, rng.uniform(-1.2, 1.2), z, rng.gauss(0, 0.6), rng.uniform(0.28, 0.5)))
    leaves([p for p in spots if p[2] - p[4] > -1.6], ms, rng)
    shoot('krone')


def trunk():
    """520 x 1010: from the pavement up into the crown."""
    stage(520, 1010)
    bark = mat('#6a5438', 0.95, True)
    tube([(0.1, 0, -4.75, 0.42), (0.02, 0, -4.2, 0.3), (-0.06, 0, -2.4, 0.25), (0.08, 0, -0.4, 0.23), (0.02, 0, 1.4, 0.22), (-0.25, 0, 3.2, 0.17), (-0.5, 0, 5.2, 0.13)], bark)
    for a, b, r in ((-0.55, -4.86, 0.13), (0.62, -4.84, 0.14), (0.2, -4.9, 0.15)):
        tube([(0, -0.1, -4.35, r * 1.2), (a * 0.55, -0.25, -4.66, r), (a, -0.3, b, r * 0.3)], bark)
    for side, z0, x1, z1 in ((1, 0.9, 2.5, 3.9), (-1, 1.7, 2.5, 4.3), (1, 2.5, 1.2, 5.2), (-1, 0.1, 1.9, 2.6)):
        tube([(0.02 - 0.1 * max(0, z0 - 1.4), 0, z0, 0.16), (side * x1 * 0.35, -0.1, z0 + (z1 - z0) * 0.5, 0.11), (side * x1, -0.15, z1, 0.05)], bark)
    shoot('stamm')


for i in range(1, 5):
    branch(i)
crown()
trunk()
