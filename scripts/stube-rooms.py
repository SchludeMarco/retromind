"""Builds the children's room and the teen rooms of the 70s and 80s for the
Stube (components/StubeHub.tsx) from Marco's ChatGPT photos (2026-12-22,
archived in _removed_content/stube-vorlagen/, day light only).

  python3 scripts/stube-rooms.py      (needs opencv-python, numpy)

All rooms were made from the living room photo, so walls, window and furniture
stand in the same place. Morning, evening and night are therefore carried over:
how each light changes the living room, spot by spot, is applied to the new
room, and the view out of the window is taken from the lit photo itself. The
ceiling lamp is taken out (it swings as a picture of its own), then the window
is tilted and the wind map written as for the other rooms (stube-window.py).
"""
import importlib.util
import os

import cv2
import numpy as np

spec = importlib.util.spec_from_file_location('win', os.path.join(os.path.dirname(__file__), 'stube-window.py'))
win = importlib.util.module_from_spec(spec)
spec.loader.exec_module(win)

W, H = 1024, 1536
SRC, OUT = '_removed_content/stube-vorlagen', 'public/stube'
LIGHTS = {'morning': 'licht-morgen', 'evening': 'licht-abend', 'night': 'licht-nacht'}

LEFT_PLANTS = [((8, 545, 180, 830), (75, 610), 170), ((0, 885, 88, 1035), (32, 1035), 130)]
HANDLE = dict(sash=(842, 379, 687), lace_edge=943, handle=(844, 529, 859, 575, 543))
ROOMS = {
    'kind': dict(
        HANDLE,
        lace=[[(697, 322), (766, 322), (768, 480), (772, 560), (777, 701), (711, 701), (704, 560)],
              [(943, 322), (1006, 322), (1008, 701), (942, 701), (943, 480)]],
        drapes=[[(664, 322), (697, 322), (703, 560), (710, 713), (626, 713), (636, 480), (642, 400)], [(1007, 322), (1024, 322), (1024, 713), (1007, 713)]],
        calendar=(115, 418, 255, 573),
        plants=LEFT_PLANTS + [((278, 785, 360, 845), (322, 850), 60), ((600, 732, 752, 868), (654, 830), 85)],
        fill_to=(135, 395),
    ),
    '70er': dict(
        HANDLE,
        lace=[[(706, 322), (765, 322), (768, 480), (777, 700), (713, 700), (710, 560)],
              [(943, 322), (992, 322), (988, 560), (984, 700), (941, 700), (943, 480)]],
        drapes=[[(657, 322), (705, 322), (710, 560), (712, 724), (625, 724), (630, 400), (655, 400)], [(993, 322), (1024, 322), (1024, 724), (983, 724)]],
        calendar=(114, 418, 242, 573),
        plants=LEFT_PLANTS + [((595, 735, 748, 868), (652, 830), 85)],
        fill_to=(120, 288),
    ),
    '80er': dict(
        HANDLE,
        lace=[[(706, 322), (764, 322), (768, 480), (777, 700), (716, 700), (713, 560)],
              [(943, 322), (991, 322), (989, 700), (942, 700), (943, 480)]],
        drapes=[[(660, 322), (706, 322), (713, 560), (715, 718), (630, 718), (634, 400), (658, 400)], [(991, 322), (1024, 322), (1024, 718), (989, 718)]],
        calendar=(115, 418, 249, 573),
        plants=LEFT_PLANTS + [((610, 735, 745, 868), (662, 830), 85)],
        fill_to=(120, 395),
    ),
}


def linear(a):
    return (a.astype(np.float32) / 255) ** 2.2


def soft_box(boxes, blur):
    m = np.zeros((H, W), np.float32)
    for x0, y0, x1, y1 in boxes:
        m[y0:y1, x0:x1] = 1
    return cv2.GaussianBlur(m, (0, 0), blur)[..., None]


