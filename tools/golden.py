#!/usr/bin/env python3
"""Golden screens: render key views at phone size and compare them with the references.

Each view is rendered at 390x844, DPR 2, from a seeded save, on a virtual clock: Math.random,
Date, performance.now, setTimeout and requestAnimationFrame are replaced before the page loads,
so the page only moves when the script steps it. CSS transitions and animations are switched off. The page carries its own Inter and JetBrains Mono
(src/fonts/), so the machine's installed fonts don't matter for the text.

Usage:  python3 tools/golden.py               compare; writes tests/out/golden.html; exit 1 on a change
        python3 tools/golden.py --accept      make the new renders the references (commit them with the change)
        python3 tools/golden.py --report-only compare and write the report, but always exit 0
        python3 tools/golden.py --no-build    skip npm run build (test.py has just built)
        python3 tools/golden.py --only NAME   one view

The references are made with the Chrome for Testing build in tools/chrome-version (tools/chrome.sh fetches it;
CI uses it) and with the repo's own font configuration, tools/golden-fonts/fonts.conf: rendering settings and
fallback order come from fontconfig and differ between machines, so the browser gets this file instead of the
system's. It reads six Ubuntu 24.04 font packages (FONT_DIRS); CI installs them.

Covers: src/** (how the game looks; renders the Vite build in dist/)
"""
import asyncio, html, json, os, shutil, subprocess, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(HERE, 'tests', 'golden')
OUT = os.path.join(HERE, 'tests', 'out')
NEW = os.path.join(OUT, 'golden')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
SEED = 1
NOON, NIGHT = '2026-06-01T12:00:00Z', '2026-06-01T01:00:00Z'  # the lab's clock (night falls by the hour)
FONTS = os.path.join(HERE, 'tools', 'golden-fonts', 'fonts.conf')
FONT_DIRS = ['/usr/share/fonts/opentype/inter', '/usr/share/fonts/truetype/jetbrains-mono', '/usr/share/fonts/truetype/dejavu',
             '/usr/share/fonts/truetype/noto', '/usr/share/fonts/truetype/freefont', '/usr/share/fonts/truetype/liberation']
PIX_TOL = 8          # a pixel counts as changed if any channel moves by more than this
FAIL_SHARE = 0.001   # a view fails if more than this share of its pixels changed

# name: (save minutes or None for a new game, clock, steps of 1/60 s, page action before the steps[, a change to the save `s` before the page loads it])
SHED = "s.rv.shed=true;s.roundT=100;s.shed={price:'76000000',hello:2,at:%s,made:%d,part:%s,line:%d,wait:%d,sent:{%s}};o.ui.open=false"  # a workshop in the save: when built, robots made, the next one, on the line, on the grass, in orders
SHED_AT = (-8, 23.4)  # the middle of its ground (F in src/ui/workshop.ts)
WORKS_AT = "const c=__g().cam,x=%s,y=%s,s=%s;c.user=1;c.ts=c.s=s;c.ux=c.x=x*22-195/s;c.uy=c.y=y*22-260/s"  # the player's camera on a tile
VIEWS = {
    'fresh-intro': (None, NOON, 30, None),
    'fresh':       (None, NOON, 180, "[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start').click()"),
    'save6m':      (6, NOON, 120, None),
    'save12m':     (12, NOON, 120, None),
    'save90m':     (90, NOON, 120, None),
    'save200m':    (200, NOON, 120, None),
    'sheet-servers': (90, NOON, 60, "openRoom('servers')"),
    'night':       (200, NIGHT, 120, None),
    # every room that improves itself has passed its exam: no sim reaches that by 200 minutes with every room in frame, and what a passed room draws (Sorting's belt along
    # every corridor, the opened envelopes) was in no golden when the belt was found to cost a third of a frame (docs/PLAYTESTS.md, "What a passed room costs a frame")
    'passed':      (200, NOON, 120, None, "s.grad=s.st.map(x=>x.built&&x.auto>=3?1:0)"),
    # home shows a third of the place: these two show every room beyond it but the exam room (it stands in the workshop's views). East: the break room and the lounge on the near bank, the servers, power and cooling, Abstraction, Circuits, Drawing and the works
    'east':        (240, NOON, 120, "const c=__g().cam,z=.72;c.user=1;c.ts=c.s=z;c.ux=c.x=27*22-195/z;c.uy=c.y=31.5*22-470/z"),
    # south: the data archive, the rooms below home (Protein folding, GPU kernels, Drawing, Code repair) and the pitch between them
    'south':       (240, NOON, 120, "const c=__g().cam,z=.62;c.user=1;c.ts=c.s=z;c.ux=c.x=9.5*22-195/z;c.uy=c.y=42*22-470/z"),
    # the workshop (docs/founder/PLAN.md, part 3): the shed by the water just built and empty, the line at work with robots waiting on the grass, and an order four tenths built (the hedge maze, between the street and the river)
    'shed-empty':  (90, NOON, 300, WORKS_AT % (SHED_AT + (1.1,)), SHED % ("s.t-60", 0, .1, 0, 0, '')),
    'shed-work':   (90, NOON, 120, WORKS_AT % (SHED_AT + (1.1,)), SHED % ("s.t-9000", 12, .6, 4, 2, 'jetty:3,canopy:3')),
    'order-half':  (90, NOON, 120, WORKS_AT % (-6.2, 7, 1.3), SHED % ("s.t-9000", 14, .6, 4, 0, 'jetty:3,canopy:3,maze:4') + ";s.shed.on='maze'"),
    'ending':      (330, NOON, 60, "showEnding(ending(__g().s))"),
}

