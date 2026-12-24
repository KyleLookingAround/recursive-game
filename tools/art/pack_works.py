"""Packs the workshop's pictures (works.py) into a late sheet of their own (docs/ART.md, "To add a late sheet"), small.

  python3 tools/art/pack_works.py out/ src/study/atlas-works [--robots .625] [--rest .5] [--quality 50] [--alpha 40]

The robots all cast one shadow, a picture of its own (`w_shadow`), so theirs is taken out; what they build keeps its own. Each picture is written with
its scale beside the main atlas's 64 px a tile (the seventh number), as robots are kept finer than what stands still.
"""
import json, os, sys
from PIL import Image, ImageChops, ImageFilter
GAIN = .82  # set down a little darker than rendered, so that people stand out from them, as pack.py does
ROBOT = ('w_stand', 'w_walk', 'w_carry', 'w_part')

def split(im):
    """What is solid, and its shadow: black with little cover."""
    solid, dark = im.copy(), Image.new('RGBA', im.size); s, d = solid.load(), dark.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = s[x, y]
            if a and max(r, g, b) < 14 and a < 235: d[x, y] = (0, 0, 0, a); s[x, y] = (0, 0, 0, 0)
    return solid, dark

def feather(im, by=14):
    """A long shadow that reaches the edge of its cell fades out before it, so it never ends in a line."""
    ramp = Image.new('L', im.size); ramp.paste(255, (by, by, im.width - by, im.height - by)); im.putalpha(ImageChops.multiply(im.getchannel('A'), ramp.filter(ImageFilter.GaussianBlur(by / 2)))); return im

def bleed(im):
    """Colour spread a few pixels under what is clear, so squeezing doesn't leave a coloured fringe."""
    out = im.copy(); base = Image.new('RGBA', im.size)
    for r in (6, 3, 1): b = im.filter(ImageFilter.GaussianBlur(r)); q = b.load(); o = base.load(); [o.__setitem__((x, y), (*q[x, y][:3], 255)) for y in range(im.height) for x in range(im.width) if q[x, y][3] > 2]
    rgb = Image.composite(im.convert('RGB'), base.convert('RGB'), im.getchannel('A').point(lambda v: 255 if v > 200 else 0)); out = rgb.convert('RGBA'); out.putalpha(im.getchannel('A')); return out

def pack(src, dst, robots, rest, quality, alpha):
    meta = json.load(open(os.path.join(src, 'meta.json'))); items = []; at = {}
    def add(n, im, ax, ay, k):
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); b = im.getchannel('A').point(lambda v: 255 if v > 7 else 0).getbbox(); items.append((n, im.crop(b))); at[n] = [round(ax * k) - b[0], round(ay * k) - b[1], b[2] - b[0], b[3] - b[1]], k
    for n, (ax, ay) in meta.items():
        if not n.startswith('w_'): continue
        im = Image.open(os.path.join(src, n + '.png')).convert('RGBA'); r, g, b, a = im.split(); im = Image.merge('RGBA', [c.point(lambda v: int(v * GAIN)) for c in (r, g, b)] + [a.point(lambda v: 0 if v < 10 else v)])
        if n.startswith(ROBOT):
            im, dark = split(im); add(n, im, ax, ay, robots)
            if n == 'w_stand_S': add('w_shadow', feather(dark), ax, ay, .375)
        else: add(n, feather(im), ax, ay, rest)
    W = 320; x = y = h = 0; pos = {}; wide = [n for n, im in items if im.width > W]
    if wide: sys.exit('wider than the sheet, so they would be cut: ' + ', '.join(wide))
    for n, im in sorted(items, key=lambda q: (-q[1].height, q[0])):
        if x + im.width > W: x = 0; y += h; h = 0
        pos[n] = (x, y); x += im.width + 1; h = max(h, im.height + 1)
    big = Image.new('RGBA', (W, y + h))
    for n, im in items: big.paste(im, pos[n])
    bleed(big).save(dst + '.webp', quality=quality, method=6, alpha_quality=alpha, exact=True)
    json.dump({'px': 64, 'at': {n: [*q, *pos[n], px] for n, (q, px) in at.items()}}, open(dst + '.json', 'w'), separators=(',', ':')); print(len(items), 'pictures', big.size, os.path.getsize(dst + '.webp'), 'bytes')

if __name__ == '__main__':
    a = sys.argv; opt = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d
    pack(a[1], a[2], opt('--robots', .625), opt('--rest', .5), opt('--quality', 50), opt('--alpha', 40))