def without_lamp(img, r):
    """Ceiling and wallpaper where the lamp hangs: the plain ceiling is smoothed over, the paper's pattern repeated."""
    out = img.copy()
    alpha = np.zeros((H, W), np.uint8)
    lamp = cv2.imread(f'{OUT}/lampe/day.webp', cv2.IMREAD_UNCHANGED)[..., 3]
    alpha[0:440, 380:690] = lamp
    alpha[:76] = 0  # the ceiling rose stays
    hole = cv2.dilate((alpha > 8).astype(np.uint8), np.ones((9, 9), np.uint8))
    hole[:, 666:] = 0
    edge = 299
    # Ceiling: big soft average of what is around it.
    ceil = 1 - hole[:edge]
    a = cv2.GaussianBlur(out[:edge].astype(np.float32) * ceil[..., None], (0, 0), 38)
    b = cv2.GaussianBlur(ceil.astype(np.float32), (0, 0), 38)[..., None]
    h = cv2.GaussianBlur(hole[:edge].astype(np.float32), (0, 0), 1.5)[..., None]
    out[:edge] = np.clip(out[:edge] * (1 - h) + a / np.maximum(b, 1e-4) * h, 0, 255)
    # Wallpaper: the pattern repeats itself; find how far apart.
    x0, x1 = r['fill_to']
    band = cv2.cvtColor(img[305:408, 115:290], cv2.COLOR_BGR2GRAY).astype(np.float32)
    band -= band.mean()
    best = max(range(70, 105), key=lambda p: float((band[:, p:] * band[:, :-p]).mean()))
    y0, y1 = edge, 420
    for x in range(390, 666):
        s = x
        while s >= x1:
            s -= best
        if s < x0:
            continue
        col = hole[y0:y1, x].astype(bool)
        out[y0:y1, x][col] = img[y0:y1, s][col]
    # The curtain's upper corner goes on behind the lamp.
    for x in range(640, 666):
        col = hole[322:y1, x].astype(bool)
        out[322:y1, x][col] = img[322:y1, x + 27][col]
    # Its edges, softly.
    rim = cv2.GaussianBlur(cv2.morphologyEx(hole, cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.2)[..., None]
    rim[:edge + 2] = 0
    return np.clip(out * (1 - rim) + cv2.GaussianBlur(out, (0, 0), 1.6) * rim, 0, 255).astype(np.uint8), best


def relight(img, day, lit):
    """What the light does to the living room, done to this room."""
    a, b = linear(day), linear(lit)

    def ratio(s):
        return (cv2.GaussianBlur(b, (0, 0), s) + 2e-3) / (cv2.GaussianBlur(a, (0, 0), s) + 2e-3)

    fine, mid, wide = ratio(5), ratio(24), ratio(60)
    # Where other things stand than in the living room only the broad light counts.
    m = soft_box([(225, 590, 760, 885), (690, 860, W, 1062), (90, 830, 250, 1100), (280, 345, 620, 600)], 14)
    r = fine * (1 - m) + mid * m
    low = np.clip((np.mgrid[0:H, 0:W][0] - 1040) / 90, 0, 1).astype(np.float32)[..., None]
    r = r * (1 - low) + wide * low
    out = linear(img) * np.clip(r, 0, 6)
    out = 255 * np.clip(out, 0, 1) ** (1 / 2.2)
    # Outside: the lit photo's own view.
    panes = soft_box([(778, 402, 829, 668), (864, 402, 937, 668)], 1.2)
    return np.clip(out * (1 - panes) + lit.astype(np.float32) * panes, 0, 255).astype(np.uint8)


if __name__ == '__main__':
    base = cv2.imread('_removed_content/stube-fotos-mit-lampe/day.webp')
    lights = {k: cv2.imread(f'{SRC}/{f}.webp') for k, f in LIGHTS.items()}
    flat = {}
    for name, img in {'day': base, **lights}.items():
        flat[name], _ = without_lamp(img, dict(fill_to=(135, 390)))
    for folder, src in {'kind': 'kind', '70er': 'jugend70', '80er': 'jugend80'}.items():
        r = ROOMS[folder]
        os.makedirs(f'{OUT}/{folder}', exist_ok=True)
        img, step = without_lamp(cv2.imread(f'{SRC}/{src}.webp'), r)
        print(folder, 'pattern repeats every', step)
        cv2.imwrite(f'{OUT}/{folder}/wind.webp', win.wind_map(img, r), [cv2.IMWRITE_WEBP_QUALITY, 101])
        for s in ('morning', 'day', 'evening', 'night'):
            shot = img if s == 'day' else relight(img, flat['day'], flat[s])
            cv2.imwrite(f'{OUT}/{folder}/{s}.webp', win.tilt(shot, r), [cv2.IMWRITE_WEBP_QUALITY, 86])
    # The lamp in these lights, cut out with the edges of the first one.
    os.makedirs(f'{OUT}/kind/lampe', exist_ok=True)
    for s in ('morning', 'day', 'evening', 'night'):
        cut = cv2.imread(f'{OUT}/lampe/day.webp', cv2.IMREAD_UNCHANGED)
        if s != 'day':
            cut[..., :3] = lights[s][0:440, 380:690]
        cut[cut[..., 3] == 0] = 0
        cv2.imwrite(f'{OUT}/kind/lampe/{s}.webp', cut, [cv2.IMWRITE_WEBP_QUALITY, 88])
