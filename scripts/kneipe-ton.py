"""What one hears in the corner pub (lib/pubSound.ts).

Marco, 2026-12-28: "die Musik so wie in einer Kneipe früher". A waltz of our
own for accordion, an out-of-tune piano and bass, as if from the music box in
the corner, and the murmur of the guests with a glass now and then. All of it
is computed here, so nobody holds rights in it.

  python3 scripts/kneipe-ton.py public/audio
"""
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
rng = np.random.default_rng(1974)
NOTE = {n: i for i, n in enumerate(['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])}
hz = lambda n: 440 * 2 ** ((NOTE[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
BEAT = 60 / 172


def band(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)


def env(n, a, r):
    e = np.ones(n)
    a, r = min(n // 2, int(a * SR)), min(n // 2, int(r * SR))
    e[:a] = np.linspace(0, 1, a)
    e[n - r:] = np.linspace(1, 0, r)
    return e


def add(track, x, at):
    """The end of the loop rings on into its beginning."""
    i = int(at * SR) % len(track)
    k = np.arange(i, i + len(x)) % len(track)
    np.add.at(track, k, x)


def reed(f, sec):
    """Accordion: three reeds, two of them a hair off (musette), swelling with the bellows."""
    t = np.arange(int(sec * SR)) / SR
    y = 0
    for cents, g in ((0, 1), (13, 0.8), (-12, 0.7)):
        w = 2 * np.pi * f * 2 ** (cents / 1200) * t + rng.random() * 6
        for h in range(1, 15):
            if f * h < 9000:
                y = y + g * np.sin(h * w) / h ** 1.05 * (1.25 if h in (2, 3, 5) else 1)
    return y * env(len(t), 0.03, 0.05) * (0.86 + 0.14 * np.sin(np.pi * t / sec))


def string(f, sec, bright, detune=0.0):
    """A struck or plucked string; the old piano has two that no longer agree."""
    t = np.arange(int(sec * SR)) / SR
    y = 0
    for c in ((-detune, detune) if detune else (0,)):
        for h in range(1, 13):
            q = f * h * np.sqrt(1 + 0.0004 * h * h) * 2 ** (c / 1200)
            if q < 9000:
                y = y + np.sin(2 * np.pi * q * t + rng.random()) * bright ** (h - 1) * np.exp(-t * (2.4 + h * 0.9))
    return y * env(len(t), 0.003, 0.03)


CHORDS = {'F': ('F2', 'C3', ['A3', 'C4', 'F4']), 'C7': ('C3', 'G2', ['Bb3', 'C4', 'E4']), 'Bb': ('Bb2', 'F2', ['Bb3', 'D4', 'F4']),
          'G7': ('G2', 'D3', ['B3', 'D4', 'F4']), 'Dm': ('D3', 'A2', ['A3', 'D4', 'F4'])}
A = 'F F C7 C7 C7 C7 F F'
HARMONY = (A + ' F F Bb Bb F C7 F F ' + 'Bb Bb F F G7 G7 C7 C7 ' + A + ' F F Bb Bb F C7 F F').split()
# The tune: notes with their length in beats, bar by bar.
T1 = 'A4 1 C5 1 F5 1 | A5 2 F5 1 | E5 1 G5 1 E5 1 | C5 3 | Bb4 1 C5 1 E5 1 | G5 2 E5 1 | F5 1 E5 .5 F5 .5 G5 1 | A5 3 | '
T2 = 'A4 1 C5 1 F5 1 | A5 2 C6 1 | Bb5 1 A5 1 G5 1 | F5 1 D5 2 | C5 1 F5 1 A5 1 | G5 1 E5 1 G5 1 | F5 3 | F5 1 - 2 | '
T3 = 'D5 1 F5 1 Bb5 1 | Bb5 2 A5 1 | C6 1 A5 1 F5 1 | A5 3 | B4 1 D5 1 G5 1 | F5 2 D5 1 | E5 1 F5 .5 E5 .5 D5 1 | C5 1 Bb4 1 G4 1 | '
TUNE = T1 + T2 + T3 + T1 + T2


def waltz():
    n = int(len(HARMONY) * 3 * BEAT * SR)
    acc, piano, bass = np.zeros(n), np.zeros(n), np.zeros(n)
    for i, c in enumerate(HARMONY):
        lo, hi, chord = CHORDS[c]
        t = i * 3 * BEAT
        add(bass, string(hz(lo if i % 2 == 0 else hi), 0.7, 0.42), t)
        for k in (1, 2):
            at = t + k * BEAT + (0.012 if k == 1 else 0.0) + rng.normal(0, 0.005)
            for m in chord:
                add(piano, string(hz(m), 0.3, 0.55, 11) * (0.5 if k == 1 else 0.42), at)
                add(acc, reed(hz(m), 0.16) * 0.1, at)
    t, bar = 0.0, 0
    for part in [p.split() for p in TUNE.split('|') if p.strip()]:
        assert abs(sum(float(x) for x in part[1::2]) - 3) < 1e-6, part
        for name, d in zip(part[::2], part[1::2]):
            sec = float(d) * BEAT
            if name != '-':
                add(acc, reed(hz(name), sec * 0.94) * 0.42, t + rng.normal(0, 0.004))
                if bar >= 16:  # a voice below from the middle part on, and the piano joins in
                    low = [m for m in CHORDS[HARMONY[bar]][2] if hz(m) * 2 < hz(name) * 0.95]
                    if low:
                        add(acc, reed(hz(low[-1]) * 2, sec * 0.9) * 0.2, t)
                    add(piano, string(hz(name), 0.6, 0.55, 9) * 0.4, t)
            t += sec
        bar += 1
    y = acc * 0.8 + piano * 0.8 + bass * 1.5
    # Out of a wooden box at the other end of a full room, on a worn record.
    y = np.concatenate([y, y])
    y = band(y, 95, 4600) + 0.5 * band(y, 160, 420)
    room = rng.normal(0, 1, int(0.5 * SR)) * np.exp(-np.arange(int(0.5 * SR)) / SR * 11)
    y = y + 0.05 * band(fftconvolve(y, room)[:len(y)], 200, 3000)
    y = y[n:]
    y = np.tanh(y / np.abs(y).max() * 1.6)
    crackle = np.zeros(n)
    k = rng.integers(0, n, 420)
    crackle[k] = rng.normal(0, 1, len(k)) * rng.random(len(k)) ** 3
    return y * 0.8 + band(crackle, 900, 6000) * 0.5 + band(rng.normal(0, 1, n), 400, 5000) * 0.006


def murmur(sec=24.0):
    """Voices one cannot make out: a hum with vowels, in the rhythm of talking."""
    n = int(sec * SR)
    out = np.zeros(n)
    vowels = [(700, 1150), (420, 1900), (320, 850), (520, 1000), (300, 2100), (620, 1500)]
    for v in range(26):
        t, base, loud = 0.0, rng.choice([rng.uniform(88, 130), rng.uniform(165, 215)], p=[0.68, 0.32]), rng.uniform(0.4, 1)
        off = rng.random() * sec
        while t < sec - 0.6:
            if rng.random() < 0.13:
                t += rng.uniform(0.4, 2.2)  # takes a sip
                continue
            d = rng.uniform(0.11, 0.26)
            m = int(d * SR)
            f = base * (1 + 0.16 * np.sin(t * 1.9 + v)) * np.linspace(rng.uniform(1, 1.1), rng.uniform(0.86, 1), m)
            ph = np.cumsum(f) / SR
            src = 2 * (ph % 1) - 1 + rng.normal(0, 0.12, m)
            f1, f2 = vowels[rng.integers(6)]
            y = band(src, f1 * 0.8, f1 * 1.25, 1) + 0.5 * band(src, f2 * 0.85, f2 * 1.18, 1)
            add(out, y * np.hanning(m) * loud, t + off)
            t += d * rng.uniform(0.7, 1.05)
    out = np.concatenate([out, out])
    room = rng.normal(0, 1, int(0.7 * SR)) * np.exp(-np.arange(int(0.7 * SR)) / SR * 8)
    out = (out + 0.09 * fftconvolve(out, room)[:len(out)])
    out = band(out, 130, 2100)[n:]
    out = out / np.abs(out).max() * 0.6
    for _ in range(7):  # glasses
        at, f = rng.random() * sec, rng.uniform(2100, 3300)
        for k in range(int(rng.integers(1, 3))):
            t = np.arange(int(0.5 * SR)) / SR
            y = sum(np.sin(2 * np.pi * f * q * t) * np.exp(-t * (13 + 9 * i)) / (1 + i) for i, q in enumerate((1, 1.51, 2.76)))
            add(out, y * 0.055, at + k * 0.09)
    return out


def save(y, path):
    """With a quarter second of its end before it and of its start after it, for a seamless loop."""
    y = y / np.abs(y).max() * 0.85
    q = SR // 4
    y = np.concatenate([y[-q:], y, y[:q]])
    raw = '/tmp/kneipe.wav'
    with wave.open(raw, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((y * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-b:a', '72k', str(path)], check=True)
    print(path.name, 'loop seconds', (len(y) - 2 * q) / SR, 'bytes', path.stat().st_size)


out = Path(sys.argv[1])
save(waltz(), out / 'kneipe-walzer.mp3')
save(murmur(), out / 'kneipe-gemurmel.mp3')
