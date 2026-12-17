#!/bin/sh
# Puts the Kling clips (bought, in promo/out/fabiola/hero/, never committed) and the pieces cut from the
# Hub's tour film (out/fabiola/tour/) where the video reads them, and makes Dr. Smiley's corner loop:
# his waving clip cropped to his face, played there and back.
set -e
cd "$(dirname "$0")/.."
IN=out/fabiola/hero; OUT=public/fabiola/media; Q=${1:-draft}
for n in smiley mag idea heart cap phone bow body brain campus amb night; do ffmpeg -v error -y -i $IN/$n-$Q.mp4 -an -c:v libx264 -crf 17 -pix_fmt yuv420p -r 30 $OUT/hero-$n.mp4; done
for n in warp wall; do cp out/fabiola/tour/$n.mp4 $OUT/hero-$n.mp4; done
ffmpeg -v error -y -i $IN/smiley-$Q.mp4 -an -filter_complex "[0:v]crop=iw:iw:0:ih*0.2,scale=480:480,fps=30,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1" -c:v libx264 -crf 17 -pix_fmt yuv420p $OUT/loop-smiley.mp4
