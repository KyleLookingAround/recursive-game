"""Puts the four growth pictures on one sheet, two by two, and sizes a finished picture for the docs.

  python3 tools/art/concept/sheet.py grows out.jpg s1.jpg s2.jpg s3.jpg s4.jpg
  python3 tools/art/concept/sheet.py fit in.jpg out.jpg [longest side, 1600]"""
import sys
from PIL import Image
if sys.argv[1] == 'grows':
    ims = [Image.open(f).convert('RGB') for f in sys.argv[3:7]]; w, h = ims[0].size; g = 8; S = Image.new('RGB', (2 * w + g, 2 * h + g), (8, 10, 12))
    for i, im in enumerate(ims): S.paste(im.resize((w, h)), ((i % 2) * (w + g), (i // 2) * (h + g)))
    k = 1600 / max(S.size)
    if k < 1: S = S.resize((round(S.size[0] * k), round(S.size[1] * k)), Image.LANCZOS)
    S.save(sys.argv[2], quality=86, optimize=True, progressive=True)
else:
    im = Image.open(sys.argv[2]).convert('RGB'); k = (int(sys.argv[4]) if len(sys.argv) > 4 else 1600) / max(im.size)
    if k < 1: im = im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.LANCZOS)
    im.save(sys.argv[3], quality=int(sys.argv[5]) if len(sys.argv) > 5 else 86, optimize=True, progressive=True)
