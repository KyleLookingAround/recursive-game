#!/usr/bin/env python3
"""Looks: shoot the game at fixed moments, and put two builds side by side (docs/ART.md).

Usage:  python3 tools/looks.py shoot before            every look into tests/out/looks/before/ (renders dist/: build first)
        python3 tools/looks.py shoot after 90 rain     only the looks whose name contains one of these words
        python3 tools/looks.py sheet before after      contact sheet of the pairs: tests/out/looks/before-after.png
        python3 tools/looks.py pair before after 90-home docs/playtests/img/x.png   one pair, phone size, as a small PNG

Seeded saves on golden.py's virtual clock, so the same look is the same moment in both builds. A save is made once
per rules version (tests/out/looks/saves/); delete that folder after a change to the rules or the save version.

Covers: src/** (how the game looks)
"""
import asyncio, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from golden import CHROME, CLOCK, FONTS, NIGHT, NOON, HERE, ms, page_file, sh, watch_errors

OUT = os.path.join(HERE, 'tests', 'out', 'looks')
IN, OUT_ = "document.getElementById('zIn').click()", "document.getElementById('zOut').click()"
BENCH = "document.getElementById('revBtn').click()"
SKY = r"""(want) => { const g = __g(), s = g.s; s.t = Math.floor(s.t / 600) * 600 + 300;
  for (let w = 1; w < 20000; w++) { s.wseed = w; if (g.derive(s).rain > 0.6) return w; } return 0; }"""  # a weather seed that rains now
def at(x, y, s):  # the player's camera on a tile, at a scale
    return "{const g=__g();g.cam.user=1;g.cam.ts=g.cam.s=%s;g.cam.ux=g.cam.x=%s*22-195/%s;g.cam.uy=g.cam.y=%s*22-250/%s;}" % (s, x, s, y, s)
# name: (save minutes or None for a new game, clock, action before the steps)
LOOKS = {
    'fresh-home':   (None, NOON, "[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start').click()"),
    '12-home':      (12, NOON, None),
    '12-closed':    (12, NOON, "closeBench"),
    '50-closed':    (50, NOON, "closeBench"),
    '90-home':      (90, NOON, "closeBench"),
    '90-bench':     (90, NOON, None),
    '90-in':        (90, NOON, "closeBench;" + at(5, 7, 1.9)),
    '90-mid':       (90, NOON, "closeBench;" + at(6, 15, 1.9)),
    '90-sheet':     (90, NOON, "openRoom('servers')"),
    '90-starved':   (90, NOON, "closeBench;" + at(9, 9, .86) + "const s=__g().s;s.data=0;s.curators=0;s.licenses=0;s.crawlers=0"),
    '160-home':     (160, NOON, "closeBench"),
    '160-top':      (160, NOON, "closeBench;" + at(9, 7, .86)),
    '200-home':     (200, NOON, "closeBench"),
    '200-out':      (200, NOON, "closeBench;" + at(9, 18, .55)),
    '200-campus':   (200, NOON, "closeBench;" + at(9, 42, .86)),
    '200-north':    (200, NOON, "closeBench;" + at(7, -4, .86)),
    '200-hall':     (200, NOON, "closeBench;" + at(9, 15, 1.9)),
    '200-night':    (200, NIGHT, "closeBench"),
    '200-hot':      (200, NOON, "closeBench;" + at(4, -1, 1.1) + "__g().s.recyc=0;__g().s.chillers=1"),  # overheating
    '200-rain':     (200, NOON, "closeBench;" + at(4, -1, 1.1) + "(" + SKY + ")('rain')"),
    '240-low':      (240, NOON, "closeBench;" + at(9, 26, .86)),
}

def saves(mins):
    d = os.path.join(OUT, 'saves'); os.makedirs(d, exist_ok=True); out = {}
    for m in sorted(mins):
        f = os.path.join(d, f'{m}.json')
        if not os.path.exists(f): open(f, 'w').write(sh('node', 'src/sim/state.ts', str(m), '--seed', '1').strip())
        out[m] = open(f).read()
    return out

async def shoot(tag, only):
    from playwright.async_api import async_playwright
    names = [n for n in LOOKS if not only or any(o in n for o in only)]
    sv = saves({LOOKS[n][0] for n in names if LOOKS[n][0] is not None})
    d = os.path.join(OUT, tag); os.makedirs(d, exist_ok=True)
    async with async_playwright() as p:
        opts = {'executable_path': CHROME} if os.path.exists(CHROME) else {}
        b = await p.chromium.launch(args=['--no-sandbox', '--font-render-hinting=none'], env={**os.environ, 'FONTCONFIG_FILE': FONTS}, **opts)
        for n in names:
            mins, clock, action = LOOKS[n]
            save = '' if mins is None else ("localStorage.setItem('recursive-v5'," + json.dumps(sv[mins]) + ");localStorage.setItem('recursive-v5-t',String(T0));")
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id='UTC', locale='en-GB')
            await ctx.add_init_script(CLOCK % {'seed': 1, 't0': ms(clock), 'save': save})
            pg = await ctx.new_page(); errors = []; watch_errors(pg, errors)
            await pg.goto(page_file()); await pg.evaluate("()=>document.fonts.ready"); await pg.evaluate("()=>__step(2,1000/60)")
            if action: await pg.evaluate("()=>{" + action.replace('closeBench', "if(__g().ui.open)document.getElementById('bhd').click()") + "}")
            await pg.evaluate("()=>__step(240,1000/60)")
            await pg.screenshot(path=os.path.join(d, n + '.png'), animations='disabled', caret='hide')
            print(n, 'ERRORS ' + '; '.join(errors) if errors else 'ok', flush=True)
            await ctx.close()
        await b.close()

def pair(a, b, name, path, w=390):
    from PIL import Image, ImageDraw
    ims = [Image.open(os.path.join(OUT, t, name + '.png')).convert('RGB') for t in (a, b)]
    h = round(ims[0].height * w / ims[0].width); out = Image.new('RGB', (2 * w + 8, h), (244, 245, 246))
    for i, im in enumerate(ims): out.paste(im.resize((w, h), Image.LANCZOS), (i * (w + 8), 0))
    out.quantize(200).save(path, optimize=True) if path else None
    return out

def sheet(a, b):
    from PIL import Image
    names = [n for n in LOOKS if all(os.path.exists(os.path.join(OUT, t, n + '.png')) for t in (a, b))]
    ps = [pair(a, b, n, None, 260) for n in names]; cols = 3; w, h = ps[0].size
    out = Image.new('RGB', (cols * (w + 20), -(-len(ps) // cols) * (h + 20)), (60, 60, 64))
    for i, im in enumerate(ps): out.paste(im, ((i % cols) * (w + 20), i // cols * (h + 20)))
    path = os.path.join(OUT, f'{a}-{b}.png'); out.save(path); print(path)

if __name__ == '__main__':
    cmd, *r = sys.argv[1:] or ['']
    if cmd == 'shoot' and r: asyncio.run(shoot(r[0], r[1:]))
    elif cmd == 'sheet' and len(r) == 2: sheet(*r)
    elif cmd == 'pair' and len(r) == 4: pair(*r)
    else: sys.exit(__doc__)
