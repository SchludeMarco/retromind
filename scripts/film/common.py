"""What the films of the arrival share (tunnel.py, landing.py)."""
import os
import re
import subprocess
import cairocffi as cairo
import cv2
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
STUBE = os.path.join(ROOT, 'public', 'stube')
W, H, FPS = 720, 1440, 30


def photo(path, flags=cv2.IMREAD_COLOR):
    img = cv2.imread(os.path.join(STUBE, path), flags)
    assert img is not None, path
    return img


def hexa(c):
    """'#rrggbb' as OpenCV wants it (blue, green, red)."""
    return tuple(int(c[i:i + 2], 16) for i in (5, 3, 1))


def bloom(img, much=0.9, over=70, rays=None):
    """Bright things glow; rays=(x, y): their light also streaks away from there."""
    small = cv2.resize(img, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    bright = cv2.subtract(small, (over, over, over, 0))
    glow = cv2.addWeighted(cv2.GaussianBlur(bright, (0, 0), 5), 0.8, cv2.GaussianBlur(bright, (0, 0), 18), 1.1, 0)
    if rays is not None:
        beam = bright
        for z in (1.08, 1.17, 1.37):
            m = cv2.getRotationMatrix2D((rays[0] / 4, rays[1] / 4), 0, z)
            beam = cv2.addWeighted(beam, 0.55, cv2.warpAffine(beam, m, (W // 4, H // 4), flags=cv2.INTER_LINEAR), 0.55, 0)
        glow = cv2.addWeighted(glow, 1, cv2.GaussianBlur(beam, (0, 0), 1.5), 0.6, 0)
    return cv2.addWeighted(img, 1, cv2.resize(glow, (W, H), interpolation=cv2.INTER_LINEAR), much, 0)


def glyphs():
    """The outlines of components/DecadeGhosts.tsx and which decade they belong to."""
    s = open(os.path.join(ROOT, 'components', 'DecadeGhosts.tsx'), encoding='utf8').read()
    shapes = {m[1]: re.findall(r"'([^']+)'", m[2]) for m in re.finditer(r'^  (\w+): \[(.*)\],$', s.split('const DECADES')[0], re.M)}
    decades = {int(m[1]): re.findall(r"'(\w+)'", m[2]) for m in re.finditer(r'^  (\d{4}): \[(.*)\],$', s, re.M)}
    return shapes, decades


def neon(paths, color, size=420):
    """An outline (48 x 48) as a neon tube, on black, to be added."""
    from svgpathtools import parse_path
    tubes = []
    for wide, strength, c in ((7.0, 0.10, color), (4.2, 0.22, color), (2.4, 0.75, color), (0.9, 1.0, '#ffffff')):
        surf = cairo.ImageSurface(cairo.FORMAT_RGB24, size, size)
        ctx = cairo.Context(surf)
        ctx.scale(size / 64, size / 64)
        ctx.translate(8, 8)
        ctx.set_line_width(wide)
        ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.set_line_join(cairo.LINE_JOIN_ROUND)
        b, g, r = (v / 255 * strength for v in hexa(c))
        ctx.set_source_rgb(r, g, b)
        for d in paths:
            for part in parse_path(d).continuous_subpaths():
                for i, seg in enumerate(part):
                    if i == 0:
                        ctx.move_to(seg.start.real, seg.start.imag)
                    for k in range(1, 13):
                        p = seg.point(k / 12)
                        ctx.line_to(p.real, p.imag)
        ctx.stroke()
        tubes.append(np.frombuffer(surf.get_data(), np.uint8).reshape(size, size, 4)[:, :, :3].copy())
    out = tubes[0]
    for t in tubes[1:]:
        out = cv2.max(out, t)
    return out


class Film:
    """Takes frames (blue, green, red) and writes public/film/<name>.mp4 and its first frame."""

    def __init__(self, name, crf):
        self.path = os.path.join(ROOT, 'public', 'film', f'{name}.mp4')
        os.makedirs(os.path.dirname(self.path), exist_ok=True)
        self.p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                                   '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '30',
                                   '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709',
                                   '-movflags', '+faststart', self.path], stdin=subprocess.PIPE)

    def add(self, frame):
        self.p.stdin.write(cv2.cvtColor(frame, cv2.COLOR_BGR2RGB).tobytes())

    def done(self):
        self.p.stdin.close()
        assert self.p.wait() == 0
        print(os.path.basename(self.path), f'{os.path.getsize(self.path) / 1e6:.2f} MB')


def smooth(x, a=0.0, b=1.0):
    k = min(1.0, max(0.0, (x - a) / (b - a)))
    return k * k * (3 - 2 * k)
