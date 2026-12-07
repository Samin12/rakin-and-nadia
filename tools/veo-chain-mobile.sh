#!/bin/bash
set -u
cd "$(dirname "$0")/.."
FROM=${1:-0}
MODEL=${VMODEL:-veo3_1_lite}
OUT=media/veo-mobile
mkdir -p "$OUT"

PROMPTS="tools/prompts/leg-0.txt tools/prompts/leg-1.txt tools/prompts/leg-2.txt"
ENDS="media/frames-mobile/02-ballroom-m.jpg media/frames-mobile/03-sweetheart-m.jpg media/frames-mobile/04-cake-lounge-m.jpg"

nth() { echo "$2" | tr ' ' '\n' | sed -n "$(( $1 + 1 ))p"; }

for i in 0 1 2; do
  [ "$i" -lt "$FROM" ] && continue
  if [ "$i" -eq 0 ]; then
    START=media/frames-mobile/01-archway-m.jpg
  else
    START="$OUT/leg-$((i-1))-last.png"
  fi
  END=$(nth $i "$ENDS")
  PROMPT=$(nth $i "$PROMPTS")
  [ -f "$START" ] || { echo "mobile leg $i: missing start frame $START"; exit 1; }
  [ -f "$END" ] || { echo "mobile leg $i: missing end frame $END"; exit 1; }

  for attempt in 1 2 3; do
    echo "[$(date +%T)] mobile leg $i attempt $attempt (start=$START end=$END)"
    higgsfield generate create "$MODEL" \
      --prompt "$(cat "$PROMPT")" \
      --start-image "$START" \
      --end-image "$END" \
      --aspect_ratio 9:16 --duration 8 --wait --wait-timeout 20m --json \
      > "$OUT/leg-$i.json" 2> "$OUT/leg-$i.err"
    URL=$(python3 -I -c '
import re, sys
t = open(sys.argv[1]).read()
m = re.findall(r"https://[^\"\s]+\.mp4[^\"\s]*", t)
print(m[0] if m else "")' "$OUT/leg-$i.json")
    if [ -n "$URL" ]; then
      curl -sfL "$URL" -o "$OUT/leg-$i.mp4" && break
    fi
    echo "mobile leg $i attempt $attempt failed:"
    tail -c 600 "$OUT/leg-$i.err"
    tail -c 600 "$OUT/leg-$i.json"
    echo
  done
  [ -s "$OUT/leg-$i.mp4" ] || { echo "mobile leg $i: no clip after 3 attempts"; exit 2; }
  ffmpeg -loglevel error -y -sseof -0.08 -i "$OUT/leg-$i.mp4" -frames:v 1 "$OUT/leg-$i-last.png"
  echo "[$(date +%T)] mobile leg $i done: $(ffprobe -v error -show_entries stream=width,height,duration -of csv=p=0 "$OUT/leg-$i.mp4" | head -1)"
done
echo "=== MOBILE VEO 9:16 CHAIN COMPLETE ==="
