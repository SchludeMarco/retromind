"""The living pictures on the walls of the Stube (components/LivePicture.tsx).

Marco, 2026-12-28: "Die Bilder an der Wand in der Stube sind doch ein bisschen
dürftig … Mach die hübscher", "Mehr Action und Spaß", "Bessere Anlehnungen an
echte Dinge", "Auch den Bereich Gaming nicht vergessen". Real places and events
of their time in the look of travel posters; what moves is a cut-out of its own.

    pip install cairocffi numpy pillow
    python3 scripts/stube-pictures.py [name ...]

Writes public/stube/bild/<picture>-<part>.webp, the frames rahmen-<name>.webp and
the size of each cut-out (lib/pictureSizes.json). A picture is 300 × 200 units.
"""
import json
import math
import os
import random
import sys

import cairocffi as cairo
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public', 'stube', 'bild')
SIZES = os.path.join(ROOT, 'lib', 'pictureSizes.json')
K = 2.4  # pixels per unit
FONT = 'DejaVu Sans Condensed'
sizes = {}


def rgb(c, a=1.0):
    return tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)) + (a,)


class Art:
    def __init__(self, w=300, h=200):
        self.w, self.h = w, h
        self.s = cairo.ImageSurface(cairo.FORMAT_ARGB32, round(w * K), round(h * K))
        self.c = cairo.Context(self.s)
        self.c.scale(K, K)
        self.c.set_line_cap(cairo.LINE_CAP_ROUND)
        self.c.set_line_join(cairo.LINE_JOIN_ROUND)

    def ink(self, f, a=1.0):
        """A colour, or (x0, y0, x1, y1, colour, colour …) as a gradient, or ('r', x, y, r, colours …) round."""
        if isinstance(f, str):
            self.c.set_source_rgba(*rgb(f, a))
            return
        if f[0] == 'r':
            g, cols = cairo.RadialGradient(f[1], f[2], 0, f[1], f[2], f[3]), f[4:]
        else:
            g, cols = cairo.LinearGradient(*f[:4]), f[4:]
        for i, c in enumerate(cols):
            o = a
            if isinstance(c, tuple):
                c, o = c
            g.add_color_stop_rgba(i / (len(cols) - 1), *rgb(c, o))
        self.c.set_source(g)

    def done(self, f, a, line, width):
        if f:
            self.ink(f, a)
            self.c.fill_preserve() if line else self.c.fill()
        if line:
            self.ink(line)
            self.c.set_line_width(width)
            self.c.stroke()

    def poly(self, ps, f=None, a=1.0, line=None, width=1.0, close=True):
        self.c.new_path()
        for p in ps:
            self.c.line_to(*p)
        if close:
            self.c.close_path()
        self.done(f, a, line, width)

    def blob(self, ps, f=None, a=1.0, line=None, width=1.0, close=True):
        """A smooth curve through the points."""
        n = len(ps)
        self.c.new_path()
        self.c.move_to(*ps[0])
        at = (lambda i: ps[i % n]) if close else (lambda i: ps[max(0, min(n - 1, i))])
        for i in range(n if close else n - 1):
            p0, p1, p2, p3 = at(i - 1), at(i), at(i + 1), at(i + 2)
            self.c.curve_to(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, *p2)
        if close:
            self.c.close_path()
        self.done(f, a, line, width)

    def dot(self, x, y, r, f=None, a=1.0, line=None, width=1.0, ry=None):
        self.c.new_path()
        self.c.save()
        self.c.translate(x, y)
        self.c.scale(1, (ry or r) / r)
        self.c.arc(0, 0, r, 0, 2 * math.pi)
        self.c.restore()
        self.done(f, a, line, width)

    def box(self, x, y, w, h, f=None, a=1.0, r=0, line=None, width=1.0):
        self.c.new_path()
        if r:
            for cx, cy, q in ((x + w - r, y + r, -1), (x + w - r, y + h - r, 0), (x + r, y + h - r, 1), (x + r, y + r, 2)):
                self.c.arc(cx, cy, r, q * math.pi / 2, (q + 1) * math.pi / 2)
            self.c.close_path()
        else:
            self.c.rectangle(x, y, w, h)
        self.done(f, a, line, width)

    def text(self, t, x, y, size, f, space=0.0, line=None, width=2.0):
        c = self.c
        c.select_font_face(FONT, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        c.set_font_size(size)
        w = sum(c.text_extents(q)[4] + space for q in t) - space
        x -= w / 2
        c.new_path()
        for q in t:
            c.move_to(x, y)
            c.text_path(q)
            x += c.text_extents(q)[4] + space
        if line:
            self.ink(line)
            c.set_line_width(width)
            c.stroke_preserve()
        self.ink(f)
        c.fill()

    def image(self):
        a = np.frombuffer(self.s.get_data(), np.uint8).reshape(self.s.get_height(), self.s.get_width(), 4).astype(np.float32)
        al = a[..., 3:] / 255
        col = np.where(al > 0, a[..., 2::-1] / np.maximum(al, 1e-3), 0)
        return Image.fromarray(np.dstack([col.clip(0, 255), a[..., 3]]).astype(np.uint8), 'RGBA')

    def glow(self, r, strength=1.0):
        """What is drawn so far shines."""
        im = self.image()
        g = np.asarray(im.filter(ImageFilter.GaussianBlur(r * K)), np.float32).copy()
        g[..., 3] = (g[..., 3] * strength).clip(0, 255)
        return Image.alpha_composite(Image.fromarray(g.astype(np.uint8), 'RGBA'), im)


def noise(w, h, cell, seed):
    r = np.random.default_rng(seed).random((max(2, h // cell + 2), max(2, w // cell + 2))).astype(np.float32)
    return np.asarray(Image.fromarray(r).resize((w, h), Image.BICUBIC))


def save(name, art, paper=False, q=84):
    im = art if isinstance(art, Image.Image) else art.image()
    if paper:   # printed on real paper: a little grain, darker towards the edge
        a = np.asarray(im.convert('RGB'), np.float32)
        h, w = a.shape[:2]
        g = (noise(w, h, 2, 1) - 0.5) * 11 + (noise(w, h, 40, 2) - 0.5) * 12
        y, x = np.mgrid[0:h, 0:w]
        v = 1 - 0.16 * (((x / w - 0.5) ** 2 + (y / h - 0.5) ** 2) * 2) ** 1.2
        im = Image.fromarray(((a + g[..., None]) * v[..., None]).clip(0, 255).astype(np.uint8))
    os.makedirs(OUT, exist_ok=True)
    im.save(os.path.join(OUT, name + '.webp'), quality=q, method=6)
    sizes[name] = [round(im.width / K, 1), round(im.height / K, 1)]


def ridge(y, rough, seed, x0=-5, x1=305, n=6):
    """The line of a range of hills, by halving."""
    r = random.Random(seed)
    ps = [y + r.uniform(-1, 1) * rough for _ in range(3)]
    amp = rough
    for _ in range(n):
        amp *= 0.52
        out = []
        for a, b in zip(ps, ps[1:]):
            out += [a, (a + b) / 2 + r.uniform(-1, 1) * amp]
        ps = out + [ps[-1]]
    return [(x0 + (x1 - x0) * i / (len(ps) - 1), p) for i, p in enumerate(ps)]


def hills(a, y, rough, seed, f, n=6):
    a.poly([(-5, 205), *ridge(y, rough, seed, n=n), (305, 205)], f)


def cloud(a, x, y, s, f='#ffffff', al=0.9, seed=1):
    r = random.Random(seed)
    for i in range(9):
        t = i / 8 - 0.5
        a.dot(x + t * 50 * s, y - (0.25 - t * t) * 26 * s + r.uniform(-2, 2) * s, (5 + (0.25 - t * t) * 32 + r.uniform(0, 3)) * s, f, al, ry=(4 + (0.25 - t * t) * 22) * s)


def fir(a, x, y, h, f):
    for i in range(4):
        t = i / 4
        w = h * (0.1 + 0.2 * (1 - t))
        b = y - h * t * 0.75
        a.poly([(x - w, b), (x, b - h * 0.42), (x + w, b)], f)


def stars(a, n, y1, seed=3):
    r = random.Random(seed)
    for _ in range(n):
        a.dot(r.uniform(0, 300), r.uniform(0, y1), r.uniform(0.25, 0.9), '#ffffff', r.uniform(0.4, 1))


# --- 1955: with the cog railway to the Matterhorn ---------------------------
def matterhorn():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 150, '#2f7fb8', '#7dbfd6', '#fbe8bd'))
    hills(a, 112, 22, 5, (0, 80, 0, 150, '#a9cfdb', '#d8e6df'))
    m = [(78, 150), (100, 122), (118, 104), (130, 82), (140, 58), (147, 38), (154, 24), (160, 20), (166, 27), (170, 44), (177, 62), (188, 82), (200, 96), (222, 118), (252, 150)]
    a.poly(m, (100, 0, 220, 0, '#f6fbff', '#dcebf4'))
    a.poly([(160, 20), (166, 27), (170, 44), (177, 62), (188, 82), (200, 96), (222, 118), (252, 150), (176, 150), (168, 118), (172, 92), (163, 66), (165, 44)], (160, 20, 230, 150, '#5d7f9e', '#8fb0c4'))
    r = random.Random(4)
    for _ in range(46):   # bare rock
        t = r.random()
        y = 40 + t * 104
        wide = 6 + (y - 40) * 0.55
        x = 156 - r.random() * wide
        l = r.uniform(4, 13)
        a.poly([(x, y), (x + l * 0.32, y - l), (x + l * 0.6, y + 1)], '#7d8da0', r.uniform(0.4, 0.85))
    for _ in range(26):
        y = r.uniform(60, 146)
        x = 172 + r.random() * (y - 50) * 0.62
        l = r.uniform(4, 12)
        a.poly([(x, y), (x + l * 0.5, y - l), (x + l * 0.4, y + 1)], '#e8f2f8', r.uniform(0.3, 0.8))
    hills(a, 140, 10, 8, (0, 125, 0, 175, '#2f6b62', '#3c8a66'))
    for i in range(40):
        x = i * 7.8 + r.uniform(-3, 3)
        fir(a, x, 154 + r.uniform(-5, 4), r.uniform(12, 23), ['#1d4f4a', '#235d50', '#2b6b55'][i % 3])
    a.poly([(-5, 176), (305, 132), (305, 205), (-5, 205)], (0, 140, 0, 200, '#8fbf4d', '#4f8f3d'))
    for _ in range(120):
        x = r.uniform(0, 300)
        y0 = 176 - x * 0.142
        a.dot(x, r.uniform(y0 + 10, 200), r.uniform(0.6, 1.4), r.choice(['#ffffff', '#ffd84a', '#e8465a', '#f7a8c0']))
    # The track, along the slope.
    a.poly([(-5, 176.2), (305, 132.2)], line='#6b5038', width=4.4, close=False)
    a.poly([(-5, 174), (305, 130)], line='#d9d2c4', width=1.2, close=False)
    a.text('ZERMATT', 74, 36, 23, '#fff8e6', 1.5, line='#1d4a66', width=3)
    a.text('1955', 40, 52, 12, '#d8321f', 1.5)
    save('matterhorn-bg', a, True)
    t = Art(96, 26)
    for i in range(3):
        x = 2 + i * 31
        a = t
        a.box(x, 4, 29, 16, (0, 4, 0, 20, '#ef4a35', '#b81f1b'), r=2.5)
        a.box(x, 12.4, 29, 1.6, '#fff1d0')
        a.box(x + 0.5, 2.4, 28, 2.6, '#8d959c', r=1.2)
        for k in range(4):
            a.box(x + 3 + k * 6.2, 6.4, 4.6, 4.8, (0, 6, 0, 12, '#bfe6f2', '#5c93ad'), r=0.8)
        for k in (6, 12, 19, 25):
            a.dot(x + k, 21.4, 2.1, '#2b2b2e')
    a.dot(93, 16, 1.3, '#ffe98a')
    save('matterhorn-bahn', t.glow(1.2, 0.35))
    c = Art(90, 34)
    cloud(c, 42, 20, 0.95, seed=2)
    save('wolke', c)


# --- 1969: Apollo 11 --------------------------------------------------------
def apollo():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 200, '#050a24', '#14276b', '#5a3a8c', '#f07a4a'))
    stars(a, 130, 130)
    a.dot(222, 56, 60, ('r', 222, 56, 60, ('#fff3c8', 0.55), ('#fff3c8', 0.0)))
    a.dot(222, 56, 36, ('r', 210, 44, 58, '#fffbe8', '#e9dcb4', '#a99b82'))
    for x, y, r in ((210, 46, 7), (232, 62, 9), (218, 72, 5), (238, 42, 4.5), (203, 62, 4), (226, 38, 3), (246, 58, 3.4)):
        a.dot(x, y, r, '#b8a98a', 0.65)
        a.dot(x + 0.9, y + 0.9, r * 0.82, '#dccfa8', 0.9)
    r = random.Random(3)
    for i in range(24):
        cloud(a, r.uniform(-10, 310), r.uniform(176, 196), r.uniform(0.5, 1.0), ['#ffb27a', '#ff9468', '#d8668a'][i % 3], 0.35, i)
    a.box(0, 186, 300, 14, '#190f33')
    for x in (12, 50, 178, 262, 284):
        a.box(x, 178, 14, 10, '#190f33')
    # The launch tower.
    for y in range(62, 186, 9):
        a.poly([(142, y), (156, y + 9), (156, y), (142, y + 9)], line='#c2402e', width=1, close=False)
        a.poly([(142, y), (156, y)], line='#c2402e', width=1, close=False)
    for x in (142, 156):
        a.poly([(x, 58), (x, 188)], line='#d84a34', width=1.8, close=False)
    for y in (78, 106, 134):
        a.box(118, y, 26, 2.2, '#d84a34')
    a.box(84, 184, 84, 6, '#3a3350')
    a.text('APOLLO 11', 72, 34, 21, '#fff6dc', 0.6, line='#0b1236', width=3)
    a.text('16.7.1969', 46, 49, 10.5, '#ffb347', 0.8)
    save('apollo-bg', a, True)
    s = Art(32, 132)
    w = '#f7f4ea'
    side = lambda x0, x1: (x0, 0, x1, 0, '#c9c6c2', '#ffffff', '#e9e5db', '#8d8a92')
    s.box(15.5, 0, 1, 14, '#d8d4cc')
    s.poly([(13.5, 13), (18.5, 13), (21, 24), (11, 24)], side(11, 21))
    s.box(11, 24, 10, 8, side(11, 21))
    s.poly([(11, 32), (21, 32), (23, 40), (9, 40)], side(9, 23))
    s.box(9, 40, 14, 24, side(9, 23))
    s.box(9, 40, 14, 3, '#1d1c22')
    s.poly([(9, 64), (23, 64), (26, 70), (6, 70)], side(6, 26))
    s.box(6, 70, 20, 52, side(6, 26))
    for y, h in ((70, 3), (92, 3)):
        s.box(6, y, 20, h, '#1d1c22')
    s.box(6, 74, 6, 17, '#1d1c22')
    s.box(19, 97, 7, 15, '#1d1c22')
    s.box(13, 46, 6, 10, '#d8321f', r=0.6)
    s.poly([(6, 112), (1, 124), (6, 122)], '#cfcac0')
    s.poly([(26, 112), (31, 124), (26, 122)], '#8d8a92')
    for x in (8, 14, 20):
        s.poly([(x + 1, 122), (x + 4, 122), (x + 5, 128), (x, 128)], '#4a4650')
    save('apollo-rakete', s)
    f = Art(48, 96)
    f.blob([(12, 6), (36, 6), (40, 34), (30, 66), (24, 92), (18, 66), (8, 34)], (0, 0, 0, 94, '#ffcf4a', '#ff7a1a', ('#ff3a1a', 0.0)))
    f.blob([(17, 4), (31, 4), (32, 26), (24, 58), (16, 26)], (0, 0, 0, 58, '#ffffff', '#fff3a8', ('#ffd23a', 0.0)))
    save('apollo-feuer', f.glow(4, 0.9))
    c = Art(120, 60)
    for i in range(3):
        cloud(c, 34 + i * 26, 38 - (i == 1) * 8, 1.0, ['#ffd9b0', '#fff3e0', '#ffc090'][i], 0.85, i + 5)
    save('rauch', c)


