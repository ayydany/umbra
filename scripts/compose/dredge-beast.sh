#!/usr/bin/env bash
# Composes the Dredge's "It rises" crescendo (~28 s) from the raw layers in
# audio-src/_layers/beast (see the beast.webm entries in src/data/credits.json
# for their sources). Run from the repo root, then `pnpm prepare-audio --force
# lovecraftian-dredge`.
set -euo pipefail
L=audio-src/_layers/beast
OUT=audio-src/lovecraftian-dredge/beast.wav
# pitch(rate): resample to 48k, then play at `rate` speed (lower = deeper, slower)
p() { echo "aresample=48000,asetrate=$((48000*$1/100)),aresample=48000"; }
ffmpeg -hide_banner -loglevel error -y \
  -i $L/rumble.ogg -i $L/churn.ogg -i $L/strain.ogg -i $L/roar-1.ogg -i $L/roar-2.ogg -i $L/splash.ogg \
  -filter_complex "
  [0]$(p 80),lowpass=f=260,atrim=0:28,volume=-3dB,afade=in:d=16:curve=tri,afade=out:st=22:d=6[rumble];
  [1]aresample=48000,atrim=0:20,volume=12dB,afade=in:d=11:curve=tri,afade=out:st=15:d=5,adelay=5000:all=1[churn];
  [2]$(p 75),atrim=0:15,afade=in:d=10:curve=tri,afade=out:st=12:d=3,adelay=4000:all=1[strain];
  [3]$(p 70),atrim=0:11,afade=out:st=8:d=3,adelay=16000:all=1[roar1];
  [4]$(p 55),atrim=0:9,volume=2dB,afade=out:st=6:d=3,adelay=16800:all=1[roar2];
  [5]asplit[s1][s2];
  [s1]$(p 70),volume=4dB,adelay=17600:all=1[splash1];
  [s2]$(p 50),volume=1dB,adelay=18500:all=1[splash2];
  [rumble][churn][strain][roar1][roar2][splash1][splash2]amix=inputs=7:normalize=0:duration=longest,
  atrim=0:28,afade=out:st=24:d=4,alimiter=limit=0.9:level=disabled" \
  -ac 2 -ar 48000 "$OUT"
