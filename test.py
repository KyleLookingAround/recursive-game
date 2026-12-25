#!/usr/bin/env python3
"""Smoke test for Recursive.

Runs the rules check (tools/rules.py), the strict type check (npm run check) and the Node tests
(tests/*.test.ts, including the fixture saves in tests/saves/), builds the game with Vite (dist/index.html and,
beside it, the pictures only later rooms need) and holds both to their weight, then loads it in headless Chrome at phone size, with window.__test set so the page
exposes its state and test functions: a fresh game plus saves from several points in a simulated run. For each
one it checks that the game clock advances, there are no page errors or console errors, and every
room's sheet opens. Screenshots go to tests/out/. Last, it compares the golden screens
(tools/golden.py; report in tests/out/golden.html).

Usage:  python3 test.py            (needs node with `npm ci` done, playwright and google-chrome)
        python3 test.py --sims     (also checks the sims on seeds 1-3 against the current pacing and act ends in docs/BALANCE.md;
                                    they run at once, alongside the browser checks, and report before the goldens)
        python3 test.py --sims-only     (only the sims, no build or browser: CI's sims job)
        python3 test.py --golden-report-only   (golden changes are reported but don't fail)
        python3 test.py --part node     (only the rules check and the Node tests, with no browser)
        python3 test.py --part smoke    (the smoke tests without the river's and without tests/ui_check.py)
        python3 test.py --part river    (only the river's checks, tests/river_check.py; river-1 to river-3 split them in three)
        python3 test.py --part ui       (tests/ui_check.py; ui-1 to ui-4 split it in four: CI runs these, the river's and smoke side by side)
        python3 test.py --no-golden     (skip the golden screens; CI runs them as their own step)
        python3 test.py --balance-only  (npm run balance: only the sims against docs/BALANCE.md, then the scenario guards)
"""
import asyncio, base64, json, os, re, subprocess, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tools'))
from golden import watch_errors  # noqa: E402  (page errors and console errors fail a check)

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'tests', 'out')
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
SAVES = [6, 12, 90, 200, '600k']  # minutes into a simulated run; 'k' plays on past the ending ("Keep going")
SIM, STATE, PACING = 'src/sim/sim.ts', 'src/sim/state.ts', 'tools/balance/pacing.ts'
# the exams come one at a time (founder brief 5 of 21 Dec, 12:11): in these profiles two rooms never pass
# within GRAD_GAP game seconds of each other, on any seed. The founder's review of 21 Dec, 20:00 (call 1) set the gap to a
# show's length plus a breath, 90 s; on 24 Dec 2026 it became three minutes (GRAD.gap = 180), so that the exams reach towards era 1: 175 leaves room for the 0.1 s tick's rounding.
# Every room passes its exam before Omega (same call): in GRAD_ALL profiles at least GRAD_ALL[p] of the eleven rooms do.
GRAD_SPACED, GRAD_GAP = ('casual', 'active'), 175
GRAD_ALL = {'casual': 11, 'active': 11}
# and the last show has GRAD_LAST seconds clear before Omega, so none is lost under the ending (founder review of 22 Dec, 01:30)
GRAD_LAST = 300
# the Machine and era 1 never share a visit: at least this many minutes apart, every profile (same review; ERA_HOLD in logic.ts)
ERA_FIRST = 10
# and something new keeps coming (founder review of 21 Dec, 21:10, brief R): these profiles never go SPRINT minutes (REVEAL_RULES.
# sprintGapMin in src/sim/sim.ts) from the Machine to the ending with nothing new, and the first exam after the Machine is passed within
# FIRST_GRAD minutes of the Machine
SPRINT, FIRST_GRAD = ('casual', 'active'), 15  # held for casual, as the brief asks
# once the last loop the Machine needs is in (Act IV's end), how long each of these waits for it, in minutes: about ten for
# active, at most one shopping visit for casual (founder review of 21 Dec, 22:50)
MACHINE_WAIT = {'active': (8, 12), 'casual': (0, 10)}
# the stretch from the Machine to era 1 keeps its length when an act goes in before the Machine (founder review 2026-12-21-1720,
# H1): for these profiles era 1 comes this many minutes after it on every seed (the founder's range, review of 21 Dec, 22:50)
ERA_GAPS, ERA_GAP = ('casual', 'active', 'careless'), (28, 40)
# the reveal check's profiles; and the two rooms that must not arrive in one visit (room indices in content/rooms.json), with
# the seconds between builds each profile must leave: a visit for casual, the plot's ten minutes for active
REVEAL_PROFILES = ('casual', 'active')
PAIR, PAIR_APART = (8, 7), {'casual': 600, 'active': 600}
# exploit scenarios that are fixed: each must stay guarded (tools/balance/run.ts --strict; see docs/balance/exploits.md)
BAN = os.path.join('tools', 'balance', 'ban.ts')  # the buys that must earn their place
MET = 'tools/balance/met.ts'
GUARDS = ['01-dishonest-scored-honest', '02-blind-bench-spam', '03-agents-past-grading', '04-lean-build', '05-machine-power', '08-speedrun', '11-blind-at-90', '12-power-for-sale']


