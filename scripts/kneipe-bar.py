"""Real sounds for the corner pub (lib/pubSound.ts), from two recordings Marco
picked on freesound.org on 2026-12-28 ("ganz normale Geräusche und was eben in
der Bar so passiert"). Both ask for their authors to be named (shown at the
bottom of the notice in the pub, components/NoticeList.tsx):

  636042  Colombian Pub Coffee Bar, USBMED_Ambiences_Sound_Library, CC BY 4.0
  179438  SFX Cheers, Bottle Clank, HDM2013, CC BY 3.0

  python3 scripts/kneipe-bar.py BAR.wav CHEERS.wav public/audio

kneipe-bar.mp3: a loop of 32 s from the two stretches without music playing in
that bar. kneipe-prost.mp3: eleven clinks, one every SLOT seconds.
"""
import subprocess
import sys

import numpy as np

SR = 44100
LEAD = 0.25  # as in lib/pubSound.ts
SLOT = 2.4
CLINKS = [(1.32, 1.7), (6.66, 7.1), (26.8, 27.8), (29.96, 31.2), (36.34, 38.0), (39.12, 40.8),
          (4.02, 5.0), (9.3, 10.6), (11.95, 13.5), (18.44, 20.4), (21.85, 24.0)]  # the last five with voices


def read(path, af):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', af, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def write(path, a, rate):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', rate, path], input=a.astype(np.float32).tobytes(), check=True)


bar, cheers, out = sys.argv[1:4]
# Four channels all round (ambiX: W, Y, Z, X) become left and right. The hum and
# what is left of the music below go, single loud knocks are held back.
a = read(bar, 'pan=stereo|c0=0.8*c0+0.5*c1|c1=0.8*c0-0.5*c1,highpass=f=190:p=2,highpass=f=190:p=2,'
              # Voices and dishes come forward, so a phone's small speaker carries them.
              'equalizer=f=1800:t=q:w=0.7:g=5,equalizer=f=4000:t=q:w=0.9:g=4,'
              'acompressor=threshold=-34dB:ratio=4:attack=6:release=220:makeup=6')
cut = lambda t0, t1: a[int(t0 * SR):int(t1 * SR)]
one, two = cut(21.0, 39.4), cut(141.8, 159.4)
one, two = (s / np.sqrt((s**2).mean()) for s in (one, two))
f = 2 * SR
up = np.sin(np.linspace(0, np.pi / 2, f))[:, None]
loop = np.concatenate([two[-f:] * up[::-1] + one[:f] * up, one[f:-f], one[-f:] * up[::-1] + two[:f] * up, two[f:-f]])
loop *= 0.13
loop = np.tanh(loop / 0.8) * 0.8
k = int(LEAD * SR)
write(f'{out}/kneipe-bar.mp3', np.concatenate([loop[-k:], loop, loop[:k]]), '96k')
print('loop', len(loop) / SR, 'peak', abs(loop).max())

c = read(cheers, 'highpass=f=90')
sheet = np.zeros((int(SLOT * len(CLINKS) * SR), 2), np.float32)
for i, (t0, t1) in enumerate(CLINKS):
    s = c[int((t0 - 0.05) * SR):int((t1 + 0.12) * SR)].copy()
    s[:400] *= np.linspace(0, 1, 400)[:, None]
    n = min(len(s), int(0.25 * SR))
    s[-n:] *= np.linspace(1, 0, n)[:, None] ** 2
    at = int((i * SLOT + 0.05) * SR)
    sheet[at:at + len(s)] = s / abs(s).max() * 0.7
write(f'{out}/kneipe-prost.mp3', sheet, '96k')
