#!/usr/bin/env python3
"""Looks: shoot the game at fixed moments, and put two builds side by side (docs/ART.md).

Usage:  python3 tools/looks.py shoot before            every look into tests/out/looks/before/ (renders dist/: build first)
        python3 tools/looks.py shoot after 90 rain     only the looks whose name contains one of these words
        python3 tools/looks.py shoot before --page old.html   render another build's page instead of dist/
        python3 tools/looks.py sheet before after      contact sheet of the pairs: tests/out/looks/before-after.png
        python3 tools/looks.py pair before after 90-home docs/playtests/img/x.png   one pair, phone size, as a small PNG

        python3 tools/looks.py strip before after out.png 12-home 90-home 200-home   the map alone, a row a look, to show on a phone
        python3 tools/looks.py stack before after out.png 200-map   before above after at a phone's width

Seeded saves on golden.py's virtual clock, so the same look is the same moment in both builds. A save is made once
per version of the rules and content (tests/out/looks/saves-*/).

Covers: src/** (how the game looks)
"""
import asyncio, glob, hashlib, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from golden import CHROME, CLOCK, FONTS, NIGHT, NOON, HERE, ms, page_file, ready, sh, watch_errors

OUT = os.path.join(HERE, 'tests', 'out', 'looks')
IN, OUT_ = "document.getElementById('zIn').click()", "document.getElementById('zOut').click()"
BENCH = "document.getElementById('revBtn').click()"
SKY = r"""(want) => { const g = __g(), s = g.s; s.t = Math.floor(s.t / 600) * 600 + 300;
  for (let w = 1; w < 20000; w++) { s.wseed = w; if (g.derive(s).rain > 0.6) return w; } return 0; }"""  # a weather seed that rains now
COMPUTE = "{const s=__g().s;s.racks=4;s.bots=2;document.getElementById('toast').style.visibility='hidden'}"  # a few racks for a lab of agents
DATA = "{const s=__g().s;s.data=0;s.curators=0;s.licenses=0;s.crawlers=0;document.getElementById('toast').style.visibility='hidden'}"  # the archive is empty and little comes in
NAMES = {'fresh-map': 'a new lab', '50-mild': 'a little short of compute', '50-compute': 'short of compute', '50-data': 'out of data', '50-compute-n': 'short of compute, night', '50-data-n': 'out of data, night', '50-night': 'nothing short, night', '200-data': 'out of data, 200 minutes'}
def at(x, y, s):  # the player's camera on a tile, at a scale
    return "{const g=__g();g.cam.user=1;g.cam.ts=g.cam.s=%s;g.cam.ux=g.cam.x=%s*22-195/%s;g.cam.uy=g.cam.y=%s*22-250/%s;}" % (s, x, s, y, s)
