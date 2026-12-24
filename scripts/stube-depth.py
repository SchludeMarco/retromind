"""Draws the depth maps of the Stube rooms (public/stube/**/tiefe.webp) for the
parallax in components/StubeWind.tsx (Marco, 2026-12-23: "parallax Effekt in
der Stube ... um für mehr Tiefe zu sorgen").

  python3 scripts/stube-depth.py      (needs opencv-python, numpy)

A pixel's value is its nearness, 1 = the back wall, more = nearer, in steps of
NEAR / 255. Wall, floor and ceiling follow from the perspective of the photo
(nearness of a flat floor grows evenly with y); furniture stands where its feet
touch the floor. One map fits all four lights, as everything stays in place.
Outlines are drawn by hand; the big ones in front are fitted to the photo.
"""
import cv2
import numpy as np

W, H = 1024, 1536
NEAR = 2.5  # the same number in components/StubeWind.tsx
EYE, CEILING, FLOOR = 640, 300, 1058  # height of the camera, edges of the back wall
OUTSIDE = 0.5


def floor(y):
    return 1 + (y - FLOOR) / (FLOOR - EYE)


def ceiling(y):
    # Half of what the perspective says: the lamp hangs from it and must not
    # move so far that the patch behind it shows. LAMP_NEAR in StubeHub.tsx.
    return 1 + 0.5 * ((EYE - y) / (EYE - CEILING) - 1)


def box(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def outline(points):
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.int32(points)], 1)
    return m


