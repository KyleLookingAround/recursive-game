"""Packs the rendered pictures into atlases: `props` in colour, and `folk` twice, once as light and shade and once as a mask
that says which pixels are jacket (red), skin (green), hair (blue) or something carried (red and green). The page tints
the folk from the mask when it loads, so a new jacket costs nothing to download.

  python3 tools/art/pack.py out/ src/study/atlas [--scale .75] [--quality 80] [--only site | late | river]

The grounds' fittings (`SITE`) go to a small sheet of their own, `atlas-site.webp` and `atlas-site.json`, and what only later rooms
need (not in `EARLY`) to `atlas-late.webp` and `atlas-late.json`, which stay out of the page; the river's centrepieces (`r_`) to `atlas-river.webp` and `atlas-river.json`, which stay out of it too. `--only` packs one of the three alone.
"""
import glob, json, os, sys
from PIL import Image

# Pictures that were already cut by their cell when the check came (23 Dec 2026). Take a name out when its picture is rendered again with room to spare; never add one.
CUT = ('chiller', 'house1', 'house2', 'house3', 'shop', 'school', 'clinic', 'tower', 'car_S', 'van_S', 'car_N', 'van_N', 'train', 'engine', 'fridge', 'watertower', 'fence_N', 'loco')
# Kept at half size, a quarter of the bytes: things made of plain boxes that look no worse for it close up (Sorting's runs, its rails). The page reads the size from the seventh number.
SMALL = ('sort_row', 'sort_stack', 'desk_off_rail', 'desk_n_rail', 'desk_new_rail', 'game_rack', 'game_boxes', 'desk_off_seat', 'desk_n_seat', 'desk_new_seat')
SITE = ('lid_p', 'lid_w', 'hatch', 'lights3', 'gallery', *(f'art_{i}' for i in range(5)))  # the grounds' fittings and what a pass leaves have a small sheet of their own, so adding one does not pack every other picture again
# In the page itself: the people, and what a new game shows in its first minutes (your office, Mazes, grading, Sorting, the servers, the break room, the ground and its carts).
# Every other picture goes on the `late` sheet, a file beside the page that is asked for once the page runs (src/study/folk.ts); test.py (`weigh`) holds both to their sizes.
# A name here is a whole name, or a prefix that ends in `_`.
EARLY = ('robot_', 'maze_', 'frame_own', 'sort_', 'shelf_', 'desk_n', 'desk_new', 'desk_off', 'desk_s', 'desk_n_rail', 'desk_new_rail', 'desk_off_rail', 'chair_', 'chairs', 'stool',
         'bench', 'bench_long', 'bench_packed1', 'bench_packed2', 'bench_packed3', 'board', 'board_blank', 'boxes', 'boxes2', 'cabinet', 'notices', 'rug', 'runner', 'cheat', 'tray', 'brass', 'bin',
         'env_', 'card_', 'papers', 'rack', 'crac', 'gpu_rig', 'dock', 'crate', 'trolley', 'cart', 'runcart_', 'datacart_', 'handcart_', 'sofa', 'fridge', 'counter', 'cooler', 'round_table',
         'plant', 'plant2', 'lamp', 'post', 'pigeon', 'bush', 'bush2', 'tree1', 'tree2', 'tree3', 'tree4', 'pond', 'picnic', 'fence_', 'gate')
sheet_of = lambda n: 'folk' if n.startswith('p_') else 'river' if n.startswith('r_') else 'site' if n in SITE else 'props' if any(n == e or e.endswith('_') and n.startswith(e) for e in EARLY) else 'late'
OWN = ('site', 'late', 'river')  # sheets with a table of their own (docs/ART.md, "To add a late sheet")
GLOW = ('machine', 'house', 'shop', 'school', 'clinic', 'tower')  # lit from inside: kept as rendered

def shelf(items, width):
    """Rows of pictures, tallest first."""
    x = y = h = 0; at = {}
    for n, im in sorted(items, key=lambda q: (-q[1].height, q[0])):
        if x + im.width > width: x = 0; y += h; h = 0
        at[n] = (x, y); x += im.width + 1; h = max(h, im.height + 1)
    return at, y + h