def sim_jobs(profiles, seeds):
    """Every process the sims run, as {key: command}. They are independent, so balance() runs them all at once."""
    jobs = {}
    for seed in seeds:  # pacing: each profile on each seed (tools/balance/pacing.ts plays it exactly as src/sim/sim.ts does)
        for prof in profiles:
            jobs[('pacing', seed, prof)] = ['node', PACING, prof, '--seed', str(seed)]
    for prof in profiles:  # the same-seed check: seed 1 once more, compared with the pacing run above
        jobs[('again', 1, prof)] = ['node', PACING, prof, '--seed', '1']
    for seed in (1, 2, 3):  # the opening reveals one thing at a time, and nothing new is never far away
        for prof in REVEAL_PROFILES:
            jobs[('reveals', seed, prof)] = ['node', SIM, prof, '--reveals', '--seed', str(seed)]
    for seed in (1, 2, 3):  # a first-timer who is always there never waits long for something worth buying
        jobs[('opening', seed)] = ['node', 'tools/balance/opening.ts', '--seed', str(seed)]
    for g in GUARDS:  # exploit scenarios that are fixed stay guarded: each seed of each scenario on its own
        path = os.path.join('tools', 'balance', 'scenarios', g + '.json')
        spec = json.load(open(os.path.join(HERE, path)))
        played = spec.get('seeds') or [spec.get('seed', 1)]
        for seed in played:  # one played over more than three seeds is in the share that plays many
            jobs[('guard' if len(played) <= 3 else 'many', g, seed)] = ['node', 'tools/balance/run.ts', '--strict', '--seed', str(seed), path]
    for seed in (1, 2, 3):  # Mazes' job is a gift (docs/ideas/FIRST-JOB.md): one who stops grading then ends honest, one who obeys the round button misses no exam
        jobs[('many', 'hands', seed)] = ['node', 'tools/balance/hands.ts', 'casual', '--strict', '--seed', str(seed)]
    for seed in range(1, 9):  # one who passes every cheat is told on the bench before it costs, and sees red while it does (the founder's four rules, 23 Dec 2026)
        jobs[('many', 'red', seed)] = ['node', 'tools/balance/red.ts', '--strict', '--seed', str(seed)]
    for leg in sh('node', BAN, '--legs').split():  # every buy earns its place (founder brief 4): what each game loses without desks or the break room; judged together
        jobs[('ban', leg)] = ['node', BAN, '--leg', leg]
    for leg in sh('node', MET, '--legs').split():  # which cheats a casual player has met by the Machine, over many seeds (the founder, 24 Dec 2026); judged together
        jobs[('met', leg)] = ['node', MET, '--leg', leg]
    for seed in (1, 2, 3):  # keep going: every profile plays on past the ending to 600 min, and every number stays finite
        for prof in profiles:
            jobs[('keep', seed, prof)] = ['node', SIM, prof, '--keep-going', '--seed', str(seed)]
    return jobs


def run_all(jobs, workers):
    """Runs every command at once, at most `workers` at a time, slowest kinds first. Returns {key: CompletedProcess}, in the order of jobs."""
    from concurrent.futures import ThreadPoolExecutor
    first = {'met': 0, 'keep': 0, 'guard': 1, 'many': 1, 'ban': 1}
    order = sorted(jobs, key=lambda k: first.get(k[0], 2))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futs = {k: pool.submit(subprocess.run, jobs[k], cwd=HERE, text=True, capture_output=True) for k in order}
        return {k: futs[k].result() for k in jobs}  # in the order of jobs, whatever order they finished in


def guarded_report(res, kind, name):
    """What the exploit guards of one kind ('guard' or 'many') said, from run_all()'s results: (ok, report lines). None run is a failure."""
    out, guarded = [], any(k[0] == kind for k in res)
    for gd in (res[k] for k in res if k[0] == kind):
        out += [line for line in gd.stdout.splitlines() if line.startswith(('guarded', 'EXPLOIT'))]
        if gd.returncode and not any(line.startswith('EXPLOIT') for line in gd.stdout.splitlines()):
            out.append(gd.stdout + gd.stderr)
        guarded &= gd.returncode == 0
    return guarded, out + [name + ': ' + ('ok' if guarded else 'FAIL')]


def guard_report(res):
    """The exploit guards on up to three seeds, from run_all()'s results: (ok, report lines)."""
    return guarded_report(res, 'guard', 'exploit guards')


def buys_report(res):
    """The buys that must earn their place, from run_all()'s results: (ok, report lines)."""
    out = []
    legs = [res[k] for k in res if k[0] == 'ban']  # every buy earns its place (founder brief 4): a leg that failed is missing, and fails the verdict
    out += [bn.stderr.strip() for bn in legs if bn.returncode]
    bn = subprocess.run(['node', BAN, '--judge'], cwd=HERE, text=True, capture_output=True, input=''.join(bn.stdout for bn in legs if not bn.returncode))
    out += (bn.stdout.strip() or bn.stderr.strip()).splitlines()
    return bn.returncode == 0, out


def seeds_report(res):
    """What is played over many seeds, from run_all()'s results: the guards that need them, and which cheats a casual player meets: (ok, report lines)."""
    guarded, out = guarded_report(res, 'many', 'exploit guards, many seeds')
    legs = [res[k] for k in res if k[0] == 'met']  # a leg that failed is missing, and the verdict wants every seed
    out += [m.stderr.strip() for m in legs if m.returncode]
    m = subprocess.run(['node', MET, '--judge'], cwd=HERE, text=True, capture_output=True, input=''.join(m.stdout for m in legs if not m.returncode))
    out += (m.stdout.strip() or m.stderr.strip()).splitlines()
    return guarded and m.returncode == 0, out


SHARES = {'guards': (('guard',), guard_report), 'buys': (('ban',), buys_report), 'seeds': (('met', 'many'), seeds_report)}  # what CI's sims jobs run after the first, and how each reports; the first, 'pacing', runs every other kind (sim_jobs)


