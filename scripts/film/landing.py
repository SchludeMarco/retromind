#!/usr/bin/env python3
"""The landing in the dark room (lib/landing.ts), one film per room:
public/film/landung-<room>.mp4. One comes backwards out of the TV into the
room and turns to the radio, while four lights strike on the beat: 1.00 s TV,
1.48 a second light, 1.96 fairy lights, 2.44 radio. At 2.92 the ceiling lamp follows
in the app itself, whose flash covers the change from the film to the room.
The last picture is the view the app has then: the radio in the middle, the
room 1.12 times as high as the screen.
Usage: python3 scripts/film/landing.py jugendzimmer90   (see scripts/film/README.md)
"""
import ctypes
import os
import subprocess
import sys
import cv2
import numpy as np
from common import FPS, H, W, Film, bloom, hexa, photo, smooth

FIRST, BEAT, TAIL = 1.0, 0.48, 0.5
LAST = FIRST + 4 * BEAT
ROOMS = {
    # Places are the ones of components/StubeHub.tsx and components/StubeGlow.tsx.
    # second: what strikes after the TV: a lamp (x, y, colour, size of its glow),
    # neon frames round posters (x, y, w, h, colour) or a neon sign.
    'jugendzimmer90': dict(
        photos='90er/breit', depth='90er/breit/tiefe.webp', lamp='90er/lampe', post='90er/breit/pfosten', screen=(370, 728, 126, 110), radio=(735, 725, 292, 97),
        glass=(768, 398, 178, 292), second=dict(lamp=(307, 805, '#ff4a1f', 95)), speakers=((768, 783), (905, 783)), garlands=((8, 640), (1066, 1730)),
        colors=('#ff3b4e', '#39ff6a', '#3f7bff', '#ffe11f'), tv='drive'),
    'jugendzimmer80': dict(
        photos='80er/breit', depth='80er/breit/tiefe.webp', lamp='kind/lampe', post='80er/breit/pfosten', screen=(426, 726, 140, 122), radio=(755, 720, 235, 130),
        glass=(770, 395, 172, 278), second=dict(frames=((283, 434, 171, 191, '#19f0ff'), (489, 432, 118, 165, '#ff2fa0'))), speakers=((808, 803), (940, 803)), garlands=((8, 640), (1066, 1730)),
        colors=('#ff2fa0', '#19f0ff', '#ffb01f', '#9a4bff'), tv='drive'),
    'jugendzimmer70': dict(
        photos='70er/breit', depth='70er/breit/tiefe.webp', lamp='kind/lampe', post='70er/breit/pfosten', screen=(378, 720, 166, 142), radio=(760, 725, 230, 125),
        glass=(770, 395, 172, 278), second=dict(frames=((341, 385, 139, 190, '#ff7a1a'), (500, 429, 112, 164, '#ff2f7d'))), speakers=((814, 802), (930, 802)), garlands=((8, 640), (1066, 1730)),
        colors=('#ff7a1a', '#ff2f7d', '#ffd21f', '#8be02b'), tv='plasma'),
    'wohnzimmer80': dict(
        photos='.', depth='tiefe.webp', lamp='lampe', screen=(378, 720, 166, 142), radio=(770, 735, 220, 115),
        glass=(770, 395, 172, 278), second=dict(sign='sunset'), speakers=((826, 802), (943, 802)), garlands=((8, 640),),
        colors=('#ff2fa0', '#19f0ff', '#ffb01f', '#9a4bff'), tv='drive', dim=0.38),
    # The children's room has no depth map of its own; the 70s teen room stands the same way.
    'kinderzimmer': dict(
        photos='kind', depth='70er/tiefe.webp', lamp='kind/lampe', screen=(378, 720, 166, 142), radio=(760, 730, 230, 120),
        glass=(770, 395, 172, 278), second=dict(sign='moon'), speakers=((823, 802), (925, 802)), garlands=((8, 640),),
        colors=('#ff4d4d', '#ffd21f', '#37e36b', '#3fa2ff'), tv='bars', dim=0.6),
    'wohnzimmer2000': dict(
        photos='wohn2000/breit', depth='wohn2000/breit/tiefe.webp', lamp='wohn2000/lampe', post='wohn2000/breit/pfosten', screen=(326, 676, 246, 149), radio=(742, 732, 262, 160), flat=True,
        glass=(757, 397, 184, 277), second=dict(lamp=(161, 975, '#ffb050', 120)), speakers=((803, 797), (948, 797)), garlands=((1066, 1730),),
        colors=('#2f8bff', '#b14bff', '#19f0c8', '#ff4fb0'), tv='waves'),
    'jugendzimmer2000': dict(
        photos='jugend2000/breit', depth='jugend2000/breit/tiefe.webp', lamp='jugend2000/lampe', post='jugend2000/breit/pfosten', screen=(386, 706, 202, 127), radio=(748, 732, 262, 145), flat=True,
        glass=(757, 397, 184, 277), second=dict(lamp=(310, 1094, '#3f9bff', 110)), speakers=((802, 799), (957, 799)), garlands=((1066, 1730),),
        bulbs=((39, 386), (91, 361), (143, 329), (187, 355), (243, 363), (298, 383), (352, 361), (399, 348), (441, 352), (488, 338)),
        colors=('#2f8bff', '#ff3f9e', '#39ff88', '#ffc21f'), tv='waves'),
}
room = ROOMS[sys.argv[1]]
here = os.path.dirname(os.path.abspath(__file__))
so = os.path.join('/tmp', 'retromind-fly.so')
subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-shared', '-fPIC', '-fopenmp', os.path.join(here, 'fly.c'), '-o', so, '-lm'], check=True)
lib = ctypes.CDLL(so)
u8 = np.ctypeslib.ndpointer(np.uint8, flags='C_CONTIGUOUS')
lib.fly.argtypes = [u8, u8, ctypes.c_int, ctypes.c_int, u8, ctypes.c_int, ctypes.c_int] + [ctypes.c_float] * 6

