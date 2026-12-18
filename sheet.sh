#!/bin/bash
# Tiles the named slides' screenshots into sheet-desk.png and sheet-phone.png.
cd "${SHOTS:-$(dirname "$0")/shots}" || exit 1
for k in desk phone; do
  args=(); n=0
  for i in "$@"; do args+=(-i "$k-$i.png"); n=$((n+1)); done
  w=720; [ $k = phone ] && w=300
  ffmpeg -v error -y "${args[@]}" -filter_complex "concat=n=$n:v=1,scale=$w:-1,tile=4x$(((n+3)/4)):padding=6" -frames:v 1 sheet-$k.png
done
