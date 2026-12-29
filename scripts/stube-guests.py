"""The regulars at the counter of the corner pub (components/PubGuests.tsx).

Marco, 2026-12-28: "Es sollten noch 1 bis 3 zwielichtige Gestalten am Tresen
sitzen, trinken und rauchen". Nobody real: built from simple shapes, seen from
behind against the bulb. One picture of the legs and a sheet of 12 steps of the
arm going up for each of them. The same evening he found them "voll starr": a
second sheet has 12 steps of turning to the neighbour and talking with the hand.

  python3 scripts/stube-guests.py OUT_DIR [samples] [test: only frames 0 and 11 | reden: only the talking sheets]

Writes OUT_DIR/{hut,muetze,kapuze}-{oben,unten,reden}.webp and prints where they go.
"""
import importlib.util
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

spec = importlib.util.spec_from_file_location('hobby', Path(__file__).with_name('stube-hobby.py'))
h = importlib.util.module_from_spec(spec)
argv, sys.argv = sys.argv, sys.argv[:3]
spec.loader.exec_module(h)
OUT = Path(argv[1])
MODE = argv[3] if len(argv) > 3 else ''
TEST = MODE.startswith('test')
TALK_ONLY = MODE.endswith('reden')
FRAMES = 12
HALF, TOP, CUT, END = 290, 430, 960, 1330  # the box round one of them, in the picture's pixels
KEEP = 0.85


def cloth(color, rough=0.9, coat=0.0, scale=150, depth=0.12):
    m = h.mat(color, rough, coat=coat)
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    c, t, b = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeBump')
    t.inputs['Scale'].default_value, t.inputs['Detail'].default_value = scale, 5
    b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = depth, 0.02
    l.new(c.outputs['Object'], t.inputs['Vector'])
    l.new(t.outputs[0], b.inputs['Height'])
    l.new(b.outputs[0], p.inputs['Normal'])
    return m


ALL = []


def flesh(parts, m, voxel=0.011, smooth=6):
    """Tapering limbs, (a, ra, b, rb) with an optional squash, grown together to one skin."""
    vs, fs = [], []
    for part in parts:
        a, ra, b, rb = Vector(part[0]), part[1], Vector(part[2]), part[3]
        sq = part[4] if len(part) > 4 else (1, 1, 1)
        k = max(2, int((b - a).length / (min(ra, rb) * 0.35)) + 1)
        for i in range(k + 1):
            t = i / k
            c, r = a.lerp(b, t), ra + (rb - ra) * t
            base = len(vs)
            for u in range(1, 8):
                for w in range(16):
                    th, ph = (0.03 + (u - 1) / 6 * 0.94) * math.pi, w / 16 * 2 * math.pi
                    vs.append((c.x + r * sq[0] * math.sin(th) * math.cos(ph), c.y + r * sq[1] * math.sin(th) * math.sin(ph), c.z + r * sq[2] * math.cos(th)))
            for u in range(6):
                for w in range(16):
                    fs.append((base + u * 16 + w, base + (u + 1) * 16 + w, base + (u + 1) * 16 + (w + 1) % 16, base + u * 16 + (w + 1) % 16))
            fs.append(tuple(base + w for w in range(16)))
            fs.append(tuple(base + 96 + w for w in reversed(range(16))))
    me = bpy.data.meshes.new('f')
    me.from_pydata(vs, [], fs)
    o = bpy.data.objects.new('f', me)
    bpy.context.collection.objects.link(o)
    r = o.modifiers.new('r', 'REMESH')
    r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', voxel, True
    s = o.modifiers.new('s', 'SMOOTH')
    s.factor, s.iterations = 0.5, smooth
    o.data.materials.append(m)
    ALL.append(o)
    return o


def take():
    """What the pub's own builders made just now belongs to the guest, too."""
    ALL.extend(h.GROUP)
    h.GROUP.clear()


