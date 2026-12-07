#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
SRC=media/veo-mobile
OUT=public/assets/vid/veo
mkdir -p "$OUT" public/assets/stills/veo

# Save portrait fallback stills too
for f in 01-archway-m 02-ballroom-m 03-sweetheart-m 04-cake-lounge-m; do
  ffmpeg -loglevel error -y -i "media/frames-mobile/${f}.jpg" -vf "scale=720:-2" -q:v 3 "public/assets/stills/${f}.jpg"
done

for i in 0 1 2; do
  # Native 9:16 portrait mobile encode: 600x1066, GOP 4, crf 24, faststart, no audio (~4MB, fast LTE load + instant phone scrubbing)
  ffmpeg -loglevel error -y -i "$SRC/leg-$i.mp4" -an -vf "scale=600:-2,unsharp=5:5:0.5:5:5:0.0" \
    -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -g 4 -keyint_min 4 -sc_threshold 0 \
    -movflags +faststart "$OUT/leg-$i-m.mp4"
  ffmpeg -loglevel error -y -i "$OUT/leg-$i-m.mp4" -frames:v 1 -q:v 3 "public/assets/stills/veo/leg-$i-m-first.jpg"
done

bash tools/clips-manifest.sh
ls -lh "$OUT"/leg-*-m.mp4 public/assets/stills/veo/leg-*-m-first.jpg
echo "Mobile 9:16 seam PSNR check (leg i last frame -> leg i+1 first frame):"
for i in 0 1; do
  ffmpeg -loglevel error -y -sseof -0.05 -i "$OUT/leg-$i-m.mp4" -frames:v 1 /tmp/wseam-ma.png
  ffmpeg -loglevel error -y -i "$OUT/leg-$((i+1))-m.mp4" -frames:v 1 /tmp/wseam-mb.png
  printf "  mobile seam %d->%d: " "$i" "$((i+1))"
  ffmpeg -hide_banner -i /tmp/wseam-ma.png -i /tmp/wseam-mb.png -lavfi psnr -f null - 2>&1 | grep -o 'average:[0-9.inf]*'
done
