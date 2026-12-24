"""The short films when a thing in the Stube is opened (components/ThingFilm.tsx).

    python3 scripts/film/things.py [tv radio calendar train album] [--sheet]

Each is 1.2 s long, starts dark or with the thing itself (it grows out of the
thing in the room) and ends bright, so the area can appear out of the light.
"""
import math
import sys
import cairocffi as cairo
import cv2
import numpy as np
from common import FPS, H, W, Film, bloom, hexa, photo, smooth

N = 36
rng = np.random.default_rng(88)
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
CX, CY = W / 2, H / 2


def canvas(w=W, h=H):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    return s, cairo.Context(s)


def pixels(s):
    """Blue, green, red, alpha (premultiplied)."""
    return np.frombuffer(s.get_data(), np.uint8).reshape(s.get_height(), s.get_width(), 4).copy()


def rgb(c):
    b, g, r = hexa(c)
    return r / 255, g / 255, b / 255


def over(img, pic, m=None):
    """Lays a picture with alpha over img; m: 3 x 3 matrix."""
    if m is not None:
        pic = cv2.warpPerspective(pic, m, (W, H), flags=cv2.INTER_AREA)
    a = cv2.cvtColor(255 - pic[:, :, 3], cv2.COLOR_GRAY2BGR)
    return cv2.add(cv2.multiply(img, a, scale=1 / 255), pic[:, :, :3])


def light(img, x, y, r, color, k):
    """A soft light added at x, y."""
    d = np.clip(1 - np.hypot(XX[::4, ::4] - x, YY[::4, ::4] - y) / max(r, 1), 0, 1) ** 2 * k
    lay = (d[..., None] * np.array(hexa(color), np.float32)).clip(0, 255).astype(np.uint8)
    return cv2.add(img, cv2.resize(lay, (W, H)))


def flood(img, color, k):
    return cv2.addWeighted(img, 1 - k, np.full_like(img, hexa(color)), k, 0) if k > 0 else img


