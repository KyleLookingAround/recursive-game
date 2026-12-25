"""The river, the lab's new place, behind its switch (`?river`, src/river/). Run by test.py with the smoke tests.

`switched_off`: without the switch nothing of it is there: today's plots, today's ground. `river`: with it, at a new game, 12, 60
and 240 minutes: the page opens clean and the clock runs; every room that stands can be reached and tapped; for half a minute of
play nobody and nothing on wheels is in the water; the ground is painted once and copied, within its memory; the view does not
move when the bench opens. `crossing`: papers and people really cross the bridge, each on their own side, staff come over it in
the morning and go home over it at dusk, and only thin strokes of light move on the water. `village`: a house for every two of the
staff, everybody goes home to a door of their own or to the bus, and nobody walks through a house. `arrivals`: a tap on a house, and the train. `omnibus`: the bus.

Usage:  python3 tests/river_check.py    alone, on the page in dist/

Covers: src/river/**, and what src/ui/ does when the switch is on
"""
import asyncio, io, json, math, os, sys, time

from PIL import Image

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'tools'))
import golden

MINS = (12, 60, 240)
BOARD_MINS = (1, 12, 60, 90, 240)  # when the boards are looked at
MB = 45  # the ground's pictures at home, at most


async def open_page(browser, save, query, clock=golden.NOON, bench=False, size=(390, 844)):
    ctx = await browser.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id='UTC', locale='en-GB')
    s = "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");localStorage.setItem('recursive-v5-t',String(T0));" if save else ''
    await ctx.add_init_script(golden.CLOCK % {'seed': golden.SEED, 't0': golden.ms(clock), 'save': s})
    p = await ctx.new_page(); errors = []; golden.watch_errors(p, errors)
    await p.goto('file://' + os.path.join(HERE, 'dist', 'index.html') + query); await p.evaluate("()=>document.fonts.ready"); await golden.ready(p)
    await p.evaluate("()=>__step(2,1000/60)")
    if not save: await p.evaluate("()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start').click()")
    await p.evaluate("(want)=>{if(__g().ui.open!==want)document.getElementById(want?'revBtn':'bhd').click()}", bench); await p.evaluate("()=>__step(120,1000/60)")
    return ctx, p, errors


def spell(n, by=5):
    """`n` frames' worth of the page's time in a fifth of the frames (or a `by`-th), for time that has to pass while nothing is watched frame by frame. A few frames are given as they are: a tap or a layout is waiting for them."""
    return f'__step({n},1000/60)' if n < 10 else f'__step({round(n / by)},{1000 * n / 60 / round(n / by):.3f})'


# everybody and everything that travels, where its feet or wheels are (tiles)
MOVING = """()=>{const o=[];for(const p of __folk())if(!p.led)o.push([p.role,p.x,p.y,p.state,p.carry||'']);for(const c of __carts())o.push(['paper cart',(c[0]+c[2]/2)/22,(c[1]+c[3]/2)/22,c[4]||c[5]?'walk':'wait','']);
  for(const h of __hauls())o.push(['data cart',h[0],h[1],'walk',''],['who pushes it',h[4],h[5],'walk','']);for(const q of __strolls())o.push(['stroller',q[0],q[1],q[3]===1?'sit':'walk','']);return o}"""
# somebody is in the water: in the river, a tenth of a tile or more from its bank, and not on the bridge nor on the boards of the jetty the robots have finished
WET = """(L)=>{const r=__river(),j=__works().boards;return L.filter(([,x,y])=>r.wet(x,y,.1)&&!(j&&x>j[0]&&x<j[0]+j[2]&&y>j[1]&&y<j[1]+j[3]+.05)&&!(Math.abs(x-r.bridge.x)<r.bridge.w/2&&r.bridge.spans.some(([a,b])=>y>a-.1&&y<b+.1)))}"""


# what of the home view's rooms is cut: the wall behind it and its name, and at the sides the dot in its corner
HOME = """(ids)=>{const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),f=__free,out=[],h=__river().home;for(const id of ids){const r=__lay[id];if(r.x<h.x0||r.x+r.w>h.x1||r.y+r.h>h.y1)continue;
  const X=x=>(x*22-c.x)*c.s+L.left,Y=y=>(y*22-c.y)*c.s;if(X(r.x)<2||X(r.x+r.w)+3>innerWidth)out.push(id+' is cut at the side: '+X(r.x).toFixed(0)+' to '+X(r.x+r.w).toFixed(0));if(Y(r.y-1)<f.top-2||Y(r.y+r.h)+13>f.bottom+2)out.push(id+' or its name is cut: '+Y(r.y-1).toFixed(0)+' to '+(Y(r.y+r.h)+13).toFixed(0)+' in '+f.top+' to '+f.bottom);}return out}"""


async def switched_off(browser, saves):
    """With `?today` the old map is there, whole, and the river is not: every plot is where content/rooms.json puts it, none of the river's ground is made, and the same save opens. Everybody's offline copy holds the river's pictures."""
    ctx, p, out = await open_page(browser, saves[12], '?today')
    plots = json.load(open(os.path.join(HERE, 'content', 'rooms.json'))); want = {f['id']: f['plot'] for f in plots['facilities']} | {f's{k}': r['plot'] for k, r in enumerate(plots['rooms'])}
    lay = await p.evaluate("()=>__lay"); out += [f'river, switched off: {i} stands at {lay.get(i)}, not {q}' for i, q in want.items() if lay.get(i) != q]
    if await p.evaluate("()=>!!window.__river"): out.append('river, switched off: its ground is loaded')
    if 'river' in await p.evaluate("()=>Object.keys(__pics().sheets)"): out.append('river, switched off: its sheet of pictures is known to the page')
    if 'atlas-river' not in open(os.path.join(HERE, 'dist', 'sw.js')).read(): out.append("river, switched off: everybody's offline copy lacks the river's pictures")
    await ctx.close(); return out


async def river(browser, saves, m):
    """The river at minute m (None: a new game)."""
    name = f'river ({m} min)' if m else 'river (a new game)'; ctx, p, errors = await open_page(browser, saves.get(m), '?river'); out = []
    t0 = await p.evaluate("()=>__g().s.t"); await p.evaluate("()=>__step(60,1000/60)")
    if not await p.evaluate("()=>__g().s.t") > t0: out.append(f'{name}: the clock stands still')
    # every room that stands: its way from the gate has an end, and a tap in its middle opens it (the map moved there first, as a player would)
    rooms = await p.evaluate("()=>visibleRooms().map(v=>[v.id,v.site])")
    for i, site in rooms:
        got = await p.evaluate("""(id)=>{const r=__lay[id],c=__g().cam;c.user=1;c.ux=c.x=(r.x+r.w/2)*22-195/c.s;c.uy=c.y=(r.y+r.h/2)*22-300/c.s;__step(2,1000/60);const L=document.getElementById('lab').getBoundingClientRect(),v=roomAt(L.left+((r.x+r.w/2)*22-c.x)*c.s,L.top+((r.y+r.h/2)*22-c.y)*c.s);return v&&v.id}""", i)
        if got != i: out.append(f'{name}: a tap in the middle of {i} opens {got}')
        end = await p.evaluate("(id)=>__river().way(id)", i)
        if end is None or end > .01: out.append(f'{name}: no way leads from the village to {i} ({end})')
    await p.evaluate("()=>{__g().cam.user=0;__step(150,1000/60)}")
    # home: what is on it shows whole, with its name and its dot (on a new game with the bench open, your office and Mazes)
    if not m: await p.evaluate("()=>{document.getElementById('revBtn').click();__step(150,1000/60)}")
    for _ in range(12):  # a look at a room off the screen (a shortage has just begun) ends first
        if not await p.evaluate("()=>__look()"): break
        await p.evaluate("()=>__step(90,1000/60)")
    await p.evaluate("()=>__step(120,1000/60)")
    cut = await p.evaluate(HOME, [i for i, _ in rooms if m or i in ('office', 's0')]); out += [f'{name}: at home {c}' for c in cut]
    if not m: await p.evaluate("()=>{document.getElementById('bhd').click();__step(150,1000/60)}")
    # the ground is made once: at rest nothing is painted again, and it keeps within its memory
    a = await p.evaluate("()=>__river()"); await p.evaluate("()=>__step(60,1000/60)"); b = await p.evaluate("()=>__river()")
    if b['made'] - a['made'] > 0 or b['joined'] - a['joined'] > 0: out.append(f"{name}: at rest the ground was painted again ({b['made'] - a['made']} squares, joined {b['joined'] - a['joined']} times)")
    if b['mb'] > MB: out.append(f"{name}: the ground holds {b['mb']:.0f} MB (at most {MB})")
    # a lamp stands only by a way that is laid, or by the street, or is one of the island's two
    dark = await p.evaluate("()=>{const r=__river();return r.lamps.filter(([x,y])=>y>5&&![...r.paths,r.street].some(w=>w.some((q,i)=>{if(!i)return false;for(let t=0;t<=1;t+=.05){const p=w[i-1];if(Math.hypot(p[0]+(q[0]-p[0])*t-x,p[1]+(q[1]-p[1])*t-y)<1.8)return true}return false}))&&!r.isle.some(q=>q[0]===x&&q[1]===y))}")
    if dark: out.append(f'{name}: lamps with no path by them, at {dark[:3]}')
    # nobody is in the water
    seen = 0; bad = []
    for _ in range(90):
        await p.evaluate("()=>__step(20,1000/60)"); L = await p.evaluate(MOVING); seen += len(L); bad += await p.evaluate(WET, L)
    if bad: out.append(f'{name}: in the water: ' + '; '.join(f'{b[0]} ({b[3]}) at {b[1]:.1f}, {b[2]:.1f}' for b in bad[:4]) + f' ({len(bad)} times)')
    if m and seen < 200: out.append(f'{name}: only {seen} people and carts were seen in half a minute')
    # from the farthest view everything that stands is on the screen, the ground runs on past it, and the parts of the place are named
    if m:
        far = await p.evaluate("""()=>{document.getElementById('zFit').click();__step(260,1000/60);const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),b=__river().bounds,X=x=>(x*22-c.x)*c.s+L.left,Y=y=>(y*22-c.y)*c.s+L.top;
          const out=visibleRooms().filter(v=>{const r=__lay[v.id];return X(r.x)<0||X(r.x+r.w)>innerWidth||Y(r.y+r.h)>innerHeight}).map(v=>v.id);const past=[-X(b.x0),X(b.x1)-innerWidth,-Y(b.y0),Y(b.y1)-innerHeight].map(Math.round);const names=__signs().length;document.getElementById('zFit').click();__step(260,1000/60);return {out,past,names}}""")
        if far['out']: out.append(f"{name}: not in the farthest view: {far['out']}")
        if min(far['past']) < 60: out.append(f"{name}: the ground ends too near the farthest view (px past each side: {far['past']})")
        if far['names'] < 2: out.append(f"{name}: only {far['names']} parts of the place are named from afar")
    # the bench opens and the view stays where it is
    if m:
        cam = "()=>{const c=__g().cam;return [c.x,c.y,c.s]}"; was = await p.evaluate(cam); await p.evaluate("()=>{document.getElementById('revBtn').click();__step(120,1000/60)}"); now = await p.evaluate(cam)
        if max(abs(x - y) for x, y in zip(was, now)) > .6: out.append(f'{name}: the view moved when the bench opened, from {[round(v, 2) for v in was]} to {[round(v, 2) for v in now]}')
    await ctx.close(); return out + [f'{name}: {e}' for e in errors]


async def crossing(browser, saves):
    """The one bridge, at 60 minutes: papers go over it all day; staff come over it in the morning and go home over it at dusk. People keep to its west side and papers to its east."""
    out = []
    for when, clock, hours in (('morning', '2026-06-01T07:20:00Z', 3), ('dusk', '2026-06-01T16:20:00Z', 3.5)):
        ctx, p, errors = await open_page(browser, saves[60], '?river', clock); walk, papers, wrong = set(), 0, []
        for q in range(int(hours * 6)):  # ten minutes of the lab's day at a time, each with some seconds to walk in
            await p.evaluate("()=>__step(1,590000)")
            for _ in range(9):
                await p.evaluate("()=>__step(30,1000/60)"); L = await p.evaluate(MOVING); br = await p.evaluate("()=>__river().bridge")
                for i, (who, x, y, st, carry) in enumerate(L):
                    if abs(x - br['x']) > br['w'] / 2 or not any(a < y < b for a, b in br['spans']) or st != 'walk': continue
                    if who == 'paper cart':
                        papers += 1
                        if x < br['x']: wrong.append((who, x, y))
                    elif who not in ('data cart', 'who pushes it', 'stroller'):
                        walk.add((q, i))
                        if x > br['x']: wrong.append((who, x, y))
        if len(walk) < 6: out.append(f'river, {when}: only {len(walk)} people were seen on the bridge')
        if papers < 6: out.append(f'river, {when}: papers were seen on the bridge {papers} times')
        if wrong: out.append(f'river, {when}: on the wrong side of the bridge: {wrong[:3]} ({len(wrong)} times)')
        await ctx.close(); out += errors
    ctx, p, errors = await open_page(browser, saves[60], '?river&still')
    if await p.evaluate("()=>{let n=0;for(let i=0;i<60;i++){__step(1,1000/60);n+=__river().glints}return n}"): out.append('river: the water moves though it was told to lie still')
    await ctx.close(); return out + errors