# --- 1974: Bella Italia -----------------------------------------------------
def italia():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 120, '#f2552c', '#ff9a3c', '#ffe08a'))
    for i, c in enumerate(('#ff8a35', '#ffab45', '#ffca5c', '#fff0ae')):
        a.dot(206, 88, 58 - i * 12, c)
    a.poly([(20, 118), (62, 92), (88, 74), (98, 66), (105, 69), (113, 65), (124, 74), (150, 94), (196, 118)], (0, 60, 0, 120, '#7a3f7d', '#c2607a'))
    a.blob([(105, 66), (100, 54), (110, 46), (104, 36), (120, 28), (138, 32), (124, 42), (116, 52), (111, 65)], '#ffe6c0', 0.75)
    a.box(0, 112, 300, 60, (0, 112, 0, 165, '#ff9d58', '#1f9aa3', '#0e6f86'))
    r = random.Random(5)
    for _ in range(90):
        y = r.uniform(113, 150)
        l = r.uniform(3, 14)
        x = 206 + r.gauss(0, 10 + (y - 112) * 0.7)
        a.box(x - l / 2, y, l, 0.9, '#fff0ae', r.uniform(0.4, 0.95))
    for x, s in ((62, 1), (134, 0.7)):
        a.poly([(x, 126), (x, 126 - 15 * s), (x + 10 * s, 124)], '#fff8ea')
        a.poly([(x - 1.4, 126), (x - 1.4, 126 - 12 * s), (x - 8 * s, 125)], '#ffe3c0')
        a.poly([(x - 9 * s, 126.6), (x + 11 * s, 126.6), (x + 8 * s, 129.6), (x - 6 * s, 129.6)], '#a8321f')
    # The village on the rock.
    a.blob([(300, 98), (268, 102), (250, 116), (238, 130), (226, 158), (240, 176), (305, 176)], (230, 100, 300, 170, '#a86a48', '#6b3d34'))
    for i, (x, y, w, h) in enumerate(((252, 112, 13, 16), (264, 102, 14, 20), (277, 96, 13, 22), (288, 90, 14, 26), (246, 126, 14, 14), (260, 122, 15, 16), (275, 118, 15, 18), (290, 116, 14, 20))):
        a.box(x, y, w, h, ['#ffe2b0', '#ffb98a', '#fff3da', '#f79a78'][i % 4])
        a.poly([(x - 1, y), (x + w / 2, y - 4), (x + w + 1, y)], '#c2452c')
        for k in range(2):
            a.box(x + 3 + k * 5, y + 5, 2.4, 3.6, '#5a4a6b')
    a.box(0, 158, 300, 42, (0, 158, 0, 200, '#6d5a6b', '#3f3347'))
    a.box(0, 154, 300, 5, '#f4e2c4')
    for x in range(4, 300, 16):
        a.box(x, 148, 4, 8, '#f4e2c4')
    a.box(0, 147, 300, 2, '#fff3da')
    for x in range(-6, 300, 34):
        a.box(x, 184, 18, 1.8, '#ffe6a8', 0.9)
    # A stone pine.
    a.blob([(18, 160), (20, 120), (16, 84), (22, 84), (25, 120), (24, 160)], '#5a2f2a')
    for x, y, q in ((4, 80, 18), (22, 70, 24), (42, 78, 18), (30, 60, 15), (10, 64, 14)):
        a.dot(x, y, q, '#1f5a44', ry=q * 0.5)
        a.dot(x - 2, y - 2, q * 0.8, '#2f7a52', ry=q * 0.34)
    a.text('BELLA ITALIA', 134, 26, 23, '#fff6dc', 1, line='#a8321f', width=3)
    a.text('GOLFO DI NAPOLI 1974', 134, 195.5, 8.5, '#ffe6a8', 1.4)
    save('italia-bg', a, True)
    b = Art(82, 50)
    b.dot(41, 46, 36, '#000000', 0.25, ry=2.6)
    b.box(3, 6, 74, 34, (0, 6, 0, 40, '#fff8e8', '#e9dcc0'), r=9)
    b.box(2.4, 23, 75.4, 17, (0, 23, 0, 40, '#ff8a2b', '#d8541a'), r=5)
    b.box(2.4, 22, 75.4, 2, '#fff8e8')
    b.box(14, 0.6, 48, 6, '#8a5a34', r=1)
    for x, w, c in ((18, 16, '#c2402e'), (36, 11, '#2f7a9a'), (48, 12, '#e8b03a')):
        b.box(x, 0, w, 5.4, c, r=1.2)
    for i in range(4):
        b.box(8 + i * 14.6, 10, 12.4, 10.4, (0, 10, 0, 21, '#bfe9ef', '#4f93a8'), r=2.4)
    b.poly([(67, 10), (72, 10), (76, 20.4), (67, 20.4)], '#8fd0dc')
    b.box(44, 24, 0.6, 14, '#a8401a')
    b.box(29, 24, 0.6, 14, '#a8401a')
    for i in range(5):   # a flower on the door
        q = i * 2 * math.pi / 5
        b.dot(20 + 3.4 * math.cos(q), 31 + 3.4 * math.sin(q), 2.5, '#fff8e8')
    b.dot(20, 31, 2, '#ffd23a')
    b.dot(76, 29, 2.8, '#fff6b8', line='#b8b0a0', width=0.8)
    b.box(74, 36, 6, 3, '#dcd8d0', r=1.2)
    for x in (18, 61):
        b.dot(x, 40, 7.6, '#231d22')
        b.dot(x, 40, 4, '#e6e2da')
        b.dot(x, 40, 1.6, '#a8a49c')
    save('italia-bus', b)