night = photo(f'{room["photos"]}/night.webp')
day = photo(f'{room["photos"]}/day.webp')
PH, PW = night.shape[:2]


def paste(img, path, x, y, w, h):
    cut = cv2.resize(photo(path, cv2.IMREAD_UNCHANGED), (w, h), interpolation=cv2.INTER_AREA)
    if cut.shape[2] == 3:
        img[y:y + h, x:x + w] = cut
        return
    a = cut[:, :, 3:].astype(np.float32) / 255
    img[y:y + h, x:x + w] = (img[y:y + h, x:x + w] * (1 - a) + cut[:, :, :3] * a).astype(np.uint8)
    return a


for img, light in ((night, 'night'), (day, 'day')):
    lamp = paste(img, f'{room["lamp"]}/{light}.webp', 380, 0, 310, 440)
    if room.get('post'):
        paste(img, f'{room["post"]}/{light}.webp', 1024, 0, 37, 1536)
near = cv2.resize(photo(room['depth'], cv2.IMREAD_GRAYSCALE), (PW, PH), interpolation=cv2.INTER_LINEAR).copy()
if lamp is not None:
    near[0:440, 380:690] = np.where(lamp[:, :, 0] > 0.5, int(1.33 * 102), near[0:440, 380:690])

# The room lit by one lamp: what it reaches, as the day shows it, in its colour.
gx, gy, gw, gh = room['glass']
albedo = day.copy()
hide = np.zeros((PH, PW), np.uint8)
cv2.rectangle(hide, (gx - 40, gy - 45), (gx + gw + 40, gy + gh + 10), 255, -1)
hide = cv2.GaussianBlur(hide, (0, 0), 16)
albedo = cv2.add(cv2.multiply(albedo, cv2.merge([255 - hide] * 3), scale=1 / 255), cv2.multiply(night, cv2.merge([hide] * 3), scale=1 / 255))
yy, xx = np.mgrid[0:PH:4, 0:PW:4].astype(np.float32)


def pool(x, y, wide, tall, color, much):
    """How much light of a colour falls where (quarter size, float)."""
    m = much / (1 + ((xx - x) / wide) ** 2 + ((yy - y) / tall) ** 2) ** 1.6
    return m[:, :, None] * (np.float32(hexa(color)) / 255)


