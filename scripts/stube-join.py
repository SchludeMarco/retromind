"""Makes one room out of the two halves of a wide Stube photo (Marco,
2026-12-25: "Die Bilder sind nicht korrekt, um für einen nahtlosen Übergang zu
sorgen"): no post over the seam any more, nothing lying there twice, the same
light on both sides, and wall, floor and blanket running through.

  python3 scripts/stube-join.py <big-lama.pt> [room …]
      (needs torch, opencv-python, numpy, Pillow; the model:
       github.com/enesmsahin/simple-lama-inpainting, release v0.1.0)

Runs after scripts/stube-wide.py. Reads the photos with the post from
_removed_content/stube-breit/<room>/, writes public/stube/<room>/raum/.
"""
import importlib.util
import os
import sys

import cv2
import numpy as np
from PIL import Image

W, H = 1024, 1536
spec = importlib.util.spec_from_file_location('depth', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'stube-depth.py'))
depth = importlib.util.module_from_spec(spec)
spec.loader.exec_module(depth)
NEAR = depth.NEAR
SHOTS = ('morning', 'day', 'evening', 'night')
SRC, OUT = '_removed_content/stube-breit', 'public/stube'

# Everything in pixels of the wide photo (2048 x 1536).
#   light   where the same wall, ceiling or floor lies on both sides: left x from,
#           to, y from, to, right x from, to, y from, to
#   share   how much of the difference the left side takes on (the rest the right)
#   lights  outlines that keep their own light (windows, screens)
#   clean   things on the right that the left photo has already, painted away
#   keep    outlines in there that stay
#   pieces  the end of such a thing, put where the left photo cuts it off:
#           outline there, how far it moves left and up, where both overlap
#   slide   the blanket, moved the same way: how far left and up, the edge of it
#   mirror  the blanket goes on as its own mirror image: from which x on the left
#   paper   down to this height the patterned wallpaper beside the seam is the
#           mirror image of its next strip, as the model blurs it
#   fill    painted anew at the end, with the band over the seam
#   band    that band: height, x from, x to
BAND = [(0, 1008, 1078), (296, 1008, 1078), (300, 1019, 1078), (722, 1019, 1078), (726, 1010, 1078), (1536, 1010, 1078)]
ROOMS = {
    'jugend2000': dict(
        light=[(950, 1010, 20, 280, 1070, 1130, 20, 280), (988, 1010, 1000, 1050, 1066, 1086, 1000, 1050),
               (985, 1015, 1082, 1112, 1070, 1112, 1092, 1118), (996, 1018, 1338, 1384, 1174, 1214, 1268, 1368)],
        share=dict(night=0.72, evening=0.6),
        clean=[[(1024, 558), (1130, 558), (1130, 670), (1024, 670)],
               [(1024, 1108), (1100, 1108), (1180, 1128), (1232, 1160), (1232, 1215), (1200, 1236), (1262, 1300), (1326, 1370), (1326, 1402), (1024, 1402)]],
        pieces=[([(1014, 1140), (1022, 1144), (1033, 1158), (1029, 1184), (1014, 1190)], 180, 13, (960, 1022, 1110, 1180)),
                ([(1014, 1222), (1036, 1244), (1066, 1268), (1105, 1318), (1145, 1364), (1134, 1382), (1064, 1392), (1014, 1392)], 171, 16, (950, 1022, 1225, 1385))],
        slide=(207, 13, [(1012, 1386), (1119, 1387), (1319, 1393), (1330, 1387), (2048, 1387)], (900, 1020, 1410, 1530)),
        fill=[[(1310, 1376), (1490, 1376), (1490, 1428), (1440, 1428), (1310, 1404)], [(975, 1352), (1075, 1374), (1075, 1412), (975, 1404)]],
        band=BAND[:-1] + [(1376, 1010, 1078), (1380, 1006, 1060), (1536, 1006, 1060)],
    ),
    'wohn2000': dict(
        light=[(950, 1010, 20, 280, 1070, 1130, 20, 280), (950, 1010, 940, 1050, 1066, 1094, 940, 1050),
               (985, 1015, 1090, 1150, 1070, 1100, 1090, 1150), (960, 1015, 1300, 1360, 1070, 1200, 1250, 1350)],
        clean=[[(1024, 558), (1130, 558), (1130, 670), (1024, 670)]],
        fill=[[(985, 1165), (1115, 1205), (1115, 1335), (985, 1345)]],
        band=BAND[:-1] + [(1330, 1010, 1078), (1350, 1000, 1090), (1536, 1000, 1090)],
    ),
    '90er': dict(
        light=[(950, 1010, 20, 280, 1070, 1130, 20, 280), (985, 1015, 860, 960, 1066, 1110, 900, 1050),
               (900, 1000, 1180, 1240, 900, 1000, 1180, 1240), (900, 1000, 1400, 1530, 900, 1000, 1400, 1530)],
        mirror=265,
        paper=1060,
    ),
    '80er': dict(
        light=[(950, 1010, 20, 280, 1070, 1130, 20, 280), (985, 1015, 860, 940, 1066, 1094, 860, 1050),
               (985, 1015, 1090, 1110, 1066, 1090, 1100, 1150),
               (974, 1015, 1296, 1336, 1100, 1250, 1250, 1370), (900, 1000, 1400, 1530, 900, 1000, 1400, 1530)],
        mirror=0,
        paper=810,
    ),
    '70er': dict(
        light=[(950, 1010, 20, 280, 1070, 1130, 20, 280), (970, 1015, 860, 1050, 1062, 1070, 860, 1050),
               (985, 1015, 1090, 1120, 1066, 1090, 1100, 1150),
               (920, 1000, 1342, 1372, 1080, 1180, 1250, 1370), (900, 1000, 1410, 1530, 900, 1000, 1410, 1530)],
        mirror=0,
    ),
}


