"""How many taps the same shopping takes, by each way of buying on the river. One rule for all: every GLANCE seconds of the lab's time
whatever matters and can be paid for is bought (the rule behind the dots, src/sim/offers.ts), and plots that can be paid for are built.
The first way makes the shopping list, look by look, and the others buy exactly that.
Usage: CHROME=... python3 tools/playtest/taps.py [from, minutes] [for, minutes] [seed ...]
  sheets  today's sheets alone            tag    the map's orange tag and its small dock first, sheets for the rest
  rooms   going into rooms alone          both   the tag's dock first, rooms for the rest (?river&panels)
Every buy is a real press of its button. The way between them is counted, not played: a room in view at home is a tap, one that is not is
a drag more, and one to come home; a sheet's cross is a tap before the next room; inside a room it is an arrow for each room on the way, or
"The lab" and a room, whichever is less. The bench is left alone in all four, so money is slower than a player's and there is less to buy."""
import asyncio, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(HERE, '..'), os.path.join(HERE, '..', '..', 'tests')]
import golden, river_check
GLANCE = int(os.environ.get('GLANCE', '15'))
PLAY = """([mode, secs, glance, list]) => {
  const out = { taps: 0, buys: 0, drags: 0, visits: 0, byTag: 0, plots: 0, missed: 0, list: [] }, st = n => __step(n, 1000 / 60), $ = id => document.getElementById(id), tag = mode === 'tag' || mode === 'both', go = mode === 'rooms' || mode === 'both';
  const lab = $('lab').getBoundingClientRect(), near = id => { const r = __lay[id], c = home, x = ((r.x + r.w / 2) * 22 - c.x) * c.s, y = ((r.y + r.h / 2) * 22 - c.y) * c.s; return x > 0 && x < 390 && y > 150 - lab.top && y < 760 - lab.top; };
  closeSheet(); __g().cam.user = 0; st(200); const home = { ...__g().cam }, key = w => w[0] + ' ' + w[1];
  const open = id => { if (__inside().id) closeSheet(); if (__lay[id] && visibleRooms().some(v => v.id === id && v.site)) openSite(id); else openRoom(id); st(24); };
  for (let t = 0, g = 0; t < secs; t += glance, g++) { __adv(glance); st(25);
    // what to buy at this look: the list's, or (the run that makes the list) whatever matters, one after another, then the plots
    let todo = list ? list[g].slice() : null; const made = [], next = at => { if (todo) { if (!todo.length) return null; const line = __order.filter(r => visibleRooms().some(v => v.id === r)), dist = r => Math.abs(line.indexOf(r) - line.indexOf(at)), ids = [...new Set(todo.map(w => w[0]))]; const id = ids.includes(at) ? at : at && go ? ids.sort((a, b) => dist(a) - dist(b))[0] : ids.sort((a, b) => near(b) - near(a))[0]; return todo.find(w => w[0] === id); }
      const W = __wants().filter(w => w[1] !== 'mBtn'); if (W.length) return W.find(w => w[0] === at) || W[0]; const v = visibleRooms().find(v => { if (!v.site || made.some(m => m[0] === v.id)) return false; closeSheet(); openSite(v.id); const e = $('siteBtn'), ok = e && !e.disabled; closeSheet(); return ok; }); return v ? [v.id, 'siteBtn'] : null; };
    const done = w => { made.push(w); if (todo) todo.splice(todo.findIndex(q => key(q) === key(w)), 1); out.buys++; }, listed = d => d && d.ok && (!todo || todo.some(q => key(q) === key([d.id, d.btn])));
    const o = document.querySelector('.otag'); if (tag && listed(__dock().tag) && o && o.style.visibility === 'visible') { o.click(); out.taps++; st(24);
      for (let i = 0; i < 40; i++) { const q = __dock(); if (!q.open || !listed(q.tag)) break; const was = __spent(), w = [q.tag.id, q.tag.btn]; $('dkB').click(); st(24); if (__spent() === was) break; out.taps++; out.byTag++; done(w); }
      if (__dock().open) { $('dkX').click(); out.taps++; st(5); } }
    let at = null, away = false;
    for (let i = 0; i < 90; i++) { const w = next(at); if (!w) break; const [id, b] = w;
      if (id !== at) { const far = !near(id), line = __order.filter(r => visibleRooms().some(v => v.id === r && !v.site)), hops = at && line.includes(id) ? Math.abs(line.indexOf(id) - line.indexOf(at)) : 99; out.visits++;
        if (at && go) out.taps += Math.min(hops, far ? 3 : 2); else { out.taps += at ? 2 : 1; if (far || away) { out.taps++; out.drags++; } away = far; } at = id; open(id); }
      let e = $(b); if (!e) { open(id); if (!go) out.taps += 2; e = $(b); } if (!e || e.disabled) { out.missed++; if (!todo) break; todo.splice(todo.indexOf(w), 1); continue; }
      e.click(); out.taps++; done(w); if (b === 'siteBtn') { out.plots++; at = null; } st(24); }
    if (at) { out.taps += 1 + (away && !go ? 1 : 0); closeSheet(); st(5); } out.list.push(made); }
  return out; }"""


async def main():
    a = sys.argv[1:]; at, mins, seeds = int(a[0]) if a else 25, int(a[1]) if len(a) > 1 else 10, [int(x) for x in a[2:]] or [1]
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'], executable_path=golden.CHROME)
        for seed in seeds:
            save = golden.sh('node', 'src/sim/state.ts', str(at), '--seed', str(seed)).strip(); print(f'seed {seed}, from {at} min for {mins}')
            shop = None
            for mode in ('sheets', 'tag', 'rooms', 'both'):
                ctx, p, errors = await river_check.open_page(b, save, '?river' + ('&panels' if mode in ('rooms', 'both') else '')); q = await p.evaluate(PLAY, [mode, mins * 60, GLANCE, shop]); await ctx.close(); shop = shop or q['list']
                print(f"  {mode:7} {q['taps']:4} taps for {q['buys']:3} buys, {q['taps'] / max(1, q['buys']):.2f} each   ({q['visits']} rooms gone to, {q['drags']} drags, {q['byTag']} bought at the tag, {q['plots']} plots)" + (f", {q['missed']} it could not buy" if q['missed'] else '') + (' '.join(errors)), flush=True)
        await b.close()
asyncio.run(main())
