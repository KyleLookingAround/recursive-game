# Live playtest browser. Keeps ONE phone-size page open and runs Python snippets sent by run.sh,
# so you can play over many steps without reloading (a reload would save over test saves).
#   npm run build; tools/playtest/serve.sh [--resume] [path/to/page.html]     then     tools/playtest/run.sh <<'PY' ... PY
# serve.sh starts this detached from the shell (long sessions outlive a background-task time limit) and waits until
# the page is up; `npm run playtest` runs it in the foreground. The page defaults to the Vite build (dist/index.html);
# window.__test is set so it exposes __g() and its test functions.
# Every 10 s the game's own save is copied to cmd/last-save.json; --resume starts from it, so a stopped server comes
# back where it was (run.sh restarts a stopped server that way). cmd/srv.pid holds this process's id while it serves.
# Snippets run inside an async function with `pg` (the page), `ctx`, `json` and `asyncio` available.
import asyncio, os, glob, traceback, io, contextlib, json, sys, time, signal
HERE=os.path.dirname(os.path.abspath(__file__)); CMD=os.path.join(HERE,'cmd')
ARGS=[a for a in sys.argv[1:] if not a.startswith('--')]; RESUME='--resume' in sys.argv
PAGE=os.path.abspath(ARGS[0]) if ARGS else os.path.join(HERE,'..','..','dist','index.html')
CHROME=os.environ.get('CHROME','/usr/bin/google-chrome')
PID=os.path.join(CMD,'srv.pid'); LAST=os.path.join(CMD,'last-save.json'); KEY='recursive-v5'
from playwright.async_api import async_playwright
async def keep(pg):
    """Copy the game's save (written by the page every 5 s) to LAST, atomically."""
    try: raw=await pg.evaluate("k=>localStorage.getItem(k)",KEY)
    except Exception: return
    if raw:
        with open(LAST+'.tmp','w') as f: f.write(raw)
        os.replace(LAST+'.tmp',LAST)
async def main():
    os.makedirs(CMD,exist_ok=True)
    for f in glob.glob(os.path.join(CMD,'*.run')): os.remove(f)
    if not RESUME and os.path.exists(LAST): os.remove(LAST)  # a fresh start is a new session: nothing to resume  # a snippet cut off by a stopped server is not rerun
    async with async_playwright() as p:
        b=await p.chromium.launch(**({'executable_path':CHROME} if os.path.exists(CHROME) else {}),args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx=await b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True)
        await ctx.add_init_script('window.__test=true')
        if RESUME and os.path.exists(LAST):  # once per page session, before the game reads its save
            await ctx.add_init_script("if(!sessionStorage.getItem('resumed')){sessionStorage.setItem('resumed',1);"
                                      "localStorage.setItem('"+KEY+"',"+json.dumps(open(LAST).read())+");}")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file://'+PAGE); await pg.wait_for_timeout(1500)
        g={'pg':pg,'errs':errs,'asyncio':asyncio,'json':json,'ctx':ctx}; g['G']=g
        with open(PID,'w') as f: f.write(str(os.getpid()))  # ready: run.sh and serve.sh wait for this
        kept=time.time()
        asyncio.get_running_loop().add_signal_handler(signal.SIGTERM,asyncio.current_task().cancel)  # a stop keeps the save
        try:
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
                if time.time()-kept>10: kept=time.time(); await keep(pg)
                await asyncio.sleep(0.2)
        except asyncio.CancelledError: pass
        finally:
            await keep(pg)
            if os.path.exists(PID) and open(PID).read()==str(os.getpid()): os.remove(PID)
asyncio.run(main())
