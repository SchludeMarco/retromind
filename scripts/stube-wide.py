"""Joins a second photo to the right of a Stube room, so the room is twice as
wide (Marco, 2026-12-23: "der Raum darf ruhig breiter sein und mehr Bereiche
bieten"). The right half comes from ChatGPT in all four lights, made from the
left one; a wooden post at its left edge hides the seam.

  python3 scripts/stube-wide.py      (needs opencv-python, numpy, scipy, Pillow)

Reads public/stube/<room>/ and _removed_content/stube-vorlagen/, writes
public/stube/<room>/breit/: the four photos (2048 x 1536), wind and depth maps
and the wall mask, all twice as wide. Coordinates are those of the right photo.
"""
import importlib.util
import os

import cv2
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(here, file))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


depth, colors = load('depth', 'stube-depth.py'), load('colors', 'stube-colors.py')
box, outline, fitted = depth.box, depth.outline, depth.fitted
W, H, NEAR = depth.W, depth.H, depth.NEAR
SRC = '_removed_content/stube-vorlagen'

ROOMS = {
    'jugend2000': dict(
        # How much of the left half's colour of the light the right one takes on.
        match=dict(morning=0.9, day=0.5, evening=0.6, night=0.6),
        wall=[
            (box(795, 360, W, 1120), 1.13),
            (box(108, 868, 278, 1145), 1.17), (box(370, 632, 570, 820), 1.1), (box(300, 730, 338, 820), 1.1), (box(574, 730, 612, 820), 1.1), (box(660, 666, 766, 830), 1.12),
            (box(280, 1000, 378, 1126), 1.14), (box(622, 945, 818, 1132), 1.14),
        ],
        thin=[
            ([(100, 806), (788, 806), (812, 850), (812, 868), (72, 868), (76, 850)], (806, 1.08, 868, 1.2)),
            (box(88, 866, 109, 1128), 1.2), (box(776, 866, 798, 1144), 1.2),
        ],
        front=[
            ([(440, 860), (480, 815), (530, 805), (575, 825), (582, 875), (610, 890), (640, 1080), (628, 1160), (590, 1160), (535, 1195), (510, 1195), (375, 1195), (352, 1150), (430, 1105), (440, 1035), (345, 1000), (345, 975), (420, 960)], 1.13),  # little, as the wall colour behind it does not move along
            ([(0, 1400), (300, 1402), (500, 1408), (620, 1435), (690, 1478), (738, H), (0, H)], (1400, 2.15, 1536, 2.4)),
        ],
        # x from, to, nearness, and where the bed used to hide its foot: it now
        # stands in front of the bed, as the two halves of that do not quite meet.
        post=(0, 37, 2.42, 1392),
        things=[  # in front of the wall, they keep their colour
            (56, 406, 346, 558), (364, 343, 596, 508), (605, 406, 750, 548), (420, 515, 549, 608), (562, 558, 650, 626), (664, 572, 759, 639), (34, 569, 94, 658), (110, 568, 364, 742),
            (60, 674, 110, 730), (354, 516, 418, 616), (370, 630, 568, 794), (436, 792, 500, 814), (299, 728, 338, 822), (573, 730, 612, 822), (657, 666, 767, 834),
            ((630, 756), (656, 756), (654, 798), (668, 814), (626, 814)), (156, 780, 230, 815), (187, 726, 230, 786), (246, 777, 292, 822),
            ((750, 390), (770, 330), (815, 290), (840, 303), (W, 303), (W, 1058), (797, 1058), (793, 612), (770, 612)),
            (72, 804, 815, 872), (86, 860, 277, 1058), (276, 1002, 380, 1058), (774, 860, 800, 1058), (745, 860, 766, 960), (0, 0, 40, 1058),
            ((427, 985), (416, 940), (434, 870), (458, 822), (510, 802), (560, 808), (582, 830), (584, 866), (598, 875), (624, 970), (640, 1058), (446, 1058), (446, 1032), (390, 1029), (338, 1002), (338, 978), (390, 962)),
            (622, 970, 708, 1058), ((655, 1058), (703, 983), (738, 946), (785, 942), (800, 1058)),
        ],
    ),
}


