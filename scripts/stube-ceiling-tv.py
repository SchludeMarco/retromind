"""The TV that hangs from the ceiling of the Stube (components/CeilingTv.tsx).

Marco, 2026-12-27: "Es sollte auch ein Fernseher von der Decke hängen, in dem
immer Musikvideos von früher laufen". Rendered with Blender (pip install bpy):
a tube TV for the rooms up to the 90s, a flat silver one for the 2000s. The
screen stands square to the camera, so the player can simply lie on top of it.

  python3 scripts/stube-ceiling-tv.py OUT_DIR [samples]

Writes OUT_DIR/{roehre,flach}.webp and prints where the screen is, in percent
(for the TVS table in the component).
"""
import math
import sys
from pathlib import Path

import bpy
from PIL import Image

OUT = Path(sys.argv[1])
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 160
PX = 800
VIEW = 4.6  # width of the picture in Blender units


def material(name, color, rough, metal=0.0, coat=0.0, bump=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat
    if bump:
        t = n.new('ShaderNodeTexNoise')
        t.inputs['Scale'].default_value = 90
        k = n.new('ShaderNodeBump')
        k.inputs['Strength'].default_value = bump
        k.inputs['Distance'].default_value = 0.01
        m.node_tree.links.new(t.outputs[0], k.inputs['Height'])
        m.node_tree.links.new(k.outputs[0], b.inputs['Normal'])
    return m


def box(x, y, z, w, d, h, mat, bevel=0.05, taper=1.0):
    """Middle x/y/z, size w/d/h; y runs away from the camera; taper narrows the back."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    o = bpy.context.object
    for v in o.data.vertices:
        if v.co.y > 0:
            v.co.x *= taper
            v.co.z *= taper
        v.co.x *= w
        v.co.y *= d
        v.co.z *= h
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width = bevel
        b.segments = 5
        b.limit_method = 'NONE'
    for p in o.data.polygons:
        p.use_smooth = True
    o.modifiers.new('n', 'WEIGHTED_NORMAL')
    o.data.materials.append(mat)
    return o


def tube(x, y, z0, z1, r, mat):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=z1 - z0, location=(x, y, (z0 + z1) / 2), vertices=48)
    bpy.context.object.data.materials.append(mat)
    for p in bpy.context.object.data.polygons:
        p.use_smooth = len(p.vertices) == 4


def knob(x, y, z, r, mat):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=0.12, location=(x, y, z), rotation=(math.pi / 2, 0, 0), vertices=48)
    b = bpy.context.object.modifiers.new('b', 'BEVEL')
    b.width = 0.015
    b.segments = 3
    bpy.context.object.data.materials.append(mat)


def light(x, y, z, size, watts, color):
    bpy.ops.object.light_add(type='AREA', location=(x, y, z))
    o = bpy.context.object
    o.data.size, o.data.energy, o.data.color = size, watts, color
    o.rotation_euler = (-o.location).to_track_quat('-Z', 'Y').to_euler()


def scene(height):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = True
    s.render.film_transparent = True
    s.view_settings.view_transform = 'AgX'
    s.render.resolution_x, s.render.resolution_y = PX, height
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (1, 0.93, 0.85, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.55
    # The window is on the left of it, the lamp above.
    light(-6, -5, 1.5, 3.5, 620, (1, 0.96, 0.9))
    light(4, -6, -3, 4, 140, (1, 0.85, 0.68))
    cam = bpy.data.cameras.new('c')
    o = bpy.data.objects.new('c', cam)
    s.collection.objects.link(o)
    s.camera = o
    dist = 9
    o.location = (0, -dist, -2.4)
    o.rotation_euler = (math.pi / 2, 0, 0)
    cam.sensor_width = 36
    cam.sensor_fit = 'HORIZONTAL'
    cam.lens = 36 * dist / VIEW
    # Shifted, not tilted: the screen stays a rectangle and one sees it from below.
    cam.shift_y = 2.4 / VIEW
    return s


def shoot(s, name, height, screen):
    x, z, w, h = screen
    OUT.mkdir(parents=True, exist_ok=True)
    png = OUT / f'{name}.png'
    s.render.filepath = str(png)
    bpy.ops.render.render(write_still=True)
    Image.open(png).save(OUT / f'{name}.webp', quality=88, method=6)
    png.unlink()
    tall = VIEW * height / PX
    print(name, f'{PX}x{height}', 'screen %:', [round(v * 100, 2) for v in ((x - w / 2) / VIEW + 0.5, 0.5 - (z + h / 2) / tall, w / VIEW, h / tall)])


# The front of both TVs lies at y = 0, so the camera sees it in full size there.
def tube_tv():
    height = 880
    s = scene(height)
    dark = material('case', (0.018, 0.017, 0.018), 0.42, bump=0.25)
    frame = material('frame', (0.006, 0.006, 0.007), 0.22, coat=0.4)
    glass = material('glass', (0.012, 0.016, 0.015), 0.08, coat=1)
    metal = material('metal', (0.10, 0.10, 0.105), 0.35, metal=0.9)
    chrome = material('chrome', (0.7, 0.7, 0.7), 0.2, metal=1)
    red = material('red', (0.9, 0.03, 0.02), 0.3)
    z = -0.665
    box(0, 0.3, z, 4.2, 0.6, 3.3, dark, 0.1)
    box(0, 1.35, z, 3.9, 1.7, 3.05, dark, 0.12, 0.72)
    # A dark step around the glass, then the glass itself just in front of it.
    box(0, 0.0, z + 0.2, 3.76, 0.06, 2.72, frame, 0.03)
    box(0, -0.02, z + 0.2, 3.5, 0.05, 2.5, glass, 0.024)
    for i in range(5):
        box(-0.35 + i * 0.22, -0.01, z - 1.4, 0.13, 0.06, 0.07, frame, 0.012)
    knob(1.55, -0.02, z - 1.4, 0.1, chrome)
    knob(1.22, -0.02, z - 1.4, 0.07, chrome)
    box(1.87, -0.01, z - 1.4, 0.06, 0.05, 0.06, red, 0.01)
    for i in range(12):
        box(-1.85 + i * 0.09, -0.005, z - 1.4, 0.04, 0.03, 0.15, frame, 0.008)
    # Bracket: a cradle around the case and a pole up to the ceiling.
    for x in (-2.16, 2.16):
        box(x, 0.75, z + 0.1, 0.07, 0.34, 3.5, metal, 0.015)
    box(0, 0.75, z - 1.63, 4.4, 0.34, 0.07, metal, 0.015)
    box(0, 0.75, z + 1.86, 4.4, 0.34, 0.09, metal, 0.015)
    tube(0, 0.75, z + 1.8, 6, 0.13, metal)
    shoot(s, 'roehre', height, (0, z + 0.2, 3.5, 2.5))


def flat_tv():
    height = 760
    s = scene(height)
    silver = material('silver', (0.42, 0.43, 0.45), 0.34, metal=0.65)
    frame = material('frame', (0.006, 0.006, 0.007), 0.2, coat=0.5)
    glass = material('glass', (0.007, 0.008, 0.011), 0.12, coat=0.8)
    metal = material('metal', (0.5, 0.5, 0.52), 0.3, metal=0.9)
    blue = material('blue', (0.02, 0.25, 1), 0.3)
    z = -0.645
    box(0, 0.12, z, 4.36, 0.24, 2.72, silver, 0.05)
    box(0, 0.32, z, 3.2, 0.3, 1.9, frame, 0.08)
    box(0, 0.0, z + 0.12, 4.12, 0.05, 2.34, frame, 0.02)
    box(0, -0.015, z + 0.12, 3.96, 0.04, 2.2275, glass, 0.012)
    for i in range(26):
        box(-1.9 + i * 0.152, 0.0, z - 1.2, 0.09, 0.02, 0.05, frame, 0.006)
    box(2.08, -0.005, z - 1.2, 0.05, 0.03, 0.03, blue, 0.006)
    tube(0, 0.6, z - 0.2, 6, 0.12, metal)
    box(0, 0.5, z, 0.9, 0.2, 0.9, metal, 0.03)
    shoot(s, 'flach', height, (0, z + 0.12, 3.96, 2.2275))


tube_tv()
flat_tv()