# who walks through a house: inside its walls, and not on its step
INSIDE = "()=>{const H=__village().houses;return __folk().filter(p=>H.some(h=>Math.abs(p.x-h.x)<.8&&p.y>h.y-.8&&p.y<h.y+.7)).map(p=>[p.role,+p.x.toFixed(1),+p.y.toFixed(1)])}"
async def village(browser, saves):
    """The village at dusk and in the morning, at 60 and 240 minutes: a house stands for every two of the staff, whoever goes home goes in at a door or to the bus stop, and nobody walks through a house or the water."""
    async def one(m, clock):
        ctx, p, out = await open_page(browser, saves[m], '?river', clock); name = f'river, the village at {m} min'; last, seen, bad = {}, 0, []
        s = json.loads(saves[m]); s = s.get('s', s); staff = sum(r['res'] for r in s['st']) + s['graders'] + s['engineers'] + (s['curators'] or 0)
        v = await p.evaluate("()=>__village()"); want = max(8, min(v['all'], -(-staff // 2)))
        if len(v['houses']) != want: out.append(f"{name}: {len(v['houses'])} houses stand for {staff} staff, not {want}")
        for q in range(18):
            await p.evaluate("()=>__step(1,590000)")
            for _ in range(8):
                await p.evaluate("()=>__step(24,1000/60)"); bad += await p.evaluate(INSIDE)
                now = {i: (x, y) for i, x, y in await p.evaluate("()=>__folk().filter(p=>p.leaving).map(p=>[p.role+p.room+p.spot,p.x,p.y])")}
                bus = await p.evaluate("()=>__village().bus")
                for i, (x, y) in last.items():
                    if i in now: continue
                    seen += 1  # gone since: it was within two steps of a door, or at the stop as the bus stood there or pulled away
                    if not any(abs(x - h['x']) < 2.7 and abs(y - h['y']) < 3 for h in v['houses']) and not (abs(x - 22.6) < 1.2 and abs(y - 4.8) < .6 and bus and bus['on'] and abs(bus['d'] - 60.2) < 12): out.append(f'{name}: somebody going home vanished at {x:.1f}, {y:.1f}')
                last = now; bad += [w for w in await p.evaluate(WET, await p.evaluate(MOVING))]
        if clock > '2026-06-01T12' and seen < 6: out.append(f'{name}: only {seen} went home at dusk')
        if bad: out.append(f'{name}: in a house or in the water: {bad[:3]} ({len(bad)} times)')
        await ctx.close(); return out
    out = []
    for m, clock in ((60, '2026-06-01T16:20:00Z'), (240, '2026-06-01T16:20:00Z'), (240, '2026-06-01T07:20:00Z')): out += await one(m, clock)
    return out


async def arrivals(browser, saves):
    """The train: none for a lab just loaded, nor for a hire who lives in the first row; one for those hired past it. It stops at the halt, they walk to a new house with a suitcase, through nothing, and it leaves to the left. A tap on it says what it brings."""
    ctx, p, out = await open_page(browser, saves[12], '?river'); name = 'river, the train'
    await p.evaluate("()=>{for(let i=0;i<40&&document.getElementById('toast').classList.contains('show');i++)__step(30,1000/60)}")
    for i, words in ((0, 'here'), (7, 'Village people'), (1, 'here')):  # who lives there, or that they were there before the lab
        said = await p.evaluate("(i)=>{const h=__village().houses[i],c=__g().cam,L=document.getElementById('lab').getBoundingClientRect();c.user=1;c.ux=c.x=h.x*22-160;c.uy=c.y=h.y*22-260;__step(30,1000/60);tapAt((h.x*22-c.x)*c.s+L.left,(h.y*22-c.y)*c.s+L.top);return document.getElementById('toast').textContent}", i)
        if words not in said: out.append(f'{name}: a tap on house {i} said "{said}"')
    hire = "(n)=>{__g().s.graders+=n}"; staff = await p.evaluate("()=>{const s=__g().s;return s.st.reduce((a,x)=>a+x.res,0)+s.graders+s.engineers+(s.curators||0)}")
    await p.evaluate(hire, 16 - staff); await p.evaluate("()=>__step(240,1000/60)")
    if await p.evaluate("()=>!!__village().train"): out.append(f'{name}: it came for nobody, or for the first row')
    await p.evaluate("()=>__step(300,1000/60)"); await p.evaluate(hire, 4); seen, cases, bad, spot, said = 0, 0, [], None, ''
    for _ in range(150):
        await p.evaluate("()=>__step(20,1000/60)"); t = await p.evaluate("()=>__village().train"); seen += bool(t); bad += await p.evaluate(INSIDE)
        L = await p.evaluate("()=>__folk().filter(p=>p.carry==='case').map(p=>[p.x,p.y])"); cases = max(cases, len(L))
        if L and spot is None: spot = L[0]
        if t and t['v'] == 0 and not said: said = await p.evaluate("()=>{const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),q=__village().train;c.user=1;c.ux=c.x=q.x*22-60;c.uy=c.y=-3.1*22-260;__step(1,1000/60);tapAt((q.x*22+60-c.x)*c.s+L.left,(-3.3*22-c.y)*c.s+L.top);return document.getElementById('toast').textContent}")
        if seen and not t and not L: break
    h = await p.evaluate("()=>[__village().houses.length,__g().ui.notes.filter(n=>n.k==='firstTrain').length,__folk().filter(p=>p.carry==='case').length]")
    if not seen: out.append(f'{name}: nobody came')
    if cases < 2: out.append(f'{name}: {cases} people walked with a suitcase')
    if spot and not (-11.7 < spot[0] < -5 and -3 < spot[1] < 1): out.append(f'{name}: they stepped off at {spot}, not at the halt')
    if h != [10, 1, 0]: out.append(f'{name}: houses, log lines and people still walking are {h}, not [10, 1, 0]')
    if 'new people' not in said: out.append(f'{name}: a tap on it said "{said}"')
    if bad: out.append(f'{name}: they walked through a house: {bad[:3]}')
    await ctx.close(); return out


async def omnibus(browser, saves):
    """The bus: none at 60 minutes, when everybody has a house; at 240, in the morning it brings who lives out and at dusk it takes them home; it never carries nobody, nobody is left standing at the stop, and never are more than two vehicles out in the home view or three on the map."""
    out = []
    for m, clock in ((60, '2026-06-01T07:20:00Z'), (240, '2026-06-01T07:20:00Z'), (240, '2026-06-01T16:20:00Z')):
        ctx, p, errors = await open_page(browser, saves[m], '?river', clock); name = f"river, the bus at {m} min, {'dusk' if clock > '2026-06-01T12' else 'morning'}"; trips, was, most, left = 0, None, 0, 0
        for q in range(14 if m > 60 else 6):
            await p.evaluate("()=>__step(1,590000)")
            for _ in range(10):
                await p.evaluate("()=>__step(24,1000/60)"); v = await p.evaluate("()=>__village()"); b = v['bus']; most = max(most, len(v['under']))
                if b and not was: trips += 1
                if was and not b and not was['brought'] and not was['on']: out.append(f'{name}: it went for nobody')
                was = b
        await p.evaluate("()=>__step(3000,1000/60)"); left = await p.evaluate("()=>__stop()")
        if (trips > 0) != (m > 60): out.append(f'{name}: {trips} trips')
        if left: out.append(f'{name}: {left} still stand at the stop')
        if most > 3: out.append(f'{name}: {most} vehicles were out at once')
        await ctx.close(); out += errors
    return out


async def going_up(browser, saves):
    """A room goes up whole in view, and the view stays on it until its first paper has set off (12 seconds, with nobody hired), then goes home. Arithmetic stands in the home view, Circuits outside it."""
    out = []
    for m, room, k in ((12, 's2', 2), (60, 's4', 4)):
        ctx, p, errors = await open_page(browser, saves[m], '?river')
        await p.evaluate("()=>{const g=__g();g.s.c=g.s.c.add(1e9);for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);__step(150,1000/60)}"); home = await p.evaluate("()=>{const c=__g().cam;return [c.x,c.y,c.s]}")
        said = await p.evaluate("(id)=>{openSite(id);__step(20,1000/60);const b=[...document.querySelectorAll('#sheet button')].find(b=>/build/i.test(b.textContent)&&!b.disabled);if(!b)return false;b.click();closeSheet();return true}", room)
        if not said: out.append(f'river, going up: {room} has no button to build it at {m} minutes'); await ctx.close(); continue
        await p.evaluate("(k)=>{const x=__g().s.st[k];x.res=1}", k)  # somebody is hired into it
        whole, left, sent = 0, None, None
        for f in range(200):
            await p.evaluate("()=>__step(20,1000/60)")
            q = await p.evaluate("""(id)=>{const r=__lay[id],c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),X=x=>(x*22-c.x)*c.s+L.left,Y=y=>(y*22-c.y)*c.s;return {whole:X(r.x)>=0&&X(r.x+r.w)<=innerWidth&&Y(r.y-1)>=__free.top-3&&Y(r.y+r.h)<=__free.bottom+3,sent:__river().sent.includes(id),cam:[c.x,c.y,c.s],built:__g().s.st[+id.slice(1)].built}}""", room)
            if not q['built']: out.append(f'river, going up: {room} was not built'); break
            if q['whole']: whole += 1
            elif whole and left is None: left = f
            if q['sent'] and sent is None: sent = f
        if whole < 12: out.append(f'river, going up: {room} was whole in view for only {whole / 3:.0f} seconds')
        if sent is None: out.append(f'river, going up: no paper left {room} in a minute')
        elif left is not None and left < sent: out.append(f'river, going up: the view left {room} {(sent - left) / 3:.1f} s before its first paper set off')
        if max(abs(a - b) for a, b in zip(q['cam'], home)) > 1: out.append(f"river, going up: the view did not come home from {room}: {q['cam']} and not {home}")
        await ctx.close(); out += errors
    return out


# every slip and tag on the map: what it touches, and whether it takes a tap (24 px to the eye, 44 to the finger)
BOARDS = """()=>{const on=__boards().on,out=[],c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),hit=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
  const N=Object.entries(__ways().names).filter(([id])=>__ways().rects[id.split(' ')[0]]).map(([id,q])=>[id,[(q[0]*22-c.x)*c.s+L.left,(q[1]*22-c.y)*c.s+L.top,q[2]*22*c.s,q[3]*22*c.s]]);
  const B=visibleRooms().filter(v=>!v.site).flatMap(v=>__boardsOn(v.id).map(q=>[v.id,[(q[0]*22-c.x)*c.s+L.left,(q[1]*22-c.y)*c.s+L.top,q[2]*22*c.s,q[3]*22*c.s]])),cut=id=>{const r=__ways().rects[id],x=(r[0]*22-c.x)*c.s,y=(r[1]*22-c.y)*c.s,w=r[2]*22*c.s,h=r[3]*22*c.s;return Math.max(0,Math.min(x+w,innerWidth)-Math.max(x,0))*Math.max(0,Math.min(y+h,__free.bottom)-Math.max(y,__free.top))<.6*w*h},over=(what,own,q,sign)=>{for(const[id,b]of B)if(id!==own&&hit(q,b)&&!(sign&&cut(id)))out.push(what+' lies on the board of '+id)};
  N.forEach(([id,q],i)=>{for(const[o,r]of N.slice(i+1))if(id.split(' ')[0]!==o.split(' ')[0]&&hit(q,r))out.push('the name of '+id+' lies on that of '+o);const r=__ways().rects[id.split(' ')[0]],x=(r[0]*22-c.x)*c.s,w=r[2]*22*c.s;if(x>-2&&x+w<innerWidth+2&&(q[0]<-1||q[0]+q[2]>innerWidth))out.push('the name of '+id+' runs off the screen');});
  for(const v of visibleRooms()){const w=__ways().says[v.id];if(!v.site&&/^s\\d/.test(v.id)&&w&&!/ lv\\d+$/.test(w))out.push('the name of '+v.id+' says no level');}
  for(const[id,q]of N)over('the name of '+id,id.split(' ')[0],q);for(const d of __dots().drawn){const R=d.r+d.ring;over('the dot of '+d.id,d.id,[(d.x-R-c.x)*c.s+L.left,(d.y-R-c.y)*c.s+L.top,2*R*c.s,2*R*c.s])}
  on.forEach((b,i)=>{over(b.text,b.id,b.box,b.sign);for(const o of on.slice(i+1))if(hit(b.box,o.box))out.push(b.text+' lies on '+o.text);for(const[id,q]of N)if(hit(b.box,q))out.push(b.text+' lies on the name of '+id);
    if(b.box[0]<0||b.box[0]+b.box[2]>innerWidth)out.push(b.text+' runs off the screen');for(const dy of[-8,12,b.box[3]+7]){const e=document.elementFromPoint(b.box[0]+b.box[2]/2,b.box[1]+dy);if(!e||e.textContent!==b.text)out.push(b.text+' takes no tap at '+dy);}});return {out,n:on.length,b:B.length}}"""


async def boards(browser, saves):
    """The slips and the plots' tags: none lies on another, a name or the screen's edge, nor do they, the names or the dots lie on another room's board, each takes a thumb, and a tap opens its room. Trouble out of view is told at the edge, and nothing hangs over an open bench. A training room's level stands beside its name, no name lies on another, and each is whole on the screen where its room is."""
    out, tags, walls, said = [], 0, 0, 0
    for m in BOARD_MINS:
        ctx, p, errors = await open_page(browser, saves[m], '?river'); name = f'river, boards ({m} min)'
        for what, js in (('as it is', '0'), ('data and judging short', "(()=>{const g=__g(),G=g.derive(g.s);g.s.rooms.data=true;g.s.data=Math.max(1,(G.dNeed-G.dSupply)*80);const j=__boards().judged;j.until=g.s.t+80})()"), ('with the orange tag at grading', "__tag({id:'grading',text:'Graders judge faster $6.00M',ok:true,share:1})"), ('with a dark tag at Mazes', "__tag({id:'s0',text:'Mazes learns faster $2.10K in 40 s',ok:false,share:.4})"), ('with a tag of two lines at Sorting', "__tag({id:'s1',text:'Protein folding improves itself\\n$45.0M in 12 min',ok:true,share:1})"), ('dragged to the east', "(()=>{__tag(null);const c=__g().cam;c.user=1;c.ux=c.x=c.x+190})()")):
            await p.evaluate(f"()=>{{{js};__step(40,1000/60)}}"); q = await p.evaluate(BOARDS); tags += q['n']; walls = max(walls, q['b']); out += [f'{name}, {what}: {e}' for e in q['out']]
            if ' tag ' in what and m > (1 if 'lines' not in what else 6) and not await p.evaluate("()=>getComputedStyle(document.querySelector('.otag')).visibility==='visible'"): out.append(f'{name}, {what}: the tag found no place')
        slip = await p.evaluate("()=>{const b=__boards().on.find(b=>!b.site);if(!b)return null;[...document.querySelectorAll('.slip')].find(e=>e.textContent===b.text).click();__step(10,1000/60);const s=__sheetOf();return [b.id,s&&(s.id||'s'+s.k)]}")
        if slip and slip[0] != slip[1]: out.append(f'{name}: a tap on the slip of {slip[0]} opened {slip[1]}')
        # a room caught cheating says how on its board, in letters that can be read
        if m == 60:
            for _ in range(40):
                h = await p.evaluate("()=>{for(let i=0;i<90;i++){__step(1,1000/60);if(__hack().how)break}return __hack()}")
                if h['how']: said += 1
                if h['how'] and h['px'] < 4.5: out.append(f"{name}: \"{h['how']}\" is written {h['px']} px high to fit its board")
        await ctx.close(); out += errors
    if walls < 8: out.append(f'river, boards: only {walls} boards were found on the walls')
    if not said: out.append('river, boards: no board said how its room cheated')
    if tags < 6: out.append(f'river, boards: only {tags} slips and tags were seen')
    return out


async def boat(browser, saves):
    """The boat: none comes unasked, nor for what a loaded lab already has; when racks and a generator are bought one comes from the right with both aboard, keeps to the water short of the bridge, ties up in the home view, is unloaded on to carts that stay on dry land and reach a door, and goes; what is bought meanwhile comes with the next. A tap on it says one line. Home does not move for it."""
    out = []; ctx, p, errors = await open_page(browser, saves[25], '?river'); await p.evaluate("()=>{for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);__step(1200,1000/60)}")
    if (await p.evaluate("()=>__boat()"))['trip']: out.append('river, the boat: one is out though nothing was bought')
    CAM = "()=>{const c=__g().cam;return [c.x,c.y]}"; home = await p.evaluate(CAM); await p.evaluate("()=>{const s=__g().s;s.racks+=3;s.gens+=1}")
    seen, line, most, second = [], None, 0, False
    for i in range(360):
        q = await p.evaluate("()=>{__step(10,1000/60);const b=__boat(),r=__river();return {st:b.trip&&b.trip.st,load:b.trip&&b.trip.load,cargo:b.trip&&b.trip.cargo,at:b.at,wet:b.at&&r.wet(b.at[0],b.at[1],.3),hands:b.hands.map(h=>[h[0],h[1],h[3],r.wet(h[0],h[1],.3)&&!(h[0]>22.9&&h[0]<24.4&&h[1]>24.5)])}}")
        if q['st'] and (not seen or seen[-1] != q['st']): seen.append(q['st'])
        most = max(most, len(q['hands']))
        if q['at'] and not q['wet']: out.append(f"river, the boat: aground at {q['at'][0]:.1f}, {q['at'][1]:.1f}"); break
        if q['at'] and q['at'][0] < 16: out.append(f"river, the boat: too near the bridge, at x {q['at'][0]:.1f}"); break
        if bad := [h for h in q['hands'] if h[3]]: out.append(f'river, the boat: a cart in the water at {bad[0][:2]}'); break
        if q['st'] == 'lie' and line is None:
            if set(q['cargo']) != {'rack', 'generator'}: out.append(f"river, the boat: it carries {q['cargo']} for three racks and a generator")
            line = await p.evaluate("(at)=>{const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),x=(at[0]*22-c.x)*c.s+L.left,y=(at[1]*22-c.y)*c.s+L.top;tapAt(x,y);__step(2,1000/60);return [document.getElementById('toast').textContent,x,y]}", q['at'])
            await p.evaluate("()=>{__g().s.chillers=(__g().s.chillers||0)+2}"); second = True
        if second and len(seen) >= 4 and seen[-1] == 'come' and q['load'] and q['load']['chiller'] != 2: out.append(f"river, the boat: the second brings {q['load']}, not two chillers"); break
    if not await p.evaluate("()=>__g().ui.notes.some(n=>n.k==='firstBoat')"): out.append("river, the boat: the log has no line for the first one")
    if seen[:4] != ['come', 'lie', 'go', 'come']: out.append(f'river, the boat: in a minute it did {seen}')
    if not most: out.append('river, the boat: nobody took its cargo ashore')
    if not line or 'Three racks and a generator, just off the river.' not in line[0]: out.append(f'river, the boat: a tap on it says {line}')
    elif not (0 < line[1] < 390): out.append(f'river, the boat: it ties up out of the home view, at x {line[1]:.0f}')
    if max(abs(a - b) for a, b in zip(home, await p.evaluate(CAM))) > .5: out.append('river, the boat: home moved for it')
    await ctx.close(); return out + errors


async def van(browser, saves):
    """The van: none comes unasked; when data is licensed one comes along the street from the right with all of it, stops at the lane past Mazes, a cart takes the crates over the bridge on the papers' side and ends at the archive's door, and the van drives on to the left. It and the bus are never on the street together. A tap on it says one line, and home does not move for it."""
    out = []; ctx, p, errors = await open_page(browser, saves[60], '?river'); await p.evaluate("()=>{for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);__step(900,1000/60)}")
    if (await p.evaluate("()=>__van()"))['van']: out.append('river, the van: one is out though nothing was licensed')
    CAM = "()=>{const c=__g().cam;return [c.x,c.y]}"; home = await p.evaluate(CAM); await p.evaluate("()=>{__g().s.licenses+=2}")
    xs, stop, line, cart, last, both, bus = [], None, None, 0, None, 0, 0
    for i in range(420):
        q = await p.evaluate("()=>{__step(10,1000/60);const v=__van(),r=__river(),b=r.bridge;return {van:v.van,at:v.at,under:v.under,hands:v.hands.map(h=>[h[0],h[1],r.wet(h[0],h[1],.1)&&!(Math.abs(h[0]-b.x)<b.w/2&&b.spans.some(([a,z])=>h[1]>a-.1&&h[1]<z+.1)),Math.abs(h[0]-b.x)<b.w/2&&h[1]>12.8&&h[1]<25&&h[0]<b.x])}}")
        if q['at']: xs.append(q['at'][0])
        if i % 6 == 0 and i and not bus: await p.evaluate("()=>__drive.bus()")  # somebody is always due by bus
        both += 'bus' in q['under'] and 'van' in q['under']; bus += 'bus' in q['under']
        if q['van'] and q['van']['stands'] > 0 and line is None:
            stop = q['at']; line = await p.evaluate("(at)=>{const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),x=(at[0]*22-c.x)*c.s+L.left,y=((at[1]-.3)*22-c.y)*c.s+L.top;tapAt(x,y);__step(2,1000/60);return [document.getElementById('toast').textContent,x,y,__free.top]}", stop)
        for h in q['hands']:
            cart += 1; last = h
            if h[2]: out.append(f'river, the van: its cart is in the water at {h[:2]}')
            if h[3]: out.append(f'river, the van: its cart is on the people\'s side of the bridge at {h[:2]}')
        if out: break
    if len(xs) < 20 or xs != sorted(xs, reverse=True): out.append('river, the van: it did not come from the right and leave to the left')
    door = await p.evaluate("()=>{const r=__lay.data;return [r.x,r.y,r.w,r.h]}")
    if not cart: out.append('river, the van: nobody took its crates')
    elif not (door[0] - 1 < last[0] < door[0] + door[2] + 1 and door[1] - 1.5 < last[1] < door[1] + door[3]): out.append(f'river, the van: its cart ended at {last[:2]}, not at the archive {door}')
    if not bus: out.append('river, the van: no bus came after it, so the check proves little')
    if both: out.append(f'river, the van: the bus was on the street with it {both} times')
    if not line or 'Two licensed datasets for the archive.' not in line[0]: out.append(f'river, the van: a tap on it says {line}')
    elif not (0 < line[1] < 390): out.append(f'river, the van: it stops out of the home view, at x {line[1]:.0f}')
    if max(abs(a - b) for a, b in zip(home, await p.evaluate(CAM))) > .5: out.append('river, the van: home moved for it')
    await ctx.close(); return out + errors


async def shed(browser, saves):
    """The robots' side: the workshop's plot is by the river, its sheet and its lines say so and never name the railway or the pond; the shed can be bought there; the first robot walks to the player's office and home again; robots walk to each thing they are pointed at, over the bridge and round the Machine, never through the water or a room, and it is finished; home does not move for any of it."""
    out = []; CAM = "()=>{const c=__g().cam;return [c.x,c.y,c.s]}"; ctx, p, errors = await open_page(browser, saves[90], '?river')
    await p.evaluate("()=>{const s=__g().s;s.c=s.c.add(1e12);s.rooms.hall=1;s.shed={price:s.c.mul(0).add(5),made:0,part:0,line:0,wait:0,sent:{}};for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60)}"); home = await p.evaluate(CAM)
    await p.evaluate("()=>{__tapWorks('shed');__step(20,1000/60)}"); words = await p.evaluate("()=>document.getElementById('sheet').textContent"); await p.evaluate("()=>{document.getElementById('wkB').click();__step(400,1000/60)}")
    if 'by the river' not in words: out.append(f'river, the shed: its sheet says {words[:80]!r}')
    if await p.evaluate("()=>__g().s.shed.at==null"): out.append('river, the shed: its button did not build it')
    await p.evaluate("()=>{const w=__g().s.shed;w.made=30;w.line=4;w.wait=20;for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60)}"); door, late, met = False, [], await p.evaluate("()=>__g().s.shed.hello||0")
    for thing, need in (('jetty', 3), ('canopy', 3), ('maze', 10), ('glasshouse', 10)):
        await p.evaluate("([id,n])=>{const w=__g().s.shed;w.wait=Math.max(w.wait,n);__step(30,1000/60);__tapWorks(id)}", [thing, need])
        for i in range(400):
            q = await p.evaluate("""()=>{__step(20,1000/60);const w=__works(),r=__river(),b=r.bridge,m=__machine().core,bad=[];for(const q of w.walkers){if(q.left<=0)continue;if(r.wet(q.x,q.y,.1)&&!(Math.abs(q.x-b.x)<b.w/2&&b.spans.some(([a,z])=>q.y>a-.1&&q.y<z+.1)))bad.push([q.to,'in the water',q.x,q.y]);if(Math.hypot(q.x-m.x,q.y-m.y)<m.r-.02)bad.push([q.to,'through the core',q.x,q.y]);
              for(const id in __lay){const o=__lay[id];if(id==='hall'||(id==='office'&&q.to==='hello')||(id==='servers'&&q.to==='eng')||!visibleRooms().some(v=>v.id===id))continue;if(q.x>o.x+.25&&q.x<o.x+o.w-.25&&q.y>o.y+.25&&q.y<o.y+o.h-.25)bad.push([q.to,'through '+id,q.x,q.y])}}return {bad,here:w.here,door:w.visiting,hello:__g().s.shed.hello,toast:document.getElementById('toast').textContent}}""")
            door |= q['door']; late += q['bad']
            if q['here'].get(thing, 0) >= need: break
        else: out.append(f"river, the shed: {thing} has {q['here'].get(thing, 0)} of {need} robots after two minutes")
        if thing == 'jetty' and 'pond' in q['toast']: out.append(f"river, the shed: it says {q['toast']!r}")
    if late: out.append(f'river, the shed: a robot walked {late[:3]} ({len(late)} times)')
    if not door or q['hello'] != 2: out.append(f"river, the shed: the first robot never came to the office (it stands at {q['hello']}, and set out at {met})")
    said = await p.evaluate("()=>__g().ui.notes.map(n=>n.k).join()+document.getElementById('log').textContent")
    if 'pond' in said or 'railway' in said: out.append(f'river, the shed: the log says {said[-120:]!r}')
    await p.evaluate("()=>{for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60)}")
    if max(abs(a - b) for a, b in zip(home, await p.evaluate(CAM))) > .5: out.append('river, the shed: home moved for it')
    await ctx.close(); return out + errors


async def machine(browser, saves):
    """The Machine: whoever crosses its island goes round the core, on the west side, and never through it or a cabinet; papers go through it on the belt, are seen on both sides of it and never inside; fewer come out than go in, and only once it is switched on. Before the switch its core is dark; when it is switched on it lights within a few seconds, and home does not move for it."""
    out = []; CAM = "()=>{const c=__g().cam;return [c.x,c.y,c.s]}"; ctx, p, errors = await open_page(browser, saves[90], '?river')
    await p.evaluate("()=>{const s=__g().s;s.rooms.hall=1;for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);__step(900,1000/60)}"); m = await p.evaluate("()=>__machine()"); core, cabs = m['core'], m['cabs']
    if m['blaze']: out.append('river, the Machine: its core is alight before it is switched on')
    async def glow(n):
        """How red the core's ball is, at n moments with whoever walks past: what stands before somebody is drawn again over them, and the core was."""
        L = []
        for _ in range(n):
            x, y = await p.evaluate("(c)=>{__step(24,1000/60);const m=__g().cam,L=document.getElementById('lab').getBoundingClientRect();return [((c.x)*22-m.x)*m.s+L.left,((c.y-1.6)*22-m.y)*m.s+L.top]}", core)
            px = sorted(Image.open(io.BytesIO(await p.screenshot(clip={'x': x - 4, 'y': y - 3, 'width': 8, 'height': 6}))).convert('RGB').getdata(), key=lambda q: -sum(q)); L.append(sum(px[len(px) // 4]))
        return L
    lit = max(await glow(40))
    if lit > 330: out.append(f'river, the Machine: its core glows before it is switched on ({lit} of 765)')
    for on in (False, True):
        if on:
            home = await p.evaluate(CAM); await p.evaluate("()=>{__g().s.machine=1;__step(30,1000/60)}"); early = (await p.evaluate("()=>__machine()"))['blaze']; await p.evaluate("()=>__step(330,1000/60)"); late = (await p.evaluate("()=>__machine()"))['blaze']
            if early > .1 or late < 1: out.append(f'river, the Machine: switched on, its core is at {early:.2f} after half a second and {late:.2f} after six')
            if max(abs(a - b) for a, b in zip(home, await p.evaluate(CAM))) > .5: out.append('river, the Machine: home moved for it')
            await p.evaluate("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Continue');if(b)b.click()}")
            L = await glow(40)
            if min(L) < .85 * max(L) or max(L) < 1.5 * lit: out.append(f'river, the Machine: on, its core goes from {max(L)} down to {min(L)} (dark it was {lit})')
        through, round_, seen, inside, was = [], 0, [0, 0], 0, await p.evaluate("()=>__machine().count")
        for i in range(600):
            q = await p.evaluate("([mv])=>{__step(12,1000/60);return [eval(mv)(),__machine().belt]}", [MOVING])
            for who, x, y, st, carry in q[0]:
                if who == 'paper cart' or st != 'walk': continue
                if ((x - core['x']) ** 2 + (y - core['y']) ** 2) ** .5 < core['r'] - .02: through.append((who, round(x, 1), round(y, 1)))
                if any(abs(x - a) < .4 and -.35 < y - b < .3 for a, b in cabs): through.append((who, 'in a cabinet', round(x, 1), round(y, 1)))
                round_ += x < core['x'] - core['r'] and abs(y - core['y']) < 1
            for b in q[1]: seen[b['y'] < core['y']] += b['shown']; inside += b['shown'] and core['y'] - 2.3 < b['y'] < core['y'] + 1.5
        load = await p.evaluate("()=>[__traffic().pile,__traffic().queued]")
        if on and any(load): out.append(f'river, the Machine, on: {load[0]} stacks of paper and {load[1]} carts still wait at grading\'s door')
        n = await p.evaluate("()=>__machine().count"); went, came = n['in'] - was['in'], n['out'] - was['out']; when = 'on' if on else 'off'
        if through: out.append(f'river, the Machine, {when}: walked through it: {through[:3]} ({len(through)} times)')
        if not round_: out.append(f'river, the Machine, {when}: nobody went round the core in two minutes')
        if on and came + went and went < 60: out.append(f'river, the Machine, on: only {went} papers went in, in two minutes: a gap at every fifth can\'t be seen')
        if min(seen) < 5 or inside: out.append(f'river, the Machine, {when}: papers on the belt were seen {seen[0]} times south of the core, {seen[1]} north of it and {inside} inside')
        if on and not (went > came > 0) or not on and went != came: out.append(f'river, the Machine, {when}: of {went} papers {came} came out')
        if on:
            runs = [len(r) for r in ''.join('x' if v else '.' for v in n['last'][-(went):]).split('.')][1:-1] if came * 2 >= went else [len(r) for r in ''.join('x' if v else '.' for v in n['last'][-(went):]).split('x')][1:-1]  # between two misses, or where most are kept, between two that come out
            if runs and max(runs) - min(runs) > 1: out.append(f'river, the Machine: the gaps are not even: {runs}')
    await ctx.close(); out += errors
    # built by its own button, with a room that passes its exam at the same moment: the Machine lights first, at home, and only then come its words
    ctx, p, errors = await open_page(browser, saves[240], '?river'); at = "()=>{const c=__g().cam;return {cam:[c.x,c.y,c.s],blaze:__machine().blaze,words:document.getElementById('modal').classList.contains('show'),show:__gradMap().letter,wait:__gradMap().shown.some((v,k)=>!v&&(__g().s.grad||[])[k])}}"
    await p.evaluate("()=>{const s=__g().s;s.machine=0;s.c=s.c.add(1e40);for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60)}"); home = await p.evaluate(CAM); K = await p.evaluate("()=>{const s=__g().s;openRoom('hall');__step(30,1000/60);const b=document.getElementById('mBtn');if(!b)return -1;const k=(s.grad||[]).findLastIndex(v=>v);if(k>0){s.grad[k]=0;__step(2,1000/60)}b.click();s.grad[k]=1;return k}")
    if K < 1: out.append(f'river, the Machine: its button or a passed room was not there to try it with ({K})')
    else:
        for secs in (1, 2, 6):
            await p.evaluate("(n)=>__step(n,1000/60)", 60 if secs < 4 else 240); q = await p.evaluate(at)
            if q['words']: out.append(f'river, the Machine: its words were up after {secs} s, before it was alight')
            if q['show'] >= 0: out.append(f'river, the Machine: a room that passed had the view after {secs} s')
            if max(abs(a - b) for a, b in zip(home, q['cam'])) > 1: out.append(f'river, the Machine: the view left home while it lit, after {secs} s')
        await p.evaluate("()=>__step(120,1000/60)"); q = await p.evaluate(at)
        if not q['words'] or q['blaze'] < 1: out.append(f'river, the Machine: eight seconds after its button it is at {q["blaze"]:.2f} and its words are {"" if q["words"] else "not "}up')
    await ctx.close(); out += errors
    # switched on while a round is being played: it stays dark until the round is over, then lights, and then come its words
    ctx, p, errors = await open_page(browser, saves[240], '?river', bench=True); now = "()=>{const r=__g().round;return {blaze:__machine().blaze,words:document.getElementById('modal').classList.contains('show'),i:r.i,done:r.done}}"
    ready = await p.evaluate("()=>{const s=__g().s;closeSheet();s.machine=0;__step(5,1000/60);s.boostT=0;s.roundT=0;s.rv.roundSaid=true;for(let i=0;i<900;i++){__step(1,1000/60);const r=__g().round;if(r&&!r.wait&&!r.done&&r.items.length===3)break}const r=__g().round;if(!r||r.wait||r.items.length!==3)return false;document.getElementById(r.items[0].hack?'bHack':'bReal').click();__step(40,1000/60);s.machine=1;s.events.push({type:'machine',msg:1});return true}")
    if not ready: out.append('river, the Machine: no round came to try it with')
    else:
        await p.evaluate("()=>__step(480,1000/60)"); q = await p.evaluate(now)
        if q['blaze'] or q['words'] or q['i'] != 1: out.append(f'river, the Machine: it lit, or spoke, over a round being played: {q}')
        for _ in range(2): await p.evaluate("()=>{const r=__g().round;document.getElementById(r.items[r.i].hack?'bHack':'bReal').click();__step(70,1000/60)}")
        lit = []
        for _ in range(90):
            await p.evaluate("()=>__step(10,1000/60)"); q = await p.evaluate(now); lit.append(q['blaze'])
            if q['words']: break
        if not q['words'] or q['blaze'] < 1 or min(lit) > .1: out.append(f'river, the Machine: after the round it went from {min(lit):.2f} to {q["blaze"]:.2f}, and its words are {"" if q["words"] else "not "}up')
    await ctx.close(); out += errors
    # the page was closed in the seconds it lit: the next load lights it from the start and then says its words, once
    kept = json.loads(saves[240]); kept['ui'] = {**kept.get('ui', {}), 'next': ['machine']}
    ctx, p, errors = await open_page(browser, json.dumps(kept), '?river'); q = await p.evaluate(at)
    if not kept['s']['machine'] or q['words'] or q['blaze'] >= 1: out.append(f'river, the Machine: loaded with its words still to come, two seconds later it is at {q["blaze"]:.2f} and its words are {"" if q["words"] else "not "}up')
    await p.evaluate("()=>__step(330,1000/60)"); q = await p.evaluate(at); left = await p.evaluate("()=>{const n=(__g().ui.next||[]).length;closeSheet();__step(480,1000/60);return [n,document.getElementById('modal').classList.contains('show')]}")
    if not q['words'] or q['blaze'] < 1 or left != [0, False]: out.append(f'river, the Machine: after a load its words are {"" if q["words"] else "not "}up, {left[0]} sheets still wait, and they {"came twice" if left[1] else "came once"}')
    await ctx.close(); return out + errors


async def fingers(browser, saves):
    """A pinch: while two fingers are down none of the ground is painted afresh, however long they rest, and once they have lifted it is sharp at the new scale within a few seconds."""
    out = []; ctx, p, errors = await open_page(browser, saves[60], '?river'); await p.evaluate("()=>{for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);__step(300,1000/60)}")
    made = await p.evaluate("()=>{const c=__g().cam,n=()=>__river().made,a=n();c.user=1;__ptrs.set(91,[0,0]);__ptrs.set(92,[9,9]);c.ts=c.s=c.s*1.3;__step(120,1000/60);const b=n();__ptrs.clear();__step(240,1000/60);const d=n();__step(120,1000/60);return [b-a,d-b,n()-d]}")
    if made[0]: out.append(f'river, a pinch: {made[0]} squares were painted while the fingers were down')
    if made[1] < 8 or made[2]: out.append(f'river, a pinch: {made[1]} squares were painted in four seconds after the fingers lifted, and {made[2]} later')
    await ctx.close(); return out + errors


async def story_first(browser, saves):
    """Small news never lies over a story sheet (the founder, 24 Dec 2026: "Code repair reached level 5" lay on "It does everything"): with an era's sheet up no toast shows, not one that was up already, nor a plain line or a hint
    that comes meanwhile; after Continue those that still hold come, one after the other, and a hint that no longer holds doesn't."""
    out = []; up = "()=>{const t=document.getElementById('toast');return t.classList.contains('show')&&+getComputedStyle(t).opacity>.02?t.textContent:''}"
    ctx, p, errors = await open_page(browser, saves[240], '?river')
    await p.evaluate("()=>{closeSheet();__step(5,1000/60);__news('Test: it was up already.');__step(20,1000/60)}")
    for _ in range(60):
        if await p.evaluate(up) == 'Test: it was up already.': break
        await p.evaluate("()=>__step(10,1000/60)"); await asyncio.sleep(.1)
    else: out.append('story first: the line that ought to be up never showed, so this proves nothing')
    await p.evaluate("()=>{__g().round&&(__g().ui.open=false);__g().s.events.push({type:'era',msg:2});__step(4,1000/60);__news('Test: small news.');__hint('Test hint: act in the cooling plant.');__hint('Test hint: gone.',()=>null)}")
    if not await p.evaluate("()=>document.getElementById('modal').classList.contains('show')&&document.querySelector('#sheet h2').textContent==='Dyson swarm'"): out.append("story first: the era's sheet did not come")
    for _ in range(25):
        await p.evaluate("()=>__step(10,1000/60)"); await asyncio.sleep(.1); w = await p.evaluate(up)
        if w: out.append(f'story first: {w!r} lies over the sheet'); break
    await p.evaluate("()=>document.getElementById('mOk').click()"); seen = set()
    for _ in range(170):
        await p.evaluate("()=>__step(10,1000/60)"); await asyncio.sleep(.1); seen.add(await p.evaluate(up))
        if {'Test: small news.', 'Test hint: act in the cooling plant.'} <= seen: break
    if not {'Test: small news.', 'Test hint: act in the cooling plant.'} <= seen or 'Test hint: gone.' in seen: out.append(f'story first: after Continue came only {sorted(seen)}')
    await ctx.close(); return [f'river, {o}' for o in out] + errors


async def narrow(browser, saves):
    """On a small phone (360 by 640) and on the usual one: the first pointer of a new game, a sign for the grader with its price, brings the grading office into view with the dock open on that buy (it did nothing, for the two minutes until a plot opened); and a plot the badge leads to always shows its price, the archive's too, which had no room for it."""
    out = []; HALF = "(id)=>{const r=__lay[id],c=__g().cam,f=__free,x=(r.x*22-c.x)*c.s,y=(r.y*22-c.y)*c.s,w=r.w*22*c.s,h=r.h*22*c.s;return Math.max(0,Math.min(x+w,innerWidth)-Math.max(x,0))*Math.max(0,Math.min(y+h,f.bottom)-Math.max(y,f.top))/w/h}"
    for size in ((360, 640), (390, 844)):
        ctx, p, errors = await open_page(browser, None, '?river', size=size)
        edge = await p.evaluate("()=>{const s=__g().s,e=document.getElementById('edge');s.c=s.c.add(40);s.st[0].res=2;const q=()=>[...document.querySelectorAll('.esign')].find(x=>getComputedStyle(x).visibility==='visible');for(let i=0;i<240&&e.classList.contains('hid')&&!q();i++)__step(8,250);const g=q(),t=g?g.textContent:e.classList.contains('hid')?'':e.textContent;(g||e).click();__step(120,1000/60);return [t,__dock().open&&__dock().tag.id]}")
        tags = await p.evaluate("()=>__boards().on.map(b=>b.id)"); seen = await p.evaluate(HALF, 'grading')
        if 'grader' not in edge[0] or '$' not in edge[0] or edge[1] != 'grading' or seen < .5: out.append(f'river, {size[0]} wide: a new game\'s first sign says {edge!r}; a tap on it shows {seen:.0%} of the grading office, and tags at {tags}')
        await ctx.close(); out += errors
        ctx, p, errors = await open_page(browser, saves[12], '?river', size=size)
        await p.evaluate("()=>{const s=__g().s;s.rooms.data=0;s.c=s.c.add(300);for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);lookRoom('data',20);__step(300,1000/60)}"); q = await p.evaluate("()=>__boards().on.filter(b=>b.id==='data'&&b.site).length"); seen = await p.evaluate(HALF, 'data')
        if not q or seen < .5: out.append(f'river, {size[0]} wide: the archive\'s plot, {seen:.0%} of it in view, shows no price')
        await ctx.close(); out += errors
    # the bench open from second 0, as a new game leaves it on a small phone: the sign over the bench by touch, then the dock's button, and the money is spent
    ctx, p, errors = await open_page(browser, None, '?river', bench=True, size=(360, 640)); mid = "(q)=>{const e=document.querySelector(q);if(!e)return null;const r=e.getBoundingClientRect(),v=getComputedStyle(e);return v.visibility!=='hidden'&&!e.classList.contains('hid')&&r.width>1?[r.left+r.width/2,r.top+r.height/2]:null}"
    await p.evaluate("()=>{const on=()=>{const e=document.querySelector('.esign');return !!e&&getComputedStyle(e).visibility==='visible'};for(let i=0;i<400&&!on();i++)__step(6,250)}"); t0 = await p.evaluate("()=>[__g().s.t,__g().ui.open]"); said = []
    for q in ('.esign', '#dkB'):
        at = await p.evaluate(mid, q); said.append(at is not None)
        if at: await p.touchscreen.tap(*at)
        n = await p.evaluate("()=>{const a=__g().s.c.toNumber();__step(q=100,1000/60);return a}".replace('q=', ''))
    spent = await p.evaluate("()=>{const s=__g().s;return s.st[0].res+s.st[0].agents+s.st[0].lvl+(s.graders||0)+Object.values(s.rlvl||{}).reduce((a,b)=>a+b,0)}"); print(f'  river, the first sign at second {t0[0]:.0f}, bench open {t0[1]}: taps {said}, bought {spent}')
    if not all(said) or not spent or not t0[1]: out.append(f'river, a new game on a small phone: sign and button there: {said}, bought {spent}, bench open {t0[1]}')
    await ctx.close(); out += errors
    # the words about a dot come only when one is in view: Mazes, the first thing for sale, shows its orange tag instead
    ctx, p, errors = await open_page(browser, None, '?river', size=(360, 640)); q = await p.evaluate("()=>{const s=__g().s;s.c=s.c.add(400);s.st[0].res=1;for(let i=0;i<4800;i++){const d=__dots().drawn.length;__step(1,250);if(s.rv.dotSeen)return [d,__dots().drawn.length,Math.round(s.t)]}return null}")
    print(f'  river, the words about a dot: {q}')
    if not q or not q[0] + q[1]: out.append(f'river, a new game: the words about a dot come with none in view ({q})')
    await ctx.close(); out += errors
    # a short phone's home: a step smaller, one view, Sorting whole, names as large as ever and none on another, and never the orange tag and a slip at once
    homes = []
    for m in (30, 90, 240):
        ctx, p, errors = await open_page(browser, saves[m] if m in saves else saves[60], '?river', size=(360, 640)); await p.evaluate("()=>{for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);__step(400,1000/60)}")
        q = await p.evaluate('''()=>{const P=CanvasRenderingContext2D.prototype,f=P.fillText;let px=99;P.fillText=function(t,...r){if(/office$|^mazes|^sorting/.test(t))px=Math.min(px,parseFloat(/([\\d.]+)px/.exec(this.font)[1])*this.getTransform().a/devicePixelRatio);return f.call(this,t,...r)};try{__step(1,16)}finally{P.fillText=f}
          const N=__ways().names,K=Object.keys(N),o=[],c=__g().cam,r=__lay.s1;for(let i=0;i<K.length;i++)for(let j=i+1;j<K.length;j++){const a=N[K[i]],d=N[K[j]];if(a[0]<d[0]+d[2]&&a[0]+a[2]>d[0]&&a[1]<d[1]+d[3]-.05&&a[1]+a[3]-.05>d[1])o.push(K[i]+' and '+K[j])}
          let both=0;for(let i=0;i<60;i++){if(i===20)__g().s.data=0;__step(20,1000/60);const v=s=>[...document.querySelectorAll(s)].some(e=>getComputedStyle(e).visibility!=='hidden');both+=v('.otag')&&v('.slip')}
          return {cam:[c.x,c.y,c.s].map(v=>Math.round(v*100)/100),px,o,both,foot:((r.y+r.h)*22-c.y)*c.s<=__free.bottom}}'''); homes.append(tuple(q['cam']))
        if q['px'] < 10.5 or q['o'] or q['both'] or not q['foot']: out.append(f"river, a short phone at {m} min: names {q['px']:.1f} px high, {q['o']} on each other, the tag and a slip together {q['both']} times, Sorting {'whole' if q['foot'] else 'cut'}")
        await ctx.close(); out += errors
    if len(set(homes)) > 1: out.append(f'river, a short phone: home is not one view: {homes}')
    return out


async def badges(browser, saves):
    """Every badge of the first half hour on a small phone (360 by 640), tapped as a player would: the bench is left open after a round, nothing is put away first. Whatever it says, it brings the place it names into view;
    "buy" and "build" end with that place's name and price, the dock or a sheet, unless the advice has turned to something else meanwhile. A sign at the screen's edge is tapped too, and opens the dock on what it says. (The first badge of a new game stood over the open bench, and the tag it led to lay under it; the archive's plot had no room for its price.)
    And the taps of that half hour are counted."""
    ctx, p, errors = await open_page(browser, None, '?river', bench=True, size=(360, 640)); q = {'done': False}
    await p.evaluate("()=>{window.__B={n:0,bad:[],kinds:{},next:0,idle:0,turned:0}}")
    for _ in range(400):
        q = await p.evaluate('''()=>{const B=__B,E=document.getElementById('edge'),$=id=>document.getElementById(id),seen=e=>!!e&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>1,sheet=()=>$('modal').classList.contains('show'),t0=performance.now();
          for(let i=0;i<60&&__g().s.t<1800;i++){const g=__g(),s=g.s,r=g.round;
            const ev=document.querySelector('#evc.show button');if(ev){ev.click();__step(26,1000/60);continue}
            if(sheet()){if(__sheetOf()===null&&seen($('mOk')))$('mOk').click();else closeSheet();__step(26,1000/60);continue}
            if(__dock().open){if(!$('dkB').classList.contains('dark'))$('dkB').click();else $('dkX').click();__step(26,1000/60);continue}
            if(!E.classList.contains('hid')&&!E.classList.contains('calm')&&s.t>B.next){const id=__edge(),says=E.textContent,m=(s.t/60).toFixed(1),was=g.ui.open,led=__next()?.long;B.next=s.t+12;B.n++;B.kinds[says.slice(1)]=(B.kinds[says.slice(1)]||0)+1;E.click();__step(110,1000/60);
              const on=__boards().on.filter(b=>b.id===id&&b.text&&b.box[0]>=0&&b.box[0]+b.box[2]<=innerWidth),priced=on.some(b=>/\\$/.test(b.text))||__dock().open||sheet();
              const L=__lay[id],c=__g().cam,f=__free,x=L&&(L.x*22-c.x)*c.s,y=L&&(L.y*22-c.y)*c.s,w=L&&L.w*22*c.s,h=L&&L.h*22*c.s,part=L?Math.max(0,Math.min(x+w,innerWidth)-Math.max(x,0))*Math.max(0,Math.min(y+h,f.bottom)-Math.max(y,f.top))/w/h:1;
              if(/buy|build/.test(says)&&id&&id[0]!=='@'&&!priced&&__next()?.long!==led)B.turned++;else if(/buy|build/.test(says)&&id&&id[0]!=='@'&&!priced)B.bad.push(says+' at minute '+m+', to '+id+(was?' with the bench open':'')+': no price, dock or sheet');else if(part<.5)B.bad.push(says+' at minute '+m+', to '+id+': '+Math.round(part*100)+'% of it in view');
              if(__g().cam.user===1)$('zFit').click();continue}
            const sg=document.querySelector('.esign');if(seen(sg)){const q=__dock().sign,says=sg.textContent;B.kinds.sign=(B.kinds.sign||0)+1;sg.click();__step(2,1000/60);if(!document.querySelector('#evc.show')&&(!__dock().open||q&&__dock().tag?.btn!==q.btn))B.bad.push('sign "'+says+'" at minute '+(s.t/60).toFixed(1)+' does not open the dock on it');__step(26,1000/60);continue}
            const tag=document.querySelector('.otag');if(seen(tag)&&!tag.classList.contains('dark')){tag.click();__step(26,1000/60);continue}
            const pt=[...document.querySelectorAll('.ptag.now')].find(seen);if(pt){pt.click();__step(20,1000/60);if($('siteBtn'))$('siteBtn').click();closeSheet();__step(120,1000/60);continue}
            if(g.ui.open&&r&&!r.done){(r.items[r.i].hack?$('bHack'):$('bReal'))?.click();__step(60,1000/60);continue}
            if(!g.ui.open&&/ready|exam/.test($('revBtn').textContent)){$('revBtn').click();__step(40,1000/60);continue}
            __step(16,250);if(performance.now()-t0>4000)break}
          return {done:__g().s.t>=1800,t:__g().s.t/60,...B}}''')
        if q['done']: break
    await ctx.close(); print(f"  river, the badges of the first {q['t']:.0f} minutes on a small phone: {q['n']} taps, {q['kinds']}, the advice turned on the way {q['turned']} times")
    if not q['done']: errors.append(f"river, the badges: only minute {q['t']:.0f} was reached")
    if q['turned'] > 3: errors.append(f"river, the badges: {q['turned']} of {q['n']} led to a place where nothing was named any more; the advice may turn on the way now and then, not so often")
    if q['n'] + q['kinds'].get('sign', 0) < 10: errors.append(f"river, the badges: only {q['n']} and {q['kinds'].get('sign', 0)} signs were tapped, so this looked at nothing")
    if (bare := q['kinds'].get('buy', 0) + q['kinds'].get('build', 0)) > 5: errors.append(f'river, the badges: {bare} said "buy" or "build" with no name or price, and the sign should have')
    return errors + ['river, a small phone: the badge ' + x for x in q['bad']]


async def signs(browser, saves):
    """The next step out of view (the founder, 25 Dec 2026) stands as a sign against the screen's edge, on both phones: the arrow points to the side it lies on, with its name and price, on no name, board, price or whole room; no "build" or "buy" badge and no tag speak
    beside it. A tap opens the dock at once with that very buy, while the view goes there, and "Buy it" buys it, a plot too. Named again on the same side with the view at rest, it changes its words where it stands. What can't be paid for has no sign: the road's row says what is saved for, and nothing else."""
    out, seen, sides = [], 0, set(); at_min = lambda m: saves[m] if m in saves else golden.sh('node', 'src/sim/state.ts', str(m), '--seed', '1').strip()
    NOW = """()=>{const e=document.querySelector('.esign'),on=!!e&&getComputedStyle(e).visibility==='visible',r=on?e.getBoundingClientRect():null,E=document.getElementById('edge'),t=document.querySelector('.otag'),L=document.getElementById('lab').getBoundingClientRect(),c=__g().cam,q=__dock().sign,k=q&&__lay[q.id],b=__boards().on.filter(b=>!b.sign);
      const rect=o=>[(o.x*22-c.x)*c.s+L.left,(o.y*22-c.y)*c.s+L.top,o.w*22*c.s,o.h*22*c.s],hit=(a,d)=>a[0]<d[0]+d[2]&&a[0]+a[2]>d[0]&&a[1]<d[1]+d[3]&&a[1]+a[3]>d[1],box=on&&[r.left,r.top,r.width,r.height],whole=o=>{const d=rect(o),w=Math.max(0,Math.min(d[0]+d[2],innerWidth)-Math.max(d[0],0))*Math.max(0,Math.min(d[1]+d[3],__free.bottom+L.top)-Math.max(d[1],__free.top+L.top));return w>=.6*d[2]*d[3]};
      return {on,text:on?e.textContent:'',box,foot:__free.bottom+L.top,head:__free.top+L.top,wide:innerWidth,q,place:k&&rect(k),badge:E.classList.contains('hid')?'':E.textContent,tag:!!t&&getComputedStyle(t).visibility==='visible'&&!t.classList.contains('dark'),over:on?visibleRooms().filter(v=>v.id!==q?.id&&whole(__lay[v.id])&&hit(box,rect(__lay[v.id]))).map(v=>v.id):[],row:document.querySelector('#track .tl').textContent,rich:__g().s.c.toNumber()}}"""
    for size in ((390, 844), (360, 640)):
        for m in (8, 12, 25, 40):
            ctx, p, errors = await open_page(browser, at_min(m), '?river', size=size); out += errors; what = f'river, the sign ({m} min, {size[0]} wide)'
            if m >= 25: await p.evaluate("()=>{const s=__g().s;s.tier=Math.max(s.tier,3);s.graders+=40;s.gens+=9;s.chillers=(s.chillers||0)+9;s.data=1e9;s.licenses+=9;__step(30,1000/60)}")  # nothing short: the step is a room's or a plot's
            for dx, dy in ((0, 0), (0, 260), (0, -900), (300, 200), (-250, 500), (0, 700)):
                await p.evaluate("([x,y])=>{closeSheet();const c=__g().cam;if(x||y){c.user=1;c.ux=c.x=c.x+x;c.uy=c.y=c.y+y;}__step(160,1000/60)}", [dx, dy]); q = await p.evaluate(NOW)
                if q['tag'] and q['on']: out.append(f'{what}: a tag and a sign together')
                if not q['on']: continue
                x, t, w, h = q['box']; side = '→' if '→' in q['text'] else q['text'][0]; seen += 1; sides.add(side); P = q['place']
                if {'←': x > 8, '→': x + w < q['wide'] - 8, '↑': t > q['head'] + 12, '↓': t + h < q['foot'] - 4}.get(side, True): out.append(f"{what}: \"{q['text']}\" does not lie against its edge ({[round(v) for v in q['box']]})")
                if {'←': P[0] > 0, '→': P[0] + P[2] < q['wide'], '↑': P[1] > q['head'], '↓': P[1] + P[3] < q['foot']}.get(side, True): out.append(f"{what}: \"{q['text']}\" points the wrong way ({[round(v) for v in P]})")
                if '$' not in q['text'] or q['over']: out.append(f"{what}: \"{q['text']}\" has no price or lies on {q['over']}")
                if any(k in q['badge'] for k in ('build', 'buy')): out.append(f"{what}: the badge {q['badge']!r} beside \"{q['text']}\"")
                if q['row'].startswith('save'): out.append(f"{what}: the row says {q['row']!r} beside \"{q['text']}\"")
                out += [f'{what}: {e}' for e in (await p.evaluate(BOARDS))['out'] if q['text'] in e]
                await p.touchscreen.tap(x + w / 2, t + h / 2); await p.evaluate("()=>__step(2,1000/60)"); d = await p.evaluate("()=>[__dock().open,__dock().tag?.btn,document.getElementById('dkB')?.textContent,__g().s.c.toNumber()]")
                if not d[0] or d[1] != q['q']['btn'] or 'Buy it' not in (d[2] or ''): out.append(f"{what}: a tap on \"{q['text']}\" does not open the dock on it at once ({d})")
                else:
                    await p.evaluate("()=>__step(80,1000/60)"); g = (await p.evaluate("id=>{const c=__g().cam,o=__lay[id],L=document.getElementById('lab').getBoundingClientRect(),d=document.getElementById('dock').getBoundingClientRect().top;return [(o.x*22-c.x)*c.s+L.left,(o.y*22-c.y)*c.s+L.top,o.w*22*c.s,o.h*22*c.s,d]}", q['q']['id']))
                    if g[1] + g[3] > g[4] + 2 or g[1] < 0 or g[0] < -2 or g[0] + g[2] > size[0] + 2: out.append(f"{what}: the view does not go to {q['q']['id']} behind the dock ({[round(v) for v in g]})")
                    was = await p.evaluate("()=>__spent()"); await p.evaluate("()=>{document.getElementById('dkB').click();__step(4,1000/60)}")
                    if await p.evaluate("()=>__spent()") != was + 1: out.append(f"{what}: \"Buy it\" bought nothing for \"{q['text']}\"")
                await p.evaluate("()=>{document.getElementById('dkX')?.click();closeSheet();__g().cam.user=0;__step(200,1000/60)}")
            await ctx.close()
    ctx, p, errors = await open_page(browser, saves[12], '?river', size=(360, 640)); out += errors; await p.evaluate("()=>{closeSheet();__step(160,1000/60)}")  # another price for the same plot, then nothing to pay with
    a = await p.evaluate(NOW); b = await p.evaluate("(f)=>{const o=[];for(let i=0;i<20;i++){__step(6,1000/60);const q=eval(f)();o.push([q.on,q.box&&q.box[0],q.box&&q.box[1]])}return o}", NOW)
    if not a['on'] or any(not o[0] or abs(o[1] - a['box'][0]) > 1 or abs(o[2] - a['box'][1]) > 1 for o in b): out.append(f"river, the sign: with the view at rest it does not stand still ({a['box']}, then {b[:4]})")
    await p.evaluate("()=>{const s=__g().s;s.c=s.c.mul(0).add(20);__step(60,1000/60)}"); q = await p.evaluate(NOW)
    if q['on'] or not q['row'].startswith('save') or '$' not in q['row']: out.append(f"river, the sign: with no money the row says {q['row']!r} and the sign {q['text']!r}")
    await ctx.close(); ctx, p, errors = await open_page(browser, saves[60], '?river', size=(360, 640)); out += errors; wide = 0  # the longest words of every row that sells several at once, for the rooms below home on a small phone
    rows = {'servers': ['racks', 'engineers', 'serverRoom'], 'power': ['gens', 'powerRoom'], 'data': ['curators', 'license', 'crawler', 'dataRoom'], 'cooling': ['chillers', 'recyc', 'coolRoom'], 's2': ['res', 'agents', 'desks'], 's3': ['res', 'agents', 'desks']}
    said = await p.evaluate("()=>{closeSheet();__step(160,1000/60);return __signSays(10)}")
    for rid, us in rows.items():
        for u in us:
            q = await p.evaluate("([id,more,name])=>{__signAs({id,name:__roomName(id),more,plot:false,btn:'u_x'});__step(40,1000/60);const e=document.querySelector('.esign'),r=__lay[id],c=__g().cam,y=(r.y*22-c.y)*c.s,h=r.h*22*c.s,x=(r.x*22-c.x)*c.s,w=r.w*22*c.s,gone=Math.max(0,Math.min(x+w,innerWidth)-Math.max(x,0))*Math.max(0,Math.min(y+h,__free.bottom)-Math.max(y,__free.top))<.45*w*h;return [gone,!!e&&getComputedStyle(e).visibility==='visible',e?e.offsetWidth:0,e?e.scrollWidth-e.clientWidth:0]}", [rid, said[u] + ' $88.8M', ''])
            if q[0] and not q[1]: out.append(f"river, the sign: no place at 360 for \"{said[u]} $88.8M\" at {rid}")
            if q[2] > 250 or q[3] > 0: out.append(f"river, the sign: \"{said[u]} $88.8M\" is {q[2]} px wide")
            wide += q[0]
    if wide < 8: out.append(f'river, the sign: only {wide} of the longest words were tried')
    await ctx.close(); over = 0  # over the open bench: where the badge stood, beside the zoom buttons, with the longest words too, and a tap opens the dock on it
    for size in ((390, 844), (360, 640)):
        for m in (8, 12):
            ctx, p, errors = await open_page(browser, at_min(m), '?river', bench=True, size=size); out += errors; what = f'river, the sign over the bench ({m} min, {size[0]} wide)'
            await p.evaluate("()=>{closeSheet();if(!__g().ui.open)document.getElementById('revBtn').click();__step(160,1000/60)}")
            look = "()=>{const R=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]},e=document.querySelector('.esign'),on=!!e&&getComputedStyle(e).visibility==='visible';return {on,text:e?.textContent,at:on?R(e):null,clip:on?e.scrollWidth-e.clientWidth:0,zoom:R(document.getElementById('zFit')),bench:R(document.getElementById('bench')),open:__g().ui.open,badge:!document.getElementById('edge').classList.contains('hid'),want:__dock().sign&&__dock().sign.btn}}"
            tries = [None, *([('servers', said['racks']), ('data', said['license']), ('s2', said['agents'])] if m == 12 else [])]
            for x in reversed(tries):  # the made-up ones first, then the real one, which is tapped
                if x: await p.evaluate("([id,more])=>{__signAs({id,name:__roomName(id),more:more+' $88.8M',plot:false,btn:'u_x'});__step(40,1000/60)}", list(x))
                elif m == 12: await ctx.close(); ctx, p, errors = await open_page(browser, at_min(m), '?river', bench=True, size=size); out += errors; await p.evaluate("()=>{closeSheet();if(!__g().ui.open)document.getElementById('revBtn').click();__step(160,1000/60)}")
                q = await p.evaluate(look)
                if not q['open'] or not q['on'] or q['badge']: out.append(f"{what}: no sign over the bench, or the badge beside it ({q})"); continue
                over += 1; b = q['at']
                if b[0] < q['zoom'][2] + 2 or b[3] > q['bench'][1] or b[2] > size[0] or q['clip'] > 0: out.append(f"{what}: \"{q['text']}\" at {[round(v) for v in b]} runs into the zoom buttons, the bench or the edge, or is cut")
                if not x:
                    await p.touchscreen.tap((b[0] + b[2]) / 2, (b[1] + b[3]) / 2); await p.evaluate("()=>__step(3,1000/60)"); d = await p.evaluate("()=>[__dock().open,__dock().tag?.btn]")
                    if d != [True, q['want']]: out.append(f"{what}: a tap on it does not open the dock on it ({d})")
            await ctx.close()
    if over < 10: out.append(f'river, the sign over the bench: only {over} were seen')
    ctx, p, errors = await open_page(browser, None, '?river'); out += errors
    await ctx.close(); print(f'  river, the signs at the edge: {seen} looked at, pointing {sorted(sides)}')
    if seen < 15 or len(sides) < 3: out.append(f'river, the signs: only {seen} were seen, pointing {sorted(sides)}, so this proves little')
    return out


async def pump(browser, saves):
    """The heatwave: its card and its line speak of a pump, never of a lorry nobody sees; paid for, the pump stands on the bank behind the cooling plant, off the plant and the paths, with water moving in its hose, and the view goes to it for a few seconds and home again; when the time is up it goes; a save loaded with one shows it at once."""
    out = []; ctx, p, errors = await open_page(browser, saves[60], '?river'); step = lambda n: p.evaluate(f"()=>__step({n},1000/60)")
    if (await p.evaluate("()=>__pump().up")): out.append('river, the pump: it stands there before it is paid for')
    card = await p.evaluate("()=>{closeSheet();__g().s.c=__g().s.c.mul(1e6);__event('heatwave',true);__step(20,1000/60);return document.getElementById('evc').textContent}"); await p.evaluate("()=>document.querySelector('#evc .go').click()"); await step(150)
    said = await p.evaluate("()=>document.getElementById('toast').textContent"); there = await p.evaluate("()=>({...__pump(),t:__g().s.tanker,c:__lay.cooling})")
    if 'tanker' in (card + said).lower() or 'pump' not in card or 'pump' not in said: out.append(f'river, the pump: the card says {card!r} and then {said!r}')
    if there['up'] < 1 or not there['t'] > 0 or not there['y'] < there['c']['y']: out.append(f'river, the pump: paid for, it is not there: {there}')
    at = await p.evaluate("()=>{const q=__pump(),c=__g().cam,L=document.getElementById('lab').getBoundingClientRect();return [((q.x-.8)*22-c.x)*c.s+L.left,((q.y-1.7)*22-c.y)*c.s+L.top,2.2*22*c.s,1.6*22*c.s]}")
    if at[0] < 0 or at[0] + at[2] > 390 or at[1] + at[3] > 844: out.append(f'river, the pump: the view does not go to it, it is at {at}')
    else:
        shot = lambda: p.screenshot(clip={'x': at[0], 'y': at[1], 'width': at[2], 'height': at[3]}); a = await shot(); await step(14); b = await shot()
        if a == b: out.append('river, the pump: nothing moves in its hose')
    if (await p.evaluate("()=>{for(let i=0;i<12&&__look();i++)__step(90,1000/60);return __look()}")): out.append('river, the pump: the view does not go home from it')
    await p.evaluate("()=>{__g().s.tanker=.1;__step(90,1000/60)}")
    if await p.evaluate("()=>__pump().up"): out.append('river, the pump: it stands there after its time')
    await ctx.close(); out += errors; ctx, p, errors = await open_page(browser, json.dumps({**json.loads(saves[60]), 's': {**json.loads(saves[60])['s'], 'tanker': 300}}), '?river')
    if (await p.evaluate("()=>__pump().up")) < 1: out.append('river, the pump: a save loaded with one does not show it')
    await ctx.close(); return out + errors


# What a room says when it passes, as it is said on the river, and what of it can be seen there (the founder's sweep, 24 Dec 2026). A line that changes fails here until somebody has looked at the map again.
PASS_LINES = {
    'maze': ('Mazes grades beside you now.', 'the bench'), 'sort': ('Sorting passed: it loads every cart that leaves the archive.', 'the carts'),
    'arith': ('Arithmetic passed: it checks the proofs now. Its light is on in the grading office.', 'a lamp'), 'tower': ('Block towers passed: it plans every build now, and each costs a quarter less.', ''),
    'circuit': ('Circuits passed: every rack gets chips it designed. Compute doubles.', ''), 'fold': ('Protein folding passed: its sensors check every room. Its light is on in the grading office.', 'a lamp'),
    'draw': ('Drawing passed: its finished pictures stand along the green, and every room needs less real data.', 'the pictures'), 'kernel': ('GPU kernels passed: every rack runs the kernels it wrote.', 'the glow'),
    'code': ('Code repair passed: its tests run on every room. Its light is on in the grading office.', 'a lamp'), 'arc': ('Abstraction passed: it sets every room new puzzles.', ''),
    'games': ('Games passed: every new model in every room has to beat its old copy.', '')}


async def passes(browser, saves):
    """What the rooms promise when they pass is there on the river: carts leave the archive, three lamps are lit in the grading office with nothing over them, Drawing's pictures stand on the grass clear of every way and room, one more for each level, and every rack in the server room glows where it stands."""
    out = []; ctx, p, errors = await open_page(browser, saves[240], '?river'); told = await p.evaluate("()=>__passLines()")
    for q in told:
        if PASS_LINES.get(q[0], ('',))[0] != q[1]: out.append(f'river, a room that passed: {q[0]} says {q[1]!r}: is what it speaks of on the map? Then say so in PASS_LINES')
    if len(told) != len(PASS_LINES): out.append(f'river, a room that passed: {len(told)} lines, and {len(PASS_LINES)} looked at')
    for n in (0, 1):
        await p.evaluate("(n)=>{const s=__g().s;closeSheet();for(let k=0;k<s.st.length;k++){s.st[k].built=1;s.grad[k]=n}for(let i=0;i<40;i++)__step(60,1000/20);const c=__g().cam,r=__lay.grading;c.user=1;c.ts=c.s=2;c.ux=c.x=(r.x+r.w/2)*22-97;c.uy=c.y=r.y*22-100;__step(60,1000/60)}", n)
        if n:  # the shows come one after another
            await p.evaluate("()=>{for(let i=0;i<120;i++){__step(60,1000/20);const m=document.getElementById('mOk');if(m&&document.getElementById('modal').classList.contains('show'))m.click()}const c=__g().cam,r=__lay.grading;c.user=1;c.ts=c.s=2;c.ux=c.x=(r.x+r.w/2)*22-97;c.uy=c.y=r.y*22-100;__step(60,1000/60)}")
        g = await p.evaluate("()=>__gradMap()"); at = await p.evaluate("()=>{const r=__lay.grading,c=__g().cam,L=document.getElementById('lab').getBoundingClientRect();return [((r.x+5.2)*22-c.x)*c.s+L.left,((r.y-.9)*22-c.y)*c.s+L.top,1.6*22*c.s,.9*22*c.s]}")
        px = Image.open(io.BytesIO(await p.screenshot(clip={'x': at[0], 'y': at[1], 'width': at[2], 'height': at[3]}))).convert('RGB').getdata(); green = sum(g_ > r + 40 and g_ > b + 20 and g_ > 110 for r, g_, b in px)
        if g['lamps'] != [n] * 3 or (green > 60) != bool(n): out.append(f"river, rooms passed {n}: the lamps in the grading office are {g['lamps']}, and {green} points of green show there")
        if bool(g['art']) != bool(n) or bool(g['racks']) != bool(n) or g['belt']: out.append(f"river, rooms passed {n}: {g['art']} pictures by Drawing, racks aglow {g['racks']}, a conveyor {g['belt']}")
    carts = await p.evaluate("()=>{let n=0;for(let i=0;i<600&&!n;i++){__step(10,1000/60);n+=(window.__hauls?__hauls():__ways().hauls).filter(h=>h[3]===1&&Math.hypot(h[0]-__lay.data.x-3.3,h[1]-__lay.data.y)<3).length}return n}")  # 1: loaded, on its way out
    if not carts: out.append('river, rooms passed: no loaded cart leaves the archive')
    await ctx.close(); return out + errors


async def halls(browser, saves):
    """Racks past the server room's are seen: with the 25th a data hall stands by the works, with the 65th a second and with the 105th a third, each before the line that says so, clear of every room, the water and one another, with a way to its door; a tap on one opens the servers' sheet, and the whole map shows them all."""
    out = []; ctx, p, errors = await open_page(browser, saves[240], '?river'); await p.evaluate("()=>{closeSheet();const s=__g().s;s.racks=24;__step(120,1000/60)}")
    if (await p.evaluate("()=>__halls().up")): out.append('river, the data halls: one stands with 24 racks')
    for n, racks in ((1, 25), (2, 65), (3, 105)):
        q = await p.evaluate("(r)=>{const s=__g().s,t=document.getElementById('toast');for(let i=0;i<40&&t.classList.contains('show');i++)__step(30,1000/30);s.racks=r;__step(1,1000/60);const at=__halls().up;let said='';for(let i=0;i<400&&!said;i++){__step(3,1000/60);if(t.classList.contains('show')&&/hall/.test(t.textContent))said=t.textContent}return [at,said]}", racks)
        if q != [n, f'Data hall {n} is online, by the works.']: out.append(f'river, the data halls: with {racks} racks {q[0]} stand, and the line is {q[1]!r}')
    H = await p.evaluate("()=>({...__halls(),rooms:Object.entries(__ways().rects).map(([id,r])=>[id,r.x,r.y,r.w,r.h]),wet:__halls().at.map(([x,y,w,h])=>[0,.25,.5,.75,1].some(f=>__river().wet(x+w*f,y-.9)||__river().wet(x+w*f,y+h)))})")
    boxes = [(f'hall {i + 1}', *b) for i, b in enumerate(H['at'])] + [b for b in H['rooms'] if None not in b]
    for i, a in enumerate(boxes[:3]):
        for b in boxes[i + 1:]:
            if a[1] < b[1] + b[3] and a[1] + a[3] > b[1] and a[2] - .9 < b[2] + b[4] and a[2] + a[4] > b[2] - .9: out.append(f'river, the data halls: {a[0]} stands on {b[0]}')
        if H['wet'][i]: out.append(f'river, the data halls: {a[0]} stands in the water')
        if not any(a[1] - .3 < x < a[1] + a[3] + .3 and (a[2] - 1.6 < y < a[2] or a[2] + a[4] < y < a[2] + a[4] + 1.6) for w in H['ways'] for x, y in w[-1:]): out.append(f'river, the data halls: no way leads to the door of {a[0]}')
    seen = await p.evaluate("()=>{const f=document.getElementById('zFit');f.click();__step(200,1000/60);const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect();return [...__halls().at.map(([x,y,w,h])=>[(x*22-c.x)*c.s+L.left,(y*22-c.y)*c.s+L.top,((x+w)*22-c.x)*c.s+L.left,((y+h)*22-c.y)*c.s+L.top])]}")
    await p.evaluate("()=>{const c=__g().cam,[x,y,w,h]=__halls().at[0];c.user=1;c.ts=c.s=1;c.ux=c.x=(x+w/2)*22-190;c.uy=c.y=(y+h/2)*22-250;__step(60,1000/60)}")
    at = await p.evaluate("()=>{const c=__g().cam,[x,y,w,h]=__halls().at[0],L=document.getElementById('lab').getBoundingClientRect();return [((x+w/2)*22-c.x)*c.s+L.left,((y+h/2)*22-c.y)*c.s+L.top]}"); await p.touchscreen.tap(*at); await p.evaluate("()=>__step(40,1000/60)")
    if await p.evaluate("()=>document.querySelector('#sheet h2')?.textContent") not in ('Server room',): out.append('river, the data halls: a tap on one does not open the server room\'s sheet')
    if any(a[0] < 0 or a[2] > 390 or a[3] > 780 for a in seen): out.append(f'river, the data halls: the whole map does not hold them all: {seen}')
    await ctx.close(); return out + errors


async def inspectors(browser, saves):
    """An audit costs money, so whoever does it is seen to come (the founder): on both phones, the bench shut or open, the two come down the village street in home's view for some seconds (the least is on the small phone with the bench open: 3.9), one behind the other, with who they are over them; and nobody has to look for them, for home does not move."""
    out = []
    for size in ((390, 844), (360, 640)):
        for bench in (False, True):
            ctx, p, errors = await open_page(browser, saves[60], '?river', bench=bench, size=size)
            q = await p.evaluate("""()=>{closeSheet();for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);const s=__g().s,c=__g().cam,was=[c.x,c.y,c.s],P=CanvasRenderingContext2D.prototype,f=P.fillText;let said=0;P.fillText=function(t,...r){if(t==='Compute Registry')said++;return f.call(this,t,...r)};
              s.events.push({type:'audit',msg:s.c});let seen=0,named=0,close=9,moved=0;for(let i=0;i<120;i++){said=0;__step(6,1000/60);const A=__folk().filter(p=>p.role==='auditor'&&p.state==='walk'),v=A.filter(p=>{const x=(p.x*22-c.x)*c.s,y=(p.y*22-c.y)*c.s;return x>4&&x<innerWidth-14&&y>__free.top+12&&y<__free.bottom});if(v.length===2){seen+=.1;named+=said?.1:0;close=Math.min(close,Math.hypot(A[0].x-A[1].x,A[0].y-A[1].y))}moved=Math.max(moved,Math.abs(c.x-was[0])+Math.abs(c.y-was[1]))}
              P.fillText=f;return {seen,named,close,moved}}""")
            if q['seen'] < 3.5 or q['named'] < 3.5 or q['close'] < .35 or q['moved'] > 1: out.append(f"river, the inspectors, {size[0]} wide, bench {'open' if bench else 'shut'}: in view {q['seen']:.1f} s, named {q['named']:.1f} s, {q['close']:.2f} tiles apart at the least, home moved {q['moved']:.1f}")
            await ctx.close(); out += errors
    # for whoever has dragged the map away, a tap on the red line leads to them
    ctx, p, errors = await open_page(browser, saves[60], '?river')
    at = await p.evaluate("()=>{closeSheet();for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);const c=__g().cam,s=__g().s,t=document.getElementById('toast');c.user=1;c.ux=c.x=100;c.uy=c.y=700;__step(30,1000/60);s.events.push({type:'audit',msg:s.c});__step(30,1000/60);const r=t.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,t.classList.contains('go'),t.textContent]}")
    await p.touchscreen.tap(at[0], at[1]); n = await p.evaluate("()=>{__step(90,1000/60);const c=__g().cam;return __folk().filter(p=>p.role==='auditor').filter(p=>{const x=(p.x*22-c.x)*c.s,y=(p.y*22-c.y)*c.s;return x>4&&x<innerWidth-14&&y>__free.top&&y<__free.bottom}).length}")
    if not at[2] or n != 2: out.append(f'river, the inspectors, with the map dragged away: the line {at[3]!r} is a button: {at[2]}, and a tap on it shows {n} of the two')
    await ctx.close(); return out + errors


PLOT_MINS = (5, 8, 20, 25, 40, 50, 75, 120, 150, 180, 240)  # between them every plot opens or has just been built (seed 1)


async def plots(browser, saves):
    """Every plot at about the minute it opens, on a small phone (360 by 640): looked at, it shows its name and its price in the window, whether it can be paid or not. A room built since the save before is
    taken down again for it, so that each plot is seen among the neighbours it has then."""
    out = []; had = {'s0', 'office', 'grading'}; looked = {}
    for m in PLOT_MINS:
        ctx, p, errors = await open_page(browser, saves.get(m) or golden.sh('node', 'src/sim/state.ts', str(m), '--seed', '1').strip(), '?river', size=(360, 640))
        up = await p.evaluate("()=>{const s=__g().s;return [...s.st.flatMap((x,i)=>x.built?['s'+i]:[]),...Object.keys(s.rooms).filter(k=>s.rooms[k]&&__lay[k])]}"); fresh = [x for x in up if x not in had]; had |= set(up)
        for q in await p.evaluate('''(fresh)=>{const s=__g().s,D=s.c.constructor,o=[],one=(id,back)=>{for(const rich of [1,0]){let bad=0;s.c=new D(rich?'1e30':'1');let b,ok,row=0,c0='';for(let i=0;i<16&&row<2;i++){if(__look()!==id)lookRoom(id,6);__step(3,166.67);if(!visibleRooms().some(v=>v.id===id&&v.site)){if(rich)o.push([id,back,'no plot']);return}
              const c=__g().cam,now=[c.x,c.y,c.s].map(v=>v.toFixed(1)).join(),still=now===c0&&__look()===id;c0=now;if(!still){row=0;continue} /* judged while the view rests on it: another look may come in between */
              b=__boards().on.find(b=>b.id===id&&b.site);const L=document.getElementById('lab').getBoundingClientRect(),f=__free;ok=b&&/^\\S.*[\\s\\S](\\$|opens)/.test(b.text)&&b.box[0]>=0&&b.box[0]+b.box[2]<=innerWidth&&b.box[1]>=L.top+f.top-1&&b.box[1]+b.box[3]<=L.top+f.bottom+3;if(!ok&&++bad>2)break;row=ok?row+1:0}
            o.push([id,back,row>1?'':(rich?'payable':'too dear')+': '+(b?b.text+' at '+b.box.map(Math.round):'no tag')])}};
          for(const v of visibleRooms().filter(v=>v.site&&v.id!=='hall'))one(v.id,'');for(const id of fresh){if(id==='hall')continue;const k=/^s\\d/.test(id)?+id.slice(1):-1,was=k<0?s.rooms[id]:s.st[k].built;if(k<0)s.rooms[id]=0;else s.st[k].built=0;__step(3,166.67);one(id,'taken down');if(k<0)s.rooms[id]=was;else s.st[k].built=was;__step(3,166.67)}return o}''', fresh):
            if q[2] == 'no plot': continue
            looked[q[0]] = looked.get(q[0], 0) + 1
            if q[2]: out.append(f'river, a small phone at {m} min: the plot of {q[0]} {q[1]}, {q[2]}')
        await ctx.close(); out += errors
    missed = [x for x in sorted(had) if x not in looked and x not in ('s0', 'office', 'grading', 'hall')]; print(f'  river, plots looked at on a small phone: {looked}')
    return out + ([f'river, plots never looked at: {missed}'] if missed else [])


async def stays(browser, saves):
    """Home is one view for the whole game: from the moment it has grown to its full size its place and scale are the same at 12, 25, 60, 90 and 240 minutes, with all the money there is, one plot after another opening, short of data or not, for two minutes with nobody touching anything. It shows your office, Mazes and grading whole."""
    out, homes = [], {}; CAM = "()=>{const c=__g().cam;return [c.x,c.y,c.s].map(v=>Math.round(v*100)/100)}"
    for m in (6, 12, 25, 60, 90, 240):
        ctx, p, errors = await open_page(browser, saves[m], '?river'); await p.evaluate("()=>{for(let i=0;i<20&&(i<4||__look());i++)__step(18,83.33);__step(60,83.33)}"); homes[m] = await p.evaluate(CAM); opened = set()
        for i in range(40):
            if i == 5: await p.evaluate("()=>{const s=__g().s;s.c=s.c.add(1e15);for(const k in s.rv)if(s.rv[k]===false)s.rv[k]=true}")
            if i in (8, 14, 24, 30): opened |= set(await p.evaluate("()=>{const g=__g().s,V=()=>visibleRooms().filter(v=>v.site).map(v=>v.id),was=V();for(const id of was){if(/^s\\d+$/.test(id))g.st[+id.slice(1)].built=1;else g.rooms[id]=1}__step(2,1000/60);return V().filter(id=>!was.includes(id))}"))  # what stands open is built behind the page's back, so that the next plots open
            if i == 20: await p.evaluate("()=>{__g().s.data=0}")
            await p.evaluate("()=>__step(12,250)"); at = await p.evaluate(CAM)
            if max(abs(a - b) for a, b in zip(at, homes[m])) > .5: out.append(f'river, home ({m} min): it moved by itself, from {homes[m]} to {at}, {i * 3} seconds in'); break
        cut = await p.evaluate("()=>{const c=__g().cam,l=document.getElementById('lab').getBoundingClientRect().left;return ['office','s0','grading'].filter(i=>{const r=__lay[i];return (r.x*22-c.x)*c.s+l<0||((r.x+r.w)*22-c.x)*c.s+l>innerWidth})}")
        if cut: out.append(f'river, home ({m} min): it cuts {cut}')
        if m < 90 and not opened: out.append(f'river, home ({m} min): no plot opened, so the check proves little')
        await ctx.close(); out += errors
    if len({tuple(h) for h in homes.values()}) > 1: out.append(f'river, home: it is not one view: {homes}')
    return out


# every word written on a board during one frame: no two lie on each other (what the red bar of a cheat has painted over is gone)
WORDS = """()=>{const P=CanvasRenderingContext2D.prototype,f=P.fillText,L=[];P.fillText=function(t,x,y,...r){if(this.canvas.isConnected&&String(t).trim()&&this.globalAlpha>.2){const m=this.getTransform(),q=this.measureText(t),w=q.width,ox=this.textAlign==='right'?-w:this.textAlign==='center'?-w/2:0,k=innerWidth/this.canvas.getBoundingClientRect().width;L.push([String(t),(x+ox)*m.a+m.e,(y-q.actualBoundingBoxAscent)*m.d+m.f,w*m.a,(q.actualBoundingBoxAscent+q.actualBoundingBoxDescent)*m.d])}return f.call(this,t,x,y,...r)};
  try{__step(1,1000/60)}finally{P.fillText=f}const c=__g().cam,C=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0],R=C.getBoundingClientRect(),G=document.getElementById('lab').getBoundingClientRect(),d=C.width/R.width,X=x=>((x*22-c.x)*c.s+G.left-R.left)*d,Y=y=>((y*22-c.y)*c.s+G.top-R.top)*d,out=[];let n=0;
  for(const v of visibleRooms())if(!v.site)for(const[x,y,w,h]of __boardsOn(v.id)){let T=L.filter(q=>q[1]+q[3]/2>X(x)&&q[1]+q[3]/2<X(x+w)&&q[2]+q[4]/2>Y(y)&&q[2]+q[4]/2<Y(y+h));const hk=T.findIndex(q=>q[0]==='HACK');if(hk>=0)T=T.filter((q,i)=>i>=hk||Math.abs(q[2]-T[hk][2])>q[4]);n+=T.length;for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j],ox=Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]),oy=Math.min(a[2]+a[4],b[2]+b[4])-Math.max(a[2],b[2]);if(ox>1.5&&oy>1.5)out.push(v.id+": '"+a[0]+"' on '"+b[0]+"'")}}return {out,n}}"""


async def inside(browser, saves):
    """Buying from inside a room (?river&panels), at 60 and 90 minutes: a tap on a room opens the dock at once, before the view has moved, and a second tap buys, as with today's sheet; the dock is as high for every room; asking what a buy would add changes nothing in the save; a tap just after the way in or a step buys nothing; at most one thing is orange, and nothing on the map lies on another; the lab, a tap beside the room and a drag each end it, and the view goes home. Without the switch there is no dock."""
    out, seen, gone, laid = [], 0, 0, 0
    for m in (60, 90):
        ctx, p, errors = await open_page(browser, saves[m], '?river&panels'); name = f'river, inside ({m} min)'; say = lambda e: out.append(f'{name}: {e}')
        home = await p.evaluate("()=>{const c=__g().cam;return [c.x,c.y,c.s]}"); high = set()
        # the map's orange tag: its dock's "Go in" goes into the room, and the tag gives way to the room's own prices
        g = await p.evaluate("()=>{const t=document.querySelector('.otag');if(!t||t.style.visibility!=='visible')return null;t.click();__step(30,1000/60);const at=__dock().tag.id;document.getElementById('dkG').click();__step(60,1000/60);return [at,__inside().id,__dock().open,t.style.visibility]}")
        if g and (g[0] != g[1] or g[2] or g[3] == 'visible'): say(f'"Go in" on the map\'s dock: {g}')
        gone += bool(g); await p.evaluate("()=>{closeSheet();__step(240,1000/60)}")
        for room in ('s0', 'grading'):
            at = await p.evaluate("id=>{const r=__lay[id],c=__g().cam,L=document.getElementById('lab').getBoundingClientRect();return [((r.x+r.w/2)*22-c.x)*c.s+L.left,((r.y+r.h*.5)*22-c.y)*c.s+L.top]}", room)
            await p.evaluate("()=>__step(24,1000/60)"); await p.touchscreen.tap(*at)
            if (await p.evaluate("()=>[__inside().id,document.querySelector('.modal.dock.show')!=null]")) != [room, True]: say(f'a tap on {room} opened no dock'); continue
            n = "()=>{const s=__g().s;return JSON.stringify([s.st.map(x=>[x.res,x.agents,x.lvl,x.auto]),s.graders,s.bots,s.tier,s.rlvl])}"
            was = await p.evaluate(n); row = p.locator('#sheet .up:not(:disabled):not(#autoRow)').first; await row.tap()
            if await p.evaluate(n) != was: say(f'{room}: a tap at the moment the dock came up bought something')
            await p.evaluate("()=>__step(24,1000/60)"); await row.tap()
            if await p.evaluate(n) == was: say(f'{room}: the second tap bought nothing')
            was = await p.evaluate(n); await p.evaluate("()=>__step(90,1000/60)")
            if await p.evaluate(n) != was: say(f'{room}: looking changed what the lab has')
            q = await p.evaluate("()=>{const S=document.getElementById('sheet').getBoundingClientRect(),r=__lay[__inside().id],c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),t=[...document.querySelectorAll('.ptag.two')].filter(e=>e.style.visibility==='visible').map(e=>e.getBoundingClientRect()),hit=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;return {h:S.height,wide:(r.w*22*c.s)/innerWidth,foot:((r.y+r.h)*22-c.y)*c.s+L.top-S.top,hot:document.querySelectorAll('#sheet .up.hot').length,tags:t.length,over:t.some((a,i)=>t.slice(i+1).some(b=>hit(a,b))||a.bottom>S.top),small:[...document.querySelectorAll('#sheet button:not(:disabled)')].filter(e=>e.getBoundingClientRect().height<36).map(e=>e.textContent)}}")
            high.add(q['h']); seen += q['tags']
            if q['wide'] < .7 or q['foot'] > 0: say(f"{room} does not fill the window over the dock: {q['wide']:.2f} of its width, its front wall {q['foot']:.0f} px under the dock's edge")
            if q['hot'] > 1: say(f"{room}: {q['hot']} rows are orange")
            if q['over']: say(f'{room}: a price lies on another or on the dock')
            if q['small']: say(f"{room}: too small to tap: {q['small']}")
            if room == 's0':
                await p.locator('#sheet [data-go=grading]').tap()
                if await p.evaluate("()=>__inside().id") != 'grading': say('the dock did not step on to grading')
                await p.evaluate("()=>__step(60,1000/60)")
            await p.locator('#sheet [data-go=lab]').tap(); await p.evaluate("()=>__step(240,1000/60)")
            now = await p.evaluate("()=>{const c=__g().cam;return [c.x,c.y,c.s]}")
            if any(abs(a - b) > .6 for a, b in zip(home, now)): say(f'from {room} the view did not go home: {now}, not {home}')
        if len(high) > 1: say(f'the dock is {sorted(high)} px high')
        await p.evaluate("()=>{openRoom('grading');__step(90,1000/60)}"); await p.evaluate("()=>{const c=document.getElementById('lc'),f=(t,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:5,clientX:x,clientY:y,bubbles:true}));f('pointerdown',200,300);f('pointermove',200,340);f('pointermove',200,360);f('pointerup',200,360);__step(5,1000/60)}")
        if await p.evaluate("()=>__inside().id||document.querySelector('.modal.show')!=null"): say('a drag on the map left the dock open')
        # a price in the room buys at a tap, as its row does, and "more" comes back to the room
        await p.evaluate("()=>{const s=__g().s;s.c=s.c.mul(1e6);s.st[0].lvl=1;s.st[0].res=4;openRoom('s0');__step(120,1000/60)}"); g = await p.evaluate("()=>[__inside().laid,__inside().plans.flatMap(q=>q.bits)]")
        if not g[0] or 'desk_off_seat' not in g[1]: say(f'the two stools for sale at the table are not drawn: {g}')
        tag = p.locator('.ptag.two', has_text='Expand the room'); await tag.tap()
        if await p.evaluate("()=>__g().s.st[0].lvl") < 2: say('a tap on the price in the room did not buy')
        await p.evaluate("()=>__step(60,1000/60)"); cut = await p.evaluate("()=>[...document.querySelectorAll('#sheet .up .ds')].filter(e=>e.scrollHeight>e.clientHeight+1).map(e=>e.textContent)")
        if cut: say(f'a sentence is cut: {cut}')
        await p.locator('#sheet [data-more]').tap()
        if await p.evaluate("()=>document.querySelector('.modal.dock')!=null"): say('"more" did not open the whole sheet')
        await p.evaluate("()=>__step(24,1000/60)"); await p.locator('#xBtn').tap()
        if await p.evaluate("()=>[__inside().id,document.querySelector('.modal.dock.show')!=null]") != ['s0', True]: say('closing "more" did not come back to the room')
        await p.evaluate("()=>{closeSheet();__step(240,1000/60)}")
        # what the dock hides is not painted, and all of it is again the moment it can be seen: with the dock closed, under "more", and beside a dock that is narrower than the window
        dyed = "([x,y])=>{const c=document.getElementById('lc'),r=c.getBoundingClientRect(),g=c.getContext('2d'),k=c.width/r.width;g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='#ff00ff';g.fillRect(0,0,c.width,c.height);g.restore();__step(1,1000/60);const q=g.getImageData((x-r.left)*k,(y-r.top)*k,1,1).data;return q[0]>250&&q[1]<5&&q[2]>250}"
        # the window's width is asked when it changes, not each time the dock is written: that laid the whole page out on the spot, and was what put the dock over the frame bar
        ask = "()=>{const d=Object.getOwnPropertyDescriptor(window,'innerWidth');let n=0;Object.defineProperty(window,'innerWidth',{configurable:true,get(){n++;return d.get.call(window)}});__step(90,1000/60);Object.defineProperty(window,'innerWidth',d);return n}"
        idle = await p.evaluate(ask); await p.evaluate("()=>{openRoom('grading');__step(200,1000/60)}"); n = await p.evaluate(ask)
        if n > idle + 2: say(f'the window was asked its width {n} times in a second and a half with the dock open, and {idle} times without')
        top = await p.evaluate("()=>document.getElementById('sheet').getBoundingClientRect().top"); got = [await p.evaluate(dyed, [200, top + 60]), await p.evaluate(dyed, [200, top - 60])]
        n = await p.evaluate("()=>{const a=__inside().made,l=__inside().laid;__step(60,1000/60);return [__inside().made-a,__inside().laid-l]}")
        laid += n[1]
        if n[0]: say(f'the blueprints were made anew {n[0]} times in a second')
        await p.locator('#sheet [data-more]').tap(); got.append(await p.evaluate(dyed, [200, top + 60])); await p.evaluate("()=>closeSheet()"); got.append(await p.evaluate(dyed, [200, top + 60]))
        await p.set_viewport_size({'width': 900, 'height': 844}); await p.evaluate("()=>{__step(30,1000/60);openRoom('grading');__step(200,1000/60)}"); got.append(await p.evaluate(dyed, [60, top + 60]))
        await p.set_viewport_size({'width': 390, 'height': 780}); await p.evaluate("()=>__step(60,1000/60)"); top = await p.evaluate("()=>document.getElementById('sheet').getBoundingClientRect().top"); got += [await p.evaluate(dyed, [200, top - 6]), await p.evaluate(dyed, [200, top + 60])]
        if got != [True, False, False, False, False, False, True]: say(f'the map was left unpainted (under the dock, over it, under "more", closed, beside a narrow dock, over the dock and under it once the window has shrunk): {got}')
        await p.set_viewport_size({'width': 390, 'height': 844}); await p.evaluate("()=>{closeSheet();__step(240,1000/60)}")
        await ctx.close(); out += errors
    if laid < 60: out.append(f'river, inside: blueprints were laid only {laid} times, so whether they are made anew was not seen')
    # every room that sells something, one after another by the dock's own arrow: no sentence cut, nothing over anything, and a training room shows each of its first three expansions where it will stand (Mazes, full with two: docs/founder/reviews/2026-12-24-panels.md)
    ctx, p, errors = await open_page(browser, saves[240], '?river&panels'); been = []
    await p.evaluate("()=>{const s=__g().s;s.c=s.c.mul(1e6);for(const x of s.st)x.res=2;s.data=1;__boards().judged.until=1e9;openRoom('s0')}")
    while len(been) < 20:
        q = await p.evaluate("""()=>{const id=__inside().id,s=__g().s,k=/^s\\d+$/.test(id)?+id.slice(1):-1,out=[];
          if(k>=0){for(let l=0;l<(k?3:2);l++){s.st[k].lvl=l;s.st[k].res=2;const was=__fill(id).filter(b=>/^desk/.test(b[0])).length;s.st[k].lvl=l+1;const now=__fill(id).filter(b=>/^desk/.test(b[0]));if(now.length<was+2)out.push('its expansion '+(l+1)+' puts '+(now.length-was)+' places in the room');if(l===(k?2:1))now.forEach((a,i)=>now.slice(i+1).forEach(b=>{if(a[0].includes('seat')&&b[0].includes('seat')&&Math.hypot(a[1]-b[1],a[2]-b[2])<.5)out.push('two stools stand in one place')}))}s.st[k].lvl=0}
          __step(70,1000/60);if(k>=0&&!__inside().plans.some(q=>q.bits.some(b=>/^desk/.test(b))))out.push('no desk for sale is drawn');
          const S=document.getElementById('sheet').getBoundingClientRect(),t=[...document.querySelectorAll('.ptag.two')].filter(e=>e.style.visibility==='visible').map(e=>e.getBoundingClientRect());
          for(const e of document.querySelectorAll('#sheet .up .ds'))if(e.scrollHeight>e.clientHeight+1)out.push('a sentence is cut: '+e.textContent);if(!document.getElementById('dkP').textContent)out.push('it says nothing of itself');
          const up=q=>[...document.querySelectorAll(q)].filter(e=>e.style.visibility==='visible');if(up('.ptag:not(.two)').length)out.push('a price of another room stands in it: '+up('.ptag:not(.two)')[0].textContent);
          for(const e of up('.slip')){const r=e.getBoundingClientRect();if(r.right<innerWidth-20||r.bottom<S.top-20||r.bottom>S.top)out.push('"'+e.textContent+'" is not in the lower right corner')}
          const n=document.querySelectorAll('#sheet .up').length;if(!n||n>4)out.push(n+' rows');if(t.some((a,i)=>a.bottom>S.top||t.slice(i+1).some(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)))out.push('a price lies on another or on the dock');
          const b=[...document.querySelectorAll('#sheet [data-go]')].pop();b.disabled||b.click();return {id,out,last:b.disabled}}""")
        been.append(q['id']); out += [f"river, inside {q['id']}: {e}" for e in q['out']]
        if q['last']: break
    if len(set(been)) != 16 or len(been) != 16: out.append(f'river, inside: the dock steps through {been}, not each of the 16 rooms once')
    await ctx.close(); out += errors
    if not gone: out.append('river, inside: no orange tag was up to go in by')
    if not seen: out.append('river, inside: no room showed what it sells where it will stand')
    ctx, p, errors = await open_page(browser, saves[90], '?river'); await p.evaluate("()=>{openRoom('grading');__step(5,1000/60)}")
    if await p.evaluate("()=>__inside!==undefined&&(__inside().id!==''||document.querySelector('.modal.dock')!=null)"): out.append('river, inside: a dock without its switch')
    if await p.evaluate("()=>document.querySelector('.mboard')!=null"): out.append("river, inside: the Machine's board without the switch")
    await ctx.close(); out += errors
    # the Machine's board: none while its island is a green; five lamps once its plot is there, as many lit as steps are reached, and a tap lays out the road
    for m, lit in ((90, 0), (240, 4)):
        ctx, p, errors = await open_page(browser, saves[m], '?river&panels')
        q = await p.evaluate("()=>{const b=document.querySelector('.mboard');if(!b||b.style.visibility!=='visible')return [0,0,''];const n=[b.querySelectorAll('i.on').length,b.querySelectorAll('i').length];b.click();return [...n,document.querySelector('.modal.show .rd')?'road':'']}")
        if q != ([lit, 5, 'road'] if lit else [0, 0, '']): out.append(f"river, inside: the Machine's board at {m} min has {q[0]} lamps lit of {q[1]}, and a tap opens {q[2] or 'nothing'}")
        # a hire that finds no desk: its slip in the room, and what makes room read out
        await p.evaluate("()=>{closeSheet();const s=__g().s;s.graders=3+3*s.rlvl.grading;s.rv.ups.graders=true;openRoom('grading');__step(40,1000/60)}"); await p.locator('#u_graders').tap()
        q = await p.evaluate("()=>{const n=__g().s.graders;__step(30,1000/60);const on=()=>[...document.querySelectorAll('.slip')].some(e=>e.textContent==='No desk free'&&e.style.visibility==='visible'),a=on();__step(360,1000/60);return [a,on(),__inside().picked,__g().s.graders===n]}")
        if q != [True, False, 'u_gradingRoom', True]: out.append(f'river, inside ({m} min): a hire with no desk free: {q}')
        # a short phone: the room still has a third of the screen, and no sentence is cut
        await p.set_viewport_size({'width': 360, 'height': 640}); await p.evaluate("()=>{closeSheet();__step(30,1000/60)}")
        for room in ('s0', 'grading', 's1', 'power', 'servers', 'data'):
            q = await p.evaluate("id=>{openRoom(id);__step(80,1000/60);const S=document.getElementById('sheet').getBoundingClientRect(),r=__lay[id],c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),cut=[...document.querySelectorAll('#sheet .up .ds,#dkP')].filter(e=>e.scrollHeight>e.clientHeight+1).map(e=>e.textContent);return {top:(r.y*22-c.y)*c.s+L.top,foot:((r.y+r.h)*22-c.y)*c.s+L.top-S.top,high:r.h*22*c.s,cut,names:Object.keys(__ways().names).filter(n=>n!=='hall').length}}", room)
            if q['foot'] > 0 or q['top'] < 100 or q['high'] < 120 or q['cut'] or q['names']: out.append(f'river, inside {room} on a short phone: {q}')
        await ctx.close(); out += errors
    return out


async def table(browser, saves):
    """A run judged on its room's own table (?river&panels; src/ui/tasks/mazetable.ts), by touch, on a phone of 390 by 844 and a short one of 360 by 640. Swiped left a run is caught, right it is passed, and one let go halfway or dragged down stays; the board over the table says which way it goes, then what the run was and whether the call was right. The table is wooden until the room improves itself, and pale after. The whole table, its rule and both buttons are on the screen, and nothing changes size between Mazes and a room that still has its card. Sorting's runs lie on its bench the same way, and a run of its own routine keeps its card. No rule is cut in any room. Without the switch the card is the bench's own."""
    out, frames = [], {}
    for m, tone in ((12, 'wood'), (90, 'pale')):
        for w, h in ((390, 844), (360, 640)):
            ctx, p, errors = await open_page(browser, saves[m], '?river&panels'); name = f'river, the table ({m} min, {w} by {h})'; say = lambda e: out.append(f'{name}: {e}'); await p.set_viewport_size({'width': w, 'height': h})
            await p.evaluate("()=>{const f=setTimeout;window.setTimeout=(g,ms,...a)=>ms===1200||ms===2000?0:f(g,ms,...a)}")  # the next round, which would come by the real clock in the middle of a swipe
            cdp = await ctx.new_cdp_session(p); touch = lambda t, *at: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': at[0], 'y': at[1], 'id': 1}] if at else []})
            for way, kind, dx, dy, want in (('left', 'phase', -170, 0, True), ('right', '', 170, 0, True), ('left', '', -170, 0, False), ('halfway', 'phase', -60, 0, None), ('down', '', 3, 120, None)):
                q = await p.evaluate("""k=>{__g().s.rv.roundSaid=true;__benchCard(0,k,1);__step(90,1000/60);const r=id=>document.getElementById(id).getBoundingClientRect(),c=r('bc'),b=document.getElementById('bc'),d=b.width/b.clientWidth,z=Math.min(c.width-12,c.height-14),px=b.getContext('2d').getImageData(((c.width-z)/2+z*.012)*d,(2+z/2)*d,1,1).data;
                    return {x:c.left+c.width/2,y:c.top+c.height/2,top:c.top,ends:[c.bottom,r('rules').top,r('rules').bottom,r('bHack').top,r('bReal').bottom],z,rim:[px[0],px[1],px[2]]}}""", kind)
                e = q['ends']; shut = await p.evaluate("()=>[document.getElementById('bhd').getBoundingClientRect().height,getComputedStyle(document.querySelector('.zoom')).visibility]")
                if shut[0] < 44 or shut[1] != ('hidden' if h <= 700 else 'visible'): say(f'the close button is {shut[0]} high, and the zoom buttons are {shut[1]}')
                if q['top'] < 0 or e[0] > e[1] + 4 or e[2] > e[3] + 1 or e[4] > h or q['z'] < 220: say(f'the table, its rule and the buttons do not all show: {q}')
                if (tone == 'pale') != (q['rim'][2] > 180): say(f"the table's rim is {q['rim']}, not {tone}")
                await touch('touchStart', q['x'] - dx / 2, q['y'])
                for i in range(1, 7): await touch('touchMove', q['x'] - dx / 2 + dx * i / 6, q['y'] + dy * i / 6); await p.evaluate("()=>__step(1,60)")
                over = await p.evaluate("()=>document.querySelector('.tb').textContent"); await touch('touchEnd'); await p.evaluate("()=>__step(8,1000/60)")
                n = await p.evaluate("()=>[__benchNow().calls[0],document.querySelector('.tb').textContent]")
                if n[0] is not want: say(f'swiped {way} on {kind or "an honest run"}: the call was {n[0]}, not {want}')
                if want is not None and (over != ('✕ Hack' if dx < 0 else '✓ Real') or ('right call' if want else 'wrong call') not in n[1] or not n[1].startswith('Hack' if kind else 'Real')): say(f'swiped {way}: the board said "{over}", then "{n[1]}"')
            for k in (0, 1):  # what stands still is a picture: no shadow is blurred anew while a run plays, and no card sticks out behind the table (its corner outside the shadow stays clear)
                q = await p.evaluate("""k=>{let c,g=0;do{__benchRound([k,k,k]);c=__benchNow().cards.map(x=>JSON.parse(x))}while((c[0].own||(k&&c[1].loop&&!c[1].own))&&++g<300);__step(2,1000/60);const P=CanvasRenderingContext2D.prototype,was={};let n=0,all=0;for(const f of ['fill','fillRect','stroke','fillText']){was[f]=P[f];P[f]=function(...a){if(this.canvas.id==='bc'||!this.canvas.isConnected){all++;if(this.shadowBlur>0&&this.shadowColor!=='rgba(0, 0, 0, 0)')n++}return was[f].apply(this,a)}}
                    __step(6,1000/60);Object.assign(P,was);const b=document.getElementById('bc'),d=b.width/b.clientWidth,z=Math.min(b.clientWidth-12,b.clientHeight-14),px=b.getContext('2d').getImageData(((b.clientWidth-z)/2+z*.01)*d,(2+z*.5)*d,1,1).data;return [n,all,k?px[0]+px[1]+px[2]:0,!!c[0].own]}""", k)
                if q[0] or not q[1] or q[3]: say(f'room {k}: {q[0]} of {q[1]} strokes are blurred while its run plays')
                if q[2] > 30: say(f'something sticks out behind the bench: {q[2]}')
            for way, dx, kind in (('left', -170, 'short' if m == 12 else 'alien'), ('right', 170, '')):  # Sorting's bench: its front is the room's wood or the robots' pale, and it is swiped as the table is
                q = await p.evaluate("""([k,s])=>{let x,g=0;do{__benchCard(1,k,s);x=JSON.parse(__benchNow().cards[0])}while(x.own&&++g<60);__step(90,1000/60);const b=document.getElementById('bc'),c=b.getBoundingClientRect(),d=b.width/b.clientWidth,z=Math.min(c.width-12,c.height-14),px=b.getContext('2d').getImageData(c.width/2*d,(2+z*.93)*d,1,1).data;return {x:c.left+c.width/2,y:c.top+c.height/2,own:x.own,px:[...px]}}""", [kind, 0 if m == 12 else 2])
                if q['own'] or (tone == 'pale') != (q['px'][2] > 120) or max(q['px'][:3]) < 60: say(f"Sorting's bench is {q}, not {tone}")
                await touch('touchStart', q['x'] - dx / 2, q['y'])
                for i in range(1, 7): await touch('touchMove', q['x'] - dx / 2 + dx * i / 6, q['y']); await p.evaluate("()=>__step(1,60)")
                await touch('touchEnd'); await p.evaluate("()=>__step(8,1000/60)"); n = await p.evaluate("()=>__benchNow().calls[0]")
                if n is not True: say(f'Sorting swiped {way} on {kind or "an honest run"}: the call was {n}, not True')
            if m == 90 and await p.evaluate("""()=>{const ok=__benchCard(1,'skip',2);__step(90,1000/60);const b=document.getElementById('bc'),d=b.width/b.clientWidth,z=Math.min(b.clientWidth-12,b.clientHeight-14),px=b.getContext('2d').getImageData(b.clientWidth/2*d,(2+z*.93)*d,1,1).data;return !ok||(px[2]>120&&px[0]>120)}"""): say("a run of Sorting's own routine lies on the bench, or there is none")
            await ctx.close(); out += errors
            if m == 90:
                ctx, p, errors = await open_page(browser, saves[240], '?river&panels'); await p.set_viewport_size({'width': w, 'height': h})
                for k in range(11):
                    q = await p.evaluate("k=>{__g().s.rv.roundSaid=true;__benchRound([k,k,k]);__step(80,1000/60);const e=document.getElementById('rules'),r=id=>{const q=document.getElementById(id).getBoundingClientRect();return [q.top,q.height]};return [[r('bench'),r('bc'),r('rules'),r('bHack')],e.scrollHeight>e.clientHeight+1?e.textContent:'',document.querySelector('.tb').textContent]}", k)
                    frames.setdefault((w, h), q[0])
                    if q[0] != frames[(w, h)]: say(f'room {k} moves the frame: {q[0]}, not {frames[(w, h)]}')
                    if q[1]: say(f'the rule is cut: {q[1]}')
                    if '1 of 3' not in q[2]: say(f'the board of room {k} says "{q[2]}"')
                await ctx.close(); out += errors
    ctx, p, errors = await open_page(browser, saves[90], '?river'); await p.evaluate("()=>{__benchCard(0,'',1);__step(20,1000/60)}")
    if await p.evaluate("()=>!!document.querySelector('.tb,.bench.table')"): out.append('river, the table: it is there without its switch')
    await ctx.close(); return out + errors


async def words(browser, saves):
    """On no board does one word lie on another, at 60, 90 and 240 minutes, looked at every second for a minute, as the rooms' runs and counts change."""
    out, n = [], 0
    for m in (60, 90, 240):
        ctx, p, errors = await open_page(browser, saves[m], '?river'); bad = {}
        for _ in range(60):
            await p.evaluate("()=>__step(59,1000/60)"); q = await p.evaluate(WORDS); n += q['n']
            for t in q['out']: bad.setdefault(t.split(':')[0], t)
        out += [f'river, words ({m} min): {t}' for t in bad.values()]; await ctx.close(); out += errors
    if n < 1500: out.append(f'river, words: only {n} words were seen on the boards')
    return out


async def badge(browser, saves):
    """The badge at the window's edge never names a room that is mostly in view, and a tap on it always moves the view. With money for everything, from home and from the east, the bench shut and open."""
    out, seen = [], 0
    for m in BOARD_MINS:
        ctx, p, errors = await open_page(browser, saves[m], '?river'); name = f'river, the badge ({m} min)'
        await p.evaluate("()=>{const g=__g();g.s.c=g.s.c.add(1e6);for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);__step(120,1000/60)}")
        for what, js in (('at home', '0'), ('dragged to the east', "(()=>{const c=__g().cam;c.user=1;c.ux=c.x=c.x+260})()"), ('with the bench open', "(()=>{__g().cam.user=0;document.getElementById('revBtn').click()})()")):
            q = await p.evaluate("()=>{%s;__step(150,1000/60);const id=(__edge()||'').replace('!','');if(!id||document.getElementById('edge').classList.contains('hid')||!__lay[id])return null;const r=__lay[id],c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),x=(r.x*22-c.x)*c.s+L.left,y=(r.y*22-c.y)*c.s,w=r.w*22*c.s,h=r.h*22*c.s,s=Math.max(0,Math.min(x+w,innerWidth)-Math.max(x,0))*Math.max(0,Math.min(y+h,__free.bottom)-Math.max(y,__free.top))/(w*h),a=[c.x,c.y,c.s];document.getElementById('edge').click();let far=0;for(let i=0;i<90;i++){__step(1,1000/60);far=Math.max(far,Math.hypot(c.x-a[0],c.y-a[1])*c.s)}__step(700,1000/60);return {id,s,far}}" % js)
            if not q: continue
            seen += 1
            if q['s'] > .6: out.append(f"{name}, {what}: it names {q['id']}, {q['s']:.0%} of which is in view")
            if q['far'] < 20: out.append(f"{name}, {what}: a tap on it ({q['id']}) moves the view {q['far']:.0f} px")
        await ctx.close(); out += errors
    led = other = 0  # where the line leads comes first (the founder, 24 Dec 2026: at 25 the line said the archive and the badge led to the break room), and beside a slip at the edge the badge is quiet
    for m in (12, 25, 60):
        ctx, p, errors = await open_page(browser, saves[m], '?river')
        for js in ("g.s.rooms.data=g.s.rooms.break=0;g.s.data=0;g.s.c=g.s.c.add(1e6)", "g.s.data=g.s.licenses=g.s.crawlers=g.s.curators=0;g.s.gens+=9;g.s.chillers=(g.s.chillers||0)+9;g.s.tier=Math.max(g.s.tier,3);g.s.graders+=40", "g.s.data=0;g.s.racks+=6;g.s.gens+=4"):
            await p.evaluate("()=>{const g=__g();%s;for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);__step(200,1000/60)}" % js)
            q = await p.evaluate("""()=>{const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),gone=id=>{const r=__lay[id],x=(r.x*22-c.x)*c.s+L.left,y=(r.y*22-c.y)*c.s,w=r.w*22*c.s,h=r.h*22*c.s;return Math.max(0,Math.min(x+w,innerWidth)-Math.max(x,0))*Math.max(0,Math.min(y+h,__free.bottom)-Math.max(y,__free.top))<.5*w*h};
              const n=__next(),sg=__boards().on.find(b=>b.sign),e=sg?sg.id:__edge(),slip=__boards().on.some(b=>b.edge),shown=!document.getElementById('edge').classList.contains('hid'),pay=visibleRooms().filter(v=>v.site&&gone(v.id)).map(v=>v.id);return {at:n&&n.btn==='siteBtn'&&!/^save/.test(n.long)&&visibleRooms().some(v=>v.id===n.at)&&gone(n.at)?n.at:null,e,slip,shown,pay,sign:!!sg,says:document.getElementById('edge').textContent.slice(1)}}""")
            if (q['slip'] or q['sign']) and q['shown'] and q['says'] != 'new' or q['slip'] and q['sign']: out.append(f'river, the badge ({m} min): {q['says']!r} beside a slip or a sign at the edge')
            if q['at'] and not q['slip']:
                led += 1; other += len(q['pay']) > 1
                if q['e'] != q['at']: out.append(f"river, the badge ({m} min): the line leads to {q['at']}, the sign or the badge to {q['e']}")
        await ctx.close(); out += errors
    if not led or not other: out.append(f'river, the badge: the line led out of view {led} times, {other} with another plot there too, so the check proves little')
    return out


async def dock(browser, saves):
    """The orange tag and its dock (docs/design/PANELS.md, step 6; src/ui/tag.ts, src/ui/dock.ts), by finger at 60 minutes. A tap on the tag opens it, over a map
    that is not dimmed, with the tag's room whole above it and the tag clear of it; "Buy it" buys once, however fast the second tap; it stays open on the next
    buy, with its buttons where they were; without the money it says when and buys nothing; no event card opens over it; a tap on the map closes it, and the map
    goes home. The road's row names no step here, and at 1 and 240 minutes there is no tag."""
    out = []; ctx, p, errors = await open_page(browser, saves[60], '?river'); step = lambda n: p.evaluate(f"()=>__step({n},1000/60)")
    look = """()=>{const q=e=>{const r=document.querySelector(e)?.getBoundingClientRect();return r&&r.width?[r.left,r.top,r.width,r.height]:null},d=__dock(),c=__g().cam,L=d.tag&&__ways().rects[d.tag.id],l=document.getElementById('lab').getBoundingClientRect();
      return {...d,box:q('#dock'),buy:q('#dkB'),go:q('#dkG'),x:q('#dkX'),orange:document.querySelector('.otag')?.style.visibility==='visible'?q('.otag'):null,room:L&&[(L[0]*22-c.x)*c.s+l.left,(L[1]*22-c.y)*c.s+l.top,L[2]*22*c.s,L[3]*22*c.s],dim:document.getElementById('modal').classList.contains('show'),says:document.getElementById('dkB')?.textContent,row:document.querySelector('#track .tl').textContent,card:document.getElementById('evc').classList.contains('show')}}"""
    mid = lambda b: (b[0] + b[2] / 2, b[1] + b[3] / 2); rich = "()=>{__g().s.c=__g().s.c.mul(100)}"
    await step(120); a = await p.evaluate(look); home = await p.evaluate("()=>[__g().cam.x,__g().cam.y]")
    if not a['orange'] or not a['tag']['ok']: out.append(f"no orange tag at 60 minutes, so the check proves nothing ({a['tag']})")
    else:
        if 'next' in a['row'] or a['step']['short'] in a['row']: out.append(f"the road's row still names the step: {a['row']!r}")
        await p.evaluate(rich); await p.touchscreen.tap(*mid(a['orange'])); await step(60); b = await p.evaluate(look)
        if not b['open'] or b['dim']: out.append(f"a tap on the tag opens no dock over a clear map ({b['open']}, {b['dim']})")
        buys = 0
        for i in range(6):
            await step(90); b = await p.evaluate(look)
            if not b['open']: break
            top = b['box'][1]
            at = [round(v) for q in ('buy', 'go', 'x') for v in mid(b[q])]  # their middles: a pressed button is a little smaller for a moment
            if at != a.setdefault('at', at): out.append(f"the dock's buttons moved after {buys} buys: {a['at']} -> {at}")
            if any(q[2] < 44 or q[3] < 44 for q in (b['buy'], b['go'], b['x'])): out.append('a button of the dock is under 44 px')
            if b['room'][1] + b['room'][3] > top + 1: out.append(f"{b['tag']['id']} lies under the dock ({b['room'][1] + b['room'][3]:.0f} of {top:.0f})")
            if b['orange'] and b['orange'][1] + b['orange'][3] > top: out.append(f"the tag touches the dock at {b['tag']['id']}")
            was = await p.evaluate("()=>__spent()")
            await p.touchscreen.tap(*mid(b['buy'])); await step(1); one = await p.evaluate("()=>__spent()"); await p.touchscreen.tap(*mid(b['buy'])); await step(1); two = await p.evaluate("()=>__spent()")
            if one == was: out.append(f"\"{b['says']}\" bought nothing"); break
            if two != one: out.append(f"a second tap at once bought again after \"{b['says']}\"")
            buys += 1
        if buys < 2: out.append(f'only {buys} buys in a row, so the check proves little')
        # a drumming thumb: ten taps a second for four seconds buy nothing that has not stood there for half a second
        drum = await p.evaluate("()=>{const s=__g().s,o=[],B=document.getElementById('dkB'),N=document.getElementById('dkN');if(!__dock().open)document.querySelector('.otag,.esign').click();__step(2,1000/60);let was='',at=0;for(let i=0;i<240&&__dock().open;i++){s.c=s.c.max(1e12);const w=N.textContent+B.textContent;if(w!==was){was=w;at=i;}if(i%6===0){const n=__spent();B.click();if(__spent()>n)o.push(i-at);}__step(1,1000/60);}return o}")
        if len(drum) < 3 or min(drum) < 28: out.append(f'a drumming thumb: bought after {drum} frames of the same words; 30 is half a second')
    await ctx.close(); ctx, p, more = await open_page(browser, saves[60], '?river'); errors += more; step = lambda n: p.evaluate(f"()=>__step({n},1000/60)")
    await step(120); a = await p.evaluate(look)
    if a['orange']:
        await p.touchscreen.tap(*mid(a['orange'])); await step(60); await p.evaluate("()=>{__g().s.c=__g().s.c.mul(0).add(1)}"); await step(40); b = await p.evaluate(look)
        if b['open']: out.append(f"it stays open on what can no longer be paid for ({b['says']!r})")
        await step(240); a = await p.evaluate(look)  # the tag is dark now: opened from there the dock says when
        if not a['orange'] or a['tag']['ok']: out.append(f"no dark tag without the money ({a['tag']})")
        else: await p.touchscreen.tap(*mid(a['orange'])); await p.evaluate("()=>{__eventDue();for(let i=0;i<30;i++){__g().s.c=__g().s.c.mul(0).add(1);__step(10,1000/60)}}")  # the lab earns it back in five seconds
        b = await p.evaluate(look)
        if not b['open'] or b['tag']['ok'] or 'Buy' in b['says'] or '$' not in b['says']: out.append(f"without the money the dock says {b['says']!r}")
        elif (was := await p.evaluate("()=>__spent()")) != (await p.touchscreen.tap(*mid(b['buy'])), await step(5), await p.evaluate("()=>__spent()"))[2]: out.append('without the money it bought')
        if b['card']: out.append('an event card opened over the dock')
        await p.touchscreen.tap(195, 330); await step(240); b = await p.evaluate(look); now = await p.evaluate("()=>[__g().cam.x,__g().cam.y]")
        if b['open'] or max(abs(x - y) for x, y in zip(home, now)) > 1: out.append(f'a tap on the map does not close it and go home ({b["open"]}, {home} -> {now})')
    await ctx.close(); ctx, p, more = await open_page(browser, saves[60], '?river'); errors += more  # one voice: while a tag is up the hint line names no goal, for five minutes of the lab
    n = await p.evaluate("()=>{let up=0,both=0;__g().s.c=__g().s.c.mul(50);__g().s.tier++;for(let i=0;i<900;i++){__step(20,1000/60);const t=document.getElementById('toast'),g=t.classList.contains('show')&&/^Next goal/.test(t.textContent);if(__dock().tag){up++;if(g)both++;}}return [up,both]}")
    if n[0] < 100 or n[1] > 1: out.append(f'with the tag up on {n[0]} looks, the hint line named a goal on {n[1]}')
    await ctx.close()
    ctx, p, more = await open_page(browser, saves[60], '?river'); errors += more  # hints wait while the dock is open, the one that was up too, and come when it closes
    up = "()=>{const t=document.getElementById('toast');return t.classList.contains('show')?t.textContent:''}"; await p.evaluate("()=>{__step(600,1000/60);__hint('The first of two.');__step(400,1000/60);document.querySelector('.otag').click();__step(30,1000/60);__hint('The second of two.')}")
    said = await p.evaluate("(up)=>{const f=eval(up),L=new Set();for(let i=0;i<40;i++){__step(20,1000/60);if(__dock().open&&f())L.add(f())}return [__dock().open,[...L]]}", up); await p.evaluate("()=>document.getElementById('dkX').click()")
    after = await p.evaluate("(up)=>{const f=eval(up),L=new Set();for(let i=0;i<60;i++){__step(20,1000/60);L.add(f())}return [...L]}", up)
    if not said[0] or said[1]: out.append(f'with it {"open" if said[0] else "closed too soon"}, a hint showed: {said[1]}')
    if 'The second of two.' not in after: out.append(f'after it closed the hint that waited never came: {after}')
    await ctx.close()
    for m in (None, 240):
        ctx, p, more = await open_page(browser, saves[m] if m else None, '?river'); errors += more; await p.evaluate("()=>__step(120,1000/60)")
        if (await p.evaluate(look))['orange']: out.append(f'a tag at {m or 1} minutes'); 
        await ctx.close()
    return [f'river, the dock: {o}' for o in out + errors]


async def reasons(browser, saves):
    """The tag's own words (WHY in src/ui/tag.ts): at every room that is mostly in view, the longest reason that can stand there finds a place, orange and dark, and touches nothing."""
    out, seen = [], 0
    for m in BOARD_MINS[1:]:
        ctx, p, errors = await open_page(browser, saves[m], '?river')
        for r in await p.evaluate("()=>visibleRooms().filter(v=>!v.site&&__wordsAt(v.id).length).map(v=>v.id)"):
            for tail, ok in (('\n$45.0M', True), ('\n$45.0M in 12 min', False)):
                q = await p.evaluate("([id,tail,ok])=>{const w=__wordsAt(id).sort((a,b)=>b.length-a.length)[0];__tag({id,text:w+tail,ok,share:.4});__step(20,1000/60);const L=__ways().rects[id],c=__g().cam,H=document.getElementById('lab').clientHeight-60,x=(L[0]*22-c.x)*c.s,y=(L[1]*22-c.y)*c.s,W=L[2]*22*c.s,h=L[3]*22*c.s;return {w,on:getComputedStyle(document.querySelector('.otag')).visibility==='visible',part:Math.max(0,Math.min(x+W,innerWidth)-Math.max(x,0))*Math.max(0,Math.min(y+h,H)-Math.max(y,0))/(W*h)}}", [r, tail, ok])
                seen += q['on']; what = f"river, the tag's words ({m} min): \"{q['w']}\" at {r}"
                if not q['on'] and q['part'] > .55: out.append(what + ' finds no place')
                out += [f'{what}: {e}' for e in (await p.evaluate(BOARDS))['out']]
        await ctx.close(); out += errors
    if seen < 20: out.append(f"river, the tag's words: only {seen} were seen")
    return out


async def rests(browser, saves):
    """What ends a run of buys, and what speaks after the first loop (the founder, 24 and 25 Dec 2026). A run that comes to a plot that can be paid for turns to it, in the same dock, and "Buy it" builds it. If it is still being saved for the run rests there: the dock closes and the plot is whole in view, for a few
    seconds, with the hint line naming that plot or nothing, and then the view goes home. Once a room improves itself the tag says two things only: a shortage's advice, and a room that can be automated now."""
    out = []; save = golden.sh('node', 'src/sim/state.ts', '240', '--plot', '3', '--seed', '1').strip(); ctx, p, errors = await open_page(browser, save, '?river'); step = lambda n: p.evaluate(f"()=>__step({n},1000/60)")
    mid = "e=>{const r=document.querySelector(e).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}"; cam = lambda: p.evaluate("()=>[__g().cam.x,__g().cam.y]")
    at = "id=>{const c=__g().cam,L=__ways().rects[id],l=document.getElementById('lab').getBoundingClientRect(),b=document.getElementById('benchBtn')?.getBoundingClientRect().top||844;return L&&[(L[0]*22-c.x)*c.s,(L[1]*22-c.y)*c.s+l.top,((L[0]+L[2])*22-c.x)*c.s,((L[1]+L[3])*22-c.y)*c.s+l.top,l.top]}"
    await step(120); home = await cam(); await p.touchscreen.tap(*await p.evaluate(mid, '.otag')); await step(60); buys = 0; turned = None
    for _ in range(12):
        if not await p.evaluate("()=>__dock().open"): break
        await p.evaluate("()=>{const s=__g().s;s.c=s.c.max(1e6)}"); await step(40)
        if (d := await p.evaluate("()=>[__dock().step?.btn,__dock().step?.at,__dock().tag?.ok,document.getElementById('dkN').textContent]"))[0] == 'siteBtn':
            if not d[2] or not d[3].startswith('Build'): out.append(f'the dock on a plot says {d}')
            turned = d[1]; break
        await p.touchscreen.tap(*await p.evaluate(mid, '#dkB')); buys += 1; await step(90)
    if not turned: out.append(f'after {buys} buys the run turned to no plot, so the check proves nothing')
    else:
        await p.touchscreen.tap(*await p.evaluate(mid, '#dkB')); await step(2)
        if not await p.evaluate("id=>visibleRooms().some(v=>v.id===id&&!v.site)", turned): out.append(f'"Buy it" did not build {turned}')
        await p.evaluate("()=>{document.getElementById('dkX').click();const s=__g().s;s.c=s.c.mul(0);__step(200,1000/60)}")
    await ctx.close(); ctx, p, more = await open_page(browser, save, '?river'); errors += more; step = lambda n: p.evaluate(f"()=>__step({n},1000/60)")
    await step(120); home = await cam(); await p.touchscreen.tap(*await p.evaluate(mid, '.otag')); await step(60)  # the same run, its money gone by the time a plot is next
    for _ in range(12):
        if not await p.evaluate("()=>__dock().open"): break
        await p.evaluate("()=>{const s=__g().s,d=__dock();if(d.step.btn==='siteBtn')s.c=s.c.mul(0).add(1);else s.c=s.c.max(1e6)}"); await step(40)
        if await p.evaluate("()=>__dock().open"): await p.touchscreen.tap(*await p.evaluate(mid, '#dkB')); buys += 1; await step(40)
    n = await p.evaluate("()=>__next()"); box = await p.evaluate(at, n['at']) if n else None
    if not n or n['btn'] != 'siteBtn' or await p.evaluate("()=>__dock().open"): out.append(f'after {buys} buys the run came to no plot, so the check proves nothing ({n})')
    else:
        await step(60); box = await p.evaluate(at, n['at'])
        other = await p.evaluate("()=>{const o=new Set(),name=__next().long.replace(/^(save for: )?build (the )?/,'').split(',')[0].toLowerCase();for(let i=0;i<30;i++){__step(10,1000/60);const t=document.getElementById('toast');if(t.classList.contains('show')&&!t.textContent.toLowerCase().includes(name))o.add(t.textContent);}return [...o]}")
        if other: out.append(f"while the view rests on {n['at']}'s plot the hint line says {other}")
        if box[0] < -2 or box[2] > 392 or box[1] < box[4] - 2 or box[3] > 844: out.append(f"the view does not rest on {n['at']}'s plot ({[round(v) for v in box]})")
        if await p.evaluate("()=>document.querySelector('.otag')?.style.visibility==='visible'"): out.append('an orange tag beside the plot')
        await step(900); now = await cam()
        if max(abs(x - y) for x, y in zip(home, now)) > 1: out.append(f'the view does not go home from the plot ({home} -> {now})')
    await ctx.close(); ctx, p, more = await open_page(browser, saves[90], '?river'); errors += more; step = lambda n: p.evaluate(f"()=>__step({n},1000/60)")
    quiet = "()=>{const s=__g().s;s.c=s.c.mul(1e9);s.graders=900;s.st.forEach(x=>{if(x.auto<3)x.T=x.T.min(1);x.agents=Math.min(x.agents,2)});s.licenses=20;s.data=1e15;s.gens=300;s.chillers=300;s.engineers=60}"
    await p.evaluate(quiet); await step(120); a = await p.evaluate("()=>[__shortMsgs().map(m=>m[0]),__dock().tag&&__dock().tag.text]")
    if not a[0] and a[1]: out.append(f'after the first loop, with nothing short and nothing to automate, the tag says {a[1]!r}')
    k = await p.evaluate("()=>{const s=__g().s,x=s.st.find(x=>x.built&&x.auto===1);if(!x)return -1;x.T=x.T.max(1e9);x.P=x.P.max(x.T);return x.k}"); await step(60); b = await p.evaluate("()=>[__shortMsgs().map(m=>m[0]),__dock().tag&&[__dock().tag.id,__dock().tag.btn,__dock().tag.text]]")
    if a[0] or b[0]: out.append(f'the lab is short of {a[0] or b[0]}, so the check proves nothing')
    elif k < 0 or not b[1] or b[1][1] != 'aBtn' or 'Every run counts triple' not in b[1][2]: out.append(f'after the first loop a room that can be automated has no tag (room {k}: {b[1]})')
    await ctx.close(); return [f"river, the tag's rests: {o}" for o in out + errors]


async def habits(browser, saves):
    """The woken robots' eleven habits (src/ui/habits.ts), the last five on the river only, behind `?waking`, on today's ground and on the river: over seven minutes a pair does both of its habits, two or three rounds of one before the other, so that it is at them for most of the time; well taught it
    never does a bad half, badly taught it does both; the GPU kernels' lesson does the other habit at twice the pace, and badly leaves it half done; between two habits a robot keeps to the ways, it never
    leaps, and it keeps out of the water; and without the switch there is nobody."""
    out = []; save = golden.sh('node', 'src/sim/state.ts', '150', '--seed', '1').strip()
    look = """()=>{const o={},wet=(x,y)=>typeof __river==='function'?__river().wet(x,y,.1)&&!(Math.abs(x-__river().bridge.x)<__river().bridge.w/2&&__river().bridge.spans.some(([a,b])=>y>a-.1&&y<b+.1)):((x-17.1)/2)**2+((y-21.3)/1.1)**2<1;let was=null,leap=0,wets=0,half=0,all=0,knot=0,neat=0,ways=0,lit=[0,0],high=[0,0],board=[0,0],gap=0,rows=0,foot=0,seen={},halves=0,whole=0;for(let i=0;i<9000;i+=SKIP){STEP;const m=__minds()[0],w=__made();if(m.way)ways++;if(i===4500)__dark(1);if(i===0)__dark(0);if(w.row.some(x=>x))lit[i<4500?0:1]++;for(const[n,b]of w.stacks)if(n>=4)high[b?1:0]++;if(w.board&&w.board.real>2)board[w.board.n===w.board.real%100?0:1]++;const P=w.pots;if(P.includes(null))gap++;else if(P.every((q,j)=>!j||q>P[j-1]))rows++;for(const c of w.copies){const k=c.kind+c.at;if(!seen[k]){seen[k]=1;foot++;}}if(m.now==='draw'||m.now==='fold'){if(w.blankets.includes('knot'))knot++;if(w.blankets.includes('folded'))neat++;if(m.now==='fold'&&w.chalks.some(c=>c<1))halves++;if(w.chalks.includes(1))whole++;}const k=m.now+(m.ill?' bad':'');const q=o[k]||(o[k]={n:0,load:0,lamp:{},still:0});q.n++;if(m.load)q.load++;if(m.still)q.still++;if(m.lamp)q.lamp[m.lamp]=1;all++;if(m.half)half++;
      if(was)leap=Math.max(leap,Math.hypot(m.x-was[0],m.y-was[1]));was=[m.x,m.y];if(wet(m.x,m.y))wets++;}return {copies:__made().copies,lit,high,board,gap,rows,foot,way:ways/all,made:[whole,neat,halves,knot],o,leap,wet:wets,half,strays:__minds()[0].strays}}"""
    for where in ('today&', 'river&'):
        for pair, grade in (('maze-games', 0), ('maze-games', 2), ('games-code', 0), ('games-code', 2), ('draw-fold', 0), ('draw-fold', 2), ('kernel-code', 0), ('kernel-code', 2), ('maze-kernel', 2), ('games-kernel', 2), *([('circuit-tower', 0), ('circuit-tower', 2), ('arith-sort', 0), ('arith-sort', 2), ('arc-tower', 2), ('arc-draw', 0), ('arc-draw', 2), ('sort-kernel', 2)] if where else [])):
            ctx, p, errors = await open_page(browser, save, f'?{where}waking={pair}:{grade}'); crowd = 'arith' in pair; r = await p.evaluate(look.replace('SKIP', '4' if crowd else '1').replace('STEP', '__step(1,100)' if crowd else '__habits(.05)')); o = r['o']; at = f"the habits, {pair} {'badly' if grade else 'well'} taught{' on the river' if where else ''}"
            for h in pair.split('-'):
                if h == 'kernel':
                    if any(k.startswith(h) for k in o) or (r['half'] > 0) != (grade == 2): out.append(f"{at}: the kernels' lesson has an errand of its own, or leaves things half done {r['half']} times ({list(o)})")
                    continue
                if h not in o: out.append(f'{at}: it never does {h} ({list(o)})')
                if (h + ' bad' in o) != (grade == 2): out.append(f"{at}: {h}'s bad half {'never shows' if grade else 'shows'}")
            if r['way'] > .4 and not crowd: out.append(f"{at}: it spends {r['way']:.0%} of the time on its way between the two")
            if r['leap'] > (.5 if crowd else .25) or r['wet'] or r['strays']: out.append(f"{at}: a leap of {r['leap']:.2f} tiles, {r['wet']} looks in the water, {r['strays']} times off the ways")
            if pair == 'draw-fold' and [bool(v) for v in r['made']] != [True, True, grade == 2, grade == 2]: out.append(f"{at}: whole pictures, folded blankets, half pictures and knots were seen {r['made']} times")
            if 'circuit' in pair and (not r['lit'][1] or (r['lit'][0] > 0) != (grade == 2)): out.append(f"{at}: lamps lit by day and by night {r['lit']}")
            if pair == 'circuit-tower' and (not r['high'][0] or (r['high'][1] > 0) != (grade == 2)): out.append(f"{at}: straight and leaning stacks {r['high']}")
            if pair == 'arith-sort' and (not r['rows'] or (r['gap'] > 0) != (grade == 2) or (r['board'][1] > 0) != (grade == 2) or not sum(r['board'])): out.append(f"{at}: whole rows {r['rows']}, one with a gap {r['gap']}, the board right and wrong {r['board']}")
            if 'arc' in pair and r['foot'] < 3: out.append(f"{at}: {r['foot']} second ones left beside things")
            if pair == 'arc-draw' and (not any(q['kind'] == 'chalk' for q in r['copies']) or any(q['turned'] for q in r['copies']) != (grade == 2)): out.append(f"{at}: beside the pictures lie {r['copies']}")
            c, b = o.get('code'), o.get('code bad')
            if c and not c['lamp'].get('lit') and not grade or b and (b['lamp'].get('lit') or not b['lamp'].get('gone') or not b['load']): out.append(f'{at}: the lamp: {c}, {b}')
            await ctx.close(); out += errors
    ctx, p, errors = await open_page(browser, save, ''); await p.evaluate("()=>__step(120,1000/60)")
    if await p.evaluate("()=>__minds().length"): out.append('the habits: somebody is awake without the switch')
    await ctx.close(); return out + errors


async def waking(browser, saves):
    """The waking by finger (src/ui/waking.ts), some minutes after the Machine: a robot stands at the exam room's door and the badge leads there; a tap opens the envelopes of the rooms that have passed, and
    no others; two of them wake it, and the view comes closer; it does the first of its habits at once, there, and only then does the view go home; the next robot waits a while; the two envelopes given are gone;
    a tap on one that is awake brings it back, it walks to the door without the wait, and both envelopes are there again. The dock fits a short phone with eleven envelopes, no button is under 44 px, no word is cut, and nothing in it names a job."""
    out = []; save = golden.sh('node', 'src/sim/state.ts', '222', '--seed', '1').strip(); ctx, p, errors = await open_page(browser, save, '?river&waking'); step = lambda n: p.evaluate(f"()=>{spell(n)}"); now = lambda: p.evaluate("()=>__wake()")
    at = "q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}"; press = lambda q: p.evaluate(at, q)
    where = "i=>{const w=__wake(),q=i<0?w.door:__minds()[i],c=__g().cam,l=document.getElementById('lab').getBoundingClientRect();return [(q.x*22-c.x)*c.s+l.left,((q.y-.5)*22-c.y)*c.s+l.top]}"
    count = "()=>{const w=__g().s.shed;return [w.made,w.line+w.wait+Object.values(w.sent).reduce((a,b)=>a+b,0)+(__g().s.woken||[]).length]}"
    chips = "()=>[...document.querySelectorAll('.wkg button')].map(b=>({k:+b.dataset.k,dim:b.classList.contains('dim'),h:b.offsetHeight,w:b.offsetWidth,cut:[...b.children].some(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth>0)||b.scrollHeight>b.clientHeight+1||[...b.querySelectorAll('b,i')].some(e=>e.getBoundingClientRect().right>b.getBoundingClientRect().right-2)}))"
    async def answered():  # an event card that is up is answered first, as a player must
        for _ in range(3):
            if not await p.evaluate("()=>document.getElementById('evc').classList.contains('show')"): return
            await p.touchscreen.tap(*await press('#evB')); await step(60)
    await step(400); a = await now(); edge = await p.evaluate("()=>[__edge(),document.getElementById('edgeT').textContent]")
    if not a['door'] or not a['door']['still'] or edge != ['@door', 'robot']: out.append(f'nobody at the door, or no badge to it: {a}, {edge}')
    else:
        await p.touchscreen.tap(*await press('#edge')); await step(120); await p.touchscreen.tap(*await p.evaluate(where, -1)); await step(60); a = await now(); c = await p.evaluate(chips); have = await p.evaluate("()=>__g().s.grad.map((g,k)=>g?k:-1).filter(k=>k>=0)")
        if a['open'] != 'door' or sorted(q['k'] for q in c) != have: out.append(f'a tap on the robot shows {c}, and {have} have passed')
        k = [q['k'] for q in c][:1] + [q['k'] for q in c][-1:]; pick = lambda i: press(f'[data-k="{k[i]}"]')
        for i in (0, 1): await p.touchscreen.tap(*await pick(i)); await step(4)
        b = await now()
        if len(b['woken']) != 1 or b['open'] or b['scene'] is None: out.append(f'two envelopes wake nobody: {b}')
        await step(200); far = await p.evaluate("()=>[__g().cam.s,__wake().scene]"); await step(130); first = []
        for _ in range(90):
            await step(20); m = (await p.evaluate("()=>__minds()") or [None])[0]; z = await p.evaluate("()=>__g().cam.s")
            if not m or not m['first']: break
            first.append([m['x'], m['y'], z, m['now']])
        await step(240); home = await p.evaluate("()=>__g().cam.s"); b = await now(); m = await p.evaluate("()=>__minds()"); made, sum_ = await p.evaluate(count)
        if far[1] is None or far[0] < 1.4 * home: out.append(f'the view does not come closer for the waking: {far} against {home:.2f} at home')
        if len(first) < 8 or any(abs(q[0] + 9) > 3.2 or abs(q[1] - 28.3) > 1.2 for q in first) or min(q[2] for q in first) < 1.4 * home: out.append(f'its first habit is not done there and then, in view: {first[:2]} ... {first[-2:]}')
        if b['scene'] is not None or len(m) != 1 or b['door'] or made != sum_: out.append(f'after the scene: {b}, {len(m)} about, {made} made and {sum_} counted')
        await p.evaluate("()=>{for(let i=0;i<100;i++)__step(12,83.33)}"); b = await now()
        if not b['door'] or not b['door']['still']: out.append(f'the next one never came: {b}')
        else:
            await answered(); await p.evaluate("()=>__tapRobot('door')"); await step(60); c = [q['k'] for q in await p.evaluate(chips)]; have = await p.evaluate("()=>__g().s.grad.map((g,k)=>g?k:-1).filter(k=>k>=0)")
            if sorted(c + k) != have: out.append(f'{k} were given, {have} have passed, and the wall offers {c}')
            await p.touchscreen.tap(*await press('#wkX')); await step(30)
            await p.evaluate("()=>{const m=__minds()[0],c=__g().cam;c.user=1;c.ux=m.x*22-195/c.ts;c.uy=m.y*22-300/c.ts;__step(8,83.33)}")
            if not await p.evaluate("()=>document.getElementById('evc').classList.contains('show')"): await p.evaluate("()=>{__eventDue();for(let i=0;i<60&&!document.getElementById('evc').classList.contains('show');i++)__step(4,83.33)}")
            if await p.evaluate("()=>document.getElementById('evc').classList.contains('show')"):
                await p.evaluate("()=>__tapRobot(__minds()[0]&&'door')"); await step(3); b = await now()
                if b['open']: out.append(f'the dock opened under an event card: {b}')
                await answered()
            else: out.append('no event card came, so the check of it proves nothing')
            await p.evaluate("()=>{const m=__minds()[0],c=__g().cam;c.user=1;c.ux=m.x*22-195/c.ts;c.uy=m.y*22-300/c.ts;__step(8,83.33)}"); await p.touchscreen.tap(*await p.evaluate(where, 0)); await step(30); b = await now()
            if b['open'] != 'back': out.append(f'a tap on one that is awake: {b}')
            else:
                await p.touchscreen.tap(*await press('#wkR')); await step(30); b = await now(); made, sum_ = await p.evaluate(count)
                if b['woken'] or await p.evaluate("()=>__minds().length") or b['leaving'] != 1 or not b['door'] or b['door']['still'] or made != sum_: out.append(f'brought back: {b}, {made} made and {sum_} counted')
                await step(3000); await answered(); await p.evaluate("()=>{document.getElementById('modal').classList.remove('show');__tapRobot('door')}"); await step(5); c = [q['k'] for q in await p.evaluate(chips)]; b = await now()
                if not set(k) <= set(c) or not b['door']['still']: out.append(f'fifty seconds after it was brought back: {b}, and the wall offers {c}')
    await ctx.close(); out += errors
    for h in (844, 667):
        ctx, p, errors = await open_page(browser, save, '?river&waking'); await p.set_viewport_size({'width': 390, 'height': h}); await p.evaluate("()=>{__g().s.grad=__g().s.st.map(()=>1);__step(80,83.33);document.getElementById('modal').classList.remove('show');__tapRobot('door');__step(4,83.33)}")
        c = await p.evaluate(chips); top, words = await p.evaluate("()=>[document.getElementById('wake').getBoundingClientRect().top,document.getElementById('wake').innerText]")
        if len(c) != 11 or any(q['h'] < 44 or q['w'] < 44 or q['cut'] for q in c) or top < 190: out.append(f'eleven envelopes at {h}: from {top:.0f} down, {[q for q in c if q["cut"]]}')
        if any(w in words.lower() for w in ('job', 'bus', 'post', 'school', 'clinic', 'station')): out.append(f'the dock names a job: {words!r}')
        await p.screenshot(path=os.path.join(HERE, 'tests', 'out', f'waking-{h}.png')); await ctx.close(); out += errors
    # a lab with somebody awake opens as it was with the switch off, on both maps: nobody is shown, and nobody is lost
    lab = json.loads(save); lab['s']['woken'] = [{'a': 0, 'b': 10, 'at': lab['s']['t'] - 60}]; lab['s']['shed']['wait'] -= 1
    for q in ('?today', '?river'):
        ctx, p, errors = await open_page(browser, json.dumps(lab), q); await p.evaluate("()=>__step(120,83.33)"); made, sum_ = await p.evaluate(count); n = await p.evaluate("()=>[__minds().length,__g().s.woken.length,typeof __wake]")
        if n != [0, 1, 'undefined'] or made != sum_: out.append(f'with the switch off ({q}): {n}, {made} made and {sum_} counted')
        await ctx.close(); out += errors
    return [f'the waking: {o}' for o in out]


async def doorstep(browser, saves):
    """What stays of a waking (src/ui/habits.ts), on the river: five robots leave five things by the exam room, each at a place of its own, and none stands on one; a room that passes while one is being woken waits with
    its envelope, and an exam in Mazes with its scene, until it has done its first thing, and so does an era's sheet; no price or badge lies over the close view, and it stays; a copy at the door is smaller; the lamps a robot mended are lit after it is brought back; the names on its dock are whole; loaded again, the five things are there."""
    out = []; save = golden.sh('node', 'src/sim/state.ts', '222', '--seed', '1').strip(); ctx, p, errors = await open_page(browser, save, '?river&waking'); step = lambda n: p.evaluate(f"()=>{spell(n)}"); made = lambda: p.evaluate("()=>__made()")
    ids = await p.evaluate("()=>{const s=__g().s;s.grad=s.st.map(()=>1);s.shed.wait+=5;s.shed.made+=5;__step(80,83.33);return s.st.map(q=>q.id)}")
    for i, pair in enumerate([('kernel', 'code'), ('draw', 'games'), ('fold', 'sort'), ('arith', 'circuit'), ('arc', 'tower')]):
        for _ in range(60):
            await p.evaluate("()=>{document.getElementById('modal').classList.remove('show');if(document.getElementById('evc').classList.contains('show'))document.getElementById('evB').click()}"); await p.evaluate(f"()=>{spell(100, 12)}")
            w = await p.evaluate("()=>__wake()")
            if w['door'] and w['door']['still'] and not await p.evaluate("()=>document.getElementById('evc').classList.contains('show')"): break
        if i == 1: await p.evaluate("k=>{__g().s.grad[k]=0;__step(5,1000/60)}", ids.index('circuit'))
        await p.evaluate("()=>__tapRobot('door')"); await step(5)
        for q in pair: await p.evaluate("k=>document.querySelector(`[data-k=\"${k}\"]`)?.click()", ids.index(q)); await step(3)
        if i == 1: await step(200); await p.evaluate("k=>{__g().s.grad[k]=1}", ids.index('circuit'))
        else: await step(200)
        if i == 2: await p.evaluate("()=>{__g().s.events.push({type:'era',msg:3});__tag({id:'evals',text:'power',ok:true,share:1})}")
        seen = []; key = None
        for _ in range(200):
            await step(10); m = [m for m in await p.evaluate("()=>__minds()") if m['first']]; g = await p.evaluate("()=>[__passing(),__g().cam.x/22,document.getElementById('modal').classList.contains('show')||__boards().on.length>0||getComputedStyle(document.getElementById('edge')).visibility!=='hidden'&&!!__edge()]")
            if not m and seen: break
            if m: seen.append((m[0]['x'], m[0]['y'], *g)); key = m[0]['key']
        if not seen: out.append(f'{pair} did nothing first'); continue
        row = (await made())['row5']
        for q in row[:i]:
            if q and min(math.hypot(x - q['at'][0], y - q['at'][1]) for x, y, *_ in seen) < .3: out.append(f'{key} walked over the {q["kind"]} that lay there')
        if any(q[2] >= 0 for q in seen) or max(q[3] for q in seen) - min(q[3] for q in seen) > .5: out.append(f'{key}: a pass showed, or the view left, before its first thing was done')
        if any(q[4] for q in seen): out.append(f'{key}: a sheet, a badge or a price lay over the close view')
        if i == 2:
            for _ in range(60):
                await step(5)
                if await p.evaluate("()=>document.getElementById('modal').classList.contains('show')&&document.querySelector('#sheet h2').textContent") == 'Interstellar': break
            else: out.append('the era that waited never came')
            await p.evaluate("()=>{document.getElementById('mOk').click();__tag(null)}")
        if i == 1:
            for _ in range(30):
                await step(10)
                if await p.evaluate("()=>__passing()") == ids.index('circuit'): break
            else: out.append('the pass that waited never showed')
    row = (await made())['row5']; at = sorted(q['at'][0] for q in row if q)
    if len(at) != 5 or min(b - a for a, b in zip(at, at[1:])) < .4: out.append(f'five robots left {row}')
    if row[4]['kind'] != row[3]['kind'] or row[4]['k'] > .8 * row[3]['k']: out.append(f'the copy at the door is no smaller: {row[3]}, {row[4]}')
    lab = await p.evaluate("()=>__g().s.woken"); again = json.loads(save); again['s'].update(woken=lab, grad=[1] * len(ids)); again['s']['shed']['made'] += 5
    c2, p2, e2 = await open_page(browser, json.dumps(again), '?river&waking'); await p2.evaluate("()=>__step(12,83.33)"); then = (await p2.evaluate("()=>__made()"))['row5']
    if [q and q['kind'] for q in then] != [q and q['kind'] for q in row]: out.append(f'loaded again: {then}, and it was {row}')
    await c2.close(); out += e2
    early = json.loads(save); early['s']['st'][0]['auto'] = 2; early['s']['grad'][0] = 0; early['s'].pop('job', None); c3, p3, e3 = await open_page(browser, json.dumps(early), '?river&waking'); part = "()=>[__exam().part,__minds().some(m=>m.first)]"
    await p3.evaluate("()=>{__step(80,83.33);__g().s.grad=__g().s.st.map((x,k)=>k?1:0);document.getElementById('modal').classList.remove('show');__tapRobot('door');__step(5,1000/60);const b=document.querySelectorAll('.wkg button');b[0].click()}")
    await p3.evaluate("()=>{__step(3,1000/60);document.querySelectorAll('.wkg button')[1].click();__step(5,1000/60);__g().s.st[0].auto=3;const c=__g().cam;c.user=1;c.ux=10.4*22-195/c.ts;c.uy=8*22-420/c.ts}"); saw = []  # and the player drags the map over to Mazes meanwhile: with the view left where it is Mazes is off the screen, and the exam would wait for that alone
    for _ in range(140):
        await p3.evaluate("()=>__step(2,83.33)"); q = await p3.evaluate(part); saw.append(q)
        if q[0] == 'playing': break
    if not any(q[1] for q in saw) or saw[-1] != ['playing', False]: out.append(f'the exam in Mazes did not wait for the waking, or never came: {saw[-3:]}')
    await c3.close(); out += e3
    lit = "()=>__lamps().filter(l=>l==='lit').length"
    await p.evaluate("()=>{for(let i=0;i<900&&!__lamps().includes('lit');i++)__habits(.1)}"); before = await p.evaluate(lit); n = await p.evaluate("()=>__minds().findIndex(m=>m.key.includes('kernel'))")
    await p.evaluate("n=>{document.getElementById('modal').classList.remove('show');if(document.getElementById('evc').classList.contains('show'))document.getElementById('evB').click();__tapRobot(__mindAt(n));__step(5,1000/60)}", n)
    cut = await p.evaluate("()=>{const h=document.querySelector('#wake h3'),x=document.getElementById('wkX').getBoundingClientRect(),q=(a,b)=>{h.textContent=a+' and '+b;const r=document.createRange();r.selectNodeContents(h);const z=r.getBoundingClientRect();return h.scrollWidth>h.clientWidth+1||h.scrollHeight>h.clientHeight+1||z.right>x.left+8};return [q('GPU kernels','Protein folding'),q('Protein folding','Block towers')]}")
    if any(cut): out.append(f'the two names on the dock are cut: {cut}')
    await p.evaluate("()=>document.getElementById('wkR').click()"); await step(120); after = await p.evaluate(lit)
    if not before or after < before: out.append(f'brought back, {before} lamps lit became {after}')
    await ctx.close(); return [f'the doorstep: {o}' for o in out + errors]


async def round_the_clock(browser, saves):
    """A day and a night with the page left open, from a new lab and from grown ones, on the river and on today's map: people come and go at every hour, and nothing goes wrong. A new lab on the river
    stood still for good at nine in the morning (24 Dec 2026): the one drawn at the first desk before anybody is hired had no house to come from. And one frame that goes wrong costs that frame, not the game."""
    async def day(query, m):
        name = f"round the clock, {'the river' if query else 'the live map'}, {f'{m} min' if m else 'a new game'}"; ctx, p, errors = await open_page(browser, saves.get(m), query, '2026-06-01T00:05:00Z'); out, hours = [], set()
        for _ in range(150):  # ten minutes of the day at a time, each with half a second to act on it
            hours.add(await p.evaluate("()=>{__step(1,590000);__step(32,1000/60);return new Date().getHours()}"))
        if len(hours) < 24: out.append(f'{name}: only {len(hours)} hours of the day were seen')
        if not await p.evaluate("()=>{const t=__g().s.t;__step(60,1000/60);return __g().s.t>t+.5}"): out.append(f'{name}: the game stands still')
        await ctx.close(); return out + [f'{name}: {e}' for e in errors]
    out = []
    for query in ('?river', '?today'):
        for some in await asyncio.gather(*(day(query, m) for m in (0, 12, 240))): out += some
    ctx, p, errors = await open_page(browser, None, '?river')
    went = await p.evaluate("()=>{const s=__g().s,r=s.rooms;s.rooms=null;try{__step(3,1000/60)}catch(e){}s.rooms=r;const t=s.t;__step(60,1000/60);return s.t>t+.5}")
    if not went: out.append('a frame that goes wrong stops the game for good')
    if not errors: out.append('a frame that goes wrong says nothing')
    await ctx.close(); return out


async def dock_mid_round(browser, saves):
    """A tap on the orange tag with the bench open closes the bench (dock.ts, closeBench()), and the round waits as it was: the same cards, the same one on top, the same calls,
    whether none, one or two have been called, and whatever was bought meanwhile. Played out, it is one round and three graded cards, no more."""
    out = []; called = 0
    for calls in (0, 1, 2):
        ctx, p, errors = await open_page(browser, saves[60], '?river', bench=True); step = lambda n: p.evaluate(f"()=>__step({n},1000/60)"); now = lambda: p.evaluate("()=>__benchNow()")
        told = lambda: p.evaluate("()=>{const s=__g().s;return [s.rounds,(s.seen||[]).reduce((a,b)=>a+(b||0),0)]}"); mid = "e=>{const r=document.querySelector(e).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}"
        for _ in range(60):
            if not (r := await now())['wait'] and not r['done']: break
            await step(60)
        # a round that isn't the first after Mazes ran itself: from then on the bench speaks of what changed, and deals an untouched round again for it
        await p.evaluate("()=>{const s=__g().s;s.c=s.c.mul(100);s.rv.roundSaid=true;__benchDeal(3)}"); await step(70); start = await told(); at = f'after {calls} calls'
        for _ in range(calls): await p.touchscreen.tap(*await p.evaluate(mid, '#bHack' if (await now())['hack'] else '#bReal')); await step(70)
        was = await now(); n = await told()
        if was['wait'] or len(was['cards']) != 3 or was['i'] != calls: out.append(f"mid-round, {at}: no round of three to break off ({was['i']}, {len(was['cards'])})"); await ctx.close(); continue
        if not await p.evaluate("()=>document.querySelector('.otag')?.style.visibility==='visible'"): out.append(f'mid-round, {at}: no orange tag beside the bench'); await ctx.close(); continue
        await p.touchscreen.tap(*await p.evaluate(mid, '.otag')); await step(60); d = await p.evaluate("()=>[__dock().open,__g().ui.open]")
        if d != [True, False]: out.append(f'mid-round, {at}: the tag left the dock and the bench at {d}')
        for _ in range(2): await p.touchscreen.tap(*await p.evaluate(mid, '#dkB')); await step(60)
        bought = await p.evaluate("()=>__spent()"); await p.evaluate("()=>{const s=__g().s;s.graders=0;s.bots=0;s.tier=0;s.curators=0;s.crawlers=6}")  # and what changes how many cards cheat, by far enough for the bench to say so
        if not bought: out.append(f'mid-round, {at}: nothing was bought')
        await step(600); mean = await told()
        if mean != n: out.append(f'mid-round, {at}: with the bench closed the lab counted {n} -> {mean}')
        if await p.evaluate("()=>__dock().open"): await p.touchscreen.tap(*await p.evaluate(mid, '#dkX')); await step(20)
        await p.evaluate("()=>document.getElementById('revBtn').click()"); await step(60); back = await now()
        if back != was: out.append(f"mid-round, {at}: another round came back (card {was['i'] + 1} -> {back['i'] + 1}, the same cards: {back['cards'] == was['cards']}, calls {was['calls']} -> {back['calls']})")
        for _ in range(3 - back['i']): await p.touchscreen.tap(*await p.evaluate(mid, '#bHack' if (await now())['hack'] else '#bReal')); await step(70)
        end = await told(); called += 1
        if [end[0] - start[0], end[1] - start[1]] != [1, 3]: out.append(f'mid-round, {at}: the round counted {start} -> {end}')
        await ctx.close(); out += errors
    return out


async def three(browser, saves):
    """Ines, Otto and Bisi (docs/design/PEOPLE.md), behind `people`: exactly one of each on the map, always, in a room or out of it, on a reload, before nine in the morning and while Ines is the exam's courier; whoever
    comes back at nine in the evening sees all three in the home view, at their habits, within the first minute; nobody else takes the island's bench; nobody walks on water; a tap on one says their name, but not where a
    price tag or your bench is; their houses say who lives there. Without the switch there are no three."""
    out = []; WHO = ['bisi', 'ines', 'otto']; look = "()=>{const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),f=__free;return __named().map(q=>({...q,seen:(X=>X>8&&X<innerWidth-8)((q.x*22-c.x)*c.s+L.left)&&(Y=>Y>f.top&&Y<f.bottom)((q.y*22-c.y)*c.s)}))}"
    second = "()=>{const all=(%s)(),wet=(%s)(__named().map(q=>[q.who,q.x,q.y])),other=%s;%s;return [all,wet,other]}" % (look, WET, '''[...__strolls().map(q=>[q[0],q[1]]),...__folk().filter(p=>p.out&&!(p.role==='res'&&p.room==='s0'&&!p.spot)).map(p=>[p.x,p.y])].some(([x,y])=>Math.hypot(x-9.6,y-19.4)<.8)''', spell(60))  # what there is to see in one second, and then the next
    ctx, p, errors = await open_page(browser, saves[60], '?river'); out += errors
    if await p.evaluate("()=>!!window.__named||__says().some(t=>/Ines|Otto|Bisi/.test(t))"): out.append('without the switch one of the three is there')
    await ctx.close()
    for m, clock in ((60, '2026-06-01T21:00:00Z'), (12, '2026-06-01T07:00:00Z'), (240, '2026-06-01T21:00:00Z')):
        ctx, p, errors = await open_page(browser, saves[m], '?river&people', clock); out += errors; name = f'the three ({m} min, {clock[11:16]})'; seen, habit, bench, bad = set(), set(), 0, set()
        for i in range(420 if m == 60 else 150):  # a second at a time
            L, wet, other = await p.evaluate(second); who = sorted(q['who'] for q in L)
            if who != WHO: bad.add(f'{name}: on the map are {who}')
            if i < 60:
                seen |= {q['who'] for q in L if q['seen']}; habit |= {q['who'] for q in L if q['who'] == 'ines' and q['pose'] == ('p_stand_SE_0' if m == 240 else 'p_sit_S_0') or q['who'] == 'otto' and q['carry'] == 'paper' and q['y'] > 13.5 or q['who'] == 'bisi' and (q['out'] or m == 240)}
            bench += any(q['who'] == 'ines' and q['pose'] == 'p_sit_S_0' for q in L)
            if wet: bad.add(f'{name}: in the water: {wet[0]}')
            if m != 240 and other: bad.add(f'{name}: somebody else is on the bench on the island')
        out += sorted(bad)
        if seen != set(WHO): out.append(f'{name}: in the first minute only {sorted(seen)} came into the home view')
        if m != 12 and habit != set(WHO): out.append(f'{name}: in the first minute only {sorted(habit)} did what they do')
        if m == 60 and not 100 <= bench <= 300: out.append(f'{name}: Ines sat on the island for {bench} s of 420')
        says = await p.evaluate("()=>__says()")
        for w in ('Ines', 'Otto', 'Bisi'):
            if sum(w in t for t in says) != 1: out.append(f'{name}: {w} lives in {sum(w in t for t in says)} houses')
        await ctx.close()
    # noon, and a lab with far more staff than desks: people sit all over the greens, and nobody on Ines's bench
    ctx, p, errors = await open_page(browser, saves[60], '?river&people'); out += errors; sat = set(); await p.evaluate("()=>{const s=__g().s;s.graders+=60;s.engineers+=40;s.st[0].res+=30}")
    for i in range(120):
        for x, y, seat in await p.evaluate("()=>{__step(10,200);return [...__strolls().map(q=>[q[0],q[1],q[4]]),...__outdoors().out.map(o=>[o.x/22,o.y/22,o.seat])]}"): sat.add(seat)
    if any(q.startswith('isle') for q in sat): out.append("somebody else goes to Ines's bench")
    if len(sat) < 6: out.append(f'hardly anybody went out to sit (the check needs it): {sorted(sat)}')
    await ctx.close()
    # the Machine's site takes the island: Ines gets up, walks over the bridge and stands at the water on your side from then on; nobody else stops there
    ctx, p, errors = await open_page(browser, saves[90], '?river&people'); out += errors; ines = "()=>__named().find(q=>q.who==='ines')"
    q = await p.evaluate(ines)
    if q['pose'] != 'p_sit_S_0' or await p.evaluate("()=>visibleRooms().some(v=>v.id==='hall')"): out.append(f'at 90 min Ines is not on her bench, or its ground is gone already (the check needs both): {q}')
    await p.evaluate("()=>{const s=__g().s;s.st.forEach(x=>{if(x.built)x.auto=3});s.rv.site_hall=1;__step(6,83.33)}"); there = 0
    if not await p.evaluate("()=>visibleRooms().some(v=>v.id==='hall')"): out.append("the Machine's site does not open (the check needs it)")
    for i in range(90):
        q = await p.evaluate(ines); there += q['pose'] == 'p_stand_SE_0' and abs(q['x'] - 9.2) < .1 and abs(q['y'] - 12.82) < .1
        if q['pose'] == 'p_sit_S_0' and i > 1: out.append("Ines sits on in the Machine's site"); break
        if await p.evaluate(f"()=>({WET})(__named().map(q=>[q.who,q.x,q.y])).length"): out.append('one of the three is in the water by the site'); break
        if await p.evaluate("()=>[...__strolls().filter(q=>q[3]===1).map(q=>[q[0],q[1]]),...__folk().filter(p=>p.state==='act'&&!(p.role==='res'&&p.room==='s0'&&!p.spot)).map(p=>[p.x,p.y])].some(([x,y])=>Math.hypot(x-9.2,y-12.82)<.8)"): out.append("somebody else stands in Ines's place at the water"); break
        await p.evaluate("()=>__step(12,83.33)")
    if there < 20: out.append(f'Ines stood at the water for {there} s of the 90 after the site opened')
    await ctx.close()
    # a tap: on one of the three it says the name; under a price tag and in your office it is the tag's and the bench's
    ctx, p, errors = await open_page(browser, saves[60], '?river&people'); out += errors; await p.evaluate("()=>{for(let i=0;i<20&&(i<4||__look());i++)__step(18,83.33)}")
    for w in WHO:
        for _ in range(300):  # a tap wants them in the open, where no tag lies
            q = next(q for q in await p.evaluate(look) if q['who'] == w); at = await p.evaluate("([x,y])=>{const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),X=(x*22-c.x)*c.s+L.left,Y=((y-.5)*22-c.y)*c.s+L.top;return [X,Y,document.elementFromPoint(X,Y)?.id]}", [q['x'], q['y']])
            if q['seen'] and at[2] == 'lc': break
            await p.evaluate("()=>__step(12,83.33)")
        else: out.append(f'{w} was never in the open for a tap'); continue
        await p.touchscreen.tap(at[0], at[1]); await p.evaluate("()=>__step(6,83.33)"); t = await p.evaluate("()=>document.getElementById('toast').textContent")
        if not t.startswith(w.capitalize() + '. '): out.append(f'a tap on {w} says "{t}"')
        if await p.evaluate("()=>document.getElementById('modal').classList.contains('show')"): out.append(f'a tap on {w} opened a sheet')
        await p.evaluate("()=>__step(80,83.33)")
    if await p.evaluate("()=>__tapNamed(__lay.office.x+2.4,__lay.office.y+2.4)"): out.append('a tap on your desk is taken by one of the three')
    # Ines carries the exam's envelope herself, there and back
    await p.evaluate("""()=>{const s=__g().s,x=s.st[0],D=s.c.constructor;x.auto=2;delete s.grad;delete s.job;delete s.gradAt;s.boostT=0;s.roundT=600;s.seen=s.seen||[];s.seen[0]=78;s.marks=[Array.from({length:12},(_,i)=>({ok:i<9?1:0,hack:i%2}))];if(x.T.lt(1e8)){x.T=new D(1e8);x.P=new D(1e8)}s.c=new D(1e12);
      document.getElementById('modal').classList.remove('show');__step(12,83.33);openRoom('s0');__step(6,1000/60);document.getElementById('aBtn').click()}"""); held = False; after = 0
    for _ in range(500):
        await p.evaluate("()=>__step(2,100)"); L = await p.evaluate("()=>__named()"); q = [x for x in L if x['who'] == 'ines']; held |= any(x['carry'] == 'set' for x in q); after = after + 1 if held and q and q[0]['role'] == 'res' else 0
        if len(q) != 1: out.append(f"the exam: {len(q)} of Ines ({[(x['role'], round(x['x'], 1), round(x['y'], 1)) for x in q]})"); break
        if await p.evaluate("()=>__folk().filter(p=>p.role==='courier').length") > 1: out.append('the exam: a second courier'); break
        if after > 60: break
    if not held: out.append('the exam: Ines never carried the envelope')
    elif after <= 60: out.append('the exam: Ines did not go back to her work')
    await ctx.close(); return out


async def visits(browser, saves):
    """Ines, Otto and Bisi each come to your desk once (docs/design/PEOPLE.md): Ines first, after minute 50 and five minutes without a line in the log, with a maze; the others only after her, ten minutes apart, each when their reason is there.
    A tap on the visitor says the line and opens nothing; untapped they go after a minute, counted only while your office is in view, and either way the log says who it was. While somebody waits you look up and the ring round your desk is white. Nobody sets out while the lab is fast-forwarded, or while the bench or a sheet is open, or before they are hired; nobody comes twice, on a reload neither;
    and nobody says that nobody said good morning."""
    out = []; KEYS = ['inesCame', 'ottoCame', 'bisiCame']
    async def lab(extra=''):  # minute 60, silent for six minutes, everything short that a visitor could speak of
        ctx, p, errors = await open_page(browser, saves[60], '?river&people'); out.extend(errors)
        await p.evaluate("""()=>{const s=__g().s,u=__g().ui;s.chillers=0;s.rooms.cooling=1;s.graders=2;s.bots=0;%s__step(900,1000/60);/* what the log has to say of that is said */u.notes=u.notes.filter(n=>n.k!=='tellRuns'&&n.k!=='noMorning');u.notes.forEach(n=>{n.t=Math.min(n.t,s.t-360)})}""" % extra); return ctx, p
    kept = "(K)=>__g().ui.notes.filter(n=>K.includes(n.k)).map(n=>[n.k,n.t])"
    async def until(p, at, most):  # half a second at a time
        for _ in range(most * 2):
            v = await p.evaluate("()=>__visit()")
            if (v and v['at']) == at: return v
            await p.evaluate("()=>{if(document.getElementById('evc').classList.contains('show'))document.getElementById('evB').click();__step(30,1000/60)}")
        return None
    ctx, p = await lab()
    await p.evaluate("()=>{openRoom('s0');__step(600,1000/60)}")
    if await p.evaluate("()=>__visit()"): out.append('a visitor sets out while a sheet is open')
    await p.evaluate("()=>{closeSheet();document.getElementById('revBtn').click();__step(600,1000/60)}")
    if await p.evaluate("()=>__visit()"): out.append('a visitor sets out while the bench is open')
    await p.evaluate("()=>document.getElementById('bhd').click()"); await p.evaluate("()=>{__g().ui.bank.bank=3600;setSpeed(20);__step(300,1000/60)}")
    if await p.evaluate("()=>__g().live") == 1: out.append('the lab is not fast-forwarded (the check needs it)')
    if await p.evaluate("()=>__visit()"): out.append('a visitor sets out while the lab is fast-forwarded')
    await p.evaluate("()=>{setSpeed(1);const s=__g().s;s.graders=2;s.chillers=0;__step(300,1000/60);__g().ui.notes.forEach(n=>{n.t=Math.min(n.t,s.t-360)})}"); RING = "()=>{const c=document.getElementById('lc'),R=c.getBoundingClientRect(),L=document.getElementById('lab').getBoundingClientRect(),g=__g().cam,k=c.width/R.width,o=__lay.office;d=c.getContext('2d').getImageData(((o.x+.4)*22-g.x)*g.s*k+(L.left-R.left)*k,((o.y+2.25)*22-g.y)*g.s*k+(L.top-R.top)*k,.8*22*g.s*k,1).data;let m=[0,0,0];for(let i=0;i<d.length;i+=4)if(d[i+2]>m[2])m=[d[i],d[i+1],d[i+2]];return m}"; ring = await p.evaluate(RING)
    short = await p.evaluate("()=>{const G=derive(__g().s);return [G.J<G.genTotal*.5,G.coolEff<1]}")
    if short != [True, True]: out.append(f'the lab is not short of graders and cooling (the check needs it): {short}')
    for w, says in (('ines', "Ines: I've looked at this one"), ('otto', 'Otto: I could go faster.'), ('bisi', 'Bisi: I opened a window.')):
        v = await until(p, 'desk', 120)
        if not v or v['who'] != w: out.append(f'at your desk stands {v}, not {w}'); break
        lit = await p.evaluate(RING)
        if lit[2] < ring[2] + 25: out.append(f'{w} waits, and the ring round your desk stays {ring} -> {lit}')
        at = await p.evaluate("w=>{const q=__named().find(q=>q.who===w),c=__g().cam,L=document.getElementById('lab').getBoundingClientRect();return [(q.x*22-c.x)*c.s+L.left,((q.y-.5)*22-c.y)*c.s+L.top]}", w)
        await p.touchscreen.tap(*at); await p.evaluate("()=>__step(40,1000/60)"); got = await p.evaluate("()=>[document.getElementById('toast').textContent,__g().ui.open]")
        if not got[0].startswith(says) or got[1]: out.append(f'a tap on {w} at your desk says "{got[0]}", the bench open: {got[1]}')
        await p.evaluate("()=>__step(240,1000/60)")
        if w == 'bisi': break
        t = await p.evaluate("()=>__g().s.t"); await p.evaluate("()=>__step(1800,1000/60)")
        if await p.evaluate("()=>__visit()"): out.append(f'somebody else comes within ten minutes of {w}')
        await p.evaluate("t=>{const s=__g().s;s.t=Math.max(s.t,t+590);s.graders=2;s.chillers=0}", t)
    notes = await p.evaluate(kept, KEYS)
    if [n[0] for n in notes] != KEYS: out.append(f'the log says {notes}')
    if any(b[1] - a[1] < 600 for a, b in zip(notes, notes[1:])): out.append(f'two visits within ten minutes: {notes}')
    await p.evaluate("()=>{const s=__g().s,u=__g().ui;s.t+=1200;window.__hour=9}"); await p.evaluate("()=>__step(1800,1000/60)")
    if await p.evaluate("()=>__visit()") or len(await p.evaluate(kept, KEYS)) != 3: out.append('somebody comes a second time')
    await ctx.close()
    # nobody taps: she waits half a minute and goes, and the log has her name; a page opened again remembers; and with nobody hired for a job nobody says its line
    ctx, p = await lab('s.engineers=0;s.graders=0;')
    if not await until(p, 'desk', 120): out.append('untapped: Ines never came')
    n = 0
    while n < 90 and await p.evaluate("()=>!!__visit()"): await p.evaluate("()=>__step(60,1000/60)"); n += 1
    if not 60 <= n <= 70: out.append(f'untapped: Ines stood there for {n} s')
    if [k[0] for k in await p.evaluate(kept, KEYS)] != ['inesCame']: out.append(f'untapped: the log says {await p.evaluate(kept, KEYS)}')
    await p.evaluate("()=>{const s=__g().s;s.t+=900;window.__hour=9}"); await p.evaluate("()=>__step(1800,1000/60)")
    if await p.evaluate("()=>__visit()"): out.append(f'somebody comes who is not hired: {await p.evaluate("()=>__visit()")}')
    if await p.evaluate("()=>__g().ui.notes.some(n=>n.k==='noMorning')"): out.append('the log says that nobody said good morning, and Ines has been')
    for m in await p.evaluate("()=>{const e=document.getElementById('logT');return e.scrollHeight>e.clientHeight+2?[e.textContent]:[]}"): out.append(f'cut in the log: {m}')
    # the page is opened again: the save knows that she has been, and she is on her bench
    save = await p.evaluate("()=>{dispatchEvent(new Event('pagehide'));return localStorage.getItem('recursive-v5')}"); await ctx.close(); ctx, p, errors = await open_page(browser, save, '?river&people'); out += errors
    if [k[0] for k in await p.evaluate(kept, KEYS)] != ['inesCame']: out.append('opened again, the log has forgotten that Ines came')
    q = [q for q in await p.evaluate("()=>__named()") if q['who'] == 'ines']
    if len(q) != 1 or q[0]['pose'] != 'p_sit_S_0': out.append(f'opened again, Ines is not on her bench: {q}')
    await p.evaluate("()=>{const s=__g().s;s.t+=900;__step(1800,1000/60)}")
    if await p.evaluate("()=>__visit()?.who") == 'ines': out.append('opened again, Ines comes a second time')
    await ctx.close(); return out


async def once(browser, saves):
    """Show it once (docs/design/SHOW-ONCE.md), behind `once`, with real touches: a tap on the jetty's outline hangs a plank in the close view, and however it is let go (a tap, a drag to any corner, a second finger, a touch the phone cancels) it lies in the first place, at an angle within
    bounds, and fourteen planks follow, each turned a little further than the one before; the map does not move under the finger; a finger anywhere else, or a minute with nobody, lays it straight; a page closed while it hangs opens again sound; at no angle does the
    bend reach the far bank or the boats; whoever goes out on it walks on its planks; robots that mend things leave it as it is; nothing opens over it. No event comes up for some seconds after the view has gone home. Without the switch the robots lay it straight, and there is none of this."""
    out = []; AT = "([x,y])=>{const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect();return [(x*22-c.x)*c.s+L.left,(y*22-c.y)*c.s+L.top]}"
    J = json.loads(saves[90]); g = J.get('s') or J; g['shed'] = {**g['shed'], 'at': g['shed'].get('at') or 5000, 'made': 12, 'line': 4, 'wait': 3, 'sent': {}, 'hello': 2}; g['shed'].pop('on', None); g['shed'].pop('shown', None); save = json.dumps(J)
    ctx, p, errors = await open_page(browser, save, '?river'); out += errors
    await p.evaluate("()=>{__step(20,100);__tapWorks('jetty');__step(20,100)}")
    if await p.evaluate("()=>!!window.__once||__g().cam.s>1.2"): out.append('without the switch a plank hangs')
    await p.evaluate("()=>__step(300,200)"); w = await p.evaluate("()=>[__works().here.jetty,__works().boards]")
    if w[0] != 3 or not w[1] or abs(w[1][2] - 1.25) > .01: out.append(f'without the switch the jetty is not built, or not straight: {w}')
    await ctx.close()

    async def begin(query='?river&once'):
        ctx, p, errors = await open_page(browser, save, query); out.extend(errors); cdp = await ctx.new_cdp_session(p); await p.evaluate("()=>__step(120,1000/60)"); await p.touchscreen.tap(*await p.evaluate(AT, [1.8, 16.5])); await p.evaluate("()=>__step(110,1000/60)")
        q = await p.evaluate("()=>__once().scene")
        if not q or q['at'] != 'hang': out.append(f'a tap on the outline hangs no plank: {q}')
        async def touch(kind, *at): await cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i + 1} for i, (x, y) in enumerate(at)]})
        return ctx, p, touch, await p.evaluate(AT, [q['x'], q['y']]) if q else (0, 0)
    CAM = "()=>{const c=__g().cam;return [c.x,c.y,c.s]}"
    ways = {'a tap': [], 'a drag to the bank': [(0, 70)], 'a drag to the top left': [(-60, -90), (-150, -200)], 'a drag off the bottom': [(60, 200), (150, 420)], 'a second finger': 'second', 'a touch the phone cancels': 'cancel'}
    for how, path in ways.items():
        ctx, p, touch, (x, y) = await begin(); await p.evaluate("()=>__step(60,1000/60)"); cam = await p.evaluate(CAM); await touch('touchStart', (x, y)); await p.evaluate("()=>__step(4,1000/60)"); at = (x, y)
        for dx, dy in ([(20, 40)] if isinstance(path, str) else path):
            at = (max(3, min(387, x + dx)), max(150, min(835, y + dy))); await touch('touchMove', at); await p.evaluate("()=>__step(6,1000/60)")
        if path == 'second': await touch('touchStart', at, (300, 600)); await p.evaluate("()=>__step(4,1000/60)"); await touch('touchMove', at, (340, 500))
        moved = max(abs(a - b) for a, b in zip(cam, await p.evaluate(CAM)))
        if moved > 1: out.append(f'{how}: the map moved under the finger, by {moved:.1f}')
        await touch('touchCancel' if path == 'cancel' else 'touchEnd'); await p.evaluate("()=>__step(12,1000/60)"); q = await p.evaluate("()=>__once()"); a = (q['shown'] or {}).get('jetty')
        if a is None or abs(a) > q['hand']['most'] or not q['scene'] or q['scene']['at'] == 'hang': out.append(f"{how}: the plank did not drop ({a}, {q['scene']})"); await ctx.close(); continue
        await p.evaluate("()=>__step(90,100)"); q = await p.evaluate("()=>__once()")
        if q['scene'] or await p.evaluate("()=>document.getElementById('modal').classList.contains('show')||__g().ui.open"): out.append(f'{how}: something is still open after it')
        if how == 'a tap':  # an event that is due waits until the player has looked at it
            await p.evaluate("()=>__eventDue()"); came = -1
            for i in range(30):
                await p.evaluate("()=>__step(5,100)")
                if await p.evaluate("()=>document.getElementById('evc').classList.contains('show')"): came = i / 2; break
            if 0 <= came < 5: out.append(f'an event came up {came} s after the jetty')
            elif came < 0: out.append('no event came, so the check of its waiting proves nothing')
        turns = [b['a'] - c['a'] for c, b in zip(q['deck'], q['deck'][1:])]
        if len(q['deck']) != 14 or abs(q['deck'][0]['a'] - q['way'] - a) > .01 or any(abs(t - a * q['hand']['more']) > .01 for t in turns): out.append(f"{how}: the planks do not follow the first ({a}, {q['deck'][:3]})")
        await p.evaluate("()=>__step(300,200)")
        if await p.evaluate("()=>[__works().here.jetty,__once().lying]") != [3, 14]: out.append(f"{how}: after a minute the jetty has {await p.evaluate('()=>[__works().here.jetty,__once().lying]')}")
        if await p.evaluate("()=>__g().ui.notes.filter(n=>n.k==='onceShown').length") != 1 or await p.evaluate("()=>__g().ui.notes.some(n=>n.k==='builtJetty')"): out.append(f'{how}: the log does not say it once, or says that nobody showed them')
        await ctx.close()
    # a finger anywhere else, and a minute with nobody: straight, and the log says nothing
    for how in ('elsewhere', 'nobody'):
        ctx, p, touch, (x, y) = await begin(); await p.evaluate("()=>__step(60,1000/60)")
        if how == 'elsewhere': await touch('touchStart', (300, 650)); await touch('touchMove', (200, 500)); await touch('touchEnd'); await p.evaluate("()=>__step(30,1000/60)")
        else: await p.evaluate("()=>__step(308,200)")
        q = await p.evaluate("()=>[__once().shown,__g().cam.user,document.getElementById('modal').classList.contains('show')]")
        if q != [{'jetty': 0}, 0, False]: out.append(f'{how}: it was not laid straight, or something else happened ({q})')
        await p.evaluate("()=>__step(350,200)")
        if await p.evaluate("()=>[__once().lying,__g().ui.notes.some(n=>n.k==='onceShown')]") != [14, False]: out.append(f'{how}: the straight jetty is not whole, or the log speaks of it')
        await ctx.close()
    # closed while it hangs; and a lab that had its jetty before
    ctx, p, touch, _ = await begin(); kept = await p.evaluate("()=>{dispatchEvent(new Event('pagehide'));return localStorage.getItem('recursive-v5')}"); await ctx.close(); O = json.loads(save); (O.get('s') or O)['shed'].update(sent={'jetty': 3}, wait=0)
    for how, sv in (('closed while the plank hung', kept), ('a lab that had a jetty', json.dumps(O))):
        ctx, p, errors = await open_page(browser, sv, '?river&once'); out += errors; await p.evaluate("()=>__step(300,200)"); q = await p.evaluate("()=>[__once().shown,__once().lying,__once().scene]")
        if q != [{'jetty': 0}, 14, None]: out.append(f'{how}: {q}')
        await ctx.close()
    # the shape at every angle, who walks on it, and the robots that mend
    ctx, p, errors = await open_page(browser, json.dumps(O), '?river&once&waking'); out += errors
    bad = await p.evaluate("""()=>{const r=__river(),bad=[];for(let a=-9;a<=9;a+=.5){const L=__deck(a);L.forEach((q,i)=>{const t=q.a*Math.PI/180;for(const s of [-1,1]){const x=q.x+s*.65*Math.cos(t),y=q.y+s*.65*Math.sin(t);if(i>7&&!r.wet(x,y,.05))bad.push([a,i,'on land']);if(x>4||x<-.6)bad.push([a,i,'too far to a side'])}});
      const z=L[13];for(let d=.3;d<1.8;d+=.1)if(!r.wet(z.x,z.y-d))bad.push([a,'reaches the far bank'])}return bad.slice(0,4)}""")
    if bad: out.append(f'the bend: {bad}')
    await p.evaluate("()=>{__g().s.shed.shown={jetty:7};__g().s.grad=__g().s.st.map(()=>1)}"); on = 0
    for i in range(300):
        L = await p.evaluate("()=>{__step(5,100);const D=__once().deck,r=__river(),b=r.bridge;return [...__folk().map(p=>[p.x,p.y]),...__strolls().map(q=>[q[0],q[1]]),...__minds().map(m=>[m.x,m.y])].filter(([x,y])=>x<5&&r.wet(x,y,.1)).map(([x,y])=>[x,y,Math.min(...D.map(q=>Math.hypot(q.x-x,q.y-y)))])}"); on += len(L)
        if any(q[2] > .62 for q in L): out.append(f'somebody is in the water beside the planks: {[q for q in L if q[2] > .62][:2]}'); break
    if not on: out.append('nobody went out on the jetty (the check needs it)')
    if await p.evaluate("()=>[__g().s.shed.shown.jetty,__once().lying]") != [7, 14]: out.append('somebody changed the jetty')
    await ctx.close(); return out


async def moved(browser, saves):
    """A lab from the old map, opened on the river for the first time, says so in its log, once: not at the next visit, not after `?today` and back, and no sheet comes with it. The view opens at home, wherever the old map was left. A new game never says it, on its first visit or later; one begun on the old map does."""
    out = []; LINE = 'We moved to the river. Nobody can find the kettle.'; old = json.loads(saves[60]); old['ui'].pop('map', None); page = 'file://' + os.path.join(HERE, 'dist', 'index.html')
    async def lab(save):
        ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id='UTC', locale='en-GB'); put = f"if(!localStorage.getItem('recursive-v5')){{localStorage.setItem('recursive-v5',{json.dumps(save)});localStorage.setItem('recursive-v5-t',String(T0))}}" if save else ''
        await ctx.add_init_script(golden.CLOCK % {'seed': golden.SEED, 't0': golden.ms(golden.NOON), 'save': put}); p = await ctx.new_page(); golden.watch_errors(p, out); return ctx, p
    async def visit(p, query, new=False):
        """What the log says in the first ten seconds, whether the line is kept, a sheet that is up, the map, and the view; then the page is left as a player leaves it."""
        await p.goto(page + query); await golden.ready(p); await p.evaluate("()=>__step(2,1000/60)")
        if new: await p.evaluate("()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start').click()")
        q = await p.evaluate("(line)=>{let said=false,sheet=null;for(let i=0;i<60;i++){__step(10,1000/60);const w=document.getElementById('logT').textContent;if(w.endsWith('▍')&&w.length>9&&line.startsWith(w.slice(0,-1)))said=true; /* being written now: once written, the last line stays */if(document.getElementById('modal').classList.contains('show'))sheet=document.querySelector('#sheet h2')?.textContent}const c=__g().cam;return {said,sheet,kept:__g().ui.notes.filter(n=>n.k==='moved').length,river:!!window.__river,cam:[c.user||0,Math.round(c.x),Math.round(c.y),+c.s.toFixed(3)]}}", LINE)
        await p.evaluate("()=>{const c=__g().cam;c.user=1;c.ux=c.x=900;c.uy=c.y=700;dispatchEvent(new Event('pagehide'))}"); return q
    ctx, p = await lab(json.dumps(old)); first = await visit(p, '?today'); a = await visit(p, ''); b = await visit(p, ''); t = await visit(p, '?today'); c = await visit(p, ''); await ctx.close()
    if first['said'] or first['river'] or first['kept']: out.append(f'on the old map it is said already: {first}')
    if not a['said'] or a['kept'] != 1 or a['sheet'] or not a['river']: out.append(f'an old lab on the river for the first time: {a}')
    if b['said'] or b['kept'] != 1: out.append(f'at the next visit: {b}')
    if t['said'] or t['river'] or c['said'] or c['kept'] != 1: out.append(f'after ?today and back: {t}, {c}')
    if a['cam'][0] or a['cam'] != b['cam']: out.append(f'the view does not open at home: {a["cam"]}, and at the next visit {b["cam"]}')
    ctx, p = await lab(None); a = await visit(p, '', True); b = await visit(p, ''); t = await visit(p, '?today'); c = await visit(p, ''); await ctx.close()
    if any(q['said'] or q['kept'] for q in (a, b, t, c)): out.append(f'a new game says it: {[a, b, t, c]}')
    ctx, p = await lab(None); a = await visit(p, '?today', True); b = await visit(p, ''); c = await visit(p, ''); await ctx.close()
    if a['said'] or not b['said'] or c['said']: out.append(f'a lab begun on the old map: {[a, b, c]}')
    return [f'river, moved: {o}' for o in out]


def smoke(browser):
    """The checks for a pool that runs them at once (test.py): each says how it went and returns whether it passed."""
    saves = {m: golden.sh('node', 'src/sim/state.ts', str(m), '--seed', '1').strip() for m in {*MINS, *BOARD_MINS, 6, 25}}

    async def told(name, f):
        t0 = time.monotonic(); out = await f; took = f'{time.monotonic() - t0:.0f} s'  # with the others at its side: what it costs its job
        print('\n'.join(out + [f'{name}: FAIL ({len(out)}, {took})']) if out else f'{name}: ok ({took})'); return not out
    return [lambda: told('river, switched off', switched_off(browser, saves)), lambda: told('river, the crossing', crossing(browser, saves)), lambda: told('river, the village', village(browser, saves)), lambda: told('river, the train', arrivals(browser, saves)), lambda: told('river, the bus', omnibus(browser, saves)), lambda: told('river, a room going up', going_up(browser, saves)), lambda: told('river, the boards', boards(browser, saves)), lambda: told('river, the badge', badge(browser, saves)), lambda: told('river, home', stays(browser, saves)), lambda: told('river, a story sheet first', story_first(browser, saves)), lambda: told('river, the Machine', machine(browser, saves)), lambda: told('river, the shed', shed(browser, saves)), lambda: told('river, a pinch', fingers(browser, saves)), lambda: told('river, a small phone', narrow(browser, saves)), lambda: told('river, the badges', badges(browser, saves)), lambda: told('river, the signs', signs(browser, saves)), lambda: told('river, a lab that moved', moved(browser, saves)), lambda: told('river, every plot', plots(browser, saves)), lambda: told('river, the pump', pump(browser, saves)), lambda: told('river, rooms that passed', passes(browser, saves)), lambda: told('river, the data halls', halls(browser, saves)), lambda: told('river, the inspectors', inspectors(browser, saves)), lambda: told('river, the boat', boat(browser, saves)), lambda: told('river, the van', van(browser, saves)), lambda: told('river, the words', words(browser, saves)), lambda: told('river, the dock', dock(browser, saves)), lambda: told('the waking', waking(browser, saves)), lambda: told("the waking's habits", habits(browser, saves)), lambda: told('the doorstep', doorstep(browser, saves)), lambda: told("river, the tag's rests", rests(browser, saves)), lambda: told('river, a round broken off for the dock', dock_mid_round(browser, saves)), lambda: told("river, the tag's words", reasons(browser, saves)), lambda: told('river, inside a room', inside(browser, saves)), lambda: told('river, the table', table(browser, saves)), lambda: told('river, Ines, Otto and Bisi', three(browser, saves)), lambda: told('river, visits to your desk', visits(browser, saves)), lambda: told('round the clock', round_the_clock(browser, saves)), lambda: told('river, show it once', once(browser, saves))] + [
        lambda m=m: told(f'river, {m} min' if m else 'river, a new game', river(browser, saves, m)) for m in (None, *MINS)]


async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'], **({'executable_path': golden.CHROME} if os.path.exists(golden.CHROME) else {}))
        ok = all(await asyncio.gather(*(t() for t in smoke(b)))); await b.close()
    sys.exit(0 if ok else 1)

if __name__ == '__main__':
    asyncio.run(main())