def elbow(s, e, l1, l2, hint):
    """Where the elbow is when the hand is at e."""
    s, e = Vector(s), Vector(e)
    d = e - s
    n = min(d.length, l1 + l2 - 0.002)
    a = (l1 * l1 - l2 * l2 + n * n) / (2 * n)
    q = math.sqrt(max(0, l1 * l1 - a * a))
    u = d.normalized()
    w = Vector(hint) - u * Vector(hint).dot(u)
    return s + u * a + w.normalized() * q


def cigarette(at, to):
    a, d = Vector(at), Vector(to).normalized()
    h.rod(a, a + d * 0.022, 0.0052, h.mat('#b9742a', 0.8))
    h.rod(a + d * 0.022, a + d * 0.07, 0.0052, h.mat('#e8e0cf', 0.8))
    h.ball(*(a + d * 0.072), 0.0068, h.glowing('#ff5a14', 26))
    take()


def guest(who, t, g=0):
    """t: 0 the hand rests, 1 it is at the mouth. g: 0 to himself, 1 turned to the neighbour, the hand tells the story."""
    g1 = min(1, g / 0.6)
    g1 = g1 * g1 * (3 - 2 * g1)  # head and body come first
    g2 = max(0, (g - 0.35) / 0.65)
    g2 = g2 * g2 * (3 - 2 * g2)
    x = {'hut': 0.42, 'muetze': 0.92, 'kapuze': 1.42}[who]
    y = -2.0
    side = -1 if who == 'kapuze' else 1  # the arm that moves, and where he looks
    skin = h.mat('#a8714e', 0.6)
    coat = {'hut': cloth('#5a4a33', 0.85), 'muetze': cloth('#1d1613', 0.42, 0.35, 34, 0.22), 'kapuze': cloth('#39422f', 0.95, 0, 170, 0.15)}[who]
    pants = cloth('#1b1d26' if who != 'muetze' else '#26324a', 0.9)
    shoe = h.mat('#120d0a', 0.35, coat=0.4)
    P = lambda a, b, c: (x + a * side, y + b, c)
    e = t * t * (3 - 2 * t)
    wide = {'hut': 1.0, 'muetze': 1.14, 'kapuze': 0.94}[who]
    back = 0.012 * e  # leans back a touch as he drinks
    sh = [P(q * 0.185 * wide + 0.018 * g1, 0.1 - back - q * 0.055 * g1, 1.335 + q * 0.012 * g2) for q in (1, -1)]
    head = Vector(P(0.015 + 0.035 * g1, 0.17 - back * 2 - 0.03 * g1, 1.565 + 0.006 * e))
    turn = math.radians({'hut': 34, 'muetze': 46, 'kapuze': 30}[who] + 52 * g1) * side
    tip = math.radians(-13 * e if who != 'hut' else -4 * e)
    R = Matrix.Rotation(-turn, 3, 'Z') @ Matrix.Rotation(-tip, 3, 'X')
    F = lambda a, b, c: tuple(head + R @ Vector((a, b, c)))
    mouth = Vector(F(0, 0.112, -0.05))
    # The arm that lies on the counter.
    rest = P(-0.17, 0.44, 1.145)
    arms = [(sh[1], 0.068, tuple(elbow(sh[1], rest, 0.3, 0.27, (-0.8 * side, -0.35, -0.6))), 0.052), (tuple(elbow(sh[1], rest, 0.3, 0.27, (-0.8 * side, -0.35, -0.6))), 0.052, rest, 0.036)]
    low = Vector(P(0.18, 0.38, 1.2))
    goal = mouth + R @ Vector((0.03 * side, 0.06, -0.035))
    hand = low.lerp(goal, e) + Vector((0.09 * side, -0.05, 0.0)) * math.sin(math.pi * e)
    if g:
        hand = low.lerp(Vector(P(0.3, 0.3, 1.3)), g1).lerp(Vector(P(0.29 if who == 'kapuze' else 0.43, 0.24, 1.42)), g2)
    el = elbow(sh[0], hand, 0.3, 0.27, ((0.62 - (0.42 * g2 if who == 'kapuze' else 0)) * side, -0.5 + 0.2 * e, -0.55 + 0.12 * e - 0.4 * g2))
    arms += [(sh[0], 0.068, tuple(el), 0.052), (tuple(el), 0.052, tuple(hand), 0.036)]
    body = [
        (P(0, 0.01, 0.945), 0.158, P(0, 0.02, 1.05), 0.148 * wide, (1.08, 0.84, 0.88)),
        (P(0, 0.02, 1.05), 0.15 * wide, P(0, 0.07, 1.22), 0.17 * wide, (1.08, 0.74, 1)),
        (sh[0], 0.082, sh[1], 0.082),
        (P(0.07, 0.09 - back, 1.32), 0.11, P(-0.07, 0.09 - back, 1.32), 0.11, (1, 0.9, 0.9)),
    ]
    if who == 'hut':
        # Collar turned up.
        body += [(P(0, 0.085, 1.4), 0.085, P(0, 0.1, 1.475), 0.088, (1.12, 1, 0.5))]
    if who == 'muetze':
        body += [(P(0.07, 0.08, 1.41), 0.035, P(-0.07, 0.08, 1.41), 0.035)]
    if who == 'kapuze':
        body += [(F(0, -0.03, 0.02), 0.128, F(0, 0.03, 0.035), 0.12, (1, 1, 1.08)), (F(0, -0.03, 0.0), 0.12, P(0, 0.06, 1.4), 0.1), (P(0.12, 0.05, 1.4), 0.05, P(-0.12, 0.05, 1.4), 0.05)]
    flesh(body + arms, coat)
    # Neck, head, nose, chin, ear, hands.
    flesh([(P(0, 0.11, 1.38), 0.056, tuple(head + Vector((0, 0, -0.06))), 0.054), (F(0, -0.018, 0.02), 0.092, F(0, 0.03, 0.0), 0.083, (0.9, 1, 1.12)), (F(0, 0.05, -0.065), 0.045, F(0, 0.075, -0.075), 0.032), (F(0, 0.105, 0.005), 0.014, F(0, 0.128, -0.018), 0.017), (F(0.082, -0.005, 0.0), 0.016, F(0.082, -0.01, -0.02), 0.012, (0.6, 1, 1.4)), (F(-0.082, -0.005, 0.0), 0.016, F(-0.082, -0.01, -0.02), 0.012, (0.6, 1, 1.4))], skin, 0.0065, 3)
    for hd, fr in ((Vector(rest), Vector(rest) - Vector(arms[1][0])), (hand, hand - el)):
        d = fr.normalized()
        flesh([(tuple(hd + d * 0.02), 0.034, tuple(hd + d * 0.07), 0.031, (1, 0.8, 0.85)), (tuple(hd + d * 0.07), 0.024, tuple(hd + d * 0.105), 0.016)], skin, 0.007, 3)
    d = (hand - el).normalized()
    fist = hand + d * 0.075
    # Hair and what sits on it.
    if who == 'hut':
        felt = cloth('#2a221c', 0.8, 0, 90, 0.1)
        flesh([(F(0, -0.03, 0.0), 0.093, F(0, -0.03, 0.03), 0.09, (0.94, 1, 1))], cloth('#1a1310', 0.7, 0, 160, 0.6), 0.008, 2)
        flesh([(F(0, -0.005, 0.062), 0.165, F(0, 0.005, 0.064), 0.165, (0.98, 1.05, 0.075)), (F(0, -0.01, 0.075), 0.108, F(0, -0.005, 0.15), 0.092, (0.92, 1.12, 0.5))], felt, 0.0065, 3)
        flesh([(F(0, -0.01, 0.092), 0.111, F(0, -0.01, 0.1), 0.11, (0.93, 1.13, 0.12))], h.mat('#0d0a09', 0.4, coat=0.3), 0.0065, 1)
        cigarette(fist + Vector((0, 0.01, 0.018)), (mouth - fist) * -1 if e > 0.96 else (0.35 * side, 0.3, 0.75))
    if who == 'muetze':
        flesh([(F(0, -0.035, -0.012), 0.094, F(0, -0.03, 0.03), 0.09, (0.95, 1, 1.05)), (F(0, 0.055, -0.07), 0.058, F(0, 0.08, -0.095), 0.038, (1.1, 1, 1))], cloth('#5b5650', 0.8, 0, 190, 0.9), 0.007, 2)
        flesh([(F(0, -0.02, 0.075), 0.115, F(0, 0.03, 0.082), 0.112, (1, 1.06, 0.42)), (F(0, 0.1, 0.062), 0.075, F(0, 0.135, 0.05), 0.06, (1, 0.8, 0.13))], cloth('#4a4438', 0.95, 0, 130, 0.5), 0.0065, 3)
    if who != 'hut':  # a beer in the fist
        lean = math.radians(62) * max(0, (e - 0.55) / 0.45)
        axis = (goal - Vector(P(0, 0.2, 1.5))).normalized().cross(Vector((0, 0, 1)))
        up = Matrix.Rotation(lean, 3, axis) @ Vector((0, 0, 1)) if lean else Vector((0, 0, 1))
        c = fist + Vector((0.012 * side, 0.022, -0.045))
        h.rod(c, c + up * 0.1, 0.031, h.mat('#d98a12', 0.08, coat=1), 32)
        h.rod(c + up * 0.1, c + up * 0.128, 0.032, h.mat('#fff6df', 0.8), 32)
        take()
    if who == 'kapuze':  # and one between the fingers of the other hand
        cigarette(Vector(rest) + Vector((-0.02 * side, 0.09, 0.03)), (-0.4 * side, 0.5, 0.45))
    # Legs: thighs on the leather, knees under the counter, feet on the ring beyond the pole.
    legs = []
    for q in (1, -1):
        knee = P(q * 0.16, 0.36, 0.87)
        foot = P(q * 0.13, 0.13, 0.34)
        legs += [(P(q * 0.085, 0.03, 0.895), 0.092, knee, 0.07), (knee, 0.07, foot, 0.05)]
        flesh([(P(q * 0.13, 0.08, 0.305), 0.043, P(q * 0.15, 0.27, 0.3), 0.036, (1, 1, 0.8)), (P(q * 0.13, 0.07, 0.275), 0.034, P(q * 0.13, 0.1, 0.275), 0.034, (1, 1, 0.6))], shoe, 0.008, 2)
    flesh(legs, pants)
    return round(h.W / 2 + x * h.PXM * h.EYE / (y - 0.05 + h.EYE))