def outline(points):
    m = np.zeros((H, 2 * W), np.uint8)
    cv2.fillPoly(m, [np.int32(points)], 255)
    return m


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def evened(img, room, shot):
    """Both sides meet in the same light at the seam; the difference runs out
    over a good stretch to either side."""
    rows, ratios = [], []
    for a0, a1, y0, y1, b0, b1, y2, y3 in room['light']:
        pa, pb = np.median(img[y0:y1, a0:a1].reshape(-1, 3), 0) + 3, np.median(img[y2:y3, b0:b1].reshape(-1, 3), 0) + 3
        rows += [y0 + 0.25 * (y1 - y0), y1 - 0.25 * (y1 - y0)]
        ratios += [np.log(pb / pa)] * 2
    ratios = np.clip(np.float32(ratios), -1.2, 1.2)
    y = np.arange(H)
    r = np.stack([np.interp(y, rows, ratios[:, c]) for c in range(3)], 1).astype(np.float32)
    r = cv2.blur(cv2.blur(r.reshape(H, 1, 3), (1, 61)), (1, 61)).reshape(H, 1, 3)
    share = room.get('share', {}).get(shot, 0.5)
    x = np.arange(2 * W, dtype=np.float32)
    seam, far = W + 18, room.get('reach', 520)
    left = np.where(x < seam, 1 - smooth((seam - x) / far), 0)
    right = np.where(x >= seam, 1 - smooth((x - seam) / far), 0)
    gain = r * (left * share - right * (1 - share))[None, :, None]
    if room.get('lights'):
        own = np.zeros((H, 2 * W), np.uint8)
        for p in room['lights']:
            own |= outline(p)
        gain = gain * (1 - cv2.GaussianBlur(own, (0, 0), 6).astype(np.float32)[..., None] / 255)
    return np.uint8(np.clip(img * np.exp(gain) + 0.5, 0, 255))