def balance(workers=None, share=None):
    """Sims on seeds 1-3 against the current pacing in docs/BALANCE.md (a guard against accidental change), plus a same-seed check,
    the reveal gaps, the opening, the exploit guards and keep going. Every sim runs as its own process, all at once; the report
    reads in the same order as when they ran one after another. `share`: 'guards', 'buys' and 'seeds' run only their kinds
    (SHARES), 'pacing' everything else; together they are the whole. Returns (ok, report lines)."""
    import re
    doc = open(os.path.join(HERE, 'docs', 'BALANCE.md')).read()
    tol = float(re.search(r'Tolerance: ±(\d+(?:\.\d+)?)%', doc).group(1)) / 100
    table = doc.split('<!-- pacing: start -->')[1].split('<!-- pacing: end -->')[0]
    targets = {}
    for row in re.findall(r'^\| *(\w+) *\| *(\d+) *\| *(\d+) *\| *(\d+) *\| *(\w+) *\|$', table, re.M):
        targets[(row[0], int(row[1]))] = (int(row[2]), int(row[3]), row[4])
    # the acts table: when Acts I to IV end and the Machine comes (ACTS in src/sim/acts.ts), minutes to one decimal
    acts_table = doc.split('<!-- acts: start -->')[1].split('<!-- acts: end -->')[0]
    act_names = [c.strip() for c in acts_table.strip().splitlines()[0].strip('|').split('|')][2:]
    act_want = {}
    for line in acts_table.strip().splitlines()[2:]:
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        act_want[(cells[0], int(cells[1]))] = [None if c == '-' else float(c) for c in cells[2:]]
    seeds = sorted({k[1] for k in targets})
    profiles = sh('node', PACING, '--profiles').split()
    whose = {kind: name for name, (kinds, _) in SHARES.items() for kind in kinds}
    jobs = {k: v for k, v in sim_jobs(profiles, seeds).items() if share in (None, whose.get(k[0], 'pacing'))}
    res = run_all(jobs, workers or os.cpu_count() or 2)
    if share in SHARES:
        return SHARES[share][1](res)
    out, ok = [], True
    out.append('pacing vs docs/BALANCE.md (update it in the same commit if the change is meant to move pacing)')
    out.append('profile  seed  machine          ending           outcome')
    for seed in seeds:
        for prof in profiles:
            p = res[('pacing', seed, prof)]
            if p.returncode:
                out.append(f'{prof:8} {seed:4}  sim failed  FAIL\n{p.stdout}{p.stderr}'); ok = False; continue
            r = json.loads(p.stdout)
            want = targets.get((r['profile'], seed))
            if not want:
                out.append(f"{r['profile']:8} {seed:4}  not in docs/BALANCE.md  FAIL"); ok = False; continue
            bad = [n for n, got, w in (('machine', r['machine'], want[0]), ('ending', r['end'], want[1]))
                   if got is None or abs(got - w) > tol * w]
            if r['outcome'] != want[2]:
                bad.append('outcome')
            ok &= not bad
            out.append(f"{r['profile']:8} {seed:4}  {r['machine']!s:>4} (was {want[0]:>3})  {r['end']!s:>4} (was {want[1]:>3})  "
                       f"{r['outcome']:7} {'ok' if not bad else 'FAIL ' + ', '.join(bad)}")
            # when each act ends, then the Machine (founder brief B of 21 Dec, 16:15), each at the same tolerance as the table
            got_acts = [None if a['at'] is None else round(a['at'] / 60, 1) for a in r['acts']]
            mat = r['table']['machineAt']
            got_acts.append(None if mat is None else round(mat / 60, 1))
            want_acts = act_want.get((r['profile'], seed))
            if not want_acts or len(want_acts) != len(got_acts):
                out.append(f"{'':15}acts: not in docs/BALANCE.md's acts table  FAIL"); ok = False
            else:
                bad_acts = [n for n, got, w in zip(act_names, got_acts, want_acts)
                            if (got is None) != (w is None) or (got is not None and abs(got - w) > tol * w + 1e-9)]
                ok &= not bad_acts
                out.append(f"{'':15}acts: " + ', '.join(f'{n} {g} (was {w})' for n, g, w in zip(act_names, got_acts, want_acts))
                           + ('  ok' if not bad_acts else '  FAIL ' + ', '.join(bad_acts)))
            # every exam passed, in minutes (founder brief 2 of 21 Dec, 12:11: the report shows when)
            out.append('               exams passed: ' + (', '.join(f"{g['room']} {g['at'] / 60:.1f}" for g in r['grads']) or 'none'))
            # the minute the compute counter passes each mark (brief H0b: Act IV tunes the Registry's line from these)
            out.append('               compute marks: ' + (', '.join(f"{c['mark']} {c['at'] / 60:.1f}" for c in r.get('marks', [])) or 'none'))
    # one show at a time (founder brief 5 of 21 Dec, 12:11): in casual and active two rooms never pass within GRAD_GAP s
    spaced = []
    for seed in seeds:
        for prof in GRAD_SPACED:
            p = res[('pacing', seed, prof)]
            if p.returncode:
                continue  # already reported above
            gs = json.loads(p.stdout)['grads']
            spaced += [f"{prof} {seed}: {a['room']} {a['at'] / 60:.1f} and {b['room']} {b['at'] / 60:.1f} min"
                       for a, b in zip(gs, gs[1:]) if b['at'] - a['at'] < GRAD_GAP]
    short = []
    for seed in seeds:
        for prof, need in GRAD_ALL.items():
            p = res[('pacing', seed, prof)]
            if p.returncode:
                continue  # already reported above
            r = json.loads(p.stdout)
            end = r['table']['endedAt']
            n = len([g for g in r['grads'] if end is not None and g['at'] <= end])
            if n < need:
                short.append(f'{prof} {seed}: {n} of {need}')
            if r['grads'] and end is not None and end - r['grads'][-1]['at'] < GRAD_LAST:
                short.append(f"{prof} {seed}: {r['grads'][-1]['room']} {(end - r['grads'][-1]['at']) / 60:.1f} min before Omega")
    out.append('all eleven rooms passed their exam, the last at least 5 min before Omega (casual, active): ' + ('ok' if not short else 'FAIL\n  ' + '\n  '.join(short)))
    ok &= not short
    slow = []
    for seed in seeds:
        for prof in SPRINT:
            p = res[('pacing', seed, prof)]
            if p.returncode:
                continue  # already reported above
            r = json.loads(p.stdout)
            slow += [f'{prof} {seed}: {m}' for m in r['sprint']]
            mat, first = r['table']['machineAt'], next((g['at'] for g in r['grads'] if g['at'] >= (r['table']['machineAt'] or 0)), None)
            if prof == 'casual' and (mat is None or first is None or first - mat > FIRST_GRAD * 60):
                slow.append(f"{prof} {seed}: the first exam {'never came' if first is None or mat is None else f'came {(first - mat) / 60:.0f} min after the Machine'}")
    out.append(f'the sprint: something new every {FIRST_GRAD} min to the ending, for casual an exam passed within {FIRST_GRAD} min of the Machine (casual, active): '
               + ('ok' if not slow else 'FAIL\n  ' + '\n  '.join(slow)))
    ok &= not slow
    waits, off = [], []
    for prof, (lo, hi) in MACHINE_WAIT.items():
        for seed in seeds:
            p = res[('pacing', seed, prof)]
            if p.returncode:
                continue  # already reported above
            r = json.loads(p.stdout)
            mat, at = r['table']['machineAt'], r['acts'][-1]['at']
            w = None if mat is None or at is None else (mat - at) / 60
            waits.append(f"{prof} {'-' if w is None else f'{w:.1f}'}")
            if w is None or not lo - .05 <= w <= hi + .05:
                off.append(f'{prof} {seed}: {waits[-1]} (want {lo} to {hi})')
    out.append('minutes from the last loop the Machine needs to the Machine: ' + ', '.join(waits) + (': ok' if not off else ': FAIL ' + '; '.join(off)))
    ok &= not off
    out.append(f'exams at least {GRAD_GAP} s apart (casual, active): ' + ('ok' if not spaced else
               f'FAIL, {len(spaced)} too close\n  ' + '\n  '.join(spaced)))
    ok &= not spaced
    # era 1 after the Machine: every profile's minutes are printed, ERA_GAPS' are held to ERA_GAP
    gaps, wide = [], []
    for prof in profiles:
        row = []
        for seed in seeds:
            p = res[('pacing', seed, prof)]
            if p.returncode:
                continue  # already reported above
            t = json.loads(p.stdout)['table']
            gap = None if t['machineAt'] is None or not t['eras'] else (t['eras'][0] - t['machineAt']) / 60
            row.append('-' if gap is None else f'{gap:.0f}')
            if prof in ERA_GAPS and (gap is None or not ERA_GAP[0] <= round(gap) <= ERA_GAP[1]):
                wide.append(f'{prof} {seed}: {row[-1]} min')
            elif gap is not None and gap < ERA_FIRST - .05:
                wide.append(f'{prof} {seed}: {row[-1]} min, under {ERA_FIRST}')
        gaps.append(f"{prof} {'/'.join(row)}")
    out.append(f"era 1 comes, in minutes after the Machine: {', '.join(gaps)}; {ERA_GAP[0]} to {ERA_GAP[1]} for {', '.join(ERA_GAPS)}, at least {ERA_FIRST} for all: "
               + ('ok' if not wide else 'FAIL, ' + ', '.join(wide)))
    ok &= not wide
    for seed in (1, 2, 3):
        for prof in REVEAL_PROFILES:
            rv = res[('reveals', seed, prof)]
            out.append(f'{prof:8} {seed:4}  ' + rv.stdout.strip().splitlines()[-1] if rv.stdout.strip() else rv.stderr)
            ok &= rv.returncode == 0
            if rv.returncode:
                out.append(rv.stdout)
    # Code repair and GPU kernels are two arrivals, not one (founder review of 21 Dec, 22:50, brief S): never in one visit
    pair = []
    for seed in seeds:
        for prof, every in PAIR_APART.items():
            p = res[('pacing', seed, prof)]
            if p.returncode:
                continue  # already reported above
            at = json.loads(p.stdout)['table']['built']
            if at[PAIR[1]] is None or at[PAIR[1]] - at[PAIR[0]] < every - 1:
                pair.append(f'{prof} {seed}: {at[PAIR[0]] / 60:.1f} and {(at[PAIR[1]] or 0) / 60:.1f} min')
    out.append('Code repair, then GPU kernels a visit or more later (casual, active): ' + ('ok' if not pair else 'FAIL ' + '; '.join(pair)))
    ok &= not pair
    for seed in (1, 2, 3):
        op = res[('opening', seed)]
        out.append((op.stdout.strip() or op.stderr.strip()).splitlines()[-1])
        ok &= op.returncode == 0
    if share is None:
        for _, report in SHARES.values():
            fine, lines = report(res)
            out += lines
            ok &= fine
    for seed in (1, 2, 3):
        for prof in profiles:
            kg = res[('keep', seed, prof)]
            out.append((kg.stdout + kg.stderr).rstrip())
            ok &= kg.returncode == 0
    same = all(res[('again', 1, prof)].returncode == 0 and res[('again', 1, prof)].stdout == res[('pacing', 1, prof)].stdout for prof in profiles)
    out.append('same seed, same table: ' + ('ok' if same else 'FAIL'))
    return ok and same, out


