"""The things on the walls of the Stube, typical of their decade (lib/wallThings.ts).

Marco, 2026-12-24: "Für die entsprechenden Jahrzehnte sollten die typischen
Gegenstände für die entsprechende Zeit an die Wände in der Stube gehängt werden".

Modelled and rendered here with Blender (pip install bpy), lit like the photos:
daylight from the window on the right, with their own shadow on the wall.

    python scripts/stube-wall.py [name ...] [--quick]

Writes public/stube/wand/<name>.png (then: scripts/stube-wall-webp.py).
Units: 1 = 100 px of the room photos. The wall is y = 0, the viewer sits at -y.
"""
import math
import os
import sys
import bpy
import numpy as np
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'stube', 'wand')
QUICK = '--quick' in sys.argv
PX = 150        # pixels per unit
AIR = 0.28      # room for the shadow around the thing
pi, sin, cos = math.pi, math.sin, math.cos


def lin(c):
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v) + (1,)


def mat(color='#ffffff', rough=0.5, metal=0.0, glow=0.0, coat=0.0, bump=None, image=None, aniso=0.0):
    m = bpy.data.materials.new('m')
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    p = n['Principled BSDF']
    p.inputs['Base Color'].default_value = lin(color)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Anisotropic'].default_value = aniso
    if glow:
        p.inputs['Emission Color'].default_value = lin(color)
        p.inputs['Emission Strength'].default_value = glow
    if image is not None:
        h, w = image.shape[:2]
        im = bpy.data.images.new('i', w, h, alpha=True)
        rgba = np.ones((h, w, 4), np.float32)
        rgba[:, :, :3] = image[::-1] / 255
        im.pixels.foreach_set(rgba.ravel())
        im.pack()
        t = n.new('ShaderNodeTexImage')
        t.image = im
        l.new(t.outputs['Color'], p.inputs['Base Color'])
        if glow:
            l.new(t.outputs['Color'], p.inputs['Emission Color'])
    if bump == 'wood':
        w = n.new('ShaderNodeTexNoise')
        c = n.new('ShaderNodeTexCoord')
        s = n.new('ShaderNodeMapping')
        s.inputs['Scale'].default_value = (14, 14, 1.2)
        l.new(c.outputs['Object'], s.inputs['Vector'])
        l.new(s.outputs['Vector'], w.inputs['Vector'])
        w.inputs['Detail'].default_value = 6
        r = n.new('ShaderNodeValToRGB')
        a = lin(color)
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.32, 0.7
        r.color_ramp.elements[0].color = tuple(x * 0.45 for x in a[:3]) + (1,)
        r.color_ramp.elements[1].color = tuple(min(1, x * 1.25) for x in a[:3]) + (1,)
        l.new(w.outputs['Fac'], r.inputs['Fac'])
        l.new(r.outputs['Color'], p.inputs['Base Color'])
    if bump == 'grooves':
        w = n.new('ShaderNodeTexWave')
        w.wave_type, w.rings_direction = 'RINGS', 'Z'
        c = n.new('ShaderNodeTexCoord')
        l.new(c.outputs['Object'], w.inputs['Vector'])
        w.inputs['Scale'].default_value = 26
        b = n.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = 0.35
        b.inputs['Distance'].default_value = 0.01
        l.new(w.outputs['Fac'], b.inputs['Height'])
        l.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


def put(o, m, smooth=True, bevel=0.0):
    o.data.materials.clear()
    o.data.materials.append(m)
    if smooth and hasattr(o.data, 'polygons'):
        for f in o.data.polygons:
            f.use_smooth = True
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments = bevel, 4
        b.limit_method = 'ANGLE'
    if hasattr(o.data, 'polygons'):
        w = o.modifiers.new('w', 'WEIGHTED_NORMAL')
        w.keep_sharp = True
    return o


def disc(x, z, r, m, y=0.0, d=0.08, bevel=0.015, n=96):
    """A flat cylinder facing the viewer; y: its back, d: how thick."""
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, vertices=n, location=(x, -y - d / 2, z), rotation=(pi / 2, 0, 0))
    return put(bpy.context.object, m, bevel=bevel)


def box(x, z, w, h, m, y=0.0, d=0.1, a=0.0, bevel=0.015):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -y - d / 2, z), rotation=(0, a, 0))
    o = bpy.context.object
    o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return put(o, m, smooth=False, bevel=min(bevel, w / 3, h / 3, d / 3))


def ball(x, z, r, m, y=0.0, s=(1, 1, 1), a=0.0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=48, ring_count=24, location=(x, -y, z), rotation=(0, a, 0))
    o = bpy.context.object
    o.scale = s
    return put(o, m)


def ring(x, z, r, t, m, y=0.0):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=128, minor_segments=20, location=(x, -y, z), rotation=(pi / 2, 0, 0))
    return put(bpy.context.object, m)


