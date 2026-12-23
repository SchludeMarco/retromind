#!/bin/sh
# Mixes the sound of the key on the start screen into one file:
# public/audio/retromind-key.mp3 (played by lib/clockSounds.ts turnKey).
#   0.0 s  the starter cranks and the engine catches (the Golf of
#          public/audio/retromind-ignition.mp3, seconds 0 to 1.6)
#   1.4 s  the engine roars up (= KEY_ROAR_MS; freesound.org 585215,
#          myeclecticself, CC0: seconds 8.0 to 10.7)
#   3.4 s  it fades while the garage door opens (= KEY_MS)
# Usage: sh scripts/render-key.sh <maserati.wav>
set -e
cd "$(dirname "$0")/.."
ffmpeg -loglevel error -y -i public/audio/retromind-ignition.mp3 -i "$1" -filter_complex "
[0:a]atrim=0:1.6,aformat=channel_layouts=stereo,afade=t=out:st=1.35:d=0.25,volume=-1dB[s];
[1:a]atrim=8.0:10.7,asetpts=PTS-STARTPTS,aresample=44100,afade=t=in:d=0.1,afade=t=out:st=1.9:d=0.8,volume=1dB,adelay=1400:all=1[r];
[s][r]amix=inputs=2:normalize=0:duration=longest,volume=-1dB,alimiter=limit=0.66:level=0:attack=2:release=60[m]" \
  -map "[m]" -ar 44100 -c:a libmp3lame -b:a 128k public/audio/retromind-key.mp3
