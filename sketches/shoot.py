#!/usr/bin/env python3
"""Screenshot every sketch preset at phone scale (390 css px wide, DPR 2) into sketches/shots/.

    python3 sketches/shoot.py            # all demos and presets
    python3 sketches/shoot.py weather    # one demo

Builds the TypeScript first (tsc -p sketches), serves the repo root on a free port and drives
headless Chrome with Playwright (the same setup as tools/golden.py). Each shot is stepped on a
fixed clock (t = 4 s), so two runs give the same images.
"""
import asyncio, functools, http.server, os, re, subprocess, sys, threading

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, 'shots')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    h = functools.partial(Quiet, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


async def main(only):
    from playwright.async_api import async_playwright
    subprocess.run(['tsc', '-p', HERE], check=True)
    os.makedirs(OUT, exist_ok=True)
    srv = serve()
    base = f'http://127.0.0.1:{srv.server_address[1]}/sketches/index.html'
    async with async_playwright() as p:
        opts = {'executable_path': CHROME} if os.path.exists(CHROME) else {}
        browser = await p.chromium.launch(args=['--no-sandbox', '--font-render-hinting=none'], **opts)
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        page = await ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        await page.goto(base + '?list=1')
        await page.wait_for_function('window.__demos')
        demos = await page.evaluate('window.__demos')
        n = 0
        for d in demos:
            if only and d['id'] not in only:
                continue
            for pre in d['presets']:
                await page.goto(f"{base}?shot={d['id']}&preset={pre}&t=4000")
                await page.wait_for_function('document.body.dataset.ready === "1"')
                name = d['id'] + '-' + re.sub(r'[^a-z0-9]+', '-', pre.lower()).strip('-') + '.png'
                await page.locator('#shot').screenshot(path=os.path.join(OUT, name))
                print('shot', name)
                n += 1
        await browser.close()
    srv.shutdown()
    if errors:
        print('page errors:', *errors, sep='\n  ')
        sys.exit(1)
    print(n, 'shots in', os.path.relpath(OUT, ROOT))


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1:]))