def fitted(photo, points, band=9):
    """The outline, moved onto the real edge in the photo (within the band)."""
    m = outline(points)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * band + 1,) * 2)
    padded = cv2.copyMakeBorder(m, band, band, band, band, cv2.BORDER_REPLICATE)
    sure = cv2.erode(padded, k)[band:-band, band:-band]
    maybe = cv2.dilate(m, k)
    g = np.full((H, W), cv2.GC_BGD, np.uint8)
    g[maybe > 0] = cv2.GC_PR_BGD
    g[m > 0] = cv2.GC_PR_FGD
    g[sure > 0] = cv2.GC_FGD
    y0 = max(0, min(p[1] for p in points) - 80)
    part = photo[y0:].copy()
    gp = g[y0:].copy()
    cv2.grabCut(part, gp, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    out = np.zeros_like(m)
    out[y0:] = (gp == cv2.GC_FGD) | (gp == cv2.GC_PR_FGD)
    out = cv2.morphologyEx(out, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    return cv2.morphologyEx(out, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)) | sure


# Glass panes between the lace curtains; the street behind them is far away.
PANES_2000 = [[(752, 399), (829, 399), (829, 671), (773, 671), (757, 520)], [(875, 387), (938, 387), (938, 671), (865, 671)]]
PANES_80 = [[(769, 399), (829, 399), (829, 671), (776, 671)], [(873, 388), (941, 388), (941, 671), (863, 671)]]
PANES_90 = [[(767, 396), (830, 396), (830, 671), (773, 671)], [(875, 387), (943, 387), (943, 671), (865, 671)]]
SIDE_TABLE = (box(82, 890, 240, 1108), 1.12)

# thin: hand-drawn (outline, nearness); front: fitted to the photo. Nearness is
# a number, or (y, nearness, y, nearness) for a surface lying in the room.
ROOMS = {
    'wohn2000': dict(
        panes=PANES_2000,
        wall=[(box(238, 660, 706, 1096), 1.1), (box(742, 738, 1004, 892), 1.08), (box(745, 895, 885, 1095), 1.08), SIDE_TABLE],
        thin=[
            ([(211, 1126), (775, 1126), (862, 1262), (862, 1289), (154, 1289), (154, 1262)], (1126, 1.6, 1262, 2.0)),
            (box(174, 1285, 219, 1405), 2.0), (box(803, 1285, 844, 1400), 2.0),
            (box(646, 1119, 686, 1150), 1.66), (box(218, 1285, 248, 1309), 1.6), (box(745, 1285, 780, 1309), 1.6),
        ],
        front=[
            ([(0, 1366), (60, 1378), (180, 1397), (250, 1370), (290, 1367), (330, 1385), (347, 1405), (340, 1470), (322, 1536), (0, 1536)], 2.3),
            ([(1024, 1355), (950, 1382), (860, 1396), (780, 1380), (740, 1380), (712, 1400), (702, 1415), (712, 1480), (722, 1536), (1024, 1536)], 2.3),
        ],
    ),
    'jugend2000': dict(
        panes=PANES_2000,
        wall=[(box(250, 685, 712, 1098), 1.1), (box(748, 738, 1012, 877), 1.08), (box(735, 860, 985, 1095), 1.07), SIDE_TABLE],
        thin=[
            ([(236, 1108), (738, 1108), (822, 1247), (822, 1266), (180, 1268), (180, 1250)], (1108, 1.57, 1247, 2.0)),
            (box(212, 1265, 257, 1402), 1.97), (box(741, 1265, 784, 1400), 1.97), (box(257, 1265, 741, 1337), 1.97),
            ([(232, 1044), (337, 1021), (358, 1125), (255, 1145)], 1.68), (box(423, 1077, 453, 1143), 1.67),
        ],
        front=[
            ([(0, 1365), (60, 1375), (170, 1395), (240, 1402), (400, 1400), (620, 1391), (700, 1395), (860, 1395), (920, 1380), (1024, 1360), (1024, 1536), (0, 1536)], (1365, 2.15, 1536, 2.4)),
        ],
    ),
    '90er': dict(
        panes=PANES_90,
        # The stickers are on the glass, not out in the street.
        stickers=[(785, 426, 13), (798, 502, 19), (801, 602, 19), (804, 646, 20), (784, 551, 11), (908, 434, 13), (939, 465, 12), (935, 530, 12), (933, 622, 25), (894, 636, 15)],
        wall=[(box(258, 700, 704, 1080), 1.1), (box(720, 726, 1006, 872), 1.08), (box(700, 875, 1024, 1090), 1.08), SIDE_TABLE],
        thin=[
            ([(275, 1095), (740, 1095), (765, 1120), (800, 1170), (795, 1185), (740, 1192), (300, 1192), (248, 1185), (248, 1170)], (1095, 1.5, 1185, 1.87)),
            ([(303, 1190), (335, 1190), (308, 1420), (286, 1420)], 1.87), ([(700, 1190), (737, 1190), (748, 1385), (727, 1385)], 1.87),
            ([(335, 1190), (344, 1190), (332, 1295), (322, 1295)], 1.57), ([(678, 1190), (698, 1190), (702, 1295), (690, 1295)], 1.57),
            (box(335, 1213, 700, 1232), 1.7),
            ([(352, 1015), (440, 1008), (495, 1080), (500, 1097), (385, 1097)], 1.55), (box(508, 1050, 570, 1104), 1.53), (box(566, 995, 606, 1098), 1.52),
            ([(600, 1098), (608, 1080), (645, 1060), (732, 1095), (700, 1098)], 1.55),
        ],
        front=[
            ([(320, 1400), (325, 1350), (370, 1290), (430, 1245), (510, 1232), (600, 1245), (660, 1290), (695, 1370), (690, 1400), (620, 1430), (500, 1455), (390, 1462), (340, 1445)], (1232, 1.8, 1450, 1.98)),
            ([(0, 1215), (20, 1225), (50, 1233), (100, 1260), (140, 1315), (200, 1335), (245, 1340), (262, 1370), (250, 1450), (215, 1536), (0, 1536)], 2.25),
            ([(215, 1536), (290, 1490), (400, 1455), (520, 1440), (600, 1432), (640, 1400), (700, 1392), (760, 1380), (830, 1370), (870, 1335), (890, 1332), (940, 1343), (1024, 1330), (1024, 1536)], (1335, 2.1, 1536, 2.4)),
        ],
    ),
    '70er': dict(
        panes=PANES_80,
        wall=[(box(278, 707, 696, 1100), 1.1), (box(757, 727, 1012, 893), 1.08), (box(783, 895, 933, 1090), 1.08), SIDE_TABLE],
        thin=[
            ([(280, 1113), (740, 1113), (765, 1125), (812, 1200), (810, 1222), (770, 1228), (260, 1228), (230, 1220), (228, 1200), (255, 1125)], (1113, 1.6, 1205, 1.97)),
            ([(304, 1225), (335, 1225), (317, 1402), (292, 1402)], 1.97), ([(706, 1225), (738, 1225), (755, 1405), (732, 1405)], 1.97),
            ([(336, 1225), (342, 1225), (334, 1328), (324, 1328)], 1.64), ([(694, 1225), (706, 1225), (720, 1330), (706, 1330)], 1.64),
            (box(334, 1238, 702, 1258), 1.78), (box(303, 1040, 340, 1150), 1.68),
        ],
        front=[
            ([(0, 1352), (60, 1350), (120, 1365), (170, 1385), (230, 1402), (300, 1403), (400, 1394), (500, 1398), (600, 1402), (680, 1394), (760, 1402), (850, 1385), (930, 1362), (1024, 1350), (1024, 1536), (0, 1536)], (1350, 2.1, 1536, 2.4)),
        ],
    ),
    '80er': dict(
        panes=PANES_80,
        wall=[(box(235, 706, 696, 1098), 1.1), (box(755, 720, 1010, 895), 1.08), (box(764, 895, 1008, 1092), 1.08), SIDE_TABLE],
        thin=[
            ([(290, 1113), (720, 1113), (755, 1125), (808, 1200), (805, 1222), (770, 1228), (260, 1228), (230, 1220), (228, 1200), (255, 1135)], (1113, 1.6, 1205, 1.97)),
            ([(304, 1225), (334, 1225), (314, 1398), (292, 1398)], 1.97), ([(710, 1225), (738, 1225), (753, 1382), (733, 1382)], 1.97),
            ([(336, 1225), (342, 1225), (332, 1325), (322, 1325)], 1.64), ([(692, 1225), (710, 1225), (718, 1328), (706, 1328)], 1.64),
            (box(334, 1240, 702, 1256), 1.78), (box(587, 1098, 632, 1145), 1.72),
        ],
        front=[
            ([(0, 1350), (170, 1368), (235, 1382), (295, 1390), (690, 1393), (690, 1378), (735, 1378), (1024, 1345), (1024, 1536), (0, 1536)], (1350, 2.1, 1536, 2.4)),
        ],
    ),
    '.': dict(
        panes=PANES_80,
        wall=[(box(278, 700, 696, 1100), 1.1), (box(757, 745, 1012, 893), 1.08), (box(790, 893, 1008, 1092), 1.08), SIDE_TABLE],
        thin=[
            ([(280, 1112), (740, 1112), (765, 1125), (815, 1200), (812, 1222), (770, 1227), (260, 1227), (232, 1220), (230, 1200), (255, 1135)], (1112, 1.6, 1205, 1.97)),
            ([(305, 1225), (337, 1225), (307, 1447), (288, 1445)], 1.97), ([(713, 1225), (741, 1225), (763, 1465), (741, 1465)], 1.97),
            ([(337, 1225), (345, 1225), (332, 1330), (323, 1330)], 1.64), ([(692, 1225), (712, 1225), (721, 1333), (706, 1333)], 1.64),
            (box(335, 1235, 700, 1256), 1.78),
            ([(420, 1155), (475, 1095), (630, 1110), (603, 1205), (420, 1192)], (1095, 1.72, 1205, 1.97)),
        ],
        front=[
            ([(0, 1250), (30, 1255), (70, 1275), (90, 1310), (102, 1368), (180, 1375), (255, 1398), (272, 1425), (270, 1536), (0, 1536)], 2.25),
            ([(1024, 1300), (1000, 1300), (975, 1320), (960, 1350), (950, 1380), (860, 1385), (800, 1405), (783, 1430), (783, 1536), (1024, 1536)], 2.25),
        ],
    ),
}


def build(folder, room):
    photo = cv2.imread(f'{folder}/day.webp')
    y = np.repeat(np.arange(H, dtype=np.float32)[:, None], W, 1)
    d = np.maximum(np.ones_like(y), np.maximum(ceiling(y), np.minimum(floor(y), 2.1)))

    def near(n):
        if not isinstance(n, tuple):
            return n
        y0, n0, y1, n1 = n
        return np.clip(n0 + (y - y0) * (n1 - n0) / (y1 - y0), n0, n1)

    # The rose of the ceiling lamp stands out from the ceiling.
    d[0:90, 492:572] = ceiling(72)
    for points, n in room['wall']:
        d = np.where(outline(points) > 0, np.maximum(d, n), d)
    d = cv2.GaussianBlur(d, (0, 0), 5)
    far = np.zeros((H, W), np.uint8)
    for points in room['panes']:
        far |= outline(points)
    for sx, sy, r in room.get('stickers', []):
        cv2.circle(far, (sx, sy), r, 0, -1)
    d = np.where(far > 0, OUTSIDE, d)
    for i, (points, n) in enumerate(room['thin']):
        # The first one is the table top; its round corners come from the photo.
        m = fitted(photo, points, 8) if i == 0 else outline(points)
        d = np.where(m > 0, np.maximum(d, near(n)), d)
    for points, n in room['front']:
        d = np.where(fitted(photo, points) > 0, np.maximum(d, near(n)), d)
    # The near side reaches a little over its edge, so the edge itself stays sharp.
    d = cv2.dilate(d.astype(np.float32), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    d = cv2.GaussianBlur(d, (0, 0), 1.2)
    small = cv2.resize(d, (W // 2, H // 2), interpolation=cv2.INTER_AREA)
    grey = np.uint8(np.clip(small / NEAR * 255 + 0.5, 0, 255))
    cv2.imwrite(f'{folder}/tiefe.webp', cv2.merge([grey] * 3), [cv2.IMWRITE_WEBP_QUALITY, 101])


if __name__ == '__main__':
    import sys
    for name in sys.argv[1:] or ROOMS:
        build('public/stube' if name == '.' else f'public/stube/{name}', ROOMS[name])
