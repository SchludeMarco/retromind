"""Cuts the areas of the Stube photos that change colour with the decade
(components/StubeHub.tsx, "tints"): wallpaper, heavy curtains, armchairs.
Writes small alpha masks, 512 x 768, next to the photos.
Run from the repo root: python3 scripts/stube-colors.py
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

W, H = 1024, 1536


def hsv(path):
    a = np.asarray(Image.open(path).convert('RGB').filter(ImageFilter.GaussianBlur(3)).convert('HSV')).astype(float)
    return a[..., 0] * 360 / 255, a[..., 1] / 255, a[..., 2] / 255


def poly(*points):
    im = Image.new('L', (W, H))
    ImageDraw.Draw(im).polygon(points, fill=255)
    return np.asarray(im) > 0


def box(x0, y0, x1, y1):
    m = np.zeros((H, W), bool)
    m[y0:y1, x0:x1] = True
    return m


def clean(m, least):
    """Fills the pattern's pinholes and drops specks."""
    m = nd.binary_closing(m, iterations=2)
    lab, n = nd.label(~m)
    size = nd.sum(~m, lab, range(1, n + 1))
    m = m | np.isin(lab, 1 + np.flatnonzero(size < 130))
    m = nd.binary_opening(m, iterations=1)
    lab, n = nd.label(m)
    size = nd.sum(m, lab, range(1, n + 1))
    return np.isin(lab, 1 + np.flatnonzero(size >= least))


def save(m, path, feather=1.5):
    a = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(feather)).resize((W // 2, H // 2), Image.LANCZOS)
    out = Image.new('RGBA', a.size, (255, 255, 255, 0))
    out.putalpha(a)
    out.save(path, 'WEBP', quality=60, alpha_quality=70, method=6)


def wallpaper(folder, top, things):
    h, s, v = hsv(f'{folder}/day.webp')
    m = (h > 19) & (h < 48) & (s > 0.1) & (s < 0.68) & (v > 0.42) & box(0, top, W, 1058)
    # Things in front of it whose colours come close to the paper's.
    for t in things:
        m &= ~(box(*t) if isinstance(t[0], int) else poly(*t))
    return clean(m, 500)


if __name__ == '__main__':
    d = 'public/stube'
    save(wallpaper(d, 300, [
        (114, 408, 258, 576), (700, 318, 771, 706), (943, 318, W, 706), (771, 364, 943, 706), ((664, 300), (704, 300), (704, 712), (626, 712), (634, 560), (654, 430), (664, 350)), (650, 300, W, 322),  # calendar, window
        (790, 748, 970, 846), (358, 700, 594, 884), (278, 872, 696, 1058), (296, 832, 348, 884), (628, 816, 682, 884),  # radio, TV, sideboard, pots
        ((98, 906), (100, 876), (120, 870), (122, 846), (150, 838), (196, 838), (212, 856), (208, 890), (226, 896), (226, 918), (98, 918)), (0, 1028, 62, 1058), (848, 985, 938, 1058)]), f'{d}/tapete.webp')
    h, s, v = hsv(f'{d}/day.webp')
    cloth = ((h < 28) | (h > 345)) & (s > 0.42) & (box(622, 322, 712, 712) | box(1006, 322, W, 712))
    save(clean(cloth, 400), f'{d}/vorhang.webp')
    save(poly((0, 1245), (32, 1256), (82, 1292), (102, 1368), (180, 1374), (258, 1398), (272, 1430), (272, H), (0, H))
         | poly((W, 1298), (986, 1300), (966, 1330), (946, 1384), (860, 1384), (796, 1404), (785, 1430), (785, H), (W, H)), f'{d}/sessel.webp', 2.5)
    d = 'public/stube/90er'
    save(wallpaper(d, 296, [
        (112, 408, 264, 578), (712, 312, 771, 708), (943, 312, W, 708), (771, 356, 943, 708), (638, 300, 726, 718), (655, 296, W, 318),  # calendar, window
        ((44, 372), (78, 376), (68, 450), (28, 442)), (288, 346, 404, 492), ((333, 473), (471, 455), (484, 578), (354, 594)),  # posters
        (483, 414, 597, 556), ((484, 548), (616, 568), (602, 648), (471, 629)),
        (726, 726, 1006, 820), (357, 708, 511, 884), (508, 784, 598, 884), (258, 820, 292, 884), ((302, 740), (318, 740), (330, 826), (322, 850), (332, 884), (288, 884), (296, 850), (288, 826)), (262, 872, 704, 1058), (604, 810, 676, 884),  # stereo, TV, sideboard
        ((60, 896), (62, 862), (86, 846), (106, 832), (166, 830), (184, 850), (186, 868), (236, 874), (238, 902), (60, 902)), (0, 1028, 62, 1058), ((718, 1006), (744, 1006), (758, 1026), (758, 1058), (704, 1058), (704, 1026)), (828, 970, 920, 1058), (118, 1024, 230, 1058)]), f'{d}/tapete.webp')