# name: (save minutes or None for a new game, clock, action before the steps)
LOOKS = {
    'fresh-home':   (None, NOON, "[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start').click()"),
    'fresh-map':    (None, NOON, "[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start').click();__g().s.rounds=3;closeBench"),
    '10-home':      (10, NOON, "closeBench"),
    '45-home':      (45, NOON, "closeBench;document.getElementById('toast').style.visibility='hidden'"),
    '90-map':       (90, NOON, "closeBench;document.getElementById('toast').style.visibility='hidden'"),
    '12-home':      (12, NOON, None),
    '12-closed':    (12, NOON, "closeBench"),
    '50-closed':    (50, NOON, "closeBench"),
    '90-home':      (90, NOON, "closeBench"),
    '90-bench':     (90, NOON, None),
    '90-in':        (90, NOON, "closeBench;" + at(5, 7, 1.9)),
    '90-mid':       (90, NOON, "closeBench;" + at(6, 15, 1.9)),
    '90-sheet':     (90, NOON, "openRoom('servers')"),
    '50-compute':   (50, NOON, "closeBench;" + COMPUTE),
    '50-mild':      (50, NOON, "closeBench;{const s=__g().s;s.racks=6;s.bots=0;s.st[2].agents=0;document.getElementById('toast').style.visibility='hidden'}"),  # about 15% short
    '50-data':      (50, NOON, "closeBench;" + DATA),
    '50-compute-n': (50, NIGHT, "closeBench;" + COMPUTE),
    '50-data-n':    (50, NIGHT, "closeBench;" + DATA),
    '50-night':     (50, NIGHT, "closeBench"),  # a fed lab at night, beside the starved ones
    '200-data':     (200, NOON, "closeBench;" + DATA),
    '160-home':     (160, NOON, "closeBench"),
    '160-top':      (160, NOON, "closeBench;" + at(9, 7, .86)),
    '200-home':     (200, NOON, "closeBench"),
    '200-over':     (200, NOON, "closeBench;document.getElementById('toast').style.visibility='hidden';for(let i=0;i<14&&!__over();i++){document.getElementById('zFit').click();__step(20,16)}"),  # Fit's whole campus
    '200-map':      (200, NOON, "closeBench;document.getElementById('toast').style.visibility='hidden'"),  # the map with no hint over it, to show
    '200-out':      (200, NOON, "closeBench;" + at(9, 18, .55)),
    '200-campus':   (200, NOON, "closeBench;" + at(9, 42, .86)),
    '200-north':    (200, NOON, "closeBench;" + at(7, -4, .86)),
    '200-hall':     (200, NOON, "closeBench;" + at(9, 15, 1.9)),
    '200-night':    (200, NIGHT, "closeBench"),
    '200-hot':      (200, NOON, "closeBench;" + at(4, -1, 1.1) + "__g().s.recyc=0;__g().s.chillers=1"),  # overheating
    '200-rain':     (200, NOON, "closeBench;" + at(4, -1, 1.1) + "(" + SKY + ")('rain')"),
    '175-wait':     (175, NOON, "closeBench"),  # GPU kernels' plot, not open yet
    '225-games':    (225, NOON, "closeBench;document.getElementById('toast').style.visibility='hidden'"),  # the map with no hint over it, to show
    '225-seven':    (225, NOON, "closeBench;" + at(12, 26, 1.5)),
    '225-evals':    (225, NOON, "closeBench;" + at(3.4, -6, 2.2)),
    '225-evals-n':  (225, NIGHT, "closeBench;" + at(3.4, -6, 2.2)),
    '240-checks':   (240, NOON, "closeBench;[2,5,8].forEach(k=>__g().s.grad[k]=1);" + at(4, 10, 2)),
    '240-low':      (240, NOON, "closeBench;" + at(9, 26, .86)),
}

def saves(mins):
    rules = hashlib.sha1(b''.join(open(f, 'rb').read() for f in sorted(glob.glob(os.path.join(HERE, 'src/sim/*.ts')) + glob.glob(os.path.join(HERE, 'src/data/*.ts')) + glob.glob(os.path.join(HERE, 'content/*.json'))))).hexdigest()[:10]
    d = os.path.join(OUT, 'saves-' + rules); os.makedirs(d, exist_ok=True); out = {}
    for m in sorted(mins):
        f = os.path.join(d, f'{m}.json')
        if not os.path.exists(f): 
            open(f + str(os.getpid()), 'w').write(sh('node', 'src/sim/state.ts', str(m), '--seed', '1').strip()); os.replace(f + str(os.getpid()), f)  # whole or not at all: two runs may share it
        out[m] = open(f).read()
    return out

async def shoot(tag, only, page=None):
    from playwright.async_api import async_playwright
    names = [n for n in LOOKS if not only or any(o in n for o in only)]
    sv = saves({LOOKS[n][0] for n in names if LOOKS[n][0] is not None})
    d = os.path.join(OUT, tag); os.makedirs(d, exist_ok=True)
    async with async_playwright() as p:
        opts = {'executable_path': CHROME} if os.path.exists(CHROME) else {}
        b = await p.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files', '--font-render-hinting=none'], env={**os.environ, 'FONTCONFIG_FILE': FONTS}, **opts)
        for n in names:
            mins, clock, action = LOOKS[n]
            save = '' if mins is None else ("localStorage.setItem('recursive-v5'," + json.dumps(sv[mins]) + ");localStorage.setItem('recursive-v5-t',String(T0));")
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id='UTC', locale='en-GB')
            await ctx.add_init_script(CLOCK % {'seed': 1, 't0': ms(clock), 'save': save})
            pg = await ctx.new_page(); errors = []; watch_errors(pg, errors)
            await pg.goto('file://' + os.path.abspath(page) if page else page_file()); await pg.evaluate("()=>document.fonts.ready"); await ready(pg); await pg.evaluate("()=>__step(2,1000/60)")
            if action: await pg.evaluate("()=>{" + action.replace('closeBench', "if(__g().ui.open)document.getElementById('bhd').click()") + "}")
            await pg.evaluate("()=>__step(239,1000/60)"); await pg.wait_for_timeout(100)  # closing the bench resizes the map's canvas, which clears it: the browser says so on its own clock,
            await pg.evaluate("()=>__step(1,1000/60)")  # so the last frame is drawn after it (without this, about one shot in four was blank)
            await pg.screenshot(path=os.path.join(d, n + '.png'), animations='disabled', caret='hide')
            print(n, 'ERRORS ' + '; '.join(errors) if errors else 'ok', flush=True)
            await ctx.close()
        await b.close()