# Every browser that opens the page as a file is started with --allow-file-access-from-files: the pictures that come after the page are a file beside it, and without
# the flag a picture from another file makes the map's canvas unreadable (getImageData throws), which is how the checks look at it. On the web both are one origin.
# True once all the 3D look's pictures can be drawn (always true in a page without them). Wait for this before the first frame of any check or render.
READY = "()=>!window.__pics||__pics().ready&&__pics().all!==false"  # `all`: the late sheets that have been asked for are there too


async def ready(page, secs=60):
    """Wait for READY. Asked from here in a loop: the page's own timers and frames are the test clock's, so Playwright's
    wait_for_function would never poll."""
    await page.evaluate("()=>window.__allPics?.()")  # the late sheets come when they are first wanted; what is judged must not depend on when
    for _ in range(secs * 50):
        if await page.evaluate(READY): return
        await asyncio.sleep(.02)
    raise RuntimeError('the map\'s pictures were not there in %d s (a copy of the page needs dist/*.webp beside it)' % secs)

CLOCK = r"""
(() => {
  const SEED = %(seed)d, T0 = %(t0)d;
  window.__seed = SEED; window.__test = true;
  let a = (SEED ^ 0x9E3779B9) >>> 0;
  Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let vt = 0;
  const RD = Date;
  class FD extends RD { constructor(...x) { if (x.length) super(...x); else super(T0 + vt); } static now() { return T0 + vt; } }
  window.Date = FD;
  Object.defineProperty(performance, 'now', { value: () => vt, configurable: true });
  let raf = [], rid = 0, timers = [], tid = 0;
  window.requestAnimationFrame = cb => { raf.push([++rid, cb]); return rid; };
  window.cancelAnimationFrame = id => { raf = raf.filter(r => r[0] !== id); };
  window.setTimeout = (cb, ms, ...args) => { timers.push({ id: ++tid, at: vt + (+ms || 0), cb, args }); return tid; };
  window.clearTimeout = id => { timers = timers.filter(t => t.id !== id); };
  window.setInterval = (cb, ms, ...args) => { const id = ++tid, every = Math.max(1, +ms || 0);
    const run = () => { cb(...args); timers.push({ id, at: vt + every, cb: run, args: [] }); };
    timers.push({ id, at: vt + every, cb: run, args: [] }); return id; };
  window.clearInterval = window.clearTimeout;
  window.__step = (n, dt) => { for (let i = 0; i < n; i++) { vt += dt;
      for (;;) { timers.sort((x, y) => x.at - y.at || x.id - y.id); const t = timers[0]; if (!t || t.at > vt) break; timers.shift(); t.cb(...t.args); }
      const q = raf; raf = []; q.forEach(r => r[1](vt)); } };
  window.__sleep = ms => { vt += ms; }; // the clock moves on (or back) and no frame comes: a computer asleep
  // CSS transitions and animations run on real time, and some move what the canvas measures: switch them off
  document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style');
    st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.appendChild(st); });
  %(save)s
})();
"""


