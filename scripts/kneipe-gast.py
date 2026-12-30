"""What the regulars of the corner pub let out (lib/pubSound.ts), from two
recordings Marco picked on freesound.org on 2026-12-30, both CC0:

  250087  burps.wav, squashy555
  718391  cracking open beer can, Lauerviolence

  python3 scripts/kneipe-gast.py BURPS.wav CAN.wav public/audio

kneipe-gast.mp3: seven burps and then the can, one every SLOT seconds.
"""
import subprocess
import sys

import numpy as np

SR = 44100
SLOT = 1.75  # as in lib/pubSound.ts
BURPS = [(0.44, 1.54), (1.76, 2.95), (3.70, 4.43), (4.78, 6.35), (6.73, 8.19), (8.45, 9.30), (9.71, 10.30)]


def read(path, af):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', af, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


burps, can, out = sys.argv[1:4]
# The middle comes forward, so a phone's small speaker carries the burps.
b = read(burps, 'highpass=f=80,equalizer=f=900:t=q:w=0.8:g=4')
c = read(can, 'highpass=f=120')
pieces = [b[int((t0 - 0.03) * SR):int((t1 + 0.06) * SR)] for t0, t1 in BURPS] + [c[:int(1.65 * SR)]]
sheet = np.zeros(int(SLOT * len(pieces) * SR), np.float32)
for i, s in enumerate(pieces):
    s = s.copy()
    s[:200] *= np.linspace(0, 1, 200)
    n = int((0.08 if i < len(BURPS) else 0.6) * SR)
    s[-n:] *= np.linspace(1, 0, n) ** 2
    if i < len(BURPS):  # equally loud, whatever the recording did
        s = np.tanh(s / np.sqrt((s**2).mean()) * 0.17 / 0.75) * 0.75
    else:
        s = s / abs(s).max() * 0.75
    at = int((i * SLOT + 0.03) * SR)
    sheet[at:at + len(s)] = s
    print(i, round(len(s) / SR, 2), 'peak', round(float(abs(s).max()), 2), 'rms', round(float(np.sqrt((s**2).mean())), 3))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', f'{out}/kneipe-gast.mp3'], input=sheet.tobytes(), check=True)