def lit(light, base):
    """The photo under that light, over the night photo dimmed to `base`."""
    up = cv2.resize(np.clip(light, 0, 1.6), (PW, PH), interpolation=cv2.INTER_LINEAR)
    a = cv2.multiply(albedo, cv2.convertScaleAbs(up, alpha=160), scale=1 / 160)
    return cv2.add(a, cv2.convertScaleAbs(night, alpha=base))


def add_glow(img, x, y, rad, color, much):
    x0, x1, y0, y1 = max(0, x - rad), min(PW, x + rad), max(0, y - rad), min(PH, y + rad)
    v, u = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    d = np.hypot(u - x, v - y) / rad
    g = np.clip(1 - d, 0, 1) ** 2.2 * much
    core = np.clip(1 - d * 3.2, 0, 1) ** 1.2 * much
    img[y0:y1, x0:x1] = np.clip(img[y0:y1, x0:x1] + g[:, :, None] * np.float32(hexa(color)) + core[:, :, None] * 255, 0, 255).astype(np.uint8)


sx, sy, sw, sh = room['screen']
TV_NEAR = float(near[int(sy + sh / 2), int(sx + sw / 2)]) * 2.5 / 255
TW, TH = 504, round(504 * sh / sw)
tvx, tvy = sx + sw / 2, sy + sh / 2
tv = pool(tvx, tvy + 40, 300, 270, '#46c8ff', 0.6) + pool(tvx, tvy + 330, 420, 260, '#ff4fb0', 0.26)
two = room['second']


def tube(img, draw):
    """Neon over the photo: wide faint light, narrower, then the bright core."""
    for wide, k in ((34, 0.10), (20, 0.16), (11, 0.4), (6, 0.95), (2, 1.0)):
        lay = np.zeros_like(img)
        draw(lay, wide, None if wide > 2 else (255, 255, 255))
        img[:] = cv2.addWeighted(img, 1, lay, k, 0)


def sunset(lay, w, c):
    p = lambda x, y: (int(260 + x), int(415 + y))
    a, b, d = (c or hexa(room['colors'][k]) for k in (2, 0, 1))
    cv2.ellipse(lay, p(100, 104), (52, 52), 0, 180, 360, a, w, cv2.LINE_AA)
    for x0, x1, y in ((34, 166, 104), (50, 150, 120), (68, 132, 136)):
        cv2.line(lay, p(x0, y), p(x1, y), b, w, cv2.LINE_AA)
    cv2.line(lay, p(84, 104), p(84, 78), d, w, cv2.LINE_AA)
    for x, y in ((58, 70), (64, 58), (104, 58), (110, 70)):
        cv2.line(lay, p(84, 78), p(x, y), d, w, cv2.LINE_AA)


def moon(lay, w, c):
    a, b = (c or hexa(room['colors'][k]) for k in (1, 3))
    t = np.linspace(-100, 60, 40) * np.pi / 180
    outer = [(317 + 38 * np.sin(-q), 408 + 38 * -np.cos(q)) for q in np.linspace(0.1, 4.2, 40)]
    inner = [(345 + 34 * np.sin(-q), 400 + 34 * -np.cos(q)) for q in np.linspace(3.55, 0.75, 30)]
    cv2.polylines(lay, [np.int32(outer + inner)], True, a, w, cv2.LINE_AA)
    star = [(349, 372), (353, 382), (363, 386), (353, 390), (349, 400), (345, 390), (335, 386), (345, 382)]
    cv2.polylines(lay, [np.int32(star)], True, b, w, cv2.LINE_AA)


def second_light(img):
    before = img[0:440, 380:690].copy()
    if 'lamp' in two:
        x, y, c, size = two['lamp']
        add_glow(img, x, y - 30, size, c, 0.8)
    for x, y, w, h, c in two.get('frames', ()):
        tube(img, lambda lay, t, k: cv2.rectangle(lay, (x - 5, y - 5), (x + w + 5, y + h + 5), k or hexa(c), t, cv2.LINE_AA))
    if 'sign' in two:
        tube(img, sunset if two['sign'] == 'sunset' else moon)
    # All of it hangs on the wall, behind the ceiling lamp.
    if lamp is not None:
        img[0:440, 380:690] = (img[0:440, 380:690] * (1 - lamp) + before * lamp).astype(np.uint8)


