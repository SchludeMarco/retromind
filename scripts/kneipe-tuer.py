"""The door of the corner pub (lib/pubSound.ts). Marco, 2026-12-30: "beim
Betreten der Kneipe sollte die Türe knarzen … das geht irgendwie lautlos". He
picked the recording on freesound.org himself; its author has to be named
(components/NoticeList.tsx), and it is free only while RetroMind earns nothing:

  367157  Old wooden shed door, jittels, CC BY-NC 3.0

  python3 scripts/kneipe-tuer.py DOOR.wav public/audio

kneipe-tuer.mp3: going in (from 0 s) and going out (from OUT s). The moments fit
the walk in components/StubeHub.tsx. Only the two steps are computed.
"""
import subprocess
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
OUT = 4.4  # as in lib/pubSound.ts
rng = np.random.default_rng(1985)
sheet = np.zeros(int(6.6 * SR))
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-af', 'highpass=f=90,equalizer=f=2200:t=q:w=0.8:g=3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
door = np.frombuffer(raw, np.float32).astype(float)


def put(at, s, loud):
    i = int(at * SR)
    sheet[i:i + len(s)] += s / abs(s).max() * loud


def piece(at, t0, t1, loud, up=.03, down=.12):
    """A stretch of the recording, equally loud whatever it was, faded at both ends."""
    s = door[int(t0 * SR):int(t1 * SR)].copy()
    n, m = int(up * SR), int(down * SR)
    s[:n] *= np.linspace(0, 1, n)
    s[-m:] *= np.linspace(1, 0, m)
    put(at, s, loud)


def knock(at, t0, t1, loud):
    """The loudest moment between t0 and t1 falls on `at`."""
    peak = t0 + abs(door[int(t0 * SR):int(t1 * SR)]).argmax() / SR
    piece(at - .05, peak - .05, peak + .45, loud, .02, .25)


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


STEP = [(105, .05, 1), (190, .03, .7)]
# In: the latch, a squeak, the long creak, two steps over the boards, and it falls shut behind.
knock(.34, .5, 1.0, .6)
piece(.42, 21.85, 22.65, .7)
piece(.95, 15.45, 17.15, .9, .2, .3)
put(2.10, thump(STEP, .3, 900), .45)
put(2.55, thump(STEP, .3, 700), .5)
piece(2.62, 8.5, 8.92, .4)
knock(3.05, 9.9, 10.4, .98)
# Out: shorter, and shut again as the picture of it shuts (1.1 s after the tap).
piece(OUT + .06, 29.3, 29.95, .75)
piece(OUT + .45, 16.6, 17.2, .7, .15, .15)
knock(OUT + 1.09, 9.9, 10.4, .98)

# A small room round it, and nothing a phone's speaker cannot carry.
n = int(.28 * SR)
room = rng.normal(size=n) * np.exp(-np.arange(n) / SR / .06)
room /= np.sqrt((room**2).sum())
y = sheet + .12 * fftconvolve(sheet, room)[:len(sheet)]
y = sosfilt(butter(2, 70, 'highpass', fs=SR, output='sos'), y)
y[int((OUT - .3) * SR):int((OUT - .02) * SR)] = 0
y = np.tanh(y * 1.5) / np.tanh(1.5) * .85
for a, b in [(.4, 2.4), (3.0, 3.4), (OUT, OUT + 1), (OUT + 1.05, OUT + 1.4)]:
    s = y[int(a * SR):int(b * SR)]
    print(a, b, 'peak', round(abs(s).max(), 2), 'rms', round(np.sqrt((s**2).mean()), 3))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '80k', f'{sys.argv[2]}/kneipe-tuer.mp3'], input=y.astype(np.float32).tobytes(), check=True)
