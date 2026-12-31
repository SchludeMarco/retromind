"""What one hears on the street to the corner pub (lib/streetSound.ts).

Marco, 2026-12-31: "Man soll es hören und sehen", "Auch musiktechnisch sollte der
weg spürbar sein". So his own song "Iron House" (scripts/render-beat.py) grows old
on the way: clear as from new speakers, then off a worn cassette, then out of an old
radio that crackles. All three run in step, the app fades from one to the next.

The rest are recordings from freesound.org, all CC0, as five-second clips of the
ESC-50 collection (github.com/karolpiczak/ESC-50, LICENSE names each):
  187769 birds, dwareing            223127 birdsong, keweldog
  117504 winter wind, klangfabrik   179496 wind, toiletrolltube
  166326 dripping on metal, Adam_N  122104 dog at night, rickyjezz
  244310 steps on pavement, JohnsonBrandEditing   94343 on asphalt, 94344 on gravel, Ryding
  164592-164595 splashes, Adam_N    110011 cat, tuberatanka   133047 angry cat, temawas
  69165 can, BranRainey   212698 bottle, dasebr   117615, 117616 fireworks, soundmary

  python3 scripts/strasse-ton.py DIR_WITH_CLIPS public/audio
"""
import subprocess
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt, sosfiltfilt

SR = 44100
SRC, OUT = sys.argv[1:3]
rng = np.random.default_rng(1959)


def read(path, ch=1, af='anull'):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', af, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, np.float32).astype(float).copy()
    return y.reshape(-1, ch) if ch > 1 else y


def write(name, y, rate, ch=1):
    y = np.clip(y, -0.98, 0.98).astype(np.float32)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-map_metadata', '-1', '-b:a', rate, f'{OUT}/{name}.mp3'], input=y.tobytes(), check=True)
    print(name, round(len(y) / SR, 2), 's, peak', round(float(abs(y).max()), 2), 'rms', round(float(np.sqrt((y ** 2).mean())), 3))


def band(y, lo=None, hi=None, n=2):
    if lo:
        y = sosfilt(butter(n, lo, 'highpass', fs=SR, output='sos'), y, axis=0)
    if hi:
        y = sosfilt(butter(n, hi, 'lowpass', fs=SR, output='sos'), y, axis=0)
    return y


rms = lambda y: float(np.sqrt((y ** 2).mean())) or 1.0
clip = lambda n, **k: read(f'{SRC}/{n}.wav', **k)

# --- The song, three times ------------------------------------------------------
LEAD, LONG = round(0.24 * SR), round(15.36 * SR)
song = read('public/audio/retromind-beat.mp3', 2)
loop = song[LEAD:LEAD + LONG]
around = lambda y: np.concatenate([y[-LEAD:], y, y[:LEAD]])
level = rms(loop)
t = np.arange(LONG) / SR
turn = lambda k: 2 * np.pi * k * t / (LONG / SR)  # whole turns in a loop, so its ends meet


def wobble(y, waves):
    """The tape or the record does not run evenly: `waves` are (turns, seconds, phase)."""
    at = np.arange(LONG) + SR * sum(d * np.sin(turn(k) + p) for k, d, p in waves)
    return np.interp(at, np.arange(-LONG, 2 * LONG), np.concatenate([y, y, y]))


def twice(f, y):
    """A filter without a click at the loop's end: run over it twice, the second time counts."""
    return f(np.concatenate([y, y]))[-LONG:]


write('strasse-musik-neu', around(loop / level * 0.2), '128k', 2)
mono = loop.mean(1)
tape = wobble(mono, [(9, 0.0021, 0), (23, 0.0007, 1), (122, 0.00006, 2)])
tape = twice(lambda y: band(y, 130, 5200), tape)
tape = np.tanh(tape / rms(tape) * 0.55) / 0.55
drop = 1 - 0.55 * sum(np.exp(-(((t - a) / b) ** 2)) for a, b in ((3.1, 0.09), (8.7, 0.14), (12.9, 0.07)))
hiss = twice(lambda y: band(y, 2500, 9000), rng.normal(size=LONG))
tape = tape / rms(tape) * drop + hiss / rms(hiss) * 0.07
write('strasse-musik-kassette', around(tape * 0.19), '80k')
old = wobble(mono, [(20, 0.0042, 0), (7, 0.002, 1), (61, 0.0004, 2)])
old = twice(lambda y: band(y, 420, 2700, 3), old)
old = np.tanh(old / rms(old) * 0.95) / 0.95
crack = np.zeros(LONG)
for _ in range(210):
    crack[rng.integers(0, LONG)] += rng.choice([-1, 1]) * rng.uniform(0.15, 1) ** 2
for k in range(20):  # one scratch comes round and round
    crack[int(((k + 0.3) * LONG / 20)) % LONG] += 1.5
crack = twice(lambda y: band(y, 900, 6500), crack)
rush = twice(lambda y: band(y, 500, 3500), rng.normal(size=LONG))
old = old / rms(old) + crack / rms(crack) * 0.34 + rush / rms(rush) * 0.11
old *= 1 - 0.22 * (0.5 + 0.5 * np.sin(turn(3))) ** 3
write('strasse-musik-radio', around(np.tanh(old * 0.2 * 1.3) / 1.3), '80k')

# --- The air: birds over the new end, wind, drops and a far dog at the old one ---
PAD = round(0.25 * SR)