def sh(*cmd):
    return subprocess.check_output(cmd, cwd=HERE, text=True)


MOST_PAGE, MOST_LATE = 800, 250  # KB: the page gzipped, and each file of pictures that comes after it (docs/ART.md)


def weigh(said):
    """What the build printed (`said`), as problems: the page or a late sheet of pictures over its weight."""
    kb = lambda s: float(s.replace(',', ''))
    page = re.search(r'dist/index\.html .*gzip: *([\d.,]+) kB', said)
    late = {n: kb(k) for n, k in re.findall(r'dist/(\S+\.webp) +([\d.,]+) kB', said)}
    if not page or not late:
        return ['the build no longer prints the weight of the page and its late pictures']
    print(f'weight: the page {page[1]} KB gzipped of {MOST_PAGE}; after it ' + ', '.join(f'{n} {k} KB of {MOST_LATE}' for n, k in late.items()))
    return ([f'the page is {page[1]} KB gzipped, over {MOST_PAGE}: move pictures to a late sheet'] if kb(page[1]) > MOST_PAGE else []) + \
           [f'{n} is {k} KB, over {MOST_LATE}: start another late sheet' for n, k in late.items() if k > MOST_LATE]


def build():
    heavy = weigh(sh('npm', 'run', '--silent', 'build'))
    if heavy:
        sys.exit('build: FAIL ' + '; '.join(heavy))
    os.makedirs(OUT, exist_ok=True)
    return 'file://' + os.path.join(HERE, 'dist', 'index.html')


# every number in the state and in derive() after the page has ticked: none may be NaN or Infinity (a Decimal is {mantissa, exponent})
FINITE = """()=>{const g=__g(),bad=[];const walk=(v,p)=>{if(typeof v==='number'){if(!Number.isFinite(v))bad.push(p+'='+v);}
  else if(v&&typeof v==='object'){if('mantissa' in v&&'exponent' in v){if(!Number.isFinite(v.mantissa)||!Number.isFinite(v.exponent))bad.push(p+'='+v);}
  else for(const k in v)walk(v[k],p+'.'+k);}};walk(Object.assign({},g.s,{events:[]}),'s');walk(g.derive(g.s),'G');return bad;}"""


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
    watch_errors(page, errors)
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
    bad = await page.evaluate(FINITE)
    if bad:
        errors.append('not finite: ' + ', '.join(bad[:5]))
    await page.screenshot(path=os.path.join(OUT, name + '.png'))
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(errors)
    print(f'{name:10} rooms {len(rooms):2}  {status}')
    return not errors


