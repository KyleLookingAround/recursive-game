#!/usr/bin/env python3
"""Smoke test for Recursive.

Runs the rules check (tools/rules.py), the strict type check (npm run check) and the Node tests
(tests/*.test.ts, including the fixture saves in tests/saves/), builds the game with Vite (dist/index.html,
one self-contained page), then loads it in headless Chrome at phone size, with window.__test set so the page
exposes its state and test functions: a fresh game plus saves from several points in a simulated run. For each
one it checks that the game clock advances, there are no page errors, and every
room's sheet opens. Screenshots go to tests/out/. Last, it compares the golden screens
(tools/golden.py; report in tests/out/golden.html).

Usage:  python3 test.py            (needs node with `npm ci` done, playwright and google-chrome)
        python3 test.py --sims     (also checks the sims on seeds 1-3 against the current pacing in docs/BALANCE.md)
        python3 test.py --golden-report-only   (golden changes are reported but don't fail)
"""
import asyncio, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'tests', 'out')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
SAVES = [6, 12, 90, 200]  # minutes into a simulated run
SIM, STATE = 'src/sim/sim.ts', 'src/sim/state.ts'
# exploit scenarios that are fixed: each must stay guarded (tools/balance/run.ts --strict; see docs/balance/exploits.md)
GUARDS = ['01-dishonest-scored-honest', '02-blind-bench-spam', '03-agents-past-grading', '05-machine-power', '07-free-crunches', '08-speedrun']


def balance():
    """Sims on seeds 1-3 against the current pacing in docs/BALANCE.md (a guard against accidental change), plus a same-seed check."""
    import re
    doc = open(os.path.join(HERE, 'docs', 'BALANCE.md')).read()
    tol = float(re.search(r'Tolerance: ±(\d+(?:\.\d+)?)%', doc).group(1)) / 100
    table = doc.split('<!-- pacing: start -->')[1].split('<!-- pacing: end -->')[0]
    targets = {}
    for row in re.findall(r'^\| *(\w+) *\| *(\d+) *\| *(\d+) *\| *(\d+) *\| *(\w+) *\|$', table, re.M):
        targets[(row[0], int(row[1]))] = (int(row[2]), int(row[3]), row[4])
    ok = True
    print('pacing vs docs/BALANCE.md (update it in the same commit if the change is meant to move pacing)')
    print('profile  seed  machine          ending           outcome')
    for seed in sorted({k[1] for k in targets}):
        for r in json.loads(sh('node', SIM, '--seed', str(seed), '--json')):
            want = targets.get((r['profile'], seed))
            if not want:
                print(f"{r['profile']:8} {seed:4}  not in docs/BALANCE.md  FAIL"); ok = False; continue
            bad = [n for n, got, w in (('machine', r['machine'], want[0]), ('ending', r['end'], want[1]))
                   if got is None or abs(got - w) > tol * w]
            if r['outcome'] != want[2]:
                bad.append('outcome')
            ok &= not bad
            print(f"{r['profile']:8} {seed:4}  {r['machine']!s:>4} (was {want[0]:>3})  {r['end']!s:>4} (was {want[1]:>3})  "
                  f"{r['outcome']:7} {'ok' if not bad else 'FAIL ' + ', '.join(bad)}")
    for seed in (1, 2, 3):  # the opening reveals one thing at a time, and nothing new is never far away
        rv = subprocess.run(['node', SIM, 'casual', '--reveals', '--seed', str(seed)], cwd=HERE, text=True, capture_output=True)
        print(f'casual   {seed:4}  ' + rv.stdout.strip().splitlines()[-1] if rv.stdout.strip() else rv.stderr)
        ok &= rv.returncode == 0
        if rv.returncode:
            print(rv.stdout)
    files = [os.path.join('tools', 'balance', 'scenarios', g + '.json') for g in GUARDS]
    gd = subprocess.run(['node', 'tools/balance/run.ts', '--strict'] + files, cwd=HERE, text=True, capture_output=True)
    for line in gd.stdout.splitlines():
        if line.startswith(('guarded', 'EXPLOIT')):
            print(line)
    print('exploit guards: ' + ('ok' if gd.returncode == 0 else 'FAIL'))
    ok &= gd.returncode == 0
    a, b = sh('node', SIM, '--seed', '1'), sh('node', SIM, '--seed', '1')
    print('same seed, same table: ' + ('ok' if a == b else 'FAIL'))
    return ok and a == b


def sh(*cmd):
    return subprocess.check_output(cmd, cwd=HERE, text=True)


def build():
    sh('npm', 'run', '--silent', 'build')
    os.makedirs(OUT, exist_ok=True)
    return 'file://' + os.path.join(HERE, 'dist', 'index.html')


async def check(browser, url, name, save=None, fresh=False):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                    has_touch=True, is_mobile=True)
    await ctx.add_init_script('window.__test=true')  # the page exposes __g() and its test functions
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
    import glob
    unit = subprocess.run(['node', '--test'] + sorted(glob.glob(os.path.join(HERE, 'tests', '*.test.ts'))),
                          cwd=HERE, text=True, capture_output=True)
    if unit.returncode:
        print(unit.stdout + unit.stderr)
        print('node tests: FAIL')
        sys.exit(1)
    print('node tests: ok (fixture saves load, content matches its types)')
    typed = subprocess.run(['npm', 'run', '--silent', 'check'], cwd=HERE, text=True, capture_output=True)
    if typed.returncode:
        print(typed.stdout + typed.stderr)
        print('type check: FAIL')
        sys.exit(1)
    print('type check: ok (strict)')
    url = build()
    print('build: ok')
    ok = True
    if '--sims' in sys.argv:
        ok &= balance()
    async with async_playwright() as p:
        opts = {'executable_path': CHROME} if os.path.exists(CHROME) else {}  # else Playwright's own Chromium
        browser = await p.chromium.launch(args=['--no-sandbox'], **opts)
        ok &= await check(browser, url, 'fresh', fresh=True)
        for m in SAVES:
            save = sh('node', STATE, str(m)).strip()
            ok &= await check(browser, url, f'save{m}m', save=save)
        await browser.close()
    golden = ['python3', 'tools/golden.py', '--no-build'] + (['--report-only'] if '--golden-report-only' in sys.argv else [])
    ok &= subprocess.run(golden, cwd=HERE).returncode == 0
    print('ALL OK' if ok else 'FAILURES')
    sys.exit(0 if ok else 1)


asyncio.run(main())
