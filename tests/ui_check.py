#!/usr/bin/env python3
"""Screen checks at phone size (390x844, DPR 2, touch), on the golden screens' virtual clock.

1. No clipped text: every visible text in the HUD, the gauges, the track, the note line, the lab overlays, the bench
   and every room's sheet sits inside its own box and inside every box that clips it (no ellipsis, no line clamp,
   no text running under a neighbour). Scroll containers may scroll vertically.
2. Nothing in the bench header touches: the title block and the close label keep at least 8 px apart.
3. Tap targets: the menu, the note line, Crunch, the zoom buttons and the bench button answer a tap at least
   44x44 CSS px around their centre (hit-tested, so padding pseudo-elements count). Gauge text is at least 11 px.
4. The layout never jumps: the boxes of the HUD, gauges, track, note line, lab, bench and sheet header stay put
   across Crunch's states, a bench answer, a purchase in a sheet and a room appearing.

test.py runs it after the smoke tests. Alone:  python3 tests/ui_check.py   (after npm run build)
"""
import asyncio, json, os, subprocess, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'tools'))
import golden  # noqa: E402  (the virtual clock and the seed)

CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')

CLIP = r"""(roots) => {
  const bad = [];
  const clips = el => { const out = []; for (let a = el; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a); if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') out.push([a, cs]); } return out; };
  const name = el => el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '');
  for (const sel of roots) for (const root of document.querySelectorAll(sel)) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (!n.textContent.trim()) continue;
      const el = n.parentElement; if (!el || !el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      const cs0 = getComputedStyle(el); if (cs0.visibility === 'hidden' || +cs0.opacity === 0) continue;
      if (el.closest('.hid,.ghost,.off')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) {
        if (r.width < 1) continue;
        for (const [a, cs] of clips(el)) {
          const b = a.getBoundingClientRect(), bl = parseFloat(cs.borderLeftWidth), bt = parseFloat(cs.borderTopWidth);
          const L = b.left + bl, T = b.top + bt, R = L + a.clientWidth, B = T + a.clientHeight;
          const xs = r.left < L - 1 || r.right > R + 1;
          const scrollY = cs.overflowY === 'auto' || cs.overflowY === 'scroll';
          const ys = !scrollY && (r.top < T - 1 || r.bottom > B + 1);
          if (xs || ys) { bad.push(name(el) + ' "' + n.textContent.trim().slice(0, 40) + '" cut by ' + name(a)); break; }
        }
      }
    }
  }
  return [...new Set(bad)];
}"""

TAPS = r"""(ids) => {
  const out = [];
  for (const id of ids) {
    const el = document.getElementById(id); if (!el || el.closest('.hid') || !el.offsetParent) continue;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const hit = (x, y) => { const e = document.elementFromPoint(x, y); return !!e && (e === el || el.contains(e)); };
    const reach = (dx, dy, lim) => { let k = 0; for (let i = 1; i <= 60; i++) { const x = cx + dx * i, y = cy + dy * i;
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) { k = i; break; } if (!hit(x, y)) break; k = i; } return k; };
    const w = reach(-1, 0) + reach(1, 0) + 1, h = reach(0, -1) + reach(0, 1) + 1;
    if (w < 44 || h < 44) out.push(id + ' answers ' + w + 'x' + h);
  }
  for (const e of document.querySelectorAll('.rc span,.rc b')) { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11) { out.push('gauge text ' + f + 'px'); break; } }
  return out;
}"""

BOXES = r"""() => { const o = {};
  const sel = ['#brand', '#T', '#compBox', '#chipFake', '#chipR', '#crunch', '#resbar', '.rc', '#track', '#log', '#lab', '#zIn', '#bench', '#bhd', '.bt', '#streak', '#bq', '#bc', '#bbtns', '#sheet .x', '#sheet .k', '#sheet h2'];
  for (const s of sel) document.querySelectorAll(s).forEach((e, i) => { if (e.closest('.hid') || !e.getClientRects().length) return;
    const r = e.getBoundingClientRect(); o[s + ':' + i] = [r.x, r.y, r.width, r.height].map(v => Math.round(v)).join(','); });
  return o; }"""

HEADER = r"""() => { const b = document.getElementById('bench'); if (b.classList.contains('hid')) return null;
  const t = document.querySelector('.bt').getBoundingClientRect(), s = document.getElementById('streak').getBoundingClientRect();
  return s.left - t.right; }"""

HUD = ['.top', '#resbar', '#track', '#log', '.lab', '#bench']


class Page:
    def __init__(self, ctx, page):
        self.ctx, self.page = ctx, page

    async def ev(self, js, arg=None):
        return await self.page.evaluate(js, arg) if arg is not None else await self.page.evaluate(js)

    async def step(self, n=12):
        await self.page.evaluate(f"()=>__step({n},1000/60)")