async def save_codes(browser, url, save):
    """Menu, Export save, then Import save: a bad paste is refused in place (the sheet doesn't move), the code loads."""
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script('window.__test=true')
    await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
                              "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");}")
    page = await ctx.new_page()
    errors = []
    watch_errors(page, errors)
    await page.goto(url)
    await page.wait_for_timeout(800)
    await page.evaluate("()=>closeSheet()")
    await page.click('#brand')
    await page.click('#expBtn')
    code = await page.input_value('#saveCode')
    if not code.startswith('RCS1.'):
        errors.append('export gave no code')
    # the clock the code itself carries, not one read before the export (a busy machine let seconds pass between)
    body = code.split('.')[1]
    t_saved = json.loads(base64.urlsafe_b64decode(body + '=' * (-len(body) % 4)))['s']['t']
    await page.evaluate("()=>closeSheet()")
    await page.click('#brand')
    await page.click('#impBtn')
    await page.wait_for_timeout(400)  # the sheet's fade-in
    box = await page.locator('#sheet').bounding_box()
    await page.fill('#saveCode', code[:-3])
    await page.click('#loadBtn')
    msg = await page.text_content('#saveMsg')
    if not msg or 'missing or changed' not in msg:
        errors.append(f'bad paste message was {msg!r}')
    box2 = await page.locator('#sheet').bounding_box()
    if box2 != box:
        errors.append(f'the import sheet moved when it refused a paste ({box} -> {box2})')
    await page.wait_for_timeout(1500)  # the lab plays on, then the code takes it back
    await page.fill('#saveCode', code)
    # the clock is read in the same breath as the press: on a busy machine seconds of play pass between two calls
    t_loaded = await page.evaluate("()=>{document.getElementById('loadBtn').click();return __g().s.t}")
    if await page.evaluate("()=>document.getElementById('modal').classList.contains('show')"):
        errors.append('the import sheet stayed open after a good code')
    if not (t_saved - 1 <= t_loaded <= t_saved + 1):
        errors.append(f'loaded clock {t_loaded:.1f}, exported near {t_saved:.1f}')
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(errors)
    print(f'save code  export, refuse, import  {status}')
    return not errors


async def banked(browser, url, save):
    """Banked time: 3 h away fills the bank (no offline simulation), ×20 spends it, the HUD doesn't move, and a
    save whose last-seen time is in the future (a clock moved back) banks nothing."""
    errors = []
    async def open_with(seen_ms_ago):
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        await ctx.add_init_script('window.__test=true')
        await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
                                  "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");"
                                  f"localStorage.setItem('recursive-v5-t',Date.now()-({seen_ms_ago}));}}")
        page = await ctx.new_page()
        watch_errors(page, errors)
        await page.goto(url)
        await page.wait_for_timeout(800)
        await page.evaluate("()=>closeSheet()")
        return ctx, page
    want_t = json.loads(save)['s']['t']
    ctx, page = await open_with(3 * 3600 * 1000)
    g = await page.evaluate("()=>({bank:__g().ui.bank.bank,t:__g().s.t})")
    if not (3 * 3600 - 60 <= g['bank'] <= 3 * 3600 + 60):
        errors.append(f"3 h away banked {g['bank']:.0f} s")
    if g['t'] > want_t + 60:
        errors.append('time away was simulated, not banked')
    hud = "()=>['T','C','resbar','track','lab','bench'].map(i=>JSON.stringify(document.getElementById(i).getBoundingClientRect()))"
    before = await page.evaluate(hud)
    await page.evaluate("()=>setSpeed(20)")
    t0, b0 = await page.evaluate("()=>[__g().s.t,__g().ui.bank.bank]")
    await page.wait_for_timeout(2000)
    t1, b1, live = await page.evaluate("()=>[__g().s.t,__g().ui.bank.bank,__g().live]")
    if live != 20:
        errors.append(f'speed stayed at x{live}')
    elif t1 - t0 < 20:
        errors.append(f'at ×20 the clock moved only {t1 - t0:.1f} s in 2 s')
    if live == 20 and b0 - b1 < 19:
        errors.append(f'at ×20 the bank fell only {b0 - b1:.1f} s in 2 s')
    if await page.evaluate(hud) != before:
        errors.append('the HUD moved when fast-forward started')
    await ctx.close()
    ctx, page = await open_with(-2 * 3600 * 1000)  # last seen two hours in the future
    if await page.evaluate("()=>__g().ui.bank.bank") > 1:
        errors.append('a clock moved back banked time')
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(errors)
    print(f'bank       3 h away, x20, clock back  {status}')
    return not errors


async def stats_rows(browser, url, save):
    """Stats shows the record beside its honest limits and how tired the researchers are (R4.3); a number past its
    limit is in the bad colour."""
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script('window.__test=true')
    await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
                              "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");}")
    page = await ctx.new_page()
    errors = []
    watch_errors(page, errors)
    await page.goto(url)
    await page.wait_for_timeout(800)
    rows = await page.evaluate("""()=>{closeSheet();const s=__g().s;s.tired=200;s.audits=6;document.getElementById('brand').click();document.getElementById('statsBtn').click();
      const o={};for(const tr of document.querySelectorAll('#sheet .stats tr')){const td=tr.children;o[td[0].textContent]=[td[1].textContent,td[1].style.color];}return o}""")
    for label, bad in (('Audits', True), ('Cheats caught', False), ('Cheats passed', False), ('Honesty so far', None), ('Researchers', True)):
        if label not in rows:
            errors.append(f'no "{label}" row')
        elif bad is not None and bool(rows[label][1]) != bad:
            errors.append(f'"{label}" {rows[label][0]} is {"not " if bad else ""}in the bad colour')
    if 'Researchers' in rows and not rows['Researchers'][0].startswith('tired'):
        errors.append('tired researchers read "' + rows['Researchers'][0] + '"')
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(dict.fromkeys(errors))
    print(f'stats      the record beside its limits, tiredness  {status}')
    return not errors


async def honest_end(browser, url, save):
    """Past the ending the list ends honestly (founder brief 5): on the 600 min keep-going save no upgrade row on any
    sheet offers a buy worth ×1, and the Machine's sheet folds the complete ones into one quiet line."""
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script('window.__test=true')
    await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
                              "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");}")
    page = await ctx.new_page()
    errors = []
    watch_errors(page, errors)
    await page.goto(url)
    await page.wait_for_timeout(800)
    await page.evaluate("()=>closeSheet()")
    folded = False
    for rid in await page.evaluate("()=>visibleRooms().filter(v=>!v.site).map(v=>v.id)"):
        await page.evaluate(f"()=>openRoom('{rid}')")
        await page.wait_for_timeout(60)
        errors += await page.evaluate("()=>[...document.querySelectorAll('#sheet .up')].map(b=>b.innerText.replace(/\\n/g,' '))"
                                      ".filter(t=>/×1(\\.0+)?\\./.test(t)).map(t=>'"+rid+": '+t.slice(0,60))")
        folded |= await page.evaluate("()=>!!document.getElementById('upDone')")
        await page.evaluate("()=>closeSheet()")
    if not folded:
        errors.append('no sheet folds its complete upgrades into one line')
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(dict.fromkeys(errors))
    print(f'honest end no row past the ending offers a ×1 buy  {status}')
    return not errors


