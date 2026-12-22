"""Prepares the Stube photos for the wind (components/StubeWind.tsx).

  python3 scripts/stube-window.py SRC_DIR     (needs opencv-python, numpy)

SRC_DIR holds the photos with the closed window (day.webp … and 90er/…,
archived in _removed_content/). For both rooms this
1. tilts the right window sash inwards at the top ("gekippt") and turns its
   handle up, in all four lights, and
2. writes wind.webp, the map of what moves: red = how far a thing bends
   (plants, heavy curtains, calendar), green = the lace curtains,
   blue = a different rhythm for each thing.
"""
import sys, os
import cv2
import numpy as np

W, H = 1024, 1536
SRC, OUT = (sys.argv[1] if len(sys.argv) > 1 else ''), 'public/stube'
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

ROOMS = {
    '': dict(
        sash=(842, 379, 687), lace_edge=943,
        handle=(844, 529, 859, 575, 543),
        lace=[
            [(697, 322), (764, 322), (768, 395), (769, 480), (772, 560), (776, 640), (778, 701), (706, 701), (703, 600), (699, 480)],
            [(943, 322), (1010, 322), (1012, 701), (942, 701), (941, 650), (940, 560), (943, 480), (944, 400)],
        ],
        drapes=[[(668, 322), (697, 322), (700, 480), (705, 704), (627, 704), (636, 480), (642, 400), (662, 390)]],
        calendar=(117, 418, 255, 573),
        # box, pivot, reach
        plants=[((8, 545, 185, 835), (75, 610), 170), ((0, 885, 98, 1035), (32, 1035), 130), ((278, 785, 360, 845), (322, 850), 60),
                ((600, 728, 752, 868), (654, 830), 85), ((782, 888, 1012, 1080), (897, 1000), 105)],
    ),
    '90er/': dict(
        sash=(844, 375, 689), lace_edge=945,
        handle=(846, 532, 860, 575, 546),
        lace=[
            [(713, 316), (764, 316), (766, 500), (768, 600), (772, 701), (723, 701), (718, 600), (716, 500)],
            [(944, 316), (974, 316), (974, 560), (975, 701), (945, 701), (945, 400)],
        ],
        drapes=[[(668, 316), (713, 316), (716, 500), (722, 712), (641, 712), (643, 400), (664, 390)],
                [(976, 316), (1024, 316), (1024, 712), (976, 712)]],
        calendar=(116, 415, 259, 573),
        plants=[((0, 510, 188, 805), (62, 580), 170), ((0, 890, 88, 1030), (32, 1030), 130),
                ((558, 722, 708, 850), (638, 825), 85), ((770, 868, 960, 1015), (868, 985), 105)],
    ),
}


def tilt(img, r):
    """The sash leans into the room at the top: nearer to us, so it grows away from the middle of the picture."""
    x0, y0, y1 = r['sash']
    src = img.copy()
    hx0, hy0, hx1, hy1, hc = r['handle']
    # Handle up: mirror it around its spindle, plain wood where it was.
    grip = img[hy0:hy1, hx0:hx1].copy()
    wood = cv2.GaussianBlur(img[hy1 + 8:hy1 + 8 + (hy1 - hy0), hx0:hx1], (0, 0), 0.6)
    feather = np.zeros(grip.shape[:2], np.float32)
    feather[2:-2, 1:-1] = 1
    feather = cv2.GaussianBlur(feather, (0, 0), 1.0)[..., None]
    src[hy0:hy1, hx0:hx1] = wood * feather + grip * (1 - feather)
    up = grip[::-1]
    ny0 = 2 * hc - hy1
    part = src[ny0:ny0 + len(up), hx0:hx1]
    src[ny0:ny0 + len(up), hx0:hx1] = up * feather + part * (1 - feather)

    k, vx, vy = 0.036, 512.0, 768.0
    xr = 1010
    s = np.float32([(x0, y0), (xr, y0), (xr, y1), (x0, y1)])
    f = 1 + k
    d = np.float32([(vx + (x0 - vx) * f, vy + (y0 - vy) * f), (vx + (xr - vx) * f, vy + (y0 - vy) * f), (xr, y1), (x0, y1)])
    M = cv2.getPerspectiveTransform(s, d)
    S = 4  # antialiased edges
    warped = cv2.warpPerspective(src, M, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)

    def poly(pts):
        m = np.zeros((H, W), np.uint8)
        cv2.fillPoly(m, [np.int32(np.array(pts) * 16)], 255, cv2.LINE_AA, 4)
        return (m.astype(np.float32) / 255)[..., None]

    out = img.astype(np.float32)
    tl, bl = d[0], d[3]
    # The gap beside it: a strip of outside, then the shaded edge of the sash.
    sky = img[y0 + 40:y0 + 90, x0 + 32:x0 + 60].reshape(-1, 3).mean(0)
    wood_c = img[y0 + 60:y1 - 60, x0 + 3:x0 + 12].reshape(-1, 3).mean(0)
    gap = poly([(x0 - .5, y0), (tl[0] + 1, tl[1]), (bl[0], bl[1])])
    out = out * (1 - gap) + (sky * 0.8) * gap
    side = poly([(tl[0] - 6.5, tl[1] + 1.5), (tl[0] + 1, tl[1]), (bl[0], bl[1])])
    out = out * (1 - side) + (wood_c * 0.42) * side
    # A soft shadow of the sash on the frame above it.
    sh = poly([(tl[0] - 5, tl[1] - 5), (xr, tl[1] - 5), (xr, tl[1] + 6), (tl[0] - 5, tl[1] + 6)])
    sh = cv2.GaussianBlur(sh, (0, 0), 2.5)[..., None] * (xx < r['lace_edge'])[..., None]
    out *= 1 - 0.4 * sh
    m = poly([d[0], d[1], d[2], d[3]])
    # The lace hangs in front of it.
    lace = np.zeros((H, W), np.uint8)
    cv2.fillPoly(lace, [np.int32(np.array(r['lace'][1]) * 16)], 255, cv2.LINE_AA, 4)
    front = np.where(xx > r['lace_edge'] + 6, 1, lace.astype(np.float32) / 255)[..., None]
    m = m * (1 - front)
    return np.clip(out * (1 - m) + warped * m, 0, 255).astype(np.uint8)


