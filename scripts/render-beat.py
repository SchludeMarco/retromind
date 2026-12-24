#!/usr/bin/env python3
"""Cuts the beat of the landing (lib/landingBeat.ts) out of Marco's song
"Iron House" (made with Google Flow Music, 2026-12-24) into
public/audio/retromind-beat.mp3. The song runs at 125 bpm, a beat is 0.48 s:
  0.24 s   LOOP: 32 beats of the first part (from 0:21.2), its end faded into
           its start, with 0.24 s of the loop's other end before and after it,
           so the silence MP3 adds at the edges is never heard
  15.84 s  DROP: 40 beats from where the chorus sets in (1:01.3)
Usage: python3 scripts/render-beat.py <iron-house.mp3>   (numpy and ffmpeg)
"""
import os
import subprocess
import sys
import numpy as np

SR, BEAT, PAD, LEAD = 44100, 0.48, 0.24, 0.01
LOOP_AT, LOOP_BEATS = 21.224 - LEAD, 32
DROP_AT, DROP_BEATS = 61.304 - LEAD, 40
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], check=True, capture_output=True).stdout
song = np.frombuffer(raw, np.float32).reshape(-1, 2)
n = lambda s: round(s * SR)
cut = lambda at, long: song[n(at):n(at) + n(long)].copy()

long = LOOP_BEATS * BEAT
loop = cut(LOOP_AT, long)
# The last moment of the loop glides into what comes before its first beat.
f = n(0.05)
k = np.linspace(0, 1, f)[:, None]
loop[-f:] = loop[-f:] * np.sqrt(1 - k) + song[n(LOOP_AT) - f:n(LOOP_AT)] * np.sqrt(k)
drop = cut(DROP_AT, DROP_BEATS * BEAT + 0.3)
drop[:n(0.004)] *= np.linspace(0, 1, n(0.004))[:, None]
pad = n(PAD)
mix = np.concatenate([loop[-pad:], loop, loop[:pad], drop])
# About 2.5 dB louder, to sit level with the jingle; what sticks out is rounded off.
mix = mix * 1.35
over = np.abs(mix) > 0.7
mix[over] = np.sign(mix[over]) * (0.7 + 0.28 * np.tanh((np.abs(mix[over]) - 0.7) / 0.28))
out = os.path.join(os.path.dirname(__file__), '..', 'public', 'audio', 'retromind-beat.mp3')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '112k', out], input=(mix * 32767).astype('<i2').tobytes(), check=True)
print(f'loop {long:.2f} s, drop at {2 * PAD + long:.2f} s, whole {len(mix) / SR:.2f} s, {os.path.getsize(out) // 1024} KB')
