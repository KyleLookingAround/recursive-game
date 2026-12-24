#!/usr/bin/env python3
"""Photographs the panels' design (docs/design/PANELS.md) at 390 by 844, two pixels to a point, and the twenty mazes that try its raised walls.

  CHROME=$(tools/chrome.sh | tail -1) python3 tools/art/ui/shoot.py [first home ...] [--out docs/ideas/ui]

It also says what a machine can see wrong: words cut off or over the edge, type under 11 px, a [data-tap] smaller than 44 px or lying over another."""
import asyncio, io, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '../../..')
a = sys.argv[1:]; OUT = a[a.index('--out') + 1] if '--out' in a else os.path.join(ROOT, 'docs/ideas/ui')
VIEWS = ('first', 'home', 'late', 'tag', 'tag-next', 'plot', 'room', 'grading', 'bench'); some = [v for v in VIEWS if v in a] or VIEWS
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
        for v in some:
            await pg.goto('file://' + os.path.join(HERE, 'place.html') + '?view=' + v); await pg.evaluate('()=>document.fonts.ready'); await pg.wait_for_timeout(150)
            im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); f = os.path.join(OUT, f'place-{v}.jpg'); q = 88
            while True:
                im.save(f, quality=q, optimize=True, progressive=True)
                if os.path.getsize(f) < 245_000: break
                q -= 3
            print(os.path.relpath(f, ROOT), os.path.getsize(f) // 1024, 'KB, quality', q, *['\n   ' + x for x in await pg.evaluate(LOOK)])
        await pg.set_viewport_size({'width': 3480, 'height': 1500}); await pg.goto('file://' + os.path.join(HERE, 'walls.html')); await pg.wait_for_timeout(300)
        im = Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'); im.resize((1740, im.height // 4), Image.LANCZOS).save(os.path.join(OUT, 'walls.jpg'), quality=68, optimize=True, progressive=True)
        await b.close()
    # the design on one sheet
    w, h, g = 254, 550, 10; O = Image.new('RGB', (5 * (w + g) + g, 2 * (h + g) + g), '#3a3d44')
    for k, v in enumerate(VIEWS): O.paste(Image.open(os.path.join(OUT, f'place-{v}.jpg')).resize((w, h), Image.LANCZOS), (g + k % 5 * (w + g), g + k // 5 * (h + g)))
    O.save(os.path.join(OUT, 'all.jpg'), quality=66, optimize=True, progressive=True)
asyncio.run(main())
