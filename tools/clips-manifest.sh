#!/bin/bash
# Writes public/assets/vid/veo/clips.json from what is actually on disk.
# The page reads this before mounting the scroll world, so it never requests a
# video that doesn't exist (no 404s in the console while Veo is still rendering).
set -eu
cd "$(dirname "$0")/.."
V=public/assets/vid/veo
S=public/assets/stills/veo
mkdir -p "$V"
legs=true
for i in 0 1 2; do
  for f in "$V/leg-$i.mp4" "$V/leg-$i-m.mp4" "$S/leg-$i-first.jpg"; do
    [ -s "$f" ] || legs=false
  done
done
postcard=false
[ -s "$V/postcard-loop.mp4" ] && postcard=true
printf '{ "legs": %s, "postcard": %s }\n' "$legs" "$postcard" > "$V/clips.json"
echo "clips.json -> $(cat "$V/clips.json")"
