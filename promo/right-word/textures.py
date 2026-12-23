"""Draws the flat pictures the set needs (phone screen, badge, notepad page, city windows, mug mark). python3 textures.py <raw app screenshot>"""
import sys, json, math, random, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); A = H + '/assets/'
F = lambda w, s: ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf', s)
TILES = json.load(open(H + '/../hub-blend/assets/icon-tiles.json'))['tiles']

def ring(size, mono=None):
    k = 3; im = Image.new('RGBA', (size*k, size*k), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for t in TILES:
        r = math.radians(t['rot']); c, s = math.cos(r), math.sin(r); pts = []
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            x, y = sx*t['w']/2, sy*t['h']/2
            pts.append(((.5 + (t['x'] + x*c - y*s)*1.35)*size*k, (.5 + (t['y'] + x*s + y*c)*1.35)*size*k))
        d.polygon(pts, fill=mono or t['color'])
    return im.resize((size, size), Image.LANCZOS)

# the phone: the app's own screen, with a status bar above it
raw = Image.open(sys.argv[1]).convert('RGB'); W, h = raw.size; T = 2556; top = 150
scr = Image.new('RGB', (W, T), raw.getpixel((W//2, h-4))); scr.paste(Image.new('RGB', (W, top+2), raw.getpixel((W//2, 3)))); scr.paste(raw, (0, top))
d = ImageDraw.Draw(scr); d.text((130, 52), '5:38', font=F('SemiBold', 54), fill='#151C2C'); d.rounded_rectangle((W//2-185, 36, W//2+185, 140), 52, fill='black')
d.rounded_rectangle((W-190, 66, W-110, 104), 12, outline='#151C2C', width=5); d.rounded_rectangle((W-182, 74, W-130, 96), 6, fill='#151C2C')
scr.save(A + 'screen.png')

# the badge: no name, no number, nobody's photo
b = Image.new('RGB', (700, 1080), 'white'); d = ImageDraw.Draw(b)
d.rectangle((0, 0, 700, 250), fill='#252E6D'); d.rounded_rectangle((270, 40, 430, 70), 15, fill='#0c1030')
d.text((350, 160), 'Interpreter Hub', font=F('SemiBold', 66), fill='white', anchor='mm')
r = ring(400); b.paste(r, (150, 300), r)
d.text((350, 800), 'INTERPRETER', font=F('Bold', 74), fill='#252E6D', anchor='mm'); d.text((350, 885), 'INTÉRPRETE', font=F('Medium', 60), fill='#0F5FA6', anchor='mm')
d.rectangle((0, 960, 700, 1080), fill='#01B8E6'); d.text((350, 1020), 'Español  ·  English', font=F('SemiBold', 50), fill='#0c1a40', anchor='mm'); b.save(A + 'badge.png')

# the notepad: consecutive-interpreting symbols only, never anything about a patient
random.seed(5); n = Image.new('RGB', (900, 1300), '#f4efe2'); d = ImageDraw.Draw(n)
for y in range(170, 1300, 74): d.line((0, y, 900, y), fill='#b9cbe0', width=3)
def ink(pts, w=8):
    out = []
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        m = max(2, int(math.hypot(x1-x0, y1-y0)/6))
        for i in range(m+1): out.append((x0+(x1-x0)*i/m + 2.4*math.sin((x0+y0+i*6)*.045), y0+(y1-y0)*i/m + 2.4*math.sin((x0+i*6)*.06)))
    d.line(out, fill='#1c2a66', width=w, joint='curve')
arc = lambda cx, cy, rx, ry, a, b: [(cx+rx*math.cos(math.radians(t)), cy+ry*math.sin(math.radians(t))) for t in range(a, b, 8)]
arrow = lambda x0, y0, x1, y1: (ink([(x0, y0), (x1, y1)]), ink([(x1-38*math.cos(math.atan2(y1-y0, x1-x0)-.5), y1-38*math.sin(math.atan2(y1-y0, x1-x0)-.5)), (x1, y1), (x1-38*math.cos(math.atan2(y1-y0, x1-x0)+.5), y1-38*math.sin(math.atan2(y1-y0, x1-x0)+.5))]))
ink(arc(150, 270, 46, 46, 0, 376)); arrow(230, 270, 400, 270); ink(arc(490, 262, 34, 30, 200, 440) + [(478, 312)]); ink([(480, 340), (482, 346)], 14)
arrow(150, 520, 150, 400); ink([(230, 440), (300, 505)]); ink([(300, 440), (230, 505)]); ink([(380, 470), (560, 470)]); ink([(380, 500), (560, 498)])
ink([(110, 610), (820, 612)], 6)
ink(arc(170, 740, 60, 44, 0, 370)); arrow(260, 740, 460, 690); arrow(260, 750, 460, 800); ink([(520, 690), (560, 725), (640, 640)]); ink([(520, 800), (590, 800)]); ink([(555, 765), (555, 835)])
ink([(110, 930), (820, 928)], 6); ink([(140, 1000), (180, 1060), (220, 1000), (260, 1060), (300, 1000)]); arrow(350, 1030, 520, 1030); ink(arc(610, 1030, 50, 50, 0, 372)); n.save(A + 'notes.png')

# lit windows for the buildings across the street
rng = np.random.default_rng(3); cw, ch = 32, 64; g = np.zeros((ch*16, cw*16, 3), np.uint8)
for j in range(ch):
    warm = rng.random() < .3
    for i in range(cw):
        if rng.random() < (.42 if warm else .13):
            c = np.array([[255, 196, 120], [255, 224, 180], [190, 222, 255]][rng.choice(3, p=[.5, .3, .2])])*rng.uniform(.35, 1); g[j*16+4:j*16+13, i*16+3:i*16+14] = c
Image.fromarray(g).save(A + 'windows.png'); ring(512, '#ffffff').save(A + 'mark-white.png')
# the end card's mark: the logo on a pale tile, as the app icon has it, so the navy squares never sit on the dark
m = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); ImageDraw.Draw(m).rounded_rectangle((0, 0, 511, 511), 116, fill='#d6ecf9'); q = ring(380); m.paste(q, (66, 66), q); m.save(A + 'mark.png')
