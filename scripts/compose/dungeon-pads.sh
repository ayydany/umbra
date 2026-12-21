#!/usr/bin/env bash
# Composes three more pad Phrases for the Dungeon out of its first, pad-1.ogg
# (see the pad-*.webm entries in src/data/credits.json for its source). Run
# from the repo root, then `pnpm prepare-audio wizard-in-a-dungeon`.
set -euo pipefail
DIR=audio-src/wizard-in-a-dungeon
R=aresample=48000

# compose NAME FILTERS: runs pad-1 through FILTERS.
compose() {
  ffmpeg -hide_banner -loglevel error -y -i "$DIR/pad-1.ogg" \
    -filter_complex "$2" -ac 2 -ar 48000 "$DIR/$1.wav"
}

# An octave down at half speed: long and dark.
compose pad-2 "$R,atrim=0:14,asetrate=24000,$R,afade=t=in:d=7,afade=t=out:st=19:d=9"

# Backwards, so it swells the wrong way round.
compose pad-3 "$R,areverse,afade=t=in:d=5,afade=t=out:st=10:d=6"

# A fourth down. It skips the seconds with a B, which would land on an F sharp,
# outside A minor.
compose pad-4 "[0]$R,asplit[a][b];
  [a]atrim=0:4.5[x];
  [b]atrim=9.8:13,asetpts=PTS-STARTPTS[y];
  [x][y]acrossfade=d=1:c1=qsin:c2=qsin,
  asetrate=35959,$R,afade=t=in:d=3,afade=t=out:st=4.9:d=4"
