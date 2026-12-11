"""Puts stills on one page, each labelled with its frame number, so a whole
scene can be read at a glance.

  python3 between-assignments/sheet.py <out.jpg> <columns> <tile width> <folder> <frame...>
  python3 between-assignments/sheet.py /tmp/look.jpg 6 480 /tmp/look 544 550 572
  python3 between-assignments/sheet.py /tmp/look.jpg 6 480 /tmp/look 1012:1076:4

A frame is a number or from:to:step. The folder holds fNNNN.png or fNNNN.jpg, as
stills.cjs writes them (or ffmpeg, from a finished video). Needs Pillow.
"""
import sys
from PIL import Image, ImageDraw

if len(sys.argv) < 6:
    sys.exit(__doc__)
out, cols, w, folder = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
frames = []
for a in sys.argv[5:]:
    if ':' in a:
        p = [int(x) for x in a.split(':')]
        frames += list(range(p[0], p[1], p[2] if len(p) > 2 else 1))
    else:
        frames.append(int(a))

h = w * 9 // 16
rows = (len(frames) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w, rows * h), (0, 0, 0))
draw = ImageDraw.Draw(sheet)
missing = []
for i, f in enumerate(frames):
    tile = None
    for ext in ('.png', '.jpg'):
        try:
            tile = Image.open('%s/f%04d%s' % (folder, f, ext)).convert('RGB').resize((w, h), Image.LANCZOS)
            break
        except FileNotFoundError:
            pass
    if tile is None:
        missing.append(f)
        continue
    x, y = (i % cols) * w, (i // cols) * h
    sheet.paste(tile, (x, y))
    draw.rectangle([x, y, x + 44, y + 13], fill=(0, 0, 0))
    draw.text((x + 3, y + 1), str(f), fill=(255, 255, 0))
sheet.save(out, quality=88)
print(out, sheet.size, len(frames) - len(missing), 'tiles')
if missing:
    print('no still for:', *missing)
