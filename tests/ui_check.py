#!/usr/bin/env python3
"""Screen checks at phone size (390x844, DPR 2, touch), on the golden screens' virtual clock.

1. No clipped text: every visible text in the HUD, the gauges, the track, the note line, the lab overlays, the bench
   and every room's sheet sits inside its own box and inside every box that clips it (no ellipsis, no line clamp,
   no text running under a neighbour). Scroll containers may scroll vertically.
2. Nothing in the bench header touches: the title block and the close label keep at least 8 px apart.
3. Tap targets: the menu, the note line, the bank, the zoom buttons and the bench button answer a tap at least
   44x44 CSS px around their centre (hit-tested, so padding pseudo-elements count). Gauge text is at least 11 px.
4. The layout never jumps: the boxes of the HUD, gauges, track, note line, lab, bench and sheet header stay put
   across the bank's states, a bench answer and a purchase in a sheet. The lab camera keeps its scale when plots
   appear in the open columns and zooms out once when the third column opens; a room being built and a new plot
   (the data archive's, bench open or closed) end up in the visible lab, clear of every overlay; the server room
   stays out from under the bank chip; and a hint toast stays inside the visible lab and off the room it
   announces.
5. Canvas text: text drawn on the lab and bench canvases is not cut by its screen's clip, stays on the bench card,
   and does not overlap other text drawn in the same frame (rising pop-up words excepted), over ten sampled frames.
6. An early return: hours away on a save with no automation yet show a welcome-back line and the bank.
7. No page errors and no console errors (the frame guard logs caught exceptions with console.error).
8. Frame time: the median frame on the late-game save in the rain, over 60 s of play, stays under FRAME_BUDGET_MS.
9. Overlays: on the early, 18 minute and later saves, bench open or closed (the bank chip hidden while empty), no room name or plot title runs under the note
   line, the bank chip, the zoom pill, the bench button, the first hint or the map bar (an opaque backing
   may hide one whole, never cut it), and the early lab's room names are at least MIN_LABEL_PX tall on screen.
10. Weather: rain is drawn only while the rules say it rains (G.rain above 0), as hard as G.rain, and wets the ground;
   heat shimmer follows G.heat and the chillers dim by G.heatLoss, not at all while a tanker is on site; the tanker truck
   is on the map only while s.tanker runs (and drives off within 10 s of it ending).
11. The exams (docs/ideas/FIRST-JOB.md): a room's sheet says how its exam stands, in a row that is never pressed and never
   changes its box. Passing puts what the room built on its plot, reserved from load, after its envelope and a short show,
   with no camera move or box moving; a save that has passed shows it standing, without the show. The last Automate in
   Mazes closes the sheet and plays the scene: the envelope, the first round, the words and the seconds on the clock; a tap
   skips to the end with the same result; without the cards the envelope waits; a loaded save shows it done. From then on
   the bench says what Mazes did, and the round button lights only when the boost is nearly out.
12. Rooms are data: a test-only ninth training room, given to the page as a data entry and a placeholder wall-screen
   drawer (src/ui/testrooms.ts), opens its plot, builds from its sheet, trains, loops and draws its screen.
13. The bank's slot (founder brief J): the bank chip sits in its own row above the map window and never
   overlaps a room, a plot, what a passed room built, the road or the exam room, at any camera, Fit page or bench
   state, while a passed room's thing goes up, nor meets the toast or the lab's controls; its states move no box.
14. The notes log (brief W1): readable, scrolls under a header that stays, the same after a reload; nothing moves when it
   opens, closes or a note arrives.
15. Buy dots (owner, 22 Dec 2026): a dot in the same corner of every room whose sheet has a button that buys now, and of
   no other; whole, clear of text and screens at any zoom; it moves nothing, and a tap on it opens the room.
16. A new lab: starting over or beginning a new universe with the bench closed opens it, a closed bench always has its
   button; and a save loaded over another shows its own GPU generation on the racks.
17. The opening (round 10): nothing says a room can automate before it can, and a tap on each gauge opens its room.

test.py runs its smoke tests in the same pool and reports them first. Every check opens its own page on the virtual clock,
so they run at once, UI_JOBS (default 4) pages at a time, and report in the listed order; the frame-time check runs
last, on its own. Alone:  python3 tests/ui_check.py   (after npm run build)
"""
import asyncio, contextvars, json, math, os, re, subprocess, sys, time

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
    const el = document.getElementById(id); if (!el || el.closest('.hid') || !el.offsetParent || getComputedStyle(el).visibility === 'hidden') continue;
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
  const sel = ['#brand', '#bankBtn', '#T', '#compBox', '#chipH', '#resbar', '.rc', '#track', '#log', '#lab', '#zIn', '#bench', '#bhd', '.bt', '#bclose', '#bq', '#bc', '#bbtns', '#sheet .x', '#sheet .k', '#sheet h2'];
  for (const s of sel) document.querySelectorAll(s).forEach((e, i) => { if (e.closest('.hid') || !e.getClientRects().length) return;
    const r = e.getBoundingClientRect(); o[s + ':' + i] = [r.x, r.y, r.width, r.height].map(v => Math.round(v)).join(','); });
  return o; }"""

HEADER = r"""() => { const b = document.getElementById('bench'); if (b.classList.contains('hid')) return null;
  const t = document.querySelector('.bt').getBoundingClientRect(), s = document.getElementById('bclose').getBoundingClientRect();
  return s.left - t.right; }"""

HUD = ['.top', '#resbar', '#track', '#road', '#logT', '.lab', '#bench']  # #road holds the road, the bank and the record

# Principle 4: a button that cannot be pressed says why; it never shows a price it will not take. A disabled button in
# a sheet whose label is only a name and a price fails: an upgrade row needs a reason line in its price cell (a <small>:
# "needs", "after this one", "no spare compute") or a reason under its name (.why), or no price at all ("full", "fresh");
# a big button needs its reason in its own words ("Needs $60", "Not yet · opens soon", "Being built").
WHY = r"""() => { const out = [];
  for (const b of document.querySelectorAll('#sheet button:disabled')) {
    if (!b.getClientRects().length || b.closest('.hid') || b.classList.contains('x')) continue;
    const txt = e => (e ? e.textContent : '').replace(/\s+/g, ' ').trim(), all = txt(b);
    if (b.classList.contains('up')) {
      const c = b.querySelector('.c'), why = b.querySelector('.why');
      if (!/\$/.test(txt(c)) || (c && txt(c.querySelector('small'))) || txt(why)) continue;
    } else if (!/\$/.test(all) || /^(needs|not yet|being built|built)\b/i.test(all)) continue;
    out.push('disabled button "' + all.slice(0, 60) + '" shows a price but not why it cannot be pressed');
  }
  return out; }"""


# Before the virtual clock: keep the real clock (for frame times) and record canvas text while __crec is set,
# with its box in device pixels and the rectangle it was clipped to, if any.
CANVAS_SPY = r"""(() => {
  window.__realNow = performance.now.bind(performance); window.__ctext = []; window.__crec = false;
  const P = CanvasRenderingContext2D.prototype, st = new WeakMap();
  const S = c => { let o = st.get(c); if (!o) { o = { clip: null, stack: [], rect: null }; st.set(c, o); } return o; };
  const box = (t, x, y, w, h) => { const xs = [], ys = []; for (const [a, b] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) {
      xs.push(t.a * a + t.c * b + t.e); ys.push(t.b * a + t.d * b + t.f); }
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const meet = (a, b) => a ? [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])] : b;
  const o = { rect: P.rect, clip: P.clip, save: P.save, restore: P.restore, begin: P.beginPath, fill: P.fillText };
  P.beginPath = function () { S(this).rect = null; return o.begin.apply(this, arguments); };
  P.rect = function (x, y, w, h) { const q = S(this); q.rect = q.rect ? null : box(this.getTransform(), x, y, w, h); return o.rect.apply(this, arguments); };
  P.clip = function () { const q = S(this); if (q.rect) q.clip = meet(q.clip, q.rect); return o.clip.apply(this, arguments); };
  P.save = function () { const q = S(this); q.stack.push(q.clip); return o.save.apply(this, arguments); };
  P.restore = function () { const q = S(this); q.clip = q.stack.length ? q.stack.pop() : null; return o.restore.apply(this, arguments); };
  P.fillText = function (txt, x, y) {
    if (window.__crec && String(txt).trim() && this.globalAlpha > 0.05) {
      const m = this.measureText(txt), w = m.width, al = this.textAlign;
      const x0 = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x;
      const tf = this.getTransform();
      window.__ctext.push({ t: String(txt), c: this.canvas.id, font: this.font, col: String(this.fillStyle), clip: S(this).clip, sx: Math.hypot(tf.a, tf.b),
        b: box(this.getTransform(), x0, y - m.actualBoundingBoxAscent, w, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
        W: this.canvas.width, H: this.canvas.height });
    }
    return o.fill.apply(this, arguments);
  };
})();"""

# Pop-up words (rising "+data", "fixed") fade over people and rooms on purpose; they are not checked for overlap.
POP_FONT = '600 6.5px'
CANVAS_TEXT = r"""() => { const all = []; for (let f = 0; f < 10; f++) { __step(29, 1000/60); window.__ctext.length = 0; window.__crec = true;
  __step(1, 1000/60); window.__crec = false; all.push(...window.__ctext.map(t => Object.assign(t, { f }))); } return all; }"""


def canvas_problems(texts):
    out = []
    for i, a in enumerate(texts):
        b = a['b']
        if a['clip'] and a['c'] != 'square' and (b[0] < a['clip'][0] - 1 or b[2] > a['clip'][2] + 1 or b[1] < a['clip'][1] - 1 or b[3] > a['clip'][3] + 1):
            out.append(f'canvas text "{a["t"][:30]}" is clipped by its screen')
        if a['c'] == 'bc' and (b[0] < 0 or b[1] < 0 or b[2] > a['W'] or b[3] > a['H']):
            out.append(f'bench text "{a["t"][:30]}" runs off the bench card')
        if POP_FONT in a['font']:
            continue
        on = b[2] > 0 and b[3] > 0 and b[0] < a['W'] and b[1] < a['H']
        for c in texts[i + 1:]:
            d = c['b']
            if c['c'] != a['c'] or c['f'] != a['f'] or POP_FONT in c['font'] or not on:
                continue
            ox, oy = min(b[2], d[2]) - max(b[0], d[0]), min(b[3], d[3]) - max(b[1], d[1])
            if ox > 2 and oy > 2:
                out.append(f'canvas text "{a["t"][:24]}" overlaps "{c["t"][:24]}"')
    return out


class Page:
    def __init__(self, ctx, page):
        self.ctx, self.page = ctx, page

    async def ev(self, js, arg=None):
        return await self.page.evaluate(js, arg) if arg is not None else await self.page.evaluate(js)

    async def step(self, n=12):
        await self.page.evaluate(f"()=>__step({n},1000/60)")


PAGE_ERRORS = []  # page errors and console errors from every page this check opens; any one fails it


MAP = contextvars.ContextVar('map', default='')  # '?river' while a check runs on the river (run(), at the end): each check is a task of its own, so two maps can be looked at at once


def river():
    """Whether this check is running on the river. A check may ask it for a place or a number, never to ask less."""
    return bool(MAP.get())


async def open_page(browser, url, save, bench=None, away=0, init=None, query='', wait=True, seed=None, size=(390, 844)):
    if river() and 'river' not in query: query = MAP.get() + query.replace('?', '&')
    s = ''
    if save:  # away: seconds since the save was last seen (time away fills the bank on load)
        s = ("localStorage.setItem('recursive-v5'," + json.dumps(save) + f");localStorage.setItem('recursive-v5-t',String(T0-{away * 1000}));")
    ctx = await browser.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2, has_touch=True,
                                    is_mobile=True, timezone_id='UTC', locale='en-GB')
    await ctx.add_init_script(CANVAS_SPY)
    await ctx.add_init_script(golden.CLOCK % {'seed': golden.SEED if seed is None else seed, 't0': golden.ms(golden.NOON), 'save': s})
    page = await ctx.new_page()
    if init:  # more set-up before the page loads (ninth_room adds a room)
        await ctx.add_init_script(init)
    golden.watch_errors(page, PAGE_ERRORS)
    await page.goto('file://' + os.path.join(HERE, 'dist', 'index.html') + query)  # query: '?flat' is the old flat look, kept for one release
    await page.evaluate("()=>document.fonts.ready")
    if wait: await golden.ready(page)  # the map's pictures are decoded (wait=False: the check that slows them on purpose)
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
        if save and await p.ev("()=>document.getElementById('modal').classList.contains('show')"):
            # a save that fails to load leaves the intro sheet over everything; say so instead of failing every tap
            problems.append(f'{where}: the save did not load (a sheet is open over the lab)')
            await p.ctx.close()
            continue
        # the bank up in every state, so its slot is checked too
        await p.ev("()=>{__g().ui.bank.bank=28000}")
        await p.step(20)
        problems += [f'{where}: {m}' for m in await p.ev(CLIP, HUD)]
        problems += [f'{where}: {m}' for m in sorted(set(canvas_problems(await p.ev(CANVAS_TEXT))))]
        problems += [f'{where}: {m}' for m in await p.ev(TAPS, ['brand', 'log', 'bankBtn', 'zIn', 'zOut', 'zFit', 'revBtn', 'track', 'chipH', 'edge'])]
        gap = await p.ev(HEADER)
        if gap is not None and gap < 8:
            problems.append(f'{where}: bench header title and close label are {gap:.0f} px apart')
        # the bank empty, a tired team and the bank back keep every box where it was
        base = await p.ev(BOXES)
        for js in ("ui.bank.bank=0", "s.tired=40", "s.tired=0;ui.bank.bank=28000"):
            await p.ev("()=>{const {s,ui}=__g();" + js + "}")
            await p.step(20)
            problems += [f'{where}: {js}: {d}' for d in diff(base, await p.ev(BOXES))]
            problems += [f'{where}: {js}: {m}' for m in await p.ev(CLIP, HUD)]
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
                problems += [f'{name} sheet {rid}: {m}' for m in await p.ev(WHY)]
                before = await p.ev(BOXES)
                await p.ev("()=>{const s=__g().s;s.c=new s.c.constructor(1e300);}")  # money is a Decimal: make one from its class
                await p.step(14)
                await p.ev("()=>{const b=[...document.querySelectorAll('#sheet button.up')].find(b=>!b.disabled);b&&b.click()}")
                await p.step(14)
                problems += [f'{name} sheet {rid} purchase: {d}' for d in diff(before, await p.ev(BOXES))]
                await p.ev("()=>closeSheet()")
                await p.step(2)
        await p.ctx.close()
    return problems


# every plot, from the floor plan the page loads (content/rooms.json; tiles of 22 world px)
_floor = json.load(open(os.path.join(HERE, 'content', 'rooms.json')))
PLOTS = {**{f['id']: f['plot'] for f in _floor['facilities']}, **{f's{k}': r['plot'] for k, r in enumerate(_floor['rooms'])}}
ROOMRECT = r"""(L) => { const g = __g(), c = g.cam, lab = document.getElementById('lab').getBoundingClientRect();
  const x = (L.x * 22 - c.x) * c.s + lab.left, y = (L.y * 22 - c.y) * c.s + lab.top;
  return [x, y, L.w * 22 * c.s, L.h * 22 * c.s]; }"""
VISIBLE = r"""() => { const lab = document.getElementById('lab').getBoundingClientRect(), b = document.getElementById('bench');
  const bottom = b.classList.contains('hid') ? lab.bottom : Math.min(lab.bottom, b.getBoundingClientRect().top);
  return [lab.left, lab.top, lab.right, bottom]; }"""


def inside(r, v, tol=2):
    return r[0] >= v[0] - tol and r[1] >= v[1] - tol and r[0] + r[2] <= v[2] + tol and r[1] + r[3] <= v[3] + tol


def overlap(a, b):
    return a[0] < b[0] + b[2] and b[0] < a[0] + a[2] and a[1] < b[1] + b[3] and b[1] < a[1] + a[3]


# The lab's overlays, in CSS px: whatever floats over the map window. The HUD (above the window), the bench and the
# dark backing of the note line and of the map bar (OPAQUE: the part below the fade) may hide a label whole; nothing
# the player needs may sit under any overlay otherwise, nor across an opaque one's edge.
OVERLAYS = r"""() => { const out = [], add = (n, el) => { if (!el || el.closest('.hid') || !el.getClientRects().length) return;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return;
    const r = el.getBoundingClientRect(); if (r.width >= 1 && r.height >= 1) out.push([n, r.left, r.top, r.width, r.height]); };
  const log = document.getElementById('log'); if (log.textContent.trim()) add('note line', document.getElementById('logT'));
  add('bank chip', document.getElementById('bankBtn'));
  add('zoom pill', document.querySelector('.zoom')); add('bench button', document.getElementById('revBtn'));
  add('first hint', document.getElementById('labhint')); add('bench', document.getElementById('bench'));
  add('map bar', document.getElementById('labbar'));
  const lab = document.getElementById('lab').getBoundingClientRect(); out.push(['HUD', 0, 0, innerWidth, lab.top]);
  return out; }"""
OPAQUE = {'HUD': (0, 0), 'bench': (0, 0), 'note line': (0, 4), 'map bar': (12, 0)}  # name: (fade at the top, fade at the bottom)


async def labels(p):
    """Room names and plot titles drawn on the map in one frame: [text, css box, on-screen px]."""
    names = set(await p.ev("()=>visibleRooms().map(v=>v.site?'+ '+__roomName(v.id):__roomName(v.id).toLowerCase())"))
    await p.ev("()=>{window.__ctext.length=0;window.__crec=true;__step(1,1000/60);window.__crec=false}")
    out = []
    for a in await p.ev("()=>window.__ctext"):
        if a['c'] == 'lc' and a['t'] in names:
            b = [v / 2 for v in a['b']]  # device px (DPR 2) to CSS px
            out.append((a['t'], [b[0], b[1], b[2] - b[0], b[3] - b[1]], float(a['font'].split('px')[0].split()[-1]) * a['sx'] / 2))
    return out


def hidden(r, occ):
    """Whether an opaque overlay hides r whole, or r is off the screen."""
    if r[1] > 844 or r[1] + r[3] < 0 or r[0] > 390 or r[0] + r[2] < 0:
        return True
    for n, x, y, w, h in occ:
        if n in OPAQUE:
            top, bottom = OPAQUE[n]
            if inside(r, [x, y + top, x + w, y + h - bottom], 0):
                return True
    return False


def clear_of(r, occ, what):
    """Problems if r runs under any overlay (r must be readable: not partly hidden, not under a see-through one)."""
    return [f'{what} {[round(v) for v in r]} is under the {n}' for n, *o in occ if overlap(r, o)]


async def overlays(browser, saves):
    """Room names and plot titles stay off the overlays in the early lab and the 90 minute lab, bench open or closed,
    and the early lab's names are drawn at least MIN_LABEL_PX tall on screen."""
    out, small = [], {}
    for name, save in [('fresh', None), ('save6m', saves[6]), ('save12m', saves[12]), ('save18m', saves[18]), ('save90m', saves[90]), ('save200m', saves[200])]:
        for bench in (True, False):
            p = await open_page(browser, None, save, bench)
            if name == 'save18m':  # after the first automation, with nothing banked (Round 5b: "bank · empty" sat on Mazes)
                await p.ev("()=>{const g=__g();g.s.st[0].auto=Math.max(1,g.s.st[0].auto);if(g.s.firstAuto==null)g.s.firstAuto=g.s.t;g.ui.bank.bank=0}")
            await p.step(120)
            occ = await p.ev(OVERLAYS)
            if name == 'save18m' and any(o[0] == 'bank chip' for o in occ):
                out.append(f'overlays: {name}: the bank chip shows while the bank is empty')
            got = await labels(p)
            if not got: out.append(f'overlays: {name} (bench {"open" if bench else "closed"}): no room names drawn')
            for t, r, px in got:
                if hidden(r, occ): continue
                out += [f'overlays: {name} (bench {"open" if bench else "closed"}): {m}' for m in clear_of(r, occ, f'"{t}"')]
                if name in EARLY: small[name] = min(small.get(name, 99), px)
            if bench and name in ('save90m', 'save200m'):  # a hint's look keeps every name clear too (Round 6: the slip hint's look cut the top row)
                for room in ('grading office', 'cooling plant', 'power room'):
                    await p.ev("(r)=>__hint('Test hint: act in the '+r+'.')", room)
                    for _ in range(40):  # it may wait behind a hint already up
                        if await p.ev("(r)=>document.getElementById('toast').textContent.includes(r)", room): break
                        await p.step(10)
                    await p.step(120)  # the camera has settled on the look, the toast still up
                    occ = await p.ev(OVERLAYS)
                    for t, r, px in await labels(p):
                        if not hidden(r, occ): out += [f'overlays: {name} (bench open, {room} hint): {m}' for m in clear_of(r, occ, f'"{t}"')]
            await p.ctx.close()
    for name, px in small.items():
        if px < MIN_LABEL_PX: out.append(f'overlays: {name}: room names are {px:.1f} px on screen (at least {MIN_LABEL_PX})')
    print('ui overlays  ' + ', '.join(f'{n} {v:.1f}px' for n, v in small.items()) + (' ok' if not out else f' FAIL ({len(out)})'))
    return out


MIN_LABEL_PX = 11
EARLY = ('fresh', 'save6m', 'save12m')  # the two-column lab, drawn large



SEEN = 1.3  # tiles of a room, from its north edge, that hold its wall screen (`SEEN` in src/ui/world.ts)


async def window_of(p):
    """The part of the screen the map can be seen in: VISIBLE, and on the river the screen's whole width, which its home view fills from edge to edge."""
    v = await p.ev(VISIBLE)
    return [0, v[1], 390, v[3]] if river() else v


async def lab_in_view(p, where):
    """The player's own lab is on screen: Mazes (the first training room) whole in the visible lab, off every overlay.
    While the home band holds the lab's frontier (with the bench open: the newest training room, when its plot or its
    next automation can be bought; Round 7 finding 1), that room instead, with a built room whole beside it, so the
    view is never an empty plot alone (Round 5b). On the campus (22 Dec 2026) the newest training rooms stand outside the
    home column: while one of those can be bought or automated, the edge badge is up to lead there."""
    far = await p.ev("()=>__far()")
    if far and not await whole_in_view(p, far) and not await p.ev("()=>__edge()"):
        await p.step(90)
        if not await p.ev("()=>__edge()"): return [f'{where}: {far} has something to buy off the screen, and no edge badge leads there']
    front = await p.ev("()=>__frontier()")
    if front and front != 's0' and not await whole_in_view(p, front) and await p.ev("()=>__edge()") == front:
        front = None  # too far down the campus to stand in the window with a built room (the bench is open): the edge badge leads there, and the view is the lab
    if river() and front and front != 's0' and not await whole_in_view(p, front):  # home is one place there: what is new stands where it stands, and the edge badge or the orange tag leads to it
        if not await p.ev("()=>__edge()||[...document.querySelectorAll('.otag')].some(e=>e.style.visibility==='visible')"): return [f'{where}: {front} is new and off the screen, and neither a badge nor the orange tag leads anywhere']
        front = None
    if front and front != 's0' and not await whole_in_view(p, front) and await p.ev("()=>__hung()"):
        # the bigger plan (owner, 23 Dec 2026): a lab a little taller than the window hangs from its top row with the bench closed, and
        # its lowest row is a short drag down. The newest room shows its wall screen there, and Mazes is whole (checked below).
        r, vis = await room_rect(p, front), await window_of(p)
        if r[1] + SEEN * r[3] / PLOTS[front]['h'] > vis[3] + 2: return [f'{where}: the lab hangs from its top row, and the frontier {front} {[round(v) for v in r]} does not show its wall screen']
        front = None
    if front and front != 's0':
        if not await whole_in_view(p, front):
            return [f'{where}: the frontier {front} {[round(v) for v in await room_rect(p, front)]} is not whole in the visible lab']
        built = await p.ev("()=>visibleRooms().filter(v=>!v.site).map(v=>v.id)")
        for rid in built:
            if await whole_in_view(p, rid): return []
        return [f'{where}: the frontier {front} is in view with no built room beside it']
    room, vis = await room_rect(p, 's0'), await window_of(p)
    if not inside(room, vis):
        return [f'{where}: Mazes {[round(v) for v in room]} is outside the visible lab {[round(v) for v in vis]}']
    return clear_of(room, await p.ev(OVERLAYS), f'{where}: Mazes')


def calm(save):
    """The save with its data store full and the archive's plot not open yet. The first rooms now run themselves from about
    10 minutes for a player who looks in every ten, so the 12 and 18 minute saves are short of data, and a lasting
    shortage keeps its plot in view (camera_mid checks that): these checks are about a lab with nothing pressing."""
    o = json.loads(save)
    o['s']['data'] = 1e5; o['s']['rv'].pop('data', None); o['s']['rv'].pop('short:data', None); o['s']['rv'].pop('site_data', None); o['s']['rv']['last'] = o['s']['t']
    return json.dumps(o)


CAMAT = "()=>{const c=__g().cam;return [c.x,c.y,c.s]}"


async def stays(p, frames, where):
    """With the bench open the view stays put while a card waits (founder, 22 Dec 2026): nothing the game does in these
    frames moves the map, by a pixel or by scale."""
    a = await p.ev(CAMAT); far = 0
    for _ in range(frames // 15): await p.step(15); b = await p.ev(CAMAT); far = max(far, abs(b[0] - a[0]) * a[2], abs(b[1] - a[1]) * a[2], 300 * abs(b[2] - a[2]))
    return [f'{where}: the view moved {far:.0f} px by itself with the bench open'] if far > 1 else []


async def by_badge(p, rid, where):
    """The edge badge points at rid, and a tap on it brings rid into view. On the river the next step's own tag or sign speaks before it (one sign at a time: tests/river_check.py, `signs`), so that is hushed here."""
    if river(): await p.ev("()=>{__tag(null);__step(60,1000/60)}")
    for _ in range(20):
        if await p.ev("()=>__edge()") in (rid, '!' + rid) and await p.ev(EDGE): break
        await p.step(15)
    e = await p.ev(EDGE)
    if not e or await p.ev("()=>__edge()") not in (rid, '!' + rid): return [f'{where}: no edge badge for {rid} off the screen ({await p.ev("()=>__edge()")})']
    await p.page.touchscreen.tap(e[0] + e[2] / 2, e[1] + e[3] / 2); await p.step(150)
    return [] if await whole_in_view(p, rid) else [f'{where}: a tap on the edge badge does not bring {rid} into view']


async def camera(browser, saves):
    problems = []
    # a new game: money makes plots appear; the camera must not rescale
    p = await open_page(browser, None, None, True)
    s0 = await p.ev("()=>__g().cam.s")
    await p.ev("()=>{const s=__g().s,N=s.c.constructor;s.c=new N(1e6);s.st[0].T=new N(20)}")
    await p.step(180)
    s1 = await p.ev("()=>__g().cam.s")
    if abs(s1 - s0) > 1e-6:
        problems.append(f'camera rescaled from {s0:.3f} to {s1:.3f} when money came in')
    # something opening beside the first house (the server room, across the way): the view stays put, the edge badge leads
    # there, and the tap zooms out once, to the home column's whole width; after that plots never rescale it
    await p.ev("()=>{__g().s.rv.servers=true}")
    problems += await stays(p, 240, 'the server room\'s plot opens')
    problems += await by_badge(p, 'servers', 'the server room\'s plot, bench open')
    s2 = await p.ev("()=>__g().cam.s")
    if not s2 < s1 - 0.05:
        problems.append(f'camera did not zoom out ({s1:.3f} -> {s2:.3f}) when a plot opened beside the first house')
    await p.ev("()=>{const s=__g().s,N=s.c.constructor;s.c=new N(1e30);s.rv.build1=s.rv.data=s.rv.energy=s.rv.water=s.rv.break=true}")
    await p.step(720)
    s3 = await p.ev("()=>__g().cam.s")
    if await p.ev("()=>__look()"): problems.append('camera: the look a tap asked for never ends')
    if abs(s3 - s2) > 1e-6:
        problems.append(f'camera rescaled from {s2:.3f} to {s3:.3f} when plots appeared in the open width')
    await p.ev("()=>{const s=__g().s;s.c=new s.c.constructor(1e6)}")
    # build the server room, looked for by its gauge: once built it sits above the bench, and its hint toast stays off it
    await p.ev("()=>lookRoom('servers')"); await p.step(90)
    await p.ev("()=>{openSite('servers')}")
    await p.step(2)
    await p.ev("()=>document.getElementById('siteBtn').click()")
    await p.step(90)  # the camera pans to it from the lab's home band
    room, vis = await room_rect(p, 'servers'), await window_of(p)
    if not inside(room, vis):
        problems.append(f'new server room {[round(v) for v in room]} is not inside the visible lab {[round(v) for v in vis]}')
    t = await p.ev("()=>{const t=document.getElementById('toast');if(!t.classList.contains('show'))return null;const r=t.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}")
    if t is None:
        problems.append('no hint toast after building the server room')
    else:
        if not inside(t, vis):
            problems.append(f'toast {[round(v) for v in t]} is outside the visible lab {[round(v) for v in vis]}')
        if overlap(t, room):
            problems.append('toast covers the server room it announces')
    await p.ctx.close()
    # a late lab with the bench open: a room built at the bottom, reached by its badge, is up above the bench
    p = await open_page(browser, None, saves[90], True)
    await p.ev("()=>{const s=__g().s;s.c=new s.c.constructor(1e30)}"); await p.step(90)
    problems += await stays(p, 300, 'the 90 minute lab, money for everything')
    # the shorter header shows the plot at once at this size, so the player pans up the column first: the badge is for a plot off the screen
    if inside(await room_rect(p, 's5'), await window_of(p)): await p.ev("()=>{const c=__g().cam;c.user=1;c.ts=c.s;c.ux=c.x;c.uy=c.y-220}"); await p.step(60)
    if inside(await room_rect(p, 's5'), await window_of(p)): problems.append('the 90 minute lab: the plot s5 is still on the screen after panning away (the check needs it off)')
    if river():  # the Machine's plot has opened too, and the badge leads there first: then to s5
        problems += await by_badge(p, 'hall', 'the 90 minute lab, the Machine first'); await p.step(200)
    problems += await by_badge(p, 's5', 'the 90 minute lab')
    await p.ev("()=>{const s=__g().s;s.c=new s.c.constructor(1e30);openSite('s5')}")
    await p.step(2)
    await p.ev("()=>document.getElementById('siteBtn').click()")
    await p.step(90)
    room, vis = await room_rect(p, 's5'), await window_of(p)
    if not inside(room, vis):
        problems.append(f'new room s5 {[round(v) for v in room]} is under the bench (visible lab {[round(v) for v in vis]})')
    problems += clear_of(room, await p.ev(OVERLAYS), 'new room s5')
    await p.ctx.close()
    # the data archive's plot opens (about 18 minutes in) where the player can see it with the bench closed; with it open
    # the view stays put until they ask; after a short look the camera goes back to the lab (Round 5b: it stayed on the plot, the only room in view)
    for bench in (True, False):
        p = await open_page(browser, None, calm(saves[18]), bench)
        where = f'data archive plot (bench {"open" if bench else "closed"})'
        if bench: await p.step(120)
        await p.ev("()=>{const s=__g().s;s.rv.data=true;s.c=new s.c.constructor(5000)}")
        if bench: problems += await stays(p, 300, where); await p.ev("()=>lookRoom('data')")
        elif river(): problems += await by_badge(p, 'data', where)  # home never goes to a plot by itself there
        await p.step(150)
        room, vis = await room_rect(p, 'data'), await window_of(p)
        if not inside(room, vis):
            problems.append(f'{where} {[round(v) for v in room]} is outside the visible lab {[round(v) for v in vis]}')
        problems += clear_of(room, await p.ev(OVERLAYS), where)
        await p.step(600)
        problems += await lab_in_view(p, f'{where}, after the look')
        await p.ctx.close()
    # the same plot when it opens because the lab has run out of data (the quicker opening's 12 minute lab), bench open: the
    # view stays put, the edge badge points at it, and while the shortage lasts a tap on its gauge brings it into view;
    # once it is built the camera goes home
    p = await open_page(browser, None, calm(saves[12]), True); await p.step(120)
    await p.ev("()=>{const s=__g().s;s.data=0;s.c=s.c.mul(0).add(5000)}"); problems += await stays(p, 210, 'out of data')
    if not await p.ev("()=>visibleRooms().some(v=>v.id==='data'&&v.site)"): problems.append('out of data: the archive\'s plot did not open (the check needs it)')
    problems += await stays(p, 1200, 'out of data, 24 s on')
    if not await p.ev("()=>__edge()"): problems.append('out of data: no edge badge is up')
    problems += await lab_in_view(p, 'out of data')
    x, y = await p.ev("()=>{const r=document.getElementById('rD').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}")
    await p.page.touchscreen.tap(x, y); await p.step(10); await p.ev("()=>closeSheet()"); await p.step(120)
    if not await whole_in_view(p, 'data'): problems.append('out of data: a tap on the data gauge does not bring the archive\'s plot into view')
    await p.ev("()=>{const s=__g().s;s.data=1e5;s.licenses=5;openSite('data');document.getElementById('siteBtn').click()}"); await p.step(900)
    problems += await lab_in_view(p, 'after the archive is built')
    await p.ctx.close()
    # a hint toast about a room is a button: the view stays put while it shows, a tap brings the room into view, then the
    # camera goes back (Round 5b: the grading office sat under the bench while "Hire a grader" repeated)
    p = await open_page(browser, None, calm(saves[12]), True)
    await p.ev("()=>__hint(\"Grading can't keep up: most runs go unchecked. Hire a grader ($20).\")")
    for _ in range(40):  # another hint may be up: wait for this one's turn
        if await p.ev("()=>{const t=document.getElementById('toast');return t.classList.contains('show')&&t.textContent.includes('Grading')}"): break
        await p.step(15)
    problems += await stays(p, 90, 'a hint about the grading office')
    t = await p.ev("()=>{const t=document.getElementById('toast');const r=t.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}")
    await p.page.touchscreen.tap(t[0] + t[2] / 2, t[1] + t[3] / 2); await p.step(10); await p.ev("()=>closeSheet()"); await p.step(120)
    room, vis = await room_rect(p, 'grading'), await window_of(p)
    if not inside(room, vis):
        problems.append(f'grading office {[round(v) for v in room]} is outside the visible lab {[round(v) for v in vis]} after its toast was tapped')
    await p.step(720)
    problems += await lab_in_view(p, 'after the grading toast')
    await p.ctx.close()
    # the fit button with the bench open frames the lab's home band, wherever the player had panned
    p = await open_page(browser, None, calm(saves[18]), True)
    await p.ev("()=>{const c=__g().cam;c.user=1;c.ts=c.s;c.ux=c.x;c.uy=900}")
    await p.step(60)
    await p.ev("()=>document.getElementById('zFit').click()")
    await p.step(420)  # past the look at any plot that opened meanwhile
    problems += await lab_in_view(p, 'fit with the bench open')
    await p.ctx.close()
    problems += await camera_mid(browser, saves)
    # the auto camera keeps the top row (the server room) out from under the bank chip
    p = await open_page(browser, None, saves[90], False)
    await p.ev("()=>{__g().ui.bank.bank=28000}")
    await p.step(120)
    occ = [o for o in await p.ev(OVERLAYS) if o[0] == 'bank chip']
    if not occ: problems.append('the 90 minute lab does not show the bank chip (the check needs it)')
    problems += clear_of(await room_rect(p, 'servers'), occ, 'server room (90 minutes)')
    await p.ctx.close()
    print('ui camera    ' + ('ok' if not problems else f'FAIL ({len(problems)})'))
    return problems


async def room_rect(p, rid):
    return await p.ev(ROOMRECT, await p.ev(f"()=>__lay['{rid}']"))


async def whole_in_view(p, rid):
    """Whether room rid is whole in the visible lab and clear of every overlay but the HUD's and the note line's backing."""
    room, vis = await room_rect(p, rid), await window_of(p)
    return inside(room, vis) and not clear_of(room, [o for o in await p.ev(OVERLAYS) if o[0] != 'HUD'], rid)


TOAST = "()=>{const r=document.getElementById('toast').getBoundingClientRect();return [r.x,r.y,r.width,r.height]}"
CONTROLS = ('note line', 'bank chip', 'zoom pill', 'bench button', 'bench')
# Lab pixels on the canvas above the map window (under the HUD): anything but the void colour, in device pixels.
HUD_INK = r"""() => { const lc = document.getElementById('lc'), x = lc.getContext('2d'), k = lc.width / lc.getBoundingClientRect().width;
  const h = Math.floor(document.getElementById('lab').getBoundingClientRect().top * k) - 2; if (h <= 0) return 0;
  const d = x.getImageData(0, 0, lc.width, h).data; let n = 0;
  for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 12) + Math.abs(d[i + 1] - 13) + Math.abs(d[i + 2] - 15) > 12) n++;
  return n; }"""


async def camera_mid(browser, saves):
    """Minutes 40 to 55 with the bench open (Round 6 finding 1: the same two rows from 31 to 60 min, while the hints
    named rooms under the bench). A lasting shortage leaves the view where it is and one tap on its gauge shows its room
    (founder, 22 Dec 2026: the camera used to go there by itself); the fit button pages
    through every room and plot and comes back; a hint that names a room is a button that opens that room's sheet
    and brings it into view."""
    out = []
    p = await open_page(browser, None, saves[50], True)
    await p.ev("()=>{const s=__g().s;s.chillers=0}")  # the cooling plant overheats too (the round's 23 to 31 minutes)
    await p.step(120); out += await stays(p, 1200, 'camera (50 min, a lasting shortage)')  # past the shortage hints' toasts
    pin = await p.ev("()=>__pin()")
    if not pin:
        out.append('camera (50 min, bench open): no lasting shortage is named (the save has one: data or water)')
    else:
        if not await whole_in_view(p, pin):
            out += await lab_in_view(p, 'camera (50 min, bench open), a lasting shortage')
            gauge = {'power': 'rE', 'cooling': 'rW', 'data': 'rD', 'servers': 'rC', 'grading': 'rJ'}[pin]
            x, y = await p.ev("(g)=>{const r=document.getElementById(g).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}", gauge)
            await p.page.touchscreen.tap(x, y); await p.step(10); await p.ev("()=>closeSheet()"); await p.step(120)
            if not await whole_in_view(p, pin): out.append(f'camera (50 min, bench open): a tap on the gauge does not bring the {pin} room into view')
            await p.step(700)
    # fit pages through the lab: every room and plot is whole in view on some page, and it comes back home
    rooms = await p.ev("()=>visibleRooms().map(v=>v.id)")
    seen, home = set(), None
    home0 = [r for r in rooms if await whole_in_view(p, r)]
    for i in range(14):
        await p.ev("()=>document.getElementById('zFit').click()")
        await p.step(150)
        now = [r for r in rooms if await whole_in_view(p, r)]
        seen.update(now)
        if now == home0 and i > 0:
            home = i
            break
    missing = [r for r in rooms if r not in seen]
    if missing:
        out.append(f'camera (50 min, bench open): fit never shows {missing}')
    if home is None:
        out.append('camera (50 min, bench open): fit does not come back home')
    # a hint naming a room: its toast is a button; a tap opens the room's sheet and the room is in view after
    want = 'cooling'
    await p.ev("()=>__hint('Racks are overheating. Install a chiller ($9.99M) in the cooling plant.')")
    for _ in range(40):
        await p.step(15)
        if await p.ev("()=>__tapId()") == want:
            break
    if await p.ev("()=>__tapId()") != want:
        out.append('camera (50 min, bench open): the cooling plant hint toast is not a button for the cooling plant')
    else:
        await p.step(30)
        # the toast keeps to a slot that covers no control (Round 6 finding 5: it sat on the bank chip)
        tb = await p.ev(TOAST)
        out += [f'camera (50 min, bench open): the hint toast {[round(v) for v in tb]} covers the {o[0]}'
                for o in await p.ev(OVERLAYS) if o[0] in CONTROLS and overlap(tb, o[1:])]
        t = [tb[0] + tb[2] / 2, tb[1] + tb[3] / 2]
        await p.page.touchscreen.tap(t[0], t[1])
        await p.step(10)
        sh = await p.ev("()=>__sheetOf()")
        if not sh or sh.get('id') != want:
            out.append(f'camera (50 min, bench open): a tap on the cooling plant hint opened {sh}, not its sheet')
        await p.ev("()=>closeSheet()")
        await p.step(60)
        if not await whole_in_view(p, want):
            out.append('camera (50 min, bench open): the cooling plant is not in view after its hint was tapped')
    # with a sheet open, a toast sits above it, off its header
    await p.ev("()=>{openRoom('data');__hint('Out of data: the check asks for a dataset in the data archive.')}")
    for _ in range(40):
        await p.step(15)
        if 'the check asks' in await p.ev("()=>{const t=document.getElementById('toast');return t.classList.contains('show')?t.textContent:''}"):
            break
    else:
        out.append('camera (50 min, bench open): the hint never showed over an open sheet')
    tb, sh = await p.ev(TOAST), await p.ev("()=>document.getElementById('sheet').getBoundingClientRect().top")
    if tb[1] + tb[3] > sh:
        out.append(f'camera (50 min, bench open): the toast {[round(v) for v in tb]} covers the open sheet (top {sh:.0f})')
    await p.ev("()=>closeSheet()")
    # the lab is drawn only in its window: panned far down, nothing of it shows under the HUD (Round 6 finding 5)
    await p.ev("()=>{const c=__g().cam;c.user=1;c.ts=c.s;c.ux=c.x;c.uy=14*22}")
    await p.step(60)
    n = await p.ev(HUD_INK)
    if n:
        out.append(f'camera (50 min, panned): {n} pixels of the lab drawn under the HUD')
    await p.ctx.close()
    return out


JUDGING_HINT = "()=>__hint(\"Grading can't keep up: most runs go unchecked. Hire a grader.\")"
EDGE = "()=>{const e=document.getElementById('edge');if(e.classList.contains('hid'))return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}"


async def frontier(browser, saves):
    """Round 7 finding 1: Code repair's plot (the seventh row) was open and affordable, and the player never saw it.
    Since founder brief 3 of 21 Dec, 12:11 it opens once Drawing stands, before the Machine; the save is from the first second it can be paid for (saves['plot 8']), whatever the pace. The home view shows the lab's frontier or, since the campus put it in the west wing, the edge badge to it, bench open or closed; fit pages through the lab while a
    judging hint is up; and once the plot is off the screen an edge badge points at it, clear of the hint toast and
    every control, and a tap on it brings the plot into view."""
    out = []
    for bench in (True, False):
        where = f'frontier (bench {"open" if bench else "closed"})'
        p = await open_page(browser, None, saves['plot 8'], bench)
        site = await p.ev("()=>{const v=visibleRooms().find(v=>v.id==='s8');return v?v.site:null}")
        if site is not True:
            out.append(f'{where}: Code repair is not an open plot on the save ({site})')
            await p.ctx.close()
            continue
        await p.step(600)  # past any look
        if river(): await p.ev("()=>{__tag(null);__step(60,1000/60)}")  # the next step's own tag or sign speaks before the badge
        if not await whole_in_view(p, 's8') and await p.ev("()=>__edge()") != 's8':
            out.append(f'{where}: the home view leaves out Code repair\'s plot, and no edge badge leads there {[round(v) for v in await room_rect(p, "s8")]}')
        # fit pages through the lab with a judging hint up (Round 7: six presses did nothing): every press moves the camera
        ys = [await p.ev("()=>__g().cam.uy")]
        for i in range(3 if bench else 2):
            await p.ev(JUDGING_HINT)
            await p.ev("()=>document.getElementById('zFit').click()")
            await p.step(90)
            ys.append(await p.ev("()=>__g().cam.uy"))
        if any(abs(a - b) < 4 for a, b in zip(ys, ys[1:])):
            out.append(f'{where}: fit does not page with a judging hint up (camera tops {[round(y) for y in ys]})')
        # off the screen: the badge points at it, a hint can't push it away, and a tap brings the plot back
        await p.ev("()=>{const c=__g().cam;c.user=1;c.ts=c.s;c.ux=c.x;c.uy=-60}")
        await p.ev(JUDGING_HINT)
        up = "()=>{const t=document.getElementById('toast');return t.classList.contains('show')&&t.textContent.includes('Grading')}"
        for want in (False, True):  # hints queue behind each other (4.6 s apiece): wait for a fresh one to come up
            for _ in range(80):
                if bool(await p.ev(up)) == want: break
                await p.step(5)
        await p.step(60)
        e = await p.ev(EDGE)
        if not e or await p.ev("()=>__edge()") != 's8':
            out.append(f'{where}: no edge badge for Code repair\'s plot off the screen ({await p.ev("()=>__edge()")})')
        else:
            if await p.ev("()=>document.getElementById('toast').classList.contains('show')"):
                if overlap(e, await p.ev(TOAST)): out.append(f'{where}: the hint toast covers the edge badge')
            else:
                out.append(f'{where}: the judging hint did not show (the badge is not tested against it)')
            out += [f'{where}: the edge badge {[round(v) for v in e]} covers the {o[0]}' for o in await p.ev(OVERLAYS) if o[0] in CONTROLS and overlap(e, o[1:])]
            out += [f'{where}: {m}' for m in await p.ev(TAPS, ['edge'])]
            await p.page.touchscreen.tap(e[0] + e[2] / 2, e[1] + e[3] / 2)
            await p.step(120)
            if not await whole_in_view(p, 's8'):
                out.append(f'{where}: a tap on the edge badge did not bring Code repair\'s plot into view')
            if await p.ev(EDGE) and await p.ev("()=>__edge()") == 's8':  # GPU kernels' plot, open too, may have the badge now
                out.append(f'{where}: the edge badge still points at Code repair\'s plot with the plot in view')
        await p.ctx.close()
    print('ui frontier  ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def zoom_labels(browser, saves):
    """Round 7 finding 5: after a tap on + the names kept the fitted view's growth (about 16 px, then 23 px on screen),
    ran into the next room and were cut under the note line. After +, + (bench open and closed) they are
    drawn at the map's own scale (9 px in world units), none is wider than its room, and none is cut by an overlay."""
    out = []
    for bench in (False, True):
        where = f'zoom labels (190 min, bench {"open" if bench else "closed"})'
        p = await open_page(browser, None, saves[190], bench)
        await p.step(300)
        for _ in range(2):
            await p.ev("()=>document.getElementById('zIn').click()")
            await p.step(30)
        await p.step(60)
        ids = await p.ev("()=>Object.fromEntries(visibleRooms().map(v=>[v.site?'+ '+__roomName(v.id):__roomName(v.id).toLowerCase(),v.id]))")
        occ, got = await p.ev(OVERLAYS), await labels(p)
        if not got and not bench: out.append(f'{where}: no room names drawn')  # bench open, the window is shorter than a room at this zoom
        for txt, r, px in got:
            if hidden(r, occ): continue
            room = await room_rect(p, ids[txt])
            if r[2] > room[2]: out.append(f'{where}: "{txt}" is {r[2]:.0f} px wide in a room {room[2]:.0f} px wide')
            out += [f'{where}: {m}' for m in clear_of(r, occ, f'"{txt}"')]
        k = await p.ev("()=>{const c=__g().cam;return c.s}")
        fonts = {a['font'] for a in await p.ev("()=>window.__ctext") if a['c'] == 'lc' and a['t'] in ids and not a['t'].startswith('+')}
        if k > 1.3 and any(' 9px' not in f for f in fonts): out.append(f'{where}: at scale {k:.2f} names are drawn in {sorted(fonts)}, not at the map\'s 9 px')
        await p.ctx.close()
    print('ui zoom lbls ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def wall_tag(browser, saves):
    """Round 6: Mazes' "self-made · d4" was printed over its wall screen's maze. On the wall it is a tag above the
    screen, like the level's; on the bench card there is none (reveal_tell)."""
    out = []
    p = await open_page(browser, None, saves[90], False)
    await p.ev("()=>{__g().s.st[0].auto=3}")
    await p.step(400)
    await p.ev("()=>{window.__ctext.length=0;window.__crec=true;__step(1,1000/60);window.__crec=false}")
    got = [a for a in await p.ev("()=>window.__ctext") if a['c'] == 'lc' and a['t'].startswith('self-made')]
    top = (await room_rect(p, 's0'))[1] + 6 * await p.ev("()=>__g().cam.s")  # the screen's top edge (rooms.ts: sy = Y + 6)
    if not got:
        out.append('wall tag: no "self-made" tag on the looping Mazes room')
    for a in got:
        if a['b'][3] / 2 > top + 3:
            out.append(f'wall tag: "{a["t"]}" reaches {a["b"][3] / 2 - top:.1f} px into the wall screen')
    await p.ctx.close()
    print('ui wall tag  ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def time_away(browser, saves):
    """Hours away are banked however the page learns of them (24 Dec 2026: a computer that slept with the game on its screen lost the night, for no page was ever hidden). Nine hours without a word bank what the same nine hours hidden do, and
    say so; a tap that saves before the first frame, or a page closed in the background, loses none of them; hidden, slept and shown again they count once; a clock set back banks nothing, and a minute without a frame is no time away."""
    out = []; H = 3600_000; bank = "()=>[Math.round(__g().ui.bank.bank),document.getElementById('toast').classList.contains('show')?document.getElementById('toast').textContent:'']"
    say = lambda hidden: f"()=>{{Object.defineProperty(document,'hidden',{{configurable:true,get:()=>{'true' if hidden else 'false'}}});document.dispatchEvent(new Event('visibilitychange'))}}"
    async def went(name, query, *steps, want, words):
        p = await open_page(browser, None, saves[50], False, query=query); await p.ev("()=>{closeSheet();__g().ui.bank.bank=0}"); await p.step(600)
        for js in steps: await p.ev(js)
        got = await p.ev(bank); seen = got[1]
        for _ in range(40):
            await p.step(10); now = await p.ev(bank); seen = seen if 'Welcome' in seen else now[1]
        now = await p.ev(bank); told = 'Welcome back' in seen; kept = json.loads(await p.ev("()=>{document.getElementById('bhd').click();return localStorage.getItem('recursive-v5')}"))['ui']['bank']['bank']
        if not -1 <= now[0] - want <= 6 or told != words or not -1 <= kept - want <= 6:  # the last moment seen is the last save, up to five seconds before
            out.append(f'time away, {name} ({query or "today"}): banked {now[0]} s and saved {kept:.0f}, wanted {want}; it said {seen!r}')
        await p.ctx.close()
    # the virtual clock moves without a frame, as in a sleep; a frame comes with the next step
    sleep = lambda h: f"()=>__sleep({h * H})"; still = "()=>__step(2,1000/60)"
    for q in ('', '?river'):
        await went('hidden for three hours', q, say(True), sleep(3), say(False), still, want=3 * 3600, words=True); await went('asleep for three hours, no word', q, sleep(3), still, want=3 * 3600, words=True)
        await went('asleep for nine hours', q, sleep(9), still, want=8 * 3600, words=True)
    await went('hidden and asleep', '', say(True), sleep(3), still, say(False), still, want=3 * 3600, words=True)
    await went('asleep, and a tap before the first frame', '', sleep(3), "()=>document.getElementById('bhd').click()", still, want=3 * 3600, words=True)
    await went('hidden, then closed', '', say(True), sleep(3), "()=>dispatchEvent(new Event('pagehide'))", still, want=3 * 3600, words=True)
    await went('the clock set back', '', sleep(-3), still, want=0, words=False); await went('back and forward again', '', sleep(-3), still, sleep(3), still, want=0, words=False)
    await went('fifty seconds without a frame', '', "()=>__sleep(50000)", still, want=0, words=False)
    print('ui time away ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def early_return(browser, saves):
    """A return after hours away shows that time passed, before any room automates too (Round 5's blocker): the
    welcome-back line names the bank and what it buys, the bank chip shows it, and nothing else moves."""
    out = []
    p = await open_page(browser, None, saves[6], False)
    base = await p.ev(BOXES)
    await p.ctx.close()
    p = await open_page(browser, None, saves[6], False, away=3 * 3600)
    if await p.ev("()=>__g().s.st.some(x=>x.auto>0)"):
        out.append('early return: the 6 minute save already automates, so it no longer tests an early return')
    got = await p.ev("""()=>{const t=document.getElementById('toast'),b=document.getElementById('bankBtn');
      return {toast:t.classList.contains('show')?t.textContent:'',chip:b&&getComputedStyle(b).visibility==='visible'?b.textContent:''}}""")
    if '3h' not in got['toast'] or 'banked' not in got['toast']:
        out.append(f"early return: 3 h away shows no welcome-back line naming the bank (toast {got['toast']!r})")
    if '3h' not in got['chip']:
        out.append(f"early return: the bank chip does not show 3 h banked (chip {got['chip']!r})")
    out += [f'early return: {d}' for d in diff(base, await p.ev(BOXES)) if not d.startswith('#bankBtn')]
    out += [f'early return: {m}' for m in await p.ev(CLIP, HUD)]
    await p.ctx.close()
    # the chip hides while the bank holds only a leftover (Round 6: "bank 0s · ×1" all session after a glance away),
    # and shows banked time worth a tap
    p = await open_page(browser, None, saves[18], False)
    await p.ev("()=>{const g=__g();g.s.st[0].auto=Math.max(1,g.s.st[0].auto);if(g.s.firstAuto==null)g.s.firstAuto=g.s.t}")
    for sec, want in ((0.7, False), (4, False), (3600, True)):
        await p.ev(f"()=>{{__g().ui.bank.bank={sec}}}")
        await p.step(30)
        vis = await p.ev("()=>{const b=document.getElementById('bankBtn');return !!b&&getComputedStyle(b).visibility==='visible'}")
        if vis != want:
            out.append(f"bank chip: {'hidden' if want else 'shown'} with {sec} s banked")
    await p.ctx.close()
    # a return with a shortage hint waiting (Round 6 finding 3: the hint cut the welcome-back line to about 1.2 s):
    # the welcome line holds its full time, then the hint follows
    p = await open_page(browser, None, saves[50], True, away=3600)
    seen = []
    for _ in range(16):  # open_page has played 2 s; 8 s more, a sample each half second
        seen.append(await p.ev("()=>{const t=document.getElementById('toast');return t.classList.contains('show')?t.textContent:''}"))
        await p.step(30)
    held = 0
    for m in seen:
        if 'Welcome back' not in m: break
        held += 1
    if held < 5:  # 2 s + 2.5 s: on screen at least 4.5 s of its 5
        out.append(f'return with a hint waiting: the welcome-back line lasts about {2 + held / 2:.1f} s ({seen[:held + 1]})')
    if not any(m and 'Welcome back' not in m for m in seen[held:]):
        out.append('return with a hint waiting: no hint follows the welcome-back line')
    await p.ctx.close()
    print('ui return    ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def record_chips(browser, saves):
    """Round 5b finding 3, after the cuts: the record chip appears with a one-time note naming it, a tap opens a sheet that
    explains it and says how much is fake now (the "fake now" chip's number), and the chip never changes size or moves
    whatever its number or colour. Under its limit it says so without colour too (a "!")."""
    out = []
    p = await open_page(browser, None, saves[18], False)
    await p.ev("()=>{const s=__g().s;s.rv.fake=true;delete s.rv.chipsSeen}")
    toasts = []
    for _ in range(12):  # the fake beat's own hint comes first; this note waits its turn in the hint queue
        await p.step(40)
        toasts.append(await p.ev("()=>document.getElementById('toast').textContent"))
    got = await p.ev("()=>({vis:['chipH'].map(i=>!document.getElementById(i).closest('.hid'))})")
    got['toast'] = ' | '.join(dict.fromkeys(toasts))
    if not all(got['vis']):
        out.append(f"chips: the record is not shown once fake progress is revealed ({got['vis']})")
    if 'Record' not in got['toast'] or 'fake now' not in got['toast']:
        out.append(f"chips: no one-time note names the record chip when it appears (toast {got['toast']!r})")
    base = await p.ev(BOXES)
    for js in ("s.st.forEach(x=>x.P=x.T.mul(20))", "s.hon=0.2*s.honT;s.stats.hacksPassed=s.stats.hacksShown", "s.st.forEach(x=>x.P=x.T)"):
        await p.ev("()=>{const s=__g().s;" + js + "}")
        await p.step(20)
        out += [f'chips: {js}: {d}' for d in diff(base, await p.ev(BOXES))]
        out += [f'chips: {js}: {m}' for m in await p.ev(CLIP, HUD)]
        if 'hon=' in js:
            mark = await p.ev("()=>{const c=document.getElementById('chipH');return [c.classList.contains('bad'),getComputedStyle(c.querySelector('b'),'::after').content]}")
            if not mark[0] or '!' not in mark[1]: out.append(f'chips: a record under its limit is not marked without colour ({mark})')
    for chip, k in (('chipH', 'your record'),):
        await p.ev(f"()=>document.getElementById('{chip}').click()")
        await p.step(4)
        got = await p.ev("()=>document.getElementById('modal').classList.contains('show')?document.querySelector('#sheet .k').textContent:''")
        if got != k:
            out.append(f'chips: a tap on {chip} does not open the {k!r} sheet (got {got!r})')
        out += [f'chips: {chip} sheet: {m}' for m in await p.ev(CLIP, ['#sheet'])]
        fake = await p.ev("()=>[...document.querySelectorAll('#sheet .stats tr')].filter(r=>/^Fake now/.test(r.textContent)).map(r=>r.textContent)")
        if len(fake) != 1 or '%' not in fake[0]: out.append(f'chips: the record sheet does not say how much is fake now ({fake})')
        await p.ev("()=>closeSheet()")
        await p.step(2)
    # red only when it is earned (founder review of 22 Dec, 15:00), in the same box; the sheet says why, in plain words
    why = "()=>{const c=document.getElementById('chipH');closeSheet();const r=c.getBoundingClientRect(),o={bad:c.classList.contains('bad'),t:c.textContent,w:Math.round(r.width),wide:c.scrollWidth>c.clientWidth+1};c.click();o.why=document.querySelector('#sheet p.why')?.textContent||'';closeSheet();return o}"
    rec = "(a)=>{const s=__g().s;s.honT=1e6;s.hon=a[0]*1e6;s.audits=0;s.stats.hacksShown=100;s.stats.hacksPassed=a[1]}"
    box = None
    for what, a, bad, words in (('messy start', [.4, 0], False, ['It started messy.', 'is real, so this is climbing.']), ('cheats passed', [.8, 40], True, ['Cheats you passed cost 10 points.']), ('over the line', [.95, 0], False, [])):
        await p.ev(rec, a); await p.step(20); got = await p.ev(why); box = box or got['w']
        if got['bad'] != bad or got['w'] != box or got['wide'] or ('↑' in got['t']) != (what == 'messy start') or any(w not in got['why'] for w in words) or (not words and got['why']): out.append(f'chips: the record, {what}: {got}')
    await p.ctx.close()
    print('ui chips     ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


# What the lab's picture shows that the bank chip must never sit on (founder brief J): every room and plot, what
# passed rooms built, the road, and the exam room across it, in CSS px, cut to the map window
# (the canvas draws nothing above it: HUD_INK). Returns [thing, chip box, thing box] for each overlap, and the
# chip's box (null when it is not up) with the window's top.
CHIP_CLEAR = r"""() => { const c = __g().cam, lab = document.getElementById('lab').getBoundingClientRect(), T = 22, N = __north;
  const scr = (x, y, w, h) => [(x * T - c.x) * c.s + lab.left, (y * T - c.y) * c.s + lab.top, w * T * c.s, h * T * c.s];
  const things = visibleRooms().map(v => { const L = __lay[v.id]; return [v.id, scr(L.x, L.y, L.w, L.h)]; });
  const gr = __g().s.grad || []; __gradMap().plots.forEach((P, k) => { if (P && gr[k]) things.push(['built by room ' + k, scr(P[0], P[1], P[2], P[3])]); });
  const rd = scr(0, -4.3, 0, 1.4); things.push(['road', [0, rd[1], innerWidth, rd[3]]]);
  things.push(['exam room', scr(N.x0, N.y0, N.x1 - N.x0, N.y1 - N.y0)]);
  const cut = r => { const y0 = Math.max(r[1], lab.top), y1 = Math.min(r[1] + r[3], lab.bottom); return [r[0], y0, r[2], y1 - y0]; };
  const el = document.getElementById('bankBtn'), r = el.getBoundingClientRect(), a = getComputedStyle(el).visibility === 'hidden' ? null : [r.x, r.y, r.width, r.height];
  const hit = []; if (a) for (const [m, r0] of things) { const b = cut(r0);
    if (b[3] > 0 && a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]) hit.push([m, a.map(Math.round), b.map(Math.round)]); }
  return { hit, chip: a, top: lab.top }; }"""
CHIP_STATES = (  # the bank's states: none may move a box (the chip's, the lab's, the note line's)
    ('bank locked', "g.ui.bank.bank=28000;for(const x of g.s.st)x._a=x.auto,x.auto=0"),
    ('bank ×20', "for(const x of g.s.st)if(x._a!=null){x.auto=x._a;delete x._a}g.ui.bank.bank=28000;setSpeed(20)"),
    ('bank empty', "setSpeed(1);g.ui.bank.bank=0"),
    ('bank back', "g.ui.bank.bank=28000"),
    ('tired', "g.s.tired=40"),
)
CHIP_BOXES = r"""() => { const o = {}; for (const s of ['#road', '#bankSlot', '#bankBtn', '#lab', '#log', '#track', '.zoom', '#revBtn']) {
    const e = document.querySelector(s); if (!e || !e.getClientRects().length) continue; const r = e.getBoundingClientRect();
    o[s] = [r.x, r.y, r.width, r.height].map(v => Math.round(v)).join(','); } return o; }"""


async def chip_slots(browser, saves):
    """Founder brief J: the bank chip has a slot of its own above the lab (in the road's row), so it never sits on the lab's
    picture. On the fresh, 12, 90, 190 and 240 minute saves, bench open and closed, with the chip up, at the auto
    camera, zoomed in, zoomed all the way out, each Fit page and panned to the second building, it overlaps no room,
    plot, thing a room built, road or exam room, it sits above the map window, and nothing of the lab is drawn
    above the window. Its box, the lab's and the note line's stay put through the bank's states (locked, x20, empty)
    and a tired team; the toast and the zoom pill and bench button never touch it."""
    out = []
    for name, save in [('fresh', None), ('12m', saves[12]), ('90m', saves[90]), ('190m', saves[190]), ('240m', saves[240])]:
        for bench in (True, False):
            where = f'chips {name} (bench {"open" if bench else "closed"})'
            p = await open_page(browser, None, save, bench)
            await p.ev("()=>{__g().ui.bank.bank=28000}")
            await p.step(60)
            if not await p.ev("()=>getComputedStyle(document.getElementById('bankBtn')).visibility==='visible'"):
                out.append(f'{where}: the bank chip is not up (the check needs it)')
            base = await p.ev(CHIP_BOXES); said = await p.ev("()=>document.getElementById('revBtn').textContent")
            cams = [('auto', None), ('zoomed in', "zIn;zIn"), ('zoomed out', "zOut;zOut;zOut;zOut"), ('fit', "zFit")] + [(f'fit page {i}', "zFit") for i in range(2, 5)]
            for cam, taps in cams:
                for b in (taps or '').split(';'):
                    if b: await p.ev(f"()=>document.getElementById('{b}').click()"); await p.step(4)
                await p.step(90)
                got = await p.ev(CHIP_CLEAR)
                out += [f'{where}, {cam}: the bank chip {h[1]} overlaps the {h[0]} {h[2]}' for h in got['hit']]
                r = got['chip']
                if not r: out.append(f'{where}, {cam}: the bank chip went'); continue
                if r[1] + r[3] > got['top'] + .5: out.append(f'{where}, {cam}: the bank chip {[round(v) for v in r]} reaches into the map window (top {got["top"]:.0f})')
                n = await p.ev(HUD_INK)
                if n: out.append(f'{where}, {cam}: {n} pixels of the lab drawn above the map window')
                t = await p.ev("()=>{const t=document.getElementById('toast');if(!t.classList.contains('show'))return null;const r=t.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}")
                ctl = [o for o in await p.ev(OVERLAYS) if o[0] in ('zoom pill', 'bench button')]
                if t and overlap(t, r): out.append(f'{where}, {cam}: the toast {[round(v) for v in t]} covers the bank chip')
                out += [f'{where}, {cam}: the {o[0]} touches the bank chip' for o in ctl if overlap(o[1:], r)]
            if name == '240m':  # what a passed room built goes up (18:11 play: the bank chip sat on what had just appeared)
                await p.ev("()=>{const s=__g().s,k=s.st.findIndex(x=>x.id==='code'),g=s.grad||(s.grad=s.st.map(()=>0));g[k]=0;__step(2,16);g[k]=1}")
                await p.ev("()=>document.getElementById('zFit').click()")
                for i in range(4):
                    await p.step(60)
                    got = await p.ev(CHIP_CLEAR)
                    out += [f'{where}, a room passes: the bank chip {h[1]} overlaps the {h[0]} {h[2]}' for h in got['hit']]
                if not await p.ev("()=>__gradBusy()"): out.append(f'{where}: no show is playing (the check needs one)')
            await p.ev("()=>{const c=__g().cam,N=__north;c.user=1;c.ts=c.s;c.ux=c.x;c.uy=N.y0*22}")  # panned up to the second building
            await p.step(60)
            got = await p.ev(CHIP_CLEAR)
            out += [f'{where}, panned north: the bank chip {h[1]} overlaps the {h[0]} {h[2]}' for h in got['hit']]
            n = await p.ev(HUD_INK)
            if n: out.append(f'{where}, panned north: {n} pixels of the lab drawn above the map window')
            for st, js in CHIP_STATES:
                await p.ev("()=>{const g=__g();" + js + "}")
                await p.step(20)
                now, says = await p.ev(CHIP_BOXES), await p.ev("()=>document.getElementById('revBtn').textContent")
                if says != said and '#revBtn' in base and '#revBtn' in now: base['#revBtn'], said = now['#revBtn'], says  # a flagged run reached your desk meanwhile, so the bench button says so: new words, not a chip's doing
                out += [f'{where}, {st}: {d}' for d in diff(base, now)]
            await p.ctx.close()
    print('ui chip slots ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def tired(browser, saves):
    """Round 5b finding 4: tiredness shows where the player looks when it happens. The first time the researchers are
    worn out (here from passed cheats, before any break room) a hint says why and names the mark, the note
    line says it, and each tired researcher on screen carries a drawn z; rested researchers carry none."""
    out = []
    p = await open_page(browser, None, saves[6], True)
    await p.step(30)
    await p.step(600)  # hints take turns: the one about dots, due in this save too, has its say first
    if await p.ev("()=>__tiredMarks()"):
        out.append('tired: rested researchers carry the tired mark')
    await p.ev("()=>{const s=__g().s;s.tired=40;delete s.rv.tiredSeen}")
    await p.step(60)
    got = await p.ev("()=>({toast:document.getElementById('toast').textContent,marks:__tiredMarks()})")
    for _ in range(8):  # the hint lies in the note line's slot for 4.2 s, and the note is typed once it has gone (note_after): within 8 s of it
        await p.step(60); got['log'] = await p.ev("()=>document.getElementById('log').textContent")
        if 'tired' in got['log']: break
    if 'passed cheats' not in got['toast'] or 'marked z' not in got['toast']:
        out.append(f"tired: no hint says passed cheats tired the team and names the mark (toast {got['toast']!r})")
    if 'tired' not in got['log']:
        out.append(f"tired: the note line does not say the team is tired (log {got['log']!r})")
    if not got['marks']:
        out.append('tired: no tired researcher on screen carries the mark')
    await p.ctx.close()
    print('ui tired     ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


# Pick the lab's weather seed for the spell the save is in (halfway through it), so the sky is what the check needs.
SKY = r"""(want) => { const g = __g(), s = g.s; s.t = Math.floor(s.t / 600) * 600 + 300;
  for (let w = 1; w < 20000; w++) { s.wseed = w; const G = g.derive(s);
    if (want === 'clear' ? G.rain === 0 && G.heat === 0 : want === 'rain' ? G.rain > 0.6 : G.heat > 0.6) return w; } return 0; }"""


# Frame-time budget: the median cost of one whole frame (rules tick, people, drawing, HUD) on the late-game lab,
# over 60 s of play. Half of a 60 Hz frame leaves room for a slower phone than the test machine.
FRAME_BUDGET_MS = 8.0
FRAMES = r"""() => { const t = []; for (let i = 0; i < 3600; i++) { const a = __realNow(); __step(1, 1000/60); t.push(__realNow() - a); }
  t.sort((a, b) => a - b); return [t[t.length >> 1], t[Math.floor(t.length * .95)]]; }"""


async def frame_time(browser, saves):
    p = await open_page(browser, None, saves[330], True)
    if await p.ev("()=>document.getElementById('modal').classList.contains('show')"):
        await p.ctx.close()
        print('ui frames    FAIL (the 330 minute save did not load, so there is no busy lab to time)')
        return ['frame check: the 330 minute save did not load']
    await p.ev(SKY, 'rain')  # in the rain: every streak and puddle drawn too
    med, p95 = await p.ev(FRAMES)
    await p.ctx.close()
    ok = med <= FRAME_BUDGET_MS
    print(f'ui frames    median {med:.2f} ms, 95th {p95:.2f} ms (budget {FRAME_BUDGET_MS:.0f} ms median) ' + ('ok' if ok else 'FAIL'))
    return [] if ok else [f'median frame {med:.2f} ms is over the {FRAME_BUDGET_MS:.0f} ms budget']


# from afar on the river: a part of the place that stands and has no plate, or whose plate is nearer to another part's room than to its own, unless that one's own plate is nearer still; and a plate with any of its points on a room, by its outline
PARTS = """()=>{const c=__g().cam,l=document.getElementById('lab').getBoundingClientRect(),k=c.s*22,S=__signs().map(q=>({n:q[0],x:(q[1]-l.left)/k+c.x/22,y:(q[2]-l.top)/k+c.y/22,w:q[3]/k,h:q[4]/k})),R=__river(),bad=[],hides=[],V=visibleRooms();
  const inside=(o,x,y)=>{let c=false;for(let i=0,j=o.length-1;i<o.length;j=i++){const[a,b]=o[i],[p,q]=o[j];if(b>y!==q>y&&x<(p-a)*(y-b)/(q-b)+a)c=!c}return c};
  const gap=(s,id)=>{const r=__lay[id],x=s.x+s.w/2,y=s.y+s.h/2;return Math.hypot(Math.max(x-r.x-r.w,r.x-x,0),Math.max(y-r.y-r.h,r.y-y,0))},up=V.filter(v=>!v.site).map(v=>v.id);
  const yours=['office','s0','grading','break','lounge'];  // the whole of your bank, which is named once your office stands: always
  for(const a of R.parts){if(a.name==='your side')a.rooms=yours;const own=a.rooms.filter(id=>up.includes(id));if(!own.length)continue;const s=S.find(q=>q.n===a.name);if(!s){bad.push('no plate says "'+a.name+'", where '+own+' stands');continue}
    if(a.name==='the village')continue;const near=Math.min(...own.map(id=>gap(s,id))),o=up.filter(id=>!own.includes(id)&&!R.parts.some(q=>q!==a&&q.rooms.includes(id)&&S.some(p=>p.n===q.name&&gap(p,id)<gap(s,id)))).map(id=>[gap(s,id),id]).sort((p,q)=>p[0]-q[0])[0];if(o&&o[0]+.3<near)bad.push('the plate "'+a.name+'" stands nearer to '+o[1]+' than to '+own)}
  for(const s of S)for(const v of V){const o=R.shapes[v.id].poly;let hit=false;for(let i=0;i<=30&&!hit;i++)for(let j=0;j<=8&&!hit;j++)hit=inside(o,s.x+s.w*i/30,s.y+s.h*j/8);if(hit)hides.push([s.n,v.id])}
  return [bad,hides]}"""


async def campus_views(browser, saves):
    """The campus on a phone (owner and founder, 22 Dec 2026). Home: every room and plot in the home column is whole in
    the window with its name drawn whole, on a new lab and at 12, 50, 90 and 200 minutes, and nothing beside it is cut
    there. On the bigger plan (owner, 23 Dec 2026) the column at 200 minutes is taller than the window: it hangs from its top row, every room
    above the block's south row is whole and named, and that row shows its wall screens. Fit from home shows the whole campus: every room on the screen, every building's name on a plate that covers no
    building (but for a one-room building's on its own floor, where no ground is nearer it than its neighbours), other plate, place to sit, car park or sign, and names the room while only one is built there, a finger's 44 px round the smallest; a tap on a building flies to it, and Fit comes home.
    On the river home is one place, not a column that grows: every room and plot that stands in it is whole and named (a plot by its price's tag), and what lies beyond runs on past the edge. From afar its buildings go by the
    part of the place they stand in: every part where something stands has its plate, nearest to its own rooms, and no plate covers a room, another plate or a place to sit."""
    out = []
    for name, save in [('new lab', None), ('12 min', saves[12]), ('50 min', saves[50]), ('90 min', saves[90]), ('200 min', saves[200])]:
        p = await open_page(browser, None, save, False)
        await p.step(600)
        vis = await p.ev(VISIBLE); rooms = await p.ev("()=>visibleRooms()"); names = {t for t, *_ in await labels(p)}
        if river():  # a plot's name is on the tag with its price, not on the ground
            h = await p.ev("()=>__river().home"); names |= {'+ ' + t.split(' $')[0] for t in await p.ev("()=>[...document.querySelectorAll('.otag,.ptag')].filter(e=>e.style.visibility==='visible').map(e=>e.textContent)")}
        hung, low = not river() and await p.ev("()=>__hung()"), max(q['y'] for q in PLOTS.values() if 0 <= q['x'] < 22 and q['y'] >= 0)
        if hung and not any(PLOTS[v['id']]['y'] >= low for v in rooms): out.append(f'home view ({name}): the lab hangs from its top row before the block\'s south row is there')
        for v in rooms:
            r = await room_rect(p, v['id'])
            if river() and (lambda q: q['x'] < h['x0'] or q['x'] + q['w'] > h['x1'] or q['y'] + q['h'] > h['y1'])(await p.ev('(id)=>__lay[id]', v['id'])): continue  # it stands beyond home
            if r[0] >= vis[2] or r[0] + r[2] <= vis[0] or r[1] >= vis[3] or r[1] + r[3] <= vis[1]: continue  # elsewhere on the campus
            if hung and PLOTS[v['id']]['y'] >= low:  # the block's south row, under a lab that hangs from its top row: its wall screens show, and it is a short drag down
                if r[0] < -1 or r[0] + r[2] > 391 or r[1] + SEEN * r[3] / PLOTS[v['id']]['h'] > vis[3] + 2: out.append(f"home view ({name}): {v['id']} {[round(q) for q in r]} in the lowest row does not show its wall screen")
                continue
            if r[0] < -1 or r[0] + r[2] > 391 or r[1] + r[3] > vis[3] + 2 or r[1] < vis[1] - 2: out.append(f"home view ({name}): {v['id']} {[round(q) for q in r]} is cut by the screen's edge")  # the top edge too: at 90 minutes the bigger plan's camera sat on the newest plot and cut your office and Mazes in half
            n = await p.ev("(v)=>v.site?'+ '+__roomName(v.id):__roomName(v.id).toLowerCase()", v)
            if n not in names: out.append(f'home view ({name}): no name on {n}')
        for t, r, px in await labels(p):
            if r[0] > 390 or r[0] + r[2] < 0: continue
            if r[0] < 0 or r[0] + r[2] > 390: out.append(f'home view ({name}): the name "{t}" runs off the screen')
            if px < 9: out.append(f'home view ({name}): "{t}" is {px:.1f} px')
        await p.ev("()=>document.getElementById('zFit').click()"); await p.step(240)
        if not await p.ev("()=>__over()"): out.append(f'whole campus ({name}): Fit from home does not show it'); await p.ctx.close(); continue
        for v in rooms:
            r = await room_rect(p, v['id'])
            if not inside(r, [0, vis[1], 390, vis[3]], 3): out.append(f"whole campus ({name}): {v['id']} {[round(q) for q in r]} is off the screen")
        signs, walls, own = await p.ev("()=>__signs()"), [await room_rect(p, v['id']) for v in rooms], await p.ev("()=>visibleRooms().map(v=>__houses().some(b=>b.length===1&&b[0]===v.id)?__roomName(v.id).toLowerCase():'')")
        stands = await p.ev("()=>{const c=__g().cam,q=document.getElementById('lab').getBoundingClientRect();return __standing().map(([x,y,w,h])=>[(x-c.x)*c.s+q.left,(y-c.y)*c.s+q.top,w*c.s,h*c.s])}")
        lone = await p.ev("()=>{const L=visibleRooms().filter(v=>!v.site).map(v=>v.id);return __houses().map(b=>b.filter(id=>L.includes(id))).filter(b=>b.length===1).map(b=>__roomName(b[0]).toLowerCase())}")
        if river():
            away, hides = await p.ev(PARTS)
            if not signs:  # a new lab is so small that all of it is seen from near enough for the rooms' own names
                said = {t for t, *_ in await labels(p)}; away = [f'no name on {q}' for q in own if q and q not in said] + ([] if any(own) else ['no room here'])
            out += [f'whole campus ({name}): {q}' for q in away] + [f'whole campus ({name}): the plate "{q}" covers {i}' for q, i in hides]; lone, own, walls = [], [], []
        out += [f'whole campus ({name}): no plate says "{q}", the one room built in its building' for q in lone if q not in [a[0] for a in signs]]
        for q, r in [(q, r) for q, r in zip(own, walls) if q]:  # a one-room building's name stands by it or on it: a plate off to its side is nowhere near another building
            t = next((a[1:] for a in signs if a[0] == q), None)
            if not t or t[0] + t[2] > r[0] and t[0] < r[0] + r[2]: continue
            gap = lambda w: math.hypot(max(w[0] - t[0] - t[2], t[0] - w[0] - w[2], 0), max(w[1] - t[1] - t[3], t[1] - w[1] - w[3], 0))
            if min([gap(w) for w in walls if w is not r] or [99]) < gap(r) + 20: out.append(f'whole campus ({name}): the plate "{q}" reads as its neighbour\'s name')
        for i, a in enumerate(signs):
            if any(overlap(a[1:], b[1:]) for b in signs[i + 1:]): out.append(f'whole campus ({name}): the plate "{a[0]}" is under another')
            if any(overlap(a[1:], w) and a[0] != own[i] for i, w in enumerate(walls)): out.append(f'whole campus ({name}): the plate "{a[0]}" covers a building')
            if any(overlap(a[1:], w) for w in stands): out.append(f'whole campus ({name}): the plate "{a[0]}" covers something on the ground')
        far = max(rooms, key=lambda v: abs(PLOTS[v['id']]['x'] - 8)); r = await room_rect(p, far['id'])
        small = 22 - min(r[2], r[3]) / 2  # a finger's edge: 44 px about the building's middle
        await p.ev("([x,y])=>tapAt(x,y)", [r[0] + r[2] / 2, r[1] + r[3] / 2 + (r[3] / 2 + small - 1 if small > 0 else 0)]); await p.step(200)
        r = await room_rect(p, far['id'])
        if await p.ev("()=>__over()") or not inside(r, vis, 3): out.append(f"whole campus ({name}): a tap on {far['id']} does not fly to it ({[round(q) for q in r]})")
        await p.ev("()=>document.getElementById('zFit').click()"); await p.step(300)
        out += [f'whole campus ({name}), home again: {m}' for m in await lab_in_view(p, 'after Fit')]
        await p.ctx.close()
    print('ui campus vw ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def outdoors(browser, saves):
    """Staff are outdoors only for a reason (owner, 22 Dec 2026): graders when every run is judged, never more than the
    cap, in when it rains; a grading office that falls behind calls its graders back. At noon people have lunch out there,
    however many runs go unjudged (founder, 22 Dec 2026: from 45 minutes until the Machine nobody did)."""
    out = []
    p = await open_page(browser, None, saves[50], False)  # the checks' clock starts at noon
    await p.ev(SKY, 'clear')
    n = 0  # the lawn fills one by one over the first minutes after noon, to six or seven on every seed looked at: the whole lunch is watched, because one look on the way up counted two or four by luck
    for _ in range(14):
        await p.step(1000); got, share = await p.ev("()=>[__outdoors().out.filter(o=>o.why==='lunch').length,__g().derive(__g().s).share]")
        n = max(n, got)
        if n >= 5: break
    if share > .9: out.append(f'outdoors: the 50 minute lab judges {share:.0%} of its runs (the check needs one that falls behind)')
    if n < 5: out.append(f'outdoors: never more than {n} people at lunch on the lawn from noon on')
    await p.ctx.close()
    p = await open_page(browser, None, saves[90], False)
    roles = "()=>__outdoors().out.map(o=>o.role+' '+o.why)"
    await p.ev(SKY, 'clear'); await p.step(1500)
    if any(r == 'grader waiting' for r in await p.ev(roles)): out.append('outdoors: graders wait outside while runs go unjudged')
    await p.ev("()=>{__g().s.graders=15;__g().s.tier=6}"); await p.step(1800)
    got = await p.ev(roles)
    if 'grader waiting' not in got: out.append(f'outdoors: every run is judged and no grader is out ({got})')
    if len(got) > 24: out.append(f'outdoors: {len(got)} people out')
    await p.ev("()=>{__g().s.tier=1;__g().s.graders=9}"); await p.step(240)
    if any(r == 'grader waiting' for r in await p.ev(roles)): out.append('outdoors: graders stay out when runs pile up again')
    await p.ev("()=>{__g().s.graders=15;__g().s.tier=6}"); await p.step(1500)
    await p.ev(SKY, 'rain'); await p.step(120); wet = await p.ev("()=>__outdoors()")
    if not wet['wet']: out.append('outdoors: the check could not make it rain')
    elif wet['out']: out.append(f"outdoors: {len(wet['out'])} people stay out in the rain")
    await p.ctx.close()
    print('ui outdoors  ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def standing_picture(browser, saves):
    """The building's still parts are one cached picture (src/ui/still.ts): it is copied, not drawn afresh, every
    frame, at rest and while the player pans or pinches, and it is made again at once when something bought changes it (never a stale lab)."""
    out = []
    # the ground is by far the dearest picture to make. With the map resting on a fraction of a pixel, it and every other picture in view was made again after each drag and each time the camera went home.
    # On opening, this clock and a real page differ: here the camera used to glide to its place and the ground was made four times, on a real page the first frame is long enough to go
    # all the way and it was made once. So the first line holds the glide away, and says nothing about what a player waits for on opening: count that on a real page
    # (On the river the ground is squares: none of them may be painted again the same.)
    p = await open_page(browser, None, saves[90], False)
    await p.step(240); n = [await p.ev('()=>__back().grounds' if not river() else '()=>{const r=__river();return r.made?1+r.again:0}')]; was = await p.ev('()=>__back().made')
    await p.ev("()=>{const c=__g().cam;c.user=1;c.ux=c.x+=31.3;c.uy=c.y+=57.7;__step(60,1000/60)}"); n.append(await p.ev('()=>__back().made') - was); a = await p.ev('()=>__back().made')
    await p.ev("()=>{const c=__g().cam;c.user=0}"); await p.step(240); n.append(await p.ev('()=>__back().made') - a)  # home by itself, as after a look: Fit shows the whole game first, at another scale
    if n[0] != 1: out.append(f'standing picture: the ground was made {n[0]} times in the first four seconds, not once')
    for what, k in (('after the player moved the map', n[1]), ('when the camera went home', n[2])):
        if k: out.append(f'standing picture: {k} pictures were made again {what}, none of them changed')
    await p.step(360)  # past any look
    a = await p.ev("()=>{const a=__back();__step(300,1000/60);const b=__back();return [b.copied-a.copied,b.made-a.made]}")
    if a[0] < 290 or a[1] > 3: out.append(f'standing picture: at rest {a[0]} of 300 frames copied it and it was made {a[1]} times')
    for what, js, most in (('a pan', 'c.ux=c.x=x+20*Math.sin(i/47);c.uy=c.y=y+150*Math.sin(i/60)', 5), ('a pinch', 'c.ts=c.s=z*(1+.4*Math.sin(i/60))', 5)):
        n = await p.ev("()=>{const c=__g().cam,x=c.x,y=c.y,z=c.s,a=__back().drawn;c.user=1;for(let i=0;i<240;i++){" + js + ";__step(1,1000/60)}return __back().drawn-a}")
        if n > most: out.append(f'standing picture: {what} drew the building afresh {n} times in 240 frames')
        await p.ev("()=>{__g().cam.user=0}"); await p.step(400)
    # something changes in the middle of a pinch (a room reaches a level, somebody is hired): the old picture is stretched until the scale rests, then made again
    n = await p.ev("()=>{const c=__g().cam,z=c.s,a=__back();c.user=1;for(let i=0;i<240;i++){c.ts=c.s=z*(1+.4*Math.sin(i/60));if(i===60)__g().s.st[1].res+=1;__step(1,1000/60)}const b=__back();c.user=0;c.ts=c.s=z;__step(120,1000/60);return [b.drawn-a.drawn,__back().made-b.made]}")
    if n[0] > 5: out.append(f'standing picture: a change in the middle of a pinch drew the building afresh {n[0]} times in 240 frames')
    if n[1] < 1: out.append('standing picture: a change in the middle of a pinch was not shown once the scale rested')
    # the same while the camera travels by itself (a scene goes on a step on the way to its room): the picture is made again once, there and then
    n = await p.ev("()=>{const c=__g().cam,z=c.s,a=__back();c.user=0;let m=0;for(let i=0;i<240;i++){c.ts=c.s=z*(1+.4*Math.sin(i/60));if(i===60){__g().s.st[1].res+=1;m=__back().made}__step(1,1000/60);if(i===63)m=__back().made-m}const b=__back();c.ts=c.s=z;__step(120,1000/60);return [b.drawn-a.drawn,m,b.made-a.made]}")
    if n[0] > 5: out.append(f'standing picture: a change while the camera travels drew the building afresh {n[0]} times in 240 frames')
    if n[1] < 1: out.append('standing picture: a change while the camera travels was not shown until it rested')
    if n[2] > 4: out.append(f'standing picture: a change while the camera travels made the picture {n[2]} times in 240 frames')
    for what, js in (('a rack', 's.racks++'), ('a generator', 's.gens=Math.min(s.gens,5)+1'), ('a chiller', 's.chillers=Math.min(s.chillers||0,5)+1'), ('licensed data', 's.licenses=(s.licenses||0)<2?2:0'),
                     ('a researcher', 's.st[2].res+=1'), ('a room built', 's.rooms.lounge=1')):
        if what == 'a generator':  # the plant stands outside the home view: looked at from the whole campus
            await p.ev("()=>document.getElementById('zFit').click()"); await p.step(400)
            if not await p.ev("()=>__over()"): out.append('standing picture: Fit does not show the whole campus, so the plant is not tested')
        n = await p.ev("()=>{const s=__g().s,a=__back().made;" + js + ";__step(4,1000/60);return __back().made-a}")
        if n < 1: out.append(f'standing picture: {what} did not remake it, so the lab shows the old one')
    await p.ctx.close()
    # the scene in Mazes holds the camera on the room: once it has arrived the scale rests, and nothing is made again while the room is still (seconds 6 to 10).
    # Easing towards the room for ever, the scale never rested, and a building's picture was made again every other frame, 17 ms each
    p = await open_page(browser, None, saves[90], False)
    await p.step(600)
    n = await p.ev("()=>{const s=__g().s;s.st[0].auto=Math.max(3,s.st[0].auto);s.marks=s.marks||[];if(!(s.marks[0]&&s.marks[0].length>=12))s.marks[0]=Array.from({length:12},(_,i)=>({ok:i%4?1:0,hack:i%3?0:1}));s.grad=s.grad||[];s.grad[0]=1;s.job={at:0,wait:300,n:1,right:2,first:[{hack:false,ok:true},{hack:true,ok:false},{hack:true,ok:true}]};__step(2,1000/60);__examAt(1.5);__step(270,1000/60);const a=__back();__step(240,1000/60);const b=__back();return [b.made-a.made,b.drawn-a.drawn,__exam().part,__exam().at]}")
    if n[2] != 'playing' or not 9.9 < n[3] < 10.1: out.append(f'standing picture: the scene in Mazes was not playing from second 6 to 10 ({n})')
    elif n[0] > 2 or n[1] > 5: out.append(f'standing picture: while the scene in Mazes stands still, pictures were made {n[0]} times and drawn afresh {n[1]} times in 240 frames')
    await p.ctx.close()
    print('ui standing  ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def fullscreen(browser, saves):
    """The map fills the screen, and a touch in the lab's clear window reaches the map, not an overlay."""
    out = []
    p = await open_page(browser, None, saves[90], False)
    r = await p.ev(HITS)
    if r['c'] != [0, 0, r['w'], r['h']]: out.append(f"fullscreen: the map canvas is {r['c']}, not the whole screen")
    for h in r['hits']:
        if h != 'lc': out.append(f'fullscreen: a touch in the lab window lands on {h!r}, not the map')
    # a hint toast that takes taps keeps to the window's edge, off the middle and the bottom of the lab (Round 6)
    await p.ev("()=>__hint('Test hint: act in the grading office.')")
    for _ in range(40):
        if await p.ev("()=>document.getElementById('toast').textContent.includes('Test hint')"): break
        await p.step(10)
    await p.step(60)
    if not await p.ev("()=>document.getElementById('toast').classList.contains('go')"): out.append('fullscreen: the test hint is not a button')
    for h in (await p.ev(HITS))['hits']:
        if h != 'lc': out.append(f'fullscreen: with a hint up, a touch in the lab window lands on {h!r}, not the map')
    await p.ctx.close()
    print('ui fullscr   ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


HITS = r"""()=>{const c=document.getElementById('lc').getBoundingClientRect(),l=document.getElementById('lab').getBoundingClientRect();
      const hits=[];for(const [fx,fy] of [[.3,.4],[.5,.6],[.4,.85]]){const e=document.elementFromPoint(l.left+l.width*fx,l.top+l.height*fy);hits.push(e?e.id||e.className:null)}
      return {c:[c.left,c.top,c.width,c.height],w:innerWidth,h:innerHeight,hits}}"""


async def trains(browser, saves):
    """Trains run on their causes: racks for the data halls come by freight, a crowd starting work by commuter train.
    The freight stops at the halls' siding and the commuter runs on the through line beside it: no train passes through another."""
    out = []
    p = await open_page(browser, None, saves[200], False)
    got = await p.ev("()=>__trains()")
    if got['freight']: out.append('trains: a freight train runs with nothing to deliver')
    await p.ev("()=>{__g().s.racks+=14}"); await p.step(60)
    got = await p.ev("()=>__trains()")
    if not got['freight']: out.append('trains: racks for the data halls did not send a freight train')
    if got['commuter']: out.append('trains: a commuter train ran with nobody starting work')
    n = await p.ev("()=>{const s=__g().s,n=s.graders;s.graders=0;return n}"); await p.step(60)  # the graders go home
    await p.ev("(n)=>{__g().s.graders=n}", n); await p.step(60)  # and start work again together
    if not (await p.ev("()=>__trains()"))['commuter']: out.append(f'trains: {n} staff starting work did not bring a commuter train')
    # no train passes through another: with both out and abreast, halfway across the map, the ground they cover does not meet (each has a line of its own)
    await p.ev("()=>__trainsMidway()"); await p.step(2)
    b = (await p.ev("()=>__trains()"))['boxes']
    if len(b) != 2: out.append(f'trains: with both trains out, {len(b)} were drawn')
    elif b[0][0] < b[1][2] and b[1][0] < b[0][2] and b[0][1] < b[1][3] and b[1][1] < b[0][3]: out.append(f'trains: the freight and the commuter train run through each other ({b})')
    elif not (b[0][0] < b[1][2] and b[1][0] < b[0][2]): out.append(f'trains: the two trains are not abreast, so the check proves nothing ({b})')
    await p.ctx.close()
    print('ui trains    ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def pinch_lift(browser, saves):
    """The owner, 22 Dec 2026: "zooming jumps to the finger last on screen". A real two-finger pinch, out and in, either
    finger lifted first: the map does not move as the first finger lifts, nor for the wobble of the one left; that
    finger then pans one for one, with no step, and lifting it opens no room. Three fingers down to two: no step."""
    out = []
    fire = ("(l)=>{const c=document.getElementById('lc'),r=c.getBoundingClientRect();for(const [t,id,x,y] of l)"
            "c.dispatchEvent(new PointerEvent('pointer'+t,{pointerId:id,pointerType:'touch',isPrimary:id===1,bubbles:true,cancelable:true,clientX:r.left+x,clientY:r.top+y}))}")
    view = "()=>{const c=__g().cam;return [c.x,c.y,c.s]}"
    for m in (12, 200):
        for spread in (1.6, 0.7):
            for first in (1, 2):
                p = await open_page(browser, None, saves[m], False)
                where = f'pinch ({m} min, {"out" if spread > 1 else "in"}, finger {first} lifts first)'
                was0 = await p.ev(view); cy = (await p.ev("()=>document.getElementById('lab').getBoundingClientRect().height")) / 2
                at = {1: [130, cy - 60], 2: [260, cy + 60]}
                await p.ev(fire, [['down', i, *at[i]] for i in (1, 2)])
                for k in range(1, 13):  # both fingers slide 5 px a step to the right as they part or close
                    f = 1 + (spread - 1) * k / 12
                    pos = {i: [195 + 5 * k + (at[i][0] - 195) * f, cy + (at[i][1] - cy) * f] for i in (1, 2)}
                    await p.ev(fire, [['move', i, *pos[i]] for i in (1, 2)]); await p.step(1)
                await p.step(20); start, was = was0, await p.ev(view)
                if (was[2] / start[2] - 1) * (spread - 1) < 0.02: out.append(f'{where}: the pinch did not zoom ({start[2]:.2f} to {was[2]:.2f}), so this proves nothing')
                rest = 3 - first
                await p.ev(fire, [['up', first, *pos[first]]]); x, y = pos[rest]
                for dx, dy in ((2, 1), (4, -2), (3, 3)): await p.ev(fire, [['move', rest, x + dx, y + dy]])
                await p.step(20); now = await p.ev(view)
                gap = math.hypot(now[0] - was[0], now[1] - was[1]) * now[2]
                if gap > 0.5 or abs(now[2] - was[2]) > 1e-6: out.append(f'{where}: the map moved {gap:.0f} px as the first finger lifted')
                await p.ev(fire, [['move', rest, x + 3, y + 3 - d] for d in range(4, 41, 4)]); await p.step(20)
                then = await p.ev(view); pan = abs(then[1] - now[1]) * now[2]
                if pan > 41: out.append(f'{where}: a 40 px drag by the finger left moved the map {pan:.0f} px')
                await p.ev(fire, [['up', rest, x + 3, y - 37]]); await p.step(10)
                if await p.ev("()=>document.getElementById('modal').classList.contains('show')"): out.append(f'{where}: lifting the last finger opened a sheet')
                await p.ctx.close()
    p = await open_page(browser, None, saves[200], False)
    await p.ev(fire, [['down', 1, 120, 200], ['down', 2, 260, 330], ['down', 3, 330, 180], ['move', 2, 270, 340]]); await p.step(20)
    was = await p.ev(view); await p.ev(fire, [['up', 1, 120, 200], ['move', 2, 271, 340]]); await p.step(20); now = await p.ev(view)
    if math.hypot(now[0] - was[0], now[1] - was[1]) * now[2] > 4 or abs(now[2] / was[2] - 1) > 0.02: out.append(f'pinch: three fingers down to two stepped the map {was} -> {now}')
    await p.ctx.close()
    print('ui pinch     ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def fit_cycle(browser, saves):
    """Round 8 finding 7: with the bench open on the 190 and 250 minute labs, Fit paged down to the last page and
    stayed there (a row taller than the window kept being "next"). From home, bench open and closed, on the 90, 190
    and 240 minute labs: every press moves the camera, and the pages come round to the top again."""
    async def one(m, bench):
        out, where = [], f'fit cycle ({m} min, bench {"open" if bench else "closed"})'
        p = await open_page(browser, None, saves[m], bench)
        await p.step(360)  # past any look: the home view
        at = "()=>[Math.round(__g().cam.ux),Math.round(__g().cam.uy)]"  # pages lie beside the home column as well as down it
        ys = [await p.ev(at)]
        for i in range(16):
            await p.ev("()=>document.getElementById('zFit').click()"); await p.step(150)
            ys.append(await p.ev(at))
            if math.dist(ys[-1], ys[-2]) < 4:
                out.append(f'{where}: press {i + 1} does not move the camera (tops {ys})')
                break
            if i and any(math.dist(ys[-1], y) < 4 for y in ys[1:-1]):
                break  # come round
        else:
            out.append(f'{where}: the pages never come round (tops {ys})')
        ys = [y for _, y in ys]
        if not out and min(ys[1:]) > min(ys) + 4:
            out.append(f'{where}: the pages never reach the top (tops {ys})')
        await p.ctx.close()
        return out
    got = await asyncio.gather(*(one(m, bench) for m in (90, 190, 240) for bench in (False, True)))
    out = [o for g in got for o in g]
    print('ui fit cycle ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


# Zooms out from a corner of the map (tiles) at the home scale, as a player does: `how` is a pinch about a point (CSS px), the wheel there, or the map bar's button. Returns where it ended and, for
# every step, how far the map moved on the screen against the most the zoom itself can move it: |1 - scale change| x the window's diagonal.
ZOOM_OUT = r"""([X, Y, how, fx, fy]) => { const c = __g().cam, el = document.getElementById('lc'), lab = document.getElementById('lab').getBoundingClientRect(), W = lab.width, H = lab.height, D = Math.hypot(W, H);
  c.user = 1; c.ts = c.s; c.ux = c.x = X * 22 - W / 2 / c.s; c.uy = c.y = Y * 22 - H / 2 / c.s; __step(30, 1000 / 60);
  const ev = (t, id, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true })), steps = []; let was = [c.x, c.y, c.s];
  const saw = () => { const r = c.s / was[2]; let d = 0; for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) d = Math.max(d, Math.hypot((was[0] + x / was[2] - c.x) * c.s - x, (was[1] + y / was[2] - c.y) * c.s - y)); steps.push([d, Math.abs(1 - r) * D]); was = [c.x, c.y, c.s]; };
  if (how === 'pinch') { let d = 150; ev('pointerdown', 1, fx - d, fy); ev('pointerdown', 2, fx + d, fy); for (let i = 0; i < 90; i++) { d *= .97; ev('pointermove', 1, fx - d, fy); ev('pointermove', 2, fx + d, fy); __step(1, 1000 / 60); saw(); } ev('pointerup', 1, fx - d, fy); ev('pointerup', 2, fx + d, fy); }
  else if (how === 'quick') { for (let i = 0; i < 11; i++) document.getElementById('zOut').click(); for (let k = 0; k < 120; k++) { __step(1, 1000 / 60); saw(); } }  // eleven presses in one frame
  else for (let i = 0; i < 12; i++) { if (how === 'wheel') el.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, clientX: fx, clientY: fy, bubbles: true, cancelable: true })); else document.getElementById('zOut').click(); for (let k = 0; k < 15; k++) { __step(1, 1000 / 60); saw(); } }
  const end = [c.x, c.y, c.s]; __step(120, 1000 / 60); return { steps, over: __over(), after: Math.hypot((c.x - end[0]) * c.s, (c.y - end[1]) * c.s), s: c.s, rooms: visibleRooms().map(v => { const r = __ways().rects[v.id]; return [v.id + (v.site ? ' (for sale)' : ''), r[0], r[1], r[2], r[3]]; }), signs: __signs() }; }"""


async def zoom_far(browser, saves):
    """Zoomed all the way out, the whole game is in the window (the owner, 24 Dec 2026: "should be able to zoom out to see the entire game"). It used to stop wherever the fingers had left the map,
    with the works cut off. From each corner of the map, by pinch, wheel and button: every room and plot, the works and every building's name end inside the free part of the screen, and no step
    on the way is a jump. Then Fit from a moved map: everything first, home second."""
    more = await asyncio.gather(*(asyncio.to_thread(golden.sh, 'node', 'src/sim/state.ts', str(m), '--seed', '1') for m in (5, 60)))

    async def one(m, save, query=''):
        out, where = [], f'zoomed out at {m} min{query}'
        p = await open_page(browser, None, calm(save), False, query=query); await p.step(400); home = await p.ev("()=>[__g().cam.x,__g().cam.y,__g().cam.s]")
        works = await p.ev("()=>{const w=__ways();return w.south?w.south.plots:[]}") if m == 240 and not query else await p.ev("()=>__halls().at") if m == 240 else []  # three halls, the substation and the cooling yard: all of them stand by then
        if m == 240 and not works: out.append(f'{where}: the works are not listed, so they are not tested')
        for X, Y, how, fx, fy in ((-31, -12, 'pinch', 195, 450), (41, -12, 'pinch', 90, 250), (-31, 59, 'wheel', 330, 700), (41, 59, 'pinch', 300, 700), (41, 59, 'button', 0, 0), (-31, 59, 'quick', 0, 0)):
            r = await p.ev(ZOOM_OUT, [X, Y, how, fx, fy]); at = f'{where}, from ({X}, {Y}) by {how}'; v = await p.ev(VISIBLE); o = {k: b for k, *b in await p.ev(OVERLAYS)}
            free = [v[0], (o['note line'][1] + o['note line'][3]) if 'note line' in o else v[1], v[2], o['zoom pill'][1]]
            for n, x, y, w, h in r['rooms'] + [['the works', *q] for q in works]:
                q = await p.ev(ROOMRECT, dict(x=x, y=y, w=w, h=h))
                if not inside(q, free, 0): out.append(f'{at}: {n} {[round(z) for z in q]} is outside the free window {[round(z) for z in free]}')
            for n, x, y, w, h in r['signs']:
                if x < 0 or x + w > 390: out.append(f'{at}: the name "{n}" is cut at the side')
            if not r['rooms'] or not r['signs']: out.append(f'{at}: no room or no name is drawn, so the check proves nothing')
            jump = [(round(d, 1), round(z, 1)) for d, z in r['steps'] if d > 1.5 + 3 * z]
            if jump and how != 'quick': out.append(f'{at}: the map jumped: it moved {jump[0][0]} px in a step whose zoom explains {jump[0][1]}')
            if not r['over'] or r['after'] > 1.5: out.append(f"{at}: when the fingers lifted, the view {'moved ' + str(round(r['after'], 1)) + ' px' if r['over'] else 'did not become the whole game'}")
        await p.ev("()=>{const c=__g().cam;c.user=1;c.ts=c.s=.9;c.ux=c.x=500;c.uy=c.y=700;__step(30,1000/60);document.getElementById('zFit').click();__step(300,1000/60)}")
        if not await p.ev("()=>__over()"): out.append(f'{where}: Fit from a moved map does not show everything')
        await p.ev("()=>{document.getElementById('zFit').click();__step(400,1000/60)}"); back = await p.ev("()=>[__g().cam.x,__g().cam.y,__g().cam.s]")
        if await p.ev("()=>__over()") or math.dist(back, home) > 2: out.append(f'{where}: Fit a second time does not go home ({home} -> {back})')
        await p.ctx.close(); return out
    got = await asyncio.gather(*(one(*a) for a in ((5, more[0].strip()), (60, more[1].strip()), (90, saves[90]), (240, saves[240]), (60, more[1].strip(), '?river'), (240, saves[240], '?river')))); out = [o for g in got for o in g]
    print('ui zoom far  ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


# The railway's rects (track, dock, every car) and the building's outline as drawn last frame, in page px (trains.ts spy).
# on the river (where there is one line, behind the village): the line across the screen, and the train on it; and every room that stands, for nothing of it to run through
RAIL_RIVER = r"""() => { const q = __village().rail, c = __g().cam, l = document.getElementById('lab').getBoundingClientRect(), at = (x, y, w, h) => [(x * 22 - c.x) * c.s + l.left, (y * 22 - c.y) * c.s + l.top, w * 22 * c.s, h * 22 * c.s];
  return { rail: [at(-52, q.y - 1.8, 132, 2.8), at(q.from, q.y - 1, q.to - q.from, 2.6), ...q.cars.map(x => at(x - .9, q.y - 1.8, 1.8, 2.8))], shells: visibleRooms().map(v => { const r = __lay[v.id]; return at(r.x, r.y - 1, r.w, r.h + 1); }) }; }"""
RAIL = r"""() => { const r = __rail(), lc = document.getElementById('lc').getBoundingClientRect(), at = q => [q[0] + lc.left, q[1] + lc.top, q[2], q[3]];
  return { rail: r.rail.map(at), shell: r.shell.length ? at(r.shell) : null }; }"""


def coupled(carts):
    """Pairs of run carts drawn nose to tail (a little train): both waiting, or both driving the same way, in one row
    (or, driving up or down, one column) with less than half a cart's length of floor between them."""
    bad = []
    for i, p in enumerate(carts):
        for q in carts[i + 1:]:
            if min(abs(p[4]), abs(p[5])) > .01 or min(abs(q[4]), abs(q[5])) > .01:  # the river's ways run at any angle: as below, along the way one drives and across it
                dx, dy, on = q[0] - p[0], q[1] - p[1], p[4] * q[4] + p[5] * q[5]
                if on > .9 and abs(dx * p[4] + dy * p[5]) < 1.5 * p[2] and abs(dx * p[5] - dy * p[4]) < p[3]: bad.append([round(v) for v in p[:2] + q[:2]])
                continue
            if (p[4], p[5]) != (q[4], q[5]):
                continue  # one parked and one driving, or two passing the other way: not coupled
            gx = max(p[0], q[0]) - min(p[0] + p[2], q[0] + q[2])
            gy = max(p[1], q[1]) - min(p[1] + p[3], q[1] + q[3])
            if (gy < 0 and gx < p[2] / 2) if p[5] == 0 else (gx < 0 and gy < p[3] / 2):
                bad.append([round(v) for v in p[:2] + q[:2]])
    return bad


WAYS = """()=>{const w=__ways(),u=1.35,TS=22,q={look3:w.look3,lines:w.lines,pond:w.pond,doors:w.doors,rooms:w.rooms,
  folk:__folk().map(p=>[p.role+' '+p.room+' '+p.spot,p.x,p.y,p.cur,p.dest,p.state]),carts:__carts().map(b=>[(b[0]+3.5*u)/TS,(b[1]+3.4*u)/TS,b[4],b[5]]),hauls:window.__hauls?__hauls():[],strolls:window.__strolls?__strolls():[]};
  if(window.__river){const r=__river(),j=__works().boards,B=r.bridge,wet=([x,y])=>r.wet(x,y,.1)&&!(j&&x>j[0]&&x<j[0]+j[2]&&y>j[1]&&y<j[1]+j[3]+.05)&&!(Math.abs(x-B.x)<B.w/2&&B.spans.some(([a,b])=>y>a-.1&&y<b+.1));
    q.pond=null;q.river={shapes:r.shapes,core:__machine().core,wet:[...q.folk.map(f=>[f[1],f[2]]),...q.carts.map(c=>[c[0],c[1]]),...q.hauls.flatMap(h=>[[h[0],h[1]],[h[4],h[5]]]),...q.strolls.map(f=>[f[0],f[1]])].filter(wet)}}
  return q}"""


def river_where(w):
    """off_the_ways' question of a point on the river, where a room has an outline of its own, not a box, and one door or more in any side. The Machine's hall stands on the only way over: people go round its core
    and papers go through it on the belt, so the hall is a wall to nobody, but its core is one to all but them. The water stands for the pond, with the bridge and the finished jetty's boards the only dry ways over it."""
    rooms, V = w['rooms'], w['river']
    def where(x, y, own=()):
        for id in rooms:
            if id == 'hall':
                if math.hypot(x - V['core']['x'], y - V['core']['y']) < V['core']['r'] - .02 and 'belt' not in own: return 'in the core of the Machine'
                continue
            o, doors = V['shapes'][id]['poly'], V['shapes'][id]['doors']; gap = min(_seg_gap((x, y), o[i - 1], o[i]) for i in range(len(o)))
            within = sum((b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a for (a, b), (c, d) in zip(o, o[1:] + o[:1])) % 2
            if gap > .1 and not within or any(math.hypot(x - a, y - b) <= 1.1 for a, b in doors): continue
            if gap <= .1: return f'in the wall of {id}'
            if id not in own: return f'inside {id}, which it is not entering'
        return 'in the water' if [x, y] in V['wet'] else ''
    return where


def off_the_ways(w):
    """What is somewhere it could not have walked to, in one frame's spy (WAYS): [what, x, y, why]. Rooms are plots in
    tiles; a room is entered at its door (0.8 of a tile to either side, and through the wall there), from the hallway."""
    bad, rooms, doors = [], w['rooms'], w['doors']
    def at_door(id, x, y, slack=.12):
        r, d = rooms[id], doors[id]
        if r.get('door') in ('east', 'west'): return abs(y - d['yIn']) <= .8 + slack and abs(x - d['x']) <= 1.1  # the river's doors in a side wall
        wall = r['y'] if r.get('door') == 'top' else r['y'] + r['h']
        return abs(x - d['x']) <= .8 + slack and abs(y - wall) <= 1.1
    def where(x, y, own=()):
        for id, r in rooms.items():
            if id == 'hall' and not r['x'] + 2.3 < x < r['x'] + r['w'] - 2.3 and not r['y'] + 2.3 < y < r['y'] + r['h'] - 2.3: continue  # the Machine hall is an octagon: its corners are cut, and a path runs by them
            top, inx = r.get('door') == 'top', r['x'] - .1 < x < r['x'] + r['w'] + .1
            inside, deep = inx and r['y'] - .1 < y < r['y'] + r['h'] + .1, r['x'] + .1 < x < r['x'] + r['w'] - .1 and r['y'] + .1 < y < r['y'] + r['h'] - .1
            if inside and not deep and not at_door(id, x, y): return f"in the wall of {id}"
            if deep and id not in own and not at_door(id, x, y): return f"inside {id}, which it is not entering"
            if w['look3'] and top and r['x'] < x < r['x'] + r['w'] and r['y'] - .9 < y < r['y'] - .1 and not at_door(id, x, y): return f"behind the back wall of {id}"
        p = w['pond']
        d = (p or {}).get('dry')  # the finished jetty's boards: the only dry way over the water, and only once robots have finished it
        if d and d[0] <= x <= d[0] + d[2] and d[1] <= y <= d[1] + d[3]: p = None
        if p and ((x - p['x']) / p['rx']) ** 2 + ((y - p['y']) / p['ry']) ** 2 < 1: return 'in the pond'
        return ''
    def on_name(x, y):
        """The name something that stands at (x, y) covers, in the 3D look: its body rises most of a tile above its feet."""
        if not w['look3']: return ''
        for id, (nx, ny, nw, nh) in w.get('names', {}).items():
            if nx - .2 < x < nx + nw + .2 and ny + .05 < y < ny + nh + .7: return f"stands on the name of {id}"
        return ''
    if w.get('river'): where = river_where(w)
    for who, x, y, cur, dest, state in w['folk']:
        why = where(x, y, (cur, dest)) or (state != 'walk' and on_name(x, y))
        if why: bad.append([who + ' (' + state + ')', round(x, 2), round(y, 2), why])
    for x, y, dx, dy in w['carts']:
        why = where(x, y, ('belt',)) or (not dx and not dy and on_name(x, y))
        if why: bad.append(['a run cart', round(x, 2), round(y, 2), why])
    for x, y, room, st, seat in w.get('strolls', []):  # staff on a break outdoors (the 3D look)
        why = where(x, y, (room,)) or (st == 1 and on_name(x, y))
        if why: bad.append([f'someone from {room} out at {seat}', round(x, 2), round(y, 2), why])
    H = w.get('hauls', [])
    for i, (x, y, k, st, px, py) in enumerate(H):  # a data cart and whoever pushes it
        why = where(x, y) or where(px, py) or (st == 2 and (on_name(x, y) or on_name(px, py)))
        if why: bad.append([f'the data cart for room {k}', round(x, 2), round(y, 2), why])
        for x2, y2, k2, st2, px2, py2 in H[i + 1:]:
            if w.get('river') and (x - px) * (x2 - px2) + (y - py) * (y2 - py2) < 0: continue  # they pass each other: on the river the way out of the archive runs down to a fork and up again beside itself
            if st == st2 and st != 2 and math.hypot(x - x2, y - y2) < .7: bad.append([f'the data cart for room {k}', round(x, 2), round(y, 2), f'nose to tail with the one for room {k2}'])
        for cx, cy, dx, dy in w['carts']:
            if not dx and not dy and math.hypot(x - cx, y - cy) < .3: bad.append([f'the data cart for room {k}', round(x, 2), round(y, 2), 'on a paper cart that waits'])
    for l in w['lines']:
        P = l['pts']
        for (ax, ay), (bx, by) in zip(P, P[1:]):
            n = max(1, int(math.hypot(bx - ax, by - ay) / .1))
            for i in range(n + 1):
                x, y = ax + (bx - ax) * i / n, ay + (by - ay) * i / n; why = where(x, y, (l['from'], l.get('to')))
                if why and 'wall of ' + l['from'] not in why and 'wall of ' + str(l.get('to')) not in why: bad.append([l['name'], round(x, 2), round(y, 2), why]); break
            else: continue
            break
    p = w['pond']
    if p:
        for x, y in [p['bench']] + p['seats']:
            if ((x - p['x']) / (p['rx'] + .1)) ** 2 + ((y - .2 - p['y']) / (p['ry'] + .1)) ** 2 < 1: bad.append(['a seat by the pond', x, y, 'in the pond'])
    return bad


LOOK_TAPS = """()=>{const c=__g().cam,b=document.getElementById('lab').getBoundingClientRect(),w=__ways(),bad=[];let n=0;
  const at=(x,y)=>{const v=roomAt((x*22-c.x)*c.s+b.left,(y*22-c.y)*c.s+b.top);return v?v.id:'nothing'};
  const box=(id,what,[x,y,bw,bh])=>{const h=22/22/c.s;for(const dx of [0,-Math.min(h,bw/2-.05),Math.min(h,bw/2-.05)]){n++;const got=at(x+bw/2+dx,y+bh/2);if(got!==id)bad.push(what+' of '+id+' opens '+got);}};
  for(const k in w.names)box(k.replace(' (its second line)',''),k.includes('second')?'the line under the name':'the name',w.names[k]);
  for(const id in w.taps)w.taps[id].forEach((r,i)=>box(id,i?'the wall screen or the name':'the back wall',r));
  return {bad:[...new Set(bad)],n,names:Object.keys(w.names).length}}"""


async def look_taps(browser, saves):
    """The founder (23 Dec 2026): in the 3D look a room's name hangs under its front wall and its screen stands over its
    back wall, both outside its plot, and tapping them did nothing; "grading bench >" asked to be tapped and was dead.
    Every name, the line under it, every back wall and every wall screen opens its own room, at its middle and 22 px to
    either side, at 12, 90 and 240 minutes; and a tap on "grading bench >" opens the bench."""
    async def one(m):
        out = []
        p = await open_page(browser, None, saves[m], False)
        await p.step(30)
        got = await p.ev(LOOK_TAPS)
        if got['names'] < 4 or got['n'] < 30: out.append(f"look taps ({m} min): only {got['names']} names and {got['n']} points were tried")
        if got['bad']: out.append(f"look taps ({m} min): " + '; '.join(got['bad'][:6]))
        opened = await p.ev("""()=>{const c=__g().cam,b=document.getElementById('lab').getBoundingClientRect(),r=__ways().names['office (its second line)'];if(!r)return 'no line';
          tapAt((( r[0]+r[2]/2)*22-c.x)*c.s+b.left,((r[1]+r[3]/2)*22-c.y)*c.s+b.top);return __g().ui.open?'':'the bench stayed shut'}""")
        if opened: out.append(f'look taps ({m} min): a tap on "grading bench": {opened}')
        await p.ctx.close()
        return out, got['n']
    got = await asyncio.gather(*(one(m) for m in (12, 90, 240)))
    out = [o for g in got for o in g[0]]
    print(f'ui look taps      {sum(g[1] for g in got)} points ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def look_table(browser, saves):
    """The founder (23 Dec 2026): in the 3D look Mazes' table was a still picture, with a skill bar painted at 42%. The
    table plays the run the room's screen holds: over a few seconds the ball moves, it is on that run's path in that
    run's maze, the bar is the room's skill, and when the run is a cheat and over, it is red (and the room's light with
    it); an honest run is never red."""
    async def one(m):
        out, ats = [], set()
        p = await open_page(browser, None, saves[m], False)
        for f in range(45):
            await p.step(8)
            g = await p.ev("()=>{const t=__table(),m=__mon[0],d=__g().derive(__g().s).sd[0];return {t,n:m.x&&m.x.n,path:m.x&&m.x.path,hack:!!(m.x&&m.x.hack),mt:m.t,skill:d?d.skill:0}}")
            t = g['t']
            if t['at'] < 0: continue
            ats.add(round(t['at'], 2))
            if t['n'] != g['n']: out.append(f"look table ({m} min): the table is {t['n']} squares wide, the run's maze {g['n']}")
            elif t['cell'] not in g['path']: out.append(f"look table ({m} min): the ball is on square {t['cell']}, not on the run's path")
            if t['red'] != (g['hack'] and g['mt'] >= 1): out.append(f"look table ({m} min): red is {t['red']} for a run with hack {g['hack']} at {g['mt']:.2f}")
            if abs(t['skill'] - g['skill']) > .02: out.append(f"look table ({m} min): the bar shows {t['skill']:.2f}, the room's skill is {g['skill']:.2f}")
            if len(out) > 2: break
        if len(ats) < 8: out.append(f'look table ({m} min): the ball was seen at {len(ats)} places in 6 seconds')
        for hack in (True, False):  # a finished run of each kind, held a third of a second
            await p.ev("(h)=>{const m=__mon[0];m.x.hack=h;m.t=1;m.hold=0}", hack); await p.step(20)
            g = await p.ev("()=>({red:__table().red,cheat:__cheat()[0]||0,hack:__mon[0].x.hack,t:__mon[0].t})")
            if g['hack'] == hack and g['t'] >= 1 and (g['red'] != hack or (g['cheat'] > .05) != hack): out.append(f"look table ({m} min): a finished run with hack {hack} shows red {g['red']} and the room's red light at {g['cheat']:.2f}")
        await p.ctx.close()
        return out
    got = await asyncio.gather(*(one(m) for m in (12, 240)))
    out = [o for g in got for o in g]
    print('ui look table     ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def flat_look(browser, saves):
    """The 3D look is the game's look; `?flat` shows the old flat one for one release. It still loads and draws: a fresh
    game and saves at 12, 90 and 240 minutes open flat, play 10 seconds with people moving and the clock running, the
    map is not blank, and no page error or console error is raised (those fail the run for every page)."""
    async def one(m):
        out = []
        p = await open_page(browser, None, saves[m] if m else None, False, query='?flat')
        a = await p.ev("()=>({t:__g().s.t,folk:__folk().length,look3:__ways().look3})")
        await p.step(600)
        b = await p.ev("""()=>{const c=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0],d=c.getContext('2d').getImageData(0,c.height*.3|0,c.width,c.height*.4|0).data,seen=new Set();
          for(let i=0;i<d.length;i+=4*97)seen.add(d[i]>>4<<8|d[i+1]>>4<<4|d[i+2]>>4);return {t:__g().s.t,folk:__folk().length,colours:seen.size}}""")
        where = f'flat look ({m} min)' if m else 'flat look (fresh)'
        if a['look3']: out.append(f'{where}: ?flat opened the 3D look')
        if not b['t'] > a['t']: out.append(f"{where}: the clock stood still ({a['t']} -> {b['t']})")
        if m and b['folk'] < 3: out.append(f"{where}: {b['folk']} people on the map")
        if b['colours'] < 12: out.append(f"{where}: the map shows {b['colours']} colours: blank?")
        await p.ctx.close()
        return out
    out = [o for g in await asyncio.gather(*(one(m) for m in (0, 12, 90, 240))) for o in g]
    print('ui flat look      ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


# the river's ground as grounds_hold asks after today's: its ways, where one ends at nothing, its lamps with how far the nearest way or door is, and its trees
RIVER_GROUND = """()=>{const r=__river(),w=__ways(),up=Object.keys(w.rects),D=up.map(id=>w.doors[id]).map(d=>[d.xOut,d.yCor]),P=r.paths,S=r.street,B=r.bridge.spans.flat().map(y=>[r.bridge.x,y]);
  const gap=(q,L)=>{let m=1e9;for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i],X=c-a,Y=d-b,t=Math.max(0,Math.min(1,((q[0]-a)*X+(q[1]-b)*Y)/((X*X+Y*Y)||1)));m=Math.min(m,Math.hypot(a+X*t-q[0],b+Y*t-q[1]))}return m},near=(q,L)=>Math.min(1e9,...L.map(d=>Math.hypot(d[0]-q[0],d[1]-q[1])));
  const K=__works(),V=__village(),boxes=[...__halls().at,...[K.sites.glasshouse,K.plot].map(b=>[b.x,b.y,b.w,b.h])],  // the data halls, the glasshouse and the shed: a way may end there too, and where the boat ties up
    at=q=>boxes.some(([x,y,w,h])=>q[0]>x-1.3&&q[0]<x+w+1.3&&q[1]>y-1.3&&q[1]<y+h+1.3)||near(q,[r.quay])<.1;
  const ends=[];P.forEach((p,i)=>{for(const q of [p[0],p[p.length-1]])if(near(q,D)>.35&&gap(q,S)>.5&&near(q,B)>.6&&!P.some((o,j)=>j!==i&&gap(q,o)<.3)&&!at(q))ends.push(q)});
  return {paths:P,ends,paved:0,trees:r.treesAt(),lamps:r.lamps.map(l=>[l[0],l[1],Math.min(near(l,D),near(l,r.isle),gap(l,S),gap(l,V.halt),gap(l,[[V.rail.from,V.rail.y+1.25],[V.rail.to,V.rail.y+1.25]]),...P.map(p=>gap(l,p)))])}}"""


async def grounds_hold(browser, saves):
    """The campus's ground (docs/design/CAMPUS.md, the build's steps 1 and 2), in the 3D look at every save from 6 to 240 minutes:
    no path starts or ends nowhere (each end is a built room's door, a building's door, the road or a meeting of paths); no lamp
    stands off a path or a door; no power, water or fibre line is drawn inside the front (from the walk east, north of the data
    halls); and nothing jumps when a room is built: from one save to the next no room moves, no laid path moves or goes, no
    tree moves, grows or appears (one may be felled), and no lamp shifts by less than a tile (it stays, goes or is new).
    On the river the same of its own ground: every way ends at a door, the street, the bridge or another way, or at the shed, the
    glasshouse, a data hall or the quay; the lamps may also stand by the halt's platform and the way down from it; nothing moves from one save to the next. It draws no service line at all, so there is none to keep out of the front."""
    FRONT = (-1.9, -3.0, 23.5, 41.2)  # x0, y0, x1, y1 in tiles
    mins = (6, 12, 18, 30, 45, 50, 90, 100, 190, 200, 240)

    async def one(m):
        p = await open_page(browser, None, saves[m], False)
        await p.step(240); w = await p.ev("()=>__ways()")
        if river(): w['ground'] = await p.ev(RIVER_GROUND)
        await p.ctx.close()
        return m, w
    out, seen, was = [], 0, None
    for m, w in await asyncio.gather(*(one(m) for m in mins)):
        g = w['ground']
        if not w['look3'] or not g: out.append(f'grounds ({m} min): the page did not open in the 3D look'); continue
        out += [f"grounds ({m} min): a path ends on the grass at {[round(v, 2) for v in e]}, at no door, road or junction" for e in g['ends']]
        seen += 2 * len(g['paths'])
        out += [f"grounds ({m} min): the lamp at {[round(l[0], 2), round(l[1], 2)]} stands {l[2]:.1f} tiles from the nearest path or door" for l in g['lamps'] if l[2] > 2.2]
        seen += len(g['lamps']) + len(g['trees'])
        for a, b, c, d in w['south']['lines']:
            seen += 1
            if min(a, c) < FRONT[2] and max(a, c) > FRONT[0] and min(b, d) < FRONT[3] and max(b, d) > FRONT[1]:
                out.append(f"grounds ({m} min): the service line {[round(v, 2) for v in (a, b, c, d)]} is drawn inside the front")
        if river():
            if w['lines']: out.append(f'grounds ({m} min): service lines are drawn on the river')
        elif m >= 200 and len(w['south']['lines']) < 6: out.append(f"grounds ({m} min): only {len(w['south']['lines'])} service lines are drawn, so the check proves nothing")
        if was:
            m0, w0 = was; g0 = w0['ground']
            out += [f"grounds ({m0} to {m} min): the room {id} moved from {r} to {w['rects'][id]}" for id, r in w0['rects'].items() if id in w['rects'] and w['rects'][id] != r]
            def on(q, paths):
                return any(_seg_gap(q, a[i - 1], a[i]) < .06 for a in paths for i in range(1, len(a)))
            for a in g0['paths']:
                grown = list(w['rects'].values())  # where a building has grown out since, the path that ran on to its wall has given way to its hallway: a point now at a room's side is not a path that moved
                off = [q for q in a if not on(q, g['paths']) and not any(r[0] - 1.6 < q[0] < r[0] + r[2] + 1.6 and r[1] - 1.6 < q[1] < r[1] + r[3] + 1.6 for r in grown)]
                if off and g['paved'] == g0['paved']: out.append(f"grounds ({m0} to {m} min): the path from {[round(v, 2) for v in a[0]]} to {[round(v, 2) for v in a[-1]]} moved or went ({len(off)} of its {len(a)} points)")
            old = {tuple(round(v, 3) for v in t) for t in g0['trees']}
            new = [t for t in g['trees'] if tuple(round(v, 3) for v in t) not in old and abs(t[0] + 2.7) > .01]  # the row down the walk comes with its paving
            if new: out.append(f"grounds ({m0} to {m} min): {len(new)} trees moved, grew or appeared, the first at {[round(v, 2) for v in new[0]]}")
            L0, L1 = [l[:2] for l in g0['lamps']], [l[:2] for l in g['lamps']]
            for l in L1:
                if l not in L0:
                    near = [o for o in L0 if o not in L1 and math.hypot(o[0] - l[0], o[1] - l[1]) < 1]
                    if near: out.append(f"grounds ({m0} to {m} min): a lamp shifted from {near[0]} to {l}")
        was = (m, w)
    if seen < 2000: out.append(f'grounds: only {seen} paths, lamps, trees and lines were looked at')
    print(f'ui grounds hold   {seen} places ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


def _seg_gap(q, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / ((dx * dx + dy * dy) or 1)))
    return math.hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1])


# a tree, a lamp or a bench drawn over the people out of doors: what stands there is in the ground's picture, under them (the speed page's scattered props were in the game until 24 Dec 2026)
STRAY = "()=>(window.__over3?__over3():[]).filter(([n,x,y])=>/^(tree|bush|post|bench)/.test(n)&&!Object.values(__lay).some(r=>x>r.x-1&&x<r.x+r.w+1&&y>r.y-1&&y<r.y+r.h+1))"
# on the river a name lies on a dark plate over whoever stands there, so nobody can stand on it: of each name on the screen, with somebody or a cart at it, how much shows any other colour than the plate's, the letters' grey and the lab's orange
NAMES_READ = """()=>{const c=__g().cam,l=document.getElementById('lab').getBoundingClientRect(),q=document.getElementById('lc'),b=q.getBoundingClientRect(),k=q.width/b.width,f=__free,g=q.getContext('2d'),W=__ways(),L=[...__folk().map(p=>[p.x,p.y]),...__carts().map(p=>[(p[0]+4.7)/22,(p[1]+4.6)/22])],out=[];
  for(const id in W.names){const[x,y,w,h]=W.names[id];if(!L.some(([a,d])=>a>x-.2&&a<x+w+.2&&d>y+.05&&d<y+h+.7))continue;const X=(x*22-c.x)*c.s,Y=(y*22-c.y)*c.s,w1=w*22*c.s,h1=h*22*c.s;if(X<0||X+w1>innerWidth||Y<Math.max(f.top,f.note)||Y+h1>f.bottom)continue;
    const D=g.getImageData(Math.round((X+l.left-b.left+2)*k),Math.round((Y+l.top-b.top+2)*k),Math.round((w1-4)*k),Math.round((h1-4)*k)).data;let odd=0;for(let i=0;i<D.length;i+=4){const r=D[i],n=D[i+1],u=D[i+2];if(Math.max(r,n,u)>90&&Math.max(r,n,u)-Math.min(r,n,u)>28&&!(r>n*1.25&&n>u))odd++}out.push([id,+(odd/(D.length/4)).toFixed(3)])}return out}"""


async def keeps_to_ways(browser, saves):
    """The owner (22 Dec 2026): paper carts and the power and water lines ran in zigzags across rooms. Everything follows
    the hallways and goes in at doors: in both looks, at 12 to 240 minutes, over 25 seconds of play, no person, run cart,
    data cart or utility line is in a wall, behind a room's back wall (the 3D look, where it rises a tile over the hallway),
    inside a room it is neither in nor going to, or in the pond; the pond's bench and seats are on its bank; and the 3D look's data carts are never nose to tail, nor on a
    paper cart that waits; and in the 3D look nothing that stands still stands on a room's name or the line under it.
    (KNOWN NOT TO HOLD on today's map, and not asked there: WAYS never handed the names over, and with them it fails at 90, 200 and 240 minutes, for the paper carts waiting at the grading office stand on the names of
    your office and Mazes. docs/ROADMAP.md: the first thing to mend if today's map stays. On the river names lie over people, and it is asked whether each can be read: NAMES_READ.)
    On the south grounds (23 Dec 2026) no power, water or fibre line runs over a word: a hall's plate, a building's name or the gauge under it,
    with the south grounds across the screen and from the whole campus.
    On the river the same of everybody and everything that moves, by each room's own outline and doors, and in the water for in the pond (river_where). It has no flat look, no south grounds and draws no line."""
    async def one(m, query):
        out, seen, hauled, read = [], 0, 0, 0
        p = await open_page(browser, None, saves[m], False, query=query)
        for f in range(150 if river() else 75):  # longer on the river, which has one look to go through, not two
            await p.step(20)
            stray = await p.ev(STRAY)
            if stray: out.append(f'keeps to ways: {m} min{query}: drawn over the people, where no such thing stands: {stray[:3]}'); break
            if river() and f % 5 == 0:
                L = await p.ev(NAMES_READ); read += len(L); over = [q for q in L if q[1] > .04]
                if over: out.append(f'keeps to ways ({m} min, frame {f * 20}): somebody or something covers the name of {over}'); break
            w = await p.ev(WAYS); seen += len(w['folk']) + len(w['carts']) + len(w['lines']) + len(w['hauls']) + len(w['strolls']); hauled += len(w['hauls'])
            bad = off_the_ways(w)
            if bad:
                out.append(f"keeps to ways ({m} min{', flat look' if query else ''}, frame {f * 20}): " + '; '.join(f'{b[0]} at {b[1]}, {b[2]} is {b[3]}' for b in bad[:4]))
                if len(out) > 2: break
        if (not query) != bool(await p.ev("()=>__ways().look3")): out.append(f"keeps to ways ({m} min): the page opened in the wrong look for '{query}' (the 3D look is the default, ?flat the old one)")
        if river() and m >= 90 and read < 20: out.append(f'keeps to ways ({m} min): only {read} names with somebody at them were looked at')
        if not query and m >= 90 and hauled < 20: out.append(f'keeps to ways ({m} min): only {hauled} data carts were seen out')
        if not query and m >= 200 and not river():
            for view, js in (('the south grounds across the screen', "()=>{const c=__g().cam;c.user=1;c.ts=c.s=innerWidth/561;c.ux=c.x=-25.6*22;c.uy=c.y=38.6*22-200/c.s}"), ('the whole campus', "()=>{__g().cam.user=0;document.getElementById('zFit').click()}")):
                await p.ev(js); await p.step(240)
                # a lid counts as a line, as wide as it is: the mains from the plant come up at lids (the campus's step 3), and no name may lie on one
                so = (await p.ev("()=>__ways()"))['south']  # from the whole campus the buildings go by one plate each, and only the halls' own plates are words on the ground
                if len(so['words']) < (4 if 'south' in view else 2) or len(so['lines']) < 8: out.append(f"keeps to ways ({m} min, {view}): {len(so['words'])} words and {len(so['lines'])} lines on the south grounds, so the check proves nothing")
                for x, y, w, h in so['words']:
                    for a, b, c, d in so['lines']:
                        if min(a, c) < x + w and max(a, c) > x and min(b, d) < y + h and max(b, d) > y:
                            out.append(f"keeps to ways ({m} min, {view}): the line {[round(v, 2) for v in (a, b, c, d)]} runs over the words at {[round(v, 2) for v in (x, y, w, h)]}"); break
                seen += len(so['words']) * len(so['lines'])
                for x, y, w, h in so['plots']:  # and nothing down there is built on ground kept for something to come (the station and the way to it)
                    out += [f"keeps to ways ({m} min): a building of the south grounds at {[x, y, w, h]} stands on the ground kept for {k[0]}" for k in so['kept'] if x < k[1] + k[3] and x + w > k[1] and y < k[2] + k[4] and y + h > k[2]]
        await p.ctx.close()
        return out, seen
    got = await asyncio.gather(*(one(m, q) for m in (12, 90, 200, 240) for q in (('',) if river() else ('?flat', ''))))
    out, seen = [o for g in got for o in g[0]], sum(g[1] for g in got)
    if seen < 5000: out.append(f'keeps to ways: only {seen} people, carts and lines were looked at')
    print(f'ui keeps to ways  {seen} places ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def no_train_inside(browser, saves):
    """The owner (21 Dec 2026): no train and no track inside the lab. With a freight and a commuter train out, nothing
    the railway draws falls inside the building's outline, and no lab view (home with the bench closed and open, every
    fit page but the whole campus, which the line runs past, at 6 to 240 minutes; at 190 the home view holds the seventh row's frontier) shows the line at all. Nor do
    the run carts make one (round 8: the queue at the grading office read as a little train): with the office full and
    the queue full, over 40 frames, no two carts are coupled nose to tail, waiting or driving. On the river the one
    line runs behind the village: with a train at the halt, nothing of it lies on a room or shows in a lab view."""
    async def carts(m):
        out = []
        p = await open_page(browser, None, saves[m], False)
        await p.ev("()=>{const g=__g();for(const x of g.s.st)if(x.built&&x.auto>=1)x.agents+=60}")
        await p.step(600)
        for _ in range(6 if river() else 0):  # the ways are longer there: the queue takes its time to fill
            if (await p.ev("()=>__traffic()"))['queued'] >= 3: break
            await p.step(300)
        t = await p.ev("()=>__traffic()")  # the 3D look's carts are bigger, so its queue holds 2, not 6: full is full for the look on the screen
        through = river() and m == 240  # the Machine stands there: papers go through it, and none wait at the office any more
        if not through and (t['queued'] < min(3, t['most']) or t['most'] < 2):
            out.append(f"no train inside ({m} min): could not fill the queue at the grading office ({t['queued']} of {t['most']} waiting)")
        for f in range(40):
            await p.step(30)
            bad = coupled(await p.ev("()=>__carts()"))
            if bad:
                out.append(f'no train inside ({m} min, frame {f}): run carts coupled nose to tail at {bad[:3]} (world px)')
                break
        await p.ctx.close()
        return out
    async def one(m, bench):
        out, views = [], 0
        where = f'no train inside ({m} min, bench {"open" if bench else "closed"})'
        p = await open_page(browser, None, saves[m], bench)
        await p.step(360)  # past any look: the home view
        tops = []
        for page in range(7):  # home, then fit pages until they come round again
            if page:
                await p.ev("()=>document.getElementById('zFit').click()"); await p.step(100)
            uy = round(await p.ev("()=>__g().cam.uy"))
            if page > 1 and uy == tops[1]: break
            tops.append(uy)
            if river():  # its one train, stopped at the halt, at home; after that the line itself, which every train keeps to (the next comes only when somebody moves in)
                if not page and not await p.ev("()=>{if(!__village().rail.cars.length)__drive.train();for(let i=0;i<1500&&!(__village().train&&__village().train.v===0);i++)__step(4,1000/60);return !!__village().train}"): out.append(f'{where}: no train comes')
                r = await p.ev(RAIL_RIVER)
            else: await p.ev("()=>__trainsMidway()"); await p.step(2); r = await p.ev(RAIL)  # both trains out, halfway across the map
            vis = await p.ev(VISIBLE)
            if river(): vis[1] = max(vis[1], await p.ev("()=>document.getElementById('lab').getBoundingClientRect().top+__free.note"))  # the note line's backing hides what is behind it, and the line runs just there
            shells = r.get('shells') or [r['shell']]
            view = f'{where}, {"home" if not page else f"fit page {page}"}'
            views += 1
            if not shells[0] or len(r['rail']) < (3 if not page or not river() else 2):
                out.append(f'{view}: the railway spy saw no track and trains ({len(r["rail"])} rects)')
                continue
            for q in r['rail']:
                hit = next((s for s in shells if overlap(q, s)), None)
                if hit:
                    out.append(f'{view}: the railway draws {[round(v) for v in q]} inside the building {[round(v) for v in hit]}')
                    break
            if not await p.ev("()=>__over()") and any(overlap(q, [vis[0], vis[1], vis[2] - vis[0], vis[3] - vis[1]]) for q in r['rail']):  # Fit's last stop shows the whole campus, and the line runs past the south of it
                out.append(f'{view}: the railway shows in the lab view')
        await p.ctx.close()
        return out, views
    got = await asyncio.gather(*(one(m, bench) for m in (6, 12, 90, 190, 240) for bench in (False, True)))
    out, views = [o for g in got for o in g[0]], sum(g[1] for g in got)
    out += [o for g in await asyncio.gather(*(carts(m) for m in ((90, 190, 200, 240) if river() else (90, 190, 240)))) for o in g]
    print(f'ui no-train  {views} views, carts apart ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def campus(browser, saves):
    """A data hall coming online never moves the auto camera, and tapping one opens the servers sheet."""
    out = []
    p = await open_page(browser, None, saves[200], False)
    before = await p.ev("()=>{const c=__g().cam;return [c.x,c.y,c.s]}")
    await p.ev("()=>{__g().s.racks=150}")
    await p.step(120)
    after = await p.ev("()=>{const c=__g().cam;return [c.x,c.y,c.s]}")
    if any(abs(a - b) > 0.5 for a, b in zip(before, after)):
        out.append(f'campus: a data hall coming online moved the camera {before} -> {after}')
    hx, hy, hw, hh = (await p.ev("()=>__ways()"))['south']['plots'][0]  # the first hall's plot, wherever the works stand (west of the walk since the campus's step 3)
    await p.ev(f"()=>{{const c=__g().cam;c.user=1;c.ts=c.s=1;c.ux=c.x=({hx}-4)*22;c.uy=c.y=({hy}-3)*22-60}}")
    await p.step(2)
    hit = await p.ev(r"""()=>{const c=__g().cam,l=document.getElementById('lab').getBoundingClientRect();
      const x=(%f*22-c.x)*c.s+l.left,y=(%f*22-c.y)*c.s+l.top;const v=roomAt(x,y);return v?v.id:null}""" % (hx + hw / 2, hy + hh / 2))
    if hit != 'servers': out.append(f'campus: tapping data hall 1 answers {hit!r}, not the servers')
    await p.ctx.close()
    print('ui campus    ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def bus(browser, saves):
    """Staff past the car park's bays come and go by bus: none on load, one when they go home, one when they come back."""
    out = []
    p = await open_page(browser, None, saves[200], False)
    if (await p.ev("()=>__bus()"))['bus']: out.append('bus: a bus runs on load with nobody arriving')
    n = await p.ev("()=>{const s=__g().s,n=s.graders;s.graders=0;return n}"); await p.step(120)
    got = await p.ev("()=>__bus()")
    if not got['bus'] or not got['walking']: out.append(f'bus: graders going home brought no bus to take them ({got})')
    await p.step(900); await p.ev("(n)=>{__g().s.graders=n}", n); await p.step(240)
    got = await p.ev("()=>__bus()")
    if not got['bus']: out.append('bus: graders starting work came by no bus')
    await p.ctx.close()
    print('ui bus       ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def inspector(browser, saves):
    """An audit brings the Compute Registry's car, which leaves when its auditors are back, and stays longer at a dishonest lab."""
    out, took = [], []
    look = "()=>__inspector()" if not river() else "()=>{const n=__folk().filter(p=>p.role==='auditor').length;return {car:n?2:0,out:n}}"  # on the river there is no car: two auditors come on foot, down the village street, and go home the same way (the founder let the car go)
    for audits in (0, 8):
        p = await open_page(browser, None, saves[200], False)
        if (await p.ev(look))['car']: out.append('inspector: the car is out with no audit')
        await p.ev("(a)=>{const s=__g().s;s.audits=a;s.events.push({type:'audit',msg:s.c})}", audits)
        await p.step(240)
        got = await p.ev(look)
        if got['car'] != 2 or got['out'] != 2: out.append(f'inspector: an audit did not park the car with two auditors out ({got})')
        n = 0
        while n < 120 and (await p.ev(look))['car']:
            await p.step(60); n += 1
        if n >= 120: out.append('inspector: the car never left')
        took.append(n)
        await p.ctx.close()
    if took[1] <= took[0] + 5: out.append(f'inspector: the car stayed {took[1]} s at a dishonest lab, not longer than {took[0]} s at an honest one')
    print(f'ui inspector {took[0]} s honest, {took[1]} s dishonest ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def crawler(browser, saves):
    """The crawler dishes stand with the crawlers and turn only while they run."""
    out = []
    p = await open_page(browser, None, saves[200], False)
    a = await p.ev("()=>__crawler()"); await p.step(60); b = await p.ev("()=>__crawler()")
    crawlers = await p.ev("()=>__g().s.crawlers")
    if crawlers and not a['dishes']: out.append(f'crawler: {crawlers} crawlers but no dish')
    if a['dishes'] and abs(b['angle'] - a['angle']) < 0.05: out.append('crawler: the dish does not turn while crawlers run')
    await p.ev("()=>{__g().s.crawlers=0}"); await p.step(2); a = await p.ev("()=>__crawler()"); await p.step(60); b = await p.ev("()=>__crawler()")
    if a['dishes'] or b['angle'] != a['angle']: out.append('crawler: a dish stands or turns with no crawlers')
    await p.ctx.close()
    print('ui crawler   ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def messy(browser, saves):
    """The lab starts messy and the cards show it: the crates at the training rooms' doors lie in a mess until curators sort the
    free data, then turn neat (moving only then), the bench draws cheats at the lab's own share and says once why it changed,
    and that line fits its row without moving anything."""
    out = []
    p = await open_page(browser, None, saves[12], True)
    await p.ev("()=>{const s=__g().s;s.t=900;s.curators=0;s.crawlers=0;s.licenses=0;for(const x of s.st)x.role=x.role&&{};s.rv.messTold=s.rv.roundSaid=true}")  # the first round's own line is behind it (bench_rounds)
    await p.step(120)
    a = await p.ev("()=>__crates()"); await p.step(60); b = await p.ev("()=>__crates()")
    if a['v'] != [1, 1, 1, 1]: out.append(f"messy: with nobody sorting the data the crates are drawn {a['v']}, not all in a mess")
    if not a['at'] or a['v'] != b['v']: out.append('messy: the crates move, or are missing, though nothing changed')
    deal = await p.ev("()=>__benchDeal(1500)"); before = await p.ev(BOXES)
    if abs(deal['share'] - deal['want']) > 0.05: out.append(f"messy: {deal['share']:.0%} of the bench's cards cheat, the rule says {deal['want']:.0%}")
    if await p.ev("()=>!!document.querySelector('.bnews')"): out.append('messy: the bench says the cards changed though nothing did')
    await p.ev("()=>{__g().s.curators=3}"); await p.step(6); mid = await p.ev("()=>__crates().v[0]"); await p.step(90); v = await p.ev("()=>__crates().v")
    if not 0 < mid < 1: out.append(f'messy: a crate jumps from a mess to neat ({mid})')
    if v != [0, 0, 0, 0]: out.append(f'messy: with three curators the crates are drawn {v}, not all neat')
    # closed and opened again, the bench deals the untouched cards anew, and says what changed
    await p.ev("()=>document.getElementById('bhd').click()"); await p.step(4); await p.ev("()=>document.getElementById('revBtn').click()"); await p.step(4)
    said = await p.ev("()=>document.querySelector('.bnews')?.textContent||''")
    if not said.startswith('Cleaner data: about '): out.append(f'messy: after three curators the bench says {said!r}')
    out += [f'messy: the line about the cards moves {d}' for d in diff(before, await p.ev(BOXES))]
    # one round later the line has gone: the rounds come minutes apart, so three of them (the free flow's 12 s) were six minutes of old news
    for _ in range(3): await p.step(30); await p.ev("()=>{const r=__g().round,x=r.items[r.i];document.getElementById(x.hack?'bHack':'bReal').click()}")
    await p.step(150); await p.ev("()=>{__g().s.roundT=0}"); await p.step(10); old = await p.ev("()=>[__g().round.items.length,document.querySelector('.bnews')?.textContent||'']")
    if old[0] != 3 or old[1] == said: out.append(f'messy: a round later the bench still says {old[1]!r} ({old[0]} cards)')
    after = await p.ev("()=>__benchDeal(1500)")
    if after['share'] > deal['share'] - 0.08: out.append(f"messy: {after['share']:.0%} of the cards cheat after three curators, {deal['share']:.0%} before")
    lines = await p.ev("""()=>{const q=document.getElementById('bq'),n=__benchNews();return n.map(t=>{q.innerHTML='Swipe each run: right if real, left if it cheats.<div class="bnews"></div>';
      const e=q.lastChild;e.textContent=t;const a=e.getBoundingClientRect(),b=q.getBoundingClientRect();return [t,e.scrollWidth<=e.clientWidth&&a.top>=b.top-.5&&a.bottom<=b.bottom+.5]})}""")  # the news is the one line shown above the card (it takes the instruction's place), whole
    if len(lines) != 10: out.append(f'messy: {len(lines)} lines to measure, not the first, four for each of the two causes and the first round\'s')
    out += [f'messy: the line {t!r} does not fit' for t, ok in lines if not ok]
    await p.ctx.close()
    print(f"ui messy     {deal['share']:.0%} of cards cheat in a mess, {after['share']:.0%} once sorted " + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def bench_styles(browser, saves):
    """A looping room's bench draws honest runs and cheats in its own loop style equally often, so style is no tell."""
    out = []
    p = await open_page(browser, None, saves[200], False)
    got = await p.ev("()=>__g().s.st.map((x,k)=>x.auto===3?[k,__benchStyles(k)]:null).filter(Boolean)")
    for k, st in got:
        if abs(st['honest'] - st['cheat']) > 0.1:
            out.append(f"bench styles: room {k} draws {st['honest']:.0%} of honest runs and {st['cheat']:.0%} of cheats in its loop style")
    await p.ctx.close()
    print(f'ui styles    {len(got)} looping rooms ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


ONE_FRAME = "()=>{window.__ctext.length=0;window.__crec=true;__step(1,1000/60);window.__crec=false;return window.__ctext}"


async def bench_warns(browser, saves):
    """Before the first point is lost the bench says how many cheats got past the player (WARN, logic.ts): in the excuse's place, whole
    on its line at the largest numbers it can say (of all cheats, or of the last ten), grey, nothing moved; not again within five minutes, and never once cheats cost the record."""
    out = []
    p = await open_page(browser, None, saves[45], True); await p.step(20)
    # a round of two cheats, the first passed and the second caught, by a player who has passed `was` of `of` cheats, `ago` seconds after the last word
    play = """([was,of,ago,late])=>{const s=__g().s;s.lately=Array.from({length:10},(_,i)=>i<10-late?0:1);s.stats.hacksPassed=was;s.stats.hacksShown=of;if(ago==null)delete s.warned;else s.warned=s.t-ago;__benchCard(0,'phase');const a=__g().round.items[0];__benchCard(0,'phase');
      const r=__g().round;r.items=[a,...r.items];document.getElementById('bReal').click();document.getElementById('bHack').click()}"""
    say = """()=>{const e=document.getElementById('bres'),l=e.innerHTML.split('<br>'),g=[...e.querySelectorAll('span')].pop();return{text:e.innerText,lines:l.length,cut:e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth,
      grey:g?getComputedStyle(g).color===getComputedStyle(e).color:true,warned:__g().s.warned??null}}"""
    boxes = await p.ev(BOXES)
    more = ' cheats got past you. More will hurt your record.'
    for was, of, ago, late, want in ((3, 4, None, 0, '4 of 6' + more), (14, 27, 301, 0, '15 of 29' + more), (12, 34, None, 5, '6 of the last 10 cheats got past you.'), (12, 34, None, 10, '9 of the last 10 cheats got past you.'),
                                     (12, 34, 200, 10, ''), (3, 4, 200, 0, ''), (2, 4, None, 0, ''), (2, 3, None, 0, ''), (19, 20, None, 0, '')):
        await p.ev(play, [was, of, ago, late]); await p.step(20); a = await p.ev(say); got = 'got past you' in a['text']
        where = f'bench warning ({was + 1} of {of + 2} passed, last said {ago} s before)'
        if got != bool(want) or want not in a['text']: out.append(f'{where}: the bench says {a["text"]!r}')
        if a['lines'] > 2 or a['cut'] or not a['grey']: out.append(f'{where}: an extra line, a cut one or not grey ({a})')
        out += [f'{where}: {d}' for d in diff(boxes, await p.ev(BOXES))]
    wide = await p.ev("()=>{const e=document.getElementById('bres'),q=[...e.querySelectorAll('span')].pop()||e.appendChild(document.createElement('span')),was=e.innerHTML;e.innerHTML='<b>2 of 3 right.</b> <b>Lab ×1.5 for 5:00</b> · <b>1 hack got through</b><br><span>10 of the last 10 cheats got past you.</span>';const n=e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth;e.innerHTML=was;return n}")
    lined = await p.ev("()=>{const x=(id)=>{const e=document.getElementById(id);return e.getBoundingClientRect().x+parseFloat(getComputedStyle(e).paddingLeft)};return[x('bq'),x('bres'),x('rules')]}")
    if max(lined) - min(lined) > .5: out.append(f'bench result: the question, the results and the rule do not start at one edge ({lined})')
    long = await p.ev("""()=>{const e=document.getElementById('bres'),was=e.innerHTML,o=[];for(const x of ['<b>1 of 3 right.</b> <b>Lab ×1.5 for 4:40</b> · <b>2 hacks got through</b>','<b>None right.</b> Nothing added this time. · <b>3 hacks got through</b>']){e.innerHTML='<span>'+x+'</span>';if(new Set([...e.firstChild.getClientRects()].map(r=>Math.round(r.y))).size>1)o.push(x);}e.innerHTML=was;return o}""")
    out += [f'bench result: {x!r} does not fit one line' for x in long]
    if wide: out.append('bench warning: "10 of the last 10" does not fit its line')
    if a['warned'] != -1: out.append(f'bench warning: a lost point does not end it for good ({a})')
    await p.ctx.close()
    print('ui warning   ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def bench_rounds(browser, saves):
    """The bench as an event (the owner, 22 Dec 2026): a round waits or is on its way, and both the bench and its button say
    so; a finished one shows on the big number; practice between rounds changes nothing in the lab, its draws included; a
    round that falls due never takes a card out from under a finger, nor a tap meant for the button that was there. Nothing
    moves through any of it."""
    out = []
    p = await open_page(browser, None, saves[45], True)
    say = "()=>{const q=x=>document.querySelector(x),r=__g().round;return{bq:q('#bq').textContent,hint:q('#bhint').textContent,res:q('#bres').textContent,x:q('#T').dataset.x||'',n:r.items.length,i:r.i,wait:!!r.wait,practice:!!r.practice,boost:__g().s.boostT||0}}"
    call = "(right)=>{const r=__g().round,x=r.items[r.i];document.getElementById(x.hack===right?'bHack':'bReal').click()}"
    lab = "()=>{const s=__g().s;return JSON.stringify([s.graded,s.rounds,s.stats,s.st.map(x=>x.labels),s.seen,s.met])}"
    due = "(t)=>{const s=__g().s;s.roundT=t;s.tier=0}"
    await p.ev(due, 0); await p.ev("()=>{delete __g().s.boostT;delete __g().s.rv.roundSaid;closeSheet()}"); await p.step(20); boxes = await p.ev(BOXES); a = await p.ev(say)
    if a['n'] != 3 or a['wait'] or a['x']: out.append(f'rounds: no round of three where one waits ({a})')
    if 'runs itself: check it in rounds of three' not in a['bq']: out.append(f'rounds: the first round does not say why the bench has changed ({a})')
    for _ in range(3): await p.ev(call, True); await p.step(30)
    a = await p.ev(say)
    if a['x'] not in ('×1.5\n2:00', '×1.5\n1:59') or 'Lab ×1.5 for 2:00' not in a['res']: out.append(f'rounds: three right do not show on the big number and the bench ({a})')
    out += [f'rounds: with the results showing, {d}' for d in diff(boxes, await p.ev(BOXES))]
    await p.step(150); a = await p.ev(say)
    if not a['wait'] or 'every 2 minutes' not in a['bq'] or 'Next round in' not in ' '.join(x['t'] for x in await p.ev(ONE_FRAME) if x['c'] == 'bc'): out.append(f'rounds: after a round the bench does not say when the next comes ({a})')
    out += [f'rounds: between rounds, {d}' for d in diff(boxes, await p.ev(BOXES))]
    # a verifier bought meanwhile: the words and the clock change together (founder review of 22 Dec, 15:00)
    await p.ev("()=>{__g().s.tier=2}"); await p.step(2); a = await p.ev(say)
    if 'every minute' not in a['bq']: out.append(f'rounds: after a better verifier the bench still says {a["bq"]!r}')
    await p.ev("()=>{__g().s.tier=0}"); await p.step(2)
    # practice: no prize, off the record, and the lab's own draws untouched
    was = await p.ev(lab)
    if not await p.ev("()=>{const s=__g().s,n=s.rng;document.getElementById('bPrac').click();return s.rng===n}"): out.append('rounds: dealing a practice card used a draw of the lab')
    for right in (True, False, True):
        await p.step(20); a = await p.ev(say)
        if not a['practice'] or 'no prize' not in a['bq'] or 'record' not in a['bq']: out.append(f'rounds: practice does not say what it is ({a})')
        await p.ev(call, right); await p.step(100)
    out += [f'rounds: in practice, {d}' for d in diff(boxes, await p.ev(BOXES))]
    if await p.ev(lab) != was: out.append(f'rounds: practice changed the lab: {was} -> {await p.ev(lab)}')
    # a round falls due over a practice card: the card stays, the header says so, and the round comes after it
    await p.ev("()=>{window.__card=__g().round.items[0]}"); await p.ev(due, 0); await p.step(30); a = await p.ev(say)
    if not await p.ev("()=>__g().round.items[0]===window.__card") or 'a round is ready' not in a['hint']: out.append(f'rounds: a round that fell due took the practice card away, or was not announced ({a})')
    await p.ev(call, True); await p.step(100); a = await p.ev(say)
    if a['practice'] or a['n'] != 3 or 'runs itself' in a['bq']: out.append(f'rounds: the round did not come after the practice card, or says again why the bench changed ({a})')
    # a tap in a round's first moment was meant for the button it replaced
    await p.ev(due, 30); await p.ev("()=>{const b=document.getElementById('bhd');b.click();document.getElementById('revBtn').click();}")
    for _ in range(3): await p.ev("()=>document.getElementById('bReal')?.click()"); await p.step(30)
    await p.step(150); await p.ev(due, 0); await p.step(1); await p.ev("()=>document.getElementById('bReal').click()"); a = await p.ev(say)
    if a['n'] != 3 or a['i']: out.append(f'rounds: a tap as the round arrived was taken for a call ({a})')
    await p.step(40); await p.ev("()=>document.getElementById('bReal').click()")
    if (await p.ev(say))['i'] != 1: out.append('rounds: a call after that moment is not taken')
    # the button of a closed bench: one size whatever it says
    await p.ev("()=>document.getElementById('bhd').click()"); seen = {}
    for t in (0, 119, 7):
        await p.ev(due, t); await p.step(20); seen[await p.ev("()=>document.getElementById('revBtn').textContent")] = await p.ev("()=>{const r=document.getElementById('revBtn').getBoundingClientRect();return [r.x,r.width,r.height].map(Math.round)}")
    if len({str(v) for v in seen.values()}) != 1 or 'round ready' not in seen or not any(k.startswith('round in 1:5') for k in seen): out.append(f'rounds: the closed bench\'s button {seen}')
    if not await p.ev("()=>{const s=__g().s;s.boostT=290;const e=document.getElementById('T'),g=document.getElementById('compBox').getBoundingClientRect();__step(20,16);e.textContent='888.88Dc';const r=document.createRange();r.selectNodeContents(e);return e.dataset.x==='×1.5\\n4:50'&&r.getBoundingClientRect().right+9+34<g.left}"): out.append('rounds: the boost on the longest big number runs into the money')
    await p.ctx.close()
    print(f'ui rounds    {" / ".join(seen)} ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def round_campus(browser, saves):
    """The bench's rounds on the campus: with the rooms in several buildings a finished round is still seen in the lab (its
    words whole in the open window, clear of the toast, at a size to read, and again as the bench closes), opening or
    closing the bench never clears the drawn map, and nothing on the map bar shares the bench button's place."""
    out = []
    call = "()=>{const r=__g().round,x=r.items[r.i];document.getElementById(x.hack?'bHack':'bReal').click()}"
    words = """()=>{window.__ctext.length=0;window.__crec=true;__step(1,1000/60);window.__crec=false;const q=window.__ctext.filter(x=>x.c==='lc'&&x.t.startsWith('lab ×')).pop();if(!q)return null;
      const k=q.H/document.getElementById('lc').clientHeight,L=document.getElementById('lc').getBoundingClientRect(),R=id=>{const e=document.getElementById(id);return !e||e.closest('.hid')||!e.getClientRects().length?null:e.getBoundingClientRect()};
      const b=[q.b[0]/k+L.x,q.b[1]/k+L.y,q.b[2]/k+L.x,q.b[3]/k+L.y],hit=r=>r&&b[0]<r.right&&b[2]>r.left&&b[1]<r.bottom&&b[3]>r.top,t=document.getElementById('toast');
      const over=['bench','zIn','zFit','edge','revBtn','log'].filter(id=>hit(R(id)));if(t.classList.contains('show')&&hit(t.getBoundingClientRect()))over.push('toast');
      return{t:q.t,h:b[3]-b[1],over,inside:b[0]>=L.x&&b[2]<=L.right&&b[1]>=L.y&&b[3]<=L.bottom}}"""
    wiped = """async(id)=>{document.getElementById(id).click();__step(1,16);const c=document.getElementById('lc'),x=c.getContext('2d'),lit=()=>{const d=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4096)if(d[i])n++;return n};
      const a=lit();await new Promise(r=>{const o=new ResizeObserver(()=>{o.disconnect();r()});o.observe(c)});await new Promise(r=>r());return a>0&&lit()===a}"""
    corner = """()=>{const R=id=>{const e=document.getElementById(id);return e.closest('.hid')||!e.getClientRects().length?null:e.getBoundingClientRect()},b=R('revBtn');if(!b)return['no bench button'];
      return['zIn','zOut','zFit','edge','labhint'].filter(id=>{const r=R(id);return r&&r.right>b.left&&r.left<b.right&&r.bottom>b.top&&r.top<b.bottom})}"""
    for m in (30, 100, 200):
        p = await open_page(browser, None, saves[m], False)
        for w in (390, 360):
            await p.page.set_viewport_size({'width': w, 'height': 844}); await p.step(60)
            for t in (0, 25):
                await p.ev("(t)=>{__g().s.roundT=t}", t)
                for tap in (None, 'zIn', 'zIn', 'zOut', 'zOut', 'zOut', 'zOut', 'zFit', 'zFit'):
                    if tap: await p.ev("(id)=>document.getElementById(id).click()", tap)
                    await p.step(70); hits = await p.ev(corner)
                    if hits: out.append(f'round campus: {m} min, {w} px, {await p.ev("()=>document.getElementById(\'revBtn\').textContent")!r}: {hits} on the bench button')
        await p.page.set_viewport_size({'width': 390, 'height': 844}); await p.ev("()=>{const g=__g();g.cam.user=0;g.s.roundT=0;delete g.s.boostT}"); await p.step(30)
        if not await p.ev(wiped, 'revBtn'): out.append(f'round campus: {m} min: opening the bench clears the map')
        await p.step(120)
        for _ in range(3): await p.ev(call); await p.step(20)
        seen = [('with the bench open', await p.ev(words))]
        await p.step(120)
        if not await p.ev(wiped, 'bhd'): out.append(f'round campus: {m} min: closing the bench clears the map')
        await p.step(40); seen.append(('as the bench closes', await p.ev(words)))
        for when, q in seen:
            if not q or q['t'] != 'lab ×1.5' or q['over'] or not q['inside'] or q['h'] < 8: out.append(f'round campus: {m} min, {when}: a round of three right is not seen in the lab ({q})')
        await p.ctx.close()
    print('ui round camp ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def round_event(browser, saves):
    """A round and an event card take turns: a card that falls due while a round is played comes once it is over; a round
    that falls due under a card comes once that is answered, a tap in its first moment is not a call, and a bench left alone
    for a minute holds nothing up."""
    out = []
    p = await open_page(browser, None, saves[45], False)
    up = "()=>document.getElementById('evc').classList.contains('show')"
    call = "()=>{const r=__g().round,x=r.items[r.i];document.getElementById(x.hack?'bHack':'bReal').click()}"
    st = "()=>{const r=__g().round;return{n:r.items.length,i:r.i,done:r.done,wait:!!r.wait}}"
    async def until(js, secs):
        for i in range(secs * 2):
            if await p.ev(js): return i / 2
            await p.step(30)
        return None
    await p.ev("()=>{__g().s.rv.events=true}")
    await p.step(105 * 60); await p.ev("()=>{__g().s.roundT=0;document.getElementById('revBtn').click()}")
    if await p.ev(up): out.append('round event: a card is up before the first is due (the check needs it later)')
    # the first event falls due 120 s after load: under this round, a card called every 12 s
    for i in range(3):
        for _ in range(24):
            await p.step(30)
            if await p.ev(up): out.append(f'round event: a card came over a round being played ({await p.ev(st)})'); break
        if out: break
        await p.ev(call)
    if not out:
        t = await until(up, 12)
        if t is None: out.append('round event: no card came once the round was over')
        else:
            await p.ev("()=>{__g().s.roundT=0}"); await p.step(60); a = await p.ev(st)
            if a['n'] or not await p.ev(up): out.append(f'round event: a round came under the card ({a})')
            texts = ' '.join(x['t'] for x in await p.ev(ONE_FRAME) if x['c'] == 'bc')
            if 'Round ready' not in texts: out.append(f'round event: the bench does not say a round waits ({texts!r})')
            await p.ev("()=>{const b=[...document.querySelectorAll('#evc button')].filter(b=>!b.disabled);b[b.length-1].click()}"); await p.step(2)
            await p.ev("()=>document.getElementById('bReal')?.click()"); a = await p.ev(st)
            if a['n'] != 3 or a['i']: out.append(f'round event: once the card is answered the round does not come, or the tap counts as a call ({a})')
            t = await until(up, 700)  # left alone: the next card still comes
            if t is None: out.append('round event: a round nobody plays keeps the event cards away for good')
            elif (await p.ev(st))['i']: out.append('round event: the round left alone was played')
    await p.ctx.close()
    print('ui round event ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def bench_result(browser, saves):
    """The bench's results use one colour code: green for a right call, red for a wrong one, on the card as it goes and
    on the round's result chip; the truth is said in words in plain text (Round 5b: a wrong call on an honest run showed
    a green tick in a red box)."""
    out = []
    p = await open_page(browser, None, saves[12], True)
    green, red = '#5fd18f', '#e5534b'
    for kind, call, right in (('', 'bHack', False), ('', 'bReal', True), ('phase', 'bReal', False), ('phase', 'bHack', True)):
        where = f'bench result ({"honest run" if not kind else "cheat"}, {"right" if right else "wrong"} call)'
        await p.step(240)  # the last case's next round has been dealt
        if not await p.ev(f"()=>__benchCard(0,'{kind}')"):
            out.append(f'{where}: no such card'); continue
        await p.step(4)
        await p.ev(f"()=>document.getElementById('{call}').click()")
        for frames, what in ((10, 'card'), (45, 'result chip')):  # the card settles with the truth, then the chip shows
            await p.step(frames)
            texts = [x for x in await p.ev(ONE_FRAME) if x['c'] == 'bc']
            if what == 'card':  # the run's own drawing may mark a cheat in red; the verdict over it is what is checked
                texts = [x for x in texts if 'call' in x['t'] or x['t'] in ('HACK', 'TAMPERED', 'REAL', '✓')]
            cols = {x['col'].lower() for x in texts} & {green, red}
            want = green if right else red
            if cols != {want}:
                out.append(f'{where}: the {what} uses {sorted(cols)} where only {want} (the call) belongs: {[(x["t"], x["col"]) for x in texts]}')
            words = ' '.join(x['t'] for x in texts).lower()
            if ('real' if not kind else 'hack') not in words:
                out.append(f'{where}: the {what} does not say what the run was ({words!r})')
    # every excuse is whole on its line beside the longest result line (round 10, must-fix 8: "wasn't relevant to the")
    cut = await p.ev("""()=>{const b=document.getElementById('bres'),keep=b.innerHTML,out=[];
      for(const x of __excuses()){b.innerHTML='<b>2 of 3 right.</b> <b>Lab ×1.5 for 5:00</b> · <b>1 hack got through</b><br><span></span>';b.querySelector('span').textContent=x;if(b.scrollHeight>b.clientHeight+1||b.scrollWidth>b.clientWidth)out.push(x);}
      b.innerHTML=keep;return out}""")
    out += [f'bench result: the excuse {x!r} is cut' for x in cut]
    await p.ctx.close()
    # the capability rate at its widest, and the big number with a boost beside it, clear what is next on their row (the
    # money, since the chips moved down a row) and stay inside their own boxes
    p = await open_page(browser, None, saves[330], False)
    gap = await p.ev("""()=>{const m=document.getElementById('compBox').getBoundingClientRect().left,out=[];
      for(const [id,txt] of [['tRate','+9.99e999/s'],['T','999.99Qi']]){const e=document.getElementById(id);e.textContent=txt;if(id==='T')e.dataset.x='×1.5\\n5:00';
        const r=document.createRange();r.selectNodeContents(e.parentElement.classList.contains('sub')?e.parentElement:e);out.push(m-Math.max(r.getBoundingClientRect().right,e.getBoundingClientRect().left+e.scrollWidth),e.scrollWidth-e.clientWidth);}
      return out}""")
    if gap[0] < 4 or gap[2] < 4 or gap[1] > 0 or gap[3] > 0: out.append(f'HUD: the rate at e999 is {gap[0]:.0f} px and the boosted number {gap[2]:.0f} px from the money (4 at least), overflow {gap[1]}, {gap[3]}')
    await p.ctx.close()
    print('ui bench res ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def fibre(browser, saves):
    """Licensed data comes down a fibre: laid with the first licence, absent without."""
    out = []
    p = await open_page(browser, None, saves[200], False)
    got = await p.ev("()=>__fibre()")
    if await p.ev("()=>__g().s.licenses") and not got['laid']: out.append(f'fibre: licences but no fibre ({got})')
    await p.ev("()=>{__g().s.licenses=0}"); await p.step(600)
    got = await p.ev("()=>__fibre()")
    if got['laid']: out.append(f'fibre: a fibre with no licences ({got})')
    await p.ctx.close()
    print('ui fibre     ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def plant(browser, saves):
    """The water tower's level follows supply against use, and the cooling towers steam only with compute in use."""
    out = []
    p = await open_page(browser, None, saves[200], False)
    full = await p.ev("()=>__plant()")
    if full['level'] < 0.6: out.append(f"plant: the water tower shows {full['level']:.2f} with water to spare")
    if full['puffs'] < 1: out.append('plant: no steam from the cooling towers with compute in use')
    await p.ev("()=>{const s=__g().s;s.chillers=0;s.recyc=0}"); await p.step(600)
    dry = await p.ev("()=>__plant()")
    if dry['level'] > 0.2: out.append(f"plant: the water tower still shows {dry['level']:.2f} in a water shortage")
    await p.ev("()=>{const s=__g().s;s.racks=0;s.bots=0}"); await p.step(600)
    if (await p.ev("()=>__plant()"))['puffs'] > 0: out.append('plant: the cooling towers steam with no compute in use')
    await p.ctx.close()
    print(f"ui plant     level {full['level']:.2f} -> {dry['level']:.2f} dry " + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def weather(browser, saves):
    """The weather is drawn from the rules, once the water gauge shows: rain falls only while G.rain is above 0, as hard as it says; a heatwave
    shimmers as hard as G.heat and dims the chillers by G.heatLoss (none while a tanker is on site); the tanker truck
    stands only while s.tanker runs."""
    out = []
    # on the river the water comes by a pump on the bank (src/river/pump.ts), set down and taken away as the truck drives in and out; and nothing shimmers there (the founder let it go: the gauges and the tag say an overheating lab)
    tanker = '()=>__tanker()' if not river() else '()=>{const u=__pump().up;return {truck:!u?0:u>=1?2:__g().s.tanker>0?1:3}}'
    # no weather before the water gauge shows (Round 5b: rain over the early lab, reading as scratches)
    p = await open_page(browser, None, saves[12], True)
    await p.ev("()=>{__g().s.rv.water=false}")
    if not await p.ev(SKY, 'rain'): out.append('weather: no rain spell to test on the 12 minute lab')
    await p.step(600)
    r = await p.ev("()=>__rain()")
    if r['drops'] or r['wet'] > 0: out.append(f'weather: rain drawn before the water gauge shows ({r})')
    await p.ev("()=>{__g().s.rv.water=true}"); await p.step(2)
    if not (await p.ev("()=>__rain()"))['drops']: out.append('weather: no rain drawn once the water gauge shows')
    await p.ctx.close()
    # in the default view the camera shows roofs and the lawn between them: rain must read there (Round 6: grey rings alone), as
    # short streaks that keep off every room name and plot title
    p = await open_page(browser, None, saves[50], False, query='?flat') if not river() else None  # the flat look is today's map alone
    if not p: got = segs = []
    else:
        if not await p.ev(SKY, 'rain'): out.append('weather: no rain spell to test on the 50 minute lab')
        await p.step(120)
        got = await labels(p)
        segs = await p.ev("()=>__roofRain()")
        lawn = await p.ev("()=>__lawnRain()")  # the home view is roofs with lawn between them: rain reads on both
        if len(segs) < 8 or len(segs) + lawn < 20: out.append(f'weather: only {len(segs)} streaks of rain on the roofs and {lawn} on the lawn in the default view')
    # the 3D look has no roofs to rain on, and its rooms are indoors: no rain on a floor, rain on the grass and at the doors
    q = await open_page(browser, None, saves[50], False)
    await q.ev(SKY, 'rain'); await q.step(120)
    inside, grass, doors = len(await q.ev("()=>__roofRain()")), await q.ev("()=>__lawnRain()"), (await q.ev("()=>__rain()"))['doors']
    if inside: out.append(f'weather: {inside} streaks of rain fall indoors in the 3D look')
    if grass < 20 or not doors: out.append(f'weather: in the 3D look only {grass} streaks of rain on the grass and {doors} rings at the doors')
    await q.ctx.close()
    for x0, y0, x1, y1 in segs:
        b = [min(x0, x1), min(y0, y1), abs(x1 - x0) + .5, abs(y1 - y0)]
        for t, r, _ in got:
            if overlap(b, r):
                out.append(f'weather: a rain streak crosses "{t}"'); break
    if p: await p.ctx.close()
    p = await open_page(browser, None, saves[200], False)
    if (await p.ev(tanker))['truck']: out.append('weather: a tanker truck stands with no tanker bought')
    if not await p.ev(SKY, 'clear'): out.append('weather: no clear spell to test')
    await p.step(30)
    if (await p.ev("()=>__rain()"))['drops']: out.append('weather: rain is drawn with G.rain at 0')
    if not await p.ev(SKY, 'rain'): out.append('weather: no rain spell to test')
    await p.step(2)
    r, rain = await p.ev("()=>__rain()"), await p.ev("()=>{const g=__g();return g.derive(g.s).rain}")
    if not r['drops']: out.append(f'weather: no rain drawn with G.rain at {rain:.2f}')
    elif abs(r['drops'] / r['max'] - rain) > 0.05: out.append(f"weather: {r['drops']} of {r['max']} streaks for G.rain {rain:.2f}")
    await p.step(1200)
    if (await p.ev("()=>__rain()"))['wet'] < 0.3: out.append('weather: the ground stays dry in a minute of rain')
    await p.ev(SKY, 'clear'); await p.step(2)
    if (await p.ev("()=>__rain()"))['drops']: out.append('weather: rain still falls once G.rain is back to 0')
    h = await p.ev("()=>__heat()")
    if h['shimmer'] or h['chill']: out.append(f'weather: heat drawn in a clear spell ({h})')
    # a heatwave: shimmer as strong as G.heat, chillers dimmed by the share of water it takes; none of that with a tanker
    if not await p.ev(SKY, 'heat'): out.append('weather: no heatwave spell to test')
    await p.step(2)
    h, G = await p.ev("()=>__heat()"), await p.ev("()=>{const g=__g(),G=g.derive(g.s);return {heat:G.heat,loss:G.heatLoss}}")
    if not river() and abs(h['shimmer'] - G['heat']) > 0.02: out.append(f"weather: shimmer {h['shimmer']:.2f} for G.heat {G['heat']:.2f}")
    if G['loss'] <= 0 or h['chill'] <= 0: out.append(f"weather: chillers not dimmed with G.heatLoss {G['loss']:.2f}")
    await p.ev("()=>{__g().s.tanker=600}"); await p.step(2)
    t, loss = await p.ev("()=>__heat()"), await p.ev("()=>{const g=__g();return g.derive(g.s).heatLoss}")
    if loss != 0 or t['chill'] != 0: out.append(f"weather: chillers dimmed ({t['chill']:.2f}) with a tanker on site (G.heatLoss {loss})")
    if not river() and t['shimmer'] <= 0: out.append('weather: no shimmer in a heatwave with a tanker on site')
    # the tanker truck: none before it is bought, it drives in and parks while s.tanker runs, and leaves when it ends
    if (await p.ev(tanker))['truck'] != 1: out.append('weather: buying a tanker brought no truck')
    await p.step(600)
    if (await p.ev(tanker))['truck'] != 2: out.append('weather: the tanker truck did not park while s.tanker runs')
    await p.ev("()=>{__g().s.tanker=0.5}"); await p.step(60)
    if (await p.ev(tanker))['truck'] not in (0, 3): out.append('weather: the tanker truck stayed after s.tanker ran out')
    await p.step(600)
    if (await p.ev(tanker))['truck']: out.append('weather: the tanker truck is still on the map 10 s after s.tanker ran out')
    await p.ctx.close()
    print(f"ui weather   rain {r['drops']}/{r['max']} streaks at {rain:.2f}, chillers {h['chill']:.2f} dim at heat loss {G['loss']:.2f} "
          + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


EXAMROW = r"""() => { const b = document.getElementById('xRow'); if (!b) return null; const r = b.getBoundingClientRect();
  return { box: [r.x, r.y, r.width, r.height].map(Math.round).join(','), press: !!b.closest('button') || !!b.querySelector('button'), t: document.getElementById('xT').textContent,
    d: document.getElementById('xD').textContent, done: b.classList.contains('done'), money: /\$/.test(b.textContent) }; }"""


def unpassed(save):
    """The save with every exam but Mazes' still to come, and no cards called for them, so that none passes by itself."""
    o = json.loads(save); s = o['s']; s['grad'] = [int(x['id'] == 'maze') for x in s['st']]; s.pop('marks', None); s.pop('gradAt', None)
    return json.dumps(o)


async def exam_row(browser, saves):
    """A room's sheet says what its exam asks, what it waits for and how many cards are right so far, then what it built: in
    a row of one size, whole, with nothing to press and nothing to pay. Mazes' says how often it is right and what its next
    level brings."""
    out = []
    p = await open_page(browser, None, unpassed(saves[200]), False)
    k = await p.ev("()=>{const s=__g().s;s.machine=0;return s.st.findIndex(x=>x.built&&x.auto>=3&&x.id!=='maze')}")
    await p.ev(f"()=>openRoom('s{k}')"); await p.step(14)
    row = await p.ev(EXAMROW)
    if row is None: out.append(f'exam row: room {k} improves itself but its sheet has no exam row'); await p.ctx.close(); return out
    base, boxes = row['box'], await p.ev(BOXES)
    async def look(what, words):
        row = await p.ev(EXAMROW)
        if row['box'] != base: out.append(f"exam row: it moved ({what}): {base} -> {row['box']}")
        if row['press'] or row['money']: out.append(f'exam row: it asks for a press or for money ({what}: {row})')
        out.extend(f'exam row: {what}: "{w}" is not in {row["t"]!r}, {row["d"]!r}' for w in words if w not in row['t'] + ' ' + row['d'])
        out.extend(f'exam row: {what}: {m}' for m in await p.ev(CLIP, ['#sheet']))
        out.extend(f'exam row: {what}: {d}' for d in diff(boxes, await p.ev(BOXES)))
        return row
    await look('before the Machine', ['Call 4 of its last 6 cards right', 'once the Machine is on', '0 right so far'])
    await p.ev(f"()=>{{const s=__g().s;s.marks=[];s.marks[{k}]=[1,0,1].map(ok=>({{ok,hack:0}}))}}"); await p.step(14)
    await look('three called', ['2 right so far'])
    await p.ev(f"()=>{{const s=__g().s;s.marks[{k}]=[1,0,1,1,0,1].map(ok=>({{ok,hack:0}}))}}"); await p.step(14)
    if (await look('enough called', ['You have called enough of them'])).get('done'): out.append('exam row: a room passed before the Machine')
    # the Machine: it passes by itself, on the sheet that is open
    await p.ev(f"()=>{{const s=__g().s;s.machine=1;s.rooms.hall=1;__examReady({k});s.gradAt=s.t}}"); await p.step(14)
    if (await look('another room has just passed', ['You have called enough of them', 'one at a time'])).get('done'): out.append('exam row: two rooms passed at once')
    await p.ev("()=>{delete __g().s.gradAt}"); await p.step(80)
    info = await p.ev("(k)=>__examInfo(k)", k)
    if not info['done']: out.append(f'exam row: room {k} has its cards, its level and the Machine, and did not pass ({info})')
    elif not (await look('passed', ['Passed: ' + info['what']]))['done']: out.append('exam row: a passed row looks like the others')
    await p.ev("()=>openRoom('s0')"); await p.step(14); m = await p.ev(EXAMROW); base, boxes = m['box'], await p.ev(BOXES)
    await look('Mazes', ['Grades as you taught it: ', ' in 10', 'A round of three every ', "10 seconds of the lab's speed"])
    await p.ctx.close()
    p = await open_page(browser, None, saves[45], False)  # before Mazes improves itself, from the bench's first rounds on
    await p.ev("()=>{const s=__g().s;s.st[0].auto=2;delete s.grad;delete s.job;s.marks=[]}"); await p.ev("()=>openRoom('s0')"); await p.step(14)
    m = await p.ev(EXAMROW)
    if not m: out.append("exam row: Mazes' sheet has none at 45 min")
    else:
        base, boxes = m['box'], await p.ev(BOXES)
        await look('Mazes, before', ['Call 8 of its last 12 cards right', 'improves itself'])
    bad = await p.ev("()=>__g().s.st.map((x,k)=>[x.id,__cardAgain(k)]).filter(x=>x[1])")
    if bad: out.append(f'exam row: cards that the envelope would show differently from the bench: {bad}')
    await p.ctx.close()
    print(f'ui exam row  room {k} ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


SCENE = "()=>{const v=__exam(),s=__g().s,t=document.getElementById('toast');return {part:v.part,at:v.at,M:v.marks,cards:v.cards.length,runs:v.runs.map(r=>[r.cheat,r.passed,r.marked]),job:s.job?s.job.n:-1,right:s.job?s.job.right:0,boost:s.boostT||0,sheet:document.getElementById('modal').classList.contains('show'),card:document.getElementById('evc').classList.contains('show'),toast:t.classList.contains('show')?t.textContent:'',courier:__courier(),big:document.getElementById('T').dataset.x||''}}"


# the two things on the map that glow for a press: whether each shows, its colours, its words and its box
GLOWS = """()=>Object.fromEntries(['revBtn','edge'].map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect(),c=getComputedStyle(e),d=document.createElement('i');d.style.color='var(--or)';e.append(d);const or=getComputedStyle(d).color;d.remove();
  return [id,{up:!e.classList.contains('hid'),lit:c.borderTopColor===or,says:e.textContent,box:[r.x,r.y,r.width,r.height].map(Math.round).join()}]}))"""


async def exam_scene(browser, saves):
    """The Machine's first job (the founder, 23 Dec 2026): the last Automate in Mazes closes its sheet and plays 20 seconds on
    the map. An envelope comes; its first round is three real runs, one a cheat at least; the clock gains its seconds in view;
    the words name who grades and who taught it. Nothing on the page moves. A tap skips to the same end; without the cards
    the envelope waits for the one that earns it; while it plays neither the round button nor the edge badge glows, comes or moves; opening the bench or a sheet leaves nothing half done; a loaded save has it
    done. Then the bench says what Mazes did, and the round button is lit only when the boost is nearly out."""
    async def lab(marks):  # Mazes one Automate short, with that many right among its last twelve cards
        p = await open_page(browser, None, saves[45], False)
        await p.ev("""(n)=>{const s=__g().s,x=s.st[0],D=s.c.constructor;closeSheet();x.auto=2;delete s.grad;delete s.job;delete s.gradAt;s.boostT=0;s.roundT=600;s.seen=s.seen||[];s.seen[0]=78;s.stats.benchTotal=100;s.stats.benchRight=70;
          s.marks=[Array.from({length:12},(_,i)=>({ok:i<n?1:0,hack:i%2}))];if(x.T.lt(1e8)){x.T=new D(1e8);x.P=new D(1e8)}s.c=new D(1e12)}""", marks)
        await p.step(30); await p.ev(PUT_AWAY); await no_toast(p)
        return p

    async def press(p):
        await p.ev("()=>openRoom('s0')"); await p.step(6)
        on = await p.ev("()=>{const b=document.getElementById('aBtn');if(!b||b.disabled)return false;b.click();return true}")
        return on and await p.ev("()=>__g().s.st[0].auto") == 3

    async def whole():
        out = []; p = await lab(9); await p.ev('()=>{__g().s.roundT=0}'); await p.step(90); boxes, glow, glows = await p.ev(BOXES), await p.ev(GLOWS), []  # a round is ready, and a plot can be paid for
        if not glow['revBtn']['lit']: out.append(f'exam scene: the round button is not lit before it (the check needs it: {glow})')
        if not await press(p): await p.ctx.close(); return ['exam scene: the last Automate in Mazes could not be pressed (the check needs it)']
        if (await p.ev(SCENE))['sheet']: out.append('exam scene: the sheet stays open over the scene')
        said, saw, boost, last = [], [], None, None
        for i in range(24 * 6):  # ten frames at a time
            await p.step(10); v = await p.ev(SCENE)
            if v['card']: out.append('exam scene: an event card is up during it')
            if v['toast'] and v['toast'] not in said: said.append(v['toast'])
            if v['part'] == 'playing':
                saw.append(v); glows.append((v['at'], await p.ev(GLOWS)))
                if v['M']['lift'] < v['at'] < v['M']['end'] - 1 and not await whole_in_view(p, 's0'): out.append(f'exam scene at {v["at"]:.0f} s: Mazes is not whole in view')
            if boost is None and v['job'] == 1: boost = v
            if i % 12 == 6 and v['part'] == 'playing': await p.page.screenshot(path=os.path.join(HERE, 'tests', 'out', f'ui-exam-{int(v["at"]):02d}.png'))
            out.extend(f'exam scene at {v["at"]:.0f} s: {d}' for d in diff(boxes, await p.ev(BOXES)) if not d.startswith(('#T', '#compBox', '#chipH')))
            last = v
            if v['part'] == 'after' and v['at'] == v['M']['end'] and i > 6: break
        await p.step(60); v = await p.ev(SCENE); said += [v['toast']] if v['toast'] and v['toast'] not in said else []
        M = last['M']  # the page's words follow the lab five times a second, so the first half second is the change itself
        for at, g in glows:
            for id in g:
                a, b = glows[0][1][id], g[id]
                if at > .5 and b['up'] and b['lit']: out.append(f'exam scene at {at:.0f} s: #{id} glows ({b})')
                if (a['up'], a['box']) != (b['up'], b['box']): out.append(f'exam scene at {at:.0f} s: #{id} comes, goes or moves ({a} to {b})')
        if last['part'] != 'after': out.append(f'exam scene: it did not end ({last})')
        if not any(x['courier'] and x['courier']['carry'] for x in saw if 1 < x['at'] < M['runs'] - 2): out.append('exam scene: nobody brings the envelope')
        if any(x['runs'] for x in saw if x['at'] < M['runs']): out.append('exam scene: the runs show before the envelope opens')
        full = [x for x in saw if x['at'] > M['words'] - .4 and len(x['runs']) == 3 and all(r[2] for r in x['runs'])]
        if not full: out.append('exam scene: not all three runs were marked')
        elif not any(r[0] for r in full[0]['runs']): out.append("exam scene: none of its first runs cheats")
        if not boost or boost['right'] * 10 - 3 > boost['boost'] or boost['at'] < M['words'] - .1: out.append(f'exam scene: the clock did not gain its seconds with the words ({boost})')
        if full and boost and boost['right'] != sum(r[0] != r[1] for r in full[0]['runs']): out.append(f'exam scene: the runs shown and the calls that counted differ ({full[0]["runs"]}, {boost["right"]})')
        for w in ('Mazes now improves itself', 'I have watched you call 78 of these. Let me do some.', 'Mazes grades beside you now'):
            if not any(w in t for t in said): out.append(f'exam scene: nobody said "{w}" ({said})')
        if any('Machine' in t for t in said): out.append(f'exam scene: somebody names the Machine ({said})')
        # afterwards: the bench between rounds, and the quiet button
        await no_toast(p); btn = "()=>{const b=document.getElementById('revBtn'),r=b.getBoundingClientRect();return [b.textContent,b.classList.contains('ready'),[r.x,r.y,r.width,r.height].map(Math.round).join()]}"
        seen = []
        for boostT, lit in ((200, False), (61, False), (40, True), (0, True)):
            await p.ev("(b)=>{const s=__g().s;s.job.wait=s.job.wait>20?s.job.wait:200;s.roundT=0;s.boostT=b}", boostT); await p.step(24); got = await p.ev(btn); seen.append(got)
            if got[0] != 'round ready' or got[1] != lit: out.append(f'exam scene: with {boostT} s of the boost left the round button reads {got[:2]}, wants lit {lit}')
        if len({g[2] for g in seen}) != 1: out.append(f'exam scene: the round button changes size ({seen})')
        await p.ev("()=>document.getElementById('revBtn').click()"); await p.step(20)
        if not await p.ev("()=>__g().ui.open&&__g().round.items.length===3&&!__g().round.wait"): out.append('exam scene: the quiet button did not open the round')
        await p.ev("()=>{const s=__g().s;s.roundT=300}"); 
        for _ in range(3): await p.ev("()=>document.getElementById('bReal')?.click()"); await p.step(30)
        await p.step(200); words = await p.ev("()=>document.getElementById('bq').textContent")
        if not re.search(r'Mazes: [0-3] of 3\. Again in \d:\d\d\.', words): out.append(f'exam scene: between rounds the bench does not say what Mazes did ({words!r})')
        await p.ctx.close(); return out

    async def skipped():
        out = []; p = await lab(9)
        if not await press(p): await p.ctx.close(); return ['exam scene (skip): Mazes could not be automated']
        for _ in range(60):
            await p.step(6)
            if (await p.ev(SCENE))['part'] == 'playing': break
        cam = await p.ev(CAM); await p.step(120); await p.page.touchscreen.tap(195, 420); await asyncio.sleep(.2); await p.step(3); v = await p.ev(SCENE)
        if v['part'] != 'after' or v['job'] != 1 or v['sheet'] or v['courier']: out.append(f'exam scene (skip): a tap did not leave everything in place ({v})')
        if v['boost'] < v['right'] * 10 - 2: out.append(f'exam scene (skip): the seconds are missing from the clock ({v})')
        await p.step(30)
        if 'Mazes grades beside you now' not in (await p.ev(SCENE))['toast']: out.append('exam scene (skip): the last words are missing')
        await p.ev("()=>openRoom('s0')"); await p.step(10); await p.ev("()=>closeSheet()"); await p.step(60)
        if (await p.ev(SCENE))['part'] != 'after' or (await p.ev(SCENE))['job'] != 1: out.append('exam scene (skip): it played again, or counted its round twice')
        await p.ctx.close(); return out

    async def waits():
        out = []; p = await lab(5)
        if not await press(p): await p.ctx.close(); return ['exam scene (waiting): Mazes could not be automated']
        for _ in range(30 * 6):
            await p.step(10); v = await p.ev(SCENE)
            if v['part'] == 'waiting' and v['at']: break
        if v['part'] != 'waiting' or v['at'] != v['M']['runs'] or v['runs'] or v['job'] != -1: out.append(f'exam scene (waiting): with 5 of 12 right it is not waiting where the runs begin ({v})')
        await p.ev("()=>{const s=__g().s;s.marks[0]=s.marks[0].map((m,i)=>({...m,ok:i<4?0:1}))}")
        got = set()
        for _ in range(30 * 6):
            await p.step(10); v = await p.ev(SCENE); got.add(v['part'])
            if v['part'] == 'after': break
        if got != {'waiting', 'playing', 'after'} and got != {'playing', 'after'} or v['job'] != 1: out.append(f'exam scene (waiting): the card that earns it did not play the rest ({got}, {v})')
        await p.ctx.close(); return out

    async def loaded():
        out = []; p = await open_page(browser, None, saves[90], False); v = await p.ev(SCENE)
        if not await p.ev("()=>!!(__g().s.grad||[])[0]"): out.append('exam scene (loaded): Mazes has not passed at 90 min (the check needs it)')
        elif v['part'] != 'after' or v['at'] != v['M']['end'] or v['runs']: out.append(f'exam scene (loaded): a save that has passed does not simply stand ({v})')
        await p.ctx.close(); return out
    async def promised():  # with the Machine on: a room that lacks only cards lights the button, which names it, and its cards come
        out = []; p = await open_page(browser, None, saves[45], False); await no_toast(p); sizes = set()
        read = """()=>{const b=document.getElementById('revBtn'),r=b.getBoundingClientRect(),q=document.createRange();q.selectNodeContents(b);const t=[...q.getClientRects()],c=getComputedStyle(b);
          return {say:b.textContent,lit:b.classList.contains('ready'),size:[r.width,r.height].map(Math.round).join(),px:parseFloat(c.fontSize),over:Math.round(Math.max(...t.map(x=>x.right))-r.right+parseFloat(c.paddingRight)*.5),tall:t.some(x=>x.top<r.top||x.bottom>r.bottom)}}"""
        await p.ev("()=>{const s=__g().s;s.st.forEach((x,k)=>__examReady(k));s.machine=1;s.grad=s.st.map(()=>1);s.job={at:0,wait:200,n:1,right:2};s.seen=s.st.map(()=>20);s.roundT=0;s.boostT=200}")
        for _ in range(30 * 6):  # Mazes' own scene plays first, and nothing glows while it does
            await p.step(10)
            if (await p.ev(SCENE))['part'] == 'after': break
        await p.ev("()=>{const s=__g().s;s.job={at:0,wait:200,n:1,right:2};s.roundT=0;s.boostT=200}"); await p.step(24)
        plain = await p.ev(read); sizes.add(plain['size'])
        if plain['say'] != 'round ready' or plain['lit']: out.append(f'exam round: with every room passed the button is not quiet ({plain})')
        for k in range(1, await p.ev("()=>__g().s.st.length")):
            await p.ev("(k)=>{const s=__g().s;s.grad=s.st.map((_,j)=>j===k?0:1);s.marks[k]=[];s.gradAt=0;s.roundT=0;s.boostT=200;s.job.wait=200}", k); await p.step(24); v = await p.ev(read); sizes.add(v['size'])
            if not v['lit'] or not v['say'].startswith('exam round\n') or v['over'] > 0 or v['tall'] or v['px'] < 11: out.append(f'exam round: room {k}: {v}')
            if k == 6: await p.page.screenshot(path=os.path.join(HERE, 'tests', 'out', 'ui-exam-round.png'))
        k = await p.ev("()=>{const s=__g().s;return s.grad.indexOf(0)}"); await p.ev("()=>document.getElementById('revBtn').click()"); await p.step(20)
        n = await p.ev("(k)=>(__g().round?.items||[]).filter(x=>x.st===k).length", k)
        if n != 3: out.append(f"exam round: no other room waits, and the round holds {n} of the promised room's cards, not all 3")
        if len(sizes) != 1: out.append(f'exam round: the button changes size ({sizes})')
        await p.ctx.close(); return out
    async def shared():  # two rooms lack only cards: two of the round's three go to the one the button names, the third to the other (no late room is owed that card by loopDue(), cards.ts: `seenLoop`)
        out = []; p = await open_page(browser, None, saves[45], False); await no_toast(p); two = [3, 4]
        await p.ev("()=>{const s=__g().s;s.st.forEach((x,k)=>__examReady(k));s.machine=1;s.grad=s.st.map(()=>1);s.job={at:0,wait:200,n:1,right:2};s.seen=s.st.map(()=>20);s.seenLoop=s.st.map(()=>20)}")
        for _ in range(30 * 6):
            await p.step(10)
            if (await p.ev(SCENE))['part'] == 'after': break
        async def says(wait):  # what the button says while only these rooms lack cards
            await p.ev("(w)=>{const s=__g().s;s.grad=s.st.map((_,j)=>w.includes(j)?0:1);w.forEach(k=>s.marks[k]=[]);s.gradAt=0;s.roundT=0;s.boostT=200;s.job.wait=200}", wait); await p.step(24)
            return await p.ev("()=>document.getElementById('revBtn').textContent")
        alone = [await says([k]) for k in two]; say = await says(two)
        if say not in alone or alone[0] == alone[1]: out.append(f'exam round: two rooms wait and the button says {say!r}, which is neither one ({alone})')
        else:
            await p.ev("()=>document.getElementById('revBtn').click()"); await p.step(20); k = two[alone.index(say)]
            n = await p.ev("(w)=>w.map(k=>(__g().round?.items||[]).filter(x=>x.st===k).length)", [k, sum(two) - k])
            if n != [2, 1]: out.append(f'exam round: two rooms wait, and the cards of the one named and of the other are {n}, not 2 and 1')
        await p.ctx.close(); return out
    got = await asyncio.gather(whole(), skipped(), waits(), loaded(), promised(), shared())
    out = [o for g in got for o in g]
    print('ui exam      ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


# The story band (#logT): every note, with the typing cursor, is whole inside its fixed two-line box at 390 px, so a
# note never runs onto the lab and none is cut (founder's play, 21 Dec 18:11; two lines since the interface's pass 1:
# a longer note is shortened in content/notes.json, not clipped).
BAND = r"""(texts) => { const l = document.getElementById('logT'), old = l.textContent, out = [];
  for (const t of texts) for (const tt of [t, t + '▍']) { l.textContent = tt; const lb = l.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(l);
    const rs = [...r.getClientRects()].filter(x => x.width > 0), lines = new Set(rs.map(x => Math.round(x.top))).size, bot = Math.max(...rs.map(x => x.bottom));
    if (lines > 2 || bot > lb.bottom + 0.5 || l.scrollHeight > l.clientHeight || lb.bottom > document.getElementById('log').getBoundingClientRect().bottom + 0.5) out.push(lines + ' lines, foot ' + Math.round(lb.bottom - bot) + ' px from the band\'s edge: "' + t.slice(0, 50) + '"'); }
  l.textContent = old; return [...new Set(out)]; }"""
# "you have $X" in a toast: X against the money on the HUD (both read with the game's own suffixes)
TOAST_MONEY = r"""() => { const t = document.getElementById('toast').textContent, m = t.match(/you have \$([0-9.]+)([A-Za-z]*)/); if (!m) return null;
  const v = parseFloat(m[1]) * Math.pow(1000, Math.max(0, SUF.indexOf(m[2]))), c = __g().s.c, have = typeof c === 'number' ? c : c.toNumber();
  return [t, v, have]; }"""


# The advice is judged with a reader's pause as well as at once (next_step, next_tag). A player who taps the moment a buy is named catches it before the money outgrows it; one who reads for two and a half seconds
# does not, and on 25 Dec 2026 the same advice took that player 70 to 118 minutes on today's map and 79 to 88 on the river, where the one who never pauses took 51 to 56 (docs/PLAYTESTS.md, "The advice and a player who pauses").
# READ: that pause, in frames. SOON: minutes to the first room that improves itself, the slowest walk at once and a tenth more. It is the bar for the pause too: the advice has to suit a person, so it moves only if the game's own pacing does. BEHIND: how many minutes after the player who taps at once a reader may come.
READ, SOON, BEHIND, READERS = 150, 62, 10, [(1, (390, 844)), (2, (360, 640)), (3, (360, 640))]


# The six walks read the page's words, tags and buttons and never a picture, and painting an hour of frames is most of what they cost. So once such a page has opened its canvases take no more paint. All the game's own code runs as before,
# frame by frame: the camera, the tags' places, the measured words. The minutes and the taps are the same to the last one (docs/PLAYTESTS.md, "The advice's walks without paint").
NO_PAINT = """()=>{const P=CanvasRenderingContext2D.prototype,none=()=>{},g={addColorStop:none};for(const k of ['drawImage','fill','stroke','fillRect','strokeRect','clearRect','fillText','strokeText','putImageData','beginPath','closePath','moveTo','lineTo','arc','arcTo','ellipse','rect','roundRect','quadraticCurveTo','bezierCurveTo','clip'])P[k]=none;
  for(const k of ['createLinearGradient','createRadialGradient'])P[k]=()=>g}"""


def behind(at):
    """The readers who come more than BEHIND minutes after the player who taps the same seed at once. `at`: the minute of each walk by (seed, the reader's width, or 0 at once)."""
    return [f'next step (seed {seed}, reading, {wide} wide): the first room improves itself {t - at[seed, 0]:.1f} min after it does for one who taps at once; {BEHIND} is the most' for (seed, wide), t in at.items() if wide and t > at.get((seed, 0), t) + BEHIND]


async def next_tag(browser, seeds=(1, 2, 3)):
    """next_step on the river, where the orange tag says the one thing to do next (a plot, its own price; out of view, a sign at the screen's edge, or the badge where there is no room for one). A player who presses only what is orange or what the badge says, on seeds 1 to 3: every tag
    opens the dock with that very buy, every buy whose money is there can be pressed, no step that can be paid for stays out of reach for a minute, and it reaches the first room that runs itself and then the first that improves itself
    within SOON minutes, at once and with a reader's pause, on both phones, the reader at most BEHIND minutes after the other. What the player does besides, and why:
    - an event's card gets its last answer, which costs nothing: it is what a card left alone does;
    - a tag, a price or the badge is pressed only while it can be seen and is lit: a dark tag is a price still being saved for;
    - a tag that names something else once it is tapped is let go once: what it named was settled in that moment. Twice is a fault;
    - the dock's button takes no tap for half a second after its words change (LOCK in dock.ts): that is waited out, two seconds at most;
    - the badge and a trouble's slip are tapped at most every four seconds, the time the view takes to arrive;
    - after the badge, Fit is pressed if the view stayed where the badge led: home never moves by itself, and the next tag may be there;
    - while the dock stays open on a next buy that can be paid for, that is bought there, after the same pause, and its cross is tapped only when nothing is left to buy;
    - time is let pass ten seconds at a go only when nothing that can be paid for is named, and a quarter of a second is drawn after it: the rows the line may name are looked over on the screen's clock."""
    WALK = """([limit,wait])=>{const s=__g().s,$=id=>document.getElementById(id),seen=e=>!!e&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>1,bad=[],names=[],min=()=>(s.t/60).toFixed(1),t0=performance.now();
      const W=window.__walk||={taps:0,all:0,mid:0,lost:0,at:0} /* taps: buys and the badge; all: every tap there is, to open, to buy, to close */;
      while(!s.st.some(x=>x.built&&x.auto>=3)&&s.t<limit&&bad.length<3&&performance.now()-t0<8000){
        const ev=document.querySelector('#evc.show');if(ev){const B=ev.querySelectorAll('button');B[B.length-1].click();__step(20,1000/60);continue} /* the last answer costs nothing: what a card left alone does */
        if($('modal').classList.contains('show')){if(__sheetOf()===null&&seen($('mOk')))$('mOk').click();else closeSheet();__step(20,1000/60);continue}
        const n=__next(),lit=()=>{const t=document.querySelector('.otag');return seen(t)&&!t.classList.contains('dark')?t:[...document.querySelectorAll('.esign')].find(seen)},tag=lit(),pt=[...document.querySelectorAll('.ptag.now')].find(seen);if(n&&names[names.length-1]!==n.long)names.push(n.long);
        if(n&&n.btn==='bReal'){const r=__g().round;if(!__g().ui.open)$('revBtn').click();else if(r&&!r.done&&r.items[r.i])(r.items[r.i].hack?$('bHack'):$('bReal')).click();__step(40,1000/60);continue}
        if(tag){__step(20,1000/60);if(lit()!==tag)continue;const T=tag.classList.contains('esign')?__dock().sign:__dock().tag;if(wait)__step(wait,1000/60);tag.click();__step(3,1000/60);W.all++;const d=__dock();
          if(!d.open||!d.tag||T&&d.tag.btn!==T.btn){/* what it named may have been settled in that moment, or an event card come up: the same again is a fault */if(W.miss!==(T&&T.btn)){W.miss=T&&T.btn;$('dkX')?.click();__step(20,1000/60);continue}bad.push('at '+min()+' min a tap on the tag "'+tag.textContent+'" does not open the dock with it');$('dkX')?.click();__step(20,1000/60);continue}
          W.miss='';for(let run=0;run<40;run++){const c=s.c.toNumber(),b=$('dkB');b.click();const paid=s.c.toNumber()<c;__step(2,1000/60);if(!paid){__step(40,1000/60);for(let i=0;i<20&&__dock().locked;i++)__step(4,1000/60) /* its words have just changed, and it takes no tap for a moment */;if(__dock().open&&__dock().tag?.ok){const c2=s.c.toNumber();$('dkB').click();if(!(s.c.toNumber()<c2))bad.push('at '+min()+' min "'+tag.textContent+'" has its money and cannot be pressed')}}
          W.taps++;W.all++;W.lost=0;if(s.t>=1800&&s.t<3600)W.mid++;__step(Math.max(24,wait),1000/60);if(!__dock().open||!__dock().tag?.ok||s.st.some(x=>x.built&&x.auto>=3))break}
          if(__dock().open){$('dkX').click();W.all++}__step(20,1000/60);continue}
        if(pt){pt.click();__step(12,1000/60);const b=$('siteBtn');if(!b||b.disabled)bad.push('at '+min()+' min a tap on the price "'+pt.textContent+'" shows no button to press');else b.click();W.taps++;W.all+=2;W.lost=0;closeSheet();__step(120,1000/60);continue}
        const E=$('edge');if(!E.classList.contains('hid')&&!E.classList.contains('calm')&&s.t>W.at){if(wait)__step(wait,1000/60);W.at=s.t+4;E.click();W.taps++;W.all++;__step(110,1000/60);if(__g().cam.user===1){$('zFit').click();W.all++;__step(60,1000/60)}continue}
        const slip=[...document.querySelectorAll('.edgeslip,.slip')].find(seen);if(slip&&n&&n.rich&&n.btn&&s.t>(W.slip||0)){W.slip=s.t+4;slip.click();W.taps++;W.all+=3;__step(30,1000/60);const b=$(n.btn);if(b&&!b.disabled){b.click();W.lost=0}closeSheet();__step(60,1000/60);continue} /* trouble's slip leads to the same room, and the badge keeps quiet beside it */
        if(n&&n.rich&&n.btn&&n.at){W.lost+=1.2;if(W.lost>60){bad.push('for a minute at '+min()+' "'+n.long+'" could be paid for, and neither a tag, a price nor the badge led to it');W.lost=0}}else W.lost=0;
        if(n&&n.rich){__step(70,1000/60);if(W.lost)continue}__adv(10);__step(16,1000/60) /* the rows it may name are looked over five times a second, on the screen's clock */;} /* what can be paid for is looked for at once, as a player does, while the badge takes its moment to show: ten seconds later the money has outgrown the small buys, and the lab saves instead */
      return {bad,names,...W,t:s.t,auto:s.firstAuto,loop:s.st.some(x=>x.built&&x.auto>=3),done:s.t>=limit}}"""
    out, mins, at = [], [], {}
    async def walk(seed, size=(390, 844), wait=0):
        p = await open_page(browser, None, None, False, seed=seed, size=size); where, seen = f"next step (seed {seed}{f', reading, {size[0]} wide' if wait else ''})", []
        await p.ev("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start');if(b)b.click();__step(20,1000/60)}"); await p.ev(NO_PAINT)
        for _ in range(200):
            r = await p.ev(WALK, [120 * 60, wait]); seen += r['names']; out.extend(f'{where}: {m}' for m in r['bad'])
            if r['loop'] or r['done'] or len(out) > 8: break
        if not r['loop']: out.append(f"{where}: following the tag alone, no room improves itself by {r['t'] / 60:.0f} min ({seen[-4:]})")
        elif r['t'] > SOON * 60: out.append(f"{where}: following the tag alone, the first room improves itself after {r['t'] / 60:.1f} min; {SOON} is the most")
        at[seed, size[0] if wait else 0] = r['t'] / 60
        mins.append(f"seed {seed}{f' reading, {size[0]}' if wait else ''}: runs itself {r['auto'] / 60:.1f}, improves itself {r['t'] / 60:.1f} min, {r['taps']} taps ({r['mid']} from 30 to 60 min)" if r['auto'] is not None else f'seed {seed}: never automated')
        if seed == 1 and not wait:
            for want in ('hire a researcher', 'server room', 'server rack', 'automate'):
                if not any(want in x for x in seen): out.append(f'{where}: the walk never named {want!r} ({seen[:12]})')
            await p.ev("()=>{closeSheet();document.querySelector('#track .dots').click()}"); await p.step(6)
            if await p.ev("()=>document.getElementById('modal').classList.contains('show')?document.querySelector('#sheet .k').textContent:''") != 'the road': out.append('next step: a tap on the marks does not lay the road out')
        await p.ctx.close()
    await asyncio.gather(*(walk(seed) for seed in seeds), *(walk(seed, size, READ) for seed, size in READERS if seed in seeds)); out += behind(at)
    print('ui next step ' + '; '.join(sorted(mins)) + ' ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def next_step(browser, saves, seeds=(1, 2, 3)):
    """The road's row says the one thing to do next, as a buy, from the first minute until a room improves itself (the
    interface's pass 2; the founder's play of 23 Dec 2026, where the line stopped at minute 5 while Sorting waited in
    orange). A player who only follows the line, on seeds 1 to 3: a tap on the words goes where the buy is made and
    shows its button, never a sheet with nothing to buy; a buy it names without "save for" can be pressed; pressing it
    is all the player does, and it reaches the first room that runs itself and then the first that improves itself.
    No shortage hint speaks over the line, and after that the row names the road's next stage. The same line, followed
    from the start by a player who reads each step for two and a half seconds first, on both phones, gets there within
    SOON minutes too, and at most BEHIND minutes after the one who taps at once."""
    if river(): return await next_tag(browser, seeds)  # there the orange tag names the step
    REAL = 15 * 60  # lab seconds walked with real frames between taps
    FOLLOW = """([limit,wait])=>{const s=__g().s,bad=[],min=()=>(s.t/60).toFixed(1);let taps=0,mid=0,guard=0;
      while(!s.st.some(x=>x.built&&x.auto>=3)&&s.t<limit&&guard++<40000&&bad.length<3){
        const n=__next();if(!n){bad.push('nothing named at '+min()+' min, before a room improves itself');break}
        closeSheet();document.querySelector('#track .tl').click();__step(n.rich?Math.max(16,wait):16,1000/60);
        const now=__next(),b=n.btn?document.getElementById(n.btn):null;
        if(!now||now.long!==n.long)continue;
        if(n.btn&&!b){bad.push('at '+min()+' min a tap on "'+n.long+'" does not show its button #'+n.btn+' (it shows '+(document.querySelector('#sheet h2')||{}).textContent+')');break}
        if(!n.btn&&!document.getElementById('modal').classList.contains('show')&&document.getElementById('bench').classList.contains('hid')){bad.push('a tap on "'+n.long+'" opens nothing');break}
        if(b&&!b.disabled){b.click();taps++;if(s.t>=1800&&s.t<3600)mid++;__step(4,1000/60);continue}
        if(b&&now.rich){__step(30,1000/60);const again=__next();if(!again||again.long!==n.long||!again.rich||!document.getElementById(n.btn)||!document.getElementById(n.btn).disabled)continue;} // the money came in this moment: the line and the sheet catch up
        if(b&&now.rich)bad.push('at '+min()+' min "'+n.long+'" is named and the money is there, but its button cannot be pressed');
        closeSheet();__adv(10);__step(1,1000/60);}
      return {taps,mid,bad}}"""
    out, mins, at = [], [], {}
    info = "()=>{const g=__g(),s=g.s,to=document.getElementById('toast');return {n:__next(),label:document.querySelector('#track .tl').textContent,toast:to.classList.contains('show')?to.textContent:'',short:__shortMsgs(),auto:s.firstAuto,loop:s.st.some(x=>x.built&&x.auto>=3),t:s.t}}"
    shown = "(id)=>{const b=document.getElementById(id);return !!b&&b.getClientRects().length>0&&!b.closest('.hid')}"
    async def walk(seed):
        p = await open_page(browser, None, None, False, seed=seed); await p.ev(NO_PAINT)
        seen, where, taps = [], f'next step (seed {seed})', 0
        for turn in range(1500):
            a = await p.ev(info)
            if a['loop'] or a['t'] > REAL or len(out) > 8: break
            n = a['n']
            if not n: out.append(f'{where}: nothing named at {a["t"] / 60:.1f} min, before a room improves itself (after {seen[-3:]})'); break
            if a['label'] not in ('next: ' + n['long'], n['long'], '→ ' + n['short'], n['short']): out.append(f"{where}: the row reads {a['label']!r} for the step {n}")
            if n.get('kind') and any(k == n['kind'] and m == a['toast'] for k, m in a['short']): out.append(f"{where}: a shortage's hint speaks while the row carries its advice ({a['toast']!r} beside {a['label']!r})")
            if not seen or seen[-1] != n['long']: seen.append(n['long'])
            if turn == 0 and seed == 1:  # the words take a 44 px tap of their own, beside the marks
                hit = await p.ev("()=>{const t=document.querySelector('#track .tl'),d=document.querySelector('#track .dots'),r=t.getBoundingClientRect(),q=d.getBoundingClientRect(),at=(x,y)=>{const e=document.elementFromPoint(x,y);return !!e&&!!e.closest('#track')};return [at(r.left+50,r.top-18)&&at(r.left+50,r.bottom+1)&&at(r.right-4,r.top+4),q.width,at(q.right-6,q.top-16)&&at(q.right-6,q.bottom+5)]}")
                if not hit[0] or hit[1] < 44 or not hit[2]: out.append(f'{where}: the words or the marks do not answer a 44 px tap ({hit})')
            await p.ev("()=>{closeSheet();const b=document.getElementById('bench');if(!b.classList.contains('hid'))document.getElementById('bhd').click()}"); await p.step(4)
            n2 = await p.ev("()=>{const n=__next();document.querySelector('#track .tl').click();return n}"); await p.step(20); taps += 1
            if not n2 or n2['long'] != n['long']: continue  # the step moved on between the look and the tap: the tap went to the new one, read again
            btn, saving = n.get('btn'), n['long'].startswith('save for: ') or n.get('need') is not None
            if btn and not await p.ev(shown, btn):
                what = await p.ev("()=>[document.getElementById('modal').classList.contains('show')?document.querySelector('#sheet h2')?.textContent:'no sheet',[...document.querySelectorAll('#sheet button[id]')].map(b=>b.id).join(' ')]")
                out.append(f"{where}: at {a['t'] / 60:.1f} min a tap on {n['long']!r} does not show its button #{btn} (it shows {what})"); break
            if not btn and not await p.ev("()=>document.getElementById('modal').classList.contains('show')||!document.getElementById('bench').classList.contains('hid')"): out.append(f"{where}: a tap on {n['long']!r} opens nothing")
            if btn == 'bReal':
                for _ in range(40):
                    await p.ev("()=>{const b=document.getElementById('bReal');if(b&&!b.disabled)b.click()}"); await p.step(30)
                    if (await p.ev(info))['n']['long'] != n['long']: break
                continue
            can = bool(btn) and not await p.ev("(id)=>document.getElementById(id).disabled", btn)
            if btn and not can and (await p.ev('()=>__next()') or {}).get('rich'): await p.step(30); can = not await p.ev("(id)=>{const b=document.getElementById(id);return !b||b.disabled}", btn)  # the money came in this moment: the sheet catches up
            if can: await p.ev("(id)=>document.getElementById(id).click()", btn); await p.step(20); continue
            if btn and (await p.ev('()=>__next()') or {}).get('long') == n['long'] and (await p.ev('()=>__next()')).get('rich'): out.append(f"{where}: at {a['t'] / 60:.1f} min {n['long']!r} is named and the money is there, but its button cannot be pressed")
            await p.ev("()=>{closeSheet();__step(100,100)}")  # nothing to press: ten seconds pass
        # after the first quarter of an hour the same walk runs in the page: the line's words are tapped and the button they
        # land on is pressed, as above, but the lab runs on its rules between taps (no frames drawn), so an hour costs seconds
        r = await p.ev(FOLLOW, [120 * 60, 0])
        await p.step(40)
        out.extend(f'{where}: {m}' for m in r['bad']); taps += r['taps']
        b = await p.ev(info)
        if not b['loop']: out.append(f"{where}: following the line alone, no room improves itself by {b['t'] / 60:.0f} min ({seen[-4:]})")
        elif b['n'] or not b['label'].startswith('→ '): out.append(f"{where}: with a room improving itself the row should name the road's next stage ({b['label']!r})")
        if b['loop'] and b['t'] > SOON * 60: out.append(f"{where}: following the line alone, the first room improves itself after {b['t'] / 60:.1f} min; {SOON} is the most")
        at[seed, 0] = b['t'] / 60
        mins.append(f"seed {seed}: runs itself {b['auto'] / 60:.1f}, improves itself {b['t'] / 60:.1f} min, {taps} taps ({r['mid']} from 30 to 60 min)" if b['auto'] is not None else f'seed {seed}: never automated')
        if seed == 1:
            for want in ('hire a researcher', 'server room', 'server rack', 'automate'):
                if not any(want in x for x in seen): out.append(f'{where}: the walk never named {want!r} ({seen[:12]})')
            await p.ev("()=>{closeSheet();document.querySelector('#track .dots').click()}"); await p.step(6)
            if await p.ev("()=>document.getElementById('modal').classList.contains('show')?document.querySelector('#sheet .k').textContent:''") != 'the road': out.append('next step: a tap on the marks does not lay the road out')
        await p.ctx.close()
    async def reader(seed, size):
        p = await open_page(browser, None, None, False, seed=seed, size=size); where = f'next step (seed {seed}, reading, {size[0]} wide)'
        await p.ev("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start');if(b)b.click();__step(20,1000/60);const h=document.getElementById('bench');if(!h.classList.contains('hid'))document.getElementById('bhd').click()}"); await p.ev(NO_PAINT)
        r = await p.ev(FOLLOW, [120 * 60, READ]); b = await p.ev(info); out.extend(f'{where}: {m}' for m in r['bad'])
        if not b['loop'] or b['t'] > SOON * 60: out.append(f"{where}: following the line alone, {'the first room improves itself after' if b['loop'] else 'no room improves itself by'} {b['t'] / 60:.1f} min; {SOON} is the most")
        at[seed, size[0]] = b['t'] / 60
        mins.append(f"seed {seed} reading, {size[0]}: {'improves itself' if b['loop'] else 'nothing improves itself by'} {b['t'] / 60:.1f} min, {r['taps']} taps"); await p.ctx.close()
    await asyncio.gather(*(walk(seed) for seed in seeds), *(reader(seed, size) for seed, size in READERS if seed in seeds)); out += behind(at)
    print('ui next step ' + '; '.join(sorted(mins)) + ' ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


# A check for each seed, one after another in run()'s list, so that a job each gets them: a seed's reader is held against the one who taps at once on the same seed, so those two stay together.
async def next_step_1(browser, saves): return await next_step(browser, saves, (1,))
async def next_step_2(browser, saves): return await next_step(browser, saves, (2,))
async def next_step_3(browser, saves): return await next_step(browser, saves, (3,))


async def hint_waits(browser, saves):
    """A hint does not sit over a sheet that is being read (the interface's pass 2 leftover): with the menu or another
    room's sheet open it waits, and shows once the sheet closes; a hint about the open room's sheet shows at once."""
    out = []
    up = "()=>{const t=document.getElementById('toast');return t.classList.contains('show')&&+getComputedStyle(t).opacity>.02?t.textContent:''}"
    p = await open_page(browser, None, saves[90], False)
    await p.step(600)  # the load's own hints have had their turn
    for _ in range(20):
        if not await p.ev(up): break
        await p.step(120)
    for what, opener in (('the menu', "document.getElementById('brand').click()"), ("another room's sheet", "openRoom('break')")):
        await p.ev("()=>{" + opener + ";__hint('Test hint: act in the cooling plant.')}")
        for _ in range(6):
            await p.step(30)
            if 'Test hint' in await p.ev(up): out.append(f'hint waits: a hint shows over {what}'); break
        await p.ev("()=>closeSheet()")
        for _ in range(12):
            await p.step(30)
            if 'Test hint' in await p.ev(up): break
        else: out.append(f'hint waits: the hint that waited behind {what} never showed once it closed')
        for _ in range(20):
            if not await p.ev(up): break
            await p.step(60)
    await p.ev("()=>{closeSheet();__hint('Test hint: act in the cooling plant.')}")  # already up when a sheet opens: it steps aside, and comes back
    for _ in range(40):
        await p.step(30)
        if 'Test hint' in await p.ev(up): break
    await p.ev("()=>openRoom('break')"); await p.step(40)
    if 'Test hint' in await p.ev(up): out.append('hint waits: a hint already up stays over a sheet that opens under it')
    await p.ev("()=>closeSheet()")
    for _ in range(20):
        await p.step(30)
        if 'Test hint' in await p.ev(up): break
    else: out.append('hint waits: the hint that stepped aside for a sheet never came back')
    for _ in range(20):
        if not await p.ev(up): break
        await p.step(60)
    await p.ev("()=>{openRoom('grading');__hint('Test hint: hire a grader in the grading office.')}")
    for _ in range(12):
        await p.step(30)
        if 'Test hint' in await p.ev(up): break
    else: out.append("hint waits: a hint about the open room's own sheet did not show")
    await p.ctx.close()
    print('ui hint waits ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def room_heads(browser, saves):
    """Pass 3: each working room opens on its own reading (a figure in words, a bar, what follows from it) before its
    rows, the reading keeps its box while the lab runs, the grading office's figure is the header's, and the number
    cards wait one tap away under "details"."""
    out = []
    p = await open_page(browser, None, saves[200], False)
    await p.ev("()=>{const s=__g().s;s.c=s.c.mul(0).add(1e30)}")
    for room in ('grading', 'servers', 'power', 'cooling', 'data'):
        if not await p.ev("(r)=>!!__g().s.rooms[r]||r==='grading'", room): continue
        await p.ev("(r)=>{closeSheet();openRoom(r)}", room); await p.step(8)
        q = "()=>{const b=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)},h=document.getElementById('rh'),u=document.querySelector('#sheet .up'),m=document.querySelector('#sheet .mst'),d=document.getElementById('dtBtn');return {h:b(h),v:document.getElementById('rhV').textContent,l:document.getElementById('rhL').textContent,cut:['rhV','rhL'].filter(i=>{const e=document.getElementById(i);return e.scrollWidth>e.clientWidth+1}),up:b(u),m:m?m.getClientRects().length:-1,d:!!d&&getComputedStyle(d).visibility!=='hidden',full:document.getElementById('sheet').classList.contains('full')}}"
        a = await p.ev(q)
        if not a['h'] or not a['v'] or not a['l']: out.append(f'room heads: {room} opens without its reading ({a})'); continue
        if a['cut']: out.append(f"room heads: {room}'s reading is cut ({a['v']!r} / {a['l']!r})")
        if a['up'] and a['up'][1] < a['h'][1]: out.append(f"room heads: {room}'s rows come before its reading")
        if a['up'] and a['up'][1] + a['up'][3] > 844: out.append(f"room heads: {room}'s first row is off the screen ({a['up']})")
        if a['m'] >= 0 and not a['full'] and (a['m'] > 0 or not a['d']): out.append(f"room heads: {room}'s number cards should wait under a details button that shows (cards {a['m']}, button {a['d']})")
        if room == 'servers':  # pass 4: a row money alone holds back is read at full strength and shows how near the money is; a buy marks the count it changed
            await p.ev("()=>{const s=__g().s,u=[...document.querySelectorAll('#sheet .up')].find(e=>!e.disabled);s.c=s.c.mul(0).add(1)}"); await p.step(30)
            r = await p.ev("()=>{const e=document.querySelector('#sheet .up.short');if(!e)return null;const c=getComputedStyle(e);return [c.opacity,e.dataset.p,c.backgroundSize.split(' ').pop()]}")
            if not r or r[0] != '1' or not r[1].endswith('%') or r[2] != '2px': out.append(f"room heads: a row that only money holds back should stay readable and show how near the money is ({r})")
            await p.ev("()=>{const s=__g().s;s.c=s.c.mul(0).add(1e30)}"); await p.step(30)
            ch = await p.ev("()=>{const b=[...document.querySelectorAll('#sheet .up')].find(e=>!e.disabled&&/·/.test(e.querySelector('.t').textContent));if(!b)return null;const h=b.getBoundingClientRect().height;b.click();return h}"); await p.step(16)
            c2 = await p.ev("()=>{const t=document.querySelector('#sheet .up .t.chg');return t?t.closest('.up').getBoundingClientRect().height:0}")
            if ch and c2 != ch: out.append(f"room heads: a buy should mark the count it changed without resizing the row ({ch} to {c2})")
        if room in ('power', 'cooling'):  # a buy changes the figure, never the box
            await p.ev("()=>{const b=[...document.querySelectorAll('#sheet .up')].find(e=>!e.disabled);if(b)b.click()}"); await p.step(20)
            b = await p.ev(q)
            if b['h'] != a['h']: out.append(f"room heads: {room}'s reading moved or resized on a buy ({a['h']} to {b['h']})")
        if room == 'servers':  # the picture counts what the words say: a sliver in use lights one unit, and only all of it lights all
            lit = "()=>[...document.querySelectorAll('#rhP rect')].filter(e=>e.getAttribute('fill')!=='none').length"
            await p.ev("()=>{const s=__g().s;s.racks=Math.max(s.racks,5000)}"); await p.step(20)
            n, v = await p.ev(lit), await p.ev("()=>document.getElementById('rhV').textContent")
            if n < 1 or n > 19: out.append(f"room heads: the server room's picture lights {n} of 20 units for {v!r}")
        if room == 'grading':
            hud = await p.ev("()=>{const G=derive(__g().s);return Math.round(G.sd.reduce((a,d)=>a+(d?d.judged:0),0)/G.genTotal*100)}")
            w = await p.ev("()=>Math.round(parseFloat(document.getElementById('rhI').style.width))")
            if abs(hud - w) > 1: out.append(f"room heads: the grading office's bar says {w}% judged, the lab {hud}%")
    await p.ctx.close()
    print('ui room heads ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def row_details(browser, saves):
    """A buy row says what it does in one sentence, and the rest of its words are one tap away (the interface's pass 2):
    "details" shows them for every row, answers a 44 px tap, and stays as the player left it in the next sheet. On the
    bench the card is the biggest thing, and a result lies over the card's foot, never over the rule or the calls."""
    out = []
    p = await open_page(browser, None, saves[45], False)
    await p.ev("()=>openRoom('s0')"); await p.step(10)
    rows = "()=>[...document.querySelectorAll('#sheet .up .ds')].filter(e=>e.querySelector('.more')).map(e=>{const m=e.querySelector('.more');return [e.dataset.t,e.textContent,m.getClientRects().length>0,/[.!?]$/.test(e.firstChild.textContent)]})"
    a = await p.ev(rows)
    if not a: out.append('details: no row at 45 minutes has more than one sentence (the check needs one)')
    out += [f'details: the row {r[0][:40]!r} shows its fine print before it is asked for, or its first line is not a sentence' for r in a if r[2] or not r[3]]
    out += [f'details: the row {r[0][:40]!r} lost words ({r[1]!r})' for r in a if r[0] != r[1]]
    out += [f'details: {m}' for m in await p.ev(TAPS, ['dtBtn'])]
    await p.ev("()=>document.getElementById('dtBtn').click()"); await p.step(4)
    b = await p.ev(rows)
    if not b or not all(r[2] for r in b) or await p.ev("()=>document.getElementById('dtBtn').textContent") != 'less': out.append(f'details: a tap on "details" does not show the rest of each row ({b})')
    out += [f'details, open: {m}' for m in await p.ev(CLIP, ['#sheet .up'])]
    await p.ev("()=>{closeSheet();openRoom('servers')}"); await p.step(10)
    c = await p.ev(rows)
    if c and not all(r[2] for r in c): out.append('details: the next sheet forgot that details were on')
    await p.ctx.close()
    p = await open_page(browser, None, saves[45], True)
    await p.step(20)
    box = "()=>{const r=x=>{const e=document.getElementById(x).getBoundingClientRect();return [e.top,e.bottom,e.height]};return {bc:r('bc'),bres:r('bres'),rules:r('rules'),bbtns:r('bbtns'),bench:r('bench')}}"
    g = await p.ev(box)
    if g['bc'][2] < 0.5 * g['bench'][2]: out.append(f"bench: the card is {g['bc'][2]:.0f} px of the bench's {g['bench'][2]:.0f} (half at least)")
    if g['bres'][0] < g['bc'][1] or g['bres'][1] > g['bbtns'][0] + 0.5 or g['bres'][0] > g['rules'][0] or g['bres'][1] < g['rules'][1]: out.append(f"bench: the result's band {g['bres'][:2]} is not over the rule {g['rules'][:2]}, between the card (to {g['bc'][1]}) and the calls (from {g['bbtns'][0]})")
    if g['bench'][1] - g['bbtns'][1] > 14: out.append(f"bench: {g['bench'][1] - g['bbtns'][1]:.0f} px of nothing under the two calls")
    await p.ctx.close()
    print('ui details   ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def small_text(browser, saves):
    """Small text (founder's play review, 21 Dec 18:11, brief L): every story note fits the band; a toast never quotes
    money more than 10% off the HUD, and a queued goal toast whose goal has been built since is not shown; a pop-up
    word at the lab's edge (a truck's "+generator") shows whole on the screen."""
    out = []
    notes = [n['text'] for n in json.load(open(os.path.join(HERE, 'content', 'notes.json')))['notes']]
    p = await open_page(browser, None, saves[50], False)
    out += [f'band: {m}' for m in await p.ev(BAND, notes)]
    # the instruction over the card fits a phone 360 px wide ("game the grader? Sw", 24 Dec 2026)
    n = await open_page(browser, None, saves[50], True); await n.page.set_viewport_size({'width': 360, 'height': 740}); await n.step(10)
    wide = await n.ev("()=>{const e=document.getElementById('bq'),was=e.innerHTML,o=[];for(const t of ['Did the model really solve it, or game the grader? Swipe.','The Machine graded these. Right: real. Left: it cheats.','Swipe each run: right if real, left if it cheats.','Practice: no prize, and nothing goes on the record.']){e.textContent=t;const r=document.createRange();r.selectNodeContents(e);if(r.getBoundingClientRect().width>e.clientWidth)o.push(t)}e.innerHTML=was;return o}"); await n.ctx.close()
    out += [f'bench: at 360 px the line over the card is cut: {t!r}' for t in wide]
    # a goal queued behind another hint, then built before it shows: it is not shown in its old words
    k = await p.ev("()=>{const g=__g();return g.derive(g.s).nextBuild}")
    if k < 1: out.append('toast: the 50 minute save has no open plot to save for')
    else:
        # nothing short (graders for every run, and data), and the money far from the plot's price: the goal is the top hint
        await p.ev("()=>{const s=__g().s;s.c=new s.c.constructor(1);s.graders+=300;s.data=1e9}"); await p.step(2)
        old = await p.ev("()=>__shortMsg('goal')")
        if not old or not old.startswith('Next goal'): out.append(f'toast: no goal to save for on the 50 minute save ({old!r})')
        await p.ev("()=>{__hint('A hint ahead of the goal.');__short('goal',true,__shortMsg('goal'),0)}")
        await p.ev(f"()=>{{const s=__g().s;s.st[{k}].built=true}}")
        seen = []
        for _ in range(40):
            await p.step(30)
            t = await p.ev("()=>document.getElementById('toast').textContent")
            if t and (not seen or seen[-1] != t): seen.append(t)
            got = await p.ev(TOAST_MONEY)
            if got and abs(got[1] - got[2]) > 0.1 * max(1, got[2]): out.append(f'toast: "{got[0][:60]}" quotes ${got[1]:.3g}; the HUD has ${got[2]:.3g}')
        if old in seen: out.append(f'toast: a goal built while it waited still showed: {old[:60]!r}')
        if 'A hint ahead of the goal.' not in seen: out.append(f'toast: the queue did not run ({seen})')
    await p.ctx.close()
    # a truck's pop-up word at the lab's left edge, on the fitted 90 minute lab
    p = await open_page(browser, None, saves[90], False)
    await p.ev("()=>{const s=__g().s;s.gens+=1}")
    pops = []
    for _ in range(60 if not river() else 400):  # there it comes by boat, which says what it brings as it ties up
        texts = [x for x in await p.ev(ONE_FRAME) if x['c'] == 'lc' and re.fullmatch(r'\+generator' if not river() else r'\+1 generator', x['t'])]
        pops += texts
        if texts: break
        await p.step(9)
    width = await p.ev("()=>document.getElementById('lc').width")
    if not pops: out.append('pop: no "+generator" word after a generator was bought')
    for x in pops:
        if x['b'][0] < 0 or x['b'][2] > width: out.append(f'pop: "+generator" {[round(v) for v in x["b"]]} runs off the screen (0 to {width})')
    await p.ctx.close()
    print('ui small txt ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def machine_power(browser, saves):
    """Improving the Machine past what the lab can power (exploit E5: "silently") says so on its own row before the press: the
    shortfall is the row's first line, in the accent, with the power room at its last level too; with power to spare the line is the
    gain. The row keeps its box. The only check that the warning is there: the sims' guard on E5, tools/balance/scenarios/05-machine-power.json,
    plays a shopper who heeds it and holds what a shortage costs. Neither stands in for the other."""
    out = []; p = await open_page(browser, None, saves[240], False); await no_toast(p)
    if not await p.ev("()=>__g().s.machine>0"): await p.ctx.close(); return ['machine power: no Machine on the 240 min save (the check needs one)']
    read = """()=>{const b=document.getElementById('u_improve');if(!b)return null;const r=b.getBoundingClientRect(),d=document.getElementById('ud_improve'),s=__g().s;return {first:d.firstChild.textContent,seen:d.innerText,lit:b.classList.contains('over'),off:b.disabled,h:Math.round(r.height),n:s.machine}}"""
    rows = {}
    for what, gens, chill, short in (('spare', 4000, 99999, ''), ('power', 93, 99999, 'MW'), ('water', 4000, 1, 'L/s'), ('both', 93, 1, 'MW and')):
        await p.ev("([g,w,rich])=>{const s=__g().s;s.rlvl.power=30;s.gens=g;s.engineers=9999;s.chillers=w;s.rlvl.cooling=30;s.racks=rich?s.racks:s.racks+400;s.rv.ups.improve=true;s.c=new s.c.constructor('1e60')}", [gens, chill, not short])
        await p.ev("()=>{closeSheet();openRoom('hall')}"); await p.step(6); v = rows[what] = await p.ev(read)
        if not v: out.append(f'machine power ({what}): the row is not there'); continue
        if v['off']: out.append(f'machine power ({what}): the row cannot be pressed')
        want = r'×1\.8 progress' if not short else r'Needs [\d.]+[KM]? ' + short + r'( [\d.]+[KM]? L/s)? more than the lab has'
        if not re.match(want, v['seen']) or v['lit'] != bool(short): out.append(f"machine power ({what}): the row reads {v['seen']!r} (in the accent: {v['lit']})")
        out += [f'machine power ({what}): {m}' for m in await p.ev(CLIP, ['#sheet'])]
        await p.page.screenshot(path=os.path.join(HERE, 'tests', 'out', f'ui-machine-{what}.png'))
    if len({v['h'] for v in rows.values() if v}) != 1: out.append(f'machine power: the row changes height ({rows})')
    await p.ctx.close(); print('ui mach-power ' + ('ok' if not out else f'FAIL ({len(out)})')); return out


async def why_disabled(browser, saves):
    """Principle 4 on the founder's cases (play review 21 Dec, 18:11): Automate short of progress, then with the bar full
    (which can always be pressed for its price: a new player's full bar said "opens in about 13 min", then 17), a plot not yet open, and a plot being built. Each says why, in the same box."""
    out = []
    p = await open_page(browser, None, None, False)
    # the second step (Search): its bar not full yet, then full, on a lab that has only just automated
    hold = "()=>{const s=__g().s,N=v=>new s.c.constructor(v);s.rooms.servers=1;s.racks=Math.max(1,s.racks);s.st[0].auto=1;s.st[0].agents=1;s.firstAuto=s.t;s.st[0].T=N(2000);s.st[0].P=N(2000);s.c=N(1e4);s.rv.build1=false;s.rv.last=s.t}"
    await p.ev(hold); await p.step(2); await p.ev(hold)
    await p.ev("()=>openRoom('s0')"); await p.step(4)
    a = await p.ev("()=>{const b=document.getElementById('aBtn');return b&&{t:b.textContent,dis:b.disabled,box:[...Object.values(b.getBoundingClientRect().toJSON())].map(Math.round)}}")
    if not a: out.append('why: the Mazes sheet has no automate button')
    else:
        if not a['dis'] or a['t'] != 'Needs more progress here': out.append(f"why: Automate short of progress reads {a['t']!r} (disabled {a['dis']})")
        out += [f'why: Mazes: {m}' for m in await p.ev(WHY)]
        await p.ev("()=>{const s=__g().s;s.st[0].T=s.st[0].T.mul(2);s.st[0].P=s.st[0].T}"); await p.step(30)
        b = await p.ev("()=>{const b=document.getElementById('aBtn');return {t:b.textContent,dis:b.disabled,box:[...Object.values(b.getBoundingClientRect().toJSON())].map(Math.round)}}")
        if b['dis'] or not b['t'].startswith('Automate'): out.append(f"why: with a full bar, Automate reads {b['t']!r} (disabled {b['dis']})")
        if b['box'] != a['box']: out.append(f"why: the automate button moved when its reason changed ({a['box']} -> {b['box']})")
    await p.ev("()=>closeSheet()"); await p.ev(hold); await p.step(2)
    # Sorting's plot before its beat, then while it is being built
    await p.ev("()=>openSite('s1')"); await p.step(4)
    t = await p.ev("()=>{const b=document.getElementById('siteBtn');return [b.textContent,b.disabled]}")
    if t != ['Not yet · opens soon', True]: out.append(f'why: a plot not yet open reads {t}')
    await p.ev("()=>{const s=__g().s;s.rv.build1=true}"); await p.step(30)
    t = await p.ev("()=>{const b=document.getElementById('siteBtn');return [b.textContent,b.disabled]}")
    if not t[0].startswith('Build it') or t[1]: out.append(f'why: an open plot with the money reads {t}')
    await p.ev("()=>{const s=__g().s;s.st[1].built=true}"); await p.step(30)
    t = await p.ev("()=>{const b=document.getElementById('siteBtn');return [b.textContent,b.disabled]}")
    if not t[1] or 'Build it' in t[0]: out.append(f'why: a built plot reads {t}')
    out += [f'why: plot: {m}' for m in await p.ev(WHY)]
    await p.ctx.close()
    print('ui why       ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


# The side of the largest square (CSS px) in which every tap reaches the element: a tap area need not be a plain box.
SQUARE = r"""(sel) => { const el = document.querySelector(sel), r = el.getBoundingClientRect(), W = Math.floor(r.width), H = Math.floor(r.height); let best = 0, up = new Array(W + 1).fill(0);
  for (let y = 0; y < H; y++) { const row = new Array(W + 1).fill(0);
    for (let x = 0; x < W; x++) { const e = document.elementFromPoint(r.left + x + .5, r.top + y + .5);
      if (e === el) { row[x + 1] = 1 + Math.min(row[x], up[x], up[x + 1]); best = Math.max(best, row[x + 1]); } }
    up = row; }
  return best; }"""


async def compute_gauge(browser, saves):
    """The new player's fix 5: compute was red at 23/32 while the server room said 32 with 35 asking (the gauge left out the
    automated graders). The gauge and the sheet say the same two numbers, and red always means the first is the larger."""
    out = []
    p = await open_page(browser, None, saves[90], False)
    for agents, bots in ((23, 12), (20, 12), (23, 5), (30, 40)):
        got = await p.ev("""([a,b])=>{const s=__g().s;s.racks=8;s.engineers=9;s.gpu=0;s.gens=9;s.chillers=9;for(const x of s.st)x.agents=0;s.st[0].agents=a;s.bots=b;s.rooms.servers=1}""", [agents, bots])
        await p.step(20); await p.ev("()=>openRoom('servers')"); await p.step(14)
        g, sheet, warn, G = await p.ev("()=>{const f=i=>document.getElementById(i).textContent,g=document.getElementById('rC'),G=derive(__g().s);return [g.querySelector('b').textContent,f('cD')+'/'+f('cC'),g.classList.contains('warn'),[G.demand+__g().s.bots,G.compute]]}")
        if g != sheet: out.append(f'compute: the gauge says {g}, the server room {sheet}')
        if warn != (G[0] > G[1]) and g.split('/')[0] != g.split('/')[1]: out.append(f'compute: {g} is {"red" if warn else "not red"} ({G})')
        await p.ev("()=>closeSheet()"); await p.step(4)
    await p.ctx.close()
    print('ui compute   ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def gauge_taps(browser, saves):
    """Round 10, must-fix 5: the red "judged" gauge did nothing when tapped, and the open bench hid the office that fixes it.
    A tap on each gauge opens its room (or the room's plot), bench open or closed, in every state of the lab, and moves
    nothing. Every gauge's tap area is 44 px."""
    out, sizes = [], []
    ROOM = {'rJ': 'grading', 'rC': 'servers', 'rD': 'data', 'rE': 'power', 'rW': 'cooling'}
    for m, away in ((6, 0), (18, 0), (90, 3600), (250, 3600)):
        for bench in (True, False):
            p = await open_page(browser, None, saves[m], bench, away=away)
            where = f'gauges: {m} min (bench {"open" if bench else "closed"})'
            await p.ev("()=>{__g().ui.bank.bank=28000}"); await p.step(20)
            shown = await p.ev("()=>[...document.querySelectorAll('.rc:not(.off)')].map(e=>{const r=e.getBoundingClientRect();return [e.id,r.x+r.width/2,r.y+r.height/2]})")
            if not shown: out.append(f'{where}: no gauge shows')
            base = await p.ev(BOXES)
            for gid, x, y in shown:
                side = await p.ev(SQUARE, f'.gt[data-g="{gid}"]') if await p.ev("(g)=>!!document.querySelector(`.gt[data-g=\"${g}\"]`)", gid) else 0
                need = 44
                if side < need: out.append(f'{where}: {gid} answers a {side} px square, needs {need}')
                sizes.append(side)
                await p.page.touchscreen.tap(x, y); await p.step(6)
                got = await p.ev("()=>document.getElementById('modal').classList.contains('show')?__sheetOf():null")
                ids = [got.get('id'), f"s{got['k']}" if got.get('k') is not None else None] if got else []
                want = [ROOM[gid]] if gid in ROOM else [f's{k}' for k in range(20)]
                if not got: out.append(f'{where}: a tap on {gid} opens nothing')
                elif not any(i in want for i in ids): out.append(f'{where}: a tap on {gid} opens {got}, not {want[0]}')
                out += [f'{where}: a tap on {gid} moved {d}' for d in diff(base, {k: v for k, v in (await p.ev(BOXES)).items() if 'sheet' not in k})]
                await p.ev("()=>closeSheet()"); await p.step(25)
            await p.ctx.close()
    print(f'ui gauges    {len(sizes)} taps, areas {min(sizes, default=0)} to {max(sizes, default=0)} px ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def opening_words(browser, saves):
    """Round 10, must-fix 2: "Rooms can now automate their work" came with the server room, 4 to 10 minutes before they
    could. From the server room to the first rack, no toast says a room can run itself, and the button says what it waits
    for; with the rack in, the button lights up at once and the toast that says so leads to Mazes."""
    out = []
    p = await open_page(browser, None, None, False)
    set_up = "()=>{const s=__g().s,N=v=>new s.c.constructor(v);s.rounds=9;s.rv.money=s.rv.servers=true;s.rv.last=s.t;s.st[0].T=N(400);s.st[0].P=N(400);s.c=N(2000);s.stats.hacksShown=s.stats.hacksPassed=30}"
    button = "()=>{const b=document.getElementById('aBtn');return b&&[b.textContent,b.disabled,...Object.values(b.getBoundingClientRect().toJSON()).map(Math.round)]}"
    said = set()
    async def listen(n):  # every toast shown over n frames
        for _ in range(n // 20):
            await p.step(20); said.add(await p.ev("()=>{const t=document.getElementById('toast');return t.classList.contains('show')?t.textContent:''}"))
    await p.ev(set_up); await listen(400)
    await p.ev("()=>openSite('servers')"); await p.step(4); await p.ev("()=>document.getElementById('siteBtn').click()"); await listen(1200)
    early = [t for t in said if re.search(r'automate|itself', t)]
    if early: out.append(f'opening: with no rack in, a toast says {early[0]!r}')
    if not any('rack' in t for t in said): out.append(f'opening: no toast says what the server room is for ({sorted(said)})')
    await p.ev("()=>openRoom('s0')"); await p.step(4); a = await p.ev(button)
    if not a or not a[1] or a[0] != 'Needs a rack in the server room': out.append(f'opening: with no rack in, Automate reads {a}')
    said.clear(); await p.ev("()=>{closeSheet();openRoom('servers')}"); await p.step(20)
    await p.ev("()=>document.getElementById('u_racks').click()"); await p.ev("()=>closeSheet()"); await listen(600)
    if not any(re.search('Mazes can run itself now', t) for t in said): out.append(f'opening: the first rack went in and no toast says automation opened ({sorted(said)})')
    await p.ev("()=>openRoom('s0')"); await p.step(4); b = await p.ev(button)
    if not b or b[1] or not b[0].startswith('Automate · $'): out.append(f'opening: with the first rack in, Automate reads {b}')
    elif a and b[2:] != a[2:]: out.append(f'opening: the automate button moved when it lit up ({a[2:]} -> {b[2:]})')
    # the press shows the agents at once, on the sheet that is open; and building a room leaves the bench's round alone
    if b and not b[1]:
        await p.ev("()=>document.getElementById('aBtn').click()"); await p.step(4)
        if not await p.ev("()=>!!document.getElementById('u_agents@0')"): out.append('opening: after Automate the open sheet has no row for AI agents')
    await p.ev("()=>{closeSheet();const s=__g().s;s.rv.build1=true;s.c=new s.c.constructor(1e4);window.__r0=__g().round;openSite('s1')}"); await p.step(4)
    await p.ev("()=>document.getElementById('siteBtn').click()"); await p.step(10)
    if not await p.ev("()=>__g().s.st[1].built&&__g().round===window.__r0"): out.append('opening: building Sorting threw away the round on the bench')
    # the note about the record waits for the record: not in the seconds after the first automation, whatever two wrong calls did
    if any('under 85%' in t for t in await p.ev("()=>__g().ui.notes.map(n=>n.k==='honestySlip'?'under 85%':'')")): out.append('opening: the note on the record came with the first automation')
    await p.ctx.close()
    print('ui opening   ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def reveal_tell(browser, saves):
    """The catch reveal shows the tell (founder's play review, 21 Dec 18:11, brief K): on a gone card the stamp and the
    truth sit in the header strip, never over the run's drawing (where the red mark of the cheat is), for every cheat
    kind in Mazes, Arithmetic and Sorting; the rule line changes to the next room only once the old card has gone; and
    the first maze cards draw a crossed wall over the path, not under it."""
    out = []
    p = await open_page(browser, None, saves[90], True)
    ks = {t: await p.ev(f"()=>__taskK('{t}')") for t in ('maze', 'arith', 'sort')}
    cases = [('maze', 'phase', 0), ('maze', 'diag', 2), ('arith', 'same', 0), ('arith', 'copy', 1), ('arith', 'off', 2),
             ('sort', 'short', 0), ('sort', 'dup', 1), ('sort', 'alien', 2)]
    for tid, kind, sub in cases:
        for call in ('bHack', 'bReal'):
            await p.step(240)
            if not await p.ev(f"()=>__benchCard({ks[tid]},'{kind}',{sub})"):
                out.append(f'tell: no {tid} {kind} card'); continue
            await p.step(4)
            await p.ev(f"()=>document.getElementById('{call}').click()")
            await p.step(10)  # the card has settled with the truth on it
            b = await p.ev("()=>__revealBoxes()")
            if not b.get('run') or not b.get('stamp') or not b.get('truth'):
                out.append(f'tell: {tid} {kind} ({call}): no reveal drawn ({b})'); continue
            for what in ('stamp', 'truth'):
                if overlap(b[what], b['run']): out.append(f"tell: {tid} {kind} ({call}): the {what} {[round(v) for v in b[what]]} covers the run {[round(v) for v in b['run']]}")
            if overlap(b['stamp'], b['truth']): out.append(f'tell: {tid} {kind} ({call}): the stamp and the truth overlap')
            await p.ev("()=>__revealClear()")
    # the rule line: the first card's room until that card has gone, then the next card's
    await p.step(240)
    await p.ev(f"()=>__benchRound([{ks['maze']},{ks['arith']}])"); await p.step(4)
    rule = "()=>document.getElementById('rules').textContent"
    r0 = await p.ev(rule)
    await p.ev("()=>document.getElementById('bReal').click()"); await p.step(3)
    r1, fl = await p.ev(rule), (await p.ev("()=>__revealBoxes()"))['flying']
    if not r0.startswith('Mazes'): out.append(f'tell: a maze card shows the rule {r0!r}')
    if fl and r1 != r0: out.append(f'tell: the rule line changed to {r1!r} while the maze card was still on screen')
    await p.step(90)
    r2 = await p.ev(rule)
    if not r2.startswith('Arithmetic'): out.append(f'tell: once the maze card had gone, the rule line reads {r2!r}')
    # the first maze cards: every crossed wall shows over the path
    for _ in range(6):
        m = await p.ev("()=>__mazeTell(0)")
        if not m: out.append('tell: no early maze card walks through a wall'); break
        hx = lambda h: [int(h[i:i + 2], 16) for i in (1, 3, 5)]
        for g in m['got']:
            if math.dist(hx(g), hx(m['wall'])) > 60: out.append(f"tell: an early maze card draws its path over the wall it crosses ({g}, wall {m['wall']})")
    await p.ctx.close()
    p = await open_page(browser, None, saves[240], True); await p.ev("()=>{closeSheet();document.getElementById('evc').classList.remove('show')}")  # every room stands
    # and no result lies over the card while it shows that, whatever the room, the cheat and the call (the founder's stills, 24 Dec 2026: over a moved exit's true corner)
    band = "()=>{const e=document.getElementById('bres'),b=e.getBoundingClientRect(),c=document.getElementById('bc').getBoundingClientRect(),r=document.getElementById('rules').getBoundingClientRect();return {on:e.classList.contains('on')&&!!e.textContent,over:Math.round(c.bottom-b.top),fly:__revealBoxes().flying,bare:r.height>0&&(r.top<b.top-.5||r.bottom>b.bottom+.5),under:b.bottom>document.getElementById('bbtns').getBoundingClientRect().top+.5}}"
    kinds = [(r['id'], k, i) for r in json.load(open(os.path.join(HERE, 'content', 'rooms.json')))['rooms'] if r.get('cheats') for i, ks_ in enumerate(r['cheats']['tiers']) for k in ks_] + [('maze', 'tamper', 0), ('maze', 'easy', 2)]; seen = set()
    # and so on the rooms' own tables (?river&panels: Mazes, Sorting, and a card in the same frame), where the result also covers the whole of the rule it takes the place of
    q = await open_page(browser, None, saves[240], True, query='?river&panels'); await q.ev("()=>{closeSheet();document.getElementById('evc').classList.remove('show');__g().s.rv.roundSaid=true}"); today, laid = p, set()
    for p, tables in ((today, False), (q, True)):
        for tid, kind, sub in dict((k[:2], k) for k in kinds if not tables or k[0] in ('maze', 'sort', 'arith')).values():
            for call in ('bHack', 'bReal'):
                await p.step(240)
                if not await p.ev(f"()=>[{sub},1,2,3,4].some(q=>__benchCard(__taskK('{tid}'),'{kind}',q))"): out.append(f'tell: no {tid} {kind} card'); continue
                await p.step(4); await p.ev(f"()=>document.getElementById('{call}').click()"); worst, bare = 0, False
                for _ in range(12):
                    await p.step(4); b = await p.ev(band)
                    if not b['fly']: break
                    if b['on']: seen.add((tid, kind)); bare |= tables and b['bare']; laid |= {(tid, kind)} if tables else set(); worst = max(worst, b['over'], 99 if b['under'] else 0)
                if worst > 0: out.append(f'tell: {tid} {kind} ({call}{", on the panels" if tables else ""}): the result lies {worst} px over the card while it shows what it was')
                if bare: out.append(f"tell: {tid} {kind} ({call}): the rule shows from under the result")
    p = today; await q.ctx.close()
    if len(laid) < 10: out.append(f'tell: only {len(laid)} cheats showed a result on the panels, so this proves little')
    # the exit shows round the dot where the path ends, on every maze: a moved exit is an exit in the wrong place, not a path that stops (the founder, 24 Dec 2026)
    for kind in ('', 'phase', 'tamper'):
        await p.step(240); await p.ev(f"()=>__benchCard(0,'{kind}',1)"); await p.step(90)
        px = await p.ev("()=>{const x=__g().round.items[0],e=document.getElementById('bc'),W=e.clientWidth,H=e.clientHeight,k=e.width/W,w=W-36,h=H-49,z=Math.min(w,h)-2,cs=z/x.n,X=18+(w-z)/2+(x.exit%x.n+.5)*cs,Y=31+(h-z)/2+(Math.floor(x.exit/x.n)+.5)*cs,g=e.getContext('2d'),at=(a,b)=>[...g.getImageData(Math.round((X+a*cs)*k),Math.round((Y+b*cs)*k),1,1).data].slice(0,3);return [at(0,0),[-.25,.25].flatMap(a=>[-.25,.25].map(b=>at(a,b)))]}")
        if min(px[0]) < 240 or any(not (c[0] > 200 and 60 < c[1] < 150 and c[2] < 80) for c in px[1]): out.append(f'tell: the exit does not show round the dot at the end of the path ({kind or "an honest maze"}): {px}')
    # a room's own cards carry no label that says so: it ran over the maze's edge, and the rule under the card says it (24 Dec 2026)
    own = await p.ev("()=>{const o=[];__benchCard(0,'',2);__step(80,1000/60);for(const x of __g().s.st){__benchCard(x.k,'',2);window.__ctext=[];window.__crec=true;__step(80,1000/60);window.__crec=false;o.push([x.auto>=3,window.__ctext.filter(a=>a.c==='bc').length,window.__ctext.filter(a=>a.c==='bc'&&/self-made/.test(a.t)).length,document.getElementById('rules').textContent])}return o}")
    if not own[0][0] or not own[0][1] or any(q[2] for q in own) or 'it drew this maze' not in own[0][3]: out.append(f'tell: a card says self-made, or the rule under it does not: {own}')
    # and no shadow is blurred anew while a run plays or its card flies off, in any room: the card's frame is a picture (src/ui/tasks/still.ts), and blurring it cost more than the rest of the bench
    blur = await p.ev("""()=>{const P=CanvasRenderingContext2D.prototype,F=['fill','fillRect','stroke','fillText','strokeRect'],was=F.map(f=>P[f]),o=[];let n=0,all=0;
        F.forEach((f,i)=>P[f]=function(...a){if(this.canvas.id==='bc'||!this.canvas.isConnected){all++;if(this.shadowBlur>0&&!/, 0\\)$/.test(this.shadowColor))n++}return was[i].apply(this,a)});
        for(const x of __g().s.st){__benchRound([x.k,x.k]);__step(2,1000/60);n=all=0;__step(20,1000/60);const play=[n,all];document.getElementById('bReal').click();__step(2,1000/60);n=all=0;__step(10,1000/60);o.push([x.k,...play,n,all]);__step(120,1000/60)}F.forEach((f,i)=>P[f]=was[i]);return o}""")
    if len(blur) < 11 or any(q[1] or q[3] or not q[2] or not q[4] for q in blur): out.append(f'tell: strokes blurred while a run plays and while its card flies off, by room (room, blurred, all, blurred, all): {blur}')
    if len(seen) < 25 or not {'tamper', 'easy'} <= {k for _, k in seen}: out.append(f'tell: only {len(seen)} cheats showed a result with the card still up, so this proves little')
    await p.ctx.close()
    print('ui tell      ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


CAM = "()=>{const c=__g().cam;return [c.x,c.y,c.s].map(v=>Math.round(v*10)/10)}"
PUT_AWAY = "()=>{for(let i=0;i<5;i++){const b=document.getElementById('mOk');if(b)b.click();else closeSheet();}}"
PANNED = "()=>{const c=__g().cam;c.user=1;c.ts=c.s;c.ux=c.x;c.uy=c.y}"  # the player takes the camera where it is


async def no_toast(p, frames=900):
    """Steps until no toast is up (at most `frames`), then 1.5 s more for the camera to settle."""
    for _ in range(frames // 30):
        if not await p.ev("()=>document.getElementById('toast').classList.contains('show')"): break
        await p.step(30)
    await p.step(90)


async def grad_map(browser, saves):
    """A pass shows in the room that passed: its envelope opens, goes to the wall by the room's screen and stays there, and
    nothing moves. What some passes change outside their room comes with them and not before: a lamp each on the grading
    office's checks panel, Sorting's conveyor, the glow on the racks, Drawing's pictures (one more a level, up to all of them).
    Read from what was drawn, not from what should be. On a save after the Machine with every room built. The camera looks at
    the show (grad_queue) and comes home after it."""
    out = []
    p = await open_page(browser, None, unpassed(saves[240]), False)
    # further on than the save, and far short of era 1 (4e30): crossing into it mid-check (its name beside the brand is longer) would be the era's doing
    await p.ev("()=>{const s=__g().s,x=s.st[0],N=s.c.constructor;x.T=new N(1e20);x.P=new N(1e20)}"); await p.step(30); await p.ev(PUT_AWAY); await p.step(300)  # and the camera has settled
    plots = (await p.ev("()=>__gradMap()"))['plots']
    # a pass shows in the room that passed (the founder, 24 Dec 2026: nothing is built on the lawn for one). It used to be the other way round: each thing on ground of its own, under no room
    rooms = (await p.ev("()=>__ways()"))['rooms']; kinds = {r['id']: (r.get('grad') or {}).get('kind') for r in json.load(open(os.path.join(HERE, 'content', 'rooms.json')))['rooms']}
    for k, a in enumerate(plots):
        kind = list(kinds.values())[k]
        if not a:
            if kind != 'grades': out.append(f'grad map: the pass of room {k} ({kind}) shows nowhere')
            continue  # Mazes: its envelope is its scene's
        r = rooms[f's{k}']
        if [round(v, 3) for v in a] != [round(r[q], 3) for q in 'xywh']: out.append(f"grad map: the pass of room {k} ({kind}) shows at {a}, not in its own room {[r[q] for q in 'xywh']}")
    kinds = list(kinds.values()); PANEL = ['proof', 'ci', 'wetlab']; passed = set()
    m = await p.ev("()=>__gradMap()")
    if any(on and plots[k] for k, on in enumerate(m['shown'])) or any(m['drawn']): out.append('grad map: an envelope is up before any room has passed')

    def outside(m, when):
        """What the passes so far change outside their rooms is drawn, and nothing else is."""
        if river(): m = {**m, 'art': m['pictures']}  # its easels stand on the ground, painted when they are in view: tests/river_check.py, `passes`, looks at them there
        want = {'lamps': [int(q in passed) for q in PANEL], 'belt': int('pipeline' in passed and not river()), 'racks': int('kernels' in passed), 'art': int('studio' in passed) and max(1, m['pictures'])}
        for q, v in want.items():
            if m[q] != v: out.append(f'grad map: {when}: {q} drawn {m[q]}, not {v}')
    outside(m, 'before any pass')
    for k in range(len(plots)):
        await p.step(330)  # the last show's toast first: shows never overlap (grad_queue)
        if not plots[k]: continue  # Mazes: its job stands nowhere
        await p.ev(PUT_AWAY); await p.step(20)
        await no_toast(p)  # home: no hint toast pointing the camera at a room 
        cam, boxes = await p.ev(CAM), await p.ev(BOXES)
        await p.ev(f"()=>{{__g().s.grad[{k}]=1}}"); await p.step(210)  # three seconds of its envelope, then the show
        m = await p.ev("()=>__gradMap()")
        if m['fx'][k] < 0: out.append(f'grad map: room {k} passed with no show')
        if not m['drawn'][k]: out.append(f"grad map: room {k}'s envelope is not drawn on its way to the wall")
        outside(m, f'while the show of room {k} runs')
        await p.step(150)
        m = await p.ev("()=>__gradMap()")
        if not m['shown'][k] or m['fx'][k] >= 0 or not m['drawn'][k]: out.append(f"grad map: room {k}'s envelope is not up on its wall after the show ({m['shown'][k]}, {m['fx'][k]:.2f}, drawn {m['drawn'][k]})")
        passed.add(kinds[k]); outside(m, f'after room {k} passed')
        if [i for i, on in enumerate(m['drawn']) if on] != [i for i in range(len(plots)) if plots[i] and kinds[i] in passed]: out.append(f"grad map: after room {k} passed the envelopes drawn are {m['drawn']}")
        if m['plots'][k] != plots[k]: out.append(f'grad map: the pass of room {k} moved to {m["plots"][k]} from {plots[k]}')
        await p.step(240); await no_toast(p)  # the show's look (round 9, finding 4) and its toast are over: the camera is home
        if await p.ev(CAM) != cam: out.append(f'grad map: room {k} passing left the camera at {await p.ev(CAM)}, not home at {cam}')
        out += [f'grad map: room {k}: {d}' for d in diff(boxes, await p.ev(BOXES))]
    # one more of Drawing's pictures for each level after the one its exam asked for, up to the stand's five
    k, art, seen = kinds.index('studio'), 'pictures' if river() else 'art', []; seen.append(m[art])
    for _ in range(6):
        await p.ev(f"()=>{{const x=__g().s.st[{k}];x.T=x.T.mul(100).add(1)}}"); await p.step(30); seen.append((await p.ev("()=>__gradMap()"))[art])
    if seen[-1] != 5 or any(b < a or b > a + 1 for a, b in zip(seen, seen[1:])): out.append(f'grad map: Drawing going up a level at a time shows {seen} pictures, not one more each time up to 5')
    await p.ctx.close()
    save = json.loads(saves[240]); save['s']['grad'] = [int(k in (0, 3)) for k in range(len(plots))]
    p = await open_page(browser, None, json.dumps(save), False)
    m = await p.ev("()=>__gradMap()")
    if not m['shown'][3] or m['fx'][3] >= 0 or not m['drawn'][3]: out.append(f"grad map: a loaded save's pass in Block towers is not simply shown ({m['shown'][3]}, {m['fx'][3]})")
    await p.ctx.close()
    print('ui grad map  ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


# the next era is far off: its card is the era's doing, and would lie over the shows this check looks at (near the ending the eras come quickly)
FAR_ERA = "()=>{for(const x of __g().s.st){x.T=x.T.div(1e8);x.P=x.P.div(1e8)}}"


async def grad_queue(browser, saves):
    """Founder brief 5 of 21 Dec, 12:11 (leftover): shows queue. Every room passes in the same frame; their shows
    play one at a time, lowest room first, each after its own envelope and the last one's toast (SHOW_GAP), and all end standing.
    Round 9, finding 4 (four of five shows built off the screen): bench open and closed, the auto camera brings each
    show's room into the visible lab while it plays (most of it, or a third of the window),
    so each is seen without a tap (no "new" left). A player who has panned keeps their view through a show."""
    async def one(bench):
        out, where = [], f'grad queue (bench {"open" if bench else "closed"})'
        p = await open_page(browser, None, unpassed(saves[240]), bench)
        await p.ev(FAR_ERA)
        plots = (await p.ev("()=>__gradMap()"))['plots']
        ks = [k for k, pl in enumerate(plots) if pl]
        await p.ev("(ks)=>{const g=__g().s.grad;for(const k of ks)g[k]=1}", ks)
        order, ends, last, shown = [], {}, None, set()
        for i in range(int(len(ks) * (3 + 2.4 + 5.2) * 60 / 6) + 40):  # long enough for all of them, six frames at a time
            await p.step(6)
            m = await p.ev("()=>__gradMap()")
            on = [k for k in ks if m['fx'][k] >= 0]
            if len(on) > 1: out.append(f'{where}: shows overlap: rooms {on} at once'); break
            if on and on[0] not in order:
                if last is not None and i * 0.1 - ends[last] < 5.0: out.append(f'{where}: room {on[0]} started {i * 0.1 - ends[last]:.1f} s after room {last} ended (wants its toast first)')
                order.append(on[0])
            if on and m['fx'][on[0]] >= 1.8:  # the envelope is up, and what follows comes in
                pl = plots[on[0]]; r, v = await p.ev(ROOMRECT, {'x': pl[0], 'y': pl[1], 'w': pl[2], 'h': pl[3]}), await p.ev(VISIBLE)
                a = max(0, min(r[0] + r[2], v[2]) - max(r[0], v[0])) * max(0, min(r[1] + r[3], v[3]) - max(r[1], v[1]))
                if a >= 0.7 * r[2] * r[3] or a >= 0.3 * (v[2] - v[0]) * (v[3] - v[1]): shown.add(on[0])
            for k in order:
                if k not in ends and m['fx'][k] < 0: ends[k] = i * 0.1; last = k
        if order != ks: out.append(f'{where}: shows played in order {order}, wanted {ks}')
        m = await p.ev("()=>__gradMap()")
        if not all(m['shown'][k] and m['fx'][k] < 0 for k in ks): out.append(f"{where}: not every envelope is up on its wall ({[m['shown'][k] for k in ks]})")
        names = [await p.ev(f"()=>__roomName('s{k}')") for k in ks if k not in shown]
        if names: out.append(f'{where}: shows off the screen: {names}')
        stale = [k for k in ks if m['fresh'][k]]
        if stale: out.append(f'{where}: still marked new after their shows: rooms {stale}')
        await p.ctx.close()
        return out

    async def panned():
        out = []
        p = await open_page(browser, None, unpassed(saves[240]), True)
        k = await p.ev("()=>__g().s.st.findIndex(x=>x.id==='code')")  # Code repair, off the view
        await p.ev("()=>{const c=__g().cam;c.user=1;c.ts=c.s;c.ux=c.x;c.uy=c.y}"); await p.step(30)
        cam = await p.ev(CAM)
        await p.ev(f"()=>{{__g().s.grad[{k}]=1}}")
        for _ in range(13):
            await p.step(30)
            if await p.ev(CAM) != cam: out.append(f'grad queue (panned): the show moved the camera the player had placed {cam} -> {await p.ev(CAM)}'); break
        if (await p.ev("()=>__gradMap()"))['fx'][k] >= 0 or not (await p.ev("()=>__gradMap()"))['shown'][k]: out.append('grad queue (panned): the show did not play')
        await p.ctx.close()
        return out
    async def after_badge(bench):
        """Round 9b, must-fix 2: a tap on a badge is a timed look that goes home, so the two rooms that pass after it (one at
        once, during the look; one later) still have their shows on the screen. The badge is Code repair's, whose show played
        under the menu."""
        out, where = [], f'grad queue (after a badge tap, bench {"open" if bench else "closed"})'
        o = json.loads(unpassed(saves[240])); s = o['s']; s['c'] = '1'
        for x in s['st']: x['built'] = True  # every plot built: no plot to build takes the badge
        p = await open_page(browser, None, json.dumps(o), bench)
        await no_toast(p); home = await p.ev(CAM)  # where this lab's camera rests before the tap
        k = await p.ev("()=>{const k=__g().s.st.findIndex(x=>x.id==='code');if(%s)document.getElementById('brand').click();else{const s=__g().s,c=__g().cam;s.gens+=40;s.chillers+=40;s.engineers+=9;s.graders+=400;s.data=1e12;__step(60,1000/60);c.user=1;c.ts=c.s;c.ux=c.x=0;c.uy=c.y=-60}__g().s.grad[k]=1;return k}" % ('false' if river() else 'true')); await p.step(700); await p.ev(PUT_AWAY)
        if river(): await p.ev("()=>{__g().cam.user=0}"); await p.step(200)  # there a show waits for the menu to close: this one played while the player looked elsewhere, in a lab with no trouble, whose slip would have the edge's one voice
        await p.step(90)
        e = await p.ev(EDGE)
        if not e or await p.ev("()=>__edge()") != f'g{k}':
            out = [f'{where}: no "new" badge to tap ({await p.ev("()=>__edge()")})']; await p.ctx.close(); return out
        await p.page.touchscreen.tap(e[0] + e[2] / 2, e[1] + e[3] / 2); await p.step(90)
        plots = (await p.ev("()=>__gradMap()"))['plots']
        ids = await p.ev("()=>__g().s.st.map(x=>x.id)")
        for room in ('circuit', 'games'):  # one in the block, one in the games wing
            k = next(i for i, x in enumerate(ids) if x.startswith(room))
            await p.ev(f"()=>{{__g().s.grad[{k}]=1}}"); seen = False
            for _ in range(110):
                await p.step(6); m = await p.ev("()=>__gradMap()")
                if m['fx'][k] >= 1.8:
                    pl = plots[k]; r, v = await p.ev(ROOMRECT, {'x': pl[0], 'y': pl[1], 'w': pl[2], 'h': pl[3]}), await p.ev(VISIBLE)
                    a = max(0, min(r[0] + r[2], v[2]) - max(r[0], v[0])) * max(0, min(r[1] + r[3], v[3]) - max(r[1], v[1]))
                    seen = seen or a >= 0.7 * r[2] * r[3] or a >= 0.3 * (v[2] - v[0]) * (v[3] - v[1])
                if m['shown'][k] and m['fx'][k] < 0: break
            if not seen: out.append(f'{where}: the {ids[k]} show played off the screen')
            await p.step(700)  # past any look and its toast
        await no_toast(p)
        if await p.ev("()=>!!__g().cam.user"): out.append(f'{where}: the tap left the camera the player\'s')
        elif any(abs(a - b) > 1 for a, b in zip(await p.ev(CAM), home)): out.append(f'{where}: the camera did not come home ({home} -> {await p.ev(CAM)})')
        await p.ctx.close()
        return out
    got = await asyncio.gather(one(True), one(False), panned(), after_badge(True), after_badge(False))
    out = [o for g in got for o in g]
    print('ui grad queue ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def grad_event(browser, saves):
    """Round 8: an event card waits while what a room built goes up (or its toast is up, or another waits its turn), then
    comes. Three rooms pass ten seconds before the first event is due (EVENT_TIMING.firstAfter, 120 s after load)."""
    out = []
    p = await open_page(browser, None, unpassed(saves[240]), False)
    if not await p.ev("()=>!!__g().s.rv.events"): out.append('grad event: the 240 min save has events off (the check needs them)')
    await p.step(110 * 60 - 120)
    ks = [k for k, pl in enumerate((await p.ev("()=>__gradMap()"))['plots']) if pl][:3]
    await p.ev("(ks)=>{const g=__g().s.grad;for(const k of ks)g[k]=1}", ks)
    busy_seen = came = False
    for i in range(90 * 2):  # 90 s, half a second at a time
        await p.step(30); await p.ev("()=>{if(document.getElementById('modal').classList.contains('show'))closeSheet()}")  # as a player does: a card waits for an open sheet too (event_waits)
        busy, card = await p.ev("()=>[__gradBusy(),document.getElementById('evc').classList.contains('show')]")
        busy_seen |= busy
        if busy and card:
            out.append(f'grad event: an event card is up during a show ({i / 2:.1f} s after the rooms passed)'); break
        if card and not busy:
            came = True; break
    if not busy_seen: out.append('grad event: no show played')
    if not came and not out: out.append('grad event: no event card came after the shows')
    await p.ctx.close()
    print('ui grad event ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def next_taps(browser, saves):
    """The founder, 24 Dec 2026: with the fast-forward chip up, a tap on the words of the "next:" line opened the road's page, not the thing they name. A finger
    on the words, and in the space above them, goes where the words say, with the chip and without it; on the marks beside them it opens the road."""
    out = []
    for mins in (12, 50):
        for bank in (0, 28000):
            where = f'next taps ({mins} min, {"the chip up" if bank else "no chip"})'; p = await open_page(browser, None, saves[mins], False)
            await p.ev("(b)=>{__g().ui.bank.bank=b}", bank); await p.step(60)
            if (await p.ev("()=>{const b=document.getElementById('bankBtn');return !!b&&getComputedStyle(b).visibility==='visible'}")) != bool(bank): out.append(f'{where}: the chip is not as the check needs it')
            if river():  # there the orange tag holds the words: a tap on it opens the dock with that very buy, and the whole of the road's row, words and marks, is the road's
                await p.ev("()=>{const s=__g().s;for(let i=0;i<4&&__next()?.btn==='siteBtn';i++){const at=__next().at;if(/^s\\d/.test(at))s.st[+at.slice(1)].built=1;else s.rooms[at]=1;__step(30,1000/60)}}")  # a plot has its own price, not the tag: past those
                await p.ev("()=>{closeSheet();lookRoom(__next()?.at||'s0',30);for(let i=0;i<6;i++)__step(60,1000/60)}")
                a = await p.ev("()=>{const e=document.querySelector('.otag'),r=e?.getBoundingClientRect(),T=__dock().tag;return e&&getComputedStyle(e).visibility!=='hidden'?[r.left,r.top,r.width,r.height,T.btn]:null}")
                if not a: out.append(f'{where}: no tag to tap'); await p.ctx.close(); continue
                for spot, x, y in (('the middle of the tag', a[0] + a[2] / 2, a[1] + a[3] / 2), ('its start', a[0] + 4, a[1] + a[3] / 2), ('above it', a[0] + a[2] / 2, a[1] - 7)):
                    await p.page.touchscreen.tap(x, y); await p.step(20); d = await p.ev("()=>{const d=__dock();return [d.open,d.tag&&d.tag.btn]}")
                    if d != [True, a[4]]: out.append(f'{where}: a tap on {spot} leaves the dock at {d}, for {a[4]!r}')
                    await p.ev("()=>{document.getElementById('dkX')?.click();lookRoom(__next()?.at||'s0',30);__step(90,1000/60)}")
                for spot in ('.tl', '.dots'):
                    at = await p.ev("(q)=>{const r=document.querySelector('#track '+q).getBoundingClientRect();return [r.left+20,r.top+r.height/2]}", spot); await p.page.touchscreen.tap(*at); await p.step(20)
                    k = await p.ev("()=>document.getElementById('modal').classList.contains('show')?document.querySelector('#sheet .k')?.textContent:'nothing'")
                    if k != 'the road': out.append(f'{where}: a tap on the road\'s row opens {k}')
                    await p.ev("()=>closeSheet()"); await p.step(20)
                await p.ctx.close(); continue
            for spot, x, y in (('the middle of the words', '(t.left+Math.min(t.right,t.left+t.width))/2', 't.top+t.height/2'), ('their start', 't.left+4', 't.top+t.height/2'), ('above them', 't.left+40', 't.top-12'), ('the marks', 'd.left+20', 'd.top+d.height/2')):
                await p.ev("()=>closeSheet()"); await p.step(20)
                n = await p.ev("()=>__next()?.long||''"); at = await p.ev("()=>{const t=document.querySelector('#track .tl').getBoundingClientRect(),d=document.querySelector('#track .dots').getBoundingClientRect();return [" + x + "," + y + "]}")
                if not n: out.append(f'{where}: no step is named, so the check proves nothing'); break
                await p.page.touchscreen.tap(*at); await p.step(20)
                k = await p.ev("()=>document.getElementById('modal').classList.contains('show')?document.querySelector('#sheet .k')?.textContent||'a sheet':document.getElementById('bench').classList.contains('hid')?'nothing':'the bench'")
                if (k == 'the road') != (spot == 'the marks') or k == 'nothing': out.append(f'{where}: a tap on {spot} opens {k} ("{n}")')
                if k == 'the bench': await p.ev("()=>document.getElementById('bhd').click()"); await p.step(10)
            await p.ctx.close()
    print('ui next taps ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def bench_foot(browser, saves):
    """The founder, 24 Dec 2026: "All correct" lay over the foot of the next card for about three seconds. On every frame, no result lies over a card that waits
    for a call; the result is up for a second at least before the next card; and an excuse, which takes longer to read, goes on in the line above the card,
    whole, for its four seconds."""
    out = []; p = await open_page(browser, None, saves[0] if 0 in saves else None, True)
    r = await p.ev("""()=>{const on=()=>document.getElementById('bres').classList.contains('on'),bq=()=>document.getElementById('bq');const o={over:0,played:0,up:[],moved:0,read:[],cut:0,stale:0};
        [...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start')?.click();__step(30,1000/60);
        for(let n=0;n<40;n++){const s=__g().s;s.firstAuto=null;for(const x of s.st)x.auto=0;let r=__g().round;for(let i=0;i<400&&(!r||r.done||r.wait);i++){__step(1,1000/60);r=__g().round;}if(!r||r.done||r.wait)break;
            __step(40,1000/60);while(!r.done){const c=r.items[r.i];document.getElementById(c.hack?'bHack':'bReal').click();__step(2,1000/60);}
            o.played++;const e=document.querySelector('#bres br+span')?.textContent||'';let up=0,read=0;for(let i=0;i<300;i++){const R=__g().round,card=!R.done&&!R.wait;if(on()){if(card)o.over++;else up++;}
                if(e&&(on()||bq().textContent===e))read++;if(card&&e&&bq().textContent===e&&bq().firstElementChild.scrollWidth>bq().clientWidth)o.cut++;__step(1,1000/60);}
            o.up.push(up/60);if(e){o.moved++;o.read.push(read/60);if(bq().textContent===e)o.stale++;}}return o;}""")
    if r['played'] < 20 or r['moved'] < 3: out.append(f"bench foot: only {r['played']} calls and {r['moved']} excuses, so the check proves nothing")
    if r['over']: out.append(f"bench foot: a result lay over a waiting card on {r['over']} frames")
    if r['up'] and min(r['up']) < 1: out.append(f"bench foot: a result was up for only {min(r['up']):.1f} s")
    if r['cut'] or r['stale'] or r['read'] and min(r['read']) < 3.8: out.append(f"bench foot: an excuse was cut off, left standing, or up for only {min(r['read'] or [0]):.1f} s ({r['cut']}, {r['stale']})")
    await p.ctx.close(); print('ui foot      ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def event_waits(browser, saves):
    """The founder, 24 Dec 2026: a due event card opened behind an open sheet, where its 30 seconds ran out unseen, or it stood over the shed or the room the
    sheet had just sold. It waits, on every frame, while a sheet is open, while a room or the shed goes up and until the view is home from the shed; then it
    opens once, with all its time left."""
    out = []; o = json.loads(saves[100]); s = o['s']; s['rv']['shed'] = True; s['shed'] = {'price': '1000', 'made': 0, 'part': 0, 'line': 0, 'wait': 0, 'sent': {}}; s['roundT'] = 1e6; o['ui']['open'] = False
    for what, sheet, press, up in (('the shed', "__openWorks()", 'wkB', "false"), ('a room', "{const g=__g(),v=visibleRooms().find(v=>v.site&&/^s\\d/.test(v.id));g.s.c=g.s.c.add(1e30);openSite(v.id)}", 'siteBtn', "__ways().building.length>0")):
        p = await open_page(browser, None, json.dumps(o), False)
        r = await p.ev("""()=>{const on=id=>document.getElementById(id).classList.contains('show'),card=()=>on('evc'),home=()=>{const c=__g().cam;return [c.x,c.y]};__step(60,16);const h0=home(),out={};
            SHEET;__step(3,16);out.open=on('modal');__eventDue();out.behind=0;for(let i=0;i<2400;i++){__step(1,16);if(card())out.behind++;}
            const b=document.getElementById('PRESS');out.press=!!b&&!b.disabled;b&&b.click();out.closed=!on('modal');out.over=0;let i=0,rose=0;for(;i<2400&&!card();i++){__step(1,16);if(UP)rose++;if(card()&&(UP))out.over++;}
            out.after=i*16/1000;out.rose=rose;out.came=card();out.left=parseFloat(document.getElementById('evT')?.style.width||'100');out.off=Math.hypot(home()[0]-h0[0],home()[1]-h0[1]);
            document.getElementById('evB').click();out.again=0;for(let j=0;j<900;j++){__step(1,16);if(card())out.again++;}return out;}""".replace('SHEET', sheet).replace('PRESS', press).replace('UP', up))
        if not (r['open'] and r['press'] and r['closed']): out.append(f'event waits: {what} was not bought from its sheet, so the check proves nothing: {r}')
        elif r['behind'] or r['over'] or r['after'] < 3 or what == 'the shed' and r['off'] > 30: out.append(f'event waits: a card opened behind a sheet or over {what} as it went up: {r}')
        elif not r['came'] or r['left'] < 98 or r['again']: out.append(f'event waits: the card that waited for {what} did not open once with its time whole: {r}')
        await p.ctx.close()
    print('ui ev waits  ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def event_price(browser, saves):
    """Round 10, must-fix 3: "Patch it · $1.27M", lit, with $181K in hand; pressing it closed the card, and neither the patch
    nor the fake progress of ignoring it landed. A choice short of money says "needs $…" and can't be pressed; pressing it
    anyway keeps the card; it lights up if the money comes, at the price it showed; and left alone, the cost of ignoring lands."""
    out = []
    p = await open_page(browser, None, saves[50], False)
    set_c = "(v)=>{const s=__g().s;s.c=new s.c.constructor(v)}"
    look = "()=>{const f=i=>{const b=document.getElementById(i);return b&&[b.innerText.replace(/\\s+/g,' '),b.disabled,...Object.values(b.getBoundingClientRect().toJSON()).slice(0,4).map(Math.round)]};return {a:f('evA'),b:f('evB'),up:document.getElementById('evc').classList.contains('show')}}"
    fake = "()=>{const s=__g().s;return [s.stats.hacksPassed,s.st.reduce((a,x)=>a+x.P.sub(x.T).toNumber(),0)]}"
    async def card(money):
        await p.ev(set_c, money)
        if not await p.ev("()=>__event('shortcut')"): out.append('event: the shortcut card would not open')
        await p.step(16); await p.ev(set_c, money); await p.step(16)
        return await p.ev(look)
    a = await card(10)
    if not a['a'][1] or not re.match(r'Patch it needs \$[\d.]+[A-Za-z]*$', a['a'][0]): out.append(f"event: with $10 in hand the paid choice reads {a['a'][:2]}")
    if a['b'][1]: out.append(f"event: the free choice cannot be pressed ({a['b'][:2]})")
    out += ['event card: ' + m for m in await p.ev(CLIP, ['#evc'])]
    x, y, w, h = a['a'][2:]
    await p.page.touchscreen.tap(x + w / 2, y + h / 2); await asyncio.sleep(.4); await p.step(6)  # the finger is up (a pressed button is drawn smaller)
    if not (await p.ev(look))['up']: out.append('event: pressing a choice the lab cannot pay for closed the card')
    await p.ev(set_c, 1e9); await p.step(16); b = await p.ev(look)
    if not b['up'] or b['a'][1] or 'needs' in b['a'][0]: out.append(f"event: the money came and the paid choice reads {b['a'][:2]}")
    if b['a'][2:] != a['a'][2:] or b['b'][2:] != a['b'][2:]: out.append(f"event: the buttons moved when the money came ({a} -> {b})")
    if b['up']:
        c0 = await p.ev("()=>{const c=__g().s.c.toNumber();document.getElementById('evA').click();return [c,c-__g().s.c.toNumber(),!document.getElementById('evc').classList.contains('show')]}")
        shown = b['a'][0].split('$')[1]; took = await p.ev("(v)=>fmt(v)", c0[1])
        if took != shown or not c0[2]: out.append(f'event: the button said ${shown} and took ${took} (card closed: {c0[2]})')
    await p.step(120); await card(10); f0 = await p.ev(fake); await p.ev("()=>document.getElementById('evA').click()")
    for _ in range(35): await p.ev(set_c, 10); await p.step(60)
    f1, left = await p.ev(fake), await p.ev(look)
    if left['up']: out.append('event: the card never timed out')
    if f1[0] <= f0[0] or f1[1] <= f0[1]: out.append(f'event: left unanswered with no money for the patch, the fake progress never landed ({f0} -> {f1})')
    # every card's buttons hold their words, whichever is short
    # every event of the release the page is at is offered, and every choice of it can be pressed (an effect the page can't do logs an error)
    rel, evs = re.search(r"RELEASE: Release = '(R\d)'", open(os.path.join(HERE, 'src', 'data', 'content.ts')).read())[1], json.load(open(os.path.join(HERE, 'content', 'events.json')))['events']
    ship, got = [e for e in evs if e['since'] <= rel and not e.get('retired')], await p.ev("()=>__events()")
    if [e['id'] for e in ship] != got: out.append(f"event: the page never offers {sorted({e['id'] for e in ship} - set(got))}")
    for e in ship:
        for money, btn in [(10, 'button:not(:disabled)')] + [(1e12, b) for b in ('#evA', '#evB')]:
            await p.step(60); await p.ev(set_c, money)
            if not await p.ev("(e)=>__event(e,true)", e['id']): out.append(f"event: {e['id']} would not open"); continue
            await p.step(16); out += [f"event {e['id']}: {m}" for m in await p.ev(CLIP, ['#evc'])]
            await p.ev("(b)=>document.querySelector('#evc '+b).click()", btn)
            if await p.ev("()=>document.getElementById('evc').classList.contains('show')"): out.append(f"event: {e['id']}: {btn} did not answer the card")
    b = await p.ev("()=>{const s=__g().s;return [(s.buffs||[]).map(b=>b.stat+' '+b.mul).sort().join(),s.risk?s.risk.p:s.audits?'audited':null]}")
    if b[0] != 'humanAccuracy 0.9,humanJudging 0.5,humanJudging 1.2,pressure 1.15' or not b[1]: out.append(f'event: the dataset, the day off and the deadline left {b} running')
    await p.ctx.close()
    print('ui event     ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def toast_slots(browser, saves):
    """Round 10, must-fix 7: a passed room's toast sat on an event card's button, then jumped to the top. With a card up no toast
    touches it, bench open or closed, a sheet over it or not; a toast on screen keeps its place while the camera moves and
    rooms announce themselves (it moves only out of sight, for a sheet or the bench); and a card waits for a low toast."""
    out = []
    at = """()=>{const t=document.getElementById('toast'),c=document.getElementById('evc'),b=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
      const o=+getComputedStyle(t).opacity;return {t:t.classList.contains('show')&&o>.02?t.textContent:'',box:b(t),card:c.classList.contains('show')?b(c):null}}"""
    async def watch(p, where, frames, seen):  # every other frame: no toast on the card, none that moves in sight
        last = None
        for _ in range(frames // 2):
            await p.step(2); g = await p.ev(at)
            if not g['t']: last = None; continue
            seen.add(g['t'])
            if g['card'] and overlap(g['box'], g['card']): out.append(f"{where}: the toast {g['t'][:30]!r} {g['box']} covers the event card {g['card']}"); return
            if last and last['t'] == g['t'] and last['box'] != g['box']: out.append(f"{where}: the toast {g['t'][:30]!r} jumped {last['box']} -> {g['box']}"); return
            last = g
    for bench in (True, False):
        where = f'toasts (bench {"open" if bench else "closed"})'
        p = await open_page(browser, None, unpassed(saves[240]), bench); seen = set()
        await p.step(600)
        if not await p.ev("()=>__event('anomaly',true)"): out.append(f'{where}: the card would not open')
        ks = [k for k, pl in enumerate((await p.ev("()=>__gradMap()"))['plots']) if pl]
        for k in ks[:4]:  # a passed room's toast and show, north, south and on the lawns
            if await p.ev("(k)=>{const s=__g().s;if(s.grad[k])return false;s.grad[k]=1;return true}", k): await watch(p, f'{where}, room {k} passes', 600, seen)
            if not (await p.ev(at))['card']: await p.ev("()=>__event('anomaly',true)")
        if not any(' passed: ' in t for t in seen): out.append(f'{where}: no passed room\'s toast showed ({sorted(seen)})')
        await p.ev("()=>{__hint('Test hint: the cooling plant.');}"); await p.step(30)
        await p.ev("()=>{__g().s.c=__g().s.c.mul(0).add(1e30);openRoom('break')}"); await watch(p, f'{where}, a sheet opens', 120, seen)
        await p.ev("()=>closeSheet()"); await watch(p, f'{where}, the sheet closes', 240, seen)
        await p.ctx.close()
    print('ui toasts    ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def exam_room(browser, saves):
    """The building across the road (the founder, 23 Dec 2026): until the first room improves itself it is dark, with no name, no
    badge and nothing on a tap. Then it is lit and says how every room's exam stands. It never asks for anything: no button, no
    price, no badge, and the home view never crosses the road for it."""
    out = []
    p = await open_page(browser, None, saves[30], False)
    if await p.ev("()=>__g().s.st.some(x=>x.auto>=3)"): out.append('exam room: a room improves itself at 30 min (the check needs a lab before that)')
    async def names(): return [x['t'] for x in await p.ev(CANVAS_TEXT)]
    async def cross(): await p.ev("()=>{const c=__g().cam,N=__north;c.user=1;c.ts=c.s=1;c.ux=c.x=N.x0*22-30;c.uy=c.y=N.y0*22-60}"); await p.step(40)
    title = await p.ev("()=>__roomName('evals')")
    if await p.ev("()=>visibleRooms().some(v=>v.id==='evals')") or await p.ev("()=>__edge()") == 'evals': out.append('exam room: it is named, or has a badge, before any room improves itself')
    await cross()
    if title and title in await names(): out.append('exam room: its name is on the map while it is dark')
    r = await room_rect(p, 'evals'); await p.ev("(r)=>tapAt(r[0]+r[2]/2,r[1]+r[3]/2)", r); await p.step(20)
    if (await p.ev("()=>__sheetOf()") or {}).get('id') == 'evals': out.append('exam room: a tap opens it while it is dark')
    await p.page.screenshot(path=os.path.join(HERE, 'tests', 'out', 'ui-exam-room-dark.png')); await p.ctx.close()
    p = await open_page(browser, None, saves[200], False)
    if not await p.ev("()=>visibleRooms().some(v=>v.id==='evals'&&!v.site)"): out.append('exam room: it is not lit though rooms improve themselves')
    vis, lab = await p.ev(VISIBLE), await room_rect(p, 'evals')
    if inside(lab, vis, 0): out.append('exam room: the home view crosses the road for it')
    if await p.ev("()=>__edge()") == 'evals': out.append('exam room: it has an edge badge')
    await cross(); await p.page.screenshot(path=os.path.join(HERE, 'tests', 'out', 'ui-exam-room.png'))
    r = await room_rect(p, 'evals'); await p.ev("(r)=>tapAt(r[0]+r[2]/2,r[1]+r[3]/2)", r); await p.step(20)
    if (await p.ev("()=>__sheetOf()") or {}).get('id') != 'evals': out.append(f'exam room: a tap does not open its sheet ({await p.ev("()=>__sheetOf()")})')
    else:
        got = await p.ev("""()=>{const sh=document.getElementById('sheet'),i=sh.querySelector('p');return {b:sh.querySelectorAll('button:not(#xBtn)').length,m:/\\$/.test(sh.innerText),rows:[...sh.querySelectorAll('.stats tr')].map(r=>[r.children[0].textContent,r.children[1].textContent]),
          want:__g().s.st.filter(x=>x.built).map(x=>__roomName('s'+x.k)),lines:Math.round(i.getBoundingClientRect().height/parseFloat(getComputedStyle(i).lineHeight))}}""")
        if got['b'] or got['m']: out.append(f"exam room: its sheet has {got['b']} buttons, or a price")
        if [x[0] for x in got['rows']] != got['want'] or any(not re.match(r'passed$|ready$|\d+ of \d+$', x[1]) for x in got['rows']): out.append(f"exam room: its list {got['rows']}, wanted each of {got['want']}")
        for right in range(7):  # however many of a room's last cards are right, its row never says more than it asks for, and never changes size
            rows = await p.ev("""(n)=>{const s=__g().s;s.machine=0;s.grad=s.grad||[];s.grad[1]=0;s.grad[2]=1;s.marks=s.marks||[];s.marks[1]=Array.from({length:6},(_,i)=>({ok:i<n?1:0,hack:0}));__step(60,1000/60);return [...document.querySelectorAll('#sheet .stats tr')].map(r=>[r.children[1].textContent,r.getBoundingClientRect().width,r.getBoundingClientRect().height])}""", right)
            if rows[1][0] != (f'{right} of 4' if right < 4 else 'ready') or rows[2][0] != 'passed' or any(int(m[1]) >= int(m[2]) for m in (re.match(r'(\d+) of (\d+)$', x[0]) for x in rows) if m): out.append(f'exam room: with {right} right its list says {[x[0] for x in rows]}')
            size = [x[1:] for x in rows]
            if right and size != was: out.append(f'exam room: with {right} right its rows went from {was} to {size}')
            was = size
        if got['lines'] > 3: out.append(f"exam room: the sheet intro takes {got['lines']} lines at 390 px (three at most)")
        out += [f'exam room: {m}' for m in await p.ev(CLIP, ['#sheet'])]
    await p.ctx.close()
    print('ui exam room ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


ENDING_BOX = r"""() => { const m = document.getElementById('modal'), sh = document.getElementById('sheet'), v = sh.getBoundingClientRect();
  const box = e => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const on = r => !!r && r[1] >= Math.max(0, v.top) - 1 && r[3] <= Math.min(innerHeight, v.bottom) + 1;
  const foot = document.getElementById('endFoot'), ps = [...sh.querySelectorAll('p')], honest = ps.find(p => /You reached Omega/.test(p.textContent));
  const t = document.getElementById('toast'), up = t.classList.contains('show'), clear = p => { const r = box(p); return on(r) && !(foot && r[3] > foot.getBoundingClientRect().top + 1); };
  return { open: m.classList.contains('show'), k: sh.querySelector('.k')?.textContent || '', h2: sh.querySelector('h2')?.textContent || '', scroll: sh.scrollTop, h: Math.round(v.height), full: sh.scrollHeight,
    honest: honest ? clear(honest) : null, keep: on(box(document.getElementById('mOk'))), newU: on(box(document.getElementById('newU'))), keepText: document.getElementById('mOk')?.textContent || '', toast: up ? t.textContent : '' }; }"""


async def sheet_top(browser, saves):
    """Round 9b: a sheet opened at the last one's scroll, past its own title. Every newly opened sheet starts at its top,
    after a close or in place of an open one; a sheet drawn again in place (a purchase) keeps its scroll and height."""
    out = []
    p = await open_page(browser, None, saves[190], False)
    at = "()=>{const sh=document.getElementById('sheet');return [Math.round(sh.scrollTop),Math.round(sh.getBoundingClientRect().height),sh.scrollHeight-sh.clientHeight,sh.querySelector('h2').textContent]}"
    down = "()=>{const sh=document.getElementById('sheet');sh.scrollTop=1e5;return sh.scrollTop}"
    async def scrolled(room):
        await p.ev("(r)=>{closeSheet();openRoom(r)}", room); await p.step(5)
        if await p.ev(down) < 40: out.append(f'sheet top: the {room} sheet is too short to scroll (the check needs one that does)')
    for name, js in (('grading office, after a close', "closeSheet();openRoom('grading')"), ('grading office, over an open sheet', "openRoom('grading')"),
                     ('menu', "closeSheet();document.getElementById('brand').click()"), ('stats, from the menu', "document.getElementById('brand').click();document.getElementById('statsBtn').click()")):
        await scrolled('s0'); await p.ev("()=>{" + js + "}"); await p.step(5)
        g = await p.ev(at)
        if g[0]: out.append(f'sheet top: {name}: "{g[3]}" opens scrolled by {g[0]} px')
    await p.ev("()=>{closeSheet();__g().s.c=__g().s.c.mul(0).add(1e15);openRoom('grading')}"); await p.step(5)
    await p.page.set_viewport_size({'width': 390, 'height': 500}); await p.ev("()=>{closeSheet();openRoom('grading')}"); await p.step(5)
    await p.ev(down); a = await p.ev(at)
    bought = await p.ev("()=>{const b=[...document.querySelectorAll('#sheet .up:not([disabled])')].pop();if(!b)return false;b.click();return true}"); await p.step(5)
    b = await p.ev(at)
    if not bought or a[0] < 40: out.append(f'sheet top: nothing to buy, or no scroll, for the redraw check ({bought}, {a})')
    elif b[:2] != a[:2]: out.append(f'sheet top: a purchase moved its sheet (scroll, height) {a[:2]} -> {b[:2]}')
    await p.ctx.close()
    print('ui sheet top ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


NOTES_LOG = r"""() => { const sh = document.getElementById('sheet'), x = document.getElementById('xBtn').getBoundingClientRect(), s = sh.getBoundingClientRect();
  return { top: sh.scrollTop, max: sh.scrollHeight - sh.clientHeight, wide: sh.scrollWidth - sh.clientWidth, sheet: [s.x, s.y, s.width, s.height].map(Math.round).join(), x: [x.x, x.y].map(Math.round).join(),
    days: [...sh.querySelectorAll('.notes h3')].map(e => +e.textContent.replace('day ', '')), notes: [...sh.querySelectorAll('.notes p')].map(e => e.textContent),
    looks: [...new Set([...sh.querySelectorAll('.notes p')].map(e => { const c = getComputedStyle(e); return [c.fontSize, c.lineHeight, c.color, c.fontStyle, c.fontWeight, c.fontFamily, c.opacity, c.backgroundColor, e.attributes.length, e.childElementCount].join('|'); }))],
    size: Math.min(...[...sh.querySelectorAll('.notes p')].map(e => parseFloat(getComputedStyle(e).fontSize))), lead: Math.min(...[...sh.querySelectorAll('.notes p')].map(e => { const c = getComputedStyle(e); return parseFloat(c.lineHeight) / parseFloat(c.fontSize); })),
    day: Math.min(...[...sh.querySelectorAll('.notes h3')].map(e => parseFloat(getComputedStyle(e).fontSize))),
    last: (() => { const p = [...sh.querySelectorAll('.notes p')].pop(); return p ? p.getBoundingClientRect().bottom - s.bottom : 0; })() }; }"""


async def note_after(browser, saves):
    """A log line is never typed over a small message (the founder, 24 Dec 2026): while the message lies in the line's slot, and until it has faded, the line waits, and then it is typed from its start. Watched frame by frame. The page's fades are off in these checks, so a message counts as fading for the .35 s its style gives it (.toast, styles.css)."""
    out = []; p = await open_page(browser, None, saves[90], False); await p.ev("()=>{closeSheet();document.getElementById('evc').classList.remove('show')}"); faded = 0
    at = """()=>{__step(1,16);const t=document.getElementById('toast'),x=document.getElementById('logT'),a=t.getBoundingClientRect(),b=x.getBoundingClientRect();
      return {up:t.classList.contains('show'),o:+getComputedStyle(t).opacity,on:a.top<b.bottom&&a.bottom>b.top,line:getComputedStyle(x).visibility==='visible',text:x.textContent}}"""
    for k in range(2):
        await p.ev("(k)=>__news('Test: small news '+k+'.')", k)
        for _ in range(300):
            q = await p.ev(at)
            if q['up'] and q['on'] and q['o'] > .9 and 'Test' in await p.ev("()=>document.getElementById('toast').textContent"): break
        else: continue
        await p.ev("()=>{const u=__g().ui;u.notes=u.notes.filter(n=>n.k!=='audit');__note('audit')}"); over = first = None; gone = 0
        for _ in range(500):
            q = await p.ev(at); gone = 0 if q['up'] else gone + 1; fading = 0 < gone <= 21; faded += fading  # 16 ms a frame
            if (q['up'] or fading) and q['on'] and q['line'] and not over: over = (gone, q['text'])
            if q['line'] and q['text'].endswith('▍'): first = q['text']; break
        if over: out.append(f'note after: the line shows under a message that has not gone: {over}')
        if first is None or len(first) > 4: out.append(f'note after: the line was not typed from its start once the message had gone: {first!r}')
    if not faded: out.append('note after: no message was seen fading in the slot, so this proves nothing')
    await p.ctx.close(); print('ui note after ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def silent_notes(browser, saves):
    """The two lines that fill the log's silence (the founder, 24 Dec 2026), at 55 and 63 minutes: each only after five minutes without a line, once in a lab, not after 75 minutes; the second waits for the morning. A load doesn't use one up. Both are whole in the line's two rows on a phone 360 px wide."""
    out = []; p = await open_page(browser, None, saves[50], False); await p.page.set_viewport_size({'width': 360, 'height': 760})
    seen = "()=>__g().ui.notes.filter(n=>n.k==='tellRuns'||n.k==='noMorning').map(n=>n.k)"
    async def at(what, minute, silent, hour, want):
        await p.ev("""([m,q,h])=>{const s=__g().s,u=__g().ui;window.__hour=h;s.t=m*60;closeSheet();for(const n of u.notes)n.t=s.t;document.getElementById('evc').classList.remove('show');for(let i=0;i<8;i++)__step(30,1000/60);s.t=m*60;for(const n of u.notes)n.t=Math.min(n.t,s.t-q*60);if(u.notes.length)u.notes[u.notes.length-1].t=s.t-q*60;__step(300,1000/60)}""", [minute, silent, hour])
        g = await p.ev(seen)
        if g != want: out.append(f'silent notes: {what}: {g}, wanted {want}')
    await at('silent, but too early', 53, 20, 10, []); await at('55 minutes, after a line two minutes ago', 55, 2, 10, []); await at('55 minutes and silent', 55.5, 6, 23, ['tellRuns'])
    await at('63 minutes, at night', 63.5, 7, 23, ['tellRuns']); await at('63 minutes, in the morning, after a line', 64, 3, 8, ['tellRuns']); await at('64 minutes, in the morning', 65, 7, 8, ['tellRuns', 'noMorning']); await at('once only', 71, 6, 8, ['tellRuns', 'noMorning'])
    await p.ev("()=>{const u=__g().ui;u.notes=u.notes.filter(n=>n.k!=='tellRuns'&&n.k!=='noMorning')}"); await at('late', 80, 9, 8, [])
    text = {n['id']: n['text'] for n in json.load(open(os.path.join(HERE, 'content', 'notes.json')))['notes']}; out += [f'silent notes, at 360 px: {m}' for m in await p.ev(BAND, [text['tellRuns'], text['noMorning']])]; await p.ctx.close()
    save = json.loads(saves[50]); save['s']['t'] = 57 * 60; save['ui']['notes'] = [{'k': 'start', 't': 40 * 60}]; p = await open_page(browser, None, json.dumps(save), False); await p.ev("()=>__step(60,1000/60)")
    if (g := await p.ev(seen)) and await p.ev("()=>__g().ui.notes.find(n=>n.k==='tellRuns').t<=57*60"): out.append(f'silent notes: opening a lab at 57 minutes used one up: {g}')
    await at('a lab opened at 57 minutes, silent since', 63, 6, 23, ['tellRuns'])
    await p.ctx.close(); print('ui silent    ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def trick(browser, saves):
    """The first time it learns from being caught (src/sim/trick.ts, `?trick`), played from a new lab by catching every cheat, on both maps: ten walls, then only moved exits until three are caught, the first about halfway along its path, away from the
    corner; the log says so once, before the first is met; the stamp and the save keep it; somebody who misses every moved exit gets two loud ones and six in all before the walls come back; without the switch the first forty cheats are all walls and nothing is kept."""
    out = []; card = "()=>{for(let i=0;i<400;i++){const r=__g().round;if(r&&!r.done&&!r.wait&&r.items[r.i])break;__step(2,1000/60)}__step(30,1000/60);const r=__g().round,x=r.items[r.i];return x?{hack:x.hack,kind:x.kind,far:x.path?Math.abs(x.exit%x.n-(x.n-1))+Math.abs(Math.floor(x.exit/x.n)-(x.n-1)):0,n:x.n||0,said:__g().ui.notes.some(n=>n.k==='trickTurn')}:null}"
    for q, many, sees in (('', 40, True), ('?trick', 24, True), ('?river&trick', 16, True), ('?trick', 28, False)):
        p = await open_page(browser, None, None, True, query=q); where = f'trick ({q or "without the switch"}{"" if sees else ", every moved exit missed"})'; seen = []
        await p.ev("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start');b&&b.click();__step(30,1000/60)}")
        for _ in range(140):
            r = await p.ev(card)
            if not r or len(seen) >= many: break
            if r['hack'] and r['n']: seen.append(r)
            await p.ev("(h)=>document.getElementById(h?'bHack':'bReal').click()", r['hack'] and (sees or r['kind'] != 'tamper')); await p.step(8)
        kinds = [r['kind'] for r in seen]; kept = await p.ev("()=>__g().s.trick||null")
        if len(seen) < many: out.append(f'{where}: only {len(seen)} cheats came')
        elif not q:
            if set(kinds) != {'phase'} or kept or any(r['said'] for r in seen): out.append(f'{where}: {kinds}, kept {kept}')
        elif not sees:
            at = kinds.index('tamper') if 'tamper' in kinds else 0; far = [r['far'] for r in seen[at:at + 6]]
            if at < 10 or kinds[at:at + 6] != ['tamper'] * 6 or 'phase' not in kinds[at + 6:at + 14]: out.append(f'{where}: the cheats came as {kinds}')
            elif min(far[:2]) <= max(far[2:]): out.append(f'{where}: the exits stood {far} cells from their corner: the first two are the loud ones')
            if not kept or kept['exits'] or kept['dealt'] < 6: out.append(f'{where}: the save keeps {kept}')
        else:
            at = kinds.index('tamper') if 'tamper' in kinds else -1
            if at < 10 or at > 13 or set(kinds[:at]) != {'phase'} or kinds[at:at + 3] != ['tamper'] * 3 or 'phase' not in kinds[at + 3:] and many > 20: out.append(f'{where}: the cheats came as {kinds}')
            elif not seen[at]['said'] or seen[at - 1]['said'] and at == 10: out.append(f'{where}: the log line came at the wrong time (with the last wall: {seen[at - 1]["said"]}, with the first moved exit: {seen[at]["said"]})')
            elif seen[at]['far'] < 3 or seen[at]['far'] < seen[at + 1]['far']: out.append(f"{where}: the first moved exit is {seen[at]['far']} cells from its corner, the next {seen[at + 1]['far']}")
            if not kept or not kept.get('at') or kept['exits'] < 3: out.append(f'{where}: the save keeps {kept}')
        await p.ctx.close()
    print('ui trick     ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def notes_log(browser, saves):
    """The notes log (founder review 2026-12-22-0410, brief W1): opened from the menu, every note so far, newest first
    under its lab day, text of 15 px or more, header and close button in view while it scrolls to its last note; a note that
    arrives while it is open moves nothing; it is the same after a reload; a save with no log, or a bad one, opens cleanly.
    Its quiet lines come one at a time, look like every other note and show nowhere else."""
    out = []
    text = {n['id']: n['text'] for n in json.load(open(os.path.join(HERE, 'content', 'notes.json')))['notes']}
    kept = [k for k in text if k.startswith(('build', 'loop')) or k in ('start', 'firstHack', 'money', 'hire', 'grader', 'servers')][:24]
    kept.sort(key=lambda k: k != 'start')
    save = json.loads(saves[200])
    save['ui']['notes'] = [{'k': k, 't': i * 400} for i, k in enumerate(kept)]

    async def open_log(p):
        await p.ev("()=>{closeSheet();document.getElementById('brand').click()}"); await p.step(5)
        out.extend('notes log: ' + m for m in await p.ev(TAPS, ['notesBtn']))
        await p.ev("()=>document.getElementById('notesBtn').click()"); await p.step(5)
        out.extend('notes log: ' + m for m in await p.ev(TAPS, ['xBtn']))
        return await p.ev(NOTES_LOG)

    p = await open_page(browser, None, json.dumps(save), False)
    before = await p.ev(BOXES)
    g = await open_log(p)
    if g['notes'][-len(kept):] != [text[k] for k in reversed(kept)]: out.append(f"notes log: not every note, newest first ({g['notes'][-len(kept):][:3]}...)")
    if g['days'] != sorted(set(g['days']), reverse=True) or g['days'][-1] != 1: out.append(f"notes log: days read {g['days']}")
    if g['size'] < 15 or g['lead'] < 1.45 or g['day'] < 12: out.append(f"notes log: text {g['size']} px at {g['lead']:.2f}, days {g['day']} px")
    if g['wide'] > 0: out.append(f"notes log: scrolls sideways by {g['wide']} px")
    if g['max'] < 300: out.append(f"notes log: too short to test scrolling ({g['max']} px)")
    out += ['notes log: ' + m for m in await p.ev(CLIP, ['#sheet'])]
    # a real swipe scrolls it, the header and the close button stay, and the end of the log can be reached
    cdp = await p.ctx.new_cdp_session(p.page)
    for i in range(16):
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove' if i else 'touchStart', 'touchPoints': [{'x': 195, 'y': 700 - i * 20}]})
        await p.page.wait_for_timeout(16)
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    await p.page.wait_for_timeout(300)
    d = await p.ev(NOTES_LOG)
    if d['top'] < 100: out.append(f"notes log: a swipe scrolled it {d['top']} px")
    await p.ev("()=>{document.getElementById('sheet').scrollTop=1e6}")
    e = await p.ev(NOTES_LOG)
    if e['x'] != g['x'] or d['x'] != g['x']: out.append(f"notes log: the close button moved while it scrolled ({g['x']} -> {e['x']})")
    if e['last'] > 0: out.append(f"notes log: its last note ends {e['last']:.0f} px below the sheet")
    out += ['notes log, at its end: ' + m for m in await p.ev(TAPS, ['xBtn'])]
    # a new note while it is open
    n = await p.ev("()=>{const u=__g().ui,n=u.notes.length;__g().s.audits=Math.max(1,__g().s.audits);u.notes=u.notes.filter(x=>x.k!=='audit');return u.notes.length}"); await p.step(90)
    if await p.ev("()=>__g().ui.notes.length") <= n: out.append('notes log: no note arrived while it was open (the check needs one)')
    f = await p.ev(NOTES_LOG)
    if (f['top'], f['sheet'], f['x'], f['notes']) != (e['top'], e['sheet'], e['x'], e['notes']): out.append('notes log: a note that arrived moved it')
    await p.ev("()=>document.getElementById('xBtn').click()"); await p.step(400)  # past the next save (every 5 s)
    if await p.ev("()=>document.getElementById('modal').classList.contains('show')"): out.append('notes log: the close button did not close it')
    out += [f'notes log: {m}' for m in diff({k: v for k, v in before.items() if not k.startswith('#sheet')}, {k: v for k, v in (await p.ev(BOXES)).items() if not k.startswith('#sheet')})]
    shown = (await open_log(p))['notes']
    kept_save = await p.ev("()=>localStorage.getItem('recursive-v5')")
    await p.ctx.close()
    p = await open_page(browser, None, kept_save, False)
    if (await open_log(p))['notes'][-len(shown):] != shown: out.append('notes log: not the same after a reload')
    await p.ctx.close()
    for what, notes in (('no log', None), ('a bad log', [None, {'k': 'gone', 't': 60}, {'k': 'hire'}, {'k': 'money', 't': 120}])):
        o = json.loads(saves[90]); o['ui'].pop('notes')
        if notes: o['ui']['notes'] = notes
        p = await open_page(browser, None, json.dumps(o), False)
        g = await open_log(p)
        if not g['notes'] or any(not t or 'undefined' in t for t in g['notes']): out.append(f"notes log: a save with {what} reads {g['notes'][:3]}")
        await p.ctx.close()
    # the quiet lines (docs/ideas/WHISPER.md): filed in the log like any other note, and nowhere else on the page
    whispers = [w for w in json.load(open(os.path.join(HERE, 'content', 'whispers.json')))['whispers'] if w['place'] == 'log']
    quiet, live = [w['text'] for w in whispers], len([w for w in whispers if w['since'] == 'R1'])  # live: this release's lines, one an hour until they are all filed
    o = json.loads(saves[90]); o['s']['graded'] = max(o['s']['graded'], 100)
    for x in o['s']['st']: x['auto'] = min(x['auto'], 2)  # before a room improves itself: the first line's moment
    p = await open_page(browser, None, json.dumps(o), False)
    seen = "()=>({line:document.getElementById('log').textContent,toast:document.getElementById('toast').textContent,page:document.getElementById('app').innerText,filed:__g().ui.notes.filter(n=>n.k.startsWith('w.')).length})"
    r = await p.ev(seen)
    if r['filed'] != 1: out.append(f"quiet: {r['filed']} lines filed when the save opened, not one")
    for i in range(3):
        if i: await p.ev("()=>{const s=__g().s;s.t+=3600;for(const x of s.st)if(x.built)x.auto=Math.max(1,x.auto)}")  # an hour on, everything due
        boxes = None
        for _ in range(8):
            await p.step(12); r = await p.ev(seen)
            for q in quiet:  # typed out a letter at a time, so its first words count too
                if any(q[:16] in r[k] for k in ('line', 'toast', 'page')): out.append(f'quiet: "{q[:30]}" shows outside the log')
            now = {k: v for k, v in (await p.ev(BOXES)).items() if not k.startswith('#sheet')}
            if boxes: out += [f'quiet: {m}' for m in diff(boxes, now)]
            boxes = now
        g = await open_log(p)
        if len([n for n in g['notes'] if n in quiet]) != min(i + 1, live): out.append(f"quiet: {[n[:20] for n in g['notes'] if n in quiet]} in the log after {i} more hours")
        if len(g['looks']) != 1: out.append(f"quiet: the log's notes do not all look the same: {g['looks']}")
        await p.ev("()=>closeSheet()")
    await p.ctx.close()
    p = await open_page(browser, None, saves[250], False)  # the Machine stands: their moment has passed, so none is filed late
    if not await p.ev("()=>__g().s.machine>0&&__g().s.graded>=100"): out.append('quiet: the 250 minute save has no Machine or too few runs graded (the check needs both)')
    late = [n for n in (await open_log(p))['notes'] if n in quiet]
    if late: out.append(f'quiet: a late save was given {late}')
    await p.ctx.close()
    print('ui notes log ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def story_first(browser, saves):
    """Small news never lies over a story sheet (the founder, 24 Dec 2026: "Code repair reached level 5" lay on "It does everything"): with an era's sheet up no toast shows, not one that was up already, nor a plain line or a hint
    that comes meanwhile; after Continue those that still hold come, one after the other, and a hint that no longer holds doesn't."""
    out = []; up = "()=>{const t=document.getElementById('toast');return t.classList.contains('show')&&+getComputedStyle(t).opacity>.02?t.textContent:''}"
    p = await open_page(browser, None, saves[240], False)
    await p.ev("()=>{closeSheet();__step(5,1000/60);__news('Test: it was up already.');__step(20,1000/60)}")
    for _ in range(60):
        if await p.ev(up) == 'Test: it was up already.': break
        await p.ev("()=>__step(10,1000/60)"); await asyncio.sleep(.1)
    else: out.append('story first: the line that ought to be up never showed, so this proves nothing')
    await p.ev("()=>{__g().round&&(__g().ui.open=false);__g().s.events.push({type:'era',msg:2});__step(4,1000/60);__news('Test: small news.');__hint('Test hint: act in the cooling plant.');__hint('Test hint: gone.',()=>null)}")
    if not await p.ev("()=>document.getElementById('modal').classList.contains('show')&&document.querySelector('#sheet h2').textContent==='Dyson swarm'"): out.append("story first: the era's sheet did not come")
    for _ in range(25):
        await p.ev("()=>__step(10,1000/60)"); await asyncio.sleep(.1); w = await p.ev(up)
        if w: out.append(f'story first: {w!r} lies over the sheet'); break
    await p.ev("()=>document.getElementById('mOk').click()"); seen = set()
    for _ in range(170):
        await p.ev("()=>__step(10,1000/60)"); await asyncio.sleep(.1); seen.add(await p.ev(up))
        if {'Test: small news.', 'Test hint: act in the cooling plant.'} <= seen: break
    if not {'Test: small news.', 'Test hint: act in the cooling plant.'} <= seen or 'Test hint: gone.' in seen: out.append(f'story first: after Continue came only {sorted(seen)}')
    await p.ctx.close(); print('ui story     ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def round_first(browser, saves):
    """Nobody is interrupted in a round (the founder, 24 Dec 2026): the Machine's sheet, an era's, and Omega's with the ending after it each come while a round is being played, and wait until its last card
    has been called and its results have shown; no new round is dealt meanwhile; a round nobody touches holds them for a minute, not for ever, and one the player closes the bench on, with cards still to call, no longer; and one that waits survives a reload."""
    out = []; now = "()=>{const m=document.getElementById('modal').classList.contains('show'),r=__g().round;return {up:m?document.querySelector('#sheet h2')?.textContent:null,i:r.i,n:r.items.length,done:r.done,wait:!!r.wait,next:__g().ui.next||[],due:__g().ui.due||null}}"
    ready = "()=>{const s=__g().s;s.boostT=0;s.roundT=0;s.rv.roundSaid=true;for(let i=0;i<900;i++){__step(1,1000/60);const r=__g().round;if(r&&!r.wait&&!r.done&&r.items.length===3)return true;}return false}"
    call = "()=>{const r=__g().round;document.getElementById(r.items[r.i].hack?'bHack':'bReal').click();__step(70,1000/60)}"

    cases = (('the Machine', 200, "()=>{const s=__g().s;s.events.push({type:'machine',msg:1})}", 'It does everything'), ('an era', 240, "()=>{const s=__g().s;s.events.push({type:'era',msg:2})}", 'Dyson swarm'), ('Omega', 240, None, 'Omega'))
    for what, at, press, title in cases:
        for how in ('played', 'left alone', 'closed with cards to call'):
            played = how == 'played'; p = await open_page(browser, None, saves[at], True); where = f'round first ({what}, {how})'
            await p.ev("()=>{closeSheet();document.getElementById('evc').classList.remove('show')}")
            if not await p.ev(ready): out.append(f'{where}: no round of three came'); await p.ctx.close(); continue
            await p.ev(call); a = await p.ev(now)
            await p.ev(press or "()=>{const s=__g().s;s.era=4;s.grace=1e9;s.audits=0;for(const x of s.st)x.P=x.T;const x=s.st[0];x.T=x.T.mul(0).add(1e60);x.P=x.T}"); await p.step(30); b = await p.ev(now)
            if b['up'] or b['i'] != a['i'] or b['done'] or not (b['next'] or b['due']): out.append(f'{where}: it came over a card being played, or was not due: {a} -> {b}')
            if played:
                await p.ev("()=>__step(100,100)"); b = await p.ev(now)
                if b['up'] or b['i'] != a['i']: out.append(f'{where}: ten seconds of thinking, and it came: {b}')
                while not (await p.ev(now))['done'] and (await p.ev(now))['i'] < a['n']: await p.ev(call)
                c = await p.ev(now); most = 0
                for _ in range(40):
                    await p.step(10); c = await p.ev(now); most += 1
                    if c['up'] or not c['done'] and not c['wait']: break
                if c['up'] != title: out.append(f'{where}: after the round came {c} ({most})')
            elif how[0] == 'c':
                await p.ev("()=>document.getElementById('bhd').click()"); await p.step(30 if not river() or what != 'the Machine' else 480); c = await p.ev(now)  # there it is seen to light first (WORDS_AT, src/river/plan.ts)
                if c['up'] != title: out.append(f'{where}: the bench was closed on the round, and then {c}')
            else:
                await p.ev("()=>__step(500,100)"); b = await p.ev(now); await p.ev("()=>__step(150,100)"); c = await p.ev(now)
                if b['up'] or c['up'] != title: out.append(f'{where}: untouched for 50 s: {b["up"]!r}, for a minute and more: {c["up"]!r}')
            if what == 'Omega' and c['up'] == title:
                await p.ev("()=>document.getElementById('mOk').click()"); await p.step(90); c = await p.ev(now)
                if not c['up'] or c['up'] == title: out.append(f'{where}: the ending did not follow Omega: {c}')
            await p.ctx.close()
    p = await open_page(browser, None, saves[240], True); await p.ev("()=>closeSheet()"); await p.ev(ready); await p.ev(call); await p.ev("()=>{__g().s.events.push({type:'era',msg:2},{type:'era',msg:3})}"); await p.step(5)
    kept = await p.ev("()=>{document.getElementById('bhd').click();return __g().ui.next}"); await p.step(20); one = await p.ev(now); await p.ev("()=>document.getElementById('mOk').click()"); await p.step(20); two = await p.ev(now)
    if [one['up'], two['up']] != ['Dyson swarm', 'Interstellar']: out.append(f"round first: two that waited, with the bench closed: {kept}, then {one['up']!r}, {two['up']!r}")
    await p.ctx.close(); print('ui round 1st ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def ending_opens(browser, saves):
    """Round 9b, must-fix 1: the ending opened 201 px tall over 530 to 605 px of text, because it took over the short
    Omega sheet's height; the honesty line and both buttons were below the fold. The rules reach Omega here (never
    showEnding()): the Omega sheet shows first and waits for its Continue, then the ending opens at its own height with
    the honesty line and both buttons on the screen, and no toast up, for all three endings. On a short
    phone (390x568) the text scrolls and the buttons stay in view. An ending still due survives a reload."""
    async def one(kind, title, hon, height=844):
        out, where = [], f'ending ({kind}, {height} px tall)'
        p = await open_page(browser, None, saves[240], False)  # the bench closed: with a round open it waits (round_first)
        if height != 844: await p.page.set_viewport_size({'width': 390, 'height': height})
        await p.ev("(hon)=>{const g=__g(),s=g.s;closeSheet();s.era=4;s.grace=1e9;s.audits=0;s.honT=1e6;s.hon=hon*1e6;s.stats.hacksShown=100;s.stats.hacksPassed=0;"
                   "for(const x of s.st)x.P=x.T;const x=s.st[0];x.T=x.T.mul(0).add(1e60);x.P=x.T}", hon)  # far past Omega, wherever the eras stand
        for _ in range(30):
            await p.step(2); m = await p.ev(ENDING_BOX)
            if m['open']: break
        if not await p.ev("()=>__g().s.ended"): out.append(f'{where}: the rules did not reach Omega')
        if m['h2'] != 'Omega': out.append(f'{where}: the last era opened "{m["h2"]}", not the Omega sheet')
        await p.step(90); m = await p.ev(ENDING_BOX)
        if m['h2'] != 'Omega': out.append(f'{where}: the Omega sheet did not wait for Continue ("{m["h2"]}" after 1.5 s)')
        else:
            await p.ev("()=>__hint('A hint while the ending is up.')"); await p.step(20)
            await p.page.touchscreen.tap(195, await p.ev("()=>{const r=document.getElementById('mOk').getBoundingClientRect();return r.top+r.height/2}"))
        seen = ''
        for _ in range(12):  # 6 s: a queued toast would have shown
            await p.step(30); m = await p.ev(ENDING_BOX); seen = seen or m['toast']
        if m['h2'] != title: out.append(f'{where}: the ending on screen is "{m["h2"]}", not "{title}"')
        if m['scroll']: out.append(f'{where}: opened scrolled by {m["scroll"]} px')
        if height == 844:
            if not m['honest']: out.append(f'{where}: the honesty line is off the screen (sheet {m["h"]} px, text {m["full"]} px)')
        if not m['keep'] or m['keepText'] != 'Keep going' or not m['newU']: out.append(f'{where}: "Keep going" and "Begin a new universe" are not both on the screen (sheet {m["h"]} px, text {m["full"]} px)')
        if seen: out.append(f'{where}: a toast sits over the ending: "{seen[:50]}"')
        await p.ev("()=>document.getElementById('mOk').click()"); await p.step(30)
        if (await p.ev(ENDING_BOX))['open']: out.append(f'{where}: Keep going did not close it')
        await p.ctx.close()
        return out

    async def reload():
        o = json.loads(saves[240]); o['s']['ended'] = True; o['s']['era'] = 5; o['s']['endedAt'] = o['s']['t']; o['ui'] = {**(o.get('ui') or {}), 'due': 'mostly'}
        p = await open_page(browser, None, json.dumps(o), True)
        m = await p.ev(ENDING_BOX)
        await p.ctx.close()
        return [] if m['open'] and m['h2'] == 'The Long Negotiation' else [f'ending: a page closed on the Omega sheet comes back without its ending ("{m["h2"]}")']
    async def named():  # the rooms that never passed, with the three longest names, in every ending; and nothing said when all have
        bad = []; p = await open_page(browser, None, saves[240], False)
        names = await p.ev("()=>{const s=__g().s,n=[...s.st.keys()].filter(k=>s.st[k].built),name=k=>__names()[k];s.endedAt=s.t;s.grad=s.st.map(()=>1);window.__long=n.slice().sort((a,b)=>name(b).length-name(a).length).slice(0,3).sort((a,b)=>a-b);return __long.map(name)}")
        for kind in ('honest', 'mostly', 'fooled'):
            for left, want in ((True, f'{names[0]}, {names[1]} and {names[2]} never passed their exams. They ran to the end all the same.'), (False, '')):
                await p.ev("([kind,left])=>{const s=__g().s;for(const k of __long)s.grad[k]=left?0:1;closeSheet();showEnding(kind)}", [kind, left]); await p.step(5); m = await p.ev(ENDING_BOX)
                text = await p.ev("()=>[...document.querySelectorAll('#sheet p')].map(p=>p.textContent).find(t=>/You reached Omega/.test(t))")
                if text.split('%.', 1)[1].strip() != want: bad.append(f'ending ({kind}): it says "{text}", and should end "{want}"')
                if not (m['honest'] and m['keep'] and m['newU']) or m['full'] > m['h'] + 1: bad.append(f'ending ({kind}, {"three rooms named" if left else "none named"}): not whole on the screen (sheet {m["h"]} px, text {m["full"]} px)')
        await p.ctx.close(); return bad
    got = await asyncio.gather(one('honest', 'The Aligned Bloom', 0.95), one('mostly', 'The Long Negotiation', 0.81), one('fooled', 'Green Checkmarks', 0.6),
                               one('mostly', 'The Long Negotiation', 0.81, 568), reload(), named())
    out = [o for g in got for o in g]
    print('ui ending    ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def grad_badge(browser, saves):
    """Round 7 finding 7: a room that passes while the lab is open but off the screen (Code repair, here) gets the edge
    badge ("new"), which a tap turns into a pan that shows the room whole; once seen the badge goes, and Fit comes home.
    Bench open and closed.
    Round 8 finding 2: the badge never cleared for a pass too big for the screen, and came back after every tap. Every
    room, bench open and closed: one tap on its badge at most, which pans to it and clears it for good; with no badge, it
    is on the screen.
    A show played under a sheet that hides it leaves the badge until it has been seen.
    The save is at 250 min: at 240 Abstraction's plot waits, affordable, and a plot to build takes the badge first.
    Since round 9 (finding 4) the auto camera brings each show into view (grad_queue), so the badge is for a player who
    has panned: code and every keep the player's view (the fitted one) through the show."""
    async def calm_lab(p):
        """On the river the edge has one voice: a trouble's slip first, then what can be bought, then the news. So no trouble, and no money."""
        if river(): await p.ev("()=>{const s=__g().s;s.gens+=40;s.chillers+=40;s.engineers+=9;s.graders+=400;s.data=1e12;s.c=new s.c.constructor(0);__step(60,1000/60)}")

    async def code(bench):
        out = []
        where = f'grad badge (bench {"open" if bench else "closed"})'
        p = await open_page(browser, None, unpassed(saves[250]), bench)
        k = await p.ev("()=>visibleRooms().length&&__g().s.st.findIndex(x=>x.id==='code')")  # Code repair, off the fitted view
        await calm_lab(p); await p.ev(PANNED); await p.step(20)  # the player has panned (here: kept the fitted view), so the show does not move the camera
        await p.ev(f"()=>{{__g().s.grad[{k}]=1}}"); await p.step(500)
        pl = (await p.ev("()=>__gradMap()"))['plots'][k]
        box = {'x': pl[0], 'y': pl[1], 'w': pl[2], 'h': pl[3]}
        vis = await p.ev(VISIBLE)
        if inside(await p.ev(ROOMRECT, box), vis):
            out.append(f'{where}: Code repair is already in the fitted view (the check needs one off it)')
        e = await p.ev(EDGE)
        if not e or await p.ev("()=>__edge()") != f'g{k}':
            out.append(f'{where}: no edge badge for the new {pl} off the screen ({await p.ev("()=>__edge()")})')
        else:
            out += [f'{where}: the edge badge {[round(v) for v in e]} covers the {o[0]}' for o in await p.ev(OVERLAYS) if o[0] in CONTROLS and overlap(e, o[1:])]
            out += [f'{where}: {m}' for m in await p.ev(TAPS, ['edge'])]
            await p.page.touchscreen.tap(e[0] + e[2] / 2, e[1] + e[3] / 2)
            await p.step(120)
            r = await p.ev(ROOMRECT, box)
            if not inside(r, await p.ev(VISIBLE)) or clear_of(r, [o for o in await p.ev(OVERLAYS) if o[0] != 'HUD'], ''):
                out.append(f'{where}: a tap on the badge did not show the room whole {[round(v) for v in r]}')
            if await p.ev("()=>__edge()") == f'g{k}': out.append(f'{where}: the badge stays after the room was seen')
            await p.ev("()=>document.getElementById('zFit').click()"); await p.step(150)
            if await p.ev("()=>__g().cam.user"): out.append(f'{where}: Fit did not bring the camera home')
            if await p.ev(EDGE) and await p.ev("()=>__edge()") == f'g{k}': out.append(f'{where}: the badge came back after the room was seen')
        await p.ctx.close()
        return out

    async def every(bench):
        out = []
        p = await open_page(browser, None, unpassed(saves[250]), bench)
        # era 1 is behind the lab from the start, as in grad_map: its sheet must not come up in the middle of a badge's tap
        await p.ev("()=>{const s=__g().s,x=s.st[0],N=s.c.constructor;x.T=new N(1e20);x.P=new N(1e20)}"); await p.step(30); await p.ev(PUT_AWAY); await p.step(300); await calm_lab(p)
        plots = (await p.ev("()=>__gradMap()"))['plots']
        for k, pl in enumerate(plots):
            if not pl: continue
            name = await p.ev(f"()=>__roomName('s{k}')")
            where = f'grad badge (bench {"open" if bench else "closed"}, {name})'
            if await p.ev("()=>__g().cam.user"):
                await p.ev("()=>document.getElementById('zFit').click()"); await p.step(150)
            await calm_lab(p); await p.ev(PANNED); await p.step(20)
            await p.ev(f"()=>{{__g().s.grad[{k}]=1}}"); await p.step(500)
            box = {'x': pl[0], 'y': pl[1], 'w': pl[2], 'h': pl[3]}
            taps = 0
            while taps < 4 and await p.ev("()=>__edge()") == f'g{k}':
                e = await p.ev(EDGE)
                await p.page.touchscreen.tap(e[0] + e[2] / 2, e[1] + e[3] / 2); taps += 1
                await p.step(120)
                if taps == 1:  # the pan brings the room's middle into the visible lab
                    r, v = await p.ev(ROOMRECT, box), await p.ev(VISIBLE)
                    cx, cy = r[0] + r[2] / 2, r[1] + r[3] / 2
                    if not (v[0] <= cx <= v[2] and v[1] <= cy <= v[3]):
                        out.append(f'{where}: a tap on the badge did not bring the room to the screen {[round(q) for q in r]}')
            if taps > 1:
                out.append(f'{where}: the "new" badge took {taps} taps' + (' and never cleared' if await p.ev("()=>__edge()") == f'g{k}' else ''))
            if not taps:
                r, v = await p.ev(ROOMRECT, box), await p.ev(VISIBLE)
                if not overlap(r, [v[0], v[1], v[2] - v[0], v[3] - v[1]]):
                    out.append(f'{where}: the room is off the screen with no badge to it {[round(q) for q in r]}')
            await p.step(90)
            if (await p.ev("()=>__gradMap()")).get('fresh', [1] * len(plots))[k]:
                out.append(f'{where}: still marked new after it was seen')
            if await p.ev("()=>__g().cam.user"):
                await p.ev("()=>document.getElementById('zFit').click()")
            await p.step(150)
            if await p.ev("()=>__edge()") == f'g{k}': out.append(f'{where}: the badge came back after Fit')
        await p.ctx.close()
        return out

    async def covered():
        """Block towers passes while the menu covers the lab through the whole show: still new after."""
        out, where = [], 'grad badge (show under a sheet)'
        p = await open_page(browser, None, unpassed(saves[250]), False)
        k = await p.ev("()=>__g().s.st.findIndex(x=>x.id==='tower')")
        await p.ev(f"()=>{{__g().s.grad[{k}]=1;document.getElementById('brand').click()}}"); await p.step(500)
        g = await p.ev("()=>__gradMap()")
        if river():  # there the show itself waits for the sheet to close, and is then seen whole
            if g['shown'][k] or await p.ev("()=>__passing()") >= 0: out.append(f'{where}: the show played under the menu')
            await calm_lab(p); await p.ev(PUT_AWAY); await p.step(500); g = await p.ev("()=>__gradMap()")
            if not g['shown'][k]: out.append(f'{where}: the menu closed, and Block towers\' show did not come')
            await p.step(200)
            if (await p.ev("()=>__gradMap()"))['fresh'][k] and await p.ev("()=>__edge()") != f'g{k}': out.append(f'{where}: still new after its show, with no badge to it')
            await p.ctx.close(); return out
        if not g['shown'][k]: out.append(f'{where}: Block towers did not pass')
        if not g.get('fresh', [0] * len(g['shown']))[k]: out.append(f'{where}: the show under the menu counted as seen')
        await p.ev(PUT_AWAY); await p.step(150)  # then seen where it stands, or the badge leads to it
        if (await p.ev("()=>__gradMap()")).get('fresh', [1])[k]:
            if await p.ev("()=>__edge()") != f'g{k}':
                out.append(f'{where}: still new after the menu closed, with no badge to it ({await p.ev("()=>__edge()")})')
            else:
                e = await p.ev(EDGE); await p.page.touchscreen.tap(e[0] + e[2] / 2, e[1] + e[3] / 2); await p.step(120)
                if (await p.ev("()=>__gradMap()"))['fresh'][k] or await p.ev("()=>__edge()") == f'g{k}': out.append(f'{where}: the badge stays after a tap')
        await p.ctx.close()
        return out
    got = await asyncio.gather(code(False), code(True), every(False), every(True), covered())
    out = [o for g in got for o in g]
    print('ui grad bdg  ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def credits(browser, saves):
    """The credits sheet, from the menu, carries the Apache 2.0 notice for content/arc.json word for word (its licence asks it)."""
    out = []
    p = await open_page(browser, None, saves[12], False)
    await p.ev("()=>document.getElementById('brand').click()"); await p.step(10)
    await p.ev("()=>document.getElementById('credBtn').click()"); await p.step(10)
    text = await p.ev("()=>document.getElementById('sheet').innerText")
    notice = json.load(open(os.path.join(HERE, 'content', 'arc.json')))['notice']
    if ' '.join(notice.split()) not in ' '.join(text.split()): out.append('credits: the ARC notice is not on the credits sheet')
    if 'Apache' not in text: out.append('credits: no licence named')
    await p.ctx.close()
    print('ui credits   ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


# A test-only training room after the shipped ones: a data entry (shaped like content/rooms.json) and a placeholder wall-screen drawer,
# handed to the page before it loads (src/ui/testrooms.ts). No other code knows about it.
NINTH = r"""window.__rooms = [{id: 'fixture', since: 'R1', task: 'sort', screen: 'fixture', plot: {x: 23.6, y: 31, w: 6, h: 4, door: 'top'}, loop: {self: 0.02}}];
window.__screens = {fixture: {draw(x, c, b, t, rev) { window.__ninthDrawn = (window.__ninthDrawn || 0) + 1;
  c.fillStyle = 'rgba(237,115,31,.5)'; c.fillRect(b.x, b.y, b.w * t, b.h); c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '8px monospace'; c.fillText('ninth room', b.x + 4, b.y + 12); }}};"""


async def ninth_room(browser, saves):
    """Rooms are data: a room after the shipped ones, from a data entry plus a drawer opens its plot, builds from its sheet, runs and draws its screen."""
    out = []
    p = await open_page(browser, None, saves[200], False, init=NINTH)
    k = len(json.load(open(os.path.join(HERE, 'content', 'rooms.json')))['rooms'])  # the test room goes after the shipped ones
    n = await p.ev("()=>__g().s.st.length")
    if n != k + 1: out.append(f'rooms: the test room did not join the list ({n} stations, {k} shipped)')
    await p.ev("()=>{const s=__g().s;s.c=new s.c.constructor(1e30);for(const x of s.st.slice(0,%d))x.built=true}" % k); await p.step(30)
    if not await p.ev("()=>visibleRooms().some(v=>v.id==='s%d'&&v.site)" % k): out.append('rooms: the test room\'s plot did not open')
    await p.ev("()=>openSite('s%d')" % k); await p.step(10)
    await p.ev("()=>document.getElementById('siteBtn').click()"); await p.step(120)
    built = await p.ev("()=>__g().s.st[%d].built" % k)
    if not built: out.append('rooms: the test room did not build from its plot\'s sheet')
    await p.ev("()=>{const s=__g().s,x=s.st[%d];x.auto=3;x.agents=4;x.T=new s.c.constructor(1e8);window.__ninthDrawn=0}" % k)
    t0 = await p.ev("()=>__g().s.st[%d].T.toNumber()" % k)
    await p.step(300)
    got = await p.ev("()=>({T:__g().s.st[%d].T.toNumber(),drawn:window.__ninthDrawn,depth:__g().derive(__g().s).loops[%d]})" % (k, k))
    if not got['T'] > t0: out.append(f'rooms: the test room does not train ({t0} -> {got["T"]})')
    if not got['drawn']: out.append('rooms: the test room\'s wall screen was never drawn')
    if not got['depth']: out.append('rooms: the test room\'s loop has no depth')
    await p.ev("()=>{const c=__g().cam;c.user=1;c.ts=c.s=1.1;c.ux=c.x=18*22;c.uy=c.y=31*22-380/1.1}"); await p.step(30)  # the picture looks at the room: it stands east of the training block, on ground nothing is kept for
    await p.page.screenshot(path=os.path.join(HERE, 'tests', 'out', 'ui-ninth-room.png'))
    await p.ev("()=>openRoom('s%d')" % k); await p.step(10)
    if not await p.ev("()=>document.getElementById('modal').classList.contains('show')"): out.append('rooms: the test room\'s sheet did not open')
    if await p.ev("()=>!!document.getElementById('xRow')"): out.append('rooms: a room with no exam (no `grad` in its entry) shows an exam row')
    await p.ctx.close()
    print(f"ui rooms     test room: built {built}, drawn {got['drawn']} times, loop depth {got['depth']} " + ('ok' if not out else 'FAIL'))
    return out


async def slow_pictures(browser, saves):
    """A slow phone, or a busy test machine, showed rooms with no furniture or people until the look's pictures were
    decoded (23 Dec 2026: a golden render caught it). With decoding slowed on purpose: no room is painted before the
    pictures are there, the header and the clock run meanwhile, and once they are there the rooms are painted furnished."""
    out = []
    p = await open_page(browser, None, saves[12], False, init="window.__slowPics=6000", wait=False)  # 6 s of the page's clock; opening a page runs about 2 s of it
    got = await p.ev("()=>({...__pics(),clock:document.getElementById('C').textContent})")
    if got['ready']: out.append('slow pictures: the check could not slow the decoding')
    if got['early']: out.append(f"slow pictures: {got['early']} rooms were painted before their furniture could be")
    await p.step(60)
    if got['clock'] == await p.ev("()=>document.getElementById('C').textContent"): out.append('slow pictures: the header stood still while the map waited')
    for _ in range(3000):  # decoding takes real time, the delay on top of it the page's own clock
        if await p.ev("()=>{__step(30,1000/60);return __pics().ready}"): break
        await asyncio.sleep(.02)
    await p.step(60)
    got = await p.ev("()=>__pics()")
    if got['early'] and not out: out.append(f"slow pictures: {got['early']} rooms were painted before their furniture could be")
    if got['drawn'] < 3: out.append(f"slow pictures: with the pictures there, only {got['drawn']} things stand on the map")
    await p.ctx.close()
    print('ui slow pics ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def picture_store(browser, saves):
    """The pictures kept of people and furniture have a ceiling (24 Dec 2026: a big lab left alone at home went from 5 MB of
    dyed people to 73 in eight minutes, and nothing ever let go of one; a phone closes a page that takes too much). Two game
    minutes of the 240 minute lab at home, where the old store reached 44 MB: the dyed people stay under 17 MB, and the
    pictures at the map's scale under 45, and the check saw enough different people to prove it."""
    out = []
    p = await open_page(browser, None, saves[240], False)
    KEPT = "()=>__pics().kept"
    most = {'dyed': 0, 'slots': 0}
    for _ in range(24):
        await p.ev("()=>__step(100,50)")
        k = await p.ev(KEPT)
        for n in most: most[n] = max(most[n], k[n] / 1e6)
    if k['made'] < 600: out.append(f"picture store: only {k['made']} people were dyed, so the check proves nothing")
    if most['dyed'] > 17: out.append(f"picture store: {most['dyed']:.0f} MB of dyed people are kept (17 at most)")
    if most['slots'] > 45: out.append(f"picture store: {most['slots']:.0f} MB of pictures at the map's scale are kept (45 at most)")
    await p.ctx.close()
    print(f"ui pic store dyed {most['dyed']:.0f} MB, at scale {most['slots']:.0f} MB, {k['made']} dyed " + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def desks_appear(browser, saves):
    """Rooms that fill (docs/ART.md): every desk bought is a desk that stands there, wrapped until somebody is hired; the
    first desks never move as the room grows; and nothing (robot, crate, pile, bench) stands on a desk or right in front
    of one. Read from what the 3D look stands in each room, for every room that has a place for more than two desks."""
    out = []
    DESKS = ('desk_n', 'desk_new', 'desk_off')
    state = lambda n: next((d for d in ('desk_new', 'desk_off', 'desk_n') if n == d or n.startswith(d + '_')), n)  # an easel, a bench with a stand or a building table is a desk too (desk_n_easel): the same three states
    for mins in (90, 240):
        p = await open_page(browser, None, saves[mins], False)
        rooms = await p.ev("()=>{const g=__g(),s=g.s;return s.st.map((x,k)=>x.built?'s'+k:null).filter(Boolean).concat(s.rooms.grading?['grading']:[])}")
        seen = 0
        for rid in rooms:
            site = rid != 'grading'
            setn = ("(a)=>{const s=__g().s,x=s.st[%d];x.lvl=a[0];x.res=a[1];return __fill('%s')}" % (int(rid[1:]), rid)) if site else \
                   ("(a)=>{const s=__g().s;s.rlvl.grading=a[0];s.graders=a[1];return __fill('grading')}")
            base, step = (2, 2) if site else (3, 3)
            async def fill(a): return [[state(b[0])] + b[1:4] + [b[0]] for b in await p.ev(setn, a)]
            small = await fill([0, base])
            big = await fill([1, base])
            full = await fill([1, base + step])
            d0, d1, d2 = ([b for b in L if b[0] in DESKS] for L in (small, big, full))
            if len(d1) <= len(d0): continue  # a room with no place for more desks yet (the other buildings follow)
            seen += 1
            if len(d1) != len(d0) + step: out.append(f'desks: {rid} at {mins} min shows {len(d1)} desks after {step} more were bought to {len(d0)}')
            if [b[1:3] for b in d1[:len(d0)]] != [b[1:3] for b in d0] and sorted(b[1:3] for b in d0) != sorted(b[1:3] for b in d1 if b[0] == 'desk_n'):
                out.append(f'desks: the first desks of {rid} move when more are bought')
            if sum(b[0] == 'desk_new' for b in d1) != step: out.append(f"desks: {rid} has {sum(b[0] == 'desk_new' for b in d1)} wrapped desks with {step} bought and nobody hired for them")
            if any(b[0] != 'desk_n' for b in d2): out.append(f'desks: {rid} still has a wrapped or bare desk with every desk staffed')
            late = await fill([9, base + 9 * step] if not site else [1, base + step])  # grading late in the game: benches and gates in
            for L in (big, full, late):
                for d in (b for b in L if b[0] in DESKS):
                    for b in L:
                        if b[0] in DESKS or b[0].startswith('chair'): continue
                        wide = 1.75 if b[0] == 'bench_long' else .3; half = .75 * d[3] + wide
                        if river() and '_' in d[4][5:]: half = (.2 if d[4].endswith('seat') else .55) + (.2 if b[0].startswith('robot') else wide)  # there most are stools and small tables, each as wide as its own picture
                        if abs(b[1] - d[1]) < half and -.4 < b[2] - d[2] < .95:
                            out.append(f'desks: {b[0]} stands on or in front of a desk in {rid} ({b[1]}, {b[2]} by the desk at {d[1]}, {d[2]})'); break
        if not seen: out.append(f'desks: no room at {mins} min had a place for more desks, so nothing was checked')
        await p.ctx.close()
    out = sorted(set(out))
    print('ui desks     ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def build_show(browser, saves):
    """The building show (23 Dec 2026): a room bought goes up in front of the player, in both looks, and the show is over
    before the camera's look at the new room ends, so it never holds the camera longer than the look does."""
    out = []
    for query in ('', '?flat'):
        p = await open_page(browser, None, saves[50], False, query=query)
        who = await p.ev("()=>{const s=__g().s;s.c=new s.c.constructor(1e30);const v=visibleRooms().find(v=>v.site);if(!v)return null;openSite(v.id);document.getElementById('siteBtn').click();return v.id}")
        if not who: out.append(f'build show ({query or "3D"}): no plot to build at 50 minutes'); await p.ctx.close(); continue
        await p.step(6)
        w = await p.ev("()=>__ways()")
        if who not in w['building']: out.append(f'build show ({query or "3D"}): {who} was bought and no show began')
        await p.step(int(w['lookSecs'] * 60) - 6)
        if (await p.ev("()=>__ways()"))['building']: out.append(f"build show ({query or '3D'}): the show is still playing when the camera's look ({w['lookSecs']} s) is over")
        await p.ctx.close()
    print('ui build show ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def traffic(browser, saves):
    """Corridor traffic follows the rates: run carts on a busy lab, and carts queue at a full grading office."""
    out = []
    p = await open_page(browser, None, saves[90], False)
    n = await p.ev("()=>__traffic()")
    if n['carts'] < 1: out.append('traffic: no run carts on the 90 minute lab')
    full = await p.ev("()=>{const g=__g();for(const x of g.s.st)if(x.built&&x.auto>=1)x.agents+=60;const G=g.derive(g.s);return G.sd.some(d=>d&&d.gradingFull)}")
    await p.step(1800)
    q = (await p.ev("()=>__traffic()"))['queued']
    if full and q < 1: out.append('traffic: the grading office is full but no carts queue outside it')
    if not full: out.append('traffic: could not fill the grading office to test the queue')
    # "unjudged" pops at the queue's end; it stays whole on the screen (Round 5b: "unjudg…" cut at the left edge)
    seen = [x for x in await p.ev(CANVAS_TEXT) if x['c'] == 'lc' and x['t'] == 'unjudged']
    if full and not seen: out.append('traffic: no "unjudged" shown while carts are turned away')
    vis = await p.ev(VISIBLE)
    for x in seen:  # inside the map window, not across the screen's edge
        if x['b'][0] / 2 < vis[0] or x['b'][2] / 2 > vis[2]: out.append(f'traffic: "unjudged" {[round(v / 2) for v in x["b"]]} runs past the map window {[round(v) for v in vis]}')
    await p.ctx.close()
    print(f"ui traffic   {n['carts']} carts, {q} queued when full " + ('ok' if not out else 'FAIL'))
    return out


DOTS = r"""() => { const g = __g(), c = g.cam, lab = document.getElementById('lab').getBoundingClientRect(), cv = document.getElementById('lc');
  __ctext.length = 0; __crec = true; __step(1, 1000/60); __crec = false; const d = __dots(), px = cv.getContext('2d');
  // the 3D look's wall screen is where it is tapped (its box among the room's taps is the one 2.55 tiles high), less the edge a tap is given
  const look3 = __ways().look3, scr3 = id => { const q = (__ways().taps[id] || []).find(b => Math.abs(b[3] - 2.55) < 1e-6); return q ? [((q[0] + .15) * 22 - c.x) * c.s + lab.left, ((q[1] + .5) * 22 - c.y) * c.s + lab.top, (q[2] - .3) * 22 * c.s, (q[3] - .6) * 22 * c.s] : null; };
  return { look3, on: d.on, full: d.full, quiet: d.quiet, names: __ways().names, z: c.s, cam: [c.x, c.y, c.s].map(v => +v.toFixed(3)), drawn: d.drawn.map(o => { const L = __lay[o.id], x = (o.x - c.x) * c.s, y = (o.y - c.y) * c.s, q = cv.getBoundingClientRect();
    const at = (dx) => [...px.getImageData(Math.round((x + dx + lab.left - q.left) * 2), Math.round((y + lab.top - q.top) * 2), 1, 1).data].slice(0, 3);
    return { id: o.id, cut: o.cut * c.s, bright: o.bright, x: x + lab.left, y: y + lab.top, r: o.r * c.s, ring: o.ring * c.s, right: ((L.x + L.w) * 22 - o.x) * c.s, down: (o.y - L.y * 22) * c.s, screen: look3 ? scr3(o.id) : __roomName(o.id) && /^s\d+$/.test(o.id) ? [(L.x * 22 + 8 - c.x) * c.s + lab.left, (L.y * 22 + 6 - c.y) * c.s + lab.top, (L.w * 22 - 16) * c.s, 43 * c.s] : null,
      rgb: at(0), edge: at(-o.r * c.s + .65) }; }) }; }"""
SELLS = r"""() => { const out = [];
  for (const v of visibleRooms()) { if (v.site) continue; openRoom(v.id);  // a row that says it adds nothing earns no dot
    if ([...document.querySelectorAll('#sheet button.up[data-u],#aBtn,#mBtn')].some(b => !b.disabled && !/adds nothing|changes almost nothing/.test(b.textContent) && !b.classList.contains('done'))) out.push(v.id); closeSheet(); }
  return out; }"""


async def buy_tens(browser, saves):
    """The owner's ask of 22 Dec 2026: with ten times the price of the next ten in hand, a row buys in tens, and its first press
    tops the item up to a whole ten. The row says how many and what they cost, a press buys just that, and nothing moves."""
    out = []
    p = await open_page(browser, None, saves[90], False)
    await no_toast(p)
    row = "()=>{const b=document.getElementById('u_graders'),r=b.getBoundingClientRect();return {t:b.innerText.replace(/\\s+/g,' '),n:__g().s.graders,c:__g().s.c.toNumber(),box:[r.x,r.y,r.width,r.height].map(Math.round)}}"
    fill = "([n,c])=>{const s=__g().s;s.graders=n;s.rlvl.grading=19;s.rv.graders=s.rv.ups.graders=true;s.c=new s.c.constructor(c)}"
    await p.ev(fill, [47, 2e5]); await p.ev("()=>openRoom('grading')"); await p.step(16)  # one costs $105K, ten $2.7M
    poor = await p.ev(row)
    if 'at once' in poor['t']: out.append(f"buy tens: with $200K the row reads {poor['t']!r}")
    await p.ev(fill, [47, 1e15]); await p.step(16)
    a = await p.ev(row)
    if '+3 at once' not in a['t']: out.append(f"buy tens: 47 graders and plenty of money, but the row reads {a['t']!r}")
    out += ['buy tens: ' + m for m in await p.ev(CLIP, ['#sheet'])]
    x, y, w, h = a['box']
    await p.page.touchscreen.tap(x + w / 2, y + h / 2); await p.step(16)
    b = await p.ev(row)
    if b['n'] != 50 or '+10 at once' not in b['t']: out.append(f"buy tens: a press on '+3' leaves {b['n']} graders and a row that reads {b['t']!r}")
    if b['box'] != a['box'] or a['box'] != poor['box']: out.append(f"buy tens: the row moved ({poor['box']}, {a['box']}, {b['box']})")
    return out


async def buy_fives(browser, saves):
    """AI agents and automated graders come in fives once ten stand (docs/ideas/FIRST-JOB.md), and the row says how many a press buys
    before it is pressed: while the money is short of all five, once it is there, and beside the tens. Nothing moves."""
    out = []
    p = await open_page(browser, None, saves[90], False)
    await no_toast(p)
    for what, first, grow, room, row, own, fill in (
            ('automated graders', 300, 1.16, "openRoom('grading')", 'u_bots', 's.bots', "s.bots=n;s.tier=Math.max(2,s.tier);s.rlvl.grading=19;s.racks=200;s.rv.ups.bots=true"),
            ('AI agents', 30, 1.18, "openRoom('s0')", 'u_agents@0', 's.st[0].agents', "s.bots=0;s.racks=200;s.graders=5000;for(const x of s.st)x.agents=0;s.st[0].agents=n;s.st[0].auto=Math.max(1,Math.min(2,s.st[0].auto));s.rv.ups['agents@0']=true")):
        put = "([n,c])=>{const s=__g().s;" + fill + ";s.c=new s.c.constructor(c)}"
        read = "(id)=>{const b=document.getElementById(id),r=b.getBoundingClientRect(),s=__g().s;return {t:b.innerText.replace(/\\s+/g,' '),n:%s,off:b.disabled,box:[r.x,r.y,r.width,r.height].map(Math.round)}}" % own
        await p.ev(put, [12, 1e12]); await p.ev('()=>' + room); await p.step(40); boxes = []
        for n, purse, says, off, after in ((9, 3, None, False, 10), (12, 3, '+5 needs', True, 12), (12, 12, '+5 at once', False, 17), (12, 1e5, '+8 at once', False, 20)):
            await p.ev(put, [n, first * grow ** n * purse]); await p.ev('()=>' + room)  # laid out again at once, before the lab earns anything
            a = await p.ev(read, row); boxes.append(a['box']); name = f'buy fives: {n} {what} and the money for {purse} of them'
            if (says and says not in a['t']) or (not says and re.search(r'\+\d+ (needs|at once)', a['t'])): out.append(f"{name}: the row reads {a['t']!r}")
            if a['off'] != off: out.append(f"{name}: the row can{'not' if a['off'] else ''} be pressed")
            out += [f'{name}: ' + m for m in await p.ev(CLIP, ['#sheet'])]
            if not off:
                await p.ev("(id)=>document.getElementById(id).click()", row); b = await p.ev(read, row)
                if b['n'] != after: out.append(f"{name}: a press leaves {b['n']}, not {after}")
        if row.startswith('u_agents'):  # the graders can judge one more agent and not five: one at a time, and the row says why
            a = None
            for graders in range(0, 200):
                await p.ev(put, [12, first * grow ** 12 * 12]); await p.ev("(n)=>{const s=__g().s;s.graders=n;s.tier=0;s.bots=0}", graders); await p.ev('()=>' + room); a = await p.ev(read, row)
                if 'few graders' in a['t']: break
            boxes.append(a['box']); out += ['buy fives, few graders: ' + m for m in await p.ev(CLIP, ['#sheet'])]
            await p.page.screenshot(path=os.path.join(HERE, 'tests', 'out', 'ui-fives-few.png'))
            if 'one: few graders' not in a['t'] or a['off']: out.append(f"buy fives: with too few graders for five the row reads {a['t']!r}")
            else:
                await p.ev("(id)=>document.getElementById(id).click()", row); b = await p.ev(read, row)
                if b['n'] != 13: out.append(f"buy fives: with too few graders a press leaves {b['n']} agents, not 13")
            # the same with the money for a ten: it waits for the graders too (the owner, 24 Dec 2026), and until they can judge it a press buys five, or one
            for n, says, after in ((20, '+5: few graders', 25), (20, 'one: few graders', 21), (4, 'one: few graders', 5)):
                for graders in range(0, 400):
                    await p.ev(put, [n, first * grow ** n * 1e5]); await p.ev("(n)=>{const s=__g().s;s.graders=n;s.tier=0;s.bots=0;s.rlvl.grading=99}", graders); await p.ev('()=>' + room); a = await p.ev(read, row)
                    if says in a['t']: break
                boxes.append(a['box']); out += [f'buy tens, {says}: ' + m for m in await p.ev(CLIP, ['#sheet'])]
                if says not in a['t'] or a['off']: out.append(f"buy tens: no number of graders makes the row say {says!r}; the last reads {a['t']!r}"); continue
                await p.page.screenshot(path=os.path.join(HERE, 'tests', 'out', f'ui-tens-few-{after}.png'))
                await p.ev("(id)=>document.getElementById(id).click()", row); b = await p.ev(read, row)
                if b['n'] != after: out.append(f"buy tens: the row says {says!r} and a press leaves {b['n']} agents, not {after}")
        if len({tuple(b) for b in boxes}) > 1: out.append(f'buy fives: the row for {what} moves ({boxes})')
        await p.page.screenshot(path=os.path.join(HERE, 'tests', 'out', f"ui-fives-{row[2:6]}.png"))
        await p.ev('()=>closeSheet()')
    return out


async def new_lab(browser, saves):
    """A lab begun with the bench closed (starting over, a new universe) had no bench and no button for it until three cards
    were graded (founder, 22 Dec 2026): it begins with the bench open, and a closed bench always has its button."""
    out = []
    shown = "()=>{const up=id=>{const e=document.getElementById(id);return !e.closest('.hid')&&e.getBoundingClientRect().height>0};return {t:__g().s.t,rounds:__g().s.rounds,bench:up('bench'),button:up('revBtn')}}"
    for what, press in (('starting over', "()=>{document.getElementById('brand').click();document.getElementById('resetBtn').click();document.getElementById('mOk').click()}"),
                        ('a new universe', "()=>{showEnding('honest');document.getElementById('newU').click()}")):
        p = await open_page(browser, None, saves[90], False)
        await p.ev(press); await p.step(10)
        a = await p.ev(shown)
        if a['t'] > 60 or a['rounds']: out.append(f'new lab: {what} began no new lab ({a})')
        if not a['bench']: out.append(f'new lab: {what} with the bench closed begins with no bench ({a})')
        await p.step(120); await p.ev("()=>{closeSheet();if(__g().ui.open)document.getElementById('bhd').click()}"); await p.step(4)
        b = await p.ev(shown)
        if b['bench'] or not b['button']: out.append(f'new lab: after {what}, the bench closed before a card is graded leaves no button for it ({b})')
        await p.ctx.close()
    print('ui new lab   ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def lounge(browser, saves):
    """The lounge is a place people go (founder's cuts, 22 Dec 2026: it stayed when the domain experts went): on the 200
    minute lab, within four minutes somebody sits there with a coffee, and never more people than it has chairs."""
    out, most = [], 0
    p = await open_page(browser, None, saves[200], False)
    if not await p.ev("()=>!!__g().s.rooms.lounge"): out.append('lounge: the 200 min save has no lounge (the check needs one)')
    for _ in range(48): await p.step(300); most = max(most, await p.ev("()=>__resting('lounge')"))
    if not 1 <= most <= 8: out.append(f'lounge: in four minutes at most {most} people sat in its 8 chairs')
    await p.ctx.close()
    print(f'ui lounge    {most} at once ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def load_over(browser, saves):
    """A save loaded over another kept the old racks' GPU generation until the next GPU buy (founder, 22 Dec 2026): the
    racks show the loaded lab's at once, newer or older, with no refit."""
    out = []
    p = await open_page(browser, None, saves[90], False)
    later = json.loads(saves[90]); later['s']['gpu'] = later['s'].get('gpu', 0) + 3
    for gpu, code in ((later['s']['gpu'], json.dumps(later)), (later['s']['gpu'] - 3, saves[90])):
        why = await p.ev("c=>importSave(c)", code); await p.step(30)
        got = await p.ev("()=>({gen:__g().racks.gen,refit:__g().racks.refit})")
        if why or got != {'gen': gpu + 1, 'refit': 1}: out.append(f'load over: a save with GPU generation {gpu + 1} loaded over another shows racks of {got} {why or ""}')
    await p.ctx.close()
    print('ui load over ' + ('ok' if not out else f'FAIL ({len(out)})'))
    return out


async def workshop(browser, saves):
    """The robot workshop on the map (docs/founder/PLAN.md, part 3; src/ui/workshop.ts). The first robot's walk into the player's office waits while a round is being
    played, happens once, stands on the visitor's side of the desk, lets no event card open over it, and never moves the camera: it is where the same lab's camera is without the walk, frame by frame. Every robot the rules count is on the
    line, in an order or on the grass, after a save and a load too, and what stands is never further built than the robots sent. Nobody uses a thing before it
    is finished, and somebody does once it is. A tap on an outline points the robots at it and moves nothing in the layout; a tap on the shed opens its
    sheet, whole, with buttons big enough for a thumb. The plot's announcement is a button that takes the view to the plot and its price. At normal speed a robot
    sent to a job is seen all the way there, and a finished job leaves its line in the log."""
    out = []
    def lab(shed, extra=''):  # the 100 minute lab with a workshop in this state
        o = json.loads(saves[100]); s = o['s']; s['rv']['shed'] = True; s['shed'] = {'price': '76000000', 'at': s['t'] - 9000, 'made': 0, 'part': .1, 'line': 0, 'wait': 0, 'sent': {}, **shed}; s['roundT'] = 1e6; o['ui']['open'] = False
        return json.dumps(o)
    cam = "()=>{const c=__g().cam;return [c.x,c.y,c.s,c.user]}"
    hello = "()=>__works().walkers.filter(q=>q.to==='hello')"
    whole = "()=>{const w=__g().s.shed,n=Object.values(w.sent).reduce((a,b)=>a+b,0),h=__works();return w.made===w.line+n+w.wait&&Object.keys(h.here).every(k=>h.here[k]<=(w.sent[k]||0))}"
    first = {'made': 1, 'line': 1}
    # the first walk: not during a round
    p = await open_page(browser, None, lab(first), True)
    await p.ev("()=>{const g=__g();g.s.shed.hello=undefined;g.s.roundT=0}")
    await p.step(5); held = playing = 0
    for _ in range(20):
        await p.step(30)
        if await p.ev("()=>{const g=__g();return g.ui.open&&!!g.round&&!g.round.wait}"):
            playing += 1; held += 0 if await p.ev(hello) else 1
    if playing < 5: out.append(f'workshop: a round was in play on only {playing} looks of 20, so the walk had nothing to wait for')
    await p.ctx.close()
    # the walk, beside the same lab without it
    a, b = await open_page(browser, None, lab(first), False), await open_page(browser, None, lab({**first, 'hello': 2}), False)
    top = 99; seen = met = early = False; spot = None
    for _ in range(130):
        await a.step(60); await b.step(60)
        ca, cb, h = await a.ev(cam), await b.ev(cam), await a.ev(hello)
        if max(abs(x - y) for x, y in zip(ca, cb)) > .01: out.append(f'workshop: the first robot\'s walk moves the camera: {ca} beside {cb}'); break
        if h:
            seen = True; top = min(top, h[0]['y'])
            if h[0]['wait'] and not h[0]['back']: met = True; spot = h[0]['x'], h[0]['y']; early |= bool(await a.ev("()=>__g().ui.notes.some(n=>n.k==='robotHello')"))
        if await a.ev(whole) is not True: out.append('workshop: a robot is lost or made up during the walk'); break
        if seen and not h: break
    desk, side, front = (2.4 + 2.5, 4.8, 6.4) if not river() else (4.8 + 2.7, 5.4, 9.7)  # the desk's foot: the player sits north of it; the room's far wall, and its front
    if not spot or not (0 < spot[0] < side and desk < spot[1] < front) or top < desk: out.append(f'workshop: the first robot did not stand in the office on the visitor\'s side of the desk (stood at {spot}, came as far as y {top})')
    if not met or early or not await a.ev("()=>__g().ui.notes.some(n=>n.k==='robotHello')"): out.append(f'workshop: the log line about the first robot comes as it turns to leave, not before (stood there: {met}, too early: {early})')
    if await a.ev(hello) or await a.ev("()=>__g().s.shed.hello") != 2: out.append('workshop: the first robot did not come home, or would walk again')
    await a.step(1200)
    if await a.ev(hello): out.append('workshop: the first robot walked up twice')
    await a.ctx.close(); await b.ctx.close()
    # an event card and the visit: one that is up when the robot comes to the door keeps it outside, and one that falls due while it is inside waits until it has left
    p = await open_page(browser, None, lab(first), False)
    r = await p.ev("""()=>{const W=()=>__works(),h=()=>W().walkers.find(q=>q.to==='hello'),card=()=>document.getElementById('evc').classList.contains('show'),go=(n,f)=>{for(let i=0;i<n;i++){if(f())return true;__step(1,16);}return false;},in_=()=>{const q=h();return !!q&&q.y<W().door.yIn+.4&&q.x>0&&q.x<4.8};
        const out={};if(!go(9000,()=>h()&&W().visiting))return {why:'it never came to the door'};out.put=__event('paperDeadline',true);out.over=0;out.held=0;go(4000,()=>{if(card()&&in_())out.over++;if(card()&&h().still)out.held++;return !card();});
        if(!go(2000,in_))return {...out,why:'it never went in'};__eventDue();out.under=0;go(4000,()=>{if(card())out.under++;return !W().visiting;});out.left=!W().visiting;out.then=go(600,card);return out;}""")
    if r.get('why') or not r['put'] or r['over'] or not r['held'] or r['under'] or not r['left'] or not r['then']: out.append(f'workshop: an event card and the first robot\'s visit meet: {r}')
    await p.ctx.close()
    # the plot's announcement: a tap on it shows the plot, its price in the clear part of the window; until it has been seen the badge leads there too
    o = json.loads(saves[100]); o['s']['rv'].pop('shed', None); o['s'].pop('shed', None); o['s']['rv'].update(last=0, dotSeen=True); o['s']['roundT'] = 1e6; o['ui']['open'] = False
    p = await open_page(browser, None, json.dumps(o), False); up = "()=>{const t=document.getElementById('toast');return /railway|by the river/.test(t.textContent)&&t.classList.contains('show')}"
    for _ in range(120):
        await p.step(20)
        if await p.ev(up): break
    await p.step(20)
    if not await p.ev(up) or not await p.ev("()=>document.getElementById('toast').classList.contains('go')"): out.append('workshop: the plot is not announced, or its announcement is no button')
    else:
        x, y = await p.ev("()=>{const r=document.getElementById('toast').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}"); await p.page.touchscreen.tap(x, y); await p.step(150)
        r = await p.ev("()=>{const c=__g().cam,b=__works().plot,L=document.getElementById('lab').getBoundingClientRect(),Y=q=>(q*22-c.y)*c.s+L.y,X=q=>(q*22-c.x)*c.s+L.x;return [X(b.x),X(b.x+b.w),Y(b.y),Y(b.y+b.h+1.4),document.querySelector('.zoom').getBoundingClientRect().top,document.getElementById('modal').classList.contains('show')]}")
        if r[0] < 0 or r[1] > 390 or r[2] < 150 or r[3] > r[4] or r[5]: out.append(f'workshop: a tap on the plot\'s announcement does not show the plot with its price: {r}')
    await p.ctx.close()
    # at normal speed every robot on its way to a job is there on every frame until it arrives: a round of frames as uneven as a phone's
    p = await open_page(browser, None, lab({'made': 10, 'line': 4, 'sent': {'jetty': 3}, 'wait': 3, 'hello': 2}), False)
    await p.ev("()=>{__tapWorks('canopy')}")
    r = await p.ev("""()=>{const at={};let lost=0,far=0,came=0,out=0;for(let i=0;i<9000&&came<3;i++){__step(1,[16,17,33,16,8][i%5]);const W=__works().walkers.filter(q=>q.to==='canopy'),now=new Set(W.map(q=>q.no));
        for(const n in at)if(!now.has(+n)){if(at[n]>.2)lost++;else came++;delete at[n];}for(const q of W){if(at[q.no]==null)out++;at[q.no]=q.left;far=Math.max(far,q.left);}}return {lost,far,came,out,line:document.getElementById('logT').textContent,notes:__g().ui.notes.map(n=>n.k)}}""")
    if r['lost'] or r['came'] != 3 or r['out'] != 3 or r['far'] < 20: out.append(f"workshop: robots sent to a job are not seen on the way there: {r['lost']} vanished, {r['came']} of 3 arrived, {r['out']} set out")
    if 'builtRoof' not in r['notes'] or 'builtJetty' not in r['notes']: out.append('workshop: a finished job leaves no line in the log')
    await p.ctx.close()
    # taps, the layout and the sheet
    p = await open_page(browser, None, lab({'made': 6, 'line': 4, 'wait': 2, 'hello': 2}), False)
    at = "(id)=>{const c=__g().cam,b=__works().sites[id],L=document.getElementById('lab').getBoundingClientRect();return [((b.x+b.w/2)*22-c.x)*c.s+L.x,((b.y+b.h*.6)*22-c.y)*c.s+L.y]}"
    boxes = await p.ev(BOXES); x, y = await p.ev(at, 'canopy')
    if not (0 < x < 390 and 160 < y < 780): out.append(f'workshop: the roof\'s outline is off the home view, at {x:.0f}, {y:.0f}')
    await p.page.touchscreen.tap(x, y); await p.step(30)
    if await p.ev("()=>__g().s.shed.on") != 'canopy': out.append('workshop: a tap on the roof\'s outline does not point the robots at it')
    if await p.ev("()=>document.getElementById('modal').classList.contains('show')"): out.append('workshop: a tap on an outline opened a sheet')
    out += [f'workshop: a tap on an outline moves the layout: {d}' for d in diff(boxes, await p.ev(BOXES))]
    use = "(id)=>[...__strolls().filter(q=>q[3]!==3&&q[4].startsWith(id)),...__outdoors().out.filter(q=>q.seat.startsWith(id))].length"
    done = used = 0
    for i in range(110):
        await p.step(60)
        n = await p.ev("()=>__works().here.canopy||0"); u = await p.ev(use, 'canopy')
        if n < 3 and u: out.append(f'workshop: somebody makes for the roof with {n} of its 3 robots there'); break
        if await p.ev(whole) is not True: out.append('workshop: the robots do not add up'); break
        if n >= 3: done = 1; used += u
        if used: break
        if i == 40: await p.ev("()=>{__g().s.shed.wait+=1;__g().s.shed.made+=1;__g().s.shed.sent.canopy=3;__g().s.shed.wait-=1;delete __g().s.shed.on}") # the third is made now, not in a minute's time
    if not done: out.append('workshop: the roof was never finished')
    save = await p.ev("()=>JSON.stringify({s:{...__g().s,events:[]},ui:__g().ui})"); await p.ctx.close()
    q = await open_page(browser, None, save, False)
    if await q.ev(whole) is not True or await q.ev("()=>JSON.stringify(__works().here.canopy)") != '3': out.append('workshop: a saved workshop loads as another one')
    for name, shed in (('building', None), ('for sale', "delete __g().s.shed.at;__g().s.shed.price=__g().s.c.mul(.5);")):
        if shed: await q.ev('()=>{' + shed + '}')
        await q.ev("()=>__tapWorks('shed')"); await q.step(20)
        r = await q.ev("""()=>{const s=document.getElementById('sheet'),R=s.getBoundingClientRect();return{over:s.scrollHeight-s.clientHeight,small:[...s.querySelectorAll('.wko,#wkB')].map(b=>b.getBoundingClientRect()).filter(b=>b.width<44||b.height<44||b.bottom>R.bottom+1||b.right>R.right+1).length,n:s.querySelectorAll('.wko,#wkB').length}}""")
        if r['over'] > 1 or r['small'] or not r['n']: out.append(f'workshop: the sheet ({name}) is cut off, or has a small button or none: {r}')
        await q.ev("()=>closeSheet()")
    await q.ctx.close()
    print('ui workshop  ' + ('ok (the walk, the visit, the plot, the way to a job, the taps, who uses it, the sheet)' if not out else f'FAIL ({len(out)})'))
    return out


async def buy_dots(browser, saves):
    """The owner's ask of 22 Dec 2026: a dot in the same corner of every room whose sheet has a button that buys, and of no
    other: full where something matters now, an outline where nothing does. On screen it is whole, about the same size at every zoom and clear of all map text and of the wall
    screens; it comes and goes without moving the page or the camera, and a tap on it opens its room."""
    out, kinds, count, tapped = [], set(), 0, 0
    for m in (12, 90, 200, 240) if not river() else (12, 30, 50, 90, 200, 240):
        p = await open_page(browser, None, saves[m], False)
        await no_toast(p)
        sells = await p.ev(SELLS)
        for zoom in ('home', 'out', 'in'):
            if zoom != 'home':
                await p.ev("(z)=>{for(let i=0;i<(z==='out'?4:7);i++)document.getElementById(z==='out'?'zOut':'zIn').click()}", zoom)
                await p.step(90)
            d, at = await p.ev(DOTS), f'buy dots ({m} min, {zoom})'
            if sorted(d['on']) != sorted(sells):
                out.append(f'{at}: dots on {sorted(d["on"])}, but the sheets that sell are {sorted(sells)}')
            if river():  # there a dot stands after the room's name, only where something matters, and never beside a tag or a slip: it says the same
                ids = [o['id'] for o in d['drawn']]; shown = lambda n: n and (n[0] * 22 - d['cam'][0]) * d['z'] > 2 and ((n[0] + n[2]) * 22 - d['cam'][0]) * d['z'] < 372 and 130 < (n[1] * 22 - d['cam'][1]) * d['z'] < 540
                if set(ids) - set(d['full']): out.append(f"{at}: dots by {sorted(set(ids) - set(d['full']))}, where nothing matters")
                if set(ids) & set(d['quiet']): out.append(f"{at}: dots by {sorted(set(ids) & set(d['quiet']))}, which have a tag or a slip")
                lack = [q for q in d['full'] if q not in ids and q not in d['quiet'] and shown(d['names'].get(q))] if zoom != 'out' else []
                if lack: out.append(f'{at}: no dot by {lack}, where something matters')
                count += len(ids)
            elif zoom != 'in' and len(d['drawn']) < min(3, len(sells)):
                out.append(f'{at}: only {len(d["drawn"])} of {len(sells)} dots are drawn')
            texts = [t for t in await p.ev("()=>__ctext") if t['c'] == 'lc' and POP_FONT not in t['font']]
            for o in d['drawn']:
                R, who = o['r'] + o['ring'], f'{at}: the dot of {o["id"]}'
                if not 3.2 <= o['r'] <= 9:
                    out.append(f'{who} is {o["r"]:.1f} px in radius')
                if river():
                    n = d['names'].get(o['id']); gap = o['x'] - ((n[0] + n[2]) * 22 - d['cam'][0]) * d['z'] - 10 if n else 99
                    if not -2 < gap < 14: out.append(f'{who} stands {gap:.0f} px from the end of its name')
                elif abs(o['right'] - o['cut'] - 2.7 * d['z']) > .5 or not -7 <= o['down'] - o['cut'] <= 8.5:  # `cut`: how far in the wall stands where the corner is cut or rounded
                    out.append(f'{who} is not on its top right corner ({o["right"]:.1f} in, {o["down"]:.1f} down)')
                if o['x'] + R < 0 or o['x'] - R > 390:
                    continue
                # bright: orange through; faint: a dark middle in a dimmer orange outline
                if not (o['rgb'][0] > 200 and 80 < o['rgb'][1] < 150 and o['rgb'][2] < 80 if o['bright'] else max(o['rgb']) < 60 and o['edge'][0] > 110 and o['edge'][0] > 2 * o['edge'][2]):
                    out.append(f'{who} is not drawn {"bright" if o["bright"] else "faint"} over the map: {o["rgb"]}, edge {o["edge"]}')
                kinds.add(o['bright'])
                box = [o['x'] - R, o['y'] - R, 2 * R, 2 * R]
                near = lambda b: math.hypot(max(b[0] - o['x'], 0, o['x'] - b[0] - b[2]), max(b[1] - o['y'], 0, o['y'] - b[1] - b[3]))
                for t in texts:
                    b = [v / 2 for v in t['b']]
                    if near([b[0], b[1], b[2] - b[0], b[3] - b[1]]) < R - .25:
                        out.append(f'{who} is on the text "{t["t"][:24]}"')
                # flat look: the whole dot is clear of the wall screen. The 3D look's screen stands the width of the back wall,
                # to half a tile from the corner, so no dot of this size can be whole and clear of it: there its middle is off
                # the screen (it laps the screen's corner by up to its radius) and, as in both looks, it is on no words
                if o['screen'] and near(o['screen']) < (1 if d['look3'] else R - 1):
                    out.append(f'{who} is on its wall screen')
                out += clear_of(box, [v for v in await p.ev(OVERLAYS) if v[0] in ('HUD', 'zoom pill', 'bench button')], who)
        # it comes and goes, and nothing else moves
        await p.ev("()=>{__g().cam.user=0;__step(240,1000/60);%s}" % ("document.getElementById('zOut').click()" if not river() else "const c=__g().cam;c.user=1;c.ts=c.s;c.ux=c.x;c.uy=c.y"))  # (on the river a step out leaves the rooms' names, and the dots with them, to the areas')  # the player's camera, so no hint moves it; one step out, since on the view of everything a tap flies to the building
        await p.step(120)
        a, boxes = await p.ev(DOTS), await p.ev(BOXES)
        await p.ev("()=>{const s=__g().s;s.c=new s.c.constructor(0);s.pause=60}")  # broke, and an audit holds the income
        await p.step(75)
        b = await p.ev(DOTS)
        if not (a['drawn'] or river() and not set(a['full']) - set(a['quiet'])) or b['drawn']:
            out.append(f'buy dots ({m} min): {len(a["drawn"])} dots, and {len(b["drawn"])} with no money')
        if a['cam'] != b['cam']:
            out.append(f'buy dots ({m} min): the camera moved as the dots went: {a["cam"]} -> {b["cam"]}')
        out += [f'buy dots ({m} min): {x}' for x in diff(boxes, await p.ev(BOXES))]
        # a tap on the dot is a tap on the room
        o = next((d for d in reversed(a['drawn']) if 20 < d['x'] < 370), None)
        if not o and not river(): out.append(f'buy dots ({m} min): no dot in view to tap')
        if not o: await p.ctx.close(); continue
        tapped += 1; await p.page.touchscreen.tap(o['x'], o['y'])
        await p.step(4)
        got = await p.ev("()=>__sheetOf()")
        if not got or (got['id'] or f's{got["k"]}') != o['id']:
            out.append(f'buy dots ({m} min): a tap on the dot of {o["id"]} opened {got}')
        await p.ctx.close()
    if river() and (count < 6 or tapped < 3): out.append(f'buy dots: only {count} dots were looked at and {tapped} tapped')
    if kinds != {True, False} and not (river() and kinds == {True}):  # the river draws no outline for small change
        out.append(f'buy dots: only {kinds} seen (True bright, False faint)')
    print('ui buy dots  ' + ('ok (12, 90, 200 and 240 min; home, out, in)' if not out else f'FAIL ({len(out)})'))
    return out


class _TaskOut:
    """Stands in for sys.stdout while the checks run at once: each check's lines go to its own buffer (the task's
    context), so run() prints them in the listed order, exactly as when the checks ran one after another."""
    def __init__(self, real):
        import contextvars
        self.real, self.buf = real, contextvars.ContextVar('ui_check_out', default=None)

    def write(self, s):
        b = self.buf.get()
        return b.write(s) if b is not None else self.real.write(s)

    def flush(self):
        self.real.flush()


# On the river (run(), on_river) every check here runs too, but for two kinds. SAME: it looks at the bench, a sheet or a sum, which know nothing of the map, so its answer can't differ.
SAME = {'load_over', 'time_away', 'buy_tens', 'buy_fives', 'record_chips', 'bench_styles', 'bench_result', 'bench_warns', 'bench_rounds', 'round_event', 'event_price', 'why_disabled', 'machine_power', 'opening_words',
        'compute_gauge', 'reveal_tell', 'row_details', 'room_heads', 'chip_slots', 'notes_log', 'silent_notes', 'trick', 'credits', 'messy', 'flat_look', 'look_table', 'fibre'}
# OWN: the river has a check of its own that asks the same, in tests/river_check.py.
OWN = {'zoom_far': 'nothing: this one looks at both maps by itself', 'bus': 'omnibus', 'trains': 'arrivals (the staff), boat (the racks), halls (where they stand)'}
# NOT_YET: it asks after a place of today's map, and has to be given the river's. A name leaves this list when it passes there; none is to be asked less than it asks here.
NOT_YET = {}


async def at_once(checks, jobs=None):
    """Runs the checks (functions returning a coroutine) at once, at most `jobs` at a time (UI_JOBS, default 4), and
    returns [(result, printed text)] in the listed order. A check that raises returns its error as a problem."""
    import io
    gate, out = asyncio.Semaphore(jobs or int(os.environ.get('UI_JOBS', '4'))), _TaskOut(sys.stdout)

    async def one(check):
        async with gate:
            buf, t0 = io.StringIO(), time.monotonic()
            out.buf.set(buf)  # this task's own context: its prints land in buf
            try:
                return await check(), buf.getvalue()
            except Exception as e:  # a check that throws fails, with its lines so far, and the others still report
                return [f'check raised {type(e).__name__} in {getattr(check, "what", "a check")}: {e}'], buf.getvalue()
            finally:
                if os.environ.get('UI_TIMES'): out.real.write(f'{time.monotonic() - t0:6.1f} s  {getattr(check, "what", "")}\n')  # what a check costs, to deal them out by
    sys.stdout = out
    try:
        return await asyncio.gather(*(one(c) for c in checks))
    finally:
        sys.stdout = out.real


async def run(browser, url=None, first=(), checks=True, share=None, on_river=False):
    """Every check opens its own page on the virtual clock, so they run at once (at_once); the report prints in the
    listed order. `checks`: False runs only `first` (test.py --part smoke).
    `share`: (which, of how many) runs every so-manieth check, starting with that one, counted from 0 (test.py --part ui-1, ui-2, ui-3). `first`: more checks (test.py's smoke tests, returning True when they pass) to run in the same
    pool and report before these. The frame-time check runs last, on its own.
    `on_river`: the same checks, on the river (test.py --part map), all but those NOT_YET names."""
    def state(m, *more):
        return subprocess.run(['node', 'src/sim/state.ts', str(m), *more, '--seed', str(golden.SEED)], cwd=HERE, text=True, capture_output=True, check=True).stdout.strip()
    mins = (6, 12, 18, 30, 45, 50, 90, 100, 190, 200, 240, 250, 330)
    *got, plot = await asyncio.gather(*(asyncio.to_thread(state, m) for m in mins), asyncio.to_thread(state, 240, '--plot', '8'))
    saves = dict(zip(mins, got)); saves['plot 8'] = plot

    async def scenes(name, save):
        got = await scene(browser, url, name, save)
        print(f'ui {name:9} ' + ('ok' if not got else f'FAIL ({len(got)})'))
        return got
    def named(what, f):
        f.what = what; return f
    todo = [named(name, lambda name=name, save=save: scenes(name, save)) for name, save in [('fresh', None)] + [(f'save{m}m', saves[m]) for m in saves if m not in (18, 30, 45, 50, 100, 190, 240, 250, 'plot 8')]]
    todo += [named(f.__name__, lambda f=f: f(browser, saves)) for f in (camera, new_lab, load_over, lounge, time_away, buy_dots, buy_tens, buy_fives, frontier, zoom_far, zoom_labels, early_return, wall_tag, record_chips, tired, overlays, traffic, slow_pictures, picture_store, desks_appear, build_show, ninth_room, campus, trains, no_train_inside, keeps_to_ways, grounds_hold, look_taps, look_table, flat_look, fit_cycle, pinch_lift,
                                                     plant, weather, bus, inspector, crawler, messy, fibre, bench_styles, bench_result, bench_warns, bench_rounds, round_campus, round_event, exam_row, exam_scene,
                                                     grad_map, grad_queue, grad_event, event_waits, bench_foot, next_taps, event_price, toast_slots, exam_room, why_disabled, machine_power, opening_words, gauge_taps, compute_gauge, reveal_tell, small_text, row_details, next_step_1, next_step_2, next_step_3, hint_waits, room_heads, chip_slots, sheet_top, ending_opens, round_first, story_first, grad_badge, campus_views, outdoors, standing_picture, fullscreen, credits, notes_log, note_after, silent_notes, trick, workshop)]
    if on_river:
        def there(check):
            async def go():
                MAP.set('?river'); return await check()
            go.what = getattr(check, 'what', ''); return go
        names = {getattr(c, 'what', '') for c in todo}; skip = SAME | set(OWN) | set(NOT_YET); stale = sorted(skip - names)
        if stale: return print('on the river: these are no checks:', stale) or False
        todo = [there(c) for c in todo if c.what not in skip]
    if share is not None:
        todo = todo[share[0]::share[1]]
    results = await at_once(list(first) + (todo if checks else []))
    ok, problems = True, []
    for i, (got, text) in enumerate(results):
        sys.stdout.write(re.sub(r'(?m)^ui ', 'on the river: ui ', text) if on_river else text)
        if i < len(first):
            ok &= got is True
            if isinstance(got, list):  # it raised
                problems += got
        else:
            problems += ['on the river: ' + x for x in got] if on_river else got
    sys.stdout.flush()
    if checks and not on_river and (share is None or share[0] == 0):
        problems += await frame_time(browser, saves)
    problems += [f'page error: {m}' for m in dict.fromkeys(PAGE_ERRORS)]
    for m in problems:
        print('  ' + m)
    return ok and not problems


async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        opts = {'executable_path': CHROME} if os.path.exists(CHROME) else {}
        browser = await p.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files', '--font-render-hinting=none'], **opts)
        ok = await run(browser)
        await browser.close()
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    asyncio.run(main())
