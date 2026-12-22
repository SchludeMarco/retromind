"""Builds the living room and the teen room of the 2000s for the Stube
(components/StubeHub.tsx) from Marco's ChatGPT photos (2026-12-23, archived in
_removed_content/stube-vorlagen/: the living room by day, by day without its
lamp and in the evening; the teen room by day).

  python3 scripts/stube-rooms-2000.py      (needs opencv-python, numpy)

The missing lights come from the ones there are: morning and night from what
those lights do to the 80s living room, the teen room's evening from the
2000s living room. These rooms have their own ceiling lamps, cut out here.
Everything else as in stube-rooms.py.
"""
import importlib.util
import os

import cv2
import numpy as np

here = os.path.dirname(__file__)


def load(name, file):
    spec = importlib.util.spec_from_file_location(name, os.path.join(here, file))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


old = load('old', 'stube-rooms.py')
win, linear, soft_box = old.win, old.linear, old.soft_box
W, H = 1024, 1536
SRC, OUT = old.SRC, old.OUT
BOX = (380, 0, 310, 440)  # LAMP_BOX in StubeHub.tsx

WINDOW = dict(sash=(847, 378, 690), lace_edge=940, handle=(851, 535, 863, 577, 545))
PLANTS = [((8, 545, 172, 842), (70, 610), 180), ((0, 838, 92, 1030), (20, 1030), 150)]
ROOMS = {
    'wohn2000': dict(
        WINDOW,
        lace=[[(700, 316), (752, 316), (755, 500), (762, 706), (703, 706)], [(941, 316), (988, 316), (994, 706), (938, 706), (940, 500)]],
        drapes=[[(632, 316), (700, 316), (703, 716), (632, 716)], [(988, 316), (1024, 316), (1024, 716), (995, 716)]],
        calendar=(115, 418, 253, 575),
        plants=PLANTS + [((738, 895, 886, 985), (806, 1000), 110)],
    ),
    'jugend2000': dict(
        WINDOW,
        lace=[[(690, 316), (751, 316), (755, 500), (762, 702), (700, 702)], [(940, 316), (996, 316), (1001, 500), (1003, 702), (938, 702)]],
        drapes=[[(631, 316), (690, 316), (700, 728), (622, 728)], [(997, 316), (1024, 316), (1024, 728), (1003, 728)]],
        calendar=(117, 418, 254, 573),
        plants=PLANTS + [((608, 715, 756, 860), (672, 830), 90)],
    ),
}


def shape(polys, ellipse, dx=0, dy=0):
    m = np.zeros((H, W), np.uint8)
    for p in polys:
        cv2.fillPoly(m, [np.int32((np.array(p, np.float32) + (dx, dy)) * 16)], 255, cv2.LINE_AA, 4)
    (cx, cy), (rx, ry) = ellipse
    cv2.ellipse(m, (int((cx + dx) * 16), int((cy + dy) * 16)), (int(rx * 16), int(ry * 16)), 0, 0, 360, 255, -1, cv2.LINE_AA, 4)
    return cv2.GaussianBlur(m, (0, 0), 0.7).astype(np.float32) / 255


def glass_lamp(dx=0, dy=0):
    r = [(541, 222), (553, 228), (566, 239), (580, 256), (591, 275), (600, 299), (606, 320), (609, 334)]
    left = [(1056 - x, y) for x, y in r][::-1]
    return shape([[(521, 70), (528, 70), (528, 172), (529, 184), (520, 184), (521, 172)],
                  [(509, 186), (513, 182), (537, 182), (541, 186), (541, 224), (508, 224)], r + left], ((528, 334), (81, 16)), dx, dy)


def steel_lamp():
    return shape([[(523, 70), (529, 70), (529, 170), (531, 172), (531, 183), (521, 183), (521, 172), (523, 170)],
                  [(518, 181), (534, 181), (541, 203), (545, 215), (551, 218), (554, 227), (575, 238), (592, 256), (606, 280), (614, 302),
                   (441, 302), (449, 280), (463, 256), (480, 238), (501, 227), (504, 218), (509, 215), (513, 203)]], ((527.5, 302.5), (86.5, 17.5)))


