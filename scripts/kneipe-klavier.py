"""The piano from the music box of the corner pub (lib/pubSound.ts).

Marco, 2026-12-28: "eine neue Musik für die Bar, die, denke ich mal, viel
besser passt wie das künstliche Getue". Jazz Piano Bar Relax Mood by szegvari,
freesound.org 622423, CC0. The piece is one phrase of 36 s played twice, 72 s
exactly, so its end leads straight back into its beginning.

  python3 scripts/kneipe-klavier.py PIANO.wav public/audio/kneipe-klavier.mp3
"""
import subprocess
import sys

import numpy as np

SR, LEAD, SECONDS = 44100, 0.25, 72  # LEAD as in lib/pubSound.ts
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.float32).reshape(-1, 2)[:SECONDS * SR].copy()
f = int(0.02 * SR)
a[-f:] *= np.linspace(1, 0, f)[:, None]
a *= 0.84
k = int(LEAD * SR)
a = np.concatenate([a[-k:], a, a[:k]])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '112k', sys.argv[2]], input=a.astype(np.float32).tobytes(), check=True)
