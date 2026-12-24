"""Times a real pinch in its parts: the scale moves for half a second, both fingers stay down for a second, then they lift for three. Median and slowest 5% of each part, every page against the first; give the first page twice to see how far chance goes. A quiet machine only.

  python3 tools/pinch.py 60 today=old.html again=old.html "river=dist/index.html?river"
"""
import asyncio, sys, statistics as st
import os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path[:0] = [os.path.join(HERE, 'tools'), os.path.join(HERE, 'tests')]
import golden, frames
PAGES=dict(a.split('=',1) for a in sys.argv[2:]); MIN=sys.argv[1]
JS="""([n,from])=>{const t=[],c=__g().cam,L=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0].getContext('2d');const o=window.__home||={s:c.s,x:c.x,y:c.y};
for(let i=from;i<from+n;i++){const k=(i/270)|0,j=i%270,f=Math.min(1,j/30);c.user=1;c.ts=c.s=o.s*(1.2-.4*Math.cos(Math.PI*(k+f))+.013*(k%7)*f);c.ux=c.x=o.x;c.uy=c.y=o.y;if(window.__ptrs){if(j<90){__ptrs.set(91,[0,0]);__ptrs.set(92,[9,9])}else{__ptrs.delete(91);__ptrs.delete(92)}}
const r0=window.__river?__river().made:0,a=__realNow();__step(1,1000/60);L.getImageData(0,0,1,1);t.push([__realNow()-a,j<30?0:j<90?1:j<180?2:3,(window.__river?__river().made:0)-r0])}return t}"""
async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b=await pw.chromium.launch(args=['--no-sandbox','--allow-file-access-from-files'],executable_path=golden.CHROME); save=golden.sh('node','src/sim/state.ts',MIN,'--seed','1').strip(); P={}
        for n,q in PAGES.items(): P[n]=await frames.ready(b,os.path.abspath(q),save); await P[n].evaluate(JS,[270,0])
        T={n:[] for n in P}
        for k in range(1,31):
            for n in (list(P) if k%2 else list(P)[::-1]):
                for q in range(3): T[n]+=await P[n].evaluate(JS,[90,270*k+90*q])
        base=None
        for lab,ph in (('whole',(0,1,2,3)),('moving',(0,)),('held',(1,)),('lifted 1.5 s',(2,)),('after',(3,))):
            row=[]
            for n in P:
                y=sorted(v[0] for v in T[n] if v[1] in ph); m,p=st.median(y),y[int(.95*len(y))]
                if n==list(P)[0]: B=(m,p)
                row.append(f'{n} {m:.1f}/{p:.1f} ({m/B[0]-1:+.0%}/{p/B[1]-1:+.0%})')
            print(MIN,f'{lab:13s}','   '.join(row))
        print({n:sum(v[2] for v in T[n]) for n in P}); await b.close()
asyncio.run(main())