def painted(net, img, mask, x0):
    """The holes painted anew by the model, which sees the 832 columns from x0 on."""
    import torch
    x1 = x0 + 832
    a, m = img[:, x0:x1, ::-1].copy(), mask[:, x0:x1]
    with torch.no_grad():
        t = torch.from_numpy(a).permute(2, 0, 1)[None].float() / 255
        r = net(t, torch.from_numpy((m > 0).astype(np.float32))[None, None])[0].permute(1, 2, 0).numpy()
    r = np.uint8(np.clip(r * 255 + 0.5, 0, 255))[:, :, ::-1]
    out = img.copy()
    s = cv2.GaussianBlur(cv2.erode(m, np.ones((5, 5), np.uint8), borderValue=255), (0, 0), 1.5)[..., None] / 255.0
    out[:, x0:x1] = np.uint8(r * s + out[:, x0:x1] * (1 - s) + 0.5)
    return out


def over(img, new, mask, blur=1.5):
    s = cv2.GaussianBlur(mask, (0, 0), blur)[..., None] / 255.0
    return np.uint8(np.clip(new * s + img * (1 - s) + 0.5, 0, 255))


def tone(new, img, box, far=420):
    """`new` in the light of `img` at the seam, where both show the same (x from,
    to, y from, to); to the right of it back to its own."""
    x0, x1, y0, y1 = box
    r = np.log((img[y0:y1, x0:x1].reshape(-1, 3).mean(0) + 3) / (new[y0:y1, x0:x1].reshape(-1, 3).mean(0) + 3))
    k = 1 - smooth((np.arange(2 * W, dtype=np.float32) - W) / far)
    return np.clip(new * np.exp(r * k[None, :, None]), 0, 255)


def moved(img, dx, dy, until=None):
    """The picture further left and up; with `until` less and less so from there
    to the right edge."""
    y, x = np.mgrid[0:H, 0:2 * W].astype(np.float32)
    k = 1 if until is None else 1 - smooth((x - until) / (2 * W - 1 - until))
    return cv2.remap(img, x + dx * k, np.minimum(y + dy * k, H - 1 - (H - 1 - y) * 0.9), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101)


def joined(net, img, room, shot, blanket):
    img = evened(img, room, shot)
    band = room.get('band', BAND)
    ys, l, r = zip(*band)
    y, x = np.mgrid[0:H, 0:2 * W]
    if 'clean' in room:
        m = np.zeros((H, 2 * W), np.uint8)
        for p in room['clean']:
            m |= outline(p)
        m[:, 1024:1064] = 255
        fresh = painted(net, img, m, 1024)
    else:
        fresh = img
    new = fresh
    if 'slide' in room:
        dx, dy, edge, box = room['slide']
        bed = tone(moved(img, dx, dy, 1620), img, box)
        new = over(new, bed, outline(edge + [(2 * W, H), (edge[0][0], H)]))
    for points, dx, dy, box in room.get('pieces', ()):
        new = over(new, tone(moved(img, dx, dy), img, box, 200), outline(points))
    if 'mirror' in room:
        new = mirrored(net, new, room, blanket)
    new[:, :1010] = img[:, :1010]
    m = np.zeros((H, 2 * W), np.uint8)
    m[(x >= np.interp(y, ys, l)) & (x < np.interp(y, ys, r))] = 255
    if 'paper' in room:
        y1 = room['paper']
        new[300:y1, 1024:1064] = new[300:y1, 1065:1105][:, ::-1]
        m[300:y1, 1027:] = 0
        m[722:y1, 1027:1032] = 255
    for points, *_ in room.get('pieces', ()):
        m[(outline(points) > 0) & (x > 1030)] = 0
    for p in room.get('fill', ()):
        m |= outline(p)
    return painted(net, new, m, 640)


AXIS = 1020


