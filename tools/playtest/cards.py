#!/usr/bin/env python3
"""Act IV's bench cards, shot at phone size: the harness in tools/playtest/cards/ draws a task's cards whether or not
it is in the game (today: Games, which is, and Robot hand and Lab science, which are not; src/ui/tasks/games.ts, hand.ts and labsci.ts) as the bench draws them, honest and each cheat, at levels 0, 2 and 4.

Usage:  python3 tools/playtest/cards.py            build, check, and write the shots to tests/out/cards-shots/
        python3 tools/playtest/cards.py --check    build and run only the error check (every kind, every level)
        python3 tools/playtest/cards.py translate  shoot only the tasks named

Each page is 390x844 at DPR 2, seeded (window.__seed) so the same shots come out every time. The check draws every
kind at levels 0 to 8 and loop depths 0, 2 and 6, at three points of the run, plain and revealed: a page error or
console error fails it.
"""
import asyncio, functools, http.server, os, subprocess, sys, threading
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BUILD = os.path.join(HERE, 'tests', 'out', 'cards')
SHOTS = os.path.join(HERE, 'tests', 'out', 'cards-shots')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
LEVELS = (0, 2, 4)
TASKS = ('games', 'hand', 'labsci', 'translate')


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=BUILD)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


async def main(check_only):
    subprocess.run(['npx', 'vite', 'build', '--config', 'tools/playtest/cards/vite.config.ts'], cwd=HERE, check=True)
    srv = serve(); url = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
    os.makedirs(SHOTS, exist_ok=True); failed = []
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': CHROME} if os.path.exists(CHROME) else {}), args=['--no-sandbox', '--no-proxy-server'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        await ctx.add_init_script('window.__seed=7')

        async def page(q):
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
            await pg.goto(url + q, timeout=180000); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(150)
            return pg, errs
        pg, errs = await page('?check=1')
        print('check:', await pg.title(), 'errors:', errs or 'none'); failed += errs; await pg.close()
        if not check_only:
            for task in [a for a in TASKS if a in sys.argv] or TASKS:  # name tasks to shoot only those
              for lv in LEVELS:
                for kind in ('plain', 'loop'):
                  for style in (('', 'links-off') if task == 'translate' else ('',)):  # Translation: also without its links, to compare
                    for rev in ('0', '1'):
                        pg, errs = await page(f'?task={task}&level={lv}&page={kind}&rev={rev}' + ('&style=plain' if style else ''))
                        out = os.path.join(SHOTS, f'{task}-l{lv}-{kind}' + ('-' + style if style else '') + ('-rev' if rev == '1' else '') + '.png')
                        h = await pg.evaluate('document.documentElement.scrollHeight')  # five cards run past 844 px: grow the page to fit
                        if h > 844: await pg.set_viewport_size({'width': 390, 'height': h}); await pg.wait_for_timeout(100)
                        await pg.screenshot(path=out); print(os.path.relpath(out, HERE), 'errors:', errs or 'none'); failed += errs; await pg.close()
        await b.close()
    srv.shutdown()
    if failed: print('FAIL'); sys.exit(1)
    print('ok')


if __name__ == '__main__':
    asyncio.run(main('--check' in sys.argv))