def matched(right, left, amount):
    """The right photo in the light of the left: wall, ceiling and floor beside
    the seam give the difference; screens and other strong colours keep theirs."""
    a, b = left.astype(np.float32), right.astype(np.float32)
    rows = [(110, 280, 1.0), (1100, 1130, 0.5)]
    gain = np.zeros(3)
    total = 0
    for y0, y1, w in rows:
        pa = np.median(a[y0:y1, W - 330:W - 10].reshape(-1, 3), 0)
        pb = np.median(b[y0:y1, 420:760].reshape(-1, 3), 0) if y0 < 300 else np.median(b[1140:1190, 640:1000].reshape(-1, 3), 0)
        gain += w * np.log((pa + 2) / (pb + 2))
        total += w
    gain = np.exp(gain / total * amount)
    hsv = cv2.cvtColor(right, cv2.COLOR_BGR2HSV).astype(np.float32)
    own = np.clip((hsv[..., 1] / 255 - 0.6) / 0.25, 0, 1) * np.clip((hsv[..., 2] / 255 - 0.35) / 0.25, 0, 1)
    own = cv2.GaussianBlur(own, (0, 0), 4)[..., None]
    g = gain * (1 - own) + (1 - (1 - gain) * 0.25) * own
    return np.uint8(np.clip(b * g, 0, 255))


def depth_right(photo, room):
    y = np.repeat(np.arange(H, dtype=np.float32)[:, None], W, 1)
    d = np.maximum(np.ones_like(y), np.maximum(depth.ceiling(y), np.minimum(depth.floor(y), 2.1)))

    def near(n):
        if not isinstance(n, tuple):
            return n
        y0, n0, y1, n1 = n
        return np.clip(n0 + (y - y0) * (n1 - n0) / (y1 - y0), n0, n1)

    for points, n in room['wall']:
        d = np.where(outline(points) > 0, np.maximum(d, n), d)
    d = cv2.GaussianBlur(d, (0, 0), 5)
    for points, n in room['thin']:
        d = np.where(outline(points) > 0, np.maximum(d, near(n)), d)
    for points, n in room['front']:
        d = np.where(fitted(photo, points) > 0, np.maximum(d, near(n)), d)
    x0, x1, n, _ = room['post']
    d[:, x0:x1] = n
    d = cv2.dilate(d.astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    d = cv2.GaussianBlur(d, (0, 0), 1.2)
    small = cv2.resize(d, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    return cv2.merge([np.uint8(np.clip(small / NEAR * 255 + 0.5, 0, 255))] * 3)


def build(name, room):
    left, out = f'public/stube/{name}', f'public/stube/{name}/breit'
    os.makedirs(out, exist_ok=True)
    for shot, amount in room['match'].items():
        a = cv2.imread(f'{left}/{shot}.webp')
        b = cv2.imread(f'{SRC}/{name}-rechts-{shot}.webp')
        x0, x1, _, foot = room['post']
        b[foot:, x0:x1] = b[foot - (H - foot):foot, x0:x1][::-1]
        b = matched(b, a, amount)
        cv2.imwrite(f'{out}/{shot}.webp', np.hstack([a, b]), [cv2.IMWRITE_WEBP_QUALITY, 84])
        # The post once more by itself: it goes over the wall colour, like the lamp.
        os.makedirs(f'{out}/pfosten', exist_ok=True)
        cv2.imwrite(f'{out}/pfosten/{shot}.webp', b[:, x0:x1], [cv2.IMWRITE_WEBP_QUALITY, 80])
    lossless = [cv2.IMWRITE_WEBP_QUALITY, 101]
    # Nothing on the right moves in the wind.
    wind = cv2.imread(f'{left}/wind.webp')
    cv2.imwrite(f'{out}/wind.webp', np.hstack([wind, np.zeros_like(wind)]), lossless)
    right = depth_right(cv2.imread(f'{SRC}/{name}-rechts-day.webp'), room)
    cv2.imwrite(f'{out}/tiefe.webp', np.hstack([cv2.imread(f'{left}/tiefe.webp'), right]), lossless)
    # The wall mask: like plain_wall in stube-colors.py.
    h, s, v = colors.hsv(f'{SRC}/{name}-rechts-day.webp')
    shade = colors.box(0, 700, W, 1056)  # darker and warmer behind and under the desk
    m = ((h < 46) | (h > 330)) & (((s < 0.42) & (v > 0.4)) | (shade & (s < 0.68) & (v > 0.24))) & colors.box(0, 303, W, 1056)
    for t in room['things']:
        m &= ~(colors.box(*t) if isinstance(t[0], int) else colors.poly(*t))
    colors.save(colors.clean(m, 500), '/tmp/wand.webp')
    a, b = (np.asarray(Image.open(p).convert('RGBA')) for p in (f'{left}/tapete.webp', '/tmp/wand.webp'))
    Image.fromarray(np.hstack([a, b])).save(f'{out}/tapete.webp', quality=60, alpha_quality=70, method=6)


if __name__ == '__main__':
    for name, room in ROOMS.items():
        build(name, room)