def mirrored(net, img, room, blanket):
    """The blanket of the right photo is another one: floor instead, and over it
    the left one, going on as its own mirror image."""
    m = np.zeros((H, 2 * W), np.uint8)
    m[1378:, 1024:] = 255
    if m[:, 1024:].any() and room['mirror']:
        img = painted(net, painted(net, img, m, 1024), m, 1216)
    x = np.clip(2 * AXIS - np.arange(2 * W), 0, W - 1)
    return over(img, img[:, x], blanket)


def blanket_of(near, room):
    """Where the mirrored blanket lies, from the depth map of the left photo."""
    m = np.uint8(cv2.resize(near, (2 * W, H), interpolation=cv2.INTER_LINEAR) > 2.12 / NEAR * 255) * 255
    m[:1300] = 0
    m[:, :room['mirror']] = 0
    x = 2 * AXIS - np.arange(2 * W)
    out = m[:, np.clip(x, 0, W - 1)]
    out[:, (x < 0) | (np.arange(2 * W) < AXIS)] = 0
    if not room['mirror']:
        out[:, x < 0] = out[:, 2 * AXIS][:, None]
    return out


def maps(name, room, blanket):
    """The depth map and the wall mask (half size) without the post."""
    src, out = f'{SRC}/{name}', f'{OUT}/{name}/raum'
    near = cv2.imread(f'{src}/tiefe.webp', 0).astype(np.float32)
    near[:, 512:532] = near[:, 532:533]
    big = cv2.resize(near, (2 * W, H), interpolation=cv2.INTER_LINEAR)
    if 'slide' in room:
        dx, dy, edge, _ = room['slide']
        big = np.where(outline(edge + [(2 * W, H), (edge[0][0], H)]) > 0, moved(big, dx, dy, 1620), big)
    if 'mirror' in room:
        y = np.arange(H, dtype=np.float32)[:, None]
        big[1385:, 1030:] = np.minimum(np.maximum(depth.floor(y), 1), 2.1)[1385:] / NEAR * 255
        x = np.clip(2 * AXIS - np.arange(2 * W), 0, W - 1)
        big = np.where(blanket > 0, big[:, x], big)
    near = cv2.resize(big, (W, H // 2), interpolation=cv2.INTER_AREA)
    # Both sides run into each other.
    t = np.linspace(0, 1, 46)[None]
    near[:, 495:541] = near[:, 494:495] * (1 - t) + near[:, 541:542] * t
    cv2.imwrite(f'{out}/tiefe.webp', cv2.merge([np.uint8(near + 0.5)] * 3), [cv2.IMWRITE_WEBP_QUALITY, 101])
    wall = np.asarray(Image.open(f'{src}/tapete.webp').convert('RGBA')).copy()
    if 'clean' in room:
        wall[272:340, 512:568] = 255  # the poster is gone
    wall[:, 513:536] = wall[:, 536:537]
    wall[364:, 504:513] = wall[364:, 504:505]
    # Beside the desk of the 70s, too, the wall reaches as far as the desk.
    wall[364:, 513:531] = np.maximum(wall[364:, 513:531], wall[364:, 504:505])
    Image.fromarray(wall).save(f'{out}/tapete.webp', quality=60, alpha_quality=70, method=6)


if __name__ == '__main__':
    import torch
    net = torch.jit.load(sys.argv[1], map_location='cpu').eval()
    for name in sys.argv[2:] or ROOMS:
        room = ROOMS[name]
        near = cv2.imread(f'{SRC}/{name}/tiefe.webp', 0)
        blanket = blanket_of(near, room) if 'mirror' in room else None
        maps(name, room, blanket)
        for shot in (os.environ.get('SHOTS', '').split() or SHOTS):
            img = cv2.imread(f'{SRC}/{name}/{shot}.webp')
            out = joined(net, img, room, shot, blanket)
            cv2.imwrite(f'{OUT}/{name}/raum/{shot}.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 80])
