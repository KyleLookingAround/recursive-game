#!/usr/bin/env python3
"""Photographs the three directions for the panels (docs/design/PANELS.md): home, one room, the bench, at 390 by 844, two pixels to a point.

  CHROME=$(tools/chrome.sh) python3 tools/art/ui/shoot.py [thumb desk place] [--out docs/ideas/ui]

It also says what a machine can see wrong: words cut off or over the edge, type under 11 px, a [data-tap] smaller than 44 px or lying over another."""
import asyncio, io, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '../../..')
a = sys.argv[1:]; OUT = a[a.index('--out') + 1] if '--out' in a else os.path.join(ROOT, 'docs/ideas/ui'); names = [x for x in a if x in ('thumb', 'desk', 'place')] or ['thumb', 'desk', 'place']
LOOK = """()=>{const bad=[],vis=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'},t=[];
for(const e of document.body.querySelectorAll('*')){if(!vis(e)||e.closest('svg'))continue;const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()),r=e.getBoundingClientRect(),c=getComputedStyle(e);
 if(own){if(parseFloat(c.fontSize)<11)bad.push('small '+c.fontSize+': '+e.textContent.trim().slice(0,30));if(e.scrollWidth>e.clientWidth+1&&c.display!=='inline')bad.push('cut: '+e.textContent.trim().slice(0,40));const g=document.createRange();g.selectNodeContents(e);const q=g.getBoundingClientRect();if(q.left<3||q.right>387||q.bottom>840)bad.push('edge: '+e.textContent.trim().slice(0,40)+' '+[q.left,q.right,q.bottom].map(Math.round))}
 if(e.dataset.tap!==undefined){if(r.width<43.5||r.height<43.5)bad.push('tap '+Math.round(r.width)+'x'+Math.round(r.height)+': '+(e.dataset.tap||e.textContent.trim().slice(0,30)));for(const [o,n] of t){const w=Math.min(o.right,r.right)-Math.max(o.left,r.left),h=Math.min(o.bottom,r.bottom)-Math.max(o.top,r.top);if(w>1&&h>1&&!n.contains(e))bad.push('taps overlap: '+n.textContent.trim().slice(0,20)+' / '+e.textContent.trim().slice(0,20))}t.push([r,e])}}
return bad}"""
async def main():
    from PIL import Image
    from playwright.async_api import async_playwright
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'], **({'executable_path': os.environ['CHROME']} if os.environ.get('CHROME') else {}))
        pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        pg.on('pageerror', lambda e: print('ERROR', e)); pg.on('requestfailed', lambda r: print('MISSING', r.url))
        for n in names:
            for v in ('home', 'sheet', 'bench'):
                await pg.goto('file://' + os.path.join(HERE, n + '.html') + '?view=' + v); await pg.evaluate('()=>document.fonts.ready'); await pg.wait_for_timeout(150)
                im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); f = os.path.join(OUT, f'{n}-{v}.jpg'); q = 88
                while True:
                    im.save(f, quality=q, optimize=True, progressive=True)
                    if os.path.getsize(f) < 245_000: break
                    q -= 3
                print(os.path.relpath(f, ROOT), os.path.getsize(f) // 1024, 'KB, quality', q, *['\n   ' + x for x in await pg.evaluate(LOOK)])
        await b.close()
    if len(names) < 3 or '--out' in a: return
    # all nine on one sheet, a direction to a row
    w, h, g = 270, 584, 10; O = Image.new('RGB', (3 * (w + g) + g, 3 * (h + g) + g), '#3a3d44')
    for y, n in enumerate(names):
        for x, v in enumerate(('home', 'sheet', 'bench')): O.paste(Image.open(os.path.join(OUT, f'{n}-{v}.jpg')).resize((w, h), Image.LANCZOS), (g + x * (w + g), g + y * (h + g)))
    O.save(os.path.join(OUT, 'all.jpg'), quality=64, optimize=True, progressive=True)
asyncio.run(main())