def tube(points, t, m, closed=False, smooth=False):
    """A round wire through points (x, y towards the viewer, z)."""
    c = bpy.data.curves.new('c', 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth, c.bevel_resolution, c.use_fill_caps = t, 6, True
    s = c.splines.new('NURBS' if smooth else 'POLY')
    s.points.add(len(points) - 1)
    for p, (x, y, z) in zip(s.points, points):
        p.co = (x, -y, z, 1)
    if smooth:
        s.use_endpoint_u, s.order_u = True, 4
    s.use_cyclic_u = closed
    o = bpy.data.objects.new('c', c)
    bpy.context.collection.objects.link(o)
    return put(o, m)


def plate(points, m, y=0.0, d=0.06, bevel=0.015, holes=()):
    """An outline (x, z) cut out of a board."""
    c = bpy.data.curves.new('p', 'CURVE')
    c.dimensions, c.fill_mode = '2D', 'BOTH'
    c.extrude, c.bevel_depth, c.bevel_resolution = max(0.001, d / 2 - bevel), bevel, 3
    for ps in (points, *holes):
        s = c.splines.new('POLY')
        s.points.add(len(ps) - 1)
        for p, (x, z) in zip(s.points, ps):
            p.co = (x, z, 0, 1)
        s.use_cyclic_u = True
    o = bpy.data.objects.new('p', c)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = (pi / 2, 0, 0)
    o.location = (0, -y - d / 2, 0)
    return put(o, m)


def word(text, x, z, size, m, y=0.0, d=0.05, bevel=0.008, a=0.0):
    c = bpy.data.curves.new('t', 'FONT')
    c.body, c.size, c.align_x, c.align_y = text, size, 'CENTER', 'CENTER'
    font = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
    if os.path.exists(font):
        c.font = bpy.data.fonts.load(font, check_existing=True)
    c.extrude, c.bevel_depth = d / 2, bevel
    o = bpy.data.objects.new('t', c)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = (pi / 2, a, 0)
    o.location = (x, -y - d / 2, z)
    return put(o, m)


def smoothed(points, n=8):
    """Closed Catmull-Rom curve through points."""
    out = []
    k = len(points)
    for i in range(k):
        p0, p1, p2, p3 = (np.array(points[(i + j) % k], float) for j in (-1, 0, 1, 2))
        for q in range(n):
            t = q / n
            out.append(tuple(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)))
    return out


def hands(x, z, r, m, y, h=10, mi=9, sec=None):
    for a, ln, w in (((h + mi / 60) / 12, 0.55, 0.05), (mi / 60, 0.8, 0.035)):
        t = a * 2 * pi
        box(x + sin(t) * r * ln * 0.42, z + cos(t) * r * ln * 0.42, r * w * 1.6, r * ln, m, y=y, d=0.015, a=t, bevel=0.004)
    if sec:
        t = 0.62 * 2 * pi
        box(x + sin(t) * r * 0.3, z + cos(t) * r * 0.3, r * 0.025, r * 1.0, sec, y=y + 0.02, d=0.01, a=t, bevel=0.002)
    disc(x, z, r * 0.06, sec or m, y=y, d=0.05)


BRASS = lambda: mat('#d9a441', 0.25, 1)
CHROME = lambda: mat('#dfe3ea', 0.12, 1)
BLACK = lambda: mat('#141416', 0.35, coat=0.4)

# --- the sixties -------------------------------------------------------------


def sonnenuhr():
    b, w = BRASS(), mat('#8a4b22', 0.4, bump='wood')
    for i in range(24):
        a = i * pi / 12
        ln = 0.95 if i % 2 else 0.72
        m = b if i % 2 else w
        box(sin(a) * (0.28 + ln / 2 - 0.1), cos(a) * (0.28 + ln / 2 - 0.1), 0.035 if i % 2 else 0.06, ln - 0.15, m, y=0.05, d=0.035, a=a)
        if i % 2:
            ball(sin(a) * 0.98, cos(a) * 0.98, 0.04, b, y=0.07)
    disc(0, 0, 0.37, b, y=0.03, d=0.1)
    disc(0, 0, 0.32, mat('#f7efdc', 0.4), y=0.07, d=0.07)
    for i in range(12):
        a = i * pi / 6
        box(sin(a) * 0.26, cos(a) * 0.26, 0.018, 0.06, b, y=0.14, d=0.01, a=a, bevel=0.002)
    hands(0, 0, 0.27, mat('#2b1a10', 0.4), 0.15)
    return 2.1, 2.1


def vinyl(r, label, hole=0.02, body='#0d0d0f'):
    disc(0, 0, r, mat(body, 0.22, bump='grooves', aniso=0.6, metal=0.9 if body != '#0d0d0f' else 0), y=0.05, d=0.03, bevel=0.008, n=160)
    disc(0, 0, r * 0.36, mat(label, 0.55), y=0.05, d=0.036, bevel=0.002)
    ring(0, 0, r * 0.29, 0.004, mat('#fff3d6', 0.5), y=0.087)
    disc(0, 0, hole, mat('#20140c', 0.9), y=0.05, d=0.039, bevel=0)


def single():
    vinyl(0.5, '#d8342a', hole=0.1)
    for s in (-1, 1):
        box(s * 0.135, 0, 0.025, 0.09, mat('#fff3d6', 0.5), y=0.086, d=0.004, bevel=0.001)
    word('45', 0, 0.137, 0.075, mat('#fff3d6', 0.5), y=0.086, d=0.004, bevel=0)
    return 1.1, 1.1


def rakete():
    red, cream, steel = mat('#d8342a', 0.25, coat=0.7), mat('#f5ead2', 0.3, coat=0.6), CHROME()
    prof = [(0.0, 0.95), (0.05, 0.85), (0.12, 0.68), (0.19, 0.45), (0.225, 0.2), (0.23, -0.05), (0.21, -0.3), (0.16, -0.5), (0.13, -0.56)]
    import bmesh
    for lo, hi, m in ((0.45, 1.0, red), (-0.3, 0.451, cream), (-0.6, -0.299, red)):
        ps = [p for p in prof if lo <= p[1] <= hi]
        me = bpy.data.meshes.new('r')
        bm = bmesh.new()
        rows = [[bm.verts.new((r * cos(a * pi / 24), r * sin(a * pi / 24), z)) for a in range(48)] for r, z in ps]
        for u, v in zip(rows, rows[1:]):
            for i in range(48):
                bm.faces.new((u[i], u[(i + 1) % 48], v[(i + 1) % 48], v[i]))
        bm.normal_update()
        bm.to_mesh(me)
        o = bpy.data.objects.new('r', me)
        bpy.context.collection.objects.link(o)
        o.location = (0, -0.26, 0)
        put(o, m)
        s = o.modifiers.new('s', 'SUBSURF')
        s.levels = s.render_levels = 2
    ring(0, 0.2, 0.1, 0.022, steel, y=0.47)
    disc(0, 0.2, 0.095, mat('#6fb8e8', 0.08, coat=1), y=0.44, d=0.035)
    for s in (-1, 1):
        plate(smoothed([(s * 0.18, -0.2), (s * 0.34, -0.42), (s * 0.42, -0.82), (s * 0.3, -0.62), (s * 0.17, -0.52)]), red, y=0.23, d=0.06)
    plate([(-0.03, -0.2), (0.03, -0.2), (0.035, -0.72), (-0.035, -0.72)], red, y=0.42, d=0.08)
    fire = mat('#ff9a1f', 0.5, glow=1.2)
    ball(0, -0.72, 0.1, fire, y=0.26, s=(1, 1, 2.2))
    turn(0.42)
    return 1.35, 2.0