# --- 1975: something is moving in Loch Ness ---------------------------------
def nessie():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 120, '#3f6f86', '#8fb9b0', '#f0dcae'))
    a.dot(92, 74, 46, ('r', 92, 74, 46, ('#fff6d0', 0.95), ('#fff6d0', 0.0)))
    a.dot(92, 74, 12, '#fffbe6')
    for y, rg, s, c, d in ((92, 14, 11, '#8fae9f', '#b5c7ac'), (102, 12, 15, '#5f8a78', '#8aa886'), (112, 8, 21, '#35604f', '#5a8462')):
        hills(a, y, rg, s, (0, y - 20, 0, y + 25, c, d))
    # The ruin of Urquhart Castle.
    a.blob([(180, 128), (206, 116), (236, 110), (275, 112), (305, 106), (305, 135), (180, 135)], (0, 105, 0, 135, '#6d8a3c', '#3c5a34'))
    st = (225, 0, 275, 0, '#c9b088', '#8a7358', '#54463c')
    a.poly([(232, 112), (232, 72), (236, 72), (236, 67), (241, 67), (241, 72), (246, 72), (246, 66), (251, 66), (251, 74), (256, 79), (256, 112)], st)
    a.poly([(256, 112), (256, 96), (264, 94), (268, 101), (276, 98), (284, 105), (298, 103), (298, 114)], st)
    a.poly([(204, 118), (204, 106), (212, 101), (218, 107), (232, 104), (232, 114)], st)
    for x, y in ((238, 80), (246, 80), (238, 93), (247, 93), (268, 105)):
        a.box(x, y, 3, 6, '#2c2826', r=1.4)
    a.box(0, 128, 300, 72, (0, 128, 0, 200, '#9fbfa8', '#2f6b72', '#123a4a'))
    r = random.Random(8)
    for _ in range(150):
        y = 129 + 68 * r.random() ** 1.4
        l = 4 + (y - 128) * 0.35 * r.random()
        a.box(r.uniform(0, 300), y, l, 0.5 + (y - 128) * 0.012, r.choice(['#d8e8cc', '#0f3340', '#7fb0a8']), r.uniform(0.2, 0.55))
    for _ in range(40):
        y = r.uniform(129, 165)
        a.box(92 + r.gauss(0, 8) - 5, y, r.uniform(4, 12), 1, '#fff6d0', 0.7)
    for i in range(4):
        a.dot(40 + i * 80, 127, 60, '#fff8e8', 0.13, ry=5)
    a.text('LOCH NESS', 86, 33, 24, '#fff6dc', 1, line='#1f4450', width=3)
    a.text('SCOTLAND 1975', 62, 48, 10.5, '#ffd98a', 1)
    save('nessie-bg', a, True)
    n = Art(120, 92)
    sk = (0, 0, 0, 92, '#7fc26a', '#3f8a5c', '#1f5a50')
    for x, w, h in ((70, 15, 24), (95, 11, 17), (113, 5, 9)):
        n.blob([(x - w, 92), (x - w * 0.7, 92 - h * 0.7), (x, 92 - h), (x + w * 0.7, 92 - h * 0.7), (x + w, 92)], sk)
    n.blob([(24, 92), (27, 68), (24, 48), (25, 34), (18, 30), (6, 31), (3, 25), (8, 18), (20, 12), (32, 13), (40, 24), (42, 44), (44, 66), (50, 92)], sk)
    n.blob([(27, 90), (30, 68), (28, 46), (31, 40), (36, 64), (40, 90)], '#d8eeb0', 0.5)
    for y, x in ((17, 37), (29, 42), (41, 43.5), (53, 44.5), (65, 46), (77, 48)):
        n.poly([(x - 2, y - 4), (x + 5, y), (x - 1, y + 5)], '#f2a03a')
    n.dot(20, 19, 4.4, '#ffffff')
    n.dot(18.6, 19.4, 2.3, '#17242a')
    n.dot(18, 18.6, 0.8, '#ffffff')
    n.blob([(6, 27), (13, 29), (22, 26)], line='#17403c', width=1.3, close=False)
    n.dot(6.5, 22.4, 0.9, '#17403c')
    n.poly([(24, 12), (22, 4), (27, 11)], '#f2a03a')
    n.poly([(30, 13), (31, 5), (34, 13)], '#f2a03a')
    save('nessie-kopf', n)


# --- 1985: the Nordschleife -------------------------------------------------
def ring():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 120, '#2b1055', '#a0246f', '#ff6a3d', '#ffd36b'))
    stars(a, 40, 40)
    for i in range(26):   # the sun in stripes
        y = 52 + i * 2.6
        if i > 9 and i % 3 == 0:
            continue
        w = math.sqrt(max(0, 34 ** 2 - (y - 86) ** 2))
        a.box(96 - w, y, 2 * w, 2.7, (0, 52, 0, 120, '#fff3a0', '#ff8a3a', '#ff3f7a'))
    hills(a, 104, 12, 3, '#7a2a6b')
    a.blob([(196, 128), (222, 104), (240, 90), (256, 88), (276, 102), (305, 124), (305, 140), (190, 140)], '#4a1a55')
    c = '#2b0f3c'   # the castle Nürburg
    a.box(243, 66, 9, 26, c)
    a.poly([(241.4, 66), (247.5, 54), (253.6, 66)], c)
    a.box(252, 78, 16, 14, c)
    a.box(232, 82, 12, 12, c)
    for x in (245.6, 256, 262):
        a.box(x, 83 if x > 250 else 72, 2, 3.4, '#ffd36b')
    r = random.Random(6)
    for i in range(52):
        fir(a, i * 6 + r.uniform(-2, 2), 138 + r.uniform(-3, 3), r.uniform(14, 28), ['#2b0f3c', '#381447', '#23233f'][i % 3])
    a.box(0, 136, 300, 6, (0, 136, 0, 142, '#3f8a4a', '#1f5a3c'))
    for y in (128, 132):
        a.box(0, y, 300, 2.4, (0, y, 0, y + 2.4, '#f0f0f4', '#8a8a9c'))
    for x in range(0, 300, 30):
        a.box(x, 127, 2, 13, '#6a6a7c')
    for i in range(25):
        a.box(i * 12, 142, 12, 5, '#f03a2e' if i % 2 else '#fff8f0')
    a.box(0, 147, 300, 53, (0, 147, 0, 200, '#4a4358', '#1c1826'))
    for _ in range(60):
        a.box(r.uniform(-10, 290), r.uniform(150, 198), r.uniform(10, 40), 0.7, r.choice(['#ff8a5a', '#0e0b14', '#7a6a8a']), 0.35)
    a.text('NÜRBURGRING', 186, 33, 23, '#fff6dc', 0.3, line='#c21f5a', width=3.2)
    a.text('NORDSCHLEIFE 1985', 199, 48, 10, '#19f0ff', 0.8)
    save('ring-bg', a, True)
    s = Art(112, 40)
    s.dot(56, 36, 52, '#000000', 0.35, ry=2.6)
    s.poly([(4, 13), (20, 11), (20, 14), (12, 15), (12, 20), (6, 20)], '#8f1016')
    s.poly([(4, 31), (4, 20), (14, 17), (32, 14), (46, 5), (64, 5), (80, 17), (98, 21), (109, 27), (109, 32), (4, 33)], (0, 5, 0, 33, '#ff4a3a', '#e01822', '#8f1016'))
    s.poly([(36, 15), (47, 7.4), (55, 7.4), (55, 16)], (0, 7, 0, 16, '#9fe6ff', '#1f3a5a'))
    s.poly([(57, 7.4), (63, 7.4), (74, 16), (57, 16)], (0, 7, 0, 16, '#9fe6ff', '#1f3a5a'))
    s.poly([(5, 24), (44, 24), (39, 26.6), (5, 26.6)], '#17131c')
    for i in range(5):
        s.poly([(27 + i * 4, 17), (29 + i * 4, 17), (27 + i * 4, 23), (25 + i * 4, 23)], '#5a0a12')
    s.poly([(4, 20), (108, 27.6)], line='#ffb09a', width=0.7, close=False)
    s.box(100, 25, 7, 2.6, '#fff8c0', r=1)
    s.box(3.6, 21, 3, 4, '#ffb01f', r=1)
    for x in (25, 86):
        s.dot(x, 31, 8, '#121016')
        s.dot(x, 31, 5, '#d8d8e2')
        for q in range(5):
            t = q * 2 * math.pi / 5
            s.poly([(x, 31), (x + 4.6 * math.cos(t), 31 + 4.6 * math.sin(t))], line='#4a4a58', width=1.2)
        s.dot(x, 31, 1.3, '#ff4a3a')
    save('ring-auto', s)
    f = Art(40, 18)
    f.blob([(40, 5), (22, 3), (1, 9), (22, 15), (40, 13)], (40, 0, 0, 0, '#ffffff', '#ffd23a', '#ff5a1a', ('#ff2a1a', 0.1)))
    save('ring-feuer', f.glow(1.6, 0.8))


