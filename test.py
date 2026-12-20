#!/usr/bin/env python3
"""Smoke test for Recursive.

Runs the rules check (tools/rules.py), builds the game, syntax-checks it, then loads it in headless Chrome at phone
size: a fresh game plus saves from several points in a simulated run. For each
one it checks that the game clock advances, there are no page errors, and every
room's sheet opens. Screenshots go to tests/out/.

Usage:  python3 test.py            (needs node, playwright and google-chrome)
        python3 test.py --sims     (also runs the balance sims)
"""
import asyncio, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'tests', 'out')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
SAVES = [6, 12, 90, 200]  # minutes into a simulated run


def sh(*cmd):
    return subprocess.check_output(cmd, cwd=HERE, text=True)


def build():
    sh('python3', 'build.py')
    check = ("const h=require('fs').readFileSync('index.html','utf8');"
             "[...h.matchAll(/<script>([\\s\\S]*?)<\\/script>/g)].forEach(x=>new Function(x[1]));")
    sh('node', '-e', check)
    html = open(os.path.join(HERE, 'index.html')).read()
    # expose state for tests only
    html = html.replace("let s=null,ui={open:true,notes:[]};",
                        "let s=null,ui={open:true,notes:[]};window.__g=()=>({s,ui,derive,cam,round});", 1)
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, 'game.html')
    open(path, 'w').write(html)
    return 'file://' + path


async def check(browser, url, name, save=None, fresh=False):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                    has_touch=True, is_mobile=True)
    if save:
        await ctx.add_init_script(
            "if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
            "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");"
            "localStorage.setItem('recursive-v5-t',Date.now());}")
    page = await ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    await page.goto(url)
    await page.wait_for_timeout(1500)
    if fresh:
        await page.get_by_text('Start', exact=True).click()
        for _ in range(3):
            await page.click('#bHack')
            await page.wait_for_timeout(2000)
    await page.evaluate("()=>closeSheet()")
    t0 = await page.evaluate("()=>__g().s.t")
    rooms = await page.evaluate("()=>visibleRooms().map(v=>[v.id,v.site])")
    for rid, site in rooms:
        await page.evaluate(f"()=>{{{'openSite' if site else 'openRoom'}('{rid}')}}")
        await page.wait_for_timeout(100)
        opened = await page.evaluate("()=>document.getElementById('modal').classList.contains('show')")
        if not opened:
            errors.append(f'sheet for {rid} did not open')
        await page.evaluate("()=>closeSheet()")
    await page.wait_for_timeout(2500)
    t1 = await page.evaluate("()=>__g().s.t")
    if t1 <= t0 + 1:
        errors.append('game clock is stuck')
    await page.screenshot(path=os.path.join(OUT, name + '.png'))
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(errors)
    print(f'{name:10} rooms {len(rooms):2}  {status}')
    return not errors


async def main():
    from playwright.async_api import async_playwright
    rules = subprocess.run(['python3', 'tools/rules.py'], cwd=HERE, text=True, capture_output=True)
    print(rules.stdout.strip())
    if rules.returncode:
        sys.exit(1)
    url = build()
    print('build + syntax: ok')
    if '--sims' in sys.argv:
        print(sh('node', 'sim.js'))
    ok = True
    async with async_playwright() as p:
        opts = {'executable_path': CHROME} if os.path.exists(CHROME) else {}  # else Playwright's own Chromium
        browser = await p.chromium.launch(args=['--no-sandbox'], **opts)
        ok &= await check(browser, url, 'fresh', fresh=True)
        for m in SAVES:
            save = sh('node', 'state.js', str(m)).strip()
            ok &= await check(browser, url, f'save{m}m', save=save)
        await browser.close()
    print('ALL OK' if ok else 'FAILURES')
    sys.exit(0 if ok else 1)


asyncio.run(main())
