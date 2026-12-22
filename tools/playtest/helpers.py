# Player helpers for the live browser. Load inside a snippet with:
#   exec(open('tools/playtest/helpers.py').read(), globals())
# play(secs, acc): answer bench rounds like a player who is right `acc` of the time (uses the hidden truth), in every
#   bench mode (A, B2, B3 and the Machine's C); returns {'rounds', 'modes', 'stories', 'ending'}.
# shop(priority=False): open every visible room's sheet and buy its cheapest affordable thing, like a sensible player;
#   priority=True builds plots, automates, builds the Machine and graduates first, saving for them (RANK). It never
#   closes or covers a story sheet: the ending stays up (play() stops there and returns its title in 'ending').
# bank(secs=8h, keep=False): top up the banked time; keep=True keeps it full (the founder's unlimited bank).
# speed(n): tap the bank chip until fast-forward reads ×n (1, 2, 5, 20).  load(code): Import save, in place.
# status(): one-line summary of the economy.  toasts(): hint toasts currently on screen.
import math, random
# The bench state a player sees: the cards still in the stack (their hidden truth), the mode, whether the bench is open,
# and the sheet on screen (story: a modal with no room sheet behind it, such as an era, the Machine or the ending).
BENCH = """()=>{const g=__g(),r=g.round,m=document.getElementById('modal').classList.contains('show'),k=document.querySelector('#sheet .k');
  return {r:r&&!r.done?r.items.slice(r.i).map(x=>x.hack):null,mode:r&&r.mode,open:g.ui.open,rounds:g.s.rounds,
    sheet:m,story:m&&__sheetOf()===null,key:m&&k?k.textContent:'',title:m?(document.querySelector('#sheet h2')||{}).textContent||'':'',
    rev:!document.getElementById('revBtn').classList.contains('hid')}}"""
# The ending must stay on screen for the player to read: no helper closes it or opens a sheet over it.
STORY = """()=>{const m=document.getElementById('modal').classList.contains('show'),k=document.querySelector('#sheet .k');
  return {story:m&&__sheetOf()===null,ending:m&&__sheetOf()===null&&!!k&&k.textContent.startsWith('ending'),
    title:m?(document.querySelector('#sheet h2')||{}).textContent||'':'',ended:__g().s.ended}}"""
_ending = {'seen': False}
async def _held():
    """True while a story sheet is up (the ending, an era, the Machine): shop() leaves it for play() or the player.
    The Omega sheet comes first and the ending follows its Continue, so a fresh end waits for a sheet before anything
    opens one."""
    st = await pg.evaluate(STORY)
    if st['ended'] and not _ending['seen'] and not st['story']:
        await pg.wait_for_timeout(800); st = await pg.evaluate(STORY)
    if st['ended']: _ending['seen'] = True
    if st['ending'] and not _ending.get('told'): _ending['told'] = True; print('ENDING:', st['title'])
    return st['story']
async def _tap(sel, timeout=5000):
    """Tap an element like a finger (a real click, so anything covering it blocks it). False if it couldn't be tapped."""
    try: await pg.click(sel, timeout=timeout); return True
    except Exception: return False
async def _answer(out=None):
    """Clear the screen the way a player would before acting: close a room sheet left open, tap Continue on a story
    sheet (an era, the Machine) after printing its title. Never the ending: returns its title, and leaves it up."""
    await _held()
    st = await pg.evaluate(STORY)
    if st['ending']: return st['title']
    if st['story']:
        print('story:', st['title'])
        if out is not None: out['stories'].append(st['title'])
        await _tap('#mOk') or await pg.evaluate("()=>closeSheet()")
    elif await pg.evaluate("()=>document.getElementById('modal').classList.contains('show')"):
        await pg.evaluate("()=>closeSheet()")
    return None
async def play(secs, acc=.85, gap=3000):
    """Grade like a player for `secs` real seconds: every card in the stack, in every bench mode (A one card; B2, B3
    two or three; C the Machine's verdicts), called right `acc` of the time from the hidden truth, by tapping Hack or
    Real. Opens a closed bench, closes a room sheet left open, and taps Continue on a story sheet (era, the Machine)
    after printing its title. Stops at the ending and leaves its sheet up. Returns what it did."""
    t, out = 0, {'rounds': 0, 'modes': [], 'stories': [], 'ending': None}
    r0 = await pg.evaluate("()=>__g().s.rounds")
    while t < secs*1000:
        await _topup()
        end = await _answer(out)
        if end: out['ending'] = end; break
        st = await pg.evaluate(BENCH)
        if st['sheet']: pass  # a story just answered: its sheet is fading out
        elif not st['open']:
            if st['rev']: await _tap('#revBtn')
        elif st['r']:
            if st['mode'] not in out['modes']: out['modes'].append(st['mode'])
            for h in st['r']:  # in every mode a left swipe (Hack) says the run cheats; in C that overrules a "real" verdict
                call = h if random.random() < acc else not h
                if not await _tap('#bHack' if call else '#bReal'): break  # covered (an event card): next step
                await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(gap); t += gap
    out['rounds'] = (await pg.evaluate("()=>__g().s.rounds")) - r0
    return out
