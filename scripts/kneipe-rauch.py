"""The cigarette smoke that hangs in the corner pub (components/HobbyRoom.tsx).

Marco, 2026-12-28: "der Rauch darf ruhig ein bisschen dichter sein. Den sieht
man momentan überhaupt nicht". Long veils, repeating from left to right, and
fading out at the top and bottom edge.

  python3 scripts/kneipe-rauch.py public/stube/hobby/schwaden.webp
"""
import sys

import cv2
import numpy as np
from PIL import Image

W, H = 1024, 512
rng = np.random.default_rng(1974)


def cloud(nx, ny, octaves, gain=0.5):
    out = np.zeros((H, W), np.float32)
    amp = 1.0
    for o in range(octaves):
        gx, gy = nx * 2**o, ny * 2**o
        g = rng.random((gy + 5, gx), np.float32)
        g = np.concatenate([g[:, -2:], g, g[:, :3]], 1)  # goes on where it ends
        x = np.tile(np.arange(W, dtype=np.float32) / W * gx + 2, (H, 1))
        y = np.tile((np.arange(H, dtype=np.float32) / H * gy + 2)[:, None], (1, W))
        out += amp * cv2.remap(g, x, y, cv2.INTER_CUBIC)
        amp *= gain
    lo, hi = np.percentile(out, [1, 99])
    return np.clip((out - lo) / (hi - lo), 0, 1)


base = cloud(7, 7, 5, 0.5)
dx, dy = (cloud(5, 4, 3) - 0.5) * 300, (cloud(6, 4, 3) - 0.5) * 190
wide = np.concatenate([base] * 3, 1)
x = np.arange(W, dtype=np.float32)[None] + W + dx
y = np.clip(np.arange(H, dtype=np.float32)[:, None] + dy, 0, H - 1)
veil = cv2.remap(wide, x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR)
veil = 0.04 + 0.96 * np.clip((veil - 0.22) / 0.7, 0, 1) ** 1.5
edge = np.sin(np.linspace(0, np.pi, H))[:, None] ** 1.3
alpha = veil * edge * 235 + rng.random((H, W)) - 0.5  # a grain, so no steps show
rgba = np.empty((H, W, 4), np.uint8)
rgba[..., :3] = (226, 214, 196)
rgba[..., 3] = np.clip(alpha, 0, 255)
Image.fromarray(rgba).save(sys.argv[1], quality=60, alpha_quality=70, method=6)
print(alpha.mean(), alpha.max())