def small(im, path):
    """A palette PNG that keeps the few blues and greens (a plain median cut turns them grey)."""
    from PIL import Image
    im.quantize(256, Image.Quantize.MAXCOVERAGE, kmeans=2, dither=Image.Dither.NONE).save(path, optimize=True)

def pair(a, b, name, path, w=390):
    from PIL import Image, ImageDraw
    ims = [Image.open(os.path.join(OUT, t, name + '.png')).convert('RGB') for t in (a, b)]
    h = round(ims[0].height * w / ims[0].width); out = Image.new('RGB', (2 * w + 8, h), (244, 245, 246))
    for i, im in enumerate(ims): out.paste(im.resize((w, h), Image.LANCZOS), (i * (w + 8), 0))
    if path: small(out, path)
    return out

def sheet(a, b):
    from PIL import Image
    names = [n for n in LOOKS if all(os.path.exists(os.path.join(OUT, t, n + '.png')) for t in (a, b))]
    ps = [pair(a, b, n, None, 260) for n in names]; cols = 3; w, h = ps[0].size
    out = Image.new('RGB', (cols * (w + 20), -(-len(ps) // cols) * (h + 20)), (60, 60, 64))
    for i, im in enumerate(ps): out.paste(im, ((i % cols) * (w + 20), i // cols * (h + 20)))
    path = os.path.join(OUT, f'{a}-{b}.png'); out.save(path); print(path)

def strip(a, b, path, *names):
    """Before and after in two columns, the map only (no HUD), labelled, one row a look."""
    from PIL import Image, ImageDraw, ImageFont
    w, top, bot = 385, 217, 775; h = round((bot - top) * w / 390)
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
    out = Image.new('RGB', (2 * w + 10, 40 + len(names) * (h + 40)), (16, 18, 20)); d = ImageDraw.Draw(out)
    d.text((w / 2, 20), 'before', (140, 142, 145), font, 'mm'); d.text((w * 1.5 + 10, 20), 'after', (237, 115, 31), font, 'mm')
    for i, n in enumerate(names):
        y = 40 + i * (h + 40); d.text((w + 5, y + 18), NAMES.get(n, n.split('-')[0] + ' minutes'), (244, 245, 246), font, 'mm')
        for j, t in enumerate((a, b)):
            im = Image.open(os.path.join(OUT, t, n + '.png')).convert('RGB'); out.paste(im.crop((0, top * 2, 780, bot * 2)).resize((w, h), Image.LANCZOS), (j * (w + 10), y + 36))
    small(out, path)

def stack(a, b, path, name, top='217', bottom='680'):
    """Before above after at a phone's full width: the one image to show the owner. top, bottom: the crop in CSS px."""
    from PIL import Image, ImageDraw, ImageFont
    y0, y1 = int(top) * 2, int(bottom) * 2; h = y1 - y0; font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
    out = Image.new('RGB', (780, 2 * (h + 60)), (16, 18, 20)); d = ImageDraw.Draw(out)
    for i, (t, col) in enumerate(((a, (140, 142, 145)), (b, (237, 115, 31)))):
        d.text((390, i * (h + 60) + 30), ('before', 'after')[i], col, font, 'mm')
        out.paste(Image.open(os.path.join(OUT, t, name + '.png')).convert('RGB').crop((0, y0, 780, y1)), (0, i * (h + 60) + 60))
    small(out, path)

if __name__ == '__main__':
    cmd, *r = sys.argv[1:] or ['']
    page = r.pop(r.index('--page') + 1) if '--page' in r else None
    r = [x for x in r if x != '--page']
    if cmd == 'shoot' and r: asyncio.run(shoot(r[0], r[1:], page))
    elif cmd == 'stack' and len(r) in (4, 6): stack(*r)
    elif cmd == 'strip' and len(r) > 3: strip(*r)
    elif cmd == 'sheet' and len(r) == 2: sheet(*r)
    elif cmd == 'pair' and len(r) == 4: pair(*r)
    else: sys.exit(__doc__)