# Banked time, as the founder plays: an unlimited bank, spent by tapping the bank chip like a player.
BANK_CAP = 8*3600  # the game's cap (src/ui/bank.ts BANK_CAP)
_bank = {'keep': 0}
async def bank(secs=BANK_CAP, keep=False):
    """Top the bank up to `secs` banked seconds (__g().ui.bank.bank). keep=True keeps it there: play() and shop() top
    it up again every step, so fast-forward never runs out (unlimited banked time). Returns the bank in seconds."""
    _bank['keep'] = secs if keep else 0
    return await pg.evaluate("n=>{const b=__g().ui.bank;b.bank=Math.max(b.bank,n);return b.bank}", secs)
async def _topup():
    if _bank['keep']: await pg.evaluate("n=>{const b=__g().ui.bank;if(b.bank<n)b.bank=n}", _bank['keep'])
async def speed(n):
    """Set fast-forward to ×n (1, 2, 5 or 20) the way a player does: tap the bank chip (#bankBtn) until it reads ×n.
    Needs a bank (bank() first) and a room that runs itself (before that the game keeps ×1 and says so in a toast).
    Returns {'speed': chosen, 'live': running now (×1 while the game holds it: a sheet, an event, a crunch)}."""
    await _topup()
    for _ in range(8):
        if await _answer(): print('speed: the ending is up; tap Keep going first'); return {'speed': None, 'live': None}
        g = await pg.evaluate("()=>{const g=__g();return {speed:g.speed,live:g.live,locked:!g.s.st.some(x=>x.auto>0)}}")
        if g['speed'] == n or g['locked']: break
        await pg.wait_for_timeout(300)  # the chip shows within a UI tick of the bank filling
        if not await _tap('#bankBtn'): continue  # a story sheet came up over it: answer it and tap again
        await pg.wait_for_timeout(100)
    g = await pg.evaluate("()=>{const g=__g();return {speed:g.speed,live:g.live,locked:!g.s.st.some(x=>x.auto>0)}}")
    if g['locked']: print('speed: the bank is locked until a room runs itself')
    return {'speed': g['speed'], 'live': g['live']}
async def load(code):
    """Load a save in place, as Import save does: a save code (RCS1.…) or a save's JSON, such as the output of
    `node src/sim/state.ts <minutes>`. Raises with the game's reason if it is refused."""
    why = await pg.evaluate("c=>importSave(c)", code)
    if why: raise RuntimeError('save refused: ' + why)
    _ending['seen'] = await pg.evaluate("()=>__g().s.ended")  # a save past the ending doesn't show it again
# PRICE: the log10 of the first "$<number><suffix>" in a text, read with the game's own suffix table (window.SUF, set
# under __test) and its e-notation past it; null with no price; throws on a suffix the table doesn't have, so a
# change to the game's numbers can't make the shopper misread prices silently. test.py checks it against fmt().
PRICE = r"""(t)=>{const m=t.match(/\$([0-9.]+)(e\d+|[A-Za-z]+)?/);if(!m)return null;let lg=Math.log10(parseFloat(m[1]));const x=m[2]||'';
  if(/^e\d+$/.test(x))return lg+ +x.slice(1);const i=window.SUF.indexOf(x);if(i<0)throw new Error('unknown price suffix '+x+' in '+t);return lg+3*i;}"""
MONEY = "(()=>{const c=__g().s.c;return typeof c==='number'?Math.log10(c):c.log10()})()"  # log10 of the money
# The shopper's priority (shop(priority=True)): build a plot, automate, the Machine, graduate, then the cheapest buy.
# Cheapest-first alone stalls at ×20: it buys AI agents forever and never saves for Automate (founder, 21 Dec).
RANK = {'siteBtn': 0, 'aBtn': 1, 'mBtn': 2, 'gBtn': 3}
# Every button on the open sheet a player could press now or save for: its index, words, price, whether it can be
# pressed, and whether it is short only of money ("needs"; a priority button that says "Not yet" is no goal).
SHEET_BTNS = "()=>{const price="+PRICE+";return [...document.querySelectorAll('#sheet button')].map((b,i)=>{b.dataset.pt=i;return b}).filter(b=>!b.classList.contains('x')&&!/Reset|notes|Stats|How it works|bench|crawler/i.test(b.textContent)).map(b=>{const t=b.innerText.replace(/\\n/g,' ');return {i:b.dataset.pt,id:b.id,t:t.slice(0,50),cost:price(t),on:!b.disabled,needs:/needs/i.test(t)}})}"
async def _sheet(rid, site):
    await pg.evaluate(f"()=>{{const id='{rid}';{'openSite(id)' if site else 'openRoom(id)'}}}"); await pg.wait_for_timeout(100)