def sh(*cmd):
    return subprocess.check_output(cmd, cwd=HERE, text=True)


def page_file():
    return 'file://' + os.path.join(HERE, 'dist', 'index.html')  # the Vite build: the page, with its late pictures beside it


def watch_errors(page, errors):
    """Collect page errors and console errors into `errors`. The game's frame guard catches exceptions and logs them
    with console.error, so a caught exception fails the checks too (Round 5: one hid in every session)."""
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append('console.error: ' + m.text) if m.type == 'error' else None)


def ms(iso):
    from datetime import datetime
    return int(datetime.fromisoformat(iso.replace('Z', '+00:00')).timestamp() * 1000)


async def render(browser, url, name, saves):
    mins, clock, steps, action, *edit = VIEWS[name]
    save = ''
    if mins is not None:
        save = ("localStorage.setItem('recursive-v5'," + json.dumps(saves[mins]) + ");"
                "localStorage.setItem('recursive-v5-t',String(T0));")
        if edit: save += "{const o=JSON.parse(localStorage.getItem('recursive-v5')),s=o.s;" + edit[0] + ";localStorage.setItem('recursive-v5',JSON.stringify(o));}"
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                    has_touch=True, is_mobile=True, timezone_id='UTC', locale='en-GB')
    await ctx.add_init_script(CLOCK % {'seed': SEED, 't0': ms(clock), 'save': save})
    page = await ctx.new_page()
    errors = []
    watch_errors(page, errors)
    await page.goto(url)
    await page.evaluate("()=>document.fonts.ready")
    await ready(page)  # the map's pictures are decoded: a sign from the page, not a number of frames (a busy machine once rendered rooms with nothing in them)
    await page.evaluate("()=>__step(2,1000/60)")
    if action:
        await page.evaluate("()=>{" + action + "}")
    await page.evaluate(f"()=>__step({steps},1000/60)")
    path = os.path.join(NEW, name + '.png')
    await page.screenshot(path=path, animations='disabled', caret='hide')
    await ctx.close()
    return path, errors


def compare(a, b, diff_path):
    """Share of pixels that changed by more than PIX_TOL in any channel; writes a diff image."""
    from PIL import Image, ImageChops
    A, B = Image.open(a).convert('RGB'), Image.open(b).convert('RGB')
    if A.size != B.size:
        return 1.0
    d = ImageChops.difference(A, B)
    mask = d.convert('L').point(lambda v: 255 if v > PIX_TOL else 0)  # luminance of the difference
    # convert('L') can hide a change in one channel, so also check each channel
    for ch in d.split():
        mask = ImageChops.lighter(mask, ch.point(lambda v: 255 if v > PIX_TOL else 0))
    changed = mask.histogram()[255]
    shown = Image.blend(A.convert('L').convert('RGB'), Image.new('RGB', A.size, (0, 0, 0)), 0.6)
    shown.paste((255, 60, 60), mask=mask)
    shown.save(diff_path)
    return changed / (A.size[0] * A.size[1])