def shoot(cx, y0, y1):
    s = bpy.context.scene
    r = s.render
    r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x = (cx - HALF) / h.W, (cx + HALF) / h.W
    r.border_min_y, r.border_max_y = 1 - y1 / h.H, 1 - y0 / h.H
    r.filepath = '/tmp/guest.exr'
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(r.filepath, check_existing=False)
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], 4)[::-1].copy()
    bpy.data.images.remove(im)
    al = np.clip(a[..., 3:], 0, 1)
    c = a[..., :3] / np.maximum(al, 1e-3)
    c = np.where(c < 0.55, c, 0.55 + 0.45 * (1 - np.exp(-(np.maximum(c, 0.55) - 0.55) / 0.45)))
    v = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-6), 1 / 2.4) - 0.055)
    return Image.fromarray((np.clip(np.concatenate([v, al], 2), 0, 1) * 255 + 0.5).astype('uint8'), 'RGBA')


h.stage()
s = bpy.context.scene
s.render.film_transparent = True
s.render.image_settings.color_mode = 'RGBA'
s.world.node_tree.nodes['Background'].inputs[0].default_value = (1, 0.62, 0.36, 1)
s.world.node_tree.nodes['Background'].inputs[1].default_value = 0.035
x, y, z = h.BULB
h.light('POINT', (x, y, z), (x, y, 0), 0.05, 105, (1, 0.6, 0.27), h.LAMPS)
h.light('AREA', (2.6, -0.75, 1.2), (1.4, -2, 1.1), 0.5, 9, (1, 0.45, 0.15), h.LAMPS)
h.light('AREA', (-0.6, -4.4, 2.4), (1, -2, 1.1), 1.6, 9, (1, 0.62, 0.34), h.LAMPS)
for o in h.LAMPS:
    if isinstance(o, bpy.types.Object) and o.data.type == 'AREA':
        o.visible_glossy = False