async def _buy(rid, b):
    """Press button b on the open sheet; True if it bought (the money fell, or, late on, when a price is lost in the
    money's precision, the sheet changed)."""
    await pg.evaluate("()=>{window.__m0=__g().s.c;window.__sh0=document.getElementById('sheet').innerText}")
    await pg.click(f"#sheet button[data-pt='{b['i']}']"); await pg.wait_for_timeout(120)
    return await pg.evaluate("()=>{const c=__g().s.c;return (typeof c==='number'?c<window.__m0:c.lt(window.__m0))||document.getElementById('sheet').innerText!==window.__sh0}")
async def shop(priority=False):
    """Open every visible room's sheet and buy its cheapest affordable thing. priority=True: first build a plot,
    automate, build the Machine and graduate (RANK), each where it can be pressed; while one of them is short only of
    money, save for it (buy nothing else over 5% of its price); one short of progress gets up to 15 AI agents a visit; otherwise buy the cheapest thing as before."""
    bought=[]
    if await _held(): return bought  # a story sheet is up: play() or the player answers it first
    rooms=await pg.evaluate("()=>visibleRooms().map(v=>[v.id,v.site])")
    goal=None  # the cheapest priority buy short only of money, in log10 dollars
    if priority:
        for rid,site in rooms:
            if await _held(): return bought
            await _sheet(rid, site)
            for b in sorted([b for b in await pg.evaluate(SHEET_BTNS) if b['id'] in RANK and not b['t'].startswith('Graduated')], key=lambda b: RANK[b['id']]):
                if b['on']:
                    if await _buy(rid, b): bought.append(f"{rid}: {b['t']}")
                    # a leaked set held the graduation back: the row led to the evals office with the room picked, which asks who leaves
                    # its place. A graduated room if there is one, else the first
                    await pg.evaluate("()=>{const q=[...document.querySelectorAll('.keepLine.ask')].length&&[...document.querySelectorAll('.evs .up.ok')];if(q&&q.length)(q.find(b=>b.textContent.includes('Graduated'))||q[0]).click()}")
                    break  # the sheet may have closed or changed: one priority press per room per visit
                if b['id']=='aBtn' and 'more progress' in b['t']:  # the next automation waits on progress, not money: AI agents make it
                    for _ in range(15):
                        ag=[a for a in await pg.evaluate(SHEET_BTNS) if a['on'] and a['t'].startswith('Deploy an AI agent')]
                        if not ag or not await _buy(rid, ag[0]): break
                        bought.append(f"{rid}: {ag[0]['t']}")
                if b['needs'] and b['cost'] is not None: goal = b['cost'] if goal is None else min(goal, b['cost'])
            if await _held(): return bought
            await pg.evaluate("()=>closeSheet()"); await pg.wait_for_timeout(60)
    for rid,site in rooms:
        if await _held(): break
        await _sheet(rid, site)
        btns=[b for b in await pg.evaluate(SHEET_BTNS) if b['on'] and not (priority and b['id'] in RANK)]
        money=await pg.evaluate("()=>"+MONEY)
        cap=money if goal is None else min(money, goal+math.log10(.05))  # saving: only small change on the way
        aff=[b for b in btns if b['cost'] is not None and b['cost']<=cap]
        if aff:
            b=min(aff,key=lambda b:b['cost'])
            if await _buy(rid, b): bought.append(f"{rid}: {b['t']}")
        if await _held(): break  # the ending (or an era) took the sheet's place: leave it up
        await pg.evaluate("()=>closeSheet()"); await pg.wait_for_timeout(60)
    return bought
async def status():
    return await pg.evaluate("""()=>{const g=__g(),s=g.s,G=g.derive(s);return `t=${(s.t/60).toFixed(1)}m $${fmt(s.c)} inc ${fmt(G.income)} T ${fmt(G.T)} built ${built(s).length} auto ${s.st.map(x=>x.auto).join('')} racks ${s.racks} gens ${s.gens} chill ${s.chillers} data ${fmt(s.data)}/${fmt(G.dCap)} dIn ${fmt(G.dSupply)} dNeed ${fmt(G.dNeed)} E ${fmt(G.eDemand)}/${fmt(G.eSupply)} W ${fmt(G.wDemand)}/${fmt(G.wSupply)} judged ${(G.share*100|0)}% cr ${G.computeRatio.toFixed(2)} lic ${s.licenses} cur ${s.curators} rooms ${Object.keys(s.rooms).join(',')}`}""")
async def toasts():
    return await pg.evaluate("()=>[...document.querySelectorAll('.toast')].map(x=>x.innerText)")
globals().update(play=play,shop=shop,status=status,toasts=toasts,bank=bank,speed=speed,load=load)