def peace():
    m = mat('#e8761e', 0.3, coat=0.6)
    ring(0, 0, 0.47, 0.055, m, y=0.09)
    box(0, 0, 0.1, 0.94, m, y=0.04, d=0.1, bevel=0.03)
    for s in (-1, 1):
        box(s * 0.165, -0.165, 0.1, 0.46, m, y=0.04, d=0.1, a=-s * pi / 4, bevel=0.03)
    colors = ['#f6d32d', '#ff5fa2', '#fff7e6', '#6cc24a']
    for i in range(9):
        a = i * 2 * pi / 9 + 0.2
        flower(0.47 * sin(a), 0.47 * cos(a), 0.1, colors[i % 4], y=0.15)
    return 1.2, 1.2


def flower(x, z, r, color, y=0.05, core='#f2a81d', n=8):
    m = mat(color, 0.5)
    for i in range(n):
        a = i * 2 * pi / n
        ball(x + sin(a) * r * 0.6, z + cos(a) * r * 0.6, r * 0.42, m, y=y, s=(0.62, 0.22, 1), a=a)
    ball(x, z, r * 0.3, mat(core, 0.6), y=y + r * 0.12, s=(1, 0.6, 1))


def prilblumen():
    flower(-0.38, 0.22, 0.42, '#f0781e', core='#ffe14d')
    flower(0.36, 0.36, 0.33, '#f6cf2b', core='#e2461f')
    flower(0.16, -0.36, 0.38, '#fff4df', core='#f0781e')
    return 1.75, 1.6


# --- the seventies -----------------------------------------------------------


def discokugel():
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, segments=40, ring_count=22, location=(0, -0.52, -0.2))
    o = bpy.context.object
    m = mat('#e8eef6', 0.06, 1)
    o.data.materials.append(m)
    rng = np.random.default_rng(7)
    e = o.modifiers.new('e', 'EDGE_SPLIT')
    e.split_angle = 0
    s = o.modifiers.new('s', 'SOLIDIFY')
    s.thickness = 0.02
    for v in o.data.vertices:
        v.co += Vector(rng.normal(0, 0.004, 3))
    for k, c in enumerate(('#ff5fa2', '#ffb01f', '#6fd3ff')):
        o.data.materials.append(mat(c, 0.08, 1))
    for f in o.data.polygons:
        if rng.random() < 0.2:
            f.material_index = int(rng.integers(1, 4))
    disc(0, 0.29, 0.07, CHROME(), y=0.45, d=0.14)
    tube([(0, 0.52, 0.3), (0, 0.5, 0.62), (0, 0.05, 0.92)], 0.008, mat('#c9c9cf', 0.4, 0.6))
    ball(0, 0.92, 0.035, BRASS(), y=0.04)
    return 1.3, 1.95


def orangenuhr():
    o = mat('#f0641e', 0.18, coat=0.9)
    disc(0, 0, 0.6, o, y=0.0, d=0.16, bevel=0.07)
    ring(0, 0, 0.53, 0.07, o, y=0.15)
    disc(0, 0, 0.47, mat('#fbf3e0', 0.35), y=0.08, d=0.09)
    for i in range(12):
        a = i * pi / 6
        word(str(i or 12), sin(a) * 0.37, cos(a) * 0.37, 0.13, mat('#5a2a12', 0.5), y=0.171, d=0.004, bevel=0)
    hands(0, 0, 0.38, mat('#5a2a12', 0.4), 0.18, h=2, mi=50, sec=mat('#f0641e', 0.4))
    return 1.35, 1.35


def langspielplatte():
    vinyl(0.6, '#f0a21e')
    word('70', 0, 0.12, 0.11, mat('#7a2f12', 0.5), y=0.086, d=0.004, bevel=0)
    return 1.3, 1.3


def drachen():
    c = ['#e2461f', '#f6cf2b', '#2f8fd0', '#58a83c']
    for i, ps in enumerate((((0, 0.8), (0, 0.2), (-0.52, 0.2)), ((0, 0.8), (0.52, 0.2), (0, 0.2)), ((0, 0.2), (0.52, 0.2), (0, -0.62)), ((0, 0.2), (0, -0.62), (-0.52, 0.2)))):
        plate(list(ps), mat(c[i], 0.6), y=0.07, d=0.012, bevel=0.003)
    w = mat('#c98d4f', 0.5)
    tube([(0, 0.05, 0.82), (0, 0.05, -0.64)], 0.014, w)
    tube([(-0.54, 0.05, 0.2), (0.54, 0.05, 0.2)], 0.014, w)
    tail = [(0.13 * sin(i * 0.9), 0.04, -0.62 - i * 0.09) for i in range(9)]
    tube(tail, 0.007, mat('#f5ead2', 0.8), smooth=True)
    for i, k in enumerate((2, 4, 6, 8)):
        x, _, z = tail[k]
        for s in (-1, 1):
            plate([(x, z), (x + s * 0.1, z + 0.06), (x + s * 0.1, z - 0.06)], mat(c[i], 0.6), y=0.05, d=0.012, bevel=0.003)
    turn(0.22)
    return 1.5, 2.3


# --- the eighties ------------------------------------------------------------