def zoom(img, z, x=CX, y=CY):
    return cv2.warpAffine(img, cv2.getRotationMatrix2D((x, y), 0, z), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def rush(img, k):
    """Blur away from the middle, k = how much larger the last copy is."""
    out = img
    for z in (1 + k / 3, 1 + k * 2 / 3, 1 + k):
        out = cv2.addWeighted(out, 0.6, zoom(img, z), 0.4, 0)
    return out


def quad(w, h, x, y, size, rx=0.0, ry=0.0, rz=0.0, hinge=(0.5, 0.5), far=1500.0):
    """Matrix that hangs a w x h picture at x, y, `size` wide, turned in space."""
    s = size / w
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    dst = []
    for u, v in ((0, 0), (w, 0), (w, h), (0, h)):
        px, py, pz = (u - hinge[0] * w) * s, (v - hinge[1] * h) * s, 0.0
        py, pz = py * cx - pz * sx, py * sx + pz * cx
        px, pz = px * cy + pz * sy, -px * sy + pz * cy
        px, py = px * cz - py * sz, px * sz + py * cz
        f = far / max(80.0, far - pz)
        dst.append((x + px * f, y + py * f))
    return cv2.getPerspectiveTransform(np.float32([(0, 0), (w, 0), (w, h), (0, h)]), np.float32(dst))


# --- television: the tube lights up, snow, then straight into the picture ---

SNOW = rng.integers(0, 230, (H // 12, W // 12), np.uint8)


def tv(i):
    t = i / (N - 1)
    if i < 5:
        img = np.zeros((H, W, 3), np.uint8)
        wide = int(W * 0.5 * smooth(i, -1, 2))
        high = int(3 + (H / 2) * smooth(i, 1.5, 5) ** 2)
        cv2.rectangle(img, (W // 2 - wide, H // 2 - high), (W // 2 + wide, H // 2 + high), (255, 246, 225), -1)
        return bloom(img, 1.4)
    if i < 11:
        snow = np.roll(SNOW, (i * 37, i * 53), (0, 1))
        img = cv2.cvtColor(cv2.resize(snow, (W, H), interpolation=cv2.INTER_NEAREST), cv2.COLOR_GRAY2BGR)
        img = cv2.multiply(img, np.array([1.1, 0.95, 0.85, 1.0]), scale=0.8)
        ghost = drive(0.05)
        k = smooth(i, 7, 11)
        img = cv2.addWeighted(img, 1 - k * 0.75, ghost, 0.2 + k * 0.8, 0)
        y = (i * 337) % H
        img[y:y + 130] = cv2.add(img[y:y + 130], (70, 70, 70, 0))
        for _ in range(7):
            a, b = int(rng.integers(0, H - 100)), int(rng.integers(20, 100))
            img[a:a + b] = np.roll(img[a:a + b], int(rng.integers(-120, 120)), 1)
    else:
        img = drive((i - 10) / (N - 11))
    split = int(round(16 * (1 - smooth(i, 12, 20)))) + 3
    img = cv2.merge([np.roll(img[:, :, 0], split, 1), img[:, :, 1], np.roll(img[:, :, 2], -split, 1)])
    img[::4] = img[::4] // 2 + img[::4] // 5
    img = rush(img, 0.25 * smooth(t, 0.4, 1))
    return flood(bloom(img, 0.7, 90), '#fff2d8', smooth(i, 27, 35))


def drive(k):
    """Over the neon grid into the setting sun."""
    hor = int(H * 0.52)
    g = np.linspace(0, 1, hor, dtype=np.float32)[:, None, None]
    top, low = np.array(hexa('#12033a'), np.float32), np.array(hexa('#ff2fa0'), np.float32)
    img = np.zeros((H, W, 3), np.uint8)
    img[:hor] = np.broadcast_to(top * (1 - g ** 2) + low * 0.75 * g ** 2, (hor, W, 3)).astype(np.uint8)
    img[hor:] = hexa('#0a0220')
    r = 190 + 760 * k ** 3
    s, c = canvas()
    c.arc(CX, hor - 40, r, 0, 2 * math.pi)
    sun = cairo.LinearGradient(0, hor - 40 - r, 0, hor - 40 + r * 0.6)
    sun.add_color_stop_rgb(0, *rgb('#fff27a'))
    sun.add_color_stop_rgb(1, *rgb('#ff3f9a'))
    c.set_source(sun)
    c.fill()
    c.set_operator(cairo.OPERATOR_CLEAR)
    for j in range(6):
        c.rectangle(0, hor - 40 + r * (0.02 + j * 0.16), W, r * (0.02 + j * 0.014))
    c.fill()
    c.rectangle(0, hor, W, H)
    c.fill()
    c.set_operator(cairo.OPERATOR_OVER)
    img = over(img, pixels(s))
    s, c = canvas()
    c.set_source_rgb(*rgb('#19f0ff'))
    for j in range(-14, 15):
        c.set_line_width(3)
        c.move_to(CX + j * 26, hor)
        c.line_to(CX + j * 330, H)
        c.stroke()
    run = (k * 9) % 1
    for j in range(16):
        z = j + 1 - run
        y = hor + (H - hor) * 0.9 / max(z, 0.15)
        if y < H + 20:
            c.set_line_width(1.5 + 7 / max(z, 0.3))
            c.move_to(0, y)
            c.line_to(W, y)
            c.stroke()
    return over(img, pixels(s))


# --- radio: right into the speaker, on the beat -----------------------------

LEVELS = rng.uniform(0.35, 1.0, (4, 48))


def radio(i):
    t = i / (N - 1)
    beat = (i % 12) / 12
    kick = math.exp(-beat * 5)
    z = 1.0 + 1.9 * t ** 2.2 + 0.07 * kick
    s, c = canvas()
    c.set_source_rgb(*rgb('#1b1a20'))
    c.paint()
    # The front plate's little holes.
    c.set_source_rgb(*rgb('#08080b'))
    step = 34 * z
    for a in range(-24, 25):
        for b in range(-46, 47):
            x, y = CX + (a + (b % 2) / 2) * step, CY + b * step * 0.86
            if -20 < x < W + 20 and -20 < y < H + 20:
                c.new_sub_path()
                c.arc(x, y, 11 * z, 0, 2 * math.pi)
    c.fill()
    R = 300 * z
    for r, a, b in ((1.0, '#d9dbe2', '#5c5f6b'), (0.93, '#17171b', '#050506'), (0.86, '#2c2c33', '#0b0b0e')):
        g = cairo.LinearGradient(CX - R, CY - R, CX + R, CY + R)
        g.add_color_stop_rgb(0, *rgb(a))
        g.add_color_stop_rgb(1, *rgb(b))
        c.set_source(g)
        c.arc(CX, CY, R * r, 0, 2 * math.pi)
        c.fill()
    push = 1 + 0.10 * kick
    cone = cairo.RadialGradient(CX, CY, R * 0.1, CX, CY, R * 0.74 * push)
    for at, col in ((0, '#050507'), (0.35, '#15151b'), (0.8, '#3b3c48'), (1, '#70727f')):
        cone.add_color_stop_rgb(at, *rgb(col))
    c.set_source(cone)
    c.arc(CX, CY, R * 0.74 * push, 0, 2 * math.pi)
    c.fill()
    c.set_source_rgba(1, 1, 1, 0.07)
    c.set_line_width(2 * z)
    for r in np.linspace(0.32, 0.7, 7):
        c.new_sub_path()
        c.arc(CX, CY, R * r * push, 0, 2 * math.pi)
    c.stroke()
    cap = cairo.RadialGradient(CX - R * 0.08, CY - R * 0.1, 2, CX, CY, R * 0.27 * push)
    for at, col in ((0, '#ffe7b0'), (0.4, '#ff8a1f'), (1, '#7a2300')):
        cap.add_color_stop_rgb(at, *rgb(col))
    c.set_source(cap)
    c.arc(CX, CY, R * 0.26 * push, 0, 2 * math.pi)
    c.fill()
    img = pixels(s)[:, :, :3].copy()
    # The level meter runs around the speaker.
    s, c = canvas()
    lev = LEVELS[i // 12] * (0.35 + 0.65 * kick)
    colors = ['#39ff88', '#39ff88', '#ffe11f', '#ffb01f', '#ff3b5c']
    for j in range(48):
        a = 2 * math.pi * j / 48
        for q in range(int(round(1 + 4 * lev[j]))):
            r = R * (1.1 + q * 0.13)
            c.set_source_rgb(*rgb(colors[q]))
            c.set_line_width(R * 0.09)
            c.arc(CX, CY, r, a - 0.045, a + 0.045)
            c.stroke()
    glow = pixels(s)
    img = over(img, glow)
    for back in (0, 12):
        age = (i % 12 + back) / 24
        if i >= back:
            cv2.circle(img, (int(CX), int(CY)), int(R * 0.3 + 1300 * age), hexa('#ffb347'), int(3 + 22 * (1 - age)), cv2.LINE_AA) if age < 0.9 else None
    img = light(img, CX, CY, R * (0.7 + 0.5 * kick), '#ff8a1f', 0.55 * kick + 0.4 * t)
    img = rush(img, 0.12 * kick + 0.3 * smooth(t, 0.6, 1))
    return flood(bloom(img, 0.8, 90), '#fff0d2', smooth(i, 27, 35))


# --- calendar: the days tear off and fly past -------------------------------

def page(n, red=False):
    w, h = 520, 640
    s, c = canvas(w, h)
    c.set_source_rgb(*rgb('#fffaf0'))
    c.rectangle(0, 0, w, h)
    c.fill()
    c.set_source_rgb(*rgb('#d9302a'))
    c.rectangle(0, 0, w, 120)
    c.fill()
    c.set_source_rgb(*rgb('#fffaf0'))
    for x in (130, 390):
        c.arc(x, 60, 20, 0, 2 * math.pi)
        c.fill()
    c.set_source_rgb(*rgb('#d9302a' if red else '#2b211a'))
    c.select_font_face('DejaVu Serif', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    c.set_font_size(330)
    e = c.text_extents(str(n))
    c.move_to(w / 2 - e[2] / 2 - e[0], 500)
    c.show_text(str(n))
    c.set_source_rgba(0.17, 0.13, 0.1, 0.16)
    c.rectangle(60, 560, 400, 8)
    c.fill()
    return pixels(s)


PAGES = [page(n, n % 7 == 0) for n in (3, 7, 11, 14, 18, 21, 23, 28, 31, 5, 9, 13)]
WAYS = [(rng.uniform(-1, 1), rng.uniform(-0.9, 0.5), rng.uniform(-1.3, 1.3)) for _ in PAGES]


def calendar(i):
    img = np.full((H, W, 3), hexa('#3a2415'), np.uint8)
    img = light(img, CX, CY - 60, 900, '#ffb861', 0.75)
    t = i / (N - 1)
    size = 430 + 900 * t ** 2.6
    fly = 13
    gone = [(i - 1 - j * 1.9) / fly for j in range(len(PAGES))]
    left = [j for j, g in enumerate(gone) if g <= 0]
    top = left[0] if left else len(PAGES) - 1
    under = PAGES[top + 1] if top + 1 < len(PAGES) else page(1, True)
    y0 = CY - size * 0.6
    img = cv2.addWeighted(img, 1, img, 0, 0)
    shadow = np.zeros((640, 520, 4), np.uint8)
    shadow[:, :, 3] = 110
    img = over(img, cv2.GaussianBlur(cv2.warpPerspective(shadow, quad(520, 640, CX + 26, y0 + 34, size, hinge=(0.5, 0)), (W, H)), (0, 0), 18))
    img = over(img, under, quad(520, 640, CX, y0, size, hinge=(0.5, 0)))
    for j in range(len(PAGES) - 1, -1, -1):
        g = gone[j]
        if j > top or g >= 1:
            continue
        g = max(0.0, g)
        wx, wy, wr = WAYS[j]
        # First it lifts at the bottom, then it tears off and comes closer.
        lift = smooth(g, 0, 0.4)
        off = smooth(g, 0.25, 1) ** 1.6
        m = quad(520, 640, CX + wx * 620 * off, y0 + wy * 700 * off + 80 * off, size * (1 + 1.5 * off), rx=-1.1 * lift + 0.7 * off, ry=wx * 1.0 * off, rz=wr * off, hinge=(0.5, 0))
        pic = cv2.warpPerspective(PAGES[j], m, (W, H), flags=cv2.INTER_LINEAR)
        if off > 0.12:
            pic = cv2.blur(pic, (1 + int(34 * off * abs(wx)), 1 + int(34 * off * abs(wy))))
        shade = 1 - 0.3 * lift + 0.2 * off
        pic[:, :, :3] = cv2.convertScaleAbs(pic[:, :, :3], alpha=min(1.0, shade))
        img = over(img, pic)
    img = rush(img, 0.35 * smooth(t, 0.55, 1))
    return flood(bloom(img, 0.35, 170), '#fff6e4', smooth(i, 27, 35))


# --- railway: the night train comes out of the tunnel ------------------------

def engine():
    w = h = 900
    s, c = canvas(w, h)
    m = w / 2

    def disc(x, y, r, a, b=None):
        g = cairo.RadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r)
        g.add_color_stop_rgb(0, *rgb(a))
        g.add_color_stop_rgb(1, *rgb(b or a))
        c.set_source(g)
        c.arc(x, y, r, 0, 2 * math.pi)
        c.fill()

    def box(x, y, bw, bh, col):
        c.set_source_rgb(*rgb(col))
        c.rectangle(x, y, bw, bh)
        c.fill()

    box(m - 250, 190, 500, 420, '#262b35')          # cab behind
    box(m - 215, 230, 120, 110, '#ffcf6b')          # its lit windows
    box(m + 95, 230, 120, 110, '#ffcf6b')
    box(m - 52, 40, 104, 170, '#232833')            # chimney
    box(m - 72, 28, 144, 34, '#b98a2f')
    disc(m, 390, 236, '#6d7686', '#191d25')         # boiler
    disc(m, 390, 200, '#4e5563', '#1b1f28')
    c.set_source_rgb(*rgb('#c9972f'))
    c.set_line_width(9)
    c.arc(m, 390, 202, 0, 2 * math.pi)
    c.stroke()
    for a in range(12):
        disc(m + 178 * math.cos(a * math.pi / 6), 390 + 178 * math.sin(a * math.pi / 6), 9, '#d9b45a', '#6b4a12')
    c.set_source_rgb(*rgb('#d9302a'))
    c.arc(m, 390, 62, 0, 2 * math.pi)
    c.fill()
    c.set_source_rgb(*rgb('#ffe9b0'))
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    c.set_font_size(66)
    e = c.text_extents('88')
    c.move_to(m - e[2] / 2 - e[0], 414)
    c.show_text('88')
    box(m - 330, 640, 660, 84, '#b3221c')           # buffer beam
    box(m - 330, 640, 660, 12, '#e85a4a')
    for x in (m - 240, m + 240):
        disc(x, 682, 58, '#8a909c', '#23262d')
        disc(x, 682, 38, '#5b606b', '#15171b')
    c.set_source_rgb(*rgb('#1b1e24'))               # cow catcher
    c.move_to(m - 300, 724)
    c.line_to(m + 300, 724)
    c.line_to(m + 210, 850)
    c.line_to(m - 210, 850)
    c.fill()
    return pixels(s)


ENGINE = None
LAMPS = ((0, -0.30), (-0.29, 0.16), (0.29, 0.16))  # in widths of the engine from its middle


def train(i):
    global ENGINE
    if ENGINE is None:
        ENGINE = engine()
    t = i / (N - 1)
    vy = H * 0.47
    img = np.zeros((H, W, 3), np.uint8)
    # Bricks of the tunnel rush past.
    s, c = canvas()
    for j in range(13, -1, -1):
        z = j + 1 - (t * 11) % 1
        r = 1050 / z
        if r > 1700 or z < 0.2:
            continue
        k = min(1, 1.6 / z)
        c.set_source_rgb(0.30 * k, 0.17 * k, 0.11 * k)
        c.set_line_width(max(2, r * 0.13))
        c.arc(CX, vy, r, math.pi, 2 * math.pi)
        c.line_to(CX + r, vy + r * 1.2)
        c.move_to(CX - r, vy)
        c.line_to(CX - r, vy + r * 1.2)
        c.stroke()
        # Sleepers.
        y = vy + 620 / z
        c.set_source_rgb(0.24 * k, 0.15 * k, 0.09 * k)
        c.rectangle(CX - 560 / z, y, 1120 / z, 90 / z)
        c.fill()
    c.set_source_rgb(0.62, 0.66, 0.74)
    for side in (-1, 1):
        c.move_to(CX, vy)
        c.line_to(CX + side * 480, H + 60)
        c.line_to(CX + side * 420, H + 60)
        c.fill()
    img = pixels(s)[:, :, :3].copy()
    size = 70 * (30 ** (t ** 1.1))
    mid = vy + size * 0.18 - size * 0.05
    img = light(img, CX, mid, size * 1.7 + 260, '#ffb861', 0.42)
    shake = 5 * math.sin(i * 2.3) * t
    m = np.float32([[size / 900, 0, CX - size / 2 + shake], [0, size / 900, mid - size / 2], [0, 0, 1]])
    img = over(img, ENGINE, m)
    # Steam out of both sides.
    for q in range(16):
        age = (t * 2.2 + q * 0.137) % 1
        side = -1 if q % 2 else 1
        x = CX + side * size * (0.36 + 0.6 * age)
        y = mid + size * (0.34 - 0.32 * age) + math.sin(q * 5) * size * 0.05
        img = light(img, x, y, size * (0.12 + 0.34 * age), '#cfd3dc', 0.3 * (1 - age))
    for lx, ly in LAMPS:
        x, y = CX + shake + lx * size, mid + ly * size
        cv2.circle(img, (int(x), int(y)), max(3, int(size * 0.05)), (235, 250, 255), -1, cv2.LINE_AA)
        img = light(img, x, y, 60 + size * 0.2, '#ffe0a0', 0.8)
    img = rush(img, 0.05 + 0.3 * smooth(t, 0.5, 1))
    return flood(bloom(img, 0.45, 165), '#fff4dc', smooth(i, 26, 34))


# --- photo album: it opens, light and pictures come out ----------------------

def cover():
    w, h = 560, 720
    s, c = canvas(w, h)
    g = cairo.LinearGradient(0, 0, w, h)
    g.add_color_stop_rgb(0, *rgb('#8a3b22'))
    g.add_color_stop_rgb(1, *rgb('#4a1a0e'))
    c.set_source(g)
    c.rectangle(0, 0, w, h)
    c.fill()
    c.set_source_rgb(*rgb('#e0b052'))
    c.set_line_width(7)
    c.rectangle(34, 34, w - 68, h - 68)
    c.stroke()
    for x, y, a, b in ((0, 0, 1, 1), (w, 0, -1, 1), (0, h, 1, -1), (w, h, -1, -1)):
        c.move_to(x, y)
        c.line_to(x + a * 96, y)
        c.line_to(x, y + b * 96)
        c.fill()
    c.move_to(w / 2, 440)   # a heart
    c.curve_to(w / 2 - 190, 320, w / 2 - 110, 200, w / 2, 290)
    c.curve_to(w / 2 + 110, 200, w / 2 + 190, 320, w / 2, 440)
    c.fill()
    return pixels(s)


def polaroid(path, box):
    x, y, w, h = box
    pic = cv2.resize(photo(path)[y:y + h, x:x + w], (300, 300), interpolation=cv2.INTER_AREA)
    out = np.full((400, 340, 4), 255, np.uint8)
    out[:, :, :3] = hexa('#fffaf0')
    out[20:320, 20:320, :3] = pic
    return out


ALBUM = {}


def album(i):
    if not ALBUM:
        ALBUM['cover'] = cover()
        inside = np.full((720, 560, 4), 255, np.uint8)
        inside[:, :, :3] = hexa('#f3e3c2')
        ALBUM['page'] = inside
        spots = [('kind/day.webp', (330, 560, 300, 300)), ('80er/breit/day.webp', (640, 320, 380, 380)), ('70er/breit/evening.webp', (320, 560, 320, 320)),
                 ('90er/breit/day.webp', (1100, 540, 380, 380)), ('evening.webp', (330, 560, 320, 320)), ('kind/day.webp', (600, 700, 380, 380)),
                 ('90er/breit/night.webp', (300, 600, 320, 320)), ('80er/breit/day.webp', (1380, 600, 380, 380)), ('day.webp', (300, 960, 380, 380))]
        ALBUM['pics'] = [(polaroid(p, b), rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1)) for p, b in spots]
    t = i / (N - 1)
    img = np.full((H, W, 3), hexa('#2a1710'), np.uint8)
    img = light(img, CX, CY, 1000, '#c9743a', 0.7)
    size = 470 + 420 * t ** 2
    left = CX - size / 2 + size * 0.28 * smooth(t, 0.1, 0.6)
    top = CY
    hinge = (0, 0.5)
    img = over(img, ALBUM['page'], quad(560, 720, left, top, size, hinge=hinge))
    opened = smooth(t, 0.04, 0.55)
    img = light(img, left + size * 0.45, top, 300 + 900 * opened, '#ffd88a', 0.8 * opened)
    m = quad(560, 720, left, top, size, ry=-2.75 * opened, hinge=hinge, far=2200)
    pic = cv2.warpPerspective(ALBUM['cover'], m, (W, H), flags=cv2.INTER_LINEAR)
    pic[:, :, :3] = cv2.convertScaleAbs(pic[:, :, :3], alpha=1 - 0.45 * math.sin(math.pi * min(1, opened)))
    img = over(img, pic)
    for j, (p, wx, wy, wr) in enumerate(ALBUM['pics']):
        g = (t - 0.2 - j * 0.045) / 0.45
        if not 0 < g < 1:
            continue
        a = 2 * math.pi * j * 0.382
        d = 760 * g ** 1.7
        m = quad(340, 400, left + size * 0.45 * (1 - g) + (CX - left) * g + d * math.cos(a), CY + d * 1.25 * math.sin(a), 90 + 520 * g ** 1.8, rx=wx * 0.8 * g, ry=wy * 1.1 * (1 - g), rz=wr * (0.4 + 0.8 * g))
        lay = cv2.warpPerspective(p, m, (W, H), flags=cv2.INTER_AREA)
        if g > 0.7:
            lay = cv2.blur(lay, (int(1 + 26 * abs(math.cos(a)) * (g - 0.6)), int(1 + 26 * abs(math.sin(a)) * (g - 0.6))))
        img = over(img, lay)
    s, c = canvas()
    for q in range(60):    # gold dust
        a, sp = q * 2.399, 0.35 + (q * 0.618) % 1
        g = max(0.0, t - 0.15) * sp * 1.7
        c.set_source_rgba(1, 0.85, 0.45, max(0, 1 - g))
        c.arc(CX + math.cos(a) * 760 * g, CY + math.sin(a) * 980 * g, 2 + 7 * g, 0, 2 * math.pi)
        c.fill()
    img = over(img, pixels(s))
    img = rush(img, 0.2 * smooth(t, 0.55, 1))
    return flood(bloom(img, 0.5, 130), '#fff4de', smooth(i, 27, 35))


ALL = {'tv': tv, 'radio': radio, 'calendar': calendar, 'train': train, 'album': album}

if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if not a.startswith('-')] or list(ALL)
    for name in names:
        film = Film(f'oeffnen-{name}', 32 if name == 'tv' else 28)
        shots = []
        for i in range(N):
            f = ALL[name](i)
            film.add(f)
            if i % 3 == 0 or i == N - 1:
                shots.append(cv2.resize(f, (180, 360), interpolation=cv2.INTER_AREA))
        film.done()
        if '--sheet' in sys.argv:
            cv2.imwrite(f'/tmp/oeffnen-{name}.jpg', np.hstack(shots))
