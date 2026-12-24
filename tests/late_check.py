"""The pictures that come after the page. Run by test.py with the smoke tests.

The built page is served from a small site under /recursive-game/, as GitHub Pages does, which can refuse a file or cut
the connection. `late_pictures`: each sheet is fetched when it is first wanted, and a lab whose late pictures are slow,
not found or cut off still paints and plays.

Covers: src/study/folk.ts (sheets that come after the page), vite.config.ts
"""
import asyncio, glob, http.server, json, os, sys, threading

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'tools'))
import golden

PHONE = {'viewport': {'width': 390, 'height': 844}, 'device_scale_factor': 2, 'has_touch': True, 'is_mobile': True}


def build():
    return {os.path.basename(f): open(f, 'rb').read() for f in glob.glob(os.path.join(HERE, 'dist', '*')) if os.path.isfile(f)}


class Site:
    """Serves `files` under /recursive-game/. `status`: a status to answer with instead, by the end of the name; `down`: every connection is cut."""
    def __init__(self, files):
        self.files, self.status, self.down, self.asked = files, {}, False, []
        site = self

        class Handler(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                name = self.path.split('?')[0].removeprefix('/recursive-game/') or 'index.html'; site.asked.append(name)
                if site.down: self.close_connection = True; self.connection.close(); return
                status = next((v for k, v in site.status.items() if name.endswith(k)), 200 if name in site.files else 404)
                if status == 'cut': self.close_connection = True; self.connection.close(); return
                body = site.files[name] if status == 200 else b''
                self.send_response(status); self.send_header('Content-Length', str(len(body)))
                self.send_header('Content-Type', {'html': 'text/html', 'js': 'text/javascript', 'webp': 'image/webp', 'png': 'image/png'}.get(name.rsplit('.')[-1], 'application/json')); self.send_header('Cache-Control', 'no-cache')
                self.end_headers(); self.wfile.write(body)
            def handle_one_request(self):
                try: super().handle_one_request()
                except (OSError, ValueError): self.close_connection = True  # the connection was cut, by us or by the page
            def finish(self):
                try: super().finish()
                except (OSError, ValueError): pass
            def log_message(self, *a): pass
        self.srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler); self.srv.daemon_threads = True
        threading.Thread(target=self.srv.serve_forever, daemon=True).start()
        self.url = f'http://127.0.0.1:{self.srv.server_address[1]}/recursive-game/'

    def times(self, end): return sum(a.endswith(end) for a in self.asked)


