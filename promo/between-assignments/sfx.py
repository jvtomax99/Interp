"""Readies the sound effects made by a model for sound.ts.

    python3 between-assignments/sfx.py out/sfx/raw out/sfx

Reads each <name>.mp3 that was downloaded from ElevenLabs (SCRIPT.md, "The
made sound effects", lists the 15 and the words each was made from) and
writes <name>.f32 beside them: 48 kHz, two channels, 32-bit floats, one
sample of each channel after the other. sound.ts plays those when
BETWEEN_SFX names the folder, and its own coded effects when it does not.

Neither the downloads nor these files go in the repository: it is public,
they were made with Jose's credits (docs/assets.md, section 9), and
ElevenLabs' terms do not allow the raw files to be handed out on their own.
The tap (tap.mp3) came out almost silent and is not used: sound.ts never
asks for tap.f32.

One is changed on the way: the brass is a C (its overtones sit on 32.7 Hz)
and the music is in D, so it is raised two semitones, which also makes it
an eighth shorter.
"""
import os
import subprocess
import sys

RAISE = {'braam': 2}      # semitones

src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
for name in sorted(f[:-4] for f in os.listdir(src) if f.endswith('.mp3')):
    steps = RAISE.get(name, 0)
    rate = 44100 * 2 ** (steps / 12)
    chain = f'asetrate={rate:.3f},aresample=48000' if steps else 'aresample=48000'
    out = os.path.join(dst, name + '.f32')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(src, name + '.mp3'), '-af', chain,
                    '-ac', '2', '-f', 'f32le', '-c:a', 'pcm_f32le', out], check=True)
    secs = os.path.getsize(out) / 8 / 48000
    print(f'{name:10s} {secs:5.2f} s' + (f'  (raised {steps} semitones)' if steps else ''))