def kassette():
    body = mat('#23232a', 0.3, coat=0.5)
    box(0, 0, 1.5, 0.96, body, y=0.02, d=0.14, bevel=0.04)
    box(0, 0.08, 1.3, 0.62, mat('#fdf3df', 0.5), y=0.12, d=0.05, bevel=0.02)
    for i, c in enumerate(('#ff2fa0', '#ff8a1f', '#ffe11f', '#19c8f0')):
        box(0, 0.0 - i * 0.055, 1.3, 0.055, mat(c, 0.5), y=0.13, d=0.044, bevel=0.002)
    box(0, 0.02, 0.76, 0.24, mat('#121216', 0.25, coat=0.8), y=0.14, d=0.045, bevel=0.03)
    for s in (-1, 1):
        ring(s * 0.24, 0.02, 0.075, 0.022, mat('#f3f3f5', 0.3), y=0.19)
        for i in range(6):
            a = i * pi / 3
            box(s * 0.24 + sin(a) * 0.055, 0.02 + cos(a) * 0.055, 0.014, 0.03, mat('#f3f3f5', 0.3), y=0.18, d=0.015, a=a, bevel=0.002)
        for z in (-0.41, 0.41):
            disc(s * 0.68, z, 0.025, CHROME(), y=0.15, d=0.015, bevel=0.004)
    word('MIX 86', 0, 0.28, 0.14, mat('#23232a', 0.5), y=0.168, d=0.004, bevel=0)
    plate([(-0.5, -0.48), (0.5, -0.48), (0.42, -0.27), (-0.42, -0.27)], body, y=0.1, d=0.1, bevel=0.015)
    for s in (-0.28, 0.28):
        disc(s, -0.38, 0.035, mat('#060608', 0.9), y=0.19, d=0.012, bevel=0)
    turn(-0.1)
    return 1.75, 1.3


def armbanduhr():
    band, band2 = mat('#ff3f8e', 0.35, coat=0.3), mat('#19b8c8', 0.35, coat=0.3)
    for s, m in ((1, band), (-1, band2)):
        for i in range(8):
            w = 0.46 - i * 0.012
            box(0, s * (0.5 + i * 0.125), w, 0.112, m, y=0.03, d=0.06, bevel=0.02)
        if s < 0:
            for i in range(5):
                disc(0, -0.75 - i * 0.125, 0.022, mat('#0b5560', 0.8), y=0.08, d=0.013, bevel=0)
    tube([(-0.24, 0.07, 1.48), (-0.24, 0.07, 1.6), (0.24, 0.07, 1.6), (0.24, 0.07, 1.48)], 0.022, CHROME())
    disc(0, 0, 0.5, mat('#ffe11f', 0.25, coat=0.6), y=0.02, d=0.16, bevel=0.05)
    disc(0, 0, 0.42, mat('#fffdf6', 0.35), y=0.1, d=0.09)
    cols = ['#ff3f8e', '#19b8c8', '#23232a']
    for i in range(12):
        a = i * pi / 6
        if i % 3:
            disc(sin(a) * 0.33, cos(a) * 0.33, 0.03, mat(cols[i % 2], 0.4), y=0.19, d=0.012, bevel=0.002)
        else:
            plate([(sin(a + q * 2.094) * 0.055 + sin(a) * 0.32, cos(a + q * 2.094) * 0.055 + cos(a) * 0.32) for q in range(3)], mat('#23232a', 0.4), y=0.19, d=0.012, bevel=0.002)
    hands(0, 0, 0.36, mat('#23232a', 0.3), 0.2, h=10, mi=10, sec=mat('#ff3f8e', 0.4))
    box(0.52, 0, 0.07, 0.12, CHROME(), y=0.06, d=0.08)
    return 1.25, 3.3


def pixelherz():
    rows = ['.XX.XX.', 'XOXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...']
    m, w = mat('#ff2f5e', 0.25, coat=0.6), mat('#ffd7e0', 0.25, coat=0.6)
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c != '.':
                box((i - 3) * 0.17, (2.5 - j) * 0.17, 0.165, 0.165, w if c == 'O' else m, y=0.02, d=0.15, bevel=0.018)
    return 1.35, 1.15


def blitz():
    p = [(0.14, 0.72), (-0.3, -0.06), (-0.02, -0.06), (-0.16, -0.72), (0.32, 0.14), (0.04, 0.14), (0.2, 0.72)]
    tube([(x, 0.12, z) for x, z in p], 0.028, mat('#ff2fb0', 0.3, glow=1.1), closed=True)
    tube([(x * 1.38 - 0.0, 0.1, z * 1.17) for x, z in p], 0.02, mat('#12b8ff', 0.3, glow=1.1), closed=True)
    for x, z in ((0.02, 0.55), (0.02, -0.5)):
        box(x, z, 0.05, 0.05, mat('#e8e8ee', 0.2), y=0, d=0.1)
    return 1.1, 1.95


# --- the nineties ------------------------------------------------------------


def rainbow_disc(n=512, shift=0.0):
    import colorsys
    y, x = np.mgrid[-1:1:n * 1j, -1:1:n * 1j]
    a, r = np.arctan2(y, x), np.hypot(x, y)
    f = np.abs(np.sin(a * 2 + shift)) ** 3
    hue = (r * 1.5 + shift) % 1
    k = np.stack([np.clip(np.abs((hue * 6 + o) % 6 - 3) - 1, 0, 1) for o in (0, 4, 2)], -1)
    img = 225 * (1 - f[..., None] * 0.7) + k * 255 * f[..., None] * 0.7
    return np.clip(img, 0, 255)


def cds():
    line = mat('#d8d8de', 0.5)
    tube([(0, 0.05, 1.35), (0, 0.05, -1.25)], 0.006, line)
    for i, z in enumerate((0.82, 0.0, -0.82)):
        o = plate([(0.38 * cos(t * pi / 48), 0.38 * sin(t * pi / 48)) for t in range(96)], mat('#ffffff', 0.15, 0.35, image=rainbow_disc(shift=i * 0.9 + 0.3)), y=0.05, d=0.02, bevel=0.004,
                  holes=[[(0.055 * cos(-t * pi / 16), 0.055 * sin(-t * pi / 16)) for t in range(32)]])
        o = uv_front(o, 0.38)
        o.location.z = z
        o.location.x = (0.03, -0.03, 0.02)[i]
        o.rotation_euler = (pi / 2, 0, (0.18, -0.22, 0.12)[i])
        ring((0.03, -0.03, 0.02)[i], z, 0.1, 0.006, mat('#b9bcc6', 0.3, 0.6), y=0.075)
    return 0.95, 2.75