OUT.mkdir(parents=True, exist_ok=True)


def stool():
    """The stool of the photo, invisible: it hides what is beyond it, so they sit on it and not in front of it
    (Marco, 2026-12-28: "Das sieht ja voll bescheuert aus wo die sitzen")."""
    m = h.mat('#54200f', 0.6)
    for i, x in enumerate((0.42, 0.92, 1.42)):
        h.rod((x, -2, 0.02), (x, -2, 0.7), 0.028, m)
        h.rod((x, -2, 0.685), (x, -2, 0.715), 0.182, m, 64)
        o = h.ball(x, -2, 0.755, 0.188, m, (1, 1, 0.33))
        o.rotation_euler = (0.03, (-0.06, 0.03, 0.07)[i], 0)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.15, minor_radius=0.011, major_segments=64, location=(x, -2, 0.28), rotation=(0.05, 0.04 * (i - 1), 0))
        h.keep(bpy.context.object, m, smooth=True)
    for o in h.GROUP:
        o.is_holdout = True
    h.GROUP.clear()


def shadow(low, seat):
    """Where he sits, the leather is dark."""
    y, x = np.mgrid[0:low.height, 0:low.width].astype(np.float32)
    d = np.hypot((x - HALF - seat) / 88, (y - (984 - CUT)) / 27)
    under = np.zeros((low.height, low.width, 4), 'uint8')
    under[..., 3] = 185 * np.clip((1.05 - d) / 0.5, 0, 1)
    im = Image.fromarray(under, 'RGBA')
    im.alpha_composite(low)
    return im