def without(img, lamp):
    """The plain ceiling and wall behind the lamp, each smoothed over from around it."""
    out = img.astype(np.float32)
    hole = cv2.dilate((lamp > 0.02).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float32)
    free = 1 - hole
    free[:, 620:] = 0  # not the curtain rail
    soft = cv2.GaussianBlur(hole, (0, 0), 1.5)[..., None]
    for y0, y1, s in ((78, 302, 30), (304, 368, 26), (302, 304, 70)):
        a = cv2.GaussianBlur(out[y0:y1] * free[y0:y1, :, None], (0, 0), s)
        b = cv2.GaussianBlur(free[y0:y1], (0, 0), s)[..., None]
        fill = a / np.maximum(b, 1e-9)
        fill += np.random.default_rng(1).normal(0, 1.1, fill.shape[:2] + (1,))
        out[y0:y1] = out[y0:y1] * (1 - soft[y0:y1]) + fill * soft[y0:y1]
    return np.clip(out, 0, 255).astype(np.uint8)


def relight(img, a, b, fine=None, glowing=None, view=None, calm=0.0):
    """Does to img what turns photo a into photo b: broadly everywhere, sharper
    inside `fine`; screens and fairy lights (`glowing`) keep their own light."""
    la, lb = linear(a), linear(b)

    def ratio(s):
        return (cv2.GaussianBlur(lb, (0, 0), s) + 3e-3) / (cv2.GaussianBlur(la, (0, 0), s) + 3e-3)

    r = ratio(34)
    if fine:
        m = soft_box(fine, 30)
        r = r * (1 - m) + ratio(9) * m
    low = np.clip((np.mgrid[0:H, 0:W][0] - 1000) / 120, 0, 1).astype(np.float32)[..., None]
    r = r * (1 - low) + ratio(70) * low
    # The dark wood back then turns the night blue; keep to its brightness.
    r = r * (1 - calm) + r.mean(2, keepdims=True) * np.float32((0.85, 0.98, 1.17)) * calm
    out = 255 * np.clip(linear(img) * np.clip(r, 0, 6), 0, 1) ** (1 / 2.2)
    if glowing is not None:
        out = out * (1 - glowing) + img * glowing
    if view is not None:
        panes, picture = view
        out = out * (1 - panes) + picture.astype(np.float32) * panes
    return np.clip(out, 0, 255).astype(np.uint8)


PANES = [(758, 400, 829, 670), (866, 400, 938, 670)]


def outside(lit):
    """The 80s window's view, its left pane stretched to this wider one."""
    pic = lit.copy()
    pic[400:670, 757:831] = cv2.resize(lit[400:670, 779:830], (74, 270), interpolation=cv2.INTER_CUBIC)
    return pic


def write(folder, shots, lamps, lamp_alpha):
    r = ROOMS[folder]
    os.makedirs(f'{OUT}/{folder}/lampe', exist_ok=True)
    cv2.imwrite(f'{OUT}/{folder}/wind.webp', win.wind_map(shots['day'], r), [cv2.IMWRITE_WEBP_QUALITY, 101])
    x, y, w, h = BOX
    for s, img in shots.items():
        cv2.imwrite(f'{OUT}/{folder}/{s}.webp', win.tilt(img, r), [cv2.IMWRITE_WEBP_QUALITY, 86])
        cut = np.dstack([lamps[s], np.clip(lamp_alpha[s] * 255, 0, 255).astype(np.uint8)])[y:y + h, x:x + w]
        cut[cut[..., 3] == 0] = 0
        cv2.imwrite(f'{OUT}/{folder}/lampe/{s}.webp', cut, [cv2.IMWRITE_WEBP_QUALITY, 90])


