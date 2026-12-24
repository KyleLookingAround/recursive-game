#!/usr/bin/env python3
"""Frame time, old build against new. Both pages stay open in one browser and take short turns, so the machine's load
falls on both alike, and every frame is painted before the clock stops.

Usage:  python3 tools/frames.py old.html                       dist/index.html against old.html: 90 and 240 minutes, 16 turns of 75 frames
        python3 tools/frames.py old.html a.html b.html         several builds against the first
        python3 tools/frames.py old.html --mins 240 --turns 6  a quick look while iterating
        python3 tools/frames.py old.html --move pan,zoom       while the player's camera moves
        python3 tools/frames.py old.html 'dist/index.html?x'   a page with a query
        python3 tools/frames.py old.html --night               at night, when the lamps and the dark are drawn
        python3 tools/frames.py old.html --dpr 3 --view 393x852   another phone's screen

Make old.html with `npm run build` on the base commit and a copy of dist/index.html, with its dist/*.webp beside it (the pictures that come after the page; each build's has its own name, so several can lie together). Prints the
median, the mean and the 95th percentile of a whole frame, bench closed, and how far the middle half of the turns spread.
The bar for a change of looks is +10%, on the median and on the slowest 5%. On a machine that is doing other work, read
the quiet half: the same figures over the half of the turns in which both pages ran fastest.

The base is always opened twice, and its second copy is the first line of every cell ("the base again"). That line is the
noise: a cell counts only if the base's copy is within 5% of the base on the median and on the slowest 5%. Otherwise the
cell is marked "not settled", and it is run again with more turns: it is neither a pass nor a miss.

Both pages load a save made by this tree's rules. An old page from before a change to the save's version starts a new game
instead, and draws almost nothing. Then give `--old-tree DIR`, a checkout of the base's commit: the base loads a save made
by its own rules. The two labs are then not the same lab (new rules, another lab at 240 minutes), and the figures say
what a player meets, not what the drawing costs. For the bar, add `--same-lab`: the base's save takes every count and
level of the new one that its rules know, and no round's boost runs in either. `--set` then changes both saves (for example
`--set 's.grad=s.st.map(x=>x.built?1:0)'`, every built room passed). Judge that: like for like.

`--set` is done to the save, before the page loads it. Done to the open game, a change is news to it: an old build plays
the graduation shows one after another for rooms set to passed, and sends the camera across the campus while it is timed.

Covers: src/ui/** (what a frame costs)
"""
import argparse, asyncio, json, os, subprocess, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(HERE, 'tests'), os.path.join(HERE, 'tools')]
import golden
import ui_check

# The player's camera, moved every frame: `pan` drags up and down the lab at the home scale, `side` across the campus, `south` holds the south grounds (halls, yard, railway) across the screen, `zoom` pinches between 0.8 and 1.6
# times it, `close` holds still at 1.8 times it. Set as a finger does: the drawn camera follows at once.
MOVES = {'rest': '', 'pan': "c.user=1;c.ts=c.s=s0;c.ux=c.x=x0+20*Math.sin(i/47);c.uy=c.y=y0+150*Math.sin(i/60);",
         'side': "c.user=1;c.ts=c.s=s0;c.ux=c.x=x0+260*Math.sin(i/70);c.uy=c.y=y0+20*Math.sin(i/47);",
         'south': "c.user=1;c.ts=c.s=innerWidth/561;c.ux=c.x=-70+12*Math.sin(i/47);c.uy=c.y=37.6*22-200/c.s;",
         'close': "c.user=1;c.ts=c.s=s0*1.8;c.ux=c.x=x0+40;c.uy=c.y=y0+60;",
         'zoom': "c.user=1;c.ts=c.s=s0*(1.2+.4*Math.sin(i/60));c.ux=c.x=x0;c.uy=c.y=y0;",
         'pinch': "c.user=1;c.ts=c.s=s0*(1.2-.4*Math.cos(Math.PI*(((i/75)|0)+Math.min(1,(i%75)/30))));c.ux=c.x=x0;c.uy=c.y=y0;"}  # in or out for half a second, then held, so the pictures are made again


# One turn of `n` frames. After each frame a pixel is read back, so that the browser paints what the frame asked for there
# and then. Without that it queues many frames' painting and pays for it all in one late frame, which makes the median
# too good and the slowest frames a matter of luck.
TURN = """([n, from]) => { const t = [], c = __g().cam, C = document.querySelectorAll('canvas'), L = [...C].sort((a, b) => b.width * b.height - a.width * a.height)[0].getContext('2d');
  const o = window.__home ||= { s: c.s, x: c.x, y: c.y }, s0 = o.s, x0 = o.x, y0 = o.y;
  for (let i = from; i < from + n; i++) { MOVE const a = __realNow(); __step(1, 1000/60); L.getImageData(0, 0, 1, 1); t.push(__realNow() - a); } return t; }"""