stool()


def sheet(who, talk):
    frames, low = [], None
    for i in range(FRAMES):
        if TEST and i not in (0, 5, 11):
            continue
        for o in ALL:
            bpy.data.objects.remove(o, do_unlink=True)
        ALL.clear()
        q = i / (FRAMES - 1)
        cx = guest(who, 0, q) if talk else guest(who, q)
        frames.append(shoot(cx, TOP, CUT))
        if i == 0 and not talk:
            low = shadow(shoot(cx, CUT, END), {'hut': -4, 'muetze': -8, 'kapuze': -14}[who])
    w, hh = round(2 * HALF * KEEP), round((CUT - TOP) * KEEP)
    name = 'reden' if talk else 'oben'
    if TEST:
        for k, f in enumerate(frames):
            f.save(OUT / f'{who}-{name}-{k}.png')
        if low:
            low.save(OUT / f'{who}-unten.png')
    else:
        im = Image.new('RGBA', (w * 4, hh * 3))
        for k, f in enumerate(frames):
            im.paste(f.resize((w, hh), Image.LANCZOS), (k % 4 * w, k // 4 * hh))
        im.save(OUT / f'{who}-{name}.webp', quality=82, method=6, alpha_quality=90)
        if low:
            # Three rows more at the top, under the body: no hairline between the two.
            low = np.pad(np.array(low.resize((w, round((END - CUT) * KEEP)), Image.LANCZOS)), ((3, 0), (0, 0), (0, 0)), 'edge')
            Image.fromarray(low).save(OUT / f'{who}-unten.webp', quality=82, method=6, alpha_quality=90)
    print(who, name, 'middle', cx, flush=True)


for who in ('hut', 'muetze', 'kapuze'):
    if not TALK_ONLY:
        sheet(who, False)
    sheet(who, True)