if 'lamp' in two:
    lava = pool(two['lamp'][0], two['lamp'][1], 230, 270, two['lamp'][2], 0.75)
    FLASH2 = two['lamp'][2]
elif 'frames' in two:
    lava = sum(pool(x + w / 2, y + h / 2, 190, 210, c, 0.45) for x, y, w, h, c in two['frames'])
    FLASH2 = two['frames'][0][4]
else:
    FLASH2 = room['colors'][0 if two['sign'] == 'sunset' else 1]
    lava = pool(350, 500, 260, 260, FLASH2, 0.6)
rx, ry = room['radio'][0] + room['radio'][2] / 2, room['radio'][1] + room['radio'][3] / 2
radio = pool(rx, ry + 60, 330, 380, '#39ff88', 0.4) + pool(rx + 170, ry, 260, 300, '#ff3b8a', 0.32)
dots = list(room.get('bulbs', ()))
for x0, x1 in room['garlands']:
    bows = max(2, round((x1 - x0) / 210))
    w = (x1 - x0) / bows
    dots += [(x0 + (b + (i + 0.5) / 4) * w, 311 + 2 * (i + 0.5) / 4 * (1 - (i + 0.5) / 4) * 46) for b in range(bows) for i in range(4)]
# The fairy lights hang behind the ceiling lamp.
if lamp is not None:
    dots = [d if not (380 <= d[0] < 690 and d[1] < 440 and lamp[int(d[1]), int(d[0]) - 380, 0] > 0.3) else None for d in dots]
chain = sum(pool(x, y + 30, 95, 130, room['colors'][i % 4], 0.26) for i, (x, y) in ((i, d) for i, d in enumerate(dots) if d)) + pool(700, 420, 900, 420, '#ffb050', 0.1)

dim = room.get('dim', 1.0)
chain = chain * dim
plates = [lit(np.zeros_like(tv), 0.05 * dim), lit(tv, 0.12 * dim), lit(tv + lava, 0.3 * dim), lit(tv + lava + chain, 0.6 * dim), lit(tv + lava + chain + radio, 0.85 * dim)]
for x, y in room['speakers']:
    add_glow(plates[4], x, y, 60, '#39ff88', 0.5)
for p in plates[3:]:
    for i, (x, y) in ((i, d) for i, d in enumerate(dots) if d):
        add_glow(p, int(x), int(y), 26, room['colors'][i % 4], 0.9)
for p in plates[2:]:
    second_light(p)