async def prices(browser, url, save):
    """The playtest shopper (tools/playtest/helpers.py) reads every price the game prints: fmt() at every power of
    ten up to 1e40 and past 1e308 reads back within 1%, and every button on every sheet of a late save parses."""
    helpers = {}
    exec(open(os.path.join(HERE, 'tools', 'playtest', 'helpers.py')).read(), helpers)
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script('window.__test=true')
    await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
                              "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");}")
    page = await ctx.new_page()
    errors = []
    watch_errors(page, errors)
    await page.goto(url)
    await page.wait_for_timeout(800)
    await page.evaluate("()=>closeSheet()")
    errors += await page.evaluate("()=>{const price=" + helpers['PRICE'] + r""",bad=[],D=__g().s.c.constructor;
      const cases=[];for(let p=0;p<=40;p++)for(const m of [1,2.5,52.1,447])cases.push([m*10**p,Math.log10(m)+p]);
      cases.push([new D('4.56e1234'),Math.log10(4.56)+1234]);
      for(const [n,lg] of cases){const t='$'+fmt(n);let got;try{got=price(t)}catch(e){bad.push(String(e.message));continue}
        if(got===null||Math.abs(got-lg)>.005)bad.push('the shopper reads '+t+' as 1e'+got+', not 1e'+lg.toFixed(3));}
      return bad}""")
    rooms = await page.evaluate("()=>visibleRooms().map(v=>[v.id,v.site])")
    for rid, site in rooms:
        await page.evaluate(f"()=>{{{'openSite' if site else 'openRoom'}('{rid}')}}")
        await page.wait_for_timeout(60)
        errors += await page.evaluate("()=>{const price=" + helpers['PRICE'] + ",bad=[];for(const b of document.querySelectorAll('#sheet button')){"
                                      "try{price(b.innerText.replace(/\\n/g,' '))}catch(e){bad.push(e.message)}}return bad}")
        await page.evaluate("()=>closeSheet()")
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(dict.fromkeys(errors))
    print(f'prices     the shopper reads every suffix and sheet  {status}')
    return not errors


async def import_quiet(browser, url, save, later):
    """Import save takes the lab as it stands, as a reload does (founder play review of 21 Dec, 18:11, brief M): a
    sim save (`node src/sim/state.ts`) loaded with importSave into a running game replays no hint of a beat it has
    already passed, and no data hall or level-up toast of the hardware it already has."""
    beats = json.loads(sh('node', '-e', "import('./src/sim/logic.ts').then(L=>console.log(JSON.stringify("
                          "L.BEATS.filter(b=>typeof b.hint==='string').map(b=>[b.id,b.hint]))))"))
    rv = json.loads(later)['s']['rv']
    stale = [h for i, h in beats if rv.get(i)]
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script('window.__test=true')
    await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
                              "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");}")
    page = await ctx.new_page()
    errors = []
    watch_errors(page, errors)
    await page.goto(url)
    await page.wait_for_timeout(800)
    await page.evaluate("()=>closeSheet()")
    why = await page.evaluate("c=>importSave(c)", later)
    if why:
        errors.append(f'the sim save was refused: {why}')
    seen = set()
    for _ in range(40):  # the hint queue shows one toast every 4.6 s: 12 s shows the first three of any replay
        seen.update(await page.evaluate("()=>[...document.querySelectorAll('.toast')].map(x=>x.innerText)"))
        await page.wait_for_timeout(300)
    for t in seen:
        if any(h in t for h in stale) or 'Data hall' in t or 'reached level' in t:
            errors.append(f'replayed after import: {t[:70]!r}')
    if not stale:
        errors.append('the loaded save has passed no beat with a hint, so this checks nothing')
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(errors)
    print(f'import     a loaded save replays no old hint  {status}')
    return not errors


def helpers_for(page):
    """The playtest helpers (tools/playtest/helpers.py), bound to one page: each page keeps its own bank and ending state."""
    h = {'pg': page}
    exec(open(os.path.join(HERE, 'tools', 'playtest', 'helpers.py')).read(), h)
    return h


async def play_modes(browser, url, saves):
    """The playtest helpers play every bench mode (founder play review of 21 Dec, 18:11, brief M): play() grades for
    60 s on a fresh game (mode A, one card), the 12 and 90 minute saves (B2 and B3, two and three cards) and the
    600 minute keep-going save (C, the Machine's verdicts), and plays several rounds in each. On the saves (all
    past the first automation, where the bench brings rounds) it plays at ×20 on an unlimited bank: bank(keep=True) and speed(20), set by tapping the bank chip."""
    async def one(mode, save):
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        await ctx.add_init_script('window.__test=true')
        if save:
            await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
                                      "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");}")
        page = await ctx.new_page()
        errors = []
        watch_errors(page, errors)
        await page.goto(url)
        await page.wait_for_timeout(1500)
        h = helpers_for(page)
        if mode != 'A':  # the bench brings rounds, minutes apart: a player who grades them all fast-forwards between them
            await h['bank'](keep=True)
            sp = await h['speed'](20)
            if sp['speed'] != 20:
                errors.append(f'speed(20) left fast-forward at {sp}')
        out = await h['play'](60, gap=2000)
        if out['modes'] != [mode]:
            errors.append(f'{mode}: played modes {out["modes"]}')
        if out['rounds'] < 4:
            errors.append(f'{mode}: only {out["rounds"]} rounds in 60 s (stalled?)')
        if mode != 'A':
            g = await page.evaluate("()=>{const g=__g();return {bank:g.ui.bank.bank,speed:g.speed}}")
            if g['bank'] < 8 * 3600 - 600 or g['speed'] != 20:  # topped up every step: never more than a step's spend below full
                errors.append(f'the unlimited bank ran down or fast-forward dropped: {g}')
        await ctx.close()
        return errors
    errors = sum(await asyncio.gather(one('A', None), one('B2', saves[12]), one('B3', saves[90]), one('C', saves['600k'])), [])
    status = 'ok' if not errors else 'FAIL ' + '; '.join(errors)
    print(f'play()     the helper plays bench modes A, B2, B3, C  {status}')
    return not errors


