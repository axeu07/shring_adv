#!/usr/bin/env bash
# Imports client gallery media (gallery/) into /public as web-ready files. Originals are not modified.
#   bash scripts/import-gallery.sh
set -e
cd "$(dirname "$0")/.."
SRC=gallery
declare -A V=(
  [review-01]="WhatsApp Video 2026-11-28 at 10.42.13 PM.mp4"
  [review-02]="WhatsApp Video 2026-11-28 at 10.42.23 PM.mp4"
  [summit-01]="WhatsApp Video 2026-11-28 at 10.42.27 PM.mp4"
  [summit-02]="WhatsApp Video 2026-11-28 at 10.42.33 PM.mp4"
  [review-03]="WhatsApp Video 2026-11-28 at 10.43.41 PM.mp4"
  [review-04]="WhatsApp Video 2026-11-28 at 10.43.45 PM.mp4"
  [review-05]="WhatsApp Video 2026-11-28 at 10.43.58 PM.mp4"
  [review-06]="WhatsApp Video 2026-11-28 at 10.44.07 PM.mp4"
  [review-07]="WhatsApp Video 2026-11-28 at 10.44.13 PM.mp4"
  [review-08]="WhatsApp Video 2026-11-28 at 10.44.24 PM.mp4"
)
for k in "${!V[@]}"; do
  in="$SRC/${V[$k]}"
  ffmpeg -v error -y -i "$in" -c:v libx264 -preset slow -crf 27 -vf "scale='min(720,iw)':-2" -pix_fmt yuv420p \
    -c:a aac -b:a 96k -movflags +faststart "public/media/reviews/$k.mp4"
  ffmpeg -v error -y -ss 1.2 -i "$in" -frames:v 1 -vf "scale='min(720,iw)':-2" -q:v 4 "public/media/reviews/$k.jpg"
  echo "$k $(du -h "public/media/reviews/$k.mp4" | cut -f1)"
done
i=0
for f in "$SRC"/*.jpeg; do
  i=$((i+1))
  node -e 'require("sharp")(process.argv[1]).resize({width:1600,withoutEnlargement:true}).webp({quality:80}).toFile(process.argv[2])' "$f" "public/images/gallery/safam-$i.webp"
done
echo "images $i"
