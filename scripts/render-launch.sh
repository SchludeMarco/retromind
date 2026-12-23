#!/bin/sh
# Mixes the sound of "Go back in time" into one file:
# public/audio/retromind-launch.mp3 (played by lib/clockSounds.ts playLaunch).
#   0.0 s  the engine roars up while the speedometer races to 88
#          (freesound.org 585215, myeclecticself, CC0: seconds 7.85 to 10.45)
#   0.0 s  "The power of your past", whispered over it (Marco, Google Flow
#          Music), a little faster so it is over when the beam strikes
#   2.3 s  the beam strikes with the white light (= WARP_SECONDS)
#          (freesound.org 814049, qubodup, CC0)
# Usage: sh scripts/render-launch.sh <ion-cannon.wav> <maserati.wav> [out.mp3]
set -e
cd "$(dirname "$0")/.."
OUT="${3:-public/audio/retromind-launch.mp3}"
ffmpeg -loglevel error -y -i "$2" -i "$1" -i _removed_content/retromind-whisper.mp3 -filter_complex "
[0:a]atrim=7.85:10.45,asetpts=PTS-STARTPTS,aresample=44100,equalizer=f=3000:t=o:w=2:g=-5,afade=t=in:d=0.12,afade=t=out:st=2.1:d=0.5,volume=${ENGINE_DB:--1}dB[e];
[1:a]atrim=0:3,volume=${BEAM_DB:--6}dB,afade=t=out:st=0.7:d=2.3:curve=qsin,adelay=2300:all=1[b];
[2:a]atrim=0.4:4.4,asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=stereo,highpass=f=300,atempo=1.35,volume=${VOICE_DB:-5}dB[w];
[e][b][w]amix=inputs=3:normalize=0:duration=longest,volume=-1dB,alimiter=limit=0.66:level=0:attack=2:release=60[m]" \
  -map "[m]" -ar 44100 -c:a libmp3lame -b:a 128k "$OUT"