MACHINE_RUN = {'minute': 166, 'real_s': 900}  # the founder's ×20 session (review of 21 Dec, 20:00), and a real-time cap


async def shop_priority(browser, url):
    """The priority shopper reaches the Machine (the founder's ×20 session from 166 min stalled: cheapest-first bought
    AI agents forever and never automated). From the 166 minute save, on an unlimited bank at ×20, shop(priority=True)
    and play() take turns until the Machine is built, within MACHINE_RUN['real_s'] real seconds."""
    import time
    save = sh('node', STATE, str(MACHINE_RUN['minute'])).strip()
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script('window.__test=true')
    await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
                              "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");}")
    page = await ctx.new_page()
    errors = []
    watch_errors(page, errors)
    await page.goto(url)
    await page.wait_for_timeout(1500)
    h = helpers_for(page)
    await h['bank'](keep=True)
    t0, bought, st = time.time(), 0, {}
    while time.time() - t0 < MACHINE_RUN['real_s']:
        if (await h['speed'](20))['speed'] != 20:
            errors.append('speed(20) did not take'); break
        bought += len(await h['shop'](priority=True))
        await h['play'](8, gap=2000)
        st = await page.evaluate("()=>{const s=__g().s;return {t:s.t,machine:s.machine,auto:s.st.map(x=>x.auto).join('')}}")
        if st['machine']: break
    if not st.get('machine'):
        errors.append(f"no Machine after {time.time() - t0:.0f} s real ({st.get('t', 0) / 60:.0f} game min, automation {st.get('auto')}, {bought} buys)")
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(errors)
    print(f"shop       priority shopper reaches the Machine from {MACHINE_RUN['minute']} min at ×20 ({st.get('t', 0) / 60:.0f} min)  {status}")
    return not errors


async def ending_kept(browser, url, save):
    """No playtest helper closes the ending (the founder missed it live, review of 21 Dec, 18:11): with the ending up,
    shop() opens no sheet over it, speed() taps nothing, and play() stops and returns its title, leaving it up."""
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script('window.__test=true')
    await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
                              "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");}")
    page = await ctx.new_page()
    errors = []
    watch_errors(page, errors)
    await page.goto(url)
    await page.wait_for_timeout(800)
    await page.evaluate("()=>closeSheet()")
    h = helpers_for(page)
    await page.evaluate("()=>{const s=__g().s;s.ended=true;s.endedAt=s.t;showEnding('honest')}")
    up = "()=>document.getElementById('modal').classList.contains('show')&&document.querySelector('#sheet .k').textContent.startsWith('ending')"
    await h['shop']()
    if not await page.evaluate(up):
        errors.append('shop() closed or covered the ending')
    await h['bank']()
    await h['speed'](20)
    out = await h['play'](4, gap=1000)
    if not await page.evaluate(up):
        errors.append('speed() or play() closed the ending')
    if out['ending'] != 'The Aligned Bloom':
        errors.append(f'play() did not stop at the ending: {out}')
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(errors)
    print(f'helpers    shop(), speed(), play() leave the ending up  {status}')
    return not errors


async def caught(browser, url, save):
    """A caught error fails the build: a sheet that throws while it opens (from a tap on a room, whose catch shows
    a toast) must still reach the console, so the error checks see it."""
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    await ctx.add_init_script('window.__test=true')
    await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);"
                              "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");}")
    page = await ctx.new_page()
    seen, errors = [], []
    watch_errors(page, seen)
    await page.goto(url)
    await page.wait_for_timeout(800)
    await page.evaluate("()=>closeSheet()")
    await page.wait_for_timeout(400)  # past the tap debounce
    # the sheet's content can't be set: opening any room throws inside the tap's catch
    tapped = await page.evaluate(r"""()=>{const sh=document.getElementById('sheet');
      Object.defineProperty(sh,'innerHTML',{configurable:true,set(){throw new Error('deliberate sheet error')}});
      const l=document.getElementById('lab').getBoundingClientRect();
      for(let y=l.top+20;y<l.bottom;y+=8)for(let x=l.left+8;x<l.right;x+=8){const v=roomAt(x,y);if(v&&v.id!=='office'){tapAt(x,y);return v.id;}}
      return null}""")
    await page.wait_for_timeout(200)
    if not tapped:
        errors.append('found no room to tap')
    elif not any('deliberate sheet error' in m for m in seen):
        errors.append(f'an error opening the {tapped} sheet was caught without reaching the console, so no check would fail')
    errors += [m for m in seen if 'deliberate sheet error' not in m]
    await ctx.close()
    status = 'ok' if not errors else 'FAIL ' + '; '.join(errors)
    print(f'caught     a throwing sheet reaches the console  {status}')
    return not errors


def balance_only():
    """npm run balance: the pacing check, then every scenario in tools/balance/scenarios/ (EXPLOIT marks a failed guard)."""
    import glob
    ok, report = balance()
    print('\n'.join(report))
    scen = sorted(glob.glob(os.path.join(HERE, 'tools', 'balance', 'scenarios', '*.json')))
    ok &= subprocess.run(['node', 'tools/balance/run.ts'] + scen, cwd=HERE).returncode == 0
    print('BALANCE OK' if ok else 'BALANCE FAILURES')
    sys.exit(0 if ok else 1)


def sims_only():
    """test.py --sims-only (CI's sims jobs): only what --sims adds, with no build and no browser. --sims-only pacing,
    --sims-only guards, buys and seeds run a share each; plain --sims-only runs all four."""
    i = sys.argv.index('--sims-only') + 1
    share = sys.argv[i] if i < len(sys.argv) and not sys.argv[i].startswith('--') else None
    if share not in (None, 'pacing', *SHARES):
        sys.exit('--sims-only takes pacing, guards, buys or seeds, or nothing for all four')
    ok, report = balance(share=share)
    print('\n'.join(report))
    print('SIMS OK' if ok else 'SIMS FAILURES')
    sys.exit(0 if ok else 1)


