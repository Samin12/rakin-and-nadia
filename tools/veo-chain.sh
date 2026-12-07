#!/bin/bash
set -u
cd "$(dirname "$0")/.."
FROM=${1:-0}
MODEL=${VMODEL:-veo3_1_lite}
OUT=media/veo
mkdir -p "$OUT"

PROMPTS="tools/prompts/leg-0.txt tools/prompts/leg-1.txt tools/prompts/leg-2.txt"
ENDS="media/frames/02-ballroom.jpg media/frames/03-sweetheart.jpg media/frames/04-cake-lounge.jpg"

nth() { echo "$2" | tr ' ' '\n' | sed -n "$(( $1 + 1 ))p"; }

for i in 0 1 2; do
  [ "$i" -lt "$FROM" ] && continue
  if [ "$i" -eq 0 ]; then
    START=media/frames/01-archway.jpg
  else
    START="$OUT/leg-$((i-1))-last.png"
  fi
  END=$(nth $i "$ENDS")
  PROMPT=$(nth $i "$PROMPTS")
  [ -f "$START" ] || { echo "leg $i: missing start frame $START"; exit 1; }
  [ -f "$END" ] || { echo "leg $i: missing end frame $END"; exit 1; }

  for attempt in 1 2 3; do
    echo "[$(date +%T)] leg $i attempt $attempt (start=$START end=$END)"
    higgsfield generate create "$MODEL" \
      --prompt "$(cat "$PROMPT")" \
      --start-image "$START" \
      --end-image "$END" \
      --aspect_ratio 16:9 --duration 8 --wait --wait-timeout 20m --json \
      > "$OUT/leg-$i.json" 2> "$OUT/leg-$i.err"
    URL=$(python3 -I -c '
import re, sys
t = open(sys.argv[1]).read()
m = re.findall(r"https://[^\"\s]+\.mp4[^\"\s]*", t)
print(m[0] if m else "")' "$OUT/leg-$i.json")
    if [ -n "$URL" ]; then
      curl -sfL "$URL" -o "$OUT/leg-$i.mp4" && break
    fi
    echo "leg $i attempt $attempt failed:"
    tail -c 600 "$OUT/leg-$i.err"
    tail -c 600 "$OUT/leg-$i.json"
    echo
  done
  [ -s "$OUT/leg-$i.mp4" ] || { echo "leg $i: no clip after 3 attempts"; exit 2; }
  ffmpeg -loglevel error -y -sseof -0.08 -i "$OUT/leg-$i.mp4" -frames:v 1 "$OUT/leg-$i-last.png"
  echo "[$(date +%T)] leg $i done: $(ffprobe -v error -show_entries stream=width,height,duration -of csv=p=0 "$OUT/leg-$i.mp4" | head -1)"
done
echo "=== VEO CHAIN COMPLETE ==="
