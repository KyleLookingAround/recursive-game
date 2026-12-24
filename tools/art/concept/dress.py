"""The phone's screen over a rendered home view: the game's own header and buttons, the names, the open grading bench. The pieces are cut from screenshots of the
game at 90 and 200 minutes (HUD: a folder with home90.png, bench90.png, home200.png, bench200.png,
780 by 1688; without them the header comes from tests/golden, and there is no bench).   dress.py base out.jpg minute [bench] [nonames]"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
HUD = os.environ.get('HUD', 'hud'); MONO = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Medium.ttf'
def rounded(full, G, x0, y0, x1, y1, r=14): M = Image.new('L', (x1 - x0, y1 - y0), 0); ImageDraw.Draw(M).rounded_rectangle((0, 0, x1 - x0 - 1, y1 - y0 - 1), r, fill=255); full.paste(G.crop((x0, y0, x1, y1)), (x0, y0), M)
def shade(full, a, b, k): L = Image.new('L', (1, 1688)); [L.putpixel((0, y), int(k * max(0, min(1, (y - a) / (b - a))))) for y in range(1688)]; full.paste(Image.new('RGB', full.size, '#0b0c10'), (0, 0), L.resize(full.size))
def home(base, out, T, bench=False, names=True):
    im = Image.open(base + '.base.png').convert('RGB'); full = Image.new('RGB', (780, 1688), '#0b0c10'); full.paste(im, (0, 304)); D = ImageDraw.Draw(full, 'RGBA'); f = ImageFont.truetype(MONO, 22); m = 90 if T <= 100 else 200
    if names:
        L = json.load(open(base + '.json'))
        if m == 90: L.append(('+ folding ↓', 246, 1562 - 304, 'next'))
        for t, x, y, bar in L:
            w = f.getlength(t); a = max(9, min(780 - w - 8, x - w / 2)); b = 304 + y; D.rounded_rectangle((a - 7, b - 16, a + w + 6, b + 16), 4, fill=(14, 15, 19, 205), outline=(237, 115, 31, 255) if bar == 'next' else None, width=2); bar is True and D.rectangle((a - 9, b - 16, a - 5, b + 16), fill=(237, 115, 31, 255)); D.text((a, b), t, font=f, fill='#ff9a52' if bar == 'next' else '#f0ece2', anchor='lm')
    f_ = os.path.join(HUD, f'{"bench" if bench else "home"}{m}.png')
    if not bench and not os.path.exists(f_): f_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../tests/golden', 'save12m.png' if T < 60 else 'save90m.png' if m == 90 else 'save200m.png')   # no screenshots of your own: the golden screens' header
    G = Image.open(f_).convert('RGB'); full.paste(G.crop((0, 0, 780, 304)), (0, 0))
    if bench: shade(full, 690, 810, 235); rounded(full, G, 36, 756, 300, 812); rounded(full, G, 316, 756, 464 if m == 90 else 432, 812); full.paste('#0b0c10', (0, 830, 780, 1688)); rounded(full, G, 20, 828, 760, 1668, 28)
    else: shade(full, 1572, 1652, 225); rounded(full, G, 36, 1596, 300, 1652); rounded(full, G, 316, 1596, 464 if m == 90 else 432, 1652); rounded(full, G, 484, 1568, 740, 1656)
    full.save(out, quality=84, optimize=True, progressive=True); print('wrote', out, os.path.getsize(out) // 1024, 'KB', flush=True)
if __name__ == '__main__': home(sys.argv[1], sys.argv[2], float(sys.argv[3]), 'bench' in sys.argv[4:], 'nonames' not in sys.argv[4:])
