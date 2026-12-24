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
import asyncio, io, json, os, sys

from PIL import Image

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'tools'))
import golden

MINS = (12, 60, 240)
BOARD_MINS = (1, 12, 60, 90, 240)  # when the boards are looked at
MB = 45  # the ground's pictures at home, at most


async def open_page(browser, save, query, clock=golden.NOON, bench=False):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id='UTC', locale='en-GB')
    s = "localStorage.setItem('recursive-v5'," + json.dumps(save) + ");localStorage.setItem('recursive-v5-t',String(T0));" if save else ''
    await ctx.add_init_script(golden.CLOCK % {'seed': golden.SEED, 't0': golden.ms(clock), 'save': s})
    p = await ctx.new_page(); errors = []; golden.watch_errors(p, errors)
    await p.goto('file://' + os.path.join(HERE, 'dist', 'index.html') + query); await p.evaluate("()=>document.fonts.ready"); await golden.ready(p)
    await p.evaluate("()=>__step(2,1000/60)")
    if not save: await p.evaluate("()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start').click()")
    await p.evaluate("(want)=>{if(__g().ui.open!==want)document.getElementById(want?'revBtn':'bhd').click()}", bench); await p.evaluate("()=>__step(120,1000/60)")
    return ctx, p, errors


# everybody and everything that travels, where its feet or wheels are (tiles)
MOVING = """()=>{const o=[];for(const p of __folk())if(!p.led)o.push([p.role,p.x,p.y,p.state,p.carry||'']);for(const c of __carts())o.push(['paper cart',(c[0]+c[2]/2)/22,(c[1]+c[3]/2)/22,c[4]||c[5]?'walk':'wait','']);
  for(const h of __hauls())o.push(['data cart',h[0],h[1],'walk',''],['who pushes it',h[4],h[5],'walk','']);for(const q of __strolls())o.push(['stroller',q[0],q[1],q[3]===1?'sit':'walk','']);return o}"""
# somebody is in the water: in the river, a tenth of a tile or more from its bank, and not on the bridge nor on the boards of the jetty the robots have finished
WET = """(L)=>{const r=__river(),j=__works().boards;return L.filter(([,x,y])=>r.wet(x,y,.1)&&!(j&&x>j[0]&&x<j[0]+j[2]&&y>j[1]&&y<j[1]+j[3]+.05)&&!(Math.abs(x-r.bridge.x)<r.bridge.w/2&&r.bridge.spans.some(([a,b])=>y>a-.1&&y<b+.1)))}"""


# what of the home view's rooms is cut: the wall behind it and its name, and at the sides the dot in its corner
HOME = """(ids)=>{const c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),f=__free,out=[],h=__river().home;for(const id of ids){const r=__lay[id];if(r.x<h.x0||r.x+r.w>h.x1||r.y+r.h>h.y1)continue;
  const X=x=>(x*22-c.x)*c.s+L.left,Y=y=>(y*22-c.y)*c.s;if(X(r.x)<2||X(r.x+r.w)+3>innerWidth)out.push(id+' is cut at the side: '+X(r.x).toFixed(0)+' to '+X(r.x+r.w).toFixed(0));if(Y(r.y-1)<f.top-2||Y(r.y+r.h)+13>f.bottom+2)out.push(id+' or its name is cut: '+Y(r.y-1).toFixed(0)+' to '+(Y(r.y+r.h)+13).toFixed(0)+' in '+f.top+' to '+f.bottom);}return out}"""


