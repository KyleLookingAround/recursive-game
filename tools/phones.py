"""Plays the river from a new game on three phones at once (360 by 640 at 3x, 390 by 844 at 2x, 430 by 932 at 3x), as a player who takes
the orange tag, a plot that can be paid, the round's button, the badge at the edge and the slips, in that order. At a dozen moments and at
every new sheet it lists what is cut off, too small to hit or covered, and it counts prices and tags that were due and not shown.

  npm run build && python3 tools/phones.py 60        to minute 60, about three minutes (--swap: 2x, 3x and 2x); pictures and lists in tests/out/phones/
"""
import asyncio, json, os, sys, time
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path[:0]=[R+'/tools',R+'/tests']
import golden
S=R+'/tests/out/phones/'; os.makedirs(S,exist_ok=True)
AUDIT="""()=>{const W=innerWidth,H=innerHeight,o=[],B=[];const vis=e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return c.visibility!=='hidden'&&c.display!=='none'&&+c.opacity>.05&&r.width>1&&r.height>1&&e.offsetParent!==null||c.position==='fixed'&&c.display!=='none'&&r.width>1};
const nm=e=>(e.id||e.className||e.tagName)+' "'+(e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,34)+'"',inSheet=e=>!!e.closest('#sheet');
const modal=document.getElementById('modal').classList.contains('show');
for(const e of document.querySelectorAll('button,.tap,[role=button],#track')){if(!vis(e)||modal&&!e.closest('#modal'))continue;const r=e.getBoundingClientRect(),pb=getComputedStyle(e,':before'),grow=pb.content!=='none'&&pb.position==='absolute'?Math.max(0,-parseFloat(pb.top)||0)+Math.max(0,-parseFloat(pb.bottom)||0):0;const h=r.height+grow;
 const sh=e.closest('#sheet'),sr=sh&&sh.getBoundingClientRect();if(sh&&(r.top>sr.bottom-4||r.bottom<sr.top))continue;
 if(r.left<-1||r.right>W+1||r.top<-1||(r.bottom>H+1&&!sh))o.push('CUT '+nm(e)+' at '+[r.left,r.top,r.right,r.bottom].map(Math.round));
 if(h<36||r.width<30)o.push('SMALL '+nm(e)+' '+Math.round(r.width)+'x'+Math.round(h));
 const x=Math.min(W-1,Math.max(0,r.left+r.width/2)),y=Math.min(H-1,Math.max(0,r.top+r.height/2)),t=document.elementFromPoint(x,y);if(t&&t!==e&&!e.contains(t)&&!t.contains(e)&&getComputedStyle(e).pointerEvents!=='none')o.push('COVERED '+nm(e)+' by '+nm(t));}
for(const e of document.querySelectorAll('body *')){if(e.children.length||!e.textContent.trim()||!vis(e)||modal&&!e.closest('#modal'))continue;const r=e.getBoundingClientRect(),c=getComputedStyle(e);if(e.scrollWidth>e.clientWidth+1&&c.overflow!=='visible'&&e.clientWidth>0)o.push('TEXT CUT '+nm(e)+' '+e.scrollWidth+' in '+e.clientWidth);if(r.right>W+1||r.left<-1)o.push('TEXT OFF '+nm(e)+' '+Math.round(r.left)+'..'+Math.round(r.right));if(parseFloat(c.fontSize)<10.5)o.push('TINY TEXT '+nm(e)+' '+c.fontSize);}
return [...new Set(o)]}"""
MISSING="""()=>{const o=[],c=__g().cam,L=document.getElementById('lab').getBoundingClientRect(),f=__free,g=__g();if(document.getElementById('modal').classList.contains('show')||g.ui.open)return o;const half=id=>{const r=__lay[id],x=(r.x*22-c.x)*c.s,y=(r.y*22-c.y)*c.s,w=r.w*22*c.s,h=r.h*22*c.s;return Math.max(0,Math.min(x+w,innerWidth)-Math.max(x,0))*Math.max(0,Math.min(y+h,f.bottom)-Math.max(y,f.top))>=.5*w*h};
const on=__boards().on;for(const v of visibleRooms())if(v.site&&half(v.id)&&!on.some(b=>b.id===v.id&&b.site))o.push('price of '+v.id);const T=__dock().tag;if(T&&!__dock().open&&half(T.id)&&!on.some(b=>b.id===T.id&&!b.site&&b.text===T.text))o.push('tag at '+T.id);return o}"""
async def run(b,name,w,h,dpr,upto):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=dpr,has_touch=True,is_mobile=True,timezone_id='UTC',locale='en-GB')
    await ctx.add_init_script(golden.CLOCK%{'seed':golden.SEED,'t0':golden.ms(golden.NOON),'save':''}); p=await ctx.new_page(); er=[]; golden.watch_errors(p,er); found={}; shots=[]; log=[]
    await p.goto('file://'+os.environ.get('DIST',R+'/dist')+'/index.html?river'); await p.evaluate("()=>document.fonts.ready"); await golden.ready(p); await p.evaluate("()=>__step(2,1000/60)")
    async def mark(k,pic=True):
        t=await p.evaluate("()=>__g().s.t/60")
        for q in await p.evaluate(AUDIT): found.setdefault(q,f'{k} {t:.0f}m')
        if pic: await p.screenshot(path=f'{S}{name}-{k}.png'); shots.append(k)
    await mark('intro'); await p.evaluate("()=>[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start').click()"); await p.evaluate("()=>__step(60,1000/60)")
    marks=[1,3,6,9,12,16,20,25,30,40,50,60]; seen=set(); miss={}
    async def once(k):
        if k not in seen: seen.add(k); await mark(k)
    async def click(sel):
        ok=await p.evaluate("(s)=>{const e=[...document.querySelectorAll(s)].find(e=>getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>1);if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}",sel)
        if not ok: return False
        await p.touchscreen.tap(*ok); await p.evaluate("()=>__step(26,1000/60)"); return True
    T0=time.time()
    while time.time()-T0<520:
        st=await p.evaluate("""()=>{const g=__g(),r=g.round,m=document.getElementById('modal').classList.contains('show');return {t:g.s.t/60,modal:m,story:m&&__sheetOf()===null,ev:!!document.querySelector('#evc.show button'),open:g.ui.open,cards:r&&!r.done?r.items.slice(r.i).map(x=>x.hack):null,mode:r&&r.mode,ready:/ready|exam/.test(document.getElementById('revBtn').textContent),rounds:g.s.rounds,ot:(()=>{const e=document.querySelector('.otag');return e&&getComputedStyle(e).visibility!=='hidden'?!e.classList.contains('dark'):null})(),pt:[...document.querySelectorAll('.ptag.now')].some(e=>getComputedStyle(e).visibility!=='hidden'),dock:window.__dock&&__dock().open}}""")
        if st['t']>=upto: break
        for q in await p.evaluate(MISSING):
            miss[q]=miss.get(q,0)+1
            if miss[q]==1: await p.screenshot(path=f'{S}{name}-miss-{q.split()[-1]}.png')
        if marks and st['t']>=marks[0]:
            m=marks.pop(0)
            if st['open']: await click('#bclose'); 
            if st['dock']: await click('#dkX')
            await p.evaluate("()=>{if(document.getElementById('modal').classList.contains('show')&&__sheetOf()!==null)closeSheet();__step(90,1000/60)}"); await mark(f'{m:02d}-home')
            if m in (12,30,60):
                await p.evaluate("()=>{openRoom('s0');__step(40,1000/60)}"); await mark(f'{m:02d}-room'); await p.evaluate("()=>{closeSheet();openRoom('servers');__step(40,1000/60)}"); await mark(f'{m:02d}-servers'); await p.evaluate("()=>{closeSheet();__step(40,1000/60)}"); await click('#zFit'); await p.evaluate("()=>__step(90,1000/60)"); await mark(f'{m:02d}-far'); await click('#zFit'); await p.evaluate("()=>__step(60,1000/60)"); await click('#track'); await mark(f'{m:02d}-road'); await p.evaluate("()=>{closeSheet();__step(20,1000/60)}")
            continue
        if st['ev']: await once('event'); await click('#evc.show button'); continue
        if st['story']:
            await mark('story%d'%len([s for s in shots if s.startswith('story')])); 
            if not await click('#mOk'): await p.evaluate("()=>closeSheet()")
            continue
        if st['modal']: await p.evaluate("()=>{closeSheet();__step(20,1000/60)}"); continue
        if st['cards'] and st['open']:
            await once('bench-'+str(st['mode'])+('-late' if st['t']>25 else '')); 
            if not await click('#bHack' if st['cards'][0] else '#bReal'): await p.evaluate("()=>__step(40,1000/60)")
            await once('bench-said'); await p.evaluate("()=>__step(40,1000/60)"); continue
        if not st['open'] and st['ready'] and not st['dock']:
            if await click('#revBtn'): await p.evaluate("()=>__step(40,1000/60)"); continue
        if st['open'] and not st['cards'] : await click('#bclose')
        if st['dock']:
            d=await p.evaluate("()=>[!document.getElementById('dkB').classList.contains('dark'),document.getElementById('dkN').textContent]")
            await once('dock')
            if d[0]:
                log.append((round(st['t'],1),d[1])); k='dock '+d[1][:18]
                if len(seen)<26: seen.add(k); [found.setdefault(q,f'{k} {st["t"]:.0f}m') for q in await p.evaluate(AUDIT)]
                await click('#dkB'); continue
            await click('#dkX')
        elif st['ot']: await click('.otag'); continue
        elif await p.evaluate("()=>{const e=document.querySelector('.esign');return !!e&&getComputedStyle(e).visibility==='visible'}"):
            log.append((round(st['t'],1),'sign '+await p.evaluate("()=>document.querySelector('.esign').textContent.replace('\\n',' ')"))); await once('sign'); await click('.esign'); await p.evaluate("()=>__step(40,1000/60)"); await once('after-sign'); continue
        elif st['pt']:
            await click('.ptag.now'); await once('site'); 
            if not await click('#siteBtn'): await p.evaluate("()=>closeSheet()")
            log.append((round(st['t'],1),'plot')); await p.evaluate("()=>{closeSheet();__step(120,1000/60)}"); await once('going-up'); continue
        elif await p.evaluate("()=>{const e=document.getElementById('edge');return !e.classList.contains('hid')&&!e.classList.contains('calm')&&getComputedStyle(e).opacity>.3&&__g().s.t>(window.__et||0)}"):
            await p.evaluate("()=>{window.__et=__g().s.t+12}"); log.append((round(st['t'],1),'badge '+await p.evaluate("()=>document.getElementById('edge').textContent"))); await click('#edge'); await p.evaluate("()=>__step(60,1000/60)"); await once('after-badge')
            if await p.evaluate("()=>{const w=__g().s.shed;return !!w&&w.at==null&&__g().s.c.gte(w.price)&&/^@/.test(__edge()||'@')&&__g().cam.user===1}"): # the workshop's plot, which has no page element: a tap on its outline, then its sheet's button, and home again
                await p.evaluate("()=>{__tapWorks('shed');__step(30,1000/60)}"); log.append((round(st['t'],1),'plot' if await click('#wkB') else 'workshop not bought')); await p.evaluate("()=>__step(600,1000/60)")
            if await p.evaluate("()=>__g().cam.user===1"): await click('#zFit'); await p.evaluate("()=>__step(60,1000/60)")
            continue
        elif await p.evaluate("()=>{const e=document.querySelector('.edgeslip');return !!e&&getComputedStyle(e).visibility!=='hidden'&&__g().s.t>(window.__es||0)}"):
            await p.evaluate("()=>{window.__es=__g().s.t+40}"); log.append((round(st['t'],1),'slip '+await p.evaluate("()=>document.querySelector('.edgeslip').textContent"))); await click('.edgeslip'); await p.evaluate("()=>__step(40,1000/60)"); await once('after-slip')
            if await click('#sheet .up:not([disabled]):not(.no), #sheet .btn:not([disabled]):not(.x)'): log.append((round(st['t'],1),'bought in the sheet'))
            await p.evaluate("()=>{closeSheet();__step(30,1000/60)}"); continue
        await p.evaluate("()=>__step(24,250)")
    print(f'== {name} {w}x{h}@{dpr}: reached minute {st["t"]:.1f}, {st["rounds"]} rounds, {len(log)} steps of which {sum(str(x[1]).startswith('badge') for x in log)} by the badge and {sum(str(x[1]).startswith('slip') for x in log)} by a slip, errors {er[:3]}')
    print('   due and not shown:',miss); [print('  ',v,'|',k) for k,v in found.items() if not (k.startswith('COVERED') and (' by dk' in k or ' by ev' in k)) and 'SMALL brand' not in k]; json.dump({'found':found,'log':log,'shots':shots},open(f'{S}{name}.json','w'),indent=0); await ctx.close()
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=['--no-sandbox','--allow-file-access-from-files'],executable_path=golden.CHROME); up=float(sys.argv[1]) if len(sys.argv)>1 else 60
        await asyncio.gather(*(run(b,n,w,h,5-d if '--swap' in sys.argv else d,up) for n,w,h,d in (('small',360,640,3),('mid',390,844,2),('large',430,932,3)))); await b.close()
asyncio.run(main())
