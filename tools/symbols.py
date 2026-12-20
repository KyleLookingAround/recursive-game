#!/usr/bin/env python3
"""Draw the page's symbol glyphs into src/fonts/symbols.woff2, so no text falls back to a system font.

The hosted Inter and JetBrains Mono are Latin subsets without these glyphs. styles.css declares this file under both
family names with a unicode-range of just these code points, so DOM and canvas text pick them up with no change to
any font string. Glyphs are simple strokes on a 1000-unit em, 600 wide (the mono advance), in the fonts' metrics.

Usage:  python3 tools/symbols.py      (needs fonttools and brotli: pip install fonttools brotli)
Then copy the printed unicode-range into the symbols @font-face rules in src/styles.css if the set changed.
"""
import math, os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, 'src', 'fonts', 'symbols.woff2')
ADV, SW = 600, 84  # advance and stroke width


def seg(a, b, w=SW):
    """A stroke from a to b as a quad (clockwise)."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L * w / 2, dx / L * w / 2
    ex, ey = dx / L * w / 2, dy / L * w / 2  # square caps
    p = [(a[0] - ex + nx, a[1] - ey + ny), (b[0] + ex + nx, b[1] + ey + ny), (b[0] + ex - nx, b[1] + ey - ny), (a[0] - ex - nx, a[1] - ey - ny)]
    return p if area(p) < 0 else p[::-1]


def area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))) / 2


def cw(p):
    return p if area(p) < 0 else p[::-1]


def circle(cx, cy, r, n=28, clockwise=True):
    p = [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    return cw(p) if clockwise else cw(p)[::-1]


def arrowhead(tip, back, half=120, length=170):
    dx, dy = tip[0] - back[0], tip[1] - back[1]
    L = math.hypot(dx, dy)
    ux, uy = dx / L, dy / L
    bx, by = tip[0] - ux * length, tip[1] - uy * length
    return cw([tip, (bx - uy * half, by + ux * half), (bx + uy * half, by - ux * half)])


def polyline(pts, w=SW):
    return [seg(pts[i], pts[i + 1], w) for i in range(len(pts) - 1)]


GLYPHS = {
    0x2715: lambda: [seg((130, 80), (470, 520)), seg((470, 80), (130, 520))],                     # ✕
    0x2713: lambda: polyline([(90, 300), (230, 120), (510, 580)]),                                # ✓
    0x2192: lambda: [seg((70, 290), (400, 290)), arrowhead((540, 290), (70, 290))],               # →
    0x2265: lambda: polyline([(110, 560), (490, 400), (110, 240)]) + [seg((110, 80), (490, 80))],  # ≥
    0x2264: lambda: polyline([(490, 560), (110, 400), (490, 240)]) + [seg((110, 80), (490, 80))],  # ≤
    0x221E: lambda: [circle(185, 290, 125), circle(185, 290, 60, clockwise=False),                # ∞
                     circle(415, 290, 125), circle(415, 290, 60, clockwise=False)],
    0x258D: lambda: [cw([(0, -300), (0, 1020), (225, 1020), (225, -300)])],                       # ▍
    0x25BE: lambda: [cw([(140, 420), (460, 420), (300, 160)])],                                   # ▾
    0x25B4: lambda: [cw([(140, 160), (460, 160), (300, 420)])],                                   # ▴
    0x2922: lambda: [seg((170, 120), (430, 480)), arrowhead((500, 580), (100, 20), 100, 150),     # ⤢
                     arrowhead((100, 20), (500, 580), 100, 150)],
}


def main():
    names = ['.notdef'] + ['u%04X' % c for c in sorted(GLYPHS)]
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(names)
    fb.setupCharacterMap({c: 'u%04X' % c for c in GLYPHS})
    glyphs = {'.notdef': TTGlyphPen(None).glyph()}
    for c, f in GLYPHS.items():
        pen = TTGlyphPen(None)
        for contour in f():
            pen.moveTo(tuple(round(v) for v in contour[0]))
            for pt in contour[1:]:
                pen.lineTo(tuple(round(v) for v in pt))
            pen.closePath()
        glyphs['u%04X' % c] = pen.glyph()
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (ADV if n != '.notdef' else 0, 0) for n in names})
    fb.setupHorizontalHeader(ascent=1020, descent=-300)
    fb.setupNameTable({'familyName': 'Recursive Symbols', 'styleName': 'Regular'})
    fb.setupOS2(sTypoAscender=1020, sTypoDescender=-300, usWinAscent=1020, usWinDescent=300, sxHeight=550, sCapHeight=730)
    fb.setupPost()
    fb.font.flavor = 'woff2'
    fb.save(OUT)
    print('wrote', os.path.relpath(OUT, HERE))
    print('unicode-range:', ', '.join('U+%04X' % c for c in sorted(GLYPHS)))


if __name__ == '__main__':
    main()