async def late_pictures(browser, saves):
    """A late sheet is asked for when one of its pictures is first wanted, or at the start if the last visit wanted it. A new
    game wants none and never waits; somebody coming back waits half a second at most. Not found: asked for once. Cut off:
    asked for again, more and more slowly, and at once when the browser is back online. When a sheet comes, the rooms are
    painted with it and nothing moves. Meanwhile the lab plays with no errors."""
    bad, site = [], Site(build()); files = [f for f in site.files if f.endswith('.webp')]
    names = {n for f in glob.glob(os.path.join(HERE, 'src', 'study', 'atlas-*.json')) if not f.endswith('-site.json') for n in json.load(open(f))['at']}
    say = lambda text: bad.append('late pictures: ' + text)

    async def lab(save, status=None, used=None):
        """A page of `save` (None: a new game), with `status` for every late sheet. `used`: the sheets an earlier visit wanted."""
        site.status = {f: status for f in files} if status else {}; site.asked.clear()
        ctx = await browser.new_context(**PHONE, timezone_id='UTC', locale='en-GB', service_workers='block')
        put = f"localStorage.setItem('recursive-v5',{json.dumps(save)});localStorage.setItem('recursive-v5-t',String(T0));" if save else ''
        if used is not None: put += f"if(!localStorage.getItem('recursive-sheets'))localStorage.setItem('recursive-sheets',{json.dumps(json.dumps(used))});"
        await ctx.add_init_script(golden.CLOCK % {'seed': golden.SEED, 't0': golden.ms(golden.NOON), 'save': put})
        page = await ctx.new_page(); errors = []; golden.watch_errors(page, errors); return ctx, page, errors
    pics = lambda page: page.evaluate('()=>__pics()')
    asked = lambda: sum(site.times(f) for f in files)
    step = lambda page, n, ms='1000/60': page.evaluate(f'()=>__step({n},{ms})')
    where = lambda page: page.evaluate('()=>{const c=__g().cam;return [c.x,c.y,c.s]}')

    async def until(page, what, ok):  # in real time: a file comes and is decoded on it, not on the page's clock
        for _ in range(500):
            p = await pics(page)
            if p['ready'] and ok(p, p['sheets'].values()): return True
            await asyncio.sleep(.02)
        say(what); return False

    for who, save, waits in (('a new game', None, False), ('a lab somebody comes back to', saves[200], True)):  # the files never answer
        ctx, page, errors = await lab(save); hang = asyncio.Event()
        async def hold(route): site.asked.append(route.request.url.rsplit('/')[-1]); await hang.wait(); await route.abort()
        await page.route('**/*.webp', hold); await page.goto(site.url); await until(page, "the page's own pictures did not come", lambda p, q: True)
        await step(page, 3); first = (await pics(page))['drawn']; await step(page, 30); then = (await pics(page))['drawn']  # .55 s since the page started
        if bool(first) == waits: say(f"{who} {'was painted without waiting for them' if first else 'was not painted at once'}")
        if not then: say(f'{who} was still not painted after half a second')
        if bool(asked()) != waits: say(f'{who} asked for {asked()} sheets')
        hang.set(); await ctx.close()

    ctx, page, errors = await lab(saves[200], used=[]); come = asyncio.Event()
    async def slow(route): site.asked.append(route.request.url.rsplit('/')[-1]); await come.wait(); await route.continue_()
    await page.route('**/*.webp', slow); await page.goto(site.url)  # nothing was wanted before: not asked for until the first paint wants it, then remembered
    await until(page, "the page's own pictures did not come", lambda p, q: True)
    if asked(): say('they were asked for before one was wanted')
    await step(page, 600); at = await where(page); made = set((await pics(page))['made']); come.set()
    if await until(page, 'they did not come when they were wanted', lambda p, q: any(s['here'] for s in q) and p['all']):
        await step(page, 1); new = set((await pics(page))['made']) - made
        if len(new & names) < 10: say(f'they came and the rooms were not painted with them: {sorted(new)}')
        if (to := await where(page)) != at: say(f'the map moved when they came: {at} -> {to}')
        await page.reload(); await until(page, 'the next visit did not ask for them at the start', lambda p, q: any(s['asked'] and not s['missed'] for s in q))
    if errors: say(f'errors: {errors[:3]}')
    await ctx.close()

    ctx, page, errors = await lab(saves[200], 404); await page.goto(site.url)  # not found
    if await until(page, 'a sheet that is not found was not given up', lambda p, q: all(s['gone'] for s in q)):
        n = asked()
        for room in await page.evaluate("()=>__g().s.st.map((x,k)=>x.built&&'s'+k).filter(Boolean)"):
            await page.evaluate("id=>{openRoom(id);__step(20,1000/60);closeSheet();__step(10,1000/60)}", room)
        await step(page, 1200); p = await pics(page)
        if not p['drawn'] or not any(s['missed'] for s in p['sheets'].values()): say('the lab without them was not painted, so the check proves nothing')
        if n != len(files) or asked() != n: say(f'not found, and asked for {asked()} times')
        if rest := [e for e in errors if '404' not in e]: say(f'the lab without them had errors: {rest[:3]}')
    await ctx.close()

    ctx, page, errors = await lab(saves[200], 'cut'); await page.goto(site.url)  # cut off: asked for at 0, 5, 15, 35 and 75 s of the page's clock
    async def tried(n): return await until(page, f'cut off, they were not asked for {n} times', lambda p, q: all(s['tries'] >= n for s in q))
    if await tried(1):
        for i, secs in enumerate((5, 10, 20, 40)):
            await step(page, secs * 20 - 10, 50); await asyncio.sleep(.1)
            if any(s['tries'] != i + 1 for s in (await pics(page))['sheets'].values()): say(f'cut off, they were asked for again sooner than {secs} s after try {i + 1}')
            await step(page, 12, 50)
            if not await tried(i + 2): break
        if rest := [e for e in errors if 'Failed to load resource' not in e]: say(f'cut off, the lab had errors: {rest[:3]}')
        site.status = {}; await page.evaluate("()=>{dispatchEvent(new Event('online'))}"); await until(page, 'back online, they did not come', lambda p, q: all(s['here'] for s in q))
    await ctx.close(); await asyncio.to_thread(site.srv.shutdown)
    print('late pics  first wanted, slow, not found, cut off  ' + ('ok' if not bad else 'FAIL ' + '; '.join(bad)))
    return not bad


async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'], **({'executable_path': golden.CHROME} if os.path.exists(golden.CHROME) else {}))
        saves = {200: golden.sh('node', 'src/sim/state.ts', '200', '--seed', '1').strip()}
        ok = [await late_pictures(b, saves)]; await b.close()
    sys.exit(0 if all(ok) else 1)


if __name__ == '__main__': asyncio.run(main())
