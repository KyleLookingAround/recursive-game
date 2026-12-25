"""The pictures that come after the page, and the offline copy of both. Run by test.py with the smoke tests.

The built page is served from a small site under /recursive-game/, as GitHub Pages does, which can put out another
release, refuse a file, or go dead. `offline`: a page and its late pictures are kept together or not at all, for a new
player, for one with the worker of 24 Dec 2026, and through updates that fail half way. `late_pictures`: each sheet is
fetched when it is first wanted, and a lab whose late pictures are slow, not found or cut off still paints and plays.

Covers: src/sw.js, src/study/folk.ts (sheets that come after the page), vite.config.ts
"""
import asyncio, glob, hashlib, http.server, json, os, sys, threading

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'tools'))
import golden

PHONE = {'viewport': {'width': 390, 'height': 844}, 'device_scale_factor': 2, 'has_touch': True, 'is_mobile': True}


def build():
    return {os.path.basename(f): open(f, 'rb').read() for f in glob.glob(os.path.join(HERE, 'dist', '*')) if os.path.isfile(f)}


def release(n):
    """The build as release `n`: the same page and pictures under a mark and names of its own, with the worker the build would write for them."""
    files, old = build(), hashlib.sha256(build()['index.html']).hexdigest()
    for f in [f for f in files if f.endswith('.webp')]:
        new = f.replace('.webp', f'-{n}.webp'); files[new] = files.pop(f)
        for t in ('index.html', 'sw.js'): files[t] = files[t].replace(f.encode(), new.encode())
    files['index.html'] = files['index.html'].replace(b'<html', b'<html data-release="%s"' % n.encode(), 1)
    files['sw.js'] = files['sw.js'].replace(old.encode(), hashlib.sha256(files['index.html']).hexdigest().encode())
    return files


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


# From a page's start: how the worker that this visit brings ends, 'activated' or 'redundant' (its install failed). Chrome looks for a new worker once the page has loaded, but on
# a slow machine not while the page keeps drawing (seen here for 40 s on end), so a visit ends as a player's does: `__away` stops the drawing, as leaving the tab does.
WORKER = """window.__test=true;{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>window.__away?0:raf(f);}
  window.__worker=new Promise(ok=>{setTimeout(()=>ok('none in 15 s'),15000);navigator.serviceWorker?.getRegistration().then(r=>{if(!r)return;
  const see=()=>{const w=r.installing;if(!w)return;const at=()=>/activated|redundant/.test(w.state)&&ok(w.state);w.addEventListener('statechange',at);at();};r.addEventListener('updatefound',see);see();});});"""
KEPT = "()=>caches.keys()"


async def offline(browser):
    bad = []

    async def player(files):
        site = Site(files); ctx = await browser.new_context(**PHONE); await ctx.add_init_script(WORKER)
        page = await ctx.new_page(); errors = []; page.on('pageerror', lambda e: errors.append(str(e)))
        await page.goto(site.url); await page.evaluate('()=>navigator.serviceWorker.ready')
        return site, ctx, page, errors

    async def visit(site, page, files=None):
        """The player comes back, to a new release if one is given: what became of its worker."""
        if files is not None: site.files = files
        await page.goto(site.url); await page.wait_for_timeout(500); return await page.evaluate('()=>{window.__away=true;return __worker}')

    async def without(site, page, errors, what, want, pictures=True):
        """With the server dead, the page must open as release `want`, with that release's own pictures if `pictures`, and play."""
        site.down = True
        try:
            await page.goto(site.url); await page.evaluate('()=>__allPics()')
            for _ in range(200):
                p = await page.evaluate('()=>({...__pics(),release:document.documentElement.dataset.release||""})'); sheets = p['sheets'].values()
                if p['ready'] and all(q['here'] or not pictures and q['tries'] for q in sheets): break
                await asyncio.sleep(.05)
            if p['release'] != want: bad.append(f"{what}: offline shows release {p['release']!r}, not {want!r}")
            if [q['here'] for q in sheets] != [pictures] * len(sheets): bad.append(f"{what}: offline the late pictures are {p['sheets']}")
            t = await page.evaluate('()=>{closeSheet();return __g().s.t}'); await asyncio.sleep(1.5)
            if await page.evaluate('()=>__g().s.t') <= t + .7: bad.append(f'{what}: offline, the game clock is stuck')
        except Exception as e: bad.append(f'{what}: offline, {str(e).splitlines()[0]}')
        bad.extend(f'{what}: {e}' for e in errors); errors.clear(); site.down = False

    async def end(site, ctx): await ctx.close(); await asyncio.to_thread(site.srv.shutdown)

    # a new player: one visit is enough
    site, ctx, page, errors = await player(release('one'))
    if not await page.evaluate('()=>new Promise(ok=>{const c=navigator.serviceWorker;c.controller?ok(true):c.addEventListener("controllerchange",()=>ok(true));setTimeout(()=>ok(false),5000)})'): bad.append('fresh: no service worker controls the page')
    man = await (await ctx.new_cdp_session(page)).send('Page.getAppManifest')
    if man.get('errors') or '"Recursive"' not in man.get('data', ''): bad.append(f"manifest: {man.get('errors') or 'not found'}")
    await without(site, page, errors, 'fresh', 'one')

    # a new release whose pictures cannot be had, then one whose page has not reached the server yet: the old one stays, whole. Then all of it is there
    two = release('two'); site.status = {'-two.webp': 500}
    if (got := await visit(site, page, two)) != 'redundant': bad.append(f'half an update: a worker without its pictures ended as {got}')
    await without(site, page, errors, 'half an update (no pictures)', 'one')
    site.status = {}
    if (got := await visit(site, page, {**two, 'index.html': release('one')['index.html']})) != 'redundant': bad.append(f'half an update: a worker with the page of another release ended as {got}')
    await without(site, page, errors, 'half an update (old page)', 'one')
    await visit(site, page, two); await without(site, page, errors, 'update', 'two')
    if len(keys := await page.evaluate(KEPT)) != 1: bad.append(f'update: old copies are left behind: {keys}')
    await end(site, ctx)

    # a player with the worker of 24 Dec 2026, which stores whatever it sees. First only half the update comes: that worker shows the new page, whose own pictures come later
    live = {**release('live'), 'sw.js': open(os.path.join(HERE, 'tests', 'live-worker.js'), 'rb').read()}
    site, ctx, page, errors = await player(live); await page.reload(); two = release('two'); site.status = {'-two.webp': 500}
    if (got := await visit(site, page, two)) != 'redundant': bad.append(f'half a move from the old worker: ended as {got}')
    await without(site, page, errors, 'half a move from the old worker', 'two', pictures=False)
    site.status = {}; await visit(site, page)
    if (keys := await page.evaluate(KEPT)) != ['recursive-' + hashlib.sha256(two['index.html']).hexdigest()[:12]]: bad.append(f'moving from the old worker: the copies kept are {keys}')
    await without(site, page, errors, 'moving from the old worker', 'two'); await end(site, ctx)

    print('offline    fresh, updates whole and half, the old worker, manifest  ' + ('ok' if not bad else 'FAIL ' + '; '.join(bad)))
    return not bad