def wind_map(img, r):
    bend = np.zeros((H, W), np.float32)
    beat = np.zeros((H, W), np.float32)
    n = len(r['plants']) + 3
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    leaf = ((hsv[..., 0] > 27) & (hsv[..., 0] < 90) & (hsv[..., 1] > 60) & (hsv[..., 2] < 215)).astype(np.uint8)
    flower = ((hsv[..., 0] < 9) & (hsv[..., 1] > 190) & (hsv[..., 2] > 130)).astype(np.uint8)

    def add(weight, i):
        nonlocal bend, beat
        beat = np.where(weight > bend, (i + 1) / n, beat)
        bend = np.maximum(bend, weight)

    for i, ((x0, y0, x1, y1), (px, py), reach) in enumerate(r['plants']):
        m = np.zeros((H, W), np.uint8)
        c = leaf[y0:y1, x0:x1] | (flower[y0:y1, x0:x1] if x1 - x0 < 90 and x0 > 200 else 0)
        c = cv2.morphologyEx(c.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
        m[y0:y1, x0:x1] = c
        m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
        soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 6)
        far = np.clip(np.hypot(xx - px, yy - py) / reach, 0, 1) ** 1.3
        add(soft * far, i)
    for j, pts in enumerate(r['drapes']):
        m = np.zeros((H, W), np.uint8)
        cv2.fillPoly(m, [np.int32(pts)], 1)
        soft = cv2.GaussianBlur(cv2.dilate(m, np.ones((7, 7), np.uint8)).astype(np.float32), (0, 0), 5)
        add(soft * np.clip((yy - 330) / 370, 0, 1) ** 1.4 * 0.95, len(r['plants']) + j)
    x0, y0, x1, y1 = r['calendar']
    m = np.zeros((H, W), np.float32)
    m[y0:y1 + 4, x0 - 4:x1 + 4] = 1
    add(cv2.GaussianBlur(m, (0, 0), 4) * np.clip((yy - y0 - 40) / (y1 - y0 - 40), 0, 1) ** 1.5 * 0.55, n - 1)
    lace = np.zeros((H, W), np.uint8)
    for pts in r['lace']:
        cv2.fillPoly(lace, [np.int32(np.array(pts) * 16)], 255, cv2.LINE_AA, 4)
    bend[bend < 0.012] = 0
    beat = cv2.GaussianBlur(beat, (0, 0), 1)
    out = np.dstack([beat * 255, lace.astype(np.float32), bend * 255])
    return cv2.resize(np.clip(out, 0, 255).astype(np.uint8), (W // 2, H // 2), interpolation=cv2.INTER_AREA)


if __name__ == '__main__':
    for d, r in ROOMS.items():
        day = cv2.imread(f'{SRC}/{d}day.webp')
        cv2.imwrite(f'{OUT}/{d}wind.webp', wind_map(day, r), [cv2.IMWRITE_WEBP_QUALITY, 101])
        for s in ('morning', 'day', 'evening', 'night'):
            img = cv2.imread(f'{SRC}/{d}{s}.webp')
            cv2.imwrite(f'{OUT}/{d}{s}.webp', tilt(img, r), [cv2.IMWRITE_WEBP_QUALITY, 88])