def uv_front(o, r):
    """Curve to mesh with the picture laid over its front."""
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    uv = me.uv_layers.new(name='uv') if not me.uv_layers else me.uv_layers[0]
    for l in me.loops:
        v = me.vertices[l.vertex_index].co
        uv.data[l.index].uv = (v.x / r / 2 + 0.5, v.y / r / 2 + 0.5)
    n = bpy.data.objects.new('m', me)
    n.matrix_world = o.matrix_world
    bpy.context.collection.objects.link(n)
    bpy.data.objects.remove(o)
    return n


def korb():
    box(0, 0.32, 1.4, 0.95, mat('#f7f7f4', 0.35, coat=0.4), y=0.02, d=0.06, bevel=0.02)
    red = mat('#e2341f', 0.35, coat=0.3)
    for x, z, w, h in ((0, 0.42, 0.56, 0.035), (0, 0.04, 0.56, 0.035), (-0.27, 0.23, 0.035, 0.4), (0.27, 0.23, 0.035, 0.4), (0, 0.775, 1.4, 0.04), (0, -0.135, 1.4, 0.04), (-0.68, 0.32, 0.04, 0.95), (0.68, 0.32, 0.04, 0.95)):
        box(x, z, w, h, red, y=0.078, d=0.008, bevel=0.002)
    box(0, -0.02, 0.2, 0.12, red, y=0.08, d=0.1)
    R, cy = 0.29, 0.44
    hoop = [(R * cos(t * pi / 24), cy + R * sin(t * pi / 24), 0) for t in range(48)]
    tube(hoop, 0.022, red, closed=True)
    net = mat('#ffffff', 0.7)
    n = 12
    def at(i, k):
        rr = R * (1 - 0.42 * k / 4)
        t = (i + (k % 2) / 2) * 2 * pi / n
        return (rr * cos(t), cy + rr * sin(t), -0.11 * k)
    for k in range(4):
        for i in range(n):
            tube([at(i, k), at(i, k + 1)], 0.0085, net)
            tube([at(i, k), at(i - 1 if k % 2 == 0 else i + 1, k + 1)], 0.0085, net)
    return 1.6, 1.6


def sonnenblume():
    a1, a2 = mat('#ffc21f', 0.5), mat('#f59a14', 0.5)
    for i in range(16):
        a = i * pi / 8
        ball(sin(a) * 0.5, cos(a) * 0.5, 0.19, a1 if i % 2 else a2, y=0.05 + (i % 2) * 0.02, s=(0.52, 0.16, 1.05), a=a)
    disc(0, 0, 0.36, mat('#6b3a1a', 0.7), y=0.03, d=0.12, bevel=0.03)
    disc(0, 0, 0.3, mat('#fff7e0', 0.4), y=0.1, d=0.06)
    for i in range(12):
        a = i * pi / 6
        disc(sin(a) * 0.24, cos(a) * 0.24, 0.016 if i % 3 else 0.026, mat('#6b3a1a', 0.5), y=0.16, d=0.008, bevel=0.001)
    hands(0, 0, 0.26, mat('#2f6b2a', 0.4), 0.165, h=8, mi=20)
    return 1.5, 1.5


def smiley():
    disc(0, 0, 0.42, mat('#ffd91f', 0.2, coat=0.9), y=0.02, d=0.1, bevel=0.045)
    b = BLACK()
    for s in (-1, 1):
        ball(s * 0.13, 0.11, 0.05, b, y=0.12, s=(1, 0.3, 1.7))
    tube([(0.25 * sin(t), 0.125, -0.02 - 0.24 * cos(t)) for t in np.linspace(-1.2, 1.2, 24)], 0.02, b)
    return 1.0, 1.0


def traumfaenger():
    ring(0, 0.45, 0.42, 0.03, mat('#7a4a28', 0.8), y=0.06)
    w = mat('#f4e6cc', 0.8)
    n = 10
    prev = [(0.42 * sin(i * 2 * pi / n), 0.42 * cos(i * 2 * pi / n)) for i in range(n)]
    for k in range(5):
        cur = []
        for i in range(n):
            a, b = prev[i], prev[(i + 1) % n]
            cur.append(((a[0] + b[0]) / 2 * 0.88, (a[1] + b[1]) / 2 * 0.88))
        for i in range(n):
            for q in (prev[i], prev[(i + 1) % n]):
                tube([(q[0], 0.06, 0.45 + q[1]), (cur[i][0], 0.06, 0.45 + cur[i][1])], 0.005, w)
        prev = cur
    ball(0.1, 0.5, 0.035, mat('#19b8c8', 0.2, coat=0.8), y=0.07)
    ball(-0.12, 0.36, 0.028, mat('#d8342a', 0.2, coat=0.8), y=0.07)
    for x, z0, ln, c in ((-0.28, 0.13, 0.35, '#19a0b0'), (0, 0.03, 0.55, '#7a5bd0'), (0.28, 0.13, 0.35, '#19a0b0')):
        tube([(x, 0.05, z0), (x, 0.05, z0 - ln)], 0.007, w)
        for j in range(3):
            ball(x, z0 - ln + 0.12 - j * 0.055, 0.026, mat(('#d8342a', '#f6cf2b', '#19b8c8')[j], 0.3), y=0.05)
        z = z0 - ln - 0.02
        f = [(x, z), (x + 0.075, z - 0.14), (x + 0.07, z - 0.32), (x, z - 0.47), (x - 0.07, z - 0.32), (x - 0.075, z - 0.14)]
        plate(smoothed(f), mat(c, 0.75), y=0.045, d=0.012, bevel=0.003)
        tube([(x, 0.062, z), (x, 0.062, z - 0.45)], 0.006, w)
    return 1.15, 2.2