# --- 1989: the Brandenburg Gate ----------------------------------------------
def tor():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 150, '#070b2c', '#26247a', '#8a3f9a', '#ff9a5a'))
    stars(a, 90, 90, 9)
    a.dot(150, 120, 130, ('r', 150, 120, 130, ('#ffd98a', 0.55), ('#ffb050', 0.0)), ry=70)
    r = random.Random(2)
    for i in range(24):
        x = i * 13 - 4
        if 66 < x + 6 < 232:
            continue
        a.box(x, 128 - r.uniform(0, 14), 13, 40, '#2a1a4a')
        for _ in range(3):
            a.box(x + r.uniform(1, 10), r.uniform(128, 142), 1.6, 2.4, '#ffd36b')
    st = (0, 62, 0, 146, '#fff0c8', '#f0bf72', '#b8773f')
    for x in (62, 214):   # the side buildings
        a.box(x, 108, 24, 38, st)
        a.poly([(x - 2, 108), (x + 12, 99), (x + 26, 108)], '#e0ab62')
        for k in range(4):
            a.box(x + 2 + k * 6, 113, 2.2, 32, '#a8683a')
    a.box(88, 76, 124, 8, st)
    a.box(84, 73, 132, 3.6, '#fff3d6')
    a.box(94, 64, 112, 9, (0, 64, 0, 73, '#ffe6b0', '#d89a55'))
    for i in range(12):
        a.box(97 + i * 9, 66, 5.6, 5, '#b8773f', 0.6)
    a.box(88, 84, 124, 62, '#4a2438')
    for i in range(6):
        x = 88 + i * 23
        a.box(x, 84, 9, 62, (x, 0, x + 9, 0, '#fff3d0', '#f2c680', '#a0602f'))
        for k in (2.4, 4.6, 6.8):
            a.box(x + k, 87, 0.5, 56, '#9a5f34', 0.6)
        a.box(x - 1, 84, 11, 2.4, '#fff3d6')
        a.box(x - 1, 143, 11, 3, '#e8bd7a')
    q = '#7fd0b0'   # the quadriga
    a.box(132, 58, 36, 6, '#d89a55')
    for i in range(4):
        x = 133 + i * 7.6
        a.blob([(x, 58), (x + 0.6, 50), (x - 2, 45), (x + 1, 42.5), (x + 3.4, 46), (x + 6.4, 49.5), (x + 6.4, 58), (x + 4.8, 58), (x + 4.4, 53), (x + 2, 53), (x + 1.6, 58)], q, line='#2f6a5c', width=0.5)
    a.blob([(147, 48), (147.6, 38), (149.4, 34), (151.6, 38), (153, 48)], q)
    a.dot(149.8, 32.4, 1.9, q)
    a.poly([(153.5, 48), (153.5, 24)], line=q, width=0.9, close=False)
    a.dot(153.5, 25, 2.4, line=q, width=0.9)
    a.blob([(151, 40), (158, 33), (160, 38), (153, 43)], q)
    # The wall, painted, and people on top of it.
    for i in range(46):
        x, h = i * 6.7 + r.uniform(-1, 1), r.uniform(9, 14)
        c = r.choice(['#1b1230', '#2a1a4a', '#3c1f4a', '#1a2444'])
        a.box(x - 2.4, 152 - h, 4.8, h, c, r=2)
        a.dot(x, 150 - h, 2.1, c)
        if i % 3 == 0:
            a.poly([(x - 2, 154 - h), (x - 5, 146 - h)], line=c, width=1.5, close=False)
            a.poly([(x + 2, 154 - h), (x + 5, 146 - h)], line=c, width=1.5, close=False)
        if i % 5 == 1:
            a.dot(x + 4, 146 - h, 3, ('r', x + 4, 146 - h, 3, '#ffffff', ('#ffe08a', 0.0)))
    a.box(0, 151, 300, 49, (0, 151, 0, 200, '#e8e2dc', '#a49aa8'))
    a.box(0, 149, 300, 4.4, (0, 149, 0, 153, '#ffffff', '#b8b0b8'), r=2)
    for x in range(36, 300, 38):
        a.box(x, 153, 0.8, 47, '#7a7080')
    a.text('FREIHEIT', 62, 184, 20, '#ff3f9e', 0.5, line='#ffffff', width=2.4)
    a.text('1989', 244, 187, 25, '#19c8ff', 0, line='#17131c', width=2.6)
    a.c.new_path()
    a.c.move_to(146, 190)
    a.c.curve_to(120, 174, 128, 156, 140, 160)
    a.c.curve_to(144, 161, 146, 166, 146, 168)
    a.c.curve_to(146, 166, 148, 161, 152, 160)
    a.c.curve_to(164, 156, 172, 174, 146, 190)
    a.done('#ffd23a', 1, '#17131c', 1.6)
    for _ in range(16):
        x, y = r.uniform(4, 296), r.uniform(157, 194)
        a.dot(x, y, r.uniform(0.8, 2), r.choice(['#39e07a', '#ff7a1a', '#8f5bff']), 0.8)
    a.text('BERLIN', 57, 38, 25, '#fff6dc', 1, line='#3a1a5a', width=3)
    save('tor-bg', a, True)
    funken('rot', '#ff3f6e', 5)
    funken('gold', '#ffc93a', 6)
    funken('blau', '#37d0ff', 7)


def funken(name, color, seed):
    f = Art(110, 110)
    r = random.Random(seed)
    for ring_, n in ((46, 26), (31, 18), (16, 10)):
        for i in range(n):
            t = i * 2 * math.pi / n + r.uniform(-0.06, 0.06)
            q = ring_ * r.uniform(0.88, 1.05)
            c, s = math.cos(t), math.sin(t)
            f.poly([(55 + c * q * 0.5, 55 + s * q * 0.5), (55 + c * q, 55 + s * q + q * 0.04)], line=(55, 55, 55 + c * q, 55 + s * q, (color, 0.0), color), width=1.3, close=False)
            f.dot(55 + c * q, 55 + s * q + q * 0.04, 1.6, '#fffbe6')
    save('funken-' + name, f.glow(2.2, 1.3))