async def switched_off(browser, saves):
    """Without the switch the river is not there: every plot is where content/rooms.json puts it, and none of the river's ground is made."""
    ctx, p, out = await open_page(browser, saves[12], '')
    plots = json.load(open(os.path.join(HERE, 'content', 'rooms.json'))); want = {f['id']: f['plot'] for f in plots['facilities']} | {f's{k}': r['plot'] for k, r in enumerate(plots['rooms'])}
    lay = await p.evaluate("()=>__lay"); out += [f'river, switched off: {i} stands at {lay.get(i)}, not {q}' for i, q in want.items() if lay.get(i) != q]
    if await p.evaluate("()=>!!window.__river"): out.append('river, switched off: its ground is loaded')
    if 'river' in await p.evaluate("()=>Object.keys(__pics().sheets)"): out.append('river, switched off: its sheet of pictures is known to the page')
    if 'atlas-river' in open(os.path.join(HERE, 'dist', 'sw.js')).read(): out.append("river, switched off: everybody's offline copy holds the river's pictures")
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
  const B=visibleRooms().filter(v=>!v.site).flatMap(v=>__boardsOn(v.id).map(q=>[v.id,[(q[0]*22-c.x)*c.s+L.left,(q[1]*22-c.y)*c.s+L.top,q[2]*22*c.s,q[3]*22*c.s]])),over=(what,own,q)=>{for(const[id,b]of B)if(id!==own&&hit(q,b))out.push(what+' lies on the board of '+id)};
  N.forEach(([id,q],i)=>{for(const[o,r]of N.slice(i+1))if(id.split(' ')[0]!==o.split(' ')[0]&&hit(q,r))out.push('the name of '+id+' lies on that of '+o);const r=__ways().rects[id.split(' ')[0]],x=(r[0]*22-c.x)*c.s,w=r[2]*22*c.s;if(x>-2&&x+w<innerWidth+2&&(q[0]<-1||q[0]+q[2]>innerWidth))out.push('the name of '+id+' runs off the screen');});
  for(const v of visibleRooms()){const w=__ways().says[v.id];if(!v.site&&/^s\\d/.test(v.id)&&w&&!/ lv\\d+$/.test(w))out.push('the name of '+v.id+' says no level');}
  for(const[id,q]of N)over('the name of '+id,id.split(' ')[0],q);for(const d of __dots().drawn){const R=d.r+d.ring;over('the dot of '+d.id,d.id,[(d.x-R-c.x)*c.s+L.left,(d.y-R-c.y)*c.s+L.top,2*R*c.s,2*R*c.s])}
  on.forEach((b,i)=>{over(b.text,b.id,b.box);for(const o of on.slice(i+1))if(hit(b.box,o.box))out.push(b.text+' lies on '+o.text);for(const[id,q]of N)if(hit(b.box,q))out.push(b.text+' lies on the name of '+id);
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
    lit = 0  # and it looks dark, whoever walks past: what stands before somebody is drawn again over them, and the core was, alight
    for i in range(40):
        x, y = await p.evaluate("(c)=>{__step(24,1000/60);const m=__g().cam,L=document.getElementById('lab').getBoundingClientRect();return [((c.x)*22-m.x)*m.s+L.left,((c.y-1.6)*22-m.y)*m.s+L.top]}", core)
        px = sorted(Image.open(io.BytesIO(await p.screenshot(clip={'x': x - 4, 'y': y - 3, 'width': 8, 'height': 6}))).convert('RGB').getdata(), key=lambda q: -q[0]); lit = max(lit, px[len(px) // 10][0])
    if lit > 130: out.append(f'river, the Machine: its core glows before it is switched on (red {lit} of 255)')
    for on in (False, True):
        if on:
            home = await p.evaluate(CAM); await p.evaluate("()=>{__g().s.machine=1;__step(30,1000/60)}"); early = (await p.evaluate("()=>__machine()"))['blaze']; await p.evaluate("()=>__step(330,1000/60)"); late = (await p.evaluate("()=>__machine()"))['blaze']
            if early > .1 or late < 1: out.append(f'river, the Machine: switched on, its core is at {early:.2f} after half a second and {late:.2f} after six')
            if max(abs(a - b) for a, b in zip(home, await p.evaluate(CAM))) > .5: out.append('river, the Machine: home moved for it')
            await p.evaluate("()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Continue');if(b)b.click()}")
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
    await ctx.close(); return out + errors


async def fingers(browser, saves):
    """A pinch: while two fingers are down none of the ground is painted afresh, however long they rest, and once they have lifted it is sharp at the new scale within a few seconds."""
    out = []; ctx, p, errors = await open_page(browser, saves[60], '?river'); await p.evaluate("()=>{for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);__step(300,1000/60)}")
    made = await p.evaluate("()=>{const c=__g().cam,n=()=>__river().made,a=n();c.user=1;__ptrs.set(91,[0,0]);__ptrs.set(92,[9,9]);c.ts=c.s=c.s*1.3;__step(120,1000/60);const b=n();__ptrs.clear();__step(240,1000/60);const d=n();__step(120,1000/60);return [b-a,d-b,n()-d]}")
    if made[0]: out.append(f'river, a pinch: {made[0]} squares were painted while the fingers were down')
    if made[1] < 8 or made[2]: out.append(f'river, a pinch: {made[1]} squares were painted in four seconds after the fingers lifted, and {made[2]} later')
    await ctx.close(); return out + errors


async def stays(browser, saves):
    """Home is one view for the whole game: from the moment it has grown to its full size its place and scale are the same at 12, 25, 60, 90 and 240 minutes, with all the money there is, one plot after another opening, short of data or not, for two minutes with nobody touching anything. It shows your office, Mazes and grading whole."""
    out, homes = [], {}; CAM = "()=>{const c=__g().cam;return [c.x,c.y,c.s].map(v=>Math.round(v*100)/100)}"
    for m in (6, 12, 25, 60, 90, 240):
        ctx, p, errors = await open_page(browser, saves[m], '?river'); await p.evaluate("()=>{for(let i=0;i<20&&(i<4||__look());i++)__step(90,1000/60);__step(300,1000/60)}"); homes[m] = await p.evaluate(CAM); opened = set()
        for i in range(40):
            if i == 5: await p.evaluate("()=>{const s=__g().s;s.c=s.c.add(1e15);for(const k in s.rv)if(s.rv[k]===false)s.rv[k]=true}")
            if i in (8, 14, 24, 30): opened |= set(await p.evaluate("()=>{const g=__g().s,V=()=>visibleRooms().filter(v=>v.site).map(v=>v.id),was=V();for(const id of was){if(/^s\\d+$/.test(id))g.st[+id.slice(1)].built=1;else g.rooms[id]=1}__step(2,1000/60);return V().filter(id=>!was.includes(id))}"))  # what stands open is built behind the page's back, so that the next plots open
            if i == 20: await p.evaluate("()=>{__g().s.data=0}")
            await p.evaluate("()=>__step(180,1000/60)"); at = await p.evaluate(CAM)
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
    out, seen = [], 0
    for m in (60, 90):
        ctx, p, errors = await open_page(browser, saves[m], '?river&panels'); name = f'river, inside ({m} min)'; say = lambda e: out.append(f'{name}: {e}')
        home = await p.evaluate("()=>{const c=__g().cam;return [c.x,c.y,c.s]}"); high = set()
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
        await p.evaluate("()=>{closeSheet();__step(90,1000/60)}")
        await ctx.close(); out += errors
    # every room that sells something, one after another by the dock's own arrow: no sentence cut, nothing over anything, and a training room shows each of its first three expansions where it will stand (Mazes, full with two: docs/founder/reviews/2026-12-24-panels.md)
    ctx, p, errors = await open_page(browser, saves[240], '?river&panels'); been = []
    await p.evaluate("()=>{const s=__g().s;s.c=s.c.mul(1e6);for(const x of s.st)x.res=2;openRoom('s0')}")
    while len(been) < 20:
        q = await p.evaluate("""()=>{const id=__inside().id,s=__g().s,k=/^s\\d+$/.test(id)?+id.slice(1):-1,out=[];
          if(k>=0){for(let l=0;l<(k?3:2);l++){s.st[k].lvl=l;s.st[k].res=2;const was=__fill(id).filter(b=>/^desk/.test(b[0])).length;s.st[k].lvl=l+1;const now=__fill(id).filter(b=>/^desk/.test(b[0]));if(now.length<was+2)out.push('its expansion '+(l+1)+' puts '+(now.length-was)+' places in the room');if(l===(k?2:1))now.forEach((a,i)=>now.slice(i+1).forEach(b=>{if(a[0].includes('seat')&&b[0].includes('seat')&&Math.hypot(a[1]-b[1],a[2]-b[2])<.5)out.push('two stools stand in one place')}))}s.st[k].lvl=0}
          __step(70,1000/60);if(k>=0&&!__inside().plans.some(q=>q.bits.some(b=>/^desk/.test(b))))out.push('no desk for sale is drawn');
          const S=document.getElementById('sheet').getBoundingClientRect(),t=[...document.querySelectorAll('.ptag.two')].filter(e=>e.style.visibility==='visible').map(e=>e.getBoundingClientRect());
          for(const e of document.querySelectorAll('#sheet .up .ds'))if(e.scrollHeight>e.clientHeight+1)out.push('a sentence is cut: '+e.textContent);if(!document.getElementById('dkP').textContent)out.push('it says nothing of itself');
          const n=document.querySelectorAll('#sheet .up').length;if(!n||n>4)out.push(n+' rows');if(t.some((a,i)=>a.bottom>S.top||t.slice(i+1).some(b=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)))out.push('a price lies on another or on the dock');
          const b=[...document.querySelectorAll('#sheet [data-go]')].pop();b.disabled||b.click();return {id,out,last:b.disabled}}""")
        been.append(q['id']); out += [f"river, inside {q['id']}: {e}" for e in q['out']]
        if q['last']: break
    if len(set(been)) != 16 or len(been) != 16: out.append(f'river, inside: the dock steps through {been}, not each of the 16 rooms once')
    await ctx.close(); out += errors
    if not seen: out.append('river, inside: no room showed what it sells where it will stand')
    ctx, p, errors = await open_page(browser, saves[90], '?river'); await p.evaluate("()=>{openRoom('grading');__step(5,1000/60)}")
    if await p.evaluate("()=>__inside!==undefined&&(__inside().id!==''||document.querySelector('.modal.dock')!=null)"): out.append('river, inside: a dock without its switch')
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
              const n=__next(),e=__edge(),slip=__boards().on.some(b=>b.edge),shown=!document.getElementById('edge').classList.contains('hid'),pay=visibleRooms().filter(v=>v.site&&gone(v.id)).map(v=>v.id);return {at:n&&n.btn==='siteBtn'&&!/^save/.test(n.long)&&visibleRooms().some(v=>v.id===n.at)&&gone(n.at)?n.at:null,e,slip,shown,pay}}""")
            if q['slip'] and q['shown']: out.append(f'river, the badge ({m} min): it stands beside a slip at the edge')
            if q['at'] and not q['slip']:
                led += 1; other += len(q['pay']) > 1
                if q['e'] != q['at']: out.append(f"river, the badge ({m} min): the line leads to {q['at']}, the badge to {q['e']}")
        await ctx.close(); out += errors
    if not led or not other: out.append(f'river, the badge: the line led out of view {led} times, {other} with another plot there too, so the check proves little')
    return out


def smoke(browser):
    """The checks for a pool that runs them at once (test.py): each says how it went and returns whether it passed."""
    saves = {m: golden.sh('node', 'src/sim/state.ts', str(m), '--seed', '1').strip() for m in {*MINS, *BOARD_MINS, 6, 25}}

    async def told(name, f):
        out = await f
        print('\n'.join(out + [f'{name}: FAIL ({len(out)})']) if out else f'{name}: ok'); return not out
    return [lambda: told('river, switched off', switched_off(browser, saves)), lambda: told('river, the crossing', crossing(browser, saves)), lambda: told('river, the village', village(browser, saves)), lambda: told('river, the train', arrivals(browser, saves)), lambda: told('river, the bus', omnibus(browser, saves)), lambda: told('river, a room going up', going_up(browser, saves)), lambda: told('river, the boards', boards(browser, saves)), lambda: told('river, the badge', badge(browser, saves)), lambda: told('river, home', stays(browser, saves)), lambda: told('river, the Machine', machine(browser, saves)), lambda: told('river, the shed', shed(browser, saves)), lambda: told('river, a pinch', fingers(browser, saves)), lambda: told('river, the boat', boat(browser, saves)), lambda: told('river, the van', van(browser, saves)), lambda: told('river, the words', words(browser, saves)), lambda: told('river, inside a room', inside(browser, saves))] + [
        lambda m=m: told(f'river, {m} min' if m else 'river, a new game', river(browser, saves, m)) for m in (None, *MINS)]


async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'], **({'executable_path': golden.CHROME} if os.path.exists(golden.CHROME) else {}))
        ok = all(await asyncio.gather(*(t() for t in smoke(b)))); await b.close()
    sys.exit(0 if ok else 1)

if __name__ == '__main__':
    asyncio.run(main())