def ring(parts, seconds):
    """Pieces laid round a loop, each fading into the next."""
    n = round(seconds * SR)
    y = np.zeros(n)
    for at, s, g, fade in parts:
        s = s.copy()
        f = int(fade * SR)
        s[:f] *= np.sin(np.linspace(0, np.pi / 2, f))
        s[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))
        np.add.at(y, (round(at * SR) + np.arange(len(s))) % n, s * g)
    return np.concatenate([y[-PAD:], y, y[:PAD]])


same = lambda y: y / rms(y)
a, b = same(band(clip('4-187769-A'), 700)), same(band(clip('4-223127-A'), 900))
write('strasse-vogel', ring([(0, a, 1, 0.8), (4, b, 0.8, 0.8), (8, a[::1][round(0.4 * SR):], 0.9, 0.8)], 12) * 0.075, '64k')
w1, w2, w3 = same(band(clip('3-117504-A'), 130)), same(band(clip('3-117504-B'), 130)), same(band(clip('5-179496-A'), 130))
drops, dog = clip('3-166326-A'), band(clip('2-122104-A'), 250, 1500)
hall = rng.normal(size=int(1.3 * SR)) * np.exp(-np.arange(int(1.3 * SR)) / SR / 0.3)
dog = fftconvolve(dog, hall / np.sqrt((hall ** 2).sum()))
air = [(0, w1, 1, 1), (4, w3, 0.9, 1), (8, w2, 1, 1), (12, w1[::-1].copy(), 0.9, 1), (16, w3[::-1].copy(), 0.8, 1), (20, w2, 0.9, 1)]
air += [(i * 4.8, drops / abs(drops).max(), 3.4, 0.05) for i in range(5)] + [(6.5, dog / abs(dog).max(), 1.7, 0.1), (17, dog[:int(2.4 * SR)] / abs(dog).max(), 1.2, 0.1)]
write('strasse-wind', np.tanh(ring(air, 24) * 0.085 * 1.4) / 1.4, '64k')

# --- Steps and things, one every SLOT seconds ------------------------------------
SLOT = 1.6  # as in lib/streetSound.ts


def strokes(y, n, seconds, gap=0.32):
    """The n loudest single strokes of a recording."""
    e = np.convolve(np.abs(y), np.ones(400) / 400, 'same')
    out = []
    while len(out) < n and e.max() > 0:
        i = int(e.argmax())
        e[max(0, i - int(gap * SR)):i + int(gap * SR)] = 0
        if i > 0.06 * SR and i + seconds * SR < len(y):
            out.append(y[i - int(0.05 * SR):i + int(seconds * SR)])
    return out


def piece(y, loud, seconds=None, end=0.1):
    y = y[:int((seconds or SLOT - 0.06) * SR)].copy()
    y[:150] *= np.linspace(0, 1, 150)
    m = min(len(y), int(end * SR))
    y[-m:] *= np.linspace(1, 0, m) ** 2
    return np.tanh(y / abs(y).max() * 1.25) / np.tanh(1.25) * loud


def first(y, before=0.03, over=0.12):
    return y[max(0, int(np.argmax(np.abs(y) > over * abs(y).max())) - int(before * SR)):]


clean = strokes(band(clip('5-244310-A'), 120), 5, 0.3)
tar = strokes(band(clip('3-94343-A'), 120), 4, 0.32)
grit = strokes(band(clip('3-94344-A'), 120), 6, 0.36)
splash = [first(band(clip(f'3-16459{i}-A'), 150)) for i in (2, 3, 4, 5)]
cat, cross = first(clip('2-110011-A')), first(clip('4-133047-A'))
can = first(clip('1-69165-A'))
glass = first(clip('4-212698-A'))
# A kicked can: it hits the ground again and again, each time softer and sooner.
kick = np.zeros(int(1.5 * SR))
for i, (at, g, up) in enumerate(((0, 1, 1), (0.31, 0.75, 1.2), (0.56, 0.6, 1.07), (0.76, 0.45, 1.27), (0.91, 0.34, 1.12), (1.02, 0.25, 1.3), (1.11, 0.18, 1.2))):
    s = can[: int(0.2 * SR)]
    s = np.interp(np.arange(0, len(s) - 1, up), np.arange(len(s)), s) * np.exp(-np.arange(int(np.ceil((len(s) - 1) / up))) / SR / 0.05)
    j = int(at * SR)
    kick[j:j + len(s)] += s * g
sky = [first(clip('2-117615-B')), first(clip('2-117615-D')), first(clip('2-117616-A')), first(clip('2-117615-E')[int(3.2 * SR):])]
sheet = []
for name, part, loud, sec, end in (('clean', clean, 0.62, 0.34, 0.1), ('tar', tar, 0.66, 0.36, 0.1), ('grit', grit, 0.72, 0.4, 0.1), ('splash', splash, 0.8, 0.7, 0.2), ('cat', [cat, cross], 0.7, None, 0.25), ('kick', [kick], 0.8, None, 0.1), ('glass', [glass], 0.6, 0.9, 0.3), ('sky', sky, 0.85, None, 0.6)):
    print(name, 'from', len(sheet), 'count', len(part))
    sheet += [piece(s, loud, sec, end) for s in part]
y = np.zeros(round(SLOT * len(sheet) * SR))
for i, s in enumerate(sheet):
    j = round((i * SLOT + 0.02) * SR)
    y[j:j + len(s)] = s
write('strasse-dinge', y, '80k')