# --- 11 August 1999: the sun goes dark over Munich ---------------------------
def sofi():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 150, '#2f8fd6', '#8fd0ee', '#ffeec0'))
    for x, y, s, k in ((34, 74, 0.7, 1), (262, 94, 0.8, 4), (104, 98, 0.5, 6)):
        cloud(a, x, y, s, al=0.75, seed=k)
    r = random.Random(12)
    for i in range(24):
        x, h = i * 13 - 3, r.uniform(12, 26)
        a.box(x, 158 - h, 13, 50, ['#e8b98a', '#f2d2a0', '#d89a7a', '#f7e3bf'][i % 4])
        a.poly([(x - 1, 158 - h), (x + 6.5, 150 - h), (x + 14, 158 - h)], ['#b8482f', '#a03a2c', '#c25a38'][i % 3])
        for k in range(2):
            a.box(x + 3 + k * 5, 163 - h, 2.2, 3.4, '#5a4a5c')
    # The Frauenkirche.
    a.poly([(214, 158), (214, 118), (226, 104), (276, 104), (284, 118), (284, 158)], (0, 104, 0, 158, '#b8482f', '#8f3426'))
    for x in (192, 211):
        a.box(x, 78, 16, 80, (x, 0, x + 16, 0, '#d8805a', '#b85c40', '#7a3428'))
        a.box(x - 0.8, 76, 17.6, 3, '#f0c9a0')
        a.blob([(x + 0.5, 76), (x + 1, 66), (x + 8, 59), (x + 15, 66), (x + 15.5, 76)], (x, 0, x + 16, 0, '#9fe0c0', '#4aa088', '#2a6b60'))
        a.box(x + 7.4, 51, 1.2, 9, '#ffd36b')
        a.dot(x + 8, 52, 1.7, '#ffd36b')
        a.dot(x + 8, 88, 5, '#fff6dc', line='#7a3428', width=0.8)
        a.poly([(x + 8, 88), (x + 8, 84.6)], line='#2b1a18', width=0.8, close=False)
        a.poly([(x + 8, 88), (x + 10.6, 89)], line='#2b1a18', width=0.8, close=False)
        for y in (98, 114, 130):
            a.box(x + 5.6, y, 4.8, 9, '#4a2424', r=2.2)
    a.box(0, 158, 300, 42, (0, 158, 0, 200, '#7fae58', '#3f7a42'))
    for i in range(24):   # everybody with the glasses on
        x, y = i * 13 + r.uniform(-3, 3), 190 + (i % 2) * 5
        sk = r.choice(['#f2c09a', '#c98a62', '#8a5a40', '#ffd8b8'])
        a.box(x - 6, y - 4, 12, 26, r.choice(['#e8465a', '#ffb01f', '#3f8fd6', '#fff3da', '#7a5bd0', '#2fb08a']), r=5)
        a.dot(x, y - 10, 5.4, sk)
        a.blob([(x - 5.6, y - 9), (x - 5.4, y - 15), (x, y - 17), (x + 5.4, y - 15), (x + 5.6, y - 9), (x + 3, y - 13), (x - 3, y - 13)], r.choice(['#3a241a', '#8a5a2a', '#e8c25a', '#1c1618']))
        a.box(x - 5, y - 11.6, 10, 3, '#17131c', r=1)
        a.box(x - 4.2, y - 11, 3.6, 1.8, '#ffb01f')
        a.box(x + 0.8, y - 11, 3.6, 1.8, '#ffb01f')
    a.text('SONNENFINSTERNIS', 90, 28, 14.5, '#fff8e6', 0.2, line='#1f5a94', width=2.8)
    a.text('MÜNCHEN 11.8.1999', 71, 42, 9.6, '#fff3a0', 0.4, line='#1f5a94', width=2)
    save('sofi-bg', a, True)
    s = Art(96, 96)
    s.dot(48, 48, 46, ('r', 48, 48, 46, ('#fff6c0', 0.95), ('#ffe08a', 0.4), ('#ffd23a', 0.0)))
    s.dot(48, 48, 19, ('r', 44, 44, 26, '#ffffff', '#fff0a0', '#ffc93a'))
    save('sofi-sonne', s)
    m = Art(44, 44)
    m.dot(22, 22, 19.8, '#0b0d1c')
    save('sofi-mond', m)
    c = Art(130, 130)
    for i in range(70):
        t = i * 2 * math.pi / 70
        q = r.uniform(30, 60) * (1 + 0.25 * abs(math.cos(t)))
        w = r.uniform(0.03, 0.08)
        c.poly([(65 + 18 * math.cos(t - w), 65 + 18 * math.sin(t - w)), (65 + min(q, 62) * math.cos(t), 65 + min(q, 62) * math.sin(t)), (65 + 18 * math.cos(t + w), 65 + 18 * math.sin(t + w))], ('r', 65, 65, 62, '#ffffff', ('#dfeaff', 0.8), ('#8fb4ff', 0.0)))
    c.dot(65, 65, 20.6, line='#ffffff', width=1.6)
    im = c.glow(3, 1.2)
    save('sofi-korona', im)


# --- summer 2006 -------------------------------------------------------------
def sommer06():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 90, '#1f7fd0', '#8fd6f2'))
    cloud(a, 60, 40, 0.8, al=0.85, seed=3)
    cloud(a, 236, 34, 0.9, al=0.85, seed=6)
    # The Olympiastadion: the ring of the roof, open at the marathon gate.
    a.dot(150, 104, 176, (0, 50, 0, 150, '#d9d2c2', '#9a8f84'), ry=52)
    a.dot(150, 100, 172, (0, 46, 0, 90, '#f7f9fb', '#a8b8c6'), ry=48)
    a.dot(150, 104, 150, '#3a3f52', ry=40)
    r = random.Random(1)
    cols = ['#17131c', '#e01822', '#ffc93a', '#ffffff', '#3f8fd6', '#f2c09a']
    for _ in range(3000):
        t, q = r.uniform(0, 2 * math.pi), r.uniform(0.72, 0.99)
        x, y = 150 + 150 * q * math.cos(t), 106 + 40 * q * math.sin(t)
        a.dot(x, y, 0.95, r.choice(cols), 0.9)
    for i in range(29):
        t = math.pi + i * math.pi / 28
        a.poly([(150 + 172 * math.cos(t), 100 + 48 * math.sin(t)), (150 + 150 * math.cos(t), 104 + 40 * math.sin(t))], line='#7f90a2', width=0.7, close=False)
    a.poly([(132, 50), (168, 50), (164, 80), (136, 80)], '#8fd6f2')
    for x in (130, 166):
        a.box(x, 34, 5, 44, (x, 0, x + 5, 0, '#f0e6d2', '#a89a86'))
    for i in range(5):   # flags between the towers
        a.box(137 + i * 5.6, 44, 4.4, 7, ['#17131c', '#e01822', '#ffc93a', '#e01822', '#17131c'][i])
    a.poly([(20, 200), (80, 100), (220, 100), (280, 200)], '#3f9a3a')
    a.box(0, 122, 300, 78, (0, 122, 0, 200, '#4fb046', '#2a7a30'))
    for i in range(0, 10, 2):
        x0, x1 = 60 + i * 18, 60 + (i + 1) * 18
        a.poly([(x0, 122), (x1, 122), (150 + (x1 - 150) * 2, 200), (150 + (x0 - 150) * 2, 200)], '#6cc85a', 0.55)
    a.poly([(66, 134), (234, 134)], line='#ffffff', width=1.4, close=False)
    a.poly([(66, 134), (34, 200)], line='#ffffff', width=1.6, close=False)
    a.poly([(234, 134), (266, 200)], line='#ffffff', width=1.6, close=False)
    # The goal.
    for i in range(23):
        a.poly([(105 + i * 4.1, 98), (105 + i * 4.1, 134)], line='#ffffff', width=0.35, close=False)
    for i in range(9):
        a.poly([(105, 98 + i * 4.2), (195, 98 + i * 4.2)], line='#ffffff', width=0.35, close=False)
    a.poly([(104, 135), (104, 97), (196, 97), (196, 135)], line='#ffffff', width=2.4, close=False)
    a.text('SOMMER 2006', 94, 28, 21, '#ffffff', 0.4, line='#17131c', width=3)
    a.text('BERLIN', 254, 27, 13, '#ffc93a', 1, line='#17131c', width=2.4)
    save('sommer06-bg', a, True)
    b = Art(44, 44)
    b.dot(22, 22, 20, ('r', 15, 14, 34, '#ffffff', '#f2f2f4', '#9a9cac'))
    b.c.save()
    b.c.arc(22, 22, 20, 0, 7)
    b.c.clip()
    penta = lambda x, y, q, t: [(x + q * math.cos(t + i * 2 * math.pi / 5), y + q * math.sin(t + i * 2 * math.pi / 5)) for i in range(5)]
    b.poly(penta(22, 22, 6.6, -math.pi / 2), '#1c1a24')
    for i in range(5):
        t = -math.pi / 2 + i * 2 * math.pi / 5
        b.poly([(22 + 6.6 * math.cos(t), 22 + 6.6 * math.sin(t)), (22 + 13 * math.cos(t), 22 + 13 * math.sin(t))], line='#1c1a24', width=0.9, close=False)
        b.poly(penta(22 + 19 * math.cos(t), 22 + 19 * math.sin(t), 6.4, t + math.pi), '#1c1a24')
        u = t + math.pi / 5
        b.poly([(22 + 13 * math.cos(t), 22 + 13 * math.sin(t)), (22 + 15.4 * math.cos(u), 22 + 15.4 * math.sin(u)), (22 + 13 * math.cos(t + 2 * math.pi / 5), 22 + 13 * math.sin(t + 2 * math.pi / 5))], line='#1c1a24', width=0.8, close=False)
        b.poly([(22 + 15.4 * math.cos(u), 22 + 15.4 * math.sin(u)), (22 + 21 * math.cos(u), 22 + 21 * math.sin(u))], line='#1c1a24', width=0.8, close=False)
    b.c.restore()
    save('sommer06-ball', b)


