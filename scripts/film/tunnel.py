#!/usr/bin/env python3
"""The tunnel of time behind the arrival show (components/ArrivalShow.tsx), one
film per decade: public/film/tunnel-<decade>.mp4. Neon things of the decade and
pictures of the rooms rush past. The times are the show's: the dials race for
1.9 s, the year strikes and stands for 1.7 s, then one flies through it (0.7 s).
Usage: python3 scripts/film/tunnel.py 1990   (see scripts/film/README.md)
"""
import sys
import cv2
import numpy as np
from common import FPS, H, W, Film, bloom, glyphs, hexa, neon, photo, smooth

RACE, HOLD, THROUGH = 1.9, 1.7, 0.7
LONG = RACE + HOLD + THROUGH
COLORS = {
    1960: ['#ff7a1a', '#ffd21f', '#ff2f7d', '#19c8c8'], 1970: ['#ff7a1a', '#ff2f7d', '#ffd21f', '#8be02b'],
    1980: ['#ff2fa0', '#19f0ff', '#ffb01f', '#9a4bff'], 1990: ['#19f0ff', '#ff2fa0', '#39ff6a', '#ffe11f'],
    2000: ['#2f8bff', '#b14bff', '#19f0c8', '#ff4fb0'], 2010: ['#19c8ff', '#ff5a7a', '#7dff6a', '#ffc21f'],
    2020: ['#8f6bff', '#19f0ff', '#ff5ac8', '#6affc8'],
}
decade = int(sys.argv[1])
colors = COLORS[decade]
rng = np.random.default_rng(decade)

