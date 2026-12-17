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
# The score (bought: ElevenLabs music, out/fabiola/music/score.mp3). It starts 0.74 s in, so its burst is on her
# hello, and one bar of its finale (2.143 s at 112 beats a minute) plays twice, so its last chord rings under the name.
M=out/fabiola/music/score.mp3
ffmpeg -v error -y -i $M -filter_complex "[0:a]atrim=0.74:127.143,asetpts=PTS-STARTPTS[a];[0:a]atrim=125.0:127.143,asetpts=PTS-STARTPTS[b];[0:a]atrim=127.123,asetpts=PTS-STARTPTS[c];[a][b]acrossfade=d=0.02:c1=tri:c2=tri[ab];[ab][c]acrossfade=d=0.02:c1=tri:c2=tri,loudnorm=I=-14:TP=-1.5:LRA=11[o]" -map "[o]" -ar 48000 -c:a aac -b:a 192k public/fabiola/score.m4a
# The hit under "Poisoned.": a low boom, made here from a falling tone and a burst of noise.
ffmpeg -v error -y -f lavfi -i "aevalsrc='0.9*sin(2*PI*(38+50*exp(-6*t))*t)*exp(-2.6*t)':d=2.2:s=48000" -f lavfi -i "anoisesrc=d=2.2:c=brown:r=48000:a=0.8" -filter_complex "[1:a]lowpass=f=420,afade=t=out:st=0:d=0.5[n];[0:a][n]amix=inputs=2:normalize=0,alimiter=limit=0.9,afade=t=out:st=1.4:d=0.8[o]" -map "[o]" public/fabiola/sfx/boom.wav