# --- 2014: balloons over Cappadocia ------------------------------------------
def ballon():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 140, '#3f7fc2', '#a8b8e0', '#ffc9a8', '#ffe9b8'))
    a.dot(58, 116, 80, ('r', 58, 116, 80, ('#fff6d0', 0.9), ('#ffd98a', 0.0)))
    a.dot(58, 116, 13, '#fffbe6')
    hills(a, 122, 9, 4, (0, 105, 0, 140, '#c98fa8', '#e8b0a0'))
    hills(a, 134, 8, 9, (0, 120, 0, 160, '#b8687a', '#d88a70'))
    r = random.Random(7)
    for i in range(9):
        x, y, s = 16 + i * 33, r.uniform(62, 104) if i < 6 else r.uniform(20, 104), r.uniform(0.12, 0.3)
        c = r.choice(['#e8465a', '#ffb01f', '#3f8fd6', '#fff3da', '#7a5bd0'])
        a.dot(x, y, 22 * s, c, 0.9, ry=24 * s)
        a.poly([(x - 14 * s, y + 18 * s), (x + 14 * s, y + 18 * s), (x + 4 * s, y + 34 * s), (x - 4 * s, y + 34 * s)], c, 0.9)
        a.box(x - 3 * s, y + 38 * s, 6 * s, 6 * s, '#5a3a2a')
    for i, (x, y, w, h) in enumerate(((20, 176, 24, 44), (52, 182, 20, 34), (96, 186, 26, 40), (238, 178, 26, 52), (272, 184, 24, 46), (206, 186, 18, 28), (150, 190, 22, 26))):
        a.blob([(x - w * 0.62, y + 24), (x - w * 0.4, y - h * 0.3), (x - w * 0.2, y - h * 0.72), (x + w * 0.2, y - h * 0.72), (x + w * 0.4, y - h * 0.3), (x + w * 0.62, y + 24)], (x - w / 2, 0, x + w / 2, 0, '#ffe3b8', '#eab084', '#a86a5c'))
        a.blob([(x - w * 0.36, y - h * 0.66), (x - w * 0.1, y - h * 1.05), (x + w * 0.04, y - h * 1.12), (x + w * 0.36, y - h * 0.66), (x, y - h * 0.58)], (x - w / 2, 0, x + w / 2, 0, '#b87a5c', '#8a4f48', '#5a3038'))
        for k in range(3):
            a.box(x - 6 + k * 5, y - h * 0.2 + (k % 2) * 7, 2.8, 4.4, '#5a3038', r=1.3)
    a.poly([(0, 192), (90, 186), (190, 194), (300, 187), (300, 200), (0, 200)], '#8a4f48')
    a.text('CAPPADOCIA', 88, 30, 20, '#fff8e6', 0.5, line='#33589a', width=3)
    a.text('2014', 32, 45, 11, '#ffe08a', 1, line='#33589a', width=2)
    save('ballon-bg', a, True)
    for name, cs in (('ballon-rot', ('#e8323f', '#ffd23a', '#ff7a2a')), ('ballon-blau', ('#2f6fd6', '#fff3da', '#19c8c8'))):
        b = Art(64, 88)
        for i in range(8):   # panels, narrower towards the sides
            u0, u1 = -math.cos(i * math.pi / 8), -math.cos((i + 1) * math.pi / 8)
            L = lambda u: [(32 + u * w, y) for w, y in ((2, 3), (17, 7), (27, 17), (30, 30), (26, 44), (16, 56), (7, 66))]
            p, q = L(u0), L(u1)
            b.poly(p + q[::-1], cs[i % 3], line=cs[i % 3], width=0.3)
        b.blob([(30, 3), (47, 7), (58, 18), (62, 30), (57, 45), (47, 57), (39, 66), (44, 40), (42, 18)], '#3a1030', 0.22)
        b.dot(20, 22, 6, '#ffffff', 0.35, ry=12)
        for x in (26, 38):
            b.poly([(x, 66), (32 + (x - 32) * 0.75, 77)], line='#5a3a2a', width=0.7, close=False)
        b.box(26.6, 76, 10.8, 9, (0, 76, 0, 85, '#b8804a', '#6b4326'), r=1.6)
        b.dot(30, 74.6, 1.7, '#3a241a')
        b.dot(34.4, 74.2, 1.7, '#8a5a40')
        save(name, b)
    f = Art(20, 26)
    f.blob([(6, 24), (10, 3), (14, 24)], (0, 3, 0, 25, '#ff7a1a', '#ffe98a', '#ffffff'))
    save('ballon-feuer', f.glow(2.2, 1.2))


# --- 2024: northern lights over Tromsø ---------------------------------------
def tromso():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 140, '#040a26', '#0b2550', '#1f5a78'))
    stars(a, 150, 110, 14)
    a.poly([(-5, 205), *[(x, y - 18 * math.exp(-((x - 218) / 34) ** 2) - 12 * math.exp(-((x - 60) / 26) ** 2)) for x, y in ridge(116, 15, 21)], (305, 205)], (0, 84, 0, 140, '#dff2fa', '#5f8fae'))
    r = random.Random(3)
    for _ in range(90):
        x, y = r.uniform(0, 300), r.uniform(108, 136)
        l = r.uniform(3, 12)
        a.poly([(x, y), (x + l * 0.4, y - l * 0.8), (x + l, y)], r.choice(['#2a4a6a', '#eef8ff', '#3f6a8a']), 0.4)
    a.box(0, 134, 300, 66, (0, 134, 0, 200, '#1f7a78', '#0f3f5c', '#061a34'))
    for _ in range(150):
        y = 135 + 60 * r.random() ** 1.3
        a.box(r.uniform(0, 300), y, r.uniform(3, 6 + (y - 134) * 0.4), 0.8, r.choice(['#5fffb8', '#0a2c48', '#9fd8e8']), r.uniform(0.2, 0.5))
    a.blob([(-5, 150), (40, 146), (92, 150), (112, 160), (80, 174), (30, 184), (-5, 186)], (0, 146, 0, 186, '#f4fbff', '#8fb4d0'))
    for i, (x, y) in enumerate(((12, 150), (42, 153), (72, 157))):
        a.box(x, y - 12, 22, 14, (0, y - 12, 0, y + 2, '#d8323a', '#9a1f2e'))
        a.poly([(x - 2, y - 11), (x + 11, y - 23), (x + 24, y - 11)], '#f4fbff')
        for k in (4, 13):
            a.box(x + k, y - 7, 5, 5, '#ffe08a')
            a.dot(x + k + 2.5, y - 4.5, 8, ('r', x + k + 2.5, y - 4.5, 8, ('#ffd36b', 0.5), ('#ffd36b', 0.0)))
            a.box(x + k, y + 5, 5, 9, '#ffd36b', 0.25)
    for x in (4, 100, 108):
        fir(a, x, 158, 20, '#123a44')
    a.text('TROMSØ', 230, 178, 25, '#eafff6', 1.5, line='#0b3a50', width=3)
    a.text('NORDLYS 2024', 238, 191, 9.4, '#7dffc8', 0.8)
    save('tromso-bg', a, True)
    for k, (cols, seed) in enumerate(((('#39ff9a', '#19e0b0'), 2), (('#b45bff', '#ff5fc8'), 5))):
        w, h = round(330 * 1.2), round(110 * 1.2)
        x = np.arange(w) / w
        rr = np.random.default_rng(seed)
        base = 0.62 + 0.16 * np.sin(x * 7 + seed) + 0.07 * np.sin(x * 17 + seed * 2)
        rays = np.convolve(rr.random(w + 8), np.ones(9) / 9, 'valid')[:w]
        rays = ((rays - rays.min()) / np.ptp(rays)) ** 1.2
        y = np.arange(h)[:, None] / h
        d = base[None] - y
        al = np.where(d > 0, np.exp(-d * (3.4 - 1.6 * rays[None])), np.exp(d * 26)) * (0.35 + 0.65 * rays[None])
        al *= np.clip(np.minimum(x, 1 - x) * 9, 0, 1)[None] * np.clip(y * 5, 0, 1)
        c0, c1 = np.array(rgb(cols[0])[:3]), np.array(rgb(cols[1])[:3])
        t = np.clip(d * 1.8, 0, 1)[..., None]
        im = Image.fromarray(np.dstack([(c0 * (1 - t) + c1 * t) * 255, al * 235]).clip(0, 255).astype(np.uint8), 'RGBA')
        save(f'tromso-licht{k}', im.resize((round(330 * K), round(110 * K)), Image.BICUBIC), q=70)
    n = Art(100, 62)   # a humpback
    n.blob([(4, 34), (12, 20), (30, 12), (52, 14), (70, 26), (82, 40), (90, 44), (98, 38), (97, 48), (92, 53), (94, 61), (84, 54), (68, 50), (46, 46), (24, 46), (8, 42)], (0, 10, 0, 56, '#4a7aa0', '#1f3f66', '#16294a'))
    n.blob([(5, 36), (22, 38), (46, 42), (66, 48), (46, 47), (24, 46), (8, 42)], '#e4f0f6')
    for i in range(5):
        n.blob([(9 + i, 37 + i * 1.7), (26, 39 + i * 1.6), (46 - i * 2, 42 + i)], line='#7f9cb4', width=0.6, close=False)
    n.blob([(34, 40), (30, 52), (20, 60), (26, 48), (28, 38)], '#cfe2ec')
    n.poly([(54, 14.6), (61, 9), (63, 20)], '#1f3f66')
    n.dot(19, 32, 1.5, '#ffffff')
    n.dot(18.8, 32.2, 0.9, '#0b1424')
    save('tromso-wal', n)
    spritzer()


def spritzer():
    s = Art(90, 40)
    r = random.Random(4)
    for _ in range(70):
        t = r.uniform(-1, 1)
        h = r.random() * (1 - abs(t)) * 34
        s.dot(45 + t * 40, 38 - h, r.uniform(0.7, 2.6), '#e8fbff', r.uniform(0.6, 1))
    for i in range(9):
        x = 9 + i * 9
        h = 26 * (1 - abs(i - 4) / 5)
        s.blob([(x - 5, 40), (x - 1, 40 - h), (x + 5, 40)], '#cdeef8', 0.75)
    save('spritzer', s)


