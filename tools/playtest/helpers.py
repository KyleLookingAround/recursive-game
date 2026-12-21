# Player helpers for the live browser. Load inside a snippet with:
#   exec(open('tools/playtest/helpers.py').read(), globals())
# play(secs, acc): answer bench rounds like a player who is right `acc` of the time (uses the hidden truth).
# shop(): open every visible room's sheet and buy its cheapest affordable thing, like a sensible player.
# status(): one-line summary of the economy.  toasts(): hint toasts currently on screen.
import random
async def play(secs, acc=.85, gap=3000):
    t=0
    while t<secs*1000:
        st=await pg.evaluate("()=>{const g=__g();return {r:g.round&&!g.round.done?g.round.items.map(x=>x.hack):null,mode:g.round&&g.round.mode,open:g.ui.open,sheet:document.getElementById('modal').classList.contains('show')}}")
        if st['sheet']: await pg.evaluate("()=>closeSheet()")
        elif st['r'] is not None and st['open']:
            if st['mode']=='A':
                call=st['r'][0] if random.random()<acc else not st['r'][0]
                await pg.click('#bHack' if call else '#bReal')
            else:
                box=await pg.locator('#bc').bounding_box(); n=len(st['r'])
                for i,h in enumerate(st['r']):
                    call=h if random.random()<acc else not h
                    if call: await pg.touchscreen.tap(box['x']+box['width']*(i+.5)/n, box['y']+box['height']/2)
                await pg.click('#bGo')
        await pg.wait_for_timeout(gap); t+=gap
# PRICE: the log10 of the first "$<number><suffix>" in a text, read with the game's own suffix table (window.SUF, set
# under __test) and its e-notation past it; null with no price; throws on a suffix the table doesn't have, so a
# change to the game's numbers can't make the shopper misread prices silently. test.py checks it against fmt().
PRICE = r"""(t)=>{const m=t.match(/\$([0-9.]+)(e\d+|[A-Za-z]+)?/);if(!m)return null;let lg=Math.log10(parseFloat(m[1]));const x=m[2]||'';
  if(/^e\d+$/.test(x))return lg+ +x.slice(1);const i=window.SUF.indexOf(x);if(i<0)throw new Error('unknown price suffix '+x+' in '+t);return lg+3*i;}"""
MONEY = "(()=>{const c=__g().s.c;return typeof c==='number'?Math.log10(c):c.log10()})()"  # log10 of the money
async def shop():
    bought=[]
    rooms=await pg.evaluate("()=>visibleRooms().map(v=>[v.id,v.site])")
    for rid,site in rooms:
        await pg.evaluate(f"()=>{{const id='{rid}';{'openSite(id)' if site else 'openRoom(id)'}}}"); await pg.wait_for_timeout(100)
        btns=await pg.evaluate("()=>{const price="+PRICE+";return [...document.querySelectorAll('#sheet button')].map((b,i)=>{b.dataset.pt=i;return b}).filter(b=>!b.disabled&&!b.classList.contains('x')&&!/Reset|notes|Stats|How it works|bench|crawler/i.test(b.textContent)).map(b=>{const t=b.innerText.replace(/\\n/g,' ');return {i:b.dataset.pt,t:t.slice(0,50),cost:price(t)}})}")
        money=await pg.evaluate("()=>{window.__m0=__g().s.c;window.__sh0=document.getElementById('sheet').innerText;return "+MONEY+"}")
        aff=[b for b in btns if b['cost'] is not None and b['cost']<=money]
        if aff:
            b=min(aff,key=lambda b:b['cost'])
            await pg.click(f"#sheet button[data-pt='{b['i']}']"); await pg.wait_for_timeout(120)
            # bought if the money fell, or (late on, when a price is lost in the money's precision) the sheet changed
            if await pg.evaluate("()=>{const c=__g().s.c;return (typeof c==='number'?c<window.__m0:c.lt(window.__m0))||document.getElementById('sheet').innerText!==window.__sh0}"): bought.append(f"{rid}: {b['t']}")
        await pg.evaluate("()=>closeSheet()"); await pg.wait_for_timeout(60)
    return bought
async def status():
    return await pg.evaluate("""()=>{const g=__g(),s=g.s,G=g.derive(s);return `t=${(s.t/60).toFixed(1)}m $${fmt(s.c)} inc ${fmt(G.income)} T ${fmt(G.T)} built ${built(s).length} auto ${s.st.map(x=>x.auto).join('')} racks ${s.racks} gens ${s.gens} chill ${s.chillers} data ${fmt(s.data)}/${fmt(G.dCap)} dIn ${fmt(G.dSupply)} dNeed ${fmt(G.dNeed)} E ${fmt(G.eDemand)}/${fmt(G.eSupply)} W ${fmt(G.wDemand)}/${fmt(G.wSupply)} judged ${(G.share*100|0)}% cr ${G.computeRatio.toFixed(2)} lic ${s.licenses} cur ${s.curators} rooms ${Object.keys(s.rooms).join(',')}`}""")
async def toasts():
    return await pg.evaluate("()=>[...document.querySelectorAll('.toast')].map(x=>x.innerText)")
globals().update(play=play,shop=shop,status=status,toasts=toasts)