# --- the 2000s ---------------------------------------------------------------


def dartscheibe():
    disc(0, 0, 0.66, BLACK(), y=0, d=0.1, bevel=0.02)
    cr, dk, rd, gr = (mat(c, 0.8) for c in ('#f1e3c0', '#1c1c1f', '#c8281e', '#1f7a3a'))
    def seg(r0, r1, i, m, y):
        a = [(i - 0.5 + t / 8) * pi / 10 for t in range(9)]
        plate([(sin(q) * r1, cos(q) * r1) for q in a] + [(sin(q) * r0, cos(q) * r0) for q in reversed(a)], m, y=y, d=0.012, bevel=0.001)
    wire = mat('#d5d8de', 0.3, 0.9)
    nums = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
    for i in range(20):
        seg(0.05, 0.5, i, dk if i % 2 == 0 else cr, 0.1)
        for r in (0.29, 0.47):
            seg(r, r + 0.03, i, rd if i % 2 == 0 else gr, 0.103)
        a = i * pi / 10
        word(str(nums[i]), sin(a) * 0.575, cos(a) * 0.575, 0.085, mat('#f3f3f3', 0.5), y=0.1, d=0.006, bevel=0)
        b = a + pi / 20
        tube([(sin(b) * 0.05, 0.118, cos(b) * 0.05), (sin(b) * 0.5, 0.118, cos(b) * 0.5)], 0.003, wire)
    for r in (0.29, 0.32, 0.47, 0.5):
        ring(0, 0, r, 0.0035, wire, y=0.118)
    disc(0, 0, 0.055, gr, y=0.1, d=0.018, bevel=0.002)
    disc(0, 0, 0.026, rd, y=0.1, d=0.022, bevel=0.002)
    for x, z, c in ((0.05, 0.31, '#2f6bff'), (-0.1, 0.05, '#ff3b1f'), (0.17, -0.12, '#ffd21f')):
        tube([(x, 0.1, z), (x + 0.03, 0.3, z + 0.02)], 0.008, wire)
        tube([(x + 0.03, 0.3, z + 0.02), (x + 0.05, 0.46, z + 0.035)], 0.02, BRASS())
        for q in (0, pi / 2):
            box(x + 0.065, z + 0.045, 0.11, 0.012, mat(c, 0.5), y=0.46, d=0.14, a=q + 0.5, bevel=0.001)
    return 1.45, 1.45


def gitarre():
    body = [(0.0, -0.32), (0.16, -0.28), (0.3, -0.12), (0.22, -0.2), (0.34, -0.42), (0.27, -0.6), (0.36, -0.86), (0.28, -1.12), (0.0, -1.22), (-0.28, -1.13), (-0.38, -0.88), (-0.27, -0.6), (-0.33, -0.38), (-0.26, -0.06), (-0.16, -0.24)]
    plate(smoothed(body), mat('#c81e1e', 0.12, coat=1), y=0.04, d=0.11, bevel=0.03)
    plate(smoothed([(0.05, -0.38), (0.24, -0.48), (0.2, -0.66), (0.26, -0.9), (0.12, -0.98), (0.05, -0.8), (-0.12, -0.66), (-0.16, -0.42)]), mat('#fbf7ee', 0.3, coat=0.5), y=0.15, d=0.015, bevel=0.004)
    box(0, 0.28, 0.115, 1.26, mat('#4a2c1a', 0.45, bump='wood'), y=0.12, d=0.06, bevel=0.015)
    for i in range(15):
        z = 0.9 - 1.24 * (1 - 0.92 ** i) / (1 - 0.92 ** 15) * 0.94
        box(0, z, 0.115, 0.007, CHROME(), y=0.18, d=0.008, bevel=0.001)
        if i in (3, 5, 7, 9, 12):
            disc(0, z + 0.03, 0.014, mat('#f3f3ee', 0.3), y=0.18, d=0.004, bevel=0)
    plate(smoothed([(-0.06, 0.9), (0.06, 0.9), (0.09, 1.04), (0.14, 1.2), (0.0, 1.33), (-0.09, 1.2), (-0.1, 1.0)]), mat('#d9a86a', 0.3, coat=0.6), y=0.12, d=0.05, bevel=0.012)
    for i in range(6):
        ball(-0.12 - 0.004 * i, 0.98 + i * 0.05, 0.022, CHROME(), y=0.14, s=(1.5, 1, 0.8))
        x = (i - 2.5) * 0.017
        tube([(x, 0.2, -0.98), (x, 0.198, 0.9), (x * 1.2, 0.18, 1.0 + i * 0.045)], 0.0025, CHROME())
    for z in (-0.5, -0.66, -0.82):
        box(0, z, 0.2, 0.06, BLACK(), y=0.16, d=0.025, bevel=0.02)
    box(0, -0.99, 0.2, 0.08, CHROME(), y=0.15, d=0.04)
    for x, z in ((0.2, -0.82), (0.24, -0.95)):
        disc(x, z, 0.03, mat('#fbf7ee', 0.3), y=0.16, d=0.05, bevel=0.01)
    turn(0.16)
    return 1.35, 2.9


def bahnhofsuhr():
    disc(0, 0, 0.62, mat('#aeb3bb', 0.25, 1), y=0, d=0.2, bevel=0.03)
    disc(0, 0, 0.55, mat('#ffffff', 0.35), y=0.12, d=0.09, bevel=0.002)
    b = mat('#111114', 0.4)
    for i in range(60):
        a = i * pi / 30
        big = i % 5 == 0
        box(sin(a) * (0.45 if big else 0.485), cos(a) * (0.45 if big else 0.485), 0.036 if big else 0.012, 0.13 if big else 0.05, b, y=0.21, d=0.006, a=a, bevel=0.001)
    hands(0, 0, 0.5, b, 0.22, h=10, mi=8)
    r = mat('#d8261e', 0.35)
    a = 2.4
    box(sin(a) * 0.15, cos(a) * 0.15, 0.014, 0.46, r, y=0.25, d=0.008, a=a, bevel=0.002)
    disc(sin(a) * 0.37, cos(a) * 0.37, 0.055, r, y=0.25, d=0.01, bevel=0.002)
    return 1.4, 1.4