# --- long ago: T. rex --------------------------------------------------------
def dino():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 130, '#2a9ab0', '#8fdcc0', '#fff0a8'))
    cloud(a, 44, 58, 0.7, al=0.7, seed=2)
    hills(a, 118, 12, 6, '#6fbf9a')
    a.poly([(130, 140), (164, 104), (188, 72), (196, 62), (214, 64), (222, 61), (232, 72), (256, 106), (298, 140)], (150, 0, 280, 0, '#b86a5a', '#7a3f50', '#4a2a44'))
    a.blob([(194, 63), (200, 68), (214, 67), (224, 62), (212, 60)], '#ffd23a')
    a.blob([(204, 66), (208, 84), (200, 98), (206, 122), (196, 138), (210, 138), (214, 118), (209, 100), (216, 84), (213, 66)], (0, 64, 0, 138, '#ffe04a', '#ff7a1a', '#e0321f'))
    hills(a, 136, 7, 19, (0, 125, 0, 160, '#3f9a68', '#2a7a58'))
    r = random.Random(9)
    for x, h in ((18, 78), (282, 70), (258, 46), (52, 44)):   # palms
        a.blob([(x - 2, 180), (x - 1, 180 - h / 2), (x + 3, 182 - h), (x + 6, 182 - h), (x + 3, 180 - h / 2), (x + 4, 180)], '#7a4f34')
        for i in range(9):
            t = math.pi + i * math.pi / 8
            l = h * 0.34
            ex, ey = x + 4 + math.cos(t) * l, 180 - h + math.sin(t) * l * 0.5 + l * 0.3
            a.blob([(x + 4, 180 - h), ((x + 4 + ex) / 2, (180 - h + ey) / 2 - l * 0.24), (ex, ey), ((x + 4 + ex) / 2, (180 - h + ey) / 2 - l * 0.06)], ['#2f8a4a', '#1f6b42', '#4fae52'][i % 3])
    a.box(0, 170, 300, 30, (0, 168, 0, 200, '#6cb04a', '#2f6b38'))
    for i in range(36):
        x = i * 8.6 + r.uniform(-3, 3)
        for k in range(5):
            t = -math.pi / 2 + (k - 2) * 0.42
            l = r.uniform(10, 17)
            a.poly([(x - 1.2, 202), (x + math.cos(t) * l, 202 + math.sin(t) * l), (x + 1.2, 202)], r.choice(['#1f6b3a', '#2f8a42', '#58b04a']))
    a.text('T. REX', 57, 37, 27, '#fff6dc', 1, line='#a8321f', width=3.4)
    a.text('TYRANNOSAURUS', 63, 52, 9.6, '#7a2a1f', 0.3)
    save('dino-bg', a, True)
    d = Art(112, 104)
    g = (0, 0, 0, 104, '#b0d84a', '#5aa83c', '#2a7040')
    d.blob([(66, 62), (74, 74), (70, 86), (74, 97), (62, 97), (58, 84), (56, 70)], '#2a7040')   # far leg
    d.blob([(2, 58), (20, 58), (38, 48), (52, 40), (60, 28), (64, 14), (74, 5), (92, 5), (106, 11), (109, 20), (104, 24), (88, 25), (82, 32), (82, 44), (78, 58), (68, 68), (52, 74), (34, 68), (18, 63)], g)
    d.blob([(82, 31), (90, 31), (104, 29), (100, 35), (86, 38)], '#3f8a3c')   # jaw
    d.blob([(80, 25), (92, 25), (106, 23), (102, 29), (90, 31), (82, 31)], '#a8263a')
    for i in range(7):
        d.poly([(85 + i * 3.2, 23.6), (86.6 + i * 3.2, 28.4), (88.2 + i * 3.2, 23.4)], '#fffbe6')
    for i in range(5):
        d.poly([(87 + i * 3.2, 32), (88.4 + i * 3.2, 28), (90 + i * 3.2, 31.4)], '#fffbe6')
    d.blob([(80, 40), (76, 58), (64, 68), (52, 73), (60, 62), (70, 50), (75, 40)], '#f0eaa0', 0.85)
    d.blob([(38, 60), (54, 60), (56, 74), (48, 82), (50, 94), (56, 100), (38, 100), (40, 88), (36, 76)], g)
    for x in (40, 46, 52):
        d.poly([(x, 100.6), (x + 2.4, 96), (x + 5, 100.6)], '#fffbe6')
    for x in (64, 69):
        d.poly([(x, 97.6), (x + 2.4, 93.6), (x + 5, 97.6)], '#fffbe6')
    d.blob([(74, 46), (84, 50), (90, 47), (91, 50), (84, 55), (73, 52)], '#4a9a3c')
    for i in range(9):
        t = i / 8
        x, y = 14 + t * 48, 58 - t * t * 38
        d.poly([(x - 3, y + 1), (x - 1, y - 6), (x + 4, y - 1)], '#ff8a2b')
    d.dot(80, 13, 3.2, '#fff3a0')
    d.dot(81, 13.2, 1.5, '#1c1618')
    d.poly([(75, 8.6), (85, 10.6)], line='#2a7040', width=1.8, close=False)
    d.dot(103, 14, 1, '#1f5a34')
    save('dino-rex', d)
    l = Art(70, 70)
    r = random.Random(11)
    for _ in range(46):
        t = r.uniform(-0.75, 0.75) - math.pi / 2
        q = r.uniform(10, 62)
        x, y = 35 + math.cos(t) * q, 68 + math.sin(t) * q
        l.dot(x, y, r.uniform(1, 3.4), r.choice(['#ffe04a', '#ff8a1a', '#ff3f1a']))
    l.blob([(27, 70), (32, 34), (35, 14), (39, 34), (43, 70)], (0, 14, 0, 70, '#ff7a1a', '#fff0a0'))
    save('dino-lava', l.glow(2, 0.9))


# --- gaming: the arcade of 1982 ----------------------------------------------
def arcade():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 200, '#12062e', '#3a0f5c', '#1a0a34'))
    r = random.Random(2)
    for x, c in ((150, '#ff2fa0'), (40, '#19f0ff'), (262, '#ffb01f')):
        a.dot(x, 90, 110, ('r', x, 90, 110, (c, 0.35), (c, 0.0)))
    a.poly([(0, 172), (300, 172), (300, 200), (0, 200)], (0, 170, 0, 200, '#2a1150', '#0c0420'))
    for _ in range(80):   # the carpet every arcade had
        x, y = r.uniform(0, 300), r.uniform(175, 199)
        c = r.choice(['#ff2fa0', '#19f0ff', '#ffb01f', '#39ff88', '#9a4bff'])
        k = r.randrange(3)
        if k == 0:
            a.dot(x, y, 1.6, line=c, width=0.7, ry=0.9)
        elif k == 1:
            a.poly([(x, y), (x + 3, y - 1.4), (x + 5, y + 1), (x + 8, y - 0.6)], line=c, width=0.8, close=False)
        else:
            a.poly([(x, y), (x + 4, y), (x + 2, y - 2)], c, 0.8)
    for i, (x, body, sc) in enumerate(((6, '#1f4fd8', '#19f0ff'), (62, '#d8261f', '#ffd21f'), (182, '#1f9a4a', '#ff4fd8'), (238, '#e8901a', '#39ff88'))):
        a.poly([(x, 192), (x, 66), (x + 6, 58), (x + 50, 58), (x + 56, 66), (x + 56, 192)], (x, 0, x + 56, 0, '#17101f', body, body, '#17101f'))
        a.box(x + 4, 62, 48, 14, (0, 62, 0, 76, '#ffffff', sc), r=1.5)
        a.text(['ROCKET', 'TURBO', 'GALAXY', 'JUMP!'][i], x + 28, 73, 10, body, 0, line='#ffffff', width=1.2)
        a.poly([(x + 5, 80), (x + 51, 80), (x + 47, 122), (x + 9, 122)], '#06040c')
        for _ in range(16):
            a.box(x + r.uniform(12, 43), r.uniform(84, 116), r.choice([2, 2, 4]), 2, r.choice([sc, '#ffffff', '#ff4f6a']))
        a.box(x + 24, 114, 8, 2.4, sc)
        a.poly([(x + 5, 126), (x + 51, 126), (x + 56, 138), (x, 138)], '#2b2434')
        a.poly([(x + 16, 133), (x + 16, 127)], line='#c8c8d4', width=1.4, close=False)
        a.dot(x + 16, 125.6, 2.6, '#ff3a3a')
        for k, c in enumerate(('#ffd21f', '#39ff88', '#19c8ff')):
            a.dot(x + 32 + k * 6, 132, 2, c, ry=1.4)
        for k in (18, 31):
            a.box(x + k, 154, 8, 11, '#0c0814', r=1)
            a.box(x + k + 2, 157, 4, 4, '#ff5a3a')
    # The space in the middle, where the ship comes from.
    a.box(122, 62, 56, 112, '#05030f')
    a.box(122, 62, 56, 112, line='#ff2fa0', width=1.6)
    for _ in range(40):
        a.dot(r.uniform(125, 175), r.uniform(65, 170), r.uniform(0.3, 0.9), '#ffffff')
    a.text('ARCADE', 150, 34, 25, '#fff6ff', 1, line='#ff2fa0', width=3.6)
    a.text('HIGHSCORE 1982', 150, 50, 11, '#19f0ff', 1.6)
    save('arcade-bg', a, True)
    # Sprites of our own, in big pixels.
    px('arcade-schiff', ['......w......', '......w......', '.....wcw.....', '.....wcw.....', '..r..www..r..', '..w.wwwww.w..', '..wwwbwbwww..', '.wwwwwwwwwww.', 'wwwrwwwwwrwww', 'ww..rr.rr..ww', 'w....y.y....w'], 3, {'w': '#f4f6ff', 'c': '#19f0ff', 'r': '#ff3a5a', 'b': '#3f6bff', 'y': '#ffd21f'})
    al = {'p': '#ff4fd8', 'g': '#39ff88', 'w': '#ffffff', 'k': '#120620', 'o': '#ffb01f'}
    px('arcade-gegner0', ['.g.......g.', '..ggggggg..', '.ggwkgwkgg.', 'ggggggggggg', 'g.ggkkkgg.g', '...g...g...', '..gg...gg..'], 2, al)
    px('arcade-gegner1', ['....ppp....', '..ppppppp..', '.ppwkpwkpp.', '.ppppppppp.', '..p.ppp.p..', '.p..p.p..p.'], 2, al)
    b = Art(6, 22)
    b.box(2, 3, 2, 16, '#fffbe6', r=1)
    save('arcade-schuss', b.glow(1.4, 2))
    f = Art(60, 60)
    for i in range(46):
        t, q = r.uniform(0, 7), r.uniform(2, 27)
        s = r.choice([3, 4, 5])
        f.box(round((30 + math.cos(t) * q) / 3) * 3 - 1, round((30 + math.sin(t) * q) / 3) * 3 - 1, s, s, r.choice(['#ffffff', '#ffe04a', '#ff7a1a', '#ff2f6a']))
    save('arcade-bumm', f.glow(2, 0.8))


def px(name, rows, s, cols):
    a = Art(len(rows[0]) * s + 4, len(rows) * s + 4)
    a.c.set_antialias(cairo.ANTIALIAS_NONE)
    for y, row in enumerate(rows):
        for x, c in enumerate(row):
            if c in cols:
                a.box(2 + x * s, 2 + y * s, s, s, cols[c])
    save(name, a.glow(1.5, 0.6))


