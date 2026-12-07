#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
SRC=media/veo
OUT=public/assets/vid/veo
mkdir -p "$OUT" public/assets/stills/veo
for i in 0 1 2; do
  # Desktop 1280x720 GOP 8, crf 21 (~3-4MB per 8s clip, fast on GitHub Pages + super crisp)
  ffmpeg -loglevel error -y -i "$SRC/leg-$i.mp4" -an -vf "scale=1280:-2,unsharp=5:5:0.7:5:5:0.0" \
    -c:v libx264 -preset slow -crf 21 -pix_fmt yuv420p -g 8 -keyint_min 8 -sc_threshold 0 \
    -movflags +faststart "$OUT/leg-$i.mp4"
  # Mobile 720-wide GOP 4, crf 23 (~1.5MB per 8s clip, buttery phone scrubbing)
  ffmpeg -loglevel error -y -i "$SRC/leg-$i.mp4" -an -vf "scale=720:-2,unsharp=5:5:0.5:5:5:0.0" \
    -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -g 4 -keyint_min 4 -sc_threshold 0 \
    -movflags +faststart "$OUT/leg-$i-m.mp4"
  ffmpeg -loglevel error -y -i "$OUT/leg-$i.mp4" -frames:v 1 -q:v 3 "public/assets/stills/veo/leg-$i-first.jpg"
done
# Also create a seamless looping 16:9 postcard clip from leg-1 (middle 6s gentle ballroom glide)
ffmpeg -loglevel error -y -ss 1 -t 6 -i "$SRC/leg-1.mp4" -an -vf "scale=960:-2,unsharp=5:5:0.5:5:5:0.0" \
  -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -movflags +faststart "$OUT/postcard-loop.mp4"
ls -lh "$OUT"
echo "Seam PSNR check (leg i last frame -> leg i+1 first frame):"
for i in 0 1; do
  ffmpeg -loglevel error -y -sseof -0.05 -i "$OUT/leg-$i.mp4" -frames:v 1 /tmp/wseam-a.png
  ffmpeg -loglevel error -y -i "$OUT/leg-$((i+1)).mp4" -frames:v 1 /tmp/wseam-b.png
  printf "  seam %d->%d: " "$i" "$((i+1))"
  ffmpeg -hide_banner -i /tmp/wseam-a.png -i /tmp/wseam-b.png -lavfi psnr -f null - 2>&1 | grep -o 'average:[0-9.inf]*'
done

# [wedding] tell the page which clips exist (it never requests a missing video)
bash "$(dirname "$0")/clips-manifest.sh"
