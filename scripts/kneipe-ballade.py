"""The soul ballad from the music box of the corner pub (lib/pubSound.ts).

Marco, 2026-12-28: "Bessere Musik für die Kneipe". Soul Ballad Loop by
SergeQuadrado, freesound.org 817423, CC BY-NC 4.0: the author has to be named
(at the bottom of the notice, components/NoticeList.tsx), and it may only stay
as long as RetroMind earns no money. It is made as a loop; here it only gets
the edges lib/pubSound.ts wants, and prints the length it has to know.

  python3 scripts/kneipe-ballade.py BALLAD.wav public/audio/kneipe-ballade.mp3
"""
import subprocess
import sys

import numpy as np

SR, LEAD = 44100, 0.25  # LEAD as in lib/pubSound.ts
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.float32).reshape(-1, 2) * 0.88
k = int(LEAD * SR)
print('seconds', len(a) / SR)
a = np.concatenate([a[-k:], a, a[:k]])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', sys.argv[2]], input=a.astype(np.float32).tobytes(), check=True)
