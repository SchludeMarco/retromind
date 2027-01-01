"""The weather on the street to the corner pub (lib/streetSound.ts, lib/streetWeather.ts).

The wind is a recording Marco picked (2027-01-01: "Ich schicke dir ein entsprechendes
Geräusch"): "Subtle wind in house front, a tree hits the door …" by felix.blume,
freesound.org 640662, CC0. One half minute of it goes round and round, its strongest
gust meets one at the front door. The rain is his pick, too (2027-01-01): "Room-tone
wind rain LONG 200216_0114" by klankbeeld, freesound.org 523722, CC BY 4.0, so the name
is in the app (components/NoticeList.tsx). Cut, filtered and looped.

  python3 scripts/strasse-wetter.py WIND.wav RAIN.ogg

Writes public/audio/strasse-{wind-echt,boe,regen-echt}.mp3 and prints how strong the wind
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
RAIN_EQ = 'highpass=f=380,highpass=f=300,equalizer=f=2600:t=q:w=0.7:g=7,treble=g=11:f=4000,alimiter=limit=0.9'


def cut(start, seconds, path=sys.argv[1], eq=EQ):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-t', str(seconds), '-i', path, '-af', eq, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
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

# Rain against the windows, where it is strongest and most even. The storm's rumble goes
# (the street has its own wind), the highs the pane took away come back.
write('strasse-regen-echt', loud(ring(cut(1188.5, 26, sys.argv[2], RAIN_EQ), 24)[1], -21), '96k')