def drive(t, w, h):
    """Into the sunset over a glowing grid, as on the TV of the room."""
    hz = int(h * 0.55)
    v = np.linspace(0, 1, hz)[:, None]
    img = np.zeros((h, w, 3), np.uint8)
    img[:hz] = (np.float32([90, 12, 40]) * (1 - v) + np.float32([150, 60, 235]) * v)[:, None, :].astype(np.uint8)
    cy, rad = int(h * 0.36), int(h * 0.24)
    sun = np.zeros((h, w), np.uint8)
    cv2.circle(sun, (w // 2, cy), rad, 255, -1, cv2.LINE_AA)
    for k in range(7):
        y = cy + int((((k + t * 1.5) % 7) / 7) ** 1.0 * rad)
        cv2.rectangle(sun, (0, y), (w, y + 2 + (y - cy) // 14), 0, -1)
    sun[hz:] = 0
    ramp = np.linspace(0, 1, h)[:, None, None]
    col = np.broadcast_to(np.float32([60, 225, 255]) * (1 - ramp * 1.4).clip(0) + np.float32([150, 60, 255]) * (ramp * 1.4).clip(0, 1), (h, w, 3))
    m = sun[:, :, None] / 255.0
    img = (img * (1 - m) + col * m).astype(np.uint8)
    img[hz:] = (36, 4, 18)
    for i in range(9):
        q = (i + (t * 2.6) % 1) / 9
        cv2.line(img, (0, int(hz + q * q * (h - hz))), (w, int(hz + q * q * (h - hz))), (255, 240, 25), 1 + int(3 * q), cv2.LINE_AA)
    for i in range(-9, 10):
        cv2.line(img, (w // 2 + i * 22, hz), (w // 2 + i * 130, h), (180, 47, 255), 2, cv2.LINE_AA)
    return img


TY, TX = np.mgrid[0:TH, 0:TW].astype(np.float32)


def plasma(t, w, h):
    """Swirling colours of the 70s: rings of orange, pink and yellow."""
    v = np.hypot(TX - w / 2 - 40 * np.sin(t), TY - h / 2) / 26 - t * 7 + 1.6 * np.sin(np.arctan2(TY - h / 2, TX - w / 2) * 3 + t * 2)
    k = (np.floor(v) % 4).astype(np.int32)
    return np.uint8([hexa(c) for c in ('#ff7a1a', '#ff2f7d', '#ffd21f', '#7a1f0a')])[k]


def bars(t, w, h):
    """The test picture, wandering slowly, with a dancing equalizer."""
    cols = ('#f4f4f4', '#ffe600', '#16e8ff', '#26e84a', '#ff35d0', '#ff2f3a', '#2f4bff')
    img = np.uint8([hexa(c) for c in cols])[((TX + t * 60) // (w / 7) % 7).astype(np.int32)]
    img[int(h * 0.76):] = (24, 16, 16)
    for i in range(14):
        top = int(h * (0.98 - 0.2 * abs(np.sin(t * 5 + i * 0.7))))
        cv2.rectangle(img, (int(i * w / 14) + 5, top), (int((i + 1) * w / 14) - 5, h), hexa(room['colors'][i % 4]), -1)
    return img


def waves(t, w, h):
    """Ribbons of light on a deep blue, as every flat screen showed."""
    img = np.zeros((h, w, 3), np.uint8)
    img[:] = (70, 24, 8)
    for k in range(4):
        x = np.arange(0, w, 4)
        y = h * (0.26 + 0.16 * k) + np.sin(x / (70 + k * 18) + t * (2 + k * 0.5) + k) * h * (0.10 + 0.06 * np.sin(t * 1.2 + k))
        line = [np.int32(np.stack([x, y], 1))]
        lay = np.zeros_like(img)
        cv2.polylines(lay, line, False, hexa(room['colors'][k]), 30, cv2.LINE_AA)
        img = cv2.addWeighted(img, 1, cv2.blur(lay, (1, 41)), 0.45, 0)
        cv2.polylines(img, line, False, hexa(room['colors'][k]), 4, cv2.LINE_AA)
    return img


def tv_picture(t):
    img = dict(drive=drive, plasma=plasma, bars=bars, waves=waves)[room['tv']](t, TW, TH)
    return cv2.add(img, cv2.convertScaleAbs(cv2.GaussianBlur(img, (0, 0), 9), alpha=0.6 if room['tv'] == 'drive' else 0.25))


# The glass of the tube is round and shows its lines; a flat screen is neither.
round_ = np.full((TH, TW), 255, np.uint8)
if not room.get('flat'):
    round_[:] = 0
    cv2.rectangle(round_, (44, 44), (TW - 44, TH - 44), 255, -1)
    round_ = cv2.GaussianBlur(cv2.dilate(round_, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (85, 85))), (0, 0), 4)
    scan = np.where(np.arange(TH) % 6 < 3, 255, 200).astype(np.uint8)[:, None].repeat(TW, 1)
    round_ = cv2.multiply(round_, scan, scale=1 / 255)
round_ = cv2.merge([round_] * 3)

UNIT = PH / 1.12 / H  # photo pixels per film pixel in the last picture
py = PH / 1.12 / 2 + (PH - PH / 1.12) * 0.5
half = W * UNIT / 2
px = min(max(rx, half), PW - half)
# So near that the screen fills the whole picture.
START = (1 - 0.92 * min(sh / (H * UNIT), sw / (W * UNIT))) / TV_NEAR
c0 = ((tvx - px) / TV_NEAR, (tvy - py) / TV_NEAR)
rng = np.random.default_rng(7)
dust = [(rng.uniform(-900, 900), rng.uniform(-900, 700), rng.uniform(0.4, 1), rng.uniform(0, 6), rng.uniform(1, 2.6)) for _ in range(150)]


def camera(t):
    """Out of the TV, faster and faster, then gliding to a stop before the radio."""
    out = 1 - (1 - smooth(t, 0.35, LAST)) ** 1.0
    k = out ** 0.8
    side = smooth(t, 0.9, LAST + 0.05)
    return c0[0] * (1 - side), c0[1] * (1 - side), START * (1 - k) ** 1.25


film = Film(f'landung-{sys.argv[1]}', 30)
buf = np.zeros((H, W, 3), np.uint8)
stills = []
for i in range(round((LAST + TAIL) * FPS)):
    t = i / FPS
    # Each light flickers on: a flash, a breath of dark, then it stands.
    q = (t - FIRST) / BEAT
    n = int(np.clip(np.floor(q) + 1, 0, 4))
    since = t - (FIRST + (n - 1) * BEAT)
    on = 1.0 if not n else (1.0 if since < 0.05 else 0.35 if since < 0.10 else 1.0)
    img = cv2.addWeighted(plates[max(0, n - 1)], 1 - on, plates[n], on, 0) if on < 1 else plates[n].copy()
    pic = cv2.multiply(tv_picture(t), round_, scale=1 / 255)
    small = cv2.resize(pic, (sw, sh), interpolation=cv2.INTER_AREA)
    img[sy:sy + sh, sx:sx + sw] = small
    if n >= 4:
        beat = np.exp(-((t % BEAT) / BEAT) * 3)
        for k, (x, y) in enumerate(room['speakers']):
            add_glow(img, x, y, int(60 + 40 * beat), room['colors'][k], 0.7 * beat)
    subs = 3 if 0.5 < t < 2.3 else 1
    acc = np.zeros((H, W, 3), np.uint16)
    for s in range(subs):
        cx, cy, cz = camera(t + s / subs / FPS * 0.7)
        lib.fly(img, near, PW, PH, buf, W, H, UNIT, px, py, cx, cy, cz)
        acc += buf
    out = (acc // subs).astype(np.uint8)
    cx, cy, cz = camera(t)
    scale = 1 / (1 - cz * TV_NEAR) / UNIT
    X, Y = (tvx - px - cx * TV_NEAR) * scale + W / 2, (tvy - py - cy * TV_NEAR) * scale + H / 2
    # Close up the screen is drawn sharp, not blown up from the photo.
    if scale > 1.6:
        m = np.float32([[sw * scale / TW, 0, X - sw * scale / 2], [0, sh * scale / TH, Y - sh * scale / 2]])
        big = cv2.warpAffine(pic, m, (W, H), flags=cv2.INTER_LINEAR)
        mask = cv2.warpAffine(np.full((TH, TW), 255, np.uint8), m, (W, H))
        out = cv2.add(cv2.multiply(out, cv2.merge([255 - mask] * 3), scale=1 / 255), big)
    # Dust in the light of the screen.
    if n:
        for a, b, c, d, e in dust:
            z = 1 - cz * (1 + c * 1.6)
            if z < 0.12:
                continue
            u, v = int((a - cx * (1 + c)) / UNIT / z + W / 2 + 14 * np.sin(t + d)), int((b - cy) / UNIT / z + H / 2 - 12 * t)
            if 3 < u < W - 3 and 3 < v < H - 3:
                cv2.circle(out, (u, v), max(1, int(e / z)), (150, 130, 110), -1, cv2.LINE_AA)
    flash = max(0.0, 1 - since / 0.28) ** 2 if n else 0
    out = bloom(out, 0.5 + 0.8 * flash, 110, rays=(X, Y) if -200 < X < W + 200 else None)
    if flash:
        c = {1: '#46c8ff', 2: FLASH2, 3: '#ffc21f', 4: '#39ff88'}[n]
        out = cv2.addWeighted(out, 1, np.full_like(out, 1) * np.uint8(hexa(c)), 0.16 * flash, 0)
    if t < 0.25:
        out = cv2.convertScaleAbs(out, alpha=t / 0.25)
    film.add(out)
    if i % 7 == 3:
        stills.append(cv2.resize(out, (150, 300), interpolation=cv2.INTER_AREA))
film.done()
if '--sheet' in sys.argv:
    cv2.imwrite(f'/tmp/landung-{sys.argv[1]}.jpg', cv2.hconcat(stills))