def report(rows):
    rows = sorted(rows, key=lambda r: -r['share'])
    out = ['<!doctype html><meta charset="utf-8"><title>Golden screens</title><style>',
           'body{background:#101214;color:#f4f5f6;font:14px Inter,sans-serif;margin:20px}',  # report page, not the game
           'h2{font:600 15px "JetBrains Mono",monospace;margin:24px 0 8px}.bad{color:#e5534b}.ok{color:#7cc79a}',
           'img{width:260px;border:1px solid #2e3034;margin-right:8px}figure{display:inline-block;margin:0}',
           'figcaption{color:#8c8e91;font-size:12px}</style><h1>Golden screens</h1>',
           f'<p>Pixel tolerance {PIX_TOL}, a view fails above {FAIL_SHARE:.2%} changed. Sorted by how much changed.</p>']
    for r in rows:
        cls = 'bad' if r['fail'] else 'ok'
        out.append(f"<h2 class='{cls}'>{html.escape(r['name'])}: {r['status']}</h2><div>")
        for cap, p in (('reference', r['ref']), ('new', r['new']), ('changed pixels', r['diff'])):
            if p and os.path.exists(p):
                out.append(f"<figure><img src='{html.escape(os.path.relpath(p, OUT))}'><figcaption>{cap}</figcaption></figure>")
        out.append('</div>')
    open(os.path.join(OUT, 'golden.html'), 'w').write('\n'.join(out))


async def main():
    from playwright.async_api import async_playwright
    args = sys.argv[1:]
    accept, report_only = '--accept' in args, '--report-only' in args
    names = [args[args.index('--only') + 1]] if '--only' in args else list(VIEWS)
    if '--no-build' not in args:
        sh('npm', 'run', '--silent', 'build')
    url = page_file()
    os.makedirs(NEW, exist_ok=True)
    saves = {m: sh('node', 'src/sim/state.ts', str(m), '--seed', str(SEED)).strip()
             for m in sorted({VIEWS[n][0] for n in names if VIEWS[n][0] is not None})}
    rows, failed = [], 0
    async with async_playwright() as p:
        opts = {'executable_path': CHROME} if os.path.exists(CHROME) else {}
        missing = [d for d in FONT_DIRS if not os.path.isdir(d)]
        if missing:
            print('golden fonts missing (renders will differ): ' + ', '.join(missing) + '\n  sudo apt-get install -y fonts-inter '
                  'fonts-jetbrains-mono fonts-dejavu-core fonts-noto-color-emoji fonts-freefont-ttf fonts-liberation')
        browser = await p.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files', '--font-render-hinting=none'], env={**os.environ, 'FONTCONFIG_FILE': FONTS}, **opts)
        pinned = open(os.path.join(HERE, 'tools', 'chrome-version')).read().strip()
        print(f'golden browser {browser.version}' + ('' if browser.version == pinned else
              f' (references were made with {pinned}: run with CHROME=$(tools/chrome.sh) for a fair comparison)'))
        for name in names:
            new, errors = await render(browser, url, name, saves)
            ref = os.path.join(REF, name + '.png')
            diff = os.path.join(NEW, name + '-diff.png')
            row = {'name': name, 'new': new, 'ref': ref, 'diff': None, 'share': 0.0, 'fail': False}
            if errors:
                row.update(fail=True, share=2.0, status='page errors: ' + '; '.join(errors))
            elif accept:
                os.makedirs(REF, exist_ok=True)
                shutil.copy(new, ref)
                row['status'] = 'accepted'
            elif not os.path.exists(ref):
                row.update(fail=True, share=1.5, status='no reference (run with --accept)')
            else:
                share = compare(ref, new, diff)
                row.update(diff=diff, share=share, fail=share > FAIL_SHARE,
                           status=f'{share:.3%} changed' + (' FAIL' if share > FAIL_SHARE else ''))
            failed += row['fail']
            rows.append(row)
            print(f"golden {name:14} {row['status']}")
        await browser.close()
    report(rows)
    print(f'golden report: {os.path.relpath(os.path.join(OUT, "golden.html"), HERE)}')
    if failed and not report_only:
        print(f'GOLDEN FAILURES: {failed} (if intended, rerun with --accept and look at the new renders)')
        sys.exit(1)


if __name__ == '__main__':
    asyncio.run(main())