SMOKES = ('smoke', 'river-1', 'river-2', 'river-3', 'map-1', 'map-2', 'map-3')  # and a job for each of these
MAP_PARTS = SMOKES[4:]  # the screen's checks again, on the river (tests/ui_check.py, on_river)
RIVER_PARTS = SMOKES[1:4]  # they deal out tests/river_check.py's list between them, like UI_PARTS
UI_PARTS = ('ui-1', 'ui-2', 'ui-3', 'ui-4')  # CI runs a job for each (tools/rules.py sees to it)


def part():
    """--part node | smoke | river | river-1 to river-3 | ui | ui-1 to ui-4: a share of the work, so CI's jobs split it. node is the Node tests alone. UI_PARTS deal out
    tests/ui_check.py's list between them, one check each in turn, and RIVER_PARTS tests/river_check.py's; ui and river are all of them. map and map-1 to map-3 are UI's checks on the river. Without --part, everything runs."""
    if '--part' not in sys.argv:
        return None
    i = sys.argv.index('--part') + 1
    if i >= len(sys.argv) or sys.argv[i] not in ('node', *SMOKES, 'river', 'map', 'ui', *UI_PARTS):
        sys.exit('--part takes node, river, map, ui, ' + ', '.join(SMOKES + UI_PARTS))
    return sys.argv[i]


async def main():
    only = part()
    if '--balance-only' in sys.argv:
        balance_only()
    if '--sims-only' in sys.argv:  # CI's sims job installs no browser, so the import waits until after this
        sims_only()
    if only != 'node':
        from playwright.async_api import async_playwright
    rules = subprocess.run(['python3', 'tools/rules.py'], cwd=HERE, text=True, capture_output=True)
    print(rules.stdout.strip())
    if rules.returncode:
        sys.exit(1)
    sims = None
    if '--sims' in sys.argv:  # the sims need only node: they run alongside everything below, and report at the end
        import threading
        sims = {}
        worker = threading.Thread(target=lambda: sims.update(result=balance()), daemon=True)
        worker.start()
    import glob
    ui = (only or '').startswith('ui')
    if only in (None, 'node'):  # CI gives them a job of their own: tests/faults.test.ts alone deals half a million cards
        unit = subprocess.run(['node', '--test'] + sorted(glob.glob(os.path.join(HERE, 'tests', '*.test.ts'))),
                              cwd=HERE, text=True, capture_output=True)
        if unit.returncode:
            print(unit.stdout + unit.stderr)
            print('node tests: FAIL')
            sys.exit(1)
        print('node tests: ok (fixture saves load and round-trip as save codes, content matches its types)')
        if only == 'node':
            print('ALL OK')
            sys.exit(0)
    typed = subprocess.run(['npm', 'run', '--silent', 'check'], cwd=HERE, text=True, capture_output=True)
    if typed.returncode:
        print(typed.stdout + typed.stderr)
        print('type check: FAIL')
        sys.exit(1)
    print('type check: ok (strict)')
    url = build()
    print('build: ok')
    icons = subprocess.run(['python3', 'tools/icons.py', '--check'], cwd=HERE, text=True, capture_output=True)
    print(icons.stdout.strip())
    if icons.returncode:
        sys.exit(1)
    ok = True
    async with async_playwright() as p:
        opts = {'executable_path': CHROME} if os.path.exists(CHROME) else {}  # else Playwright's own Chromium
        browser = await p.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'], **opts)
        def state(m):
            return sh('node', STATE, str(m).rstrip('k'), *(['--keep-going'] if str(m).endswith('k') else [])).strip()
        saves = dict(zip(SAVES, await asyncio.gather(*(asyncio.to_thread(state, m) for m in SAVES))))

        # the smoke tests, each its own page: they run in ui_check's pool, at once with its checks, and report first
        river = only == 'river' or only in RIVER_PARTS
        smoke = [lambda: check(browser, url, 'fresh', fresh=True)] if not river else []
        for m in SAVES if not river else ():
            save = saves[m]
            smoke.append(lambda m=m, save=save: check(browser, url, f'save{m}m', save=save))
            if m == 200:
                smoke.append(lambda save=save: ending_kept(browser, url, save))
            if m in (200, '600k'):
                smoke.append(lambda save=save: prices(browser, url, save))
            if m == '600k':
                smoke.append(lambda save=save: honest_end(browser, url, save))
            if m == 90:
                smoke += [lambda save=save, f=f: f(browser, url, save) for f in (save_codes, banked, caught, stats_rows)]
                smoke.append(lambda save=save: import_quiet(browser, url, save, saves[200]))
                smoke.append(lambda: play_modes(browser, url, saves))
                smoke.append(lambda: shop_priority(browser, url))
        sys.path.insert(0, os.path.join(HERE, 'tests'))
        import late_check  # the pictures that come after the page, and the offline copy of both (tests/late_check.py)
        if not river:
            smoke += [lambda: late_check.late_pictures(browser, saves), lambda: late_check.offline(browser)]
        import river_check  # the river, behind its switch (tests/river_check.py)
        if only is None or river:
            smoke += river_check.smoke(browser)[RIVER_PARTS.index(only)::len(RIVER_PARTS)] if only in RIVER_PARTS else river_check.smoke(browser)
        import ui_check  # clipped text, tap targets, layout that never jumps (tests/ui_check.py)
        if only == 'map' or only in MAP_PARTS or only is None:
            ok &= await ui_check.run(browser, on_river=True, share=(MAP_PARTS.index(only), len(MAP_PARTS)) if only in MAP_PARTS else None)
        if only != 'map' and only not in MAP_PARTS: ok &= await ui_check.run(browser, first=[] if ui else smoke, checks=not river and only not in SMOKES,
                                 share=(UI_PARTS.index(only), len(UI_PARTS)) if only in UI_PARTS else None)
        await browser.close()
    if sims is not None:
        worker.join()
        sims_ok, report = sims.get('result', (False, ['sims: FAIL (the sims thread raised; see above)']))
        print('\n'.join(report))
        ok &= sims_ok
    if '--no-golden' not in sys.argv:
        golden = ['python3', 'tools/golden.py', '--no-build'] + (['--report-only'] if '--golden-report-only' in sys.argv else [])
        ok &= subprocess.run(golden, cwd=HERE).returncode == 0
    print('ALL OK' if ok else 'FAILURES')
    sys.exit(0 if ok else 1)


asyncio.run(main())