async def ready(browser, page, save, night=False, dpr=2, view=(390, 844)):
    ctx = await browser.new_context(viewport={'width': view[0], 'height': view[1]}, device_scale_factor=dpr, has_touch=True, is_mobile=True, timezone_id='UTC', locale='en-GB')
    await ctx.add_init_script(ui_check.CANVAS_SPY)  # as in the frame budget check, so the numbers compare with it
    await ctx.add_init_script(golden.CLOCK % {'seed': golden.SEED, 't0': golden.ms(golden.NIGHT if night else golden.NOON), 'save':
        "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");localStorage.setItem('recursive-v5-t',String(T0));"})
    path, _, query = page.partition('?'); p = await ctx.new_page(); await p.goto('file://' + os.path.abspath(path) + ('?' + query if query else '')); await p.evaluate("()=>document.fonts.ready"); await golden.ready(p)
    await p.wait_for_timeout(1500)  # pictures decoded
    await p.evaluate("()=>{__step(2,1000/60);if(__g().ui.open)document.getElementById('bhd').click();__step(300,1000/60)}"); return p


# The saves the pages load. Kept from the base's own save in the same lab: its version, what it has revealed and its tallies, which are its rules' own.
EDIT = """const [old, now, same, set] = JSON.parse(require('fs').readFileSync(0, 'utf8')), a = JSON.parse(old), b = JSON.parse(now);
if (same) { for (const k in a.s) if (k in b.s && !['ver', 'rv', 'stats'].includes(k)) a.s[k] = b.s[k]; for (const o of [a, b]) if (o.s.boostT) o.s.boostT = 0; }
for (const o of [a, b]) new Function('s', set)(o.s);
console.log(JSON.stringify([JSON.stringify(a), JSON.stringify(b)]));"""


def edited(old, save, same, js):
    return json.loads(subprocess.check_output(['node', '-e', EDIT], input=json.dumps([old, save, same, js]), text=True))


def at(v, q): return sorted(v)[int(len(v) * q)]


async def main():
    a = argparse.ArgumentParser(); a.add_argument('pages', nargs='+'); a.add_argument('--old-tree', help="a checkout of the base's commit (src, content, node_modules): the base loads a save made by its own rules"); a.add_argument('--set', default='', help='JavaScript done to both saves before the pages load them, with `s` the state'); a.add_argument('--same-lab', action='store_true', help="with --old-tree: the base's save takes the new save's counts and levels, and no round's boost runs in either"); a.add_argument('--mins', default='90,240'); a.add_argument('--turns', type=int, default=16); a.add_argument('--frames', type=int, default=75, help='in a turn'); a.add_argument('--move', default='rest', help='rest, pan, side, close, zoom, pinch, or several with commas'); a.add_argument('--dpr', type=float, default=2, help='device pixels per CSS pixel: most phones are 2, 2.625 or 3 (the map is drawn at 2 at most)'); a.add_argument('--view', default='390x844', help='the window, CSS px'); a.add_argument('--night', action='store_true', help='at one at night by the lab\'s clock')
    o = a.parse_args(); pages = o.pages if len(o.pages) > 1 else o.pages + [os.path.join(HERE, 'dist', 'index.html')]
    if o.same_lab and not o.old_tree: a.error('--same-lab needs --old-tree: without it both builds load the same save already')
    if pages[1] != pages[0]: pages.insert(1, pages[0])  # the base beside itself: what the machine's noise alone makes of this cell
    from playwright.async_api import async_playwright
    for m, move in [(m, v) for m in o.mins.split(',') for v in o.move.split(',')]:
        save = golden.sh('node', 'src/sim/state.ts', m, '--seed', '1').strip(); r = [[] for _ in pages]; old = subprocess.check_output(['node', 'src/sim/state.ts', m, '--seed', '1'], cwd=o.old_tree, text=True).strip() if o.old_tree else save
        if o.set or o.same_lab: old, save = edited(old, save, o.same_lab, o.set)
        async with async_playwright() as pw:
            b = await pw.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'], **({'executable_path': golden.CHROME} if os.path.exists(golden.CHROME) else {}))
            P = [await ready(b, g, old if g == pages[0] else save, o.night, o.dpr, tuple(int(v) for v in o.view.split('x'))) for g in pages]; run = TURN.replace('MOVE', MOVES[move])
            for p in P: await p.evaluate(run, [40, 0])  # warm up
            for i in range(o.turns):
                for k in (range(len(pages)) if i % 2 else reversed(range(len(pages)))): r[k].append(await P[k].evaluate(run, [o.frames, 40 + i * o.frames]))
            await b.close()
        A = [[t for v in x for t in v] for x in r]
        settled = True
        for k in range(1, len(pages)):
            out = []; fig = []
            for n, f in (('median', lambda v: at(v, .5)), ('mean', lambda v: sum(v) / len(v)), ('slowest 5%', lambda v: at(v, .95))):
                D = sorted(f(y) / f(x) - 1 for x, y in zip(r[0], r[k])); fig.append(f(A[k]) / f(A[0]) - 1); out.append(f"{n} {f(A[0]):5.1f} -> {f(A[k]):5.1f} {100 * (f(A[k]) / f(A[0]) - 1):+4.0f}% (turns {100 * D[len(D) // 4]:+.0f}..{100 * D[len(D) * 3 // 4]:+.0f})")
            # the quiet half: the turns in which the old page ran fastest, when least else was running on the machine
            calm = sorted(range(len(r[0])), key=lambda i: at(r[0][i], .5) + at(r[k][i], .5))[:max(1, len(r[0]) // 2)]; q = lambda j, f: sum(f(r[j][i]) for i in calm) / len(calm)
            out.append('quiet half: median %+.0f%%, slowest 5%% %+.0f%%' % tuple(100 * (q(k, f) / q(0, f) - 1) for f in (lambda v: at(v, .5), lambda v: at(v, .95))))
            if k == 1: settled = abs(fig[0]) < .05 and abs(fig[2]) < .05
            print(f"{m:>4} min {move:4} {('the base again' if k == 1 else os.path.basename(pages[k]))[:24]:24} " + '   '.join(out) + ('' if settled else '   NOT SETTLED: the base differs from itself by 5% or more' if k == 1 else '   not settled'), flush=True)

if __name__ == '__main__':
    asyncio.run(main())
