#!/usr/bin/env python3
"""Stills of the interface, for judging a change to it by eye before it ships.

Renders named views of the built page at 390x844, DPR 2, from seeded saves on the goldens' virtual clock, so two
builds can be put side by side at the same moment.

Usage:  python3 tools/uistills.py shoot TAG [--query '?ui'] [--mins 3,45,240] [--views home,closed,sheet]
            writes tests/out/ui/TAG/<view>-<minutes>.png from dist/index.html (run npm run build first)
        python3 tools/uistills.py pair BEFORE AFTER OUT.jpg [--mins ..] [--views ..]
            one sheet: a row per view and minute, BEFORE on the left and AFTER on the right, at phone size
        python3 tools/uistills.py strip TAG OUT.jpg [--mins ..] [--views ..]
            one sheet of a single tag: a row per view, a column per minute

Covers: nothing (a tool for looking; no check reads its output)
"""
import asyncio, json, os, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'tools'))
import golden  # noqa: E402  the virtual clock and the fonts

OUT = os.path.join(HERE, 'tests', 'out', 'ui')
# view: the page action before the last steps
VIEWS = {
    'home': "if(__g().ui.open)document.getElementById('bhd').click()",
    'bench': "if(!__g().ui.open)document.getElementById('revBtn').click()",
    'sheet': "openRoom('s0')",
    'servers': "openRoom(__g().s.rooms.servers?'servers':'grading')",
    'grading': "openRoom('grading')",
    'office': "openRoom('office')",
    'data': "openRoom(__g().s.rooms.data?'data':'grading')",
    'power': "openRoom(__g().s.rooms.power?'power':'grading')",
    'cooling': "openRoom(__g().s.rooms.cooling?'cooling':'grading')",
    'break': "openRoom(__g().s.rooms.break?'break':'grading')",
    'hall': "openRoom(__g().s.rooms.hall?'hall':'grading')",
    'evals': "openRoom(__g().s.st.some(x=>x.auto>2)?'evals':'grading')",
    'lounge': "openRoom(__g().s.rooms.lounge?'lounge':'break')",
    'last': "openRoom('s'+(__g().s.st.filter(x=>x.built).length-1))",
    'menu': "document.getElementById('brand').click()",
    'notes': "document.getElementById('log').click()",
    'record': "document.getElementById('chipH').click()",
}


def opt(args, name, default):
    return args[args.index(name) + 1] if name in args else default


async def shoot(tag, mins, views, query):
    from playwright.async_api import async_playwright
    dest = os.path.join(OUT, tag)
    os.makedirs(dest, exist_ok=True)
    saves = {m: golden.sh('node', 'src/sim/state.ts', str(m), '--seed', '1').strip() for m in mins if m}
    url = golden.page_file() + query
    async with async_playwright() as p:
        o = {'executable_path': golden.CHROME} if os.path.exists(golden.CHROME) else {}
        b = await p.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files', '--font-render-hinting=none'],
                                    env={**os.environ, 'FONTCONFIG_FILE': golden.FONTS}, **o)
        for m in mins:
            for v in views:
                save = ("localStorage.setItem('recursive-v5'," + json.dumps(saves[m]) + ");"
                        "localStorage.setItem('recursive-v5-t',String(T0));") if m else ''
                ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                          has_touch=True, is_mobile=True, timezone_id='UTC', locale='en-GB')
                await ctx.add_init_script(golden.CLOCK % {'seed': 1, 't0': golden.ms(golden.NOON), 'save': save})
                pg = await ctx.new_page()
                errs = []
                golden.watch_errors(pg, errs)
                await pg.goto(url)
                await pg.evaluate("()=>document.fonts.ready")
                await golden.ready(pg)
                await pg.evaluate("()=>__step(2,1000/60)")
                if not m:
                    await pg.evaluate("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start');if(b)b.click()}")
                await pg.evaluate("()=>__step(120,1000/60)")
                if VIEWS[v]:
                    await pg.evaluate("()=>{" + VIEWS[v] + "}")
                await pg.evaluate("()=>__step(60,1000/60)")
                await pg.wait_for_timeout(60)  # a resize observer answers in real time: let it, then draw again
                await pg.evaluate("()=>__step(4,1000/60)")
                path = os.path.join(dest, f'{v}-{m}.png')
                await pg.screenshot(path=path, animations='disabled', caret='hide')
                print(os.path.relpath(path, HERE), ('ERRORS: ' + '; '.join(errs[:2])) if errs else '')
                await ctx.close()
        await b.close()


def sheet(cols, out, labels, scale=1.0):
    """cols: a list of rows, each a list of image paths. Writes one JPEG with a label over each picture."""
    from PIL import Image, ImageDraw
    w, h, pad, top = int(390 * scale), int(844 * scale), 10, 18
    n = max(len(r) for r in cols)
    im = Image.new('RGB', (pad + n * (w + pad), pad + len(cols) * (h + top + pad)), (8, 8, 9))
    d = ImageDraw.Draw(im)
    for y, row in enumerate(cols):
        for x, p in enumerate(row):
            px, py = pad + x * (w + pad), pad + y * (h + top + pad)
            d.text((px, py), labels[y][x], fill=(200, 200, 200))
            if os.path.exists(p):
                im.paste(Image.open(p).convert('RGB').resize((w, h), Image.LANCZOS), (px, py + top))
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    im.save(out, quality=82)
    print(out)


def main():
    a = sys.argv[1:]
    mins = [int(x) for x in opt(a, '--mins', '3,45,240').split(',')]
    views = opt(a, '--views', 'home,sheet,bench').split(',')
    f = lambda tag, v, m: os.path.join(OUT, tag, f'{v}-{m}.png')
    if a and a[0] == 'shoot':
        asyncio.run(shoot(a[1], mins, views, opt(a, '--query', '')))
    elif a and a[0] == 'pair':
        rows = [[f(a[1], v, m), f(a[2], v, m)] for v in views for m in mins]
        sheet(rows, a[3], [[f'{a[1]} {v} {m} min', f'{a[2]} {v} {m} min'] for v in views for m in mins])
    elif a and a[0] == 'strip':
        sheet([[f(a[1], v, m) for m in mins] for v in views], a[2], [[f'{a[1]} {v} {m} min' for m in mins] for v in views])
    else:
        print(__doc__)


if __name__ == '__main__':
    main()