if __name__ == '__main__':
    read = lambda n: cv2.imread(f'{SRC}/{n}.webp')
    base = cv2.imread('_removed_content/stube-fotos-mit-lampe/day.webp')
    fill = dict(fill_to=(135, 390))
    eighties = {'day': old.without_lamp(base, fill)[0], **{k: old.without_lamp(read(f), fill)[0] for k, f in old.LIGHTS.items()}}
    beam = [(0, 440, 330, 860)]  # the low sun on the wall

    # Living room.
    day, evening = read('wohn2000'), read('wohn2000-abend')
    alpha_day, alpha_eve = glass_lamp(), glass_lamp(-2, -1)
    flat = read('wohn2000-ohne-lampe')
    rose = soft_box([(488, 6, 562, 74)], 3)
    near = [(400, 90, 480, 200)]
    x0, y0, x1, y1 = near[0]
    gain = flat[y0:y1, x0:x1].reshape(-1, 3).mean(0) / day[y0:y1, x0:x1].reshape(-1, 3).mean(0)
    flat = np.clip(flat * (1 - rose) + day * gain * rose, 0, 255).astype(np.uint8)
    flat_eve = without(evening, alpha_eve)
    tv = soft_box([(324, 675, 573, 826)], 1.5)
    shots = {
        'morning': relight(flat, eighties['day'], eighties['morning'], beam, tv * 0.6, (soft_box(PANES, 1.2), outside(eighties['morning']))),
        'day': flat,
        'evening': flat_eve,
        'night': relight(flat_eve, eighties['evening'], eighties['night'], None, tv * 0.6, (soft_box(PANES, 1.2), outside(eighties['night'])), 0.75),
    }
    dim = lambda img, f: np.clip(255 * (linear(img) * np.float32(f)) ** (1 / 2.2), 0, 255).astype(np.uint8)
    write('wohn2000', shots,
          {'morning': dim(day, (0.42, 0.55, 0.72)), 'day': day, 'evening': evening, 'night': dim(evening, (0.5, 0.55, 0.62))},
          {'morning': alpha_day, 'day': alpha_day, 'evening': alpha_eve, 'night': alpha_eve})

    # Teen room.
    teen = read('jugend2000')
    alpha = steel_lamp()
    flat_teen = without(teen, alpha)
    glow = soft_box([(385, 705, 589, 830), (252, 1040, 346, 1128)], 1.5) * 0.6
    lights = np.zeros((H, W), np.float32)
    v = teen.astype(np.float32)
    lights[323:396, :500] = ((v[323:396, :500, 2] > 225) & (v[323:396, :500, 0] < 205)).astype(np.float32)
    glow = np.maximum(glow, np.clip(cv2.GaussianBlur(cv2.dilate(lights, np.ones((3, 3))), (0, 0), 2.2) * 1.3, 0, 1)[..., None])
    eve = relight(flat_teen, read('wohn2000-ohne-lampe'), flat_eve, None, glow, (soft_box(PANES, 1.2), flat_eve))
    teen_shots = {
        'morning': relight(flat_teen, eighties['day'], eighties['morning'], beam, glow, (soft_box(PANES, 1.2), outside(eighties['morning']))),
        'day': flat_teen,
        'evening': eve,
        'night': relight(eve, eighties['evening'], eighties['night'], None, glow, (soft_box(PANES, 1.2), outside(eighties['night'])), 0.75),
    }
    inner = shape([], ((527.5, 302.5), (84, 16)))[..., None]  # the lit inside of the shade
    lamp = lambda f, g: np.clip(dim(teen, f) * (1 - inner) + dim(teen, g) * inner, 0, 255).astype(np.uint8)
    write('jugend2000', teen_shots,
          {'morning': lamp((0.42, 0.55, 0.72), (0.6, 0.7, 0.8)), 'day': teen, 'evening': lamp((0.3, 0.42, 0.6), (0.85, 0.95, 1)), 'night': lamp((0.1, 0.13, 0.18), (0.55, 0.65, 0.75))},
          {k: alpha for k in teen_shots})
