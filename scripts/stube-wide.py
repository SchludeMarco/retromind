"""Joins a second photo to the right of a Stube room, so the room is twice as
wide (Marco, 2026-12-23: "der Raum darf ruhig breiter sein und mehr Bereiche
bieten"). The right half comes from ChatGPT, made from the left one, in all
four lights or by day only, with a wooden post at its left edge. That post and the
seam then go in scripts/stube-join.py, which has to run after this one.

  python3 scripts/stube-wide.py [room …]      (needs opencv-python, numpy, scipy, Pillow)

Reads public/stube/<room>/ and _removed_content/stube-vorlagen/, writes
_removed_content/stube-breit/<room>/: the four photos (2048 x 1536), depth map
and wall mask, all twice as wide, and the wind map in public/stube/<room>/raum/.
Coordinates are those of the right photo.
"""
import importlib.util
import os
import sys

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
    # Only the day photo is Marco's; the other lights follow from the left half.
    'wohn2000': dict(
        match=dict(day=0.6),
        screen=[(384, 673), (513, 675), (510, 777), (384, 775)],
        wall=[
            (box(800, 358, W, 1122), 1.13),
            (box(104, 868, 278, 1145), 1.17), (box(366, 655, 562, 820), 1.1), (box(314, 730, 360, 822), 1.1), (box(572, 728, 614, 822), 1.1), (box(646, 645, 748, 832), 1.12),
            (box(272, 1014, 361, 1134), 1.14), (box(648, 948, 778, 1122), 1.14),
        ],
        thin=[
            ([(95, 806), (790, 806), (822, 850), (822, 868), (62, 868), (62, 850)], (806, 1.08, 868, 1.2)),
            (box(80, 866, 104, 1146), 1.2), (box(778, 866, 802, 1144), 1.2),
        ],
        front=[
            ([(425, 890), (455, 845), (500, 826), (550, 826), (577, 850), (580, 872), (600, 885), (640, 1080), (630, 1160), (598, 1160), (535, 1195), (510, 1195), (375, 1192), (350, 1145), (430, 1105), (440, 1035), (345, 1010), (336, 985), (411, 958)], 1.13),
            ([(0, 1405), (60, 1395), (170, 1372), (187, 1378), (180, 1445), (290, 1385), (350, 1354), (395, 1360), (413, 1392), (408, H), (0, H)], 2.3),
        ],
        post=(0, 37, 2.42, 1400),
        things=[
            (56, 405, 346, 558), (363, 343, 596, 508), (605, 405, 748, 548), (420, 515, 549, 607), (563, 556, 651, 625), (665, 572, 760, 636), (36, 570, 94, 658), (110, 566, 365, 738),
            (63, 670, 106, 729), (350, 512, 418, 608), ((366, 660), (380, 653), (535, 653), (562, 700), (562, 780), (530, 804), (380, 804), (364, 780)), (314, 728, 362, 824), (572, 726, 615, 822), (645, 643, 750, 834),
            ((754, 760), (784, 760), (784, 820), (796, 850), (712, 850), (752, 818)), (106, 728, 156, 816), (72, 810, 168, 850), (175, 758, 302, 840), (266, 804, 319, 850),
            ((748, 370), (765, 300), (800, 260), (880, 240), (W, 240), (W, 1058), (800, 1058), (798, 672), (756, 610)),
            (60, 804, 824, 872), (78, 860, 280, 1058), (270, 1012, 363, 1058), (774, 860, 804, 1058), (748, 860, 774, 960), (0, 0, 40, 1058),
            ((411, 960), (425, 885), (452, 840), (500, 823), (555, 823), (580, 848), (582, 870), (600, 882), (628, 980), (642, 1058), (446, 1058), (440, 1036), (390, 1030), (334, 1005), (334, 978), (380, 960)),
            ((646, 1058), (668, 972), (735, 944), (778, 960), (780, 1058)),
        ],
    ),
    '90er': dict(
        match=dict(day=0.7),
        paper=True,
        # A strip of curtain from the 80s room beside the post: wallpaper instead,
        # from the strip under it, which repeats every 95 pixels.
        repaper=dict(hole=(30, 292, 124, 745), row=744, repeat=95),
        screen=[(431, 697), (538, 698), (537, 784), (431, 783)],
        # The lava lamp's red stays on the left; the stars glow at night here too.
        skip=(40, 540, 450, 1010),
        stars=230,
        # The desk lamp is on in every light.
        lamp=dict(head=[(196, 712), (258, 698), (264, 712), (238, 728), (202, 738)], light=(205, 760, 170, 150)),
        wall=[
            (box(780, 358, 1018, 1123), 1.13),
            (box(98, 872, 290, 1150), 1.17), (box(414, 680, 582, 830), 1.1), (box(357, 745, 401, 830), 1.1), (box(594, 745, 638, 830), 1.1), (box(644, 673, 746, 838), 1.12),
            (box(280, 1010, 374, 1136), 1.14), (box(650, 965, 767, 1142), 1.14),
        ],
        thin=[
            ([(102, 825), (788, 825), (809, 852), (809, 874), (82, 874), (82, 852)], (825, 1.1, 874, 1.2)),
            (box(770, 874, 787, 1152), 1.2),
        ],
        front=[
            ([(432, 1000), (440, 930), (465, 872), (510, 840), (560, 835), (592, 846), (602, 868), (622, 900), (642, 1015), (662, 1110), (640, 1146), (598, 1190), (520, 1196), (376, 1190), (362, 1140), (455, 1115), (460, 1040), (355, 1005), (352, 980), (432, 962)], 1.13),
            ([(0, 1408), (300, 1409), (400, 1428), (520, 1416), (600, 1424), (690, 1412), (760, 1434), (900, 1408), (W, 1402), (W, H), (0, H)], (1402, 2.15, 1536, 2.4)),
        ],
        post=(0, 34, 2.42, 1405),
        things=[
            (145, 417, 420, 559), (451, 377, 595, 575), (609, 426, 725, 607), (466, 589, 596, 672), (128, 600, 184, 650), (147, 569, 178, 601), (193, 572, 442, 730), (396, 572, 442, 590),
            ((186, 650), (212, 646), (268, 708), (262, 726), (202, 742), (194, 700), (148, 730), (170, 808), (198, 820), (198, 840), (124, 840), (152, 806), (126, 738), (128, 716), (182, 684)),
            (186, 771, 285, 840), (287, 756, 332, 812), (298, 803, 349, 852), (355, 743, 403, 832), (412, 678, 584, 830), (592, 743, 640, 832), (643, 671, 748, 840), (728, 772, 756, 834), (709, 828, 780, 856),
            ((720, 400), (720, 310), (780, 250), (840, 256), (895, 320), (897, 232), (1000, 232), (1000, 352), (1020, 356), (1020, 1058), (777, 1058), (777, 682), (798, 682), (782, 640), (732, 620), (732, 590), (748, 555), (726, 480)),
            (80, 824, 811, 897), (96, 872, 292, 1058), (278, 1008, 376, 1058), (762, 872, 790, 1058), (722, 872, 750, 968), (0, 0, 35, 1058),
            ((428, 1000), (438, 930), (462, 870), (508, 837), (562, 832), (596, 842), (606, 866), (626, 898), (646, 1010), (656, 1058), (455, 1058), (458, 1042), (400, 1032), (350, 1004), (350, 978), (430, 958)),
            ((648, 1058), (690, 982), (735, 962), (768, 985), (768, 1058)),
        ],
    ),
    '70er': dict(
        match=dict(day=0.7),
        # Still a little pink and bright beside the left half (blue, green, red;
        # at the ceiling and down on the floor).
        tone=((0.93, 0.967, 0.97), (0.78, 0.86, 0.89)),
        paper=True,
        level=(294, 1112, 1075),
        borrow='80er',
        # A small portable TV with a paddle game, off in the photo.
        screen=[(381, 722), (392, 715), (480, 715), (489, 722), (491, 790), (480, 799), (392, 799), (381, 792)],
        wall=[
            (box(766, 367, 1006, 1160), 1.13),
            (box(47, 861, 240, 1160), 1.17), (box(733, 861, 782, 1158), 1.17), (box(366, 698, 533, 833), 1.1), (box(108, 813, 222, 844), 1.12), (box(249, 756, 289, 831), 1.1), (box(584, 772, 708, 834), 1.12),
            (box(244, 1013, 326, 1136), 1.14), (box(597, 970, 768, 1160), 1.14),
        ],
        thin=[
            ([(85, 817), (750, 817), (783, 853), (783, 861), (47, 861), (47, 853)], (817, 1.1, 861, 1.2)),
        ],
        front=[
            ([(410, 954), (418, 887), (440, 861), (590, 850), (606, 863), (592, 1001), (572, 1011), (508, 1018), (510, 1116), (592, 1156), (585, 1178), (430, 1203), (335, 1173), (322, 1149), (325, 997), (320, 968), (340, 958)], 1.13),
            ([(0, 1441), (60, 1441), (250, 1438), (460, 1438), (700, 1436), (900, 1432), (W, 1434), (W, H), (0, H)], (1432, 2.15, 1536, 2.4)),
        ],
        post=(0, 34, 2.42, 1405),
        things=[
            (54, 409, 322, 583), (340, 373, 504, 607), (518, 377, 707, 629), (66, 592, 332, 754),
            (105, 810, 225, 846), (240, 750, 294, 835), (362, 694, 537, 836), ((530, 822), (560, 806), (584, 800), (584, 812), (534, 832)), (581, 786, 712, 836), (612, 766, 654, 790),
            ((748, 1070), (762, 575), (750, 560), (745, 500), (728, 392), (735, 368), (760, 330), (800, 270), (850, 180), (890, 180), (905, 262), (962, 330), (952, 365), (1010, 365), (1010, 1070)),
            (43, 814, 787, 931), (43, 860, 244, 1070), (240, 1008, 330, 1070), (729, 860, 786, 1070), (0, 0, 35, 1070),
            ((407, 958), (415, 885), (438, 857), (592, 846), (610, 862), (596, 1004), (574, 1015), (512, 1020), (512, 1070), (494, 1070), (494, 1022), (410, 1026), (340, 1003), (338, 1070), (320, 1070), (322, 998), (317, 968), (338, 955)),
            ((594, 1070), (612, 998), (640, 985), (650, 966), (700, 966), (722, 998), (752, 1010), (772, 1070)),
        ],
    ),
    '80er': dict(
        match=dict(day=0.7),
        paper=True,
        # Its floor starts lower than the left one's: ceiling edge, skirting board
        # there and here. The outlines below are those of the levelled photo.
        level=(293, 1112, 1075),
        # The home computer is off by day; from the evening on its screen is blue.
        screen=[(434, 710), (446, 705), (538, 705), (551, 712), (552, 783), (540, 790), (444, 790), (433, 781)],
        blue=True,
        wall=[
            (box(778, 355, 1017, 1147), 1.13),
            (box(72, 867, 270, 1160), 1.17), (box(745, 867, 798, 1155), 1.17), (box(417, 687, 580, 804), 1.1), (box(170, 744, 364, 840), 1.1), (box(607, 772, 726, 848), 1.12),
            (box(273, 1016, 366, 1149), 1.14), (box(615, 983, 786, 1162), 1.14),
        ],
        thin=[
            ([(100, 823), (765, 823), (798, 853), (798, 868), (70, 868), (70, 853)], (823, 1.1, 868, 1.2)),
        ],
        front=[
            ([(412, 968), (428, 877), (450, 861), (590, 853), (610, 873), (598, 1006), (585, 1022), (500, 1035), (505, 1127), (600, 1171), (590, 1188), (450, 1214), (330, 1188), (314, 1165), (318, 1016), (312, 987), (330, 973)], 1.13),
            ([(0, 1419), (200, 1421), (330, 1432), (450, 1441), (560, 1428), (640, 1439), (760, 1424), (880, 1411), (1024, 1419), (1024, H), (0, H)], (1411, 2.15, 1536, 2.4)),
        ],
        post=(0, 34, 2.42, 1410),
        things=[
            (111, 412, 406, 585), (416, 369, 570, 523), (432, 534, 540, 657), (582, 446, 733, 642), (119, 591, 385, 743),
            (168, 742, 216, 836), (193, 796, 273, 844), (278, 775, 366, 842), (414, 685, 582, 806), (378, 796, 592, 855), (622, 769, 650, 825), (604, 815, 664, 852), (654, 789, 728, 836),
            ((706, 347), (738, 285), (758, 245), (818, 220), (885, 245), (916, 282), (884, 349), (944, 349), (944, 319), (990, 319), (990, 349), (1018, 353), (1018, 1070), (776, 1070), (776, 613), (742, 613), (748, 548), (738, 433), (720, 386)),
            (68, 821, 800, 939), (70, 863, 284, 1070), (271, 1014, 368, 1070), (743, 863, 800, 1070), (0, 0, 35, 1070),
            ((410, 968), (426, 873), (450, 857), (592, 850), (613, 873), (601, 1010), (585, 1025), (500, 1037), (501, 1070), (484, 1070), (484, 1041), (412, 1046), (332, 1023), (330, 1070), (312, 1070), (314, 1016), (310, 985), (330, 970)),
            ((612, 1070), (638, 989), (680, 980), (775, 1008), (790, 1070)),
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


def lin(a):
    return (a.astype(np.float32) / 255) ** 2.2


def source(name, room, shot):
    """The right photo as it came, only levelled: floor and skirting board at the
    height they have on the left."""
    img = cv2.imread(f'{SRC}/{name}-rechts-{shot}.webp')
    if 'level' in room:
        # A photo without a post of its own takes the one of another room.
        if 'borrow' in room:
            img[:, :33] = cv2.imread(f'{SRC}/{room["borrow"]}-rechts-day.webp')[:, :33]
        top, was, now = room['level']
        y = np.interp(np.arange(H), [0, top, now, H - 1], [0, top, was, H - 1]).astype(np.float32)
        x = np.arange(W, dtype=np.float32)
        img = cv2.remap(img, np.repeat(x[None], H, 0), np.repeat(y[:, None], W, 1), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return img


def papered(img, hole, row, repeat):
    """Wallpaper over a hole, repeated from the strip of it that starts at `row`."""
    x0, y0, x1, y1 = hole
    strip = img[row:row + repeat, x0:x1].copy()
    bad = np.zeros(strip.shape[:2], np.uint8)
    bad[826 - row:, 98 - x0:] = 255  # things on the desk
    strip = cv2.inpaint(strip, bad, 5, cv2.INPAINT_TELEA).astype(np.float32)
    # Its light is the lamp's; take that of the wall beside the hole.
    around = np.pad(np.vstack([strip] * 3), ((0, 0), (60, 60), (0, 0)), 'reflect')
    strip *= img[y0 + 20:y1 - 60, x1 + 1:x1 + 20].reshape(-1, 3).mean(0) / cv2.GaussianBlur(around, (0, 0), 22)[repeat:2 * repeat, 60:-60]
    # Its two ends run into each other over a few rows.
    n = 10
    after = img[row + repeat:row + repeat + n, x0:x1].astype(np.float32)
    after *= strip[:n].reshape(-1, 3).mean(0) / after.reshape(-1, 3).mean(0)
    t = np.linspace(1, 0, n, dtype=np.float32)[:, None, None]
    ok = np.ones((n, x1 - x0, 1), np.float32)
    ok[:, 80 - x0:] = 0  # the desk is there
    t = t * ok
    strip[:n] = strip[:n] * (1 - t) + after * t
    rows = (np.arange(y0, y1) - row) % repeat
    new = img.astype(np.float32)
    new[y0:y1, x0:x1] = strip[rows]
    soft = cv2.GaussianBlur(np.pad(np.ones((y1 - y0 - 6, x1 - x0 - 6), np.float32), ((3 + y0, H - y1 + 3), (3 + x0, W - x1 + 3))), (0, 0), 1.5)
    soft[y0 - 9:y0 + 3, x0:x1 - 3] = 0
    soft[y0 + 3:y1 - 3, :x0 + 6] = 1
    return np.uint8(np.clip(new * soft[..., None] + img * (1 - soft[..., None]), 0, 255))


def in_light(right, day, shot, room, night, lit):
    """The right photo in another light: broadly what that light does to the left
    half, mirrored at the seam so both meet. The screen keeps its own light and,
    at night, throws some of it on the desk and the wall."""
    free = np.ones((H, W), np.float32)
    free[300:730, 600:] = 0  # not the window
    free[640:900, 290:600] = 0  # nor the TV
    if 'skip' in room:
        x0, y0, x1, y1 = room['skip']
        free[y0:y1, x0:x1] = 0

    def broad(a):
        return cv2.GaussianBlur(lin(a) * free[..., None], (0, 0), 110) / np.maximum(cv2.GaussianBlur(free, (0, 0), 110), 1e-3)[..., None]

    r = ((broad(shot) + 3e-3) / (broad(day) + 3e-3))[:, ::-1]
    screen = cv2.GaussianBlur(outline(room['screen']).astype(np.float32), (0, 0), 1.2)[..., None]
    out = lin(right) * r
    if room.get('blue'):
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        cx, cy = np.mean(room['screen'], 0)
        shine = 1 - 0.35 * np.clip(((x - cx) / 62) ** 2 + ((y - cy) / 48) ** 2, 0, 1)
        on = 255 * np.clip(np.float32((0.85, 0.22, 0.10)) * shine[..., None], 0, 1) ** (1 / 2.2)
        right = np.where(screen > 0.01, on * 0.93 + right * 0.07, right) if lit else right
    if night:
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        cx, cy = np.mean(room['screen'], 0)
        glow = np.exp(-(((x - cx) / 210) ** 2 + ((y - cy) / 170) ** 2))[..., None]
        out = out + lin(right) * glow * np.float32((0.34, 0.17, 0.05))
    if night and 'stars' in room:
        top = right[:room['stars']].astype(np.float32)
        paint = cv2.GaussianBlur(top, (0, 0), 25)
        m = np.zeros((H, W), np.float32)
        # Yellower than the ceiling around them.
        m[:room['stars']] = np.clip(((top[..., 1] - top[..., 0]) - (paint[..., 1] - paint[..., 0]) - 14) / 14, 0, 1)
        m[:, :40] = 0
        halo = cv2.GaussianBlur(m, (0, 0), 6)[..., None] * 0.35
        m = cv2.GaussianBlur(m, (0, 0), 0.8)[..., None]
        green = np.float32((0.3, 0.95, 0.12))
        out = out * (1 - m) + green * m + green * halo * 0.4
    if 'lamp' in room:
        # What the lamp lights by day it keeps lighting, the more the darker it gets.
        x, y = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
        cx, cy, rx, ry = room['lamp']['light']
        pool = np.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2))[..., None]
        out = out + np.maximum(lin(right) * np.float32((0.45, 0.68, 0.85)) - out, 0) * pool
        head = cv2.GaussianBlur(outline(room['lamp']['head']).astype(np.float32), (0, 0), 1.5)[..., None]
        out = out * (1 - head) + lin(right) * head
    out = 255 * np.clip(out, 0, 1) ** (1 / 2.2)
    return np.uint8(np.clip(out * (1 - screen * 0.8) + right * screen * 0.8, 0, 255))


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


def under_post(wall):
    """The wall mask fades out at the edge of each photo. The post is so near
    that it moves away from there: carry the wall on behind it (half size)."""
    wall = wall.copy()
    wall[:, 509:521] = wall[:, 508:509]
    wall[:, 521:534] = wall[:, 534:535]
    return wall


def build(name, room):
    left, out = f'public/stube/{name}', f'_removed_content/stube-breit/{name}'
    os.makedirs(out, exist_ok=True)
    x0, x1, _, foot = room['post']
    day = cv2.imread(f'{left}/day.webp')
    by_day = None
    for shot in ('day', 'morning', 'evening', 'night'):
        a = cv2.imread(f'{left}/{shot}.webp')
        if shot in room['match']:
            b = source(name, room, shot)
            if 'repaper' in room:
                b = papered(b, **room['repaper'])
            b[foot:, x0:x1] = b[foot - (H - foot):foot, x0:x1][::-1]
            b = matched(b, a, room['match'][shot])
            if 'tone' in room:
                t = np.clip((np.arange(H, dtype=np.float32) - 300) / 900, 0, 1)[:, None, None]
                top, bottom = np.float32(room['tone'])
                b = np.uint8(np.clip(b * (top * (1 - t) + bottom * t), 0, 255))
        else:
            b = in_light(by_day, day, a, room, shot == 'night', shot != 'morning')
        if shot == 'day':
            by_day = b
        cv2.imwrite(f'{out}/{shot}.webp', np.hstack([a, b]), [cv2.IMWRITE_WEBP_QUALITY, 84])
        # The post once more by itself: it goes over the wall colour, like the lamp.
        os.makedirs(f'{out}/pfosten', exist_ok=True)
        cv2.imwrite(f'{out}/pfosten/{shot}.webp', b[:, x0:x1], [cv2.IMWRITE_WEBP_QUALITY, 80])
    lossless = [cv2.IMWRITE_WEBP_QUALITY, 101]
    # Nothing on the right moves in the wind.
    wind = cv2.imread(f'{left}/wind.webp')
    cv2.imwrite(f'{left}/raum/wind.webp', np.hstack([wind, np.zeros_like(wind)]), lossless)
    right = depth_right(source(name, room, 'day'), room)
    cv2.imwrite(f'{out}/tiefe.webp', np.hstack([cv2.imread(f'{left}/tiefe.webp'), right]), lossless)
    # The wall mask: like plain_wall in stube-colors.py.
    cv2.imwrite('/tmp/rechts.png', by_day)
    h, s, v = colors.hsv('/tmp/rechts.png' if room.get('paper') else f'{SRC}/{name}-rechts-day.webp')
    shade = colors.box(0, 700, W, 1056)  # darker and warmer behind and under the desk
    m = ((h < 46) | (h > 330)) & (((s < 0.42) & (v > 0.4)) | (shade & (s < 0.68) & (v > 0.24))) & colors.box(0, 303, W, 1056)
    if room.get('paper'):  # like wallpaper in stube-colors.py
        m = (h > 14) & (h < 48) & (s > 0.1) & (s < 0.75) & (v > np.where(shade, 0.3, 0.42)) & colors.box(0, 298, W, 1070)
    for t in room['things']:
        m &= ~(colors.box(*t) if isinstance(t[0], int) else colors.poly(*t))
    colors.save(colors.clean(m, 500), '/tmp/wand.webp')
    a, b = (np.asarray(Image.open(p).convert('RGBA')) for p in (f'{left}/tapete.webp', '/tmp/wand.webp'))
    Image.fromarray(under_post(np.hstack([a, b]))).save(f'{out}/tapete.webp', quality=60, alpha_quality=70, method=6)


if __name__ == '__main__':
    # All rooms, or only those named.
    for name in sys.argv[1:] or ROOMS:
        build(name, ROOMS[name])