# The wall of the tunnel, unrolled: along x one flies, y goes once round.
TX, TY = 4096, 2048
wall = np.zeros((TY, TX, 3), np.uint8)
for k in range(24):
    cv2.line(wall, (0, k * TY // 24), (TX, k * TY // 24), tuple(int(v * 0.35) for v in hexa(colors[k % 2])), 4, cv2.LINE_AA)
for k in range(16):
    cv2.line(wall, (k * TX // 16, 0), (k * TX // 16, TY), tuple(int(v * 0.5) for v in hexa(colors[(k // 4) % 2])), 10, cv2.LINE_AA)
for _ in range(260):
    x, y, c = int(rng.integers(TX)), int(rng.integers(TY)), hexa(colors[rng.integers(4)])
    kind = rng.integers(5)
    s = int(rng.integers(24, 70))
    if kind <= 1:
        cv2.line(wall, (x, y), (min(TX - 1, x + int(rng.integers(200, 900))), y), c, int(rng.integers(3, 9)), cv2.LINE_AA)
    elif kind == 2:
        cv2.polylines(wall, [np.int32([(x, y - s), (x + 3 * s, y), (x, y + s)])], True, c, 7, cv2.LINE_AA)
    elif kind == 3:
        cv2.polylines(wall, [np.int32([(x + i * 26, y + (s // 2 if i % 2 else -s // 2)) for i in range(9)])], False, c, 8, cv2.LINE_AA)
    else:
        cv2.ellipse(wall, (x, y), (2 * s, s), 0, 0, 360, c, 7, cv2.LINE_AA)
wall = cv2.addWeighted(wall, 1, cv2.resize(cv2.GaussianBlur(cv2.resize(wall, (TX // 4, TY // 4)), (0, 0), 5), (TX, TY)), 0.9, 0)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
dx, dy = xx - W / 2, yy - H / 2
r = np.hypot(dx, dy) + 1
turn = (np.arctan2(dy, dx) / (2 * np.pi) + 0.5) * TY
deep = 330000 / (r + 24)
near = cv2.merge([np.clip((r - 40) / 520, 0, 1)] * 3).astype(np.float32)
near8 = (near ** 0.8 * 255).astype(np.uint8)

# What comes flying: neon things of the time, and the rooms as snapshots.
shapes, decades = glyphs()
things = [neon(shapes[n], colors[i % 4]) for i, n in enumerate(decades[decade] * 2)]


def snapshot(path, x, y):
    s = cv2.resize(photo(path)[y:y + 560, x:x + 560], (320, 320), interpolation=cv2.INTER_AREA)
    card = np.full((420, 364, 3), 235, np.uint8)
    card[22:342, 22:342] = s
    big = np.zeros((420, 420, 3), np.uint8)
    big[:, 28:392] = card
    return big


# The rooms one passes on the way back from today, none much older than the destination.
ROOMS = [('jugend2000/breit/night.webp', 220, 560), ('90er/breit/night.webp', 180, 560), ('80er/breit/night.webp', 1200, 560), ('90er/breit/evening.webp', 1300, 560),
         ('80er/breit/evening.webp', 200, 560), ('70er/breit/evening.webp', 1300, 560), ('kind/evening.webp', 200, 560), ('evening.webp', 180, 560)]
FROM = [2000, 1990, 1980, 1990, 1980, 1970, 1970, 1970]
if decade >= 2010:
    ROOMS = ROOMS[:1] + [('wohn2000/breit/evening.webp', 200, 560), ('jugend2000/breit/evening.webp', 1300, 560), ('wohn2000/breit/night.webp', 1300, 560)]
else:
    ROOMS = [p for p, y in zip(ROOMS, FROM) if y >= decade - 20]
snaps = [snapshot(*p) for p in ROOMS]
fly = []
for i in range(34):
    snap = i % 3 == 2
    a = i * 2.399 + rng.uniform(-0.3, 0.3)
    # Upright pictures: more room above and below the board than beside it.
    fly.append(dict(img=snaps[i // 3 % len(snaps)] if snap else things[i % len(things)], solid=snap, at=1.2 + i * 0.62, a=a, off=rng.uniform(1.0, 1.5), spin=rng.uniform(-40, 40), tilt=rng.uniform(-25, 25)))


def speed(t):
    if t < RACE:
        return 5.2 - 2.4 * (t / RACE)
    if t < RACE + HOLD:
        return 0.75 + 3.5 * np.exp(-(t - RACE) * 7)
    return 0.75 + 11 * smooth(t, RACE + HOLD, LONG)


def frame(z, t):
    tun = cv2.remap(wall, np.float32((deep + z * 700) % (TX - 1)), np.float32((turn + z * 42 + deep * 0.05) % (TY - 1)), cv2.INTER_LINEAR)
    return cv2.multiply(tun, near8, scale=1 / 255)


def put(img, o, z, blur):
    d = o['at'] - z
    if not 0.05 < d < 6:
        return img
    s = 0.62 / d
    size = s * W / 420
    cx = W / 2 + np.cos(o['a']) * o['off'] * W * 0.42 / d
    cy = H / 2 + np.sin(o['a']) * o['off'] * W * 0.62 / d
    if max(abs(cx - W / 2) - W / 2, abs(cy - H / 2) - H / 2) > 210 * size:
        return img
    m = cv2.getRotationMatrix2D((210, 210), o['tilt'] + o['spin'] * z * 0.4, size)
    m[0, 2] += cx - 210
    m[1, 2] += cy - 210
    show = min(1.0, (6 - d) / 2.5) * min(1.0, (d - 0.05) / 0.12)
    lay = cv2.warpAffine(o['img'], m, (W, H), flags=cv2.INTER_AREA if size < 0.6 else cv2.INTER_LINEAR)
    if o['solid']:
        mask = cv2.warpAffine(np.where(o['img'].any(2), 255, 0).astype(np.uint8), m, (W, H))
        img = cv2.multiply(img, cv2.merge([255 - cv2.convertScaleAbs(mask, alpha=show)] * 3), scale=1 / 255)
    return cv2.add(img, cv2.convertScaleAbs(lay, alpha=show * (0.8 if o['solid'] else 1)))


film = Film(f'tunnel-{decade}', 31)
z, n = 0.0, round(LONG * FPS)
yy4 = cv2.merge([np.exp(-((dx / 330) ** 2 + (dy / 260) ** 2))] * 3).astype(np.float32)
calm = ((1 - 0.72 * yy4) * 255).astype(np.uint8)
stills = []
for i in range(n):
    t = i / FPS
    v = speed(t)
    subs = 7 if v > 2 else 2
    acc = np.zeros((H, W, 3), np.uint16)
    for k in range(subs):
        img = frame(z + v / FPS * k / subs * 0.8, t)
        for o in sorted(fly, key=lambda o: -o['at']):
            img = put(img, o, (z + v / FPS * k / subs * 0.8) * 0.9, v)
        acc += img
    img = (acc // subs).astype(np.uint8)
    # Darker where the board and the year stand.
    img = cv2.multiply(img, calm, scale=1 / 255)
    # The year strikes: two rings run out through the tunnel.
    for late, c in ((0, colors[0]), (0.16, colors[1])):
        q = (t - RACE - late) / 0.75
        if 0 < q < 1:
            ring = np.zeros((H // 4, W // 4, 3), np.uint8)
            cv2.circle(ring, (W // 8, H // 8), int(q ** 0.7 * 260), hexa(c), int(5 + 16 * q), cv2.LINE_AA)
            img = cv2.addWeighted(img, 1, cv2.resize(cv2.GaussianBlur(ring, (0, 0), 1 + 3 * q), (W, H)), 1.3 * (1 - q), 0)
    img = bloom(img, 0.75 + 0.5 * np.exp(-max(0, t - RACE) * 5) * (t >= RACE))
    # In out of the white light, out into the dark.
    if t < 0.35:
        img = cv2.addWeighted(img, 1, np.full_like(img, 255), 0.8 * (1 - t / 0.35) ** 2, 0)
    out = smooth(t, LONG - 0.2, LONG - 0.02)
    if out:
        img = cv2.convertScaleAbs(img, alpha=1 - out)
    film.add(img)
    if i % 11 == 5:
        stills.append(cv2.resize(img, (150, 300), interpolation=cv2.INTER_AREA))
    z += v / FPS
film.done()
if '--sheet' in sys.argv:
    cv2.imwrite(f'/tmp/tunnel-{decade}.jpg', cv2.hconcat(stills))