async def open_page(browser, url, save, bench=None):
    s = ''
    if save:
        s = ("localStorage.setItem('recursive-v5'," + json.dumps(save) + ");localStorage.setItem('recursive-v5-t',String(T0));")
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True,
                                    is_mobile=True, timezone_id='UTC', locale='en-GB')
    await ctx.add_init_script(golden.CLOCK % {'seed': golden.SEED, 't0': golden.ms(golden.NOON), 'save': s})
    page = await ctx.new_page()
    await page.goto('file://' + os.path.join(HERE, 'dist', 'index.html'))
    await page.evaluate("()=>document.fonts.ready")
    p = Page(ctx, page)
    await p.step(2)
    if not save:
        await p.ev("()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start').click()")
    if bench is not None:
        # open or close the bench the way a player does (the header closes it, the lab's bench button opens it)
        await p.ev("(want)=>{const g=__g();if(g.ui.open!==want){g.s.rounds=Math.max(g.s.rounds,3);"
                   "document.getElementById(want?'revBtn':'bhd').click()}}", bench)
    await p.step(120)
    return p


def diff(a, b):
    return [f'{k}: {a[k]} -> {b.get(k)}' for k in a if k in b and a[k] != b[k]]


async def scene(browser, url, name, save):
    problems = []
    for bench in (True, False):
        p = await open_page(browser, url, save, bench)
        where = f'{name} (bench {"open" if bench else "closed"})'
        # Crunch revealed in every state, so its slot is checked too
        await p.ev("()=>{const s=__g().s;s.rv.crunch=true}")
        await p.step(20)
        problems += [f'{where}: {m}' for m in await p.ev(CLIP, HUD)]
        problems += [f'{where}: {m}' for m in await p.ev(TAPS, ['brand', 'log', 'crunch', 'zIn', 'zOut', 'zFit', 'revBtn'])]
        gap = await p.ev(HEADER)
        if gap is not None and gap < 8:
            problems.append(f'{where}: bench header title and close label are {gap:.0f} px apart')
        # every Crunch state keeps every box where it was
        base = await p.ev(BOXES)
        for js in ("s.crunch=29;s.crunchCd=0", "s.crunch=0;s.crunchCd=148", "s.crunch=0;s.crunchCd=0"):
            await p.ev("()=>{const s=__g().s;" + js + "}")
            await p.step(20)
            problems += [f'{where}: crunch {js}: {d}' for d in diff(base, await p.ev(BOXES))]
            problems += [f'{where}: crunch {js}: {m}' for m in await p.ev(CLIP, HUD)]
        if bench:
            await p.ev("()=>{const b=document.querySelector('#bbtns button');b&&b.click()}")
            await p.step(30)
            problems += [f'{where}: bench answer: {d}' for d in diff(base, await p.ev(BOXES))]
            problems += [f'{where}: bench answer: {m}' for m in await p.ev(CLIP, HUD)]
            await p.step(150)
            problems += [f'{where}: next bench round: {d}' for d in diff(base, await p.ev(BOXES))]
        else:
            # every room's sheet: no clipped text, and the header stays put through a purchase
            rooms = await p.ev("()=>visibleRooms().map(v=>[v.id,v.site])")
            for rid, site in rooms:
                await p.ev(f"()=>{{{'openSite' if site else 'openRoom'}('{rid}')}}")
                await p.step(4)
                problems += [f'{name} sheet {rid}: {m}' for m in await p.ev(CLIP, ['#sheet'])]
                before = await p.ev(BOXES)
                await p.ev("()=>{__g().s.c=1e300;}")
                await p.step(14)
                await p.ev("()=>{const b=[...document.querySelectorAll('#sheet button.up')].find(b=>!b.disabled);b&&b.click()}")
                await p.step(14)
                problems += [f'{name} sheet {rid} purchase: {d}' for d in diff(before, await p.ev(BOXES))]
                await p.ev("()=>closeSheet()")
                await p.step(2)
        await p.ctx.close()
    return problems


async def run(browser, url=None):
    saves = {m: subprocess.check_output(['node', 'src/sim/state.ts', str(m), '--seed', str(golden.SEED)], cwd=HERE, text=True).strip()
             for m in (6, 12, 90, 200, 330)}
    problems = []
    for name, save in [('fresh', None)] + [(f'save{m}m', saves[m]) for m in saves]:
        got = await scene(browser, url, name, save)
        print(f'ui {name:9} ' + ('ok' if not got else f'FAIL ({len(got)})'))
        problems += got
    for m in problems:
        print('  ' + m)
    return not problems


async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        opts = {'executable_path': CHROME} if os.path.exists(CHROME) else {}
        browser = await p.chromium.launch(args=['--no-sandbox', '--font-render-hinting=none'], **opts)
        ok = await run(browser)
        await browser.close()
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    asyncio.run(main())
