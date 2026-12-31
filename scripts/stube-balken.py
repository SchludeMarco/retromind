"""The old post in front of the seams between two rooms (components/Annexes.tsx).

  python3 scripts/stube-balken.py public/stube/balken.webp

160 x 1536 with its shadow, 20 pixels of it on each side.
"""
import sys

import cv2
import numpy as np
from PIL import Image

W, H, P = 160, 1536, 20
rng = np.random.default_rng(7)


def noise(w, h):
    return cv2.resize(rng.random((max(2, h), max(2, w))).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)


y, x = np.mgrid[0:H, 0:W].astype(np.float32)
u = (x - P) / (W - 2 * P)
g = 0.5 * noise(46, 9) + 0.32 * noise(80, 26) + 0.18 * noise(150, 200)
c = np.array([44, 25, 13], np.float32) + (np.array([112, 68, 36], np.float32) - np.array([44, 25, 13], np.float32)) * np.clip(g * 1.5 - 0.3, 0, 1)[..., None]
# Cracks along the grain, the hewn edges, light from the middle of the room.
for _ in range(9):
    cx, a, l = rng.uniform(P + 16, W - P - 16), rng.integers(0, H - 300), rng.integers(120, 520)
    path = cx + 3 * np.sin(np.arange(l) / 60 + rng.random() * 6)
    for i, q in enumerate(path):
        t = np.sin(np.pi * i / l)
        c[a + i, int(q)] *= 1 - 0.65 * t
        c[a + i, int(q) + 1] *= 1 - 0.3 * t
wob = 3 * (noise(2, 40) - 0.5)
edge = np.minimum(x - P + wob, W - P - x + wob)
c *= (0.62 + 0.5 * np.clip(np.sin(np.pi * np.clip(u, 0, 1)), 0, 1) ** 0.7)[..., None]
c *= np.where((edge > 7) & (edge < 10), 1.28, 1)[..., None]
c *= (0.5 + 0.5 * np.exp(-(((y - 700) / 620) ** 2)))[..., None]
a = np.clip(edge + 1, 0, 1)
shadow = 0.55 * np.clip(1 + edge / P, 0, 1) ** 1.6
alpha = np.where(edge > -1, np.maximum(a, shadow), shadow)
c = np.where((a > 0)[..., None], c * a[..., None], 0)
out = np.dstack([np.clip(c, 0, 255), alpha * 255]).astype('uint8')
Image.fromarray(out, 'RGBA').save(sys.argv[1], quality=86, method=6)