def pack(src, dst, scale=1.0, quality=80, px=64, gain=(.76, .715, .655), only=''):
    """`gain`: furniture is set down darker and warmer than it was rendered, so that people and lit things stand out from it."""
    meta = json.load(open(os.path.join(src, 'meta.json'))); main = {'px': px * scale, 'at': {}}; total = 0; os.makedirs(os.path.dirname(dst) or '.', exist_ok=True)
    cut = []; small = {}
    for sheet, folk in (('props', False), ('folk', True), ('site', False), ('late', False), ('river', False)):
        if only and sheet != only: continue
        items, marks = [], {}; own = sheet in OWN; out = {'px': px * scale, 'at': {}} if own else main
        for n, (ax, ay) in meta.items():
            if sheet_of(n) != sheet: continue
            im = Image.open(os.path.join(src, n + '.png')).convert('RGBA'); mk = Image.open(os.path.join(src, 'm' + n + '.png')).convert('RGBA') if folk else None
            if not folk:  # a picture cut off by its cell: something solid on the cell's edge shows on the map as a straight line where the thing should end
                A = im.getchannel('A'); w_, h_ = A.size; q = A.load(); edge = max([q[x, y] for x in range(w_) for y in (0, h_ - 1)] + [q[x, y] for y in range(h_) for x in (0, w_ - 1)])
                if edge >= 128 and n not in CUT: cut.append(f'{n} ({edge})')
            # shadows: deep blacks with little cover fade out, so a shadow is a soft pool and its square edge never shows
            a = im.getchannel('A').point(lambda v: 0 if v < 10 else v); im.putalpha(a)
            if not folk and not n.startswith(GLOW): r, g, b, a = im.split(); im = Image.merge('RGBA', (r.point(lambda v: v * gain[0]), g.point(lambda v: v * gain[1]), b.point(lambda v: v * gain[2]), a))
            sc = scale * (.5 if not folk and n.startswith(SMALL) else 1)
            if sc != 1: size = (round(im.width * sc), round(im.height * sc)); im = im.resize(size, Image.LANCZOS); mk = mk and mk.resize(size, Image.LANCZOS)
            b = im.getchannel('A').point(lambda v: 255 if v > 7 else 0).getbbox(); items.append((n, im.crop(b)))
            if folk:  # the mask covers what is solid; where it doesn't, the picture is shadow
                flat = Image.new('RGB', mk.size); flat.paste(mk.convert('RGB'), (0, 0), mk.getchannel('A')); marks[n] = flat.crop(b)
            out['at'][n] = [round(ax * sc) - b[0], round(ay * sc) - b[1], b[2] - b[0], b[3] - b[1]]; small[n] = sc / scale
        w = 1024 if folk else 256 if sheet == 'site' else 1280; at, h = shelf(items, w); big = Image.new('RGBA', (w, h)); m = Image.new('RGB', (w, h))
        for n, im in items: big.paste(im, at[n]); out['at'][n] += list(at[n]) + ([small[n]] if small[n] != 1 else []); folk and m.paste(marks[n], at[n])
        big.save(f'{dst}-{sheet}.webp', quality=quality, method=6, alpha_quality=70); total += os.path.getsize(f'{dst}-{sheet}.webp') if sheet not in ('late', 'river') else 0
        if folk: m.save(f'{dst}-mask.webp', quality=quality, method=6); total += os.path.getsize(f'{dst}-mask.webp')
        print(sheet, len(items), 'pictures', (w, h), {f: os.path.getsize(f) for f in glob.glob(f'{dst}-*.webp')})
        if own and not cut: json.dump(out, open(f'{dst}-{sheet}.json', 'w'), separators=(',', ':'))
    if cut: sys.exit('cut off by their cells (render them again with a taller box or a lower camera, tools/art/render.py): ' + ', '.join(cut))
    if only: return
    json.dump(main, open(dst + '.json', 'w'), separators=(',', ':')); print('all', total, 'bytes;', round(total * 4 / 3 / 1024), 'KB in the page')

if __name__ == '__main__':
    a = sys.argv; opt = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d
    pack(a[1], a[2], opt('--scale', 1.0), opt('--quality', 80), only=opt('--only', ''))
