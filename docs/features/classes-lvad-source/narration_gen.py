import json, subprocess, numpy as np, soundfile as sf, os
from kokoro_onnx import Kokoro
from scripts import S, SPANISH_FIRST
k=Kokoro("kokoro.onnx","voices.bin")
dark={"cover","power","hard","emergency"}
os.makedirs("out",exist_ok=True)
for sid,(en,es) in S.items():
    a,sr=k.create(en,voice="af_heart",speed=0.95,lang="en-us")
    b,_=k.create(es,voice="ef_dora",speed=0.92,lang="es-419")
    gap=np.zeros(int(sr*0.9),dtype=a.dtype); tail=np.zeros(int(sr*6),dtype=a.dtype); head=np.zeros(int(sr*0.4),dtype=a.dtype)
    parts=[head]+([b,gap,a] if sid in SPANISH_FIRST else [a,gap,b])+[tail]
    sf.write(f"out/{sid}.wav",np.concatenate(parts),sr)
    badge="badge-dark.png" if sid in dark else "badge-light.png"
    subprocess.run(["ffmpeg","-y","-loglevel","error","-loop","1","-framerate","2","-i",badge,"-i",f"out/{sid}.wav","-c:v","libx264","-preset","veryfast","-tune","stillimage","-pix_fmt","yuv420p","-r","2","-c:a","aac","-b:a","96k","-shortest","-movflags","+faststart",f"out/{sid}.mp4"],check=True)
    print(sid, round(sum(len(x) for x in parts)/sr,1),"s", flush=True)
