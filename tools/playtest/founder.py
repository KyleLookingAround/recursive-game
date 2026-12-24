# What the founder adds to helpers.py for a long play at a phone's size (docs/founder/HANDOVER.md, part 4).
#   npm run build && nice -n 19 tools/playtest/serve.sh "$PWD/dist/index.html"
#   nice -n 19 tools/playtest/run.sh <<'PY'
#   exec(open('tools/playtest/founder.py').read(), globals())
#   await load(open('tests/out/founder/s55.json').read().strip()); await hr(12)
#   await bank(keep=True); await speed(5); print(await until(lambda z: z['m'] >= 60, 200))
#   await speed(1); await shut(); await shot('60')
#   PY
# Pictures go to tests/out/founder/ (git-ignored). Put several side by side with tools/playtest/strip.py.
exec(open('tools/playtest/helpers.py').read(), globals())
import os, time
OUT = 'tests/out/founder/'; os.makedirs(OUT, exist_ok=True)

async def hr(h):
    """Set the hour the page believes it is (21 for night), until it reloads."""
    await pg.evaluate("h=>{Date.prototype.getHours=function(){return h}}", h)

async def shot(name): await pg.screenshot(path=f'{OUT}{name}.png')

async def shut():
    """Put away an event card, a story sheet, a room's sheet and the bench: the plain home view. Never at an ending: it closes that too."""
    await pg.evaluate("()=>{const b=document.querySelector('#evc.show button');b&&b.click();const m=document.getElementById('mOk');m&&m.click();closeSheet()}")
    await pg.wait_for_timeout(500)
    if await pg.evaluate("()=>__g().ui.open"): await pg.evaluate("()=>document.getElementById('bhd').click()")
    await pg.wait_for_timeout(600)

async def look(x, y, scale, name, wait=2500):
    """Picture of the map with tile (x, y) in the middle. The view stays there: home() afterwards."""
    await pg.evaluate("([x,y,s])=>{const c=__g().cam,l=document.getElementById('lab').getBoundingClientRect();c.user=1;c.s=c.ts=s;c.x=c.ux=x*22-l.width/2/s;c.y=c.uy=y*22-l.height/2/s}", [x, y, scale])
    await pg.wait_for_timeout(wait); await shot(name)

async def home(): await pg.click('#zFit'); await pg.wait_for_timeout(1500)

async def q():
    """Where the game is: minute, speed, each room's automation step, and the workshop with who is walking (where the build has one)."""
    return await pg.evaluate("""()=>{const s=__g().s,w=window.__works&&__works(),d=s.shed;return {m:+(s.t/60).toFixed(2),speed:__g().speed,
      auto:s.st.filter(x=>x.built).map(x=>x.auto).join(''),
      shed:d?{price:String(d.price).slice(0,12),at:d.at==null?null:+(d.at/60).toFixed(1),made:d.made,line:d.line,wait:d.wait,sent:d.sent,on:d.on,hello:d.hello}:null,
      walk:w?w.walkers.map(q=>q.to+(q.back?'<':'')+' '+q.x.toFixed(0)+','+q.y.toFixed(0)):[]}}""")

async def words():
    """What the screen says, top to bottom."""
    return await pg.evaluate("()=>document.body.innerText.split('\\n').map(x=>x.trim()).filter(Boolean).slice(0,60).join(' | ')")

async def until(cond, secs, acc=.8, shopevery=30):
    """Play and shop until cond(q()) is true or `secs` real seconds have passed. Set the speed first."""
    t0 = time.time(); last = 0
    while time.time() - t0 < secs:
        z = await q()
        if cond(z): return z
        await play(4, acc, 1300)
        if shopevery and time.time() - last > shopevery:
            last = time.time()
            await shop(priority=True)
    return await q()