def abc():
    for ch, x, z, c, a in (('A', -0.52, 0.06, '#e2341f', 0.12), ('B', 0.0, -0.05, '#2f8fd0', -0.08), ('C', 0.52, 0.07, '#58a83c', 0.1)):
        word(ch, x, z, 0.78, mat(c, 0.7), y=0.02, d=0.12, bevel=0.025, a=a)
    return 1.8, 0.95


# --- the 2010s ---------------------------------------------------------------


def home():
    w = mat('#d8b383', 0.6, bump='wood')
    white = mat('#f7f5f0', 0.45)
    for ch, x in (('H', -0.98), ('M', 0.36), ('E', 1.02)):
        word(ch, x, 0, 0.75, white, y=0.01, d=0.14, bevel=0.012)
    ring(-0.32, 0.0, 0.225, 0.06, w, y=0.09)
    for i in range(26):
        a = i * 2.4
        q = 0.225 + 0.05 * sin(i * 3.1)
        ball(-0.32 + q * sin(a), q * cos(a), 0.05, mat(('#4f8a4a', '#6fae62', '#3c6e3a')[i % 3], 0.6), y=0.14, s=(0.45, 0.25, 1), a=a + 0.8)
    return 2.65, 0.95


def fotoleine():
    xs = np.linspace(-1.4, 1.4, 25)
    sag = lambda x: 0.38 + 0.12 * (x / 1.4) ** 2 - 0.12
    tube([(x, 0.05, sag(x)) for x in xs], 0.008, mat('#3b3b40', 0.7), smooth=True)
    for x in np.linspace(-1.3, 1.3, 9):
        ball(x, sag(x) - 0.05, 0.035, mat('#ffd98a', 0.3, glow=4), y=0.06, s=(0.8, 0.8, 1.2))
    rng = np.random.default_rng(3)
    looks = [('#ff9a5a', '#5a3f8a'), ('#7fd0e8', '#2f7a5a'), ('#ffd36b', '#d8542a'), ('#c9a3ff', '#2a2f6a'), ('#ffb0c4', '#7a4a3a')]
    for i, x in enumerate(np.linspace(-1.12, 1.12, 5)):
        a = float(rng.uniform(-0.1, 0.1))
        z = sag(x) - 0.28
        box(x, z, 0.38, 0.46, mat('#fdfbf5', 0.5), y=0.05, d=0.012, a=a, bevel=0.003)
        t = np.linspace(0, 1, 96)[:, None, None]
        c0, c1 = (np.array([int(c[k:k + 2], 16) for k in (1, 3, 5)], float) for c in looks[i])
        img = np.broadcast_to(c0 * (1 - t) + c1 * t, (96, 96, 3)).copy()
        yy, xx = np.mgrid[0:96, 0:96]
        img[(xx - 48 - rng.integers(-18, 18)) ** 2 + (yy - 40) ** 2 < 150] = (255, 244, 214)
        hill = 62 + 9 * np.sin(xx / 11 + i) + 5 * np.sin(xx / 5)
        img[yy > hill] = c1 * 0.5
        o = box(x, z + 0.04, 0.32, 0.32, mat('#ffffff', 0.4, image=img), y=0.062, d=0.004, a=a, bevel=0)
        uv_box(o)
        box(x, sag(x) - 0.03, 0.035, 0.1, mat('#d8b383', 0.6), y=0.06, d=0.03, a=a, bevel=0.005)
    return 3.1, 1.15


