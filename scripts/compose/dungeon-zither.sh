#!/usr/bin/env bash
# Composes the Dungeon's zither Phrases from single strings of a kankles, a
# Lithuanian zither, in audio-src/_layers/kankles (see the zither-*.webm
# entries in src/data/credits.json for their sources). Run from the repo root,
# then `pnpm prepare-audio wizard-in-a-dungeon`.
set -euo pipefail
L=audio-src/_layers/kankles
OUT=audio-src/wizard-in-a-dungeon

# phrase NAME NOTE...: plucks each NOTE, given as string:semitones:ms:volume.
# A string is retuned by playing it faster or slower, so keep shifts small.
phrase() {
  local name=$1 inputs=() chains="" mix="" i=0
  local note string shift at volume rate
  shift
  for note in "$@"; do
    IFS=: read -r string shift at volume <<<"$note"
    rate=$(awk "BEGIN { printf \"%.0f\", 48000 * 2 ^ ($shift / 12) }")
    inputs+=(-i "$L/$string.ogg")
    chains+="[$i]aresample=48000,asetrate=$rate,aresample=48000,volume=$volume,adelay=$at:all=1[n$i];"
    mix+="[n$i]"
    i=$((i + 1))
  done
  ffmpeg -hide_banner -loglevel error -y "${inputs[@]}" -filter_complex \
    "$chains${mix}amix=inputs=$i:normalize=0:duration=longest,volume=0.6" \
    -ac 2 -ar 48000 "$OUT/$name.wav"
}

# E5 D5 B4 A4, falling to rest.
phrase zither-1 e5:0:0:1 c5:2:1150:0.8 c5:-1:2200:0.85 c5:-3:3450:0.95