async def late_pictures(browser, saves):
    """A late sheet is asked for when one of its pictures is first wanted, or at the start if the last visit wanted it. A new
    game wants the river's and the village's, not the workshop's, and never waits; somebody coming back waits half a second at most. Not found: asked for once. Cut off:
    asked for again, more and more slowly, and at once when the browser is back online. When a sheet comes, the rooms are
    painted with it, one standing picture a frame, and nothing moves. The ground, the dearest picture to make, never needs one. Meanwhile the lab plays with no errors."""
    bad, site = [], Site(build()); files = [f for f in site.files if f.endswith('.webp')]; river = [f for f in files if f.startswith('atlas-river')]  # the river's sheet holds the rooms a new game opens with, so it is wanted first, by everybody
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
    asked = lambda of=files: sum(site.times(f) for f in of); others = [f for f in files if f not in river]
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
        first_two = [f for f in files if f.startswith(('atlas-river', 'atlas-late'))]  # the river's rooms, and the village's houses, which a new game shows from its first frame
        if any(site.times(f) != 1 for f in first_two) or not waits and asked() != len(first_two): say(f'{who} asked for {[f for f in files for _ in range(site.times(f))]}')
        hang.set(); await ctx.close()

    ctx, page, errors = await lab(saves[200], used=[]); come = asyncio.Event()
    async def slow(route): site.asked.append(route.request.url.rsplit('/')[-1]); await come.wait(); await route.continue_()
    await page.route('**/*.webp', slow); await page.goto(site.url)  # nothing was wanted before: not asked for until the first paint wants it, then remembered
    await until(page, "the page's own pictures did not come", lambda p, q: True)
    if asked(others): say('they were asked for before one was wanted')
    await step(page, 600); at = await where(page); seen = {'block', 'hall', 'south'}; made = set((await pics(page))['made']); come.set()
    if await until(page, 'they did not come when they were wanted', lambda p, q: any(s['here'] for s in q) and p['all']):
        n = await page.evaluate('()=>{const n=[];for(let i=0;i<60;i++){const a=__back().made;__step(1,1000/60);n.push(__back().made-a)}return n}')  # all in one frame, they stopped the lab for a fifth of a second
        if max(n) > 1: say(f'they came and {max(n)} standing pictures were made again in one frame ({n[:12]})')
        if left := [k for k in await page.evaluate('()=>__back().lacking') if k in seen]: say(f'a second after they came, these in view still stood without them: {left}')
        new = set((await pics(page))['made']) - made
        if len(new & names) < 10: say(f'they came and the rooms were not painted with them: {sorted(new)}')
        if (to := await where(page)) != at: say(f'the map moved when they came: {at} -> {to}')
        await page.reload(); await until(page, 'the next visit did not ask for them at the start', lambda p, q: any(s['asked'] and not s['missed'] for s in q))
    if errors: say(f'errors: {errors[:3]}')
    await ctx.close()

    more = await asyncio.gather(*(asyncio.to_thread(golden.sh, 'node', 'src/sim/state.ts', str(m), '--seed', '1') for m in (30, 60, 120, 240)))
    for m, save in ((90, saves.get(90)), *zip((30, 60, 120, 240), more)):  # what the ground holds must be in the page: it takes far longer to make than any other picture
        if save is None: continue
        ctx, page, errors = await lab(save.strip(), 404); await page.goto(site.url); await until(page, f"at {m} minutes the page's own pictures did not come", lambda p, q: True)
        await step(page, 120); lack = await page.evaluate('()=>__back().lacking')
        if 'ground' in lack: say(f'at {m} minutes the ground holds a picture that comes after the page')
        if not lack: say(f'at {m} minutes nothing wanted a late picture, so the check proves nothing')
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
        saves = {m: golden.sh('node', 'src/sim/state.ts', str(m), '--seed', '1').strip() for m in (90, 200)}
        ok = [await late_pictures(b, saves), await offline(b)]; await b.close()
    sys.exit(0 if all(ok) else 1)


if __name__ == '__main__': asyncio.run(main())