def uv_box(o):
    me = o.data
    uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new()
    xs = [v.co.x for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    for l in me.loops:
        v = me.vertices[l.vertex_index].co
        uv.data[l.index].uv = ((v.x - min(xs)) / (max(xs) - min(xs)), (v.z - min(zs)) / (max(zs) - min(zs)))


def pennyboard():
    mint = mat('#3fd0b4', 0.35, coat=0.3)
    p = [(0, 1.1), (0.2, 1.03), (0.29, 0.8), (0.3, 0.2), (0.3, -0.5), (0.26, -0.9), (0.18, -1.08), (0, -1.12)]
    plate(smoothed(p + [(-x, z) for x, z in reversed(p[1:-1])]), mint, y=0.2, d=0.05, bevel=0.018)
    for z in (0.66, -0.66):
        box(0, z, 0.16, 0.26, CHROME(), y=0.25, d=0.05)
        tube([(-0.33, 0.34, z), (0.33, 0.34, z)], 0.03, CHROME())
        for s in (-1, 1):
            bpy.ops.mesh.primitive_cylinder_add(radius=0.115, depth=0.14, vertices=64, location=(s * 0.29, -0.34, z), rotation=(0, pi / 2, 0))
            put(bpy.context.object, mat('#ff6fa8', 0.35), bevel=0.03)
        for x in (-0.05, 0.05):
            for q in (-0.09, 0.09):
                disc(x, z + q, 0.015, mat('#6b6f78', 0.3, 1), y=0.3, d=0.012, bevel=0.002)
    turn(-0.18)
    return 1.2, 2.5


def wolke():
    w = mat('#ffffff', 0.7, glow=0.35)
    for x, z, r in ((-0.42, 0.18, 0.2), (-0.16, 0.3, 0.27), (0.16, 0.27, 0.25), (0.42, 0.17, 0.19), (0, 0.13, 0.22)):
        ball(x, z, r, w, y=0.1, s=(1, 0.45, 1))
    for i, (x, ln, c) in enumerate(((-0.4, 0.35, '#7fd0e8'), (-0.13, 0.6, '#ffd36b'), (0.14, 0.42, '#ff9ab8'), (0.4, 0.62, '#a6e08a'))):
        tube([(x, 0.08, 0.02), (x, 0.08, 0.02 - ln)], 0.005, mat('#cfcfd6', 0.6))
        z = -0.04 - ln
        if i % 2:
            star = [((0.11 if q % 2 == 0 else 0.05) * sin(q * pi / 5) + x, (0.11 if q % 2 == 0 else 0.05) * cos(q * pi / 5) + z) for q in range(10)]
            plate(star, mat(c, 0.5), y=0.06, d=0.05, bevel=0.012)
        else:
            plate(smoothed([(x, z + 0.12), (x + 0.075, z - 0.03), (x, z - 0.1), (x - 0.075, z - 0.03)]), mat(c, 0.5), y=0.06, d=0.05, bevel=0.012)
    return 1.4, 1.5


# --- the 2020s ---------------------------------------------------------------


def waben():
    cols = ['#ff4fc0', '#8f6bff', '#19c8ff', '#8f6bff', '#19f0d0', '#ff4fc0', '#ff8a4f']
    R = 0.33
    spots = [(0, 0), (1, 0), (2, 0), (0.5, 1), (1.5, 1), (2.5, 1), (1, 2)]
    for (i, j), c in zip(spots, cols):
        x, z = (i - 1.2) * R * math.sqrt(3) * 1.03, (j - 0.8) * R * 1.5 * 1.03
        h = [(x + R * 0.98 * sin(k * pi / 3), z + R * 0.98 * cos(k * pi / 3)) for k in range(6)]
        plate(h, mat('#f2f2f5', 0.4), y=0.02, d=0.05, bevel=0.01)
        plate([(x + (px - x) * 0.93, z + (pz - z) * 0.93) for px, pz in h], mat(c, 0.6, glow=0.75), y=0.06, d=0.02, bevel=0.004)
    return 2.2, 1.8


def spiegel():
    r = mat('#c8995c', 0.6, bump='wood')
    for i in range(20):
        a = i * pi / 10
        x, z = sin(a), cos(a)
        loop = [(x * (0.42 + 0.19 * (1 - cos(t))) + z * 0.1 * sin(t), 0.05, z * (0.42 + 0.19 * (1 - cos(t))) - x * 0.1 * sin(t)) for t in np.linspace(0, 2 * pi, 28)]
        tube(loop, 0.014, r)
    for q, t in ((0.42, 0.03), (0.81, 0.02)):
        ring(0, 0, q, t, r, y=0.06)
    t = np.linspace(0, 1, 128)
    g = (0.62 + 0.38 * np.clip(1.4 - np.abs(t[:, None] + t[None, :] - 0.75) * 2.2, 0, 1))[..., None] * np.array([232, 240, 246])
    uv_front(plate([(0.41 * cos(a * pi / 48), 0.41 * sin(a * pi / 48)) for a in range(96)], mat('#ffffff', 0.15, 0.2, image=g), y=0.04, d=0.03, bevel=0.004), 0.41)
    return 1.8, 1.8


def regenbogen():
    for i, c in enumerate(('#c8694a', '#e2a24f', '#efd9b4', '#8fae96', '#5f8a94')):
        r = 0.66 - i * 0.125
        o = [(r * cos(t), r * sin(t)) for t in np.linspace(0, pi, 48)]
        n = [((r - 0.115) * cos(t), (r - 0.115) * sin(t)) for t in np.linspace(pi, 0, 48)]
        plate([(x, z - 0.33) for x, z in o + n], mat(c, 0.6), y=0.02, d=0.12, bevel=0.022)
    return 1.5, 0.85


# --- how it is rendered ------------------------------------------------------


def turn(a):
    """The whole thing hangs at an angle."""
    e = bpy.data.objects.new('e', None)
    bpy.context.collection.objects.link(e)
    for o in list(bpy.context.collection.objects):
        if o is not e and o.type in ('MESH', 'CURVE', 'FONT'):
            o.parent = e
    e.rotation_euler = (0, a, 0)


ALL = [sonnenuhr, single, rakete, peace, prilblumen, discokugel, orangenuhr, langspielplatte, drachen, kassette, armbanduhr, pixelherz, blitz,
       cds, korb, sonnenblume, smiley, traumfaenger, dartscheibe, gitarre, bahnhofsuhr, abc, home, fotoleine, pennyboard, wolke, waben, spiegel, regenbogen]


# Things that stand out far throw a longer shadow.
DEEP = {'discokugel': 0.75, 'korb': 0.7, 'pennyboard': 0.55, 'rakete': 0.6, 'dartscheibe': 0.4}


def render(make):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = 24 if QUICK else 160
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.view_settings.view_transform = 'Standard'
    s.render.film_transparent = True
    w, h = make()
    air = DEEP.get(make.__name__, AIR)
    w, h = w + 2 * air, h + 2 * air
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0), rotation=(pi / 2, 0, 0))
    wall = bpy.context.object
    wall.is_shadow_catcher = True
    put(wall, mat('#d9c4a0', 0.9))
    world = bpy.data.worlds.new('w')
    s.world = world
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = lin('#fff1dc')
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.55

    def lamp(x, y, z, size, power, color):
        l = bpy.data.lights.new('l', 'AREA')
        l.energy, l.size, l.color = power, size, lin(color)[:3]
        o = bpy.data.objects.new('l', l)
        o.location = (x, y, z)
        o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.collection.objects.link(o)

    lamp(4.2, -4.0, 3.4, 2.2, 520, '#fff4e2')     # the window
    lamp(-5, -6, 1.5, 5, 150, '#ffe3bd')          # the room gives some back
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.ortho_scale = max(w, h)
    o = bpy.data.objects.new('c', cam)
    o.location, o.rotation_euler = (0, -20, 0), (pi / 2, 0, 0)
    bpy.context.collection.objects.link(o)
    s.camera = o
    s.render.resolution_x, s.render.resolution_y = round(w * PX), round(h * PX)
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.filepath = os.path.join(OUT, make.__name__ + '.png')
    bpy.ops.render.render(write_still=True)
    print('::', make.__name__, round(w * 100), round(h * 100), flush=True)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    names = [a for a in sys.argv[1:] if not a.startswith('-')]
    for m in ALL:
        if not names or m.__name__ in names:
            render(m)
