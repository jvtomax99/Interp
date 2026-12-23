"""Finishing: glow on the bright parts, a soft vignette, fine grain, then the end card over the last frame going out of focus.
   python3 finish.py <frames dir> <sound.wav> <out.mp4>"""
import sys, glob, os, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
src, wav, out = sys.argv[1:4]; fs = sorted(glob.glob(src+'/*.png')); H = os.path.dirname(os.path.abspath(__file__)); h, w = cv2.imread(fs[0]).shape[:2]; k = w/1280
TOT, CARD = 336, 262; rng = np.random.default_rng(1); yy, xx = np.mgrid[0:h, 0:w]; vig = 1-.30*np.clip((((xx/w-.5)*1.15)**2+((yy/h-.5)*1.25)**2)*1.9, 0, 1)[..., None]
grain = [cv2.GaussianBlur(rng.standard_normal((h, w, 1)).astype(np.float32), (0, 0), .7*k)[..., None]*.013 for _ in range(12)]
F = lambda s, z: ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{s}.otf', int(z*k)); ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(min(1, max(0, (x-a)/(b-a))))
def text(s, f, y, tr=0):   # one centred line as an alpha mask, letter spacing in em
    im = Image.new('L', (w, h)); d = ImageDraw.Draw(im); W = sum(d.textlength(c, font=f)+tr*f.size for c in s)-tr*f.size; x = (w-W)/2
    for i, c in enumerate(s): d.text((x, y*k), c, font=f, fill=255, anchor='ls'); x += d.textlength(s[i:i+2], font=f)-d.textlength(s[i+1:i+2], font=f)+tr*f.size
    return np.asarray(im, np.float32)[..., None]/255
sys.path.insert(0, H); mk = Image.open(H+'/assets/mark.png').convert('RGBA').resize((int(150*k),)*2, Image.LANCZOS); M = Image.new('RGBA', (w, h)); M.paste(mk, ((w-mk.width)//2, int(196*k)), mk); M = np.asarray(M, np.float32)/255
T1, T2 = text('Interpreter Hub', F('SemiBold', 62), 424, -.03), text('The right word, between assignments.', F('Medium', 27), 478, -.02)
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', '24', '-i', '-', '-i', wav, '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
for f in range(1, TOT+1):
    im = cv2.imread(fs[min(f, len(fs))-1])[..., ::-1].astype(np.float32)/255; c = ss(CARD, CARD+26, f)
    br = np.clip(im-.70, 0, 1)*1.6; sm = cv2.resize(br, (w//4, h//4), interpolation=cv2.INTER_AREA); gl = sum(cv2.GaussianBlur(sm, (0, 0), s*k)*g for s, g in ((3, .30), (10, .22), (28, .16))); im = 1-(1-im)*(1-np.clip(cv2.resize(gl, (w, h)), 0, 1))
    if c > 0: im = cv2.GaussianBlur(im, (0, 0), .1+26*k*c); im = im*(1-.72*c)+np.array([.055, .075, .20], np.float32)*.72*c
    im = im*vig
    for a, col, t0 in ((M[..., 3:], M[..., :3], CARD+8), (T1, 1., CARD+14), (T2, np.array([.80, .90, 1.]), CARD+22)):
        o = ss(t0, t0+16, f); dy = int(round((1-ss(t0, t0+22, f))*14*k))
        if o > 0: A = np.roll(a, dy, 0)*o; im = im*(1-A)+(np.roll(col, dy, 0) if isinstance(col, np.ndarray) and col.ndim == 3 else col)*A
    im = (im+grain[f % 12])*ss(0, 12, f); p.stdin.write((np.clip(im, 0, 1)*255+.5).astype(np.uint8).tobytes())
p.stdin.close(); sys.exit(p.wait())
