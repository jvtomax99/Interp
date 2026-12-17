#!/bin/sh
# Puts the four Kling hero clips (bought, in promo/out/fabiola/hero/, never committed) where the video
# reads them, and makes Dr. Smiley's corner loop: his clip cropped to his face, played there and back.
set -e
cd "$(dirname "$0")/.."
IN=out/fabiola/hero; OUT=public/fabiola/media; Q=${1:-draft}
for n in smiley body brain campus; do ffmpeg -v error -y -i $IN/$n-$Q.mp4 -an -c:v libx264 -crf 17 -pix_fmt yuv420p -r 30 $OUT/hero-$n.mp4; done
ffmpeg -v error -y -i $IN/smiley-$Q.mp4 -an -filter_complex "[0:v]crop=iw:iw:0:ih*0.2,scale=480:480,fps=30,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1" -c:v libx264 -crf 17 -pix_fmt yuv420p $OUT/smiley-loop.mp4