# --- gaming: streetball at Rucker Park, 2001 ----------------------------------
def rucker():
    a = Art()
    a.box(0, 0, 300, 200, (0, 0, 0, 130, '#1f2a6b', '#c2407a', '#ff8a3f', '#ffd98a'))
    r = random.Random(5)
    for i in range(17):   # Harlem
        x, h = i * 18.5 - 6, r.uniform(44, 92)
        c = ['#7a2f3c', '#93403f', '#5c2547'][i % 3]
        a.box(x, 142 - h, 19, h, c)
        a.box(x - 0.6, 140 - h, 20.2, 3, '#3a1a34')
        for y in range(int(150 - h), 130, 11):
            for k in range(3):
                a.box(x + 2.6 + k * 5.4, y, 3, 5.4, '#ffd36b' if r.random() < 0.45 else '#3a1a3c')
        if i % 4 == 1:   # a water tower
            a.box(x + 4, 122 - h, 11, 12, '#4a2434')
            a.poly([(x + 3, 122 - h), (x + 9.5, 116 - h), (x + 16, 122 - h)], '#3a1a2c')
            for k in (5, 9.4, 14):
                a.box(x + k, 134 - h, 1, 7, '#3a1a2c')
    for x in range(-60, 300, 5):   # the fence
        a.poly([(x, 142), (x + 44, 98)], line='#d8c8d8', width=0.35, close=False)
        a.poly([(x + 44, 142), (x, 98)], line='#d8c8d8', width=0.35, close=False)
    a.box(0, 97, 300, 1.8, '#d8c8d8')
    for i in range(60):   # the crowd
        x, y = i * 5.1 + r.uniform(-1, 1), 136 + (i % 2) * 7
        a.box(x - 3.4, y, 6.8, 16, r.choice(['#e8323f', '#ffb01f', '#19c8c8', '#ffffff', '#39c86a', '#8f5bff']), r=2.4)
        a.dot(x, y - 3, 2.9, r.choice(['#5a3424', '#8a5a40', '#c98a62', '#3a221a']))
    a.box(0, 152, 300, 48, (0, 152, 0, 200, '#2f8a6b', '#17584a'))
    a.poly([(214, 152), (290, 152), (300, 200), (186, 200)], '#d8483a')
    a.poly([(214, 152), (186, 200)], line='#ffffff', width=1.6, close=False)
    a.blob([(150, 152), (118, 170), (108, 200)], line='#ffffff', width=1.6, close=False)
    a.box(0, 151, 300, 1.8, '#ffffff')
    # The basket, from the side.
    a.poly([(288, 180), (288, 74), (262, 62)], line='#2b2434', width=5, close=False)
    a.poly([(256, 34), (263, 31), (263, 78), (256, 81)], (256, 0, 263, 0, '#ffffff', '#b8c4d8'), line='#e8323f', width=1.4)
    a.text('RUCKER PARK', 88, 33, 21, '#fff6dc', 0.2, line='#7a1f4a', width=3)
    a.text('HARLEM NYC 2001', 68, 47, 9.6, '#ffe04a', 0.6)
    save('rucker-bg', a, True)
    k = Art(30, 34)
    for i in range(6):
        k.poly([(3 + i * 4.6, 5), (8 + i * 2.6, 32)], line='#ffffff', width=0.9, close=False)
        k.poly([(3 + i * 4.6, 5), (3 + i * 4.6 + (6 if i < 3 else -6), 20)], line='#ffffff', width=0.7, close=False)
    k.dot(14.6, 4.6, 12.4, line='#ff5a1a', width=2.2, ry=2.8)
    save('rucker-korb', k)
    p = Art(74, 96)   # a player going up, one arm high
    sk, sh, tr_ = '#6b4030', '#fff6e8', '#2f4fd8'
    limb = lambda ps, w, c: p.blob(ps, line=c, width=w, close=False)
    limb([(38, 58), (54, 62), (48, 78)], 9, tr_)
    limb([(48, 76), (42, 86)], 6, sk)
    limb([(42, 86), (48, 91)], 6.4, '#ffffff')
    limb([(32, 58), (22, 70), (8, 74)], 9.6, '#3f66f0')
    limb([(10, 74), (4, 82)], 6, sk)
    limb([(3, 82), (4, 90)], 6.4, '#e8323f')
    limb([(28, 36), (16, 44), (22, 54)], 5.6, sk)
    p.blob([(27, 32), (45, 30), (46, 46), (44, 62), (27, 62), (26, 46)], (26, 0, 46, 0, '#ffb01f', '#ff7a1a'))
    p.text('7', 36, 54, 15, sh)
    limb([(43, 34), (54, 24), (60, 10)], 6, sk)
    p.dot(38, 22, 7.6, sk)
    p.blob([(30.4, 20), (32, 14), (38, 12.6), (44.4, 14.6), (45.6, 19), (38, 17.6)], '#e8323f')
    p.dot(42.4, 22.4, 1, '#ffffff')
    p.poly([(40, 26.6), (44, 26)], line='#ffffff', width=1.2, close=False)
    save('rucker-spieler', p)
    b = Art(24, 24)
    b.dot(12, 12, 10.6, ('r', 8.4, 8, 18, '#ffb060', '#f0781e', '#a8420e'))
    for ps in (((1.6, 12), (22.4, 12)), ((12, 1.6), (12, 22.4)), ((4.6, 4.6), (8, 12), (4.6, 19.4)), ((19.4, 4.6), (16, 12), (19.4, 19.4))):
        b.blob(list(ps), line='#3a1a10', width=1, close=False)
    save('rucker-ball', b)


# --- frames ------------------------------------------------------------------
def frames():
    """Square frames, lit from the window on the right; the app stretches them (border-image)."""
    n, b = 240, 40
    y, x = np.mgrid[0:n, 0:n].astype(np.float32) + 0.5
    d = np.minimum(np.minimum(x, n - x), np.minimum(y, n - y))
    side = np.argmin(np.stack([x, y, n - x, n - y]), 0)   # left, top, right, bottom
    along = np.where((side == 0) | (side == 2), y, x)
    out = np.array([[-1, 0], [0, -1], [1, 0], [0, 1]], np.float32)[side]
    light = np.array([0.45, -0.62, 0.64])
    t = np.clip(d / b, 0, 1)
    bump = lambda c, w: np.exp(-((t - c) / w) ** 2)
    kinds = {
        # height over the width (0 outside), colours, gloss
        'gold': (5.5 * bump(0.24, 0.17) + 3.0 * bump(0.62, 0.1) + 2 * bump(0.88, 0.05) + 1.1 * np.cos(along * 2 * np.pi / 20) * bump(0.24, 0.13) + 0.8 * np.cos(along * 2 * np.pi / 10) * bump(0.62, 0.08), '#8a5a1a', '#f6cf6a', 0.9),
        'teak': (4.5 * np.clip(t * 5, 0, 1) - 3 * t, '#5a2f18', '#a86434', 0.25),
        'kiefer': (4 * bump(0.45, 0.4), '#b8803f', '#f0c98a', 0.15),
        'weiss': (6 * np.sqrt(np.clip(1 - (2 * t - 1) ** 2, 0, 1)), '#d8d2c8', '#ffffff', 0.6),
        'chrom': (6 * bump(0.3, 0.24) + 4 * bump(0.8, 0.1), '#5a6272', '#f4f8ff', 1.4),
        'schwarz': (4 * np.clip(t * 7, 0, 1) - 2 * t, '#121116', '#3a3842', 0.5),
    }
    grain = np.zeros_like(x)
    g0 = noise(n, n, 2, 3)
    for s in range(4):
        long = np.asarray(Image.fromarray(np.random.default_rng(s).random((n // 2, 6)).astype(np.float32)).resize((n, n), Image.BICUBIC))
        grain = np.where(side == s, long.T if s in (0, 2) else long, grain)
    for name, (hh, lo, hi, gloss) in kinds.items():
        # Slope across the frame: how the surface tilts outwards or inwards.
        gy, gx = np.gradient(hh)
        nn = np.stack([-gx, -gy, np.full_like(x, 0.55)], -1)
        nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        lam = np.clip(nn @ (light / np.linalg.norm(light)), 0, 1)
        half = light / np.linalg.norm(light) + np.array([0, 0, 1])
        spec = np.clip(nn @ (half / np.linalg.norm(half)), 0, 1) ** 24
        m = np.clip(lam * 1.1, 0, 1)[..., None]
        if name in ('teak', 'kiefer'):
            m = np.clip(m * 0.75 + (grain[..., None] - 0.5) * 0.7 + 0.1, 0, 1)
        c0, c1 = np.array(rgb(lo)[:3]), np.array(rgb(hi)[:3])
        col = c0 * (0.45 + 0.55 * m) * (1 - m) + c1 * m + spec[..., None] * gloss * 0.5 + (g0[..., None] - 0.5) * 0.04
        mitre = np.abs(np.abs(x - n / 2) - np.abs(y - n / 2))
        col *= (1 - 0.35 * np.exp(-(mitre / 1.1) ** 2))[..., None]
        col *= np.clip(0.4 + np.minimum(d, b - d) / 3, 0, 1)[..., None]
        al = np.where(d <= b, 255, 0)
        Image.fromarray(np.dstack([(col * 255).clip(0, 255), al]).astype(np.uint8), 'RGBA').save(os.path.join(OUT, f'rahmen-{name}.webp'), quality=88, method=6)


ALL = [matterhorn, apollo, italia, nessie, ring, tor, sofi, sommer06, ballon, tromso, dino, arcade, rucker, frames]

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    if os.path.exists(SIZES):
        sizes = json.load(open(SIZES))
    for f in ALL:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]:
            f()
    json.dump(dict(sorted(sizes.items())), open(SIZES, 'w'), indent=1)
