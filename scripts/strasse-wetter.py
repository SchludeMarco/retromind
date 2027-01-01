"""The weather on the street to the corner pub (lib/streetSound.ts, lib/streetWeather.ts).

The wind is a recording Marco picked (2027-01-01: "Ich schicke dir ein entsprechendes
Geräusch"): "Subtle wind in house front, a tree hits the door …" by felix.blume,
freesound.org 640662, CC0. One half minute of it goes round and round, its strongest
gust meets one at the front door. The rain is computed.

  python3 scripts/strasse-wetter.py RECORDING.wav

Writes public/audio/strasse-{wind-echt,boe,regen}.mp3 and prints how strong the wind
is every quarter of a second, 0 … 9 (WIND in lib/streetWeather.ts).
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100
AUDIO = Path(__file__).resolve().parent.parent / 'public/audio'
# Phones play nothing down there, and the body of the wind is what they can play.
EQ = 'highpass=f=85,equalizer=f=320:t=q:w=0.8:g=3,equalizer=f=1100:t=q:w=0.7:g=6,lowpass=f=9500'


def cut(start, seconds):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(seconds), '-i', sys.argv[1], '-af', EQ, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def write(name, a, rate='80k'):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, str(AUDIO / f'{name}.mp3')], input=a.astype(np.float32).tobytes(), check=True)
    print(name, f'{len(a) / SR:.2f} s', f'rms {20 * np.log10(np.sqrt((a ** 2).mean())):.1f} dB', f'peak {np.abs(a).max():.2f}')


def ring(a, seconds, lead=0.25):
    """Its end fades into its beginning; a quarter of a second more at both ends."""
    n = seconds * SR
    over = len(a) - n
    t = np.linspace(0, np.pi / 2, over)[:, None]
    loop = a[:n].copy()
    loop[:over] = a[:over] * np.sin(t) + a[n:] * np.cos(t)
    q = int(lead * SR)
    return loop, np.concatenate([loop[-q:], loop, loop[:q]])


def loud(a, db, top=0.9):
    a = a * 10 ** (db / 20) / np.sqrt((a ** 2).mean())
    return np.tanh(a / top) * top


loop, whole = ring(cut(57, 32), 30)
write('strasse-wind-echt', loud(whole, -19))
step = SR // 4
e = np.sqrt((loop[: 120 * step].reshape(120, -1) ** 2).mean(1))
e = np.convolve(np.concatenate([e[-2:], e, e[:2]]), [0.1, 0.2, 0.4, 0.2, 0.1], 'valid')
e = np.log(e)
e = (e - e.min()) / (e.max() - e.min())
print('WIND', ''.join(str(round(v * 9)) for v in e))

gust = cut(176.2, 8)
t = np.arange(len(gust))[:, None] / SR
write('strasse-boe', loud(gust, -13) * np.clip(t / 0.25, 0, 1) * np.clip((8 - t) / 3, 0, 1), '96k')

# Rain: a hiss, and drops on slabs and tin over it.
rng = np.random.default_rng(5)
n = 14 * SR
f = np.fft.rfftfreq(n, 1 / SR)
shape = np.where(f > 250, (np.maximum(f, 250) / 1400) ** -0.55, 0) * np.exp(-((f / 9000) ** 2))
hiss = np.stack([np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) * shape, n) for _ in range(2)], 1)
hiss *= 0.06 / hiss.std()
for _ in range(1500):
    i, ln = rng.integers(0, n - 4000), int(rng.uniform(0.006, 0.03) * SR)
    q = np.arange(ln) / SR
    fr = rng.uniform(900, 4200)
    d = np.sin(2 * np.pi * (fr * q + fr * 6 * q * q)) * np.exp(-q * rng.uniform(150, 420)) * 0.22 * rng.random() ** 2.5
    side = rng.uniform(0.2, 0.8)
    hiss[i:i + ln] += d[:, None] * [1 - side, side]
write('strasse-regen', loud(ring(hiss, 12)[1], -21), '80k')
