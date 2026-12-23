"""Makes RetroMind's app icons from the start screen's logo
(docs/logo/retromind-logo.svg): the PWA icons in public/ and the two layers of
the Android icon in android-app/native/icon/. Needs Playwright with Chromium,
Pillow and numpy:  python3 scripts/app-icon.py"""
import io
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
svg = (ROOT / 'docs/logo/retromind-logo.svg').read_text()
with sync_playwright() as p:
    b = p.chromium.launch()
    page = b.new_page(viewport={'width': 2640, 'height': 1700})
    page.set_content(f'<style>body{{margin:0}}svg{{display:block;width:2640px;height:1700px}}</style>{svg}')
    logo = Image.open(io.BytesIO(page.screenshot(omit_background=True))).convert('RGBA')
    b.close()
logo = logo.crop(logo.getchannel('A').point(lambda a: 255 * (a > 40)).getbbox())

# The smallest circle around the logo: round launcher icons must not cut it.
ys, xs = np.nonzero(np.asarray(logo.getchannel('A')) > 40)
cx = logo.width / 2
far = lambda cy: np.hypot(xs - cx, ys - cy).max()
cy = min(range(0, logo.height, 4), key=far)
radius = far(cy)


def background(n):
    """The start screen's near-black brown with a warm glow behind the logo."""
    y, x = np.mgrid[0:n, 0:n] / (n - 1) * 2 - 1
    glow = np.clip(1 - np.hypot(x, y) / 1.15, 0, 1)[..., None] ** 1.4
    rgb = np.array([12, 7, 4]) + glow * (np.array([84, 40, 12]) - np.array([12, 7, 4]))
    return Image.fromarray(rgb.round().astype('uint8'), 'RGB').convert('RGBA')


def layer(n, scale, middle):
    """The logo on an n x n canvas, its point `middle` in the centre."""
    small = logo.resize((round(logo.width * scale), round(logo.height * scale)), Image.LANCZOS)
    out = Image.new('RGBA', (n, n))
    out.alpha_composite(small, (round(n / 2 - cx * scale), round(n / 2 - middle * scale)))
    return out


def save(n, img, path):
    img.save(ROOT / path, optimize=True)


for n, path in [(192, 'public/icon-192.png'), (512, 'public/icon-512.png'), (180, 'public/apple-touch-icon.png')]:
    full = Image.alpha_composite(background(n), layer(n, n * 0.94 / logo.width, logo.height / 2))
    save(n, full.convert('RGB'), path)
# Maskable: a circle of 80 % always stays visible.
save(512, Image.alpha_composite(background(512), layer(512, 512 * 0.40 / radius, cy)).convert('RGB'), 'public/icon-maskable-512.png')
# Android shows the middle 72 of 108 units, at least as a circle.
art = 'android-app/native/icon/'
save(432, background(432).convert('RGB'), art + 'background.png')
save(432, layer(432, 432 * 0.322 / radius, cy), art + 'foreground.png')
