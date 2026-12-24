"""After stube-wall.py: the pictures as webp with their size (lib/wallSizes.json),
and the pieces of bare wall that cover a poster of the 2000s photos."""
import glob
import json
import os
import cv2
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
STUBE = os.path.join(ROOT, 'public', 'stube')
WALL = os.path.join(STUBE, 'wand')
PX = 150  # as in stube-wall.py

OUT = os.path.join(ROOT, 'lib', 'wallSizes.json')
sizes = json.load(open(OUT)) if os.path.exists(OUT) else {}
for f in sorted(glob.glob(os.path.join(WALL, '*.png'))):
    name = os.path.basename(f)[:-4]
    img = cv2.imread(f, cv2.IMREAD_UNCHANGED)
    sizes[name] = [round(img.shape[1] * 100 / PX), round(img.shape[0] * 100 / PX)]
    cv2.imwrite(f[:-4] + '.webp', img, [cv2.IMWRITE_WEBP_QUALITY, 86])
    os.remove(f)

# Posters of the 2000s photos to paint over (left, top, right, bottom), and the
# clean wall round them that says how light it is there.
BARE = {
    'wohn-links': ('wohn2000/breit', [(286, 424, 602, 644)]),
    'wohn-rechts': ('wohn2000/breit', [(1440, 512, 1577, 610)]),
    'jugend-unten': ('jugend2000/breit', [(204, 608, 368, 712), (360, 608, 384, 686)]),
    'jugend-links': ('jugend2000/breit', [(262, 414, 422, 618), (418, 364, 622, 518), (420, 512, 622, 660), (204, 608, 368, 712), (360, 608, 384, 686)]),
}
for name, (room, rects) in BARE.items():
    x0, y0 = min(r[0] for r in rects) - 6, min(r[1] for r in rects) - 6
    x1, y1 = max(r[2] for r in rects) + 6, max(r[3] for r in rects) + 6
    h, w = y1 - y0, x1 - x0
    alpha = np.zeros((h, w), np.float32)
    for a, b, c, d in rects:
        alpha[b - y0:d - y0, a - x0:c - x0] = 255
    alpha = cv2.GaussianBlur(alpha, (0, 0), 1.6)
    mask = cv2.imread(os.path.join(STUBE, room, 'tapete.webp'), cv2.IMREAD_UNCHANGED)[:, :, 3]
    mask = cv2.resize(mask, (2048, 1536))   # stored at half size
    mask = cv2.erode(mask, np.ones((9, 9), np.uint8))
    far = 130
    X0, Y0, X1, Y1 = max(0, x0 - far), max(300, y0 - far), min(mask.shape[1], x1 + far), y1 + far
    # Only this side of the post.
    X0, X1 = (X0, min(X1, 1010)) if x0 < 1000 else (max(X0, 1070), X1)
    ys, xs = np.nonzero(mask[Y0:Y1, X0:X1] > 0.9 * mask.max())
    ys, xs = ys + Y0, xs + X0
    pick = np.random.default_rng(2).permutation(len(xs))[:40000]
    ys, xs = ys[pick], xs[pick]
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    terms = lambda x, y: np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], -1)
    A = terms((xs - cx) / 300.0, (ys - cy) / 300.0)
    gy, gx = np.mgrid[y0:y1, x0:x1]
    G = terms((gx - cx) / 300.0, (gy - cy) / 300.0)
    for shot in ('morning', 'day', 'evening', 'night'):
        img = cv2.imread(os.path.join(STUBE, room, shot + '.webp')).astype(np.float32)
        val = img[ys, xs]
        keep = np.ones(len(xs), bool)
        for _ in range(6):   # what does not fit (shadows, specks) is left out
            k, *_ = np.linalg.lstsq(A[keep], val[keep], rcond=None)
            off = np.abs(A @ k - val).max(1)
            keep = off < max(4, np.percentile(off, 75) * 1.5)
        fill = G @ k + np.random.default_rng(1).normal(0, 1.4, (h, w, 1))
        out = np.dstack([fill.clip(0, 255), alpha]).astype(np.uint8)
        cv2.imwrite(os.path.join(WALL, f'{name}-{shot}.webp'), out, [cv2.IMWRITE_WEBP_QUALITY, 88])
    sizes[name] = [x0, y0, w, h]
json.dump(sizes, open(OUT, 'w'), indent=1)
print(len(sizes), sum(os.path.getsize(f) for f in glob.glob(os.path.join(WALL, '*.webp'))) // 1024, 'KB')
