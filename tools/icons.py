#!/usr/bin/env python3
"""App icons and the web app manifest, drawn in the game's style from its colour tokens.

The icon is the lab's dark background with orange frames nested into one corner, each a smaller copy of the
last (recursion), ending in a solid orange square. Everything sits inside the central circle that Android
masks to, so one image serves as both a normal and a maskable icon. Colours come from src/ui/colours.ts, so a
token change is one rerun away. Pure Python (zlib, struct): no image library.

Usage:  python3 tools/icons.py           write public/icon-*.png and public/manifest.webmanifest
        python3 tools/icons.py --check   exit 1 if the manifest or icons are missing or out of step with the tokens

Covers: public/manifest.webmanifest, public/icon-*.png
"""
import json, os, re, struct, sys, zlib

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(HERE, 'public')
SIZES = {'icon-192.png': 192, 'icon-512.png': 512, 'apple-touch-icon.png': 180}


def tokens():
    src = open(os.path.join(HERE, 'src', 'ui', 'colours.ts'), encoding='utf-8').read()
    return dict(re.findall(r"(\w+):'(#[0-9a-fA-F]{6})'", src))


def rgb(hexcol):
    return tuple(int(hexcol[i:i + 2], 16) for i in (1, 3, 5))


def frames():
    """(centre x, centre y, half size, corner radius, stroke or None for filled, strength 0..1), unit square."""
    out, h = [], 0.27
    for i in range(6):
        inset = (0.27 - h) * 0.42
        cx, cy = 0.5 + inset, 0.5 - inset
        out.append((cx, cy, h, h * 0.24, 0.034 * 0.82 ** i, 1.0 - 0.13 * i))
        h *= 0.7
    cx, cy = 0.5 + (0.27 - h) * 0.42, 0.5 - (0.27 - h) * 0.42
    out.append((cx, cy, h, h * 0.3, None, 1.0))
    return out


def sdf_box(px, py, cx, cy, h, r):
    qx, qy = abs(px - cx) - (h - r), abs(py - cy) - (h - r)
    ox, oy = max(qx, 0.0), max(qy, 0.0)
    return (ox * ox + oy * oy) ** 0.5 + min(max(qx, qy), 0.0) - r


def render(n, bg, fg, ss=3):
    F = frames()
    rows = []
    for y in range(n):
        row = bytearray([0])  # PNG filter: none
        for x in range(n):
            acc = 0.0
            for sy in range(ss):
                py = (y + (sy + 0.5) / ss) / n
                for sx in range(ss):
                    px = (x + (sx + 0.5) / ss) / n
                    a = 0.0
                    for cx, cy, h, r, w, k in F:
                        if abs(px - cx) > h + 0.03 or abs(py - cy) > h + 0.03:
                            continue
                        d = sdf_box(px, py, cx, cy, h, r)
                        if (d <= 0) if w is None else (abs(d) <= w / 2):
                            a = max(a, k)
                    acc += a
            a = acc / (ss * ss)
            row += bytes(round(b + (f - b) * a) for b, f in zip(bg, fg))
        rows.append(bytes(row))
    return png(n, n, b''.join(rows))


def png(w, h, raw):
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


def manifest(col):
    return {
        'name': 'Recursive',
        'short_name': 'Recursive',
        'description': 'An idle game about recursive self-improvement: train a model until it trains itself, and check its work.',
        'start_url': './',
        'scope': './',
        'display': 'standalone',
        'orientation': 'portrait',
        'background_color': col['bg'],
        'theme_color': col['bg'],
        'icons': [
            {'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any maskable'},
            {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any maskable'},
        ],
    }


def png_size(path):
    with open(path, 'rb') as f:
        head = f.read(24)
    return struct.unpack('>II', head[16:24]) if head[:8] == b'\x89PNG\r\n\x1a\n' else None


def main():
    col = tokens()
    want = json.dumps(manifest(col), indent=2) + '\n'
    mpath = os.path.join(PUB, 'manifest.webmanifest')
    if '--check' in sys.argv:
        bad = []
        if not os.path.exists(mpath) or open(mpath).read() != want:
            bad.append('public/manifest.webmanifest is missing or out of step with the colour tokens')
        for name, n in SIZES.items():
            p = os.path.join(PUB, name)
            if not os.path.exists(p) or png_size(p) != (n, n):
                bad.append(f'public/{name} is missing or not {n}x{n}')
        print('icons: ' + ('ok' if not bad else 'FAIL ' + '; '.join(bad) + ' (run python3 tools/icons.py)'))
        sys.exit(1 if bad else 0)
    os.makedirs(PUB, exist_ok=True)
    bg, fg = rgb(col['bg']), rgb(col['or'])
    for name, n in SIZES.items():
        open(os.path.join(PUB, name), 'wb').write(render(n, bg, fg))
        print('wrote public/' + name)
    open(mpath, 'w').write(want)
    print('wrote public/manifest.webmanifest')


if __name__ == '__main__':
    main()
