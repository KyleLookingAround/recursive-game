"""How soon the first room improves itself for a player who does only what the screen points to, and what the advice costs them.
Walks a new game on today's map (the "next:" line) or the river (the orange tag, a plot's price, the badge, a trouble's slip), with a pause before each
tap as a person has, and writes down every moment the advice went from a buy that could be paid for to "save for". switches.mts then plays each of
those on from that very state, with the buy and without it.

  npm run build && python3 tools/playtest/nextstep.py --maps today,river --sizes 390,360 --pauses 0,2.5 --seeds 5
  --dist DIR --name trial-   another build, for a trial of the advice
  node tools/playtest/switches.mts 10          (the ten first of each walk; no number: the counts alone)

The walks are the ones tests/ui_check.py uses (next_step, next_tag). On the river taps are two numbers: buys and the badge, and every tap there is (to open, to buy, to close).
Output: tests/out/nextstep/ (a line a walk in walks.txt, the switches in *.json).
"""
import argparse, asyncio, json, os, sys
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path[:0] = [R + '/tools', R + '/tests']
import golden
OUT = R + '/tests/out/nextstep/'
SRC = open(R + '/tests/ui_check.py').read()


def cut(name):
    i = SRC.index('    ' + name + ' = """') + len('    ' + name + ' = """'); return SRC[i:SRC.index('"""', i)].replace('\\\\', '\\')


def swap(t, a, b):
    assert t.count(a) == 1, f'the walk in tests/ui_check.py has changed: {a!r} is there {t.count(a)} times'; return t.replace(a, b)


MONEY = "{const m=s.t/60;for(const q of [5,6,10,20,30,40,60])if(m>=q&&!(window.__m||={})[q])window.__m[q]=[Math.round(s.c.toNumber()),Math.round(__g().derive(s).income.toNumber()),TAPS,n?.long]}"
SWITCH = "{const w=__next();if(n&&n.rich&&w&&w.long!==n.long&&w.long.startsWith('save for'))(window.__sw||=[]).push({t:s.t,was:n.long,btn:n.btn,at:n.at,purse:s.c.toNumber(),now:w.long,nbtn:w.btn,nat:w.at,s:JSON.stringify(s)})}"


def walk(where):
    look, tick = MONEY.replace('TAPS', 'taps' if where == 'today' else 'W.taps,W.all'), '__adv(10);'
    if where == 'today': w = swap(cut('FOLLOW'), "__step(n.rich?Math.max(16,wait):16,1000/60);\n", f"{look}__step(n.rich?Math.max(16,wait):16,1000/60);{SWITCH}\n")
    else: w = swap(swap(cut('WALK'), "tag.click();__step(3,", f"{look}{SWITCH}tag.click();__step(3,"), "W.at=s.t+4;E.click();", f"{look}{SWITCH}W.at=s.t+4;E.click();")
    return swap(w, tick, look + tick)


async def main():
    from playwright.async_api import async_playwright
    a = argparse.ArgumentParser(); a.add_argument('--maps', default='today,river'); a.add_argument('--sizes', default='390'); a.add_argument('--pauses', default='0,2.5'); a.add_argument('--seeds', type=int, default=5); a.add_argument('--dist', default=R + '/dist'); a.add_argument('--name', default=''); a.add_argument('--at-once', type=int, default=4); o = a.parse_args()
    os.makedirs(OUT, exist_ok=True); gate = asyncio.Semaphore(o.at_once); log = open(OUT + 'walks.txt', 'a')
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files', '--font-render-hinting=none'], executable_path=golden.CHROME)

        async def one(where, size, pause, seed):
            async with gate:
                ctx = await b.new_context(viewport={'width': size, 'height': 844 if size >= 390 else 640}, device_scale_factor=2, has_touch=True, is_mobile=True, timezone_id='UTC', locale='en-GB')
                await ctx.add_init_script(golden.CLOCK % {'seed': seed, 't0': golden.ms(golden.NOON), 'save': ''}); p = await ctx.new_page(); await p.goto('file://' + o.dist + '/index.html' + ('' if where == 'river' else '?today'))
                await p.evaluate("()=>document.fonts.ready"); await golden.ready(p)
                await p.evaluate("()=>{__step(2,1000/60);[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Start').click();__step(20,1000/60);const b=document.getElementById('bench');if(!b.classList.contains('hid'))document.getElementById('bhd').click()}")
                w, taps = walk(where), 0
                for _ in range(400):
                    r = await p.evaluate(w, [7200, round(pause * 60)]); taps = [r['taps'], r['all']] if where == 'river' else taps + r['taps']
                    if where == 'today' or r['loop'] or r['done']: break
                t = await p.evaluate("()=>__g().s.t/60"); name = f'{o.name}{where}-{size}-{pause:g}-{seed}'
                json.dump(await p.evaluate("()=>window.__sw||[]"), open(OUT + name + '.json', 'w'))
                open(OUT + name + '.end', 'w').write(await p.evaluate("()=>JSON.stringify(__g().s)"))
                line = json.dumps({'build': o.name, 'map': where, 'wide': size, 'pause': pause, 'seed': seed, 'minutes': round(t, 1), 'taps': taps, 'purse, income a second, taps by then and what is named, at': await p.evaluate("()=>window.__m||{}"), 'faults': r['bad'][:3]})
                print(line, flush=True); log.write(line + '\n'); log.flush(); await ctx.close()
        await asyncio.gather(*(one(w, int(z), float(q), s) for s in range(1, o.seeds + 1) for w in o.maps.split(',') for z in o.sizes.split(',') for q in o.pauses.split(','))); await b.close()
asyncio.run(main())
