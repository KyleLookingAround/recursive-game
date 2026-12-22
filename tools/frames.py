#!/usr/bin/env python3
"""Frame time, old build against new, in alternating pairs, so the machine's load falls on both alike.

Usage:  python3 tools/frames.py old.html                       dist/index.html against old.html: 90 and 240 minutes, 7 pairs, 1200 frames
        python3 tools/frames.py old.html new.html more.html    several builds at once, each against the first
        python3 tools/frames.py old.html --mins 240 --pairs 3 --frames 300      a quick look while iterating
        python3 tools/frames.py old.html --move pan,zoom       while the player's camera moves

Make old.html with `npm run build` on the base commit and a copy of dist/index.html (one self-contained page). Prints the
median, mean and 95th percentile of a whole frame, bench closed, each pair's change and the middle one (the steadiest
figure on a busy machine). Read the mean as well as the
median: painting is paid in a few late frames, so the median alone hides it. The bar for a change of looks is +10%.

Covers: src/ui/** (what a frame costs)
"""
import argparse, asyncio, json, os, statistics as st, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(HERE, 'tests'), os.path.join(HERE, 'tools')]
import golden
import ui_check

# The player's camera, moved every frame: `pan` drags up and down the lab at the home scale, `side` across the campus, `zoom` pinches between 0.8 and 1.6
# times it. Set as a finger does: the drawn camera follows at once.
MOVES = {'rest': '', 'pan': "c.user=1;c.ts=c.s=s0;c.ux=c.x=x0+20*Math.sin(i/47);c.uy=c.y=y0+150*Math.sin(i/60);",
         'side': "c.user=1;c.ts=c.s=s0;c.ux=c.x=x0+260*Math.sin(i/70);c.uy=c.y=y0+20*Math.sin(i/47);",
         'zoom': "c.user=1;c.ts=c.s=s0*(1.2+.4*Math.sin(i/60));c.ux=c.x=x0;c.uy=c.y=y0;"}
RUN = """(n) => { const t = [], c = __g().cam, s0 = c.s, x0 = c.x, y0 = c.y; for (let i = 0; i < n; i++) { MOVE const a = __realNow(); __step(1, 1000/60); t.push(__realNow() - a); }
  const m = t.reduce((a, b) => a + b, 0) / n; t.sort((a, b) => a - b); return [t[n >> 1], m, t[Math.floor(n * .95)]]; }"""


async def once(browser, page, save, frames, move='rest'):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id='UTC', locale='en-GB')
    await ctx.add_init_script(ui_check.CANVAS_SPY)  # as in the frame budget check, so the numbers compare with it
    await ctx.add_init_script(golden.CLOCK % {'seed': golden.SEED, 't0': golden.ms(golden.NOON), 'save':
        "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");localStorage.setItem('recursive-v5-t',String(T0));"})
    p = await ctx.new_page(); await p.goto('file://' + os.path.abspath(page)); await p.evaluate("()=>document.fonts.ready")
    await p.evaluate("()=>{__step(2,1000/60);if(__g().ui.open)document.getElementById('bhd').click();__step(120,1000/60)}")
    got = await p.evaluate(RUN.replace('MOVE', MOVES[move]), frames); await ctx.close(); return got


async def main():
    a = argparse.ArgumentParser(); a.add_argument('pages', nargs='+'); a.add_argument('--mins', default='90,240'); a.add_argument('--pairs', type=int, default=7); a.add_argument('--frames', type=int, default=1200); a.add_argument('--move', default='rest', help='rest, pan, side, zoom, or several with commas')
    o = a.parse_args(); pages = o.pages if len(o.pages) > 1 else o.pages + [os.path.join(HERE, 'dist', 'index.html')]
    from playwright.async_api import async_playwright
    for m, move in [(m, v) for m in o.mins.split(',') for v in o.move.split(',')]:
        save = golden.sh('node', 'src/sim/state.ts', m, '--seed', '1').strip(); r = [[] for _ in pages]
        async with async_playwright() as pw:
            b = await pw.chromium.launch(args=['--no-sandbox'], **({'executable_path': golden.CHROME} if os.path.exists(golden.CHROME) else {}))
            for i in range(o.pairs):
                for k in (range(len(pages)) if i % 2 else reversed(range(len(pages)))): r[k].append(await once(b, pages[k], save, o.frames, move))
            await b.close()
        for k in range(1, len(pages)):
            for j, n in enumerate(('median', 'mean', '95th')):
                x, y = [v[j] for v in r[0]], [v[j] for v in r[k]]
                print(f"{m:>4} min {move:4} {os.path.basename(pages[k]):14} {n:6} {st.median(x):6.2f} -> {st.median(y):6.2f} ms  {100 * (st.median(y) / st.median(x) - 1):+4.0f}%   middle pair {100 * (st.median(q / p for p, q in zip(x, y)) - 1):+.0f}%   pairs " + ' '.join(f'{100 * (q / p - 1):+.0f}' for p, q in zip(x, y)), flush=True)

if __name__ == '__main__':
    asyncio.run(main())
