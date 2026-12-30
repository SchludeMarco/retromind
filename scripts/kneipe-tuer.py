"""The door of the corner pub (lib/pubSound.ts), computed: Marco, 2026-12-30:
"beim Betreten der Kneipe sollte die Türe knarzen … das geht irgendwie lautlos".

  python3 scripts/kneipe-tuer.py public/audio

kneipe-tuer.mp3: going in (from 0 s) and going out (from OUT s). A hinge creaks
because it sticks and slips: a train of small knocks, faster and slower, that
makes the wood ring. The moments fit the walk in components/StubeHub.tsx.
"""
import subprocess
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR = 44100
OUT = 4.4  # as in lib/pubSound.ts
rng = np.random.default_rng(1985)
sheet = np.zeros(int(6.6 * SR))


def ring(x, modes):
    """The wood (or brass) rings at its own pitches: (Hz, how long in s, how loud)."""
    y = np.zeros_like(x)
    for f, tau, g in modes:
        r = np.exp(-1 / (tau * SR))
        w = 2 * np.pi * f / SR
        y += g * lfilter([np.sin(w)], [1, -2 * r * np.cos(w), r * r], x)
    return y


def put(at, s, loud):
    i = int(at * SR)
    sheet[i:i + len(s)] += s / abs(s).max() * loud


DOOR = [(170, .02, .8), (290, .016, 1), (470, .012, 1), (760, .010, .9), (1180, .007, .8), (1750, .005, .6), (2600, .003, .4)]


HINGE = [(640, .006, .7), (1150, .006, 1), (1900, .005, .9), (2900, .004, .6)]


def creak(seconds, rates, loud_at, seed, modes=DOOR, rough=.07):
    """rates, loud_at: values spread evenly over the time."""
    r = np.random.default_rng(seed)
    n = int(seconds * SR)
    at = lambda v, t: np.interp(t / seconds, np.linspace(0, 1, len(v)), v)
    x = np.zeros(n + SR // 4)
    t = 0.0
    while t < seconds:
        x[int(t * SR)] += at(loud_at, t) * r.uniform(.55, 1)
        # Now and then it sticks for longer and gives way with a crack.
        stuck = r.random() < (.05 if rough > .05 else .002)
        t += (r.uniform(2, 3.5) if stuck else r.normal(1, rough)) / at(rates, t)
    return ring(x, modes)


def thump(freqs, length, bright):
    n = int(length * SR)
    t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) * g for f, d, g in freqs)
    b = sosfilt(butter(2, bright, fs=SR, output='sos'), rng.normal(size=n)) * np.exp(-t / .018)
    return s + b / abs(b).max() * .7


def click():
    x = np.zeros(SR // 5)
    x[0], x[900] = 1, .6
    return ring(x, [(900, .006, 1), (2100, .008, .8), (3300, .006, .6), (380, .01, .8)])


SHUT = [(82, .11, 1), (134, .07, .8), (231, .04, .6)]
STEP = [(105, .05, 1), (190, .03, .7)]
# In: the handle, the latch, the long creak, two steps over the boards, and it falls shut behind.
put(.10, creak(.22, [160, 240], [.6, 1, .5], 3), .22)
put(.34, click(), .6)
put(.42, creak(1.15, [26, 60, 105, 88, 120, 52], [.5, 1, .85, 1, .9, .5], 11), .85)
put(1.62, creak(.75, [70, 135, 95, 34], [.6, 1, .8, .5], 24), .62)
# Over it the squeal of dry iron, gliding up and down.
squeal = lambda seconds, rates, loud_at, seed: creak(seconds, rates, loud_at, seed, HINGE, .012)
put(.70, squeal(.80, [310, 390, 560, 640, 590, 430], [0, .5, 1, .8, 1, 0], 5), .42)
put(1.70, squeal(.60, [420, 610, 720, 500, 360], [0, 1, .7, .9, 0], 6), .34)
put(2.10, thump(STEP, .3, 900), .5)
put(2.55, thump(STEP, .3, 700), .55)
put(2.62, creak(.42, [90, 60, 130], [.4, .8, 1], 37), .4)
put(3.05, thump(SHUT, .6, 1500), .95)
put(3.12, click(), .35)
# Out: shorter, and shut again as the picture of it shuts (1.1 s after the tap).
put(OUT + .02, click(), .45)
put(OUT + .10, creak(.85, [40, 95, 120, 60], [.6, 1, 1, .6], 52), .75)
put(OUT + .28, squeal(.60, [380, 560, 690, 520], [0, 1, .8, 0], 7), .38)
put(OUT + 1.09, thump(SHUT, .6, 1500), .95)
put(OUT + 1.16, click(), .35)

# A small room round it, and nothing a phone's speaker cannot carry.
n = int(.28 * SR)
room = rng.normal(size=n) * np.exp(-np.arange(n) / SR / .06)
room /= np.sqrt((room**2).sum())
y = sheet + .22 * fftconvolve(sheet, room)[:len(sheet)]
y = sosfilt(butter(2, 70, 'highpass', fs=SR, output='sos'), y)
y[int((OUT - .3) * SR):int((OUT - .02) * SR)] = 0
y = np.tanh(y * 1.5) / np.tanh(1.5) * .85
for a, b in [(.4, 2.4), (3.0, 3.4), (OUT, OUT + 1), (OUT + 1.05, OUT + 1.4)]:
    s = y[int(a * SR):int(b * SR)]
    print(a, b, 'peak', round(abs(s).max(), 2), 'rms', round(np.sqrt((s**2).mean()), 3))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', f'{sys.argv[1]}/kneipe-tuer.mp3'], input=y.astype(np.float32).tobytes(), check=True)
