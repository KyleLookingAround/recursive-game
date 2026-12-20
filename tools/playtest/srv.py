# Live playtest browser. Keeps ONE phone-size page open and runs Python snippets sent by run.sh,
# so you can play over many steps without reloading (a reload would save over test saves).
#   npm run build; python3 tools/playtest/srv.py [path/to/page.html] &     then     tools/playtest/run.sh <<'PY' ... PY
# The page defaults to the Vite build (dist/index.html); window.__test is set so it exposes __g() and its test functions.
# Snippets run inside an async function with `pg` (the page), `ctx`, `json` and `asyncio` available.
import asyncio, os, glob, traceback, io, contextlib, json, sys
HERE=os.path.dirname(os.path.abspath(__file__)); CMD=os.path.join(HERE,'cmd')
PAGE=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else os.path.join(HERE,'..','..','dist','index.html')
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(**({'executable_path':CHROME} if os.path.exists(CHROME) else {}),args=['--no-sandbox'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)
        await ctx.add_init_script('window.__test=true')
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file://'+PAGE); await pg.wait_for_timeout(1500)
        os.makedirs(CMD,exist_ok=True)
        g={'pg':pg,'errs':errs,'asyncio':asyncio,'json':json,'ctx':ctx}; g['G']=g
        while True:
            fs=sorted(glob.glob(os.path.join(CMD,'*.py')))
            for f in fs:
                code=open(f).read(); os.rename(f,f+'.run'); buf=io.StringIO()
                try:
                    with contextlib.redirect_stdout(buf):
                        exec('async def __c():\n'+'\n'.join('    '+l for l in code.split('\n')),g)
                        await g['__c']()
                except Exception: buf.write(traceback.format_exc())
                if errs: buf.write('\nPAGE ERRORS: '+str(errs)); errs.clear()
                open(f[:-3]+'.out','w').write(buf.getvalue()); os.remove(f+'.run')
            await asyncio.sleep(0.2)
asyncio.run(main())
