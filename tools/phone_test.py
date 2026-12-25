#!/usr/bin/env python3
"""One page that times the river by day and by night on a real phone.

Usage:  python3 tools/phone_test.py out.html                    after `npm run build`: one file, everything in it
        python3 tools/phone_test.py out.html --run              also play it here, headless, from the button to the result, and print what it found
        python3 tools/phone_test.py out.html --shots DIR        also keep a picture of every state it can be in, at 360 and at 390 wide

The page opens with one button, "Start", and then wants nothing more. It first counts the screen's own ticks with nothing drawn; if the
phone or the frame the page is shown in holds it back, it says so and gives no number. Then it holds the built game twice, each in a frame
of its own, with a lab of minute 12 and one of minute 240, and shows them by turns, lying still and moving, at noon and at one at night
(the hour the light is drawn for: the people are the same), each case twice, in opposite orders, a set time each: about a minute in all.
At the end three plain lines, and one line with every figure, to copy.

A frame is late when it took more than one and a half of the screen's ticks. A save is kept in memory: the browser's own storage is never
read or written, so a player's save is safe, and nothing is sent anywhere.

The line to copy: the screen, its ticks a second, then for each case (minute, day or night, still or moving) late/all frames, the mean
time from frame to frame and the mean time inside the page's own code, in ms. Go by the first two: a night's blends make the browser paint
in the middle of the code, so its own time reads high for the same frame.

Covers: src/study/** (what the 3D look costs on a phone), src/river/** (the river's night)
"""
import argparse, asyncio, base64, glob, json, os, subprocess, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MINS = (12, 240)

# In front of the game, inside each frame: storage set aside, the river asked for, the hour its light is drawn for, and the time spent in the page's own code.
INNER = r"""<script>
(() => { 'use strict';
const mem = { 'recursive-v5': SAVE, 'recursive-v5-t': String(Date.now()) };
const fake = { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear() {}, key: () => null, get length() { return Object.keys(mem).length; } };
let safe = false; try { Object.defineProperty(window, 'localStorage', { configurable: true, get: () => fake }); safe = window.localStorage === fake; } catch (e) {}
if (!safe) { window.__unsafe = true; throw new Error('storage not set aside'); }
window.__q = 'river';
const raf = window.requestAnimationFrame.bind(window), now = () => performance.now(); let code = 0;
window.requestAnimationFrame = f => raf(t => { const a = now(); try { f(t); } finally { code += now() - a; } });
window.__speed = { frame: () => new Promise(r => raf(r)), took: () => { const c = code; code = 0; return c; }, hour: h => { window.__hour = h; } };
})();
</script>
"""

OUTER = r"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Recursive: how fast is the night?</title>
<style>
html,body{margin:0;height:100%;background:#0b0b0d;color:#e9e7e2;font:17px/1.45 system-ui,-apple-system,sans-serif;overflow:hidden}
iframe{position:fixed;inset:0;width:100%;height:100%;border:0;visibility:hidden}
#veil{position:fixed;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box}
#veil.run{align-items:flex-end;padding:12px}
#box{box-sizing:border-box;width:100%;max-width:420px;max-height:100%;overflow:auto;background:rgba(18,19,22,.97);border:1px solid #3a3b40;border-radius:14px;padding:20px}
.run #box{padding:12px 16px}
h1{font-size:21px;line-height:1.25;margin:0 0 8px}p{margin:0 0 12px;color:#c4c1ba}
button{display:block;width:100%;min-height:52px;margin-top:14px;border:0;border-radius:10px;background:#ed731f;color:#111;font:700 18px system-ui,-apple-system,sans-serif}
button.quiet{background:#26272b;color:#e9e7e2;font-weight:600;font-size:16px;min-height:46px;margin-top:10px}
.line{font-size:20px;font-weight:700;line-height:1.3;margin:0 0 8px;color:#fff}
#bar{height:6px;background:#2d2e33;border-radius:3px;margin-top:8px}#bar i{display:block;height:100%;width:0;background:#ed731f;border-radius:3px}
#copy{box-sizing:border-box;width:100%;height:156px;margin-top:8px;padding:10px;background:#0b0b0d;color:#c4c1ba;border:1px solid #3a3b40;border-radius:8px;font:12px/1.5 ui-monospace,Menlo,monospace;resize:none}
</style></head><body>
<div id="veil"><div id="box"></div></div>
<script type="text/plain" id="game">GAME</script>
<script>
(() => { 'use strict';
const SAVES = SAVEJSON, INNER = INNERJSON, page = document.getElementById('game').textContent.replace(/<\\\/script/g, '</' + 'script');
const MINS = Object.keys(SAVES), F = {}, veil = document.getElementById('veil'), box = document.getElementById('box'), framed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const WARM = 800, TIMED = 2400, HOURS = { day: 12, night: 1 }, WAYS = ['still', 'moving'], CASES = MINS.flatMap(m => Object.keys(HOURS).flatMap(h => WAYS.map(w => [m, h, w])));
const at = (v, q) => v.length ? v.slice().sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))] : 0, mean = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0, tick = () => new Promise(r => requestAnimationFrame(r)), wait = ms => new Promise(r => setTimeout(r, ms));
class Stop extends Error {} let gone = false; document.addEventListener('visibilitychange', () => { if (document.hidden) gone = true; });
const whole = () => { if (gone || document.hidden) throw new Stop('away'); };
const say = (h, cls) => { veil.className = cls || ''; box.innerHTML = h; };

/** The screen's own tick with nothing drawn, ms; 0 if hardly any came. */
async function bare() { const g = []; let last = 0, run = true; (async () => { while (run) { const t = await tick(); if (last) g.push(t - last); last = t; } })(); await wait(1400); run = false; return g.length < 20 ? 0 : at(g.slice(5), .5); }
async function load(m) { const f = document.createElement('iframe'), i = page.indexOf('<script'); f.srcdoc = page.slice(0, i) + INNER.replace('SAVE', () => JSON.stringify(SAVES[m])) + page.slice(i); document.body.append(f); F[m] = f; f.style.visibility = 'visible';
  for (const t0 = performance.now(); ;) { await wait(100); whole(); const w = f.contentWindow; try { void (w && w.__speed); } catch (e) { throw new Stop('sealed'); } if (w && w.__unsafe) throw new Stop('storage'); if (w && w.__speed && w.__phone && w.__phone.ready()) break; if (performance.now() - t0 > 25000) throw new Stop('start'); }
  const w = f.contentWindow, c = w.__phone.cam; w.__speed.hour(12); for (const t0 = performance.now(); performance.now() - t0 < 1500;) await w.__speed.frame(); whole(); f.home = { s: c.s, x: c.x, y: c.y }; }
const show = m => { for (const k in F) F[k].style.display = k === m ? 'block' : 'none'; }; // the one that is not shown is not drawn: a frame out of sight gets no ticks

async function time(tk, left) { const T = CASES.map(() => ({ gap: [], code: [] })), order = [...CASES.keys(), ...[...CASES.keys()].reverse()];
  for (let n = 0; n < order.length; n++) { const [m, h, way] = CASES[order[n]], t = T[order[n]], w = F[m].contentWindow, S = w.__speed, c = w.__phone.cam, o = F[m].home; show(m); S.hour(HOURS[h]); left(n, order.length); let last = 0, i = 0;
    for (const t0 = performance.now(); ;) { const past = performance.now() - t0; if (past > WARM + TIMED) break; i++; c.user = 1; c.ts = c.s = o.s; c.ux = c.x = o.x + (way === 'moving' ? 20 * Math.sin(past / 780) : 0); c.uy = c.y = o.y + (way === 'moving' ? 150 * Math.sin(past / 1000) : 0);
      const now = await S.frame(), took = S.took(); whole(); if (last && past > WARM) { t.gap.push(now - last); t.code.push(took); } last = now; } }
  return CASES.map((k, i) => ({ min: k[0], hour: k[1], way: k[2], late: T[i].gap.filter(g => g > tk * 1.5).length, all: T[i].gap.length, gap: mean(T[i].gap), code: mean(T[i].code) })); }

const words = (late, all, gap) => { const s = all ? late / all : 1; return s < .02 ? 'smooth' : s > .4 ? 'only ' + Math.round(1000 / gap) + ' pictures a second' : '1 frame in ' + Math.round(1 / s) + ' came late'; };
function result(R, tk) { const sum = h => { const L = R.filter(r => r.hour === h); const n = L.reduce((a, r) => a + r.all, 0); return [L.reduce((a, r) => a + r.late, 0), n, L.reduce((a, r) => a + r.gap * r.all, 0) / n]; }, slow = R.filter(r => r.late / r.all >= .02).sort((a, b) => b.gap - a.gap), worst = slow[0], calm = !worst;
  const lines = ['Day: ' + words(...sum('day')), 'Night: ' + words(...sum('night')), calm ? 'Nothing was slow, not even a big lab at night' : 'Slowest: minute ' + worst.min + ', ' + worst.hour + ', ' + worst.way + ': ' + words(worst.late, worst.all, worst.gap)];
  const text = innerWidth + 'x' + innerHeight + '@' + +devicePixelRatio.toFixed(2) + ' ' + Math.round(1000 / tk) + 'Hz' + (framed ? ' framed' : '') + ' | ' + R.map(r => r.min + r.hour[0] + r.way[0] + ' ' + r.late + '/' + r.all + ' ' + r.gap.toFixed(1) + ' ' + r.code.toFixed(1)).join(' | ');
  say(lines.map(l => '<div class="line">' + l + '</div>').join('') + '<p style="margin-top:14px">All the figures, to copy and send:</p><textarea id="copy" readonly></textarea><button id="cp">Copy</button><button id="go" class="quiet">Again</button>');
  const c = document.getElementById('copy'), b = document.getElementById('cp'); c.value = text; b.onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { c.focus(); c.select(); c.setSelectionRange(0, text.length); try { ok = document.execCommand('copy'); } catch (e2) {} } b.textContent = ok ? 'Copied' : 'Press and hold the figures to copy'; };
  document.getElementById('go').onclick = start; window.__result = { lines, text, tick: tk, cases: R }; }

const HELD = hz => framed ? ['Open this in your browser', 'Here the page is ' + (hz ? 'held to ' + hz + ' pictures a second' : 'not being drawn') + ', so the numbers would be wrong. Open the file in Safari or Chrome and tap Start there.']
  : ['Your phone is holding back', (hz ? 'It shows only ' + hz + ' pictures a second' : 'The page is not being drawn') + ', so the numbers would be wrong. Is the battery saver on? Switch it off and tap Start again.'];
const WHY = { sealed: ['Open this in your browser', 'Here the page is shown in a sealed frame, where it cannot time anything. Open the file in Safari or Chrome and tap Start there.'], away: ['It was interrupted', 'The page went out of sight, so the timing stopped. Tap Start and leave it open for a minute.'], storage: ['It stopped, to be safe', 'This browser would not let the test keep away from your saved game. Nothing was touched. Please try another browser.'], start: ['The game did not start', 'It took too long to open. Please close other pages and tap Start again.'] };
const ask = (h, p, b = 'Start') => { say('<h1>' + h + '</h1><p>' + p + '</p><button id="go">' + b + '</button>'); document.getElementById('go').onclick = start; };
async function start() { gone = false; for (const m in F) { F[m].remove(); delete F[m]; } window.__result = null; const t0 = performance.now(); let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch (e) {} // the screen stays on where the browser allows it
  const total = 1400 + MINS.length * 3000 + CASES.length * 2 * (WARM + TIMED); let done = 0, base = 0;
  say('<div><b id="s"></b><br><span style="color:#c4c1ba">Leave the phone alone.</span></div><div id="bar"><i></i></div>', 'run'); const left = ms => { const s = document.getElementById('s'), secs = Math.max(5, Math.ceil((total - ms) / 5000) * 5); if (s) { s.textContent = 'About ' + secs + ' seconds left'; box.querySelector('#bar i').style.width = Math.min(100, ms / total * 100) + '%'; } };
  try { left(0); const tk = await bare(); whole(); const hz = tk ? Math.round(1000 / tk) : 0; if (hz < 48) { window.__held = hz; ask(...HELD(hz)); return; }
    for (const m of MINS) { left(done = 1400 + MINS.indexOf(m) * 3000); show(''); await load(m); }
    base = 1400 + MINS.length * 3000; const R = await time(tk, (n, of) => left(base + n * (WARM + TIMED))); for (const m in F) { F[m].remove(); delete F[m]; } window.__took = performance.now() - t0; result(R, tk);
  } catch (e) { for (const m in F) { F[m].remove(); delete F[m]; } window.__stopped = e.message; ask(...(WHY[e.message] || ['It stopped', 'Something went wrong: ' + String(e.message).replace(/</g, '&lt;') + '. Please tap Start again.'])); }
  finally { try { if (lock) await lock.release(); } catch (e) {} } }
ask('How fast is the night?', 'This plays the river by day and by night and counts the pictures that come late. It takes about a minute, and you do nothing.<br><br>Nothing is sent, and your own game is not touched.');
})();
</script></body></html>
"""


def make(out):
    page = open(os.path.join(HERE, 'dist', 'index.html'), encoding='utf-8').read()
    for f in glob.glob(os.path.join(HERE, 'dist', '*.webp')):  # the pictures that come after the page go into it, so that one file is all there is
        n = os.path.basename(f); assert n in page, f'{n} is not named by the page'; page = page.replace(n, 'data:image/webp;base64,' + base64.b64encode(open(f, 'rb').read()).decode())
    saves = {}
    for m in MINS:
        s = json.loads(subprocess.run(['node', 'src/sim/state.ts', str(m), '--seed', '1'], cwd=HERE, capture_output=True, text=True, check=True).stdout)
        if isinstance(s.get('ui'), dict): s['ui']['open'] = False  # the bench closed: the map is what is timed
        saves[str(m)] = json.dumps(s)
    html = OUTER.replace('SAVEJSON', json.dumps(saves).replace('</', '<\\/'), 1).replace('INNERJSON', json.dumps(INNER).replace('</', '<\\/'), 1)
    i = html.index('GAME</script>'); open(out, 'w', encoding='utf-8').write(html[:i] + page.replace('</script', '<\\/script') + html[i + 4:])


SLOW = "(()=>{const f=requestAnimationFrame.bind(window);window.requestAnimationFrame=g=>f(()=>f(g))})()"  # a page held to every other tick
HIDE = "()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden}"


async def play(out, shots):
    """The page as the owner opens it: the button, the whole run and the result; with `shots`, every other state too, at both widths. Nothing may run off the side or need a scroll sideways, and every button is a finger high."""
    sys.path[:0] = [os.path.join(HERE, 'tools'), os.path.join(HERE, 'tests')]; import golden
    from playwright.async_api import async_playwright
    bad = []
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'], **({'executable_path': golden.CHROME} if os.path.exists(golden.CHROME) else {}))
        wrap = os.path.join(os.path.dirname(os.path.abspath(out)), 'framed.html')  # a page that shows this one in a frame, as an app may
        # (a sealed frame is a page of its own to the browser, and at 2 dots a px this one lays it out at half its size: a fault of the emulation, so that state is looked at at 1)
        async def page(size, init=None, framed=''):
            ctx = await b.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=1 if framed == 'allow-scripts' else 2, has_touch=True, is_mobile=True); p = await ctx.new_page(); er = []; p.on('pageerror', lambda e: er.append(str(e)[:300]))
            if init: await ctx.add_init_script(init)
            if framed:
                open(wrap, 'w').write(f'<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0"><iframe sandbox="{framed}" style="display:block;border:0;width:100vw;height:100vh" src="{os.path.basename(out)}"></iframe>')
                await p.goto('file://' + wrap); f = p.frames[1]; await f.wait_for_selector('#go'); os.remove(wrap)
            else: await p.goto('file://' + os.path.abspath(out)); f = p.main_frame
            return ctx, p, f, er
        async def look(p, f, name, size):
            q = await f.evaluate("()=>[document.documentElement.scrollWidth-innerWidth,[...document.querySelectorAll('button')].map(b=>b.getBoundingClientRect()).filter(r=>r.height<44||r.left<0||r.right>innerWidth||r.bottom>innerHeight).length,document.getElementById('box').scrollHeight-document.getElementById('box').clientHeight]")
            if any(v > 1 for v in (q[0], q[2])) or q[1]: bad.append(f'{name} at {size}: runs over by {q}')
            if shots: await p.screenshot(path=os.path.join(shots, f'{name}-{size[0]}.png'))
        for size in ((390, 844), (360, 640)) if shots else ((390, 844),):
            ctx, p, f, er = await page(size); await look(p, f, '1-open', size); await f.locator('#go').tap(); await p.wait_for_timeout(20000); await look(p, f, '2-running', size); await f.wait_for_function('() => window.__result || window.__stopped', timeout=300000)
            r = await f.evaluate('() => ({ ...(window.__result || {}), took: window.__took, stopped: window.__stopped, held: window.__held })'); await look(p, f, '3-result', size)
            cdp = await ctx.new_cdp_session(p); kept = (await cdp.send('DOMStorage.getDOMStorageItems', {'storageId': {'securityOrigin': 'file://', 'isLocalStorage': True}}))['entries']
            print(size, 'errors', er[:3], '· left in the browser\'s own storage:', kept, '· seconds:', round((r.get('took') or 0) / 1000)); print('  ', '\n   '.join(r.get('lines') or [f"stopped: {r['stopped']}"])); print('  ', r.get('text')); bad += er + (['something was written to the browser\'s storage'] if kept else []) + ([] if r.get('lines') else ['no result'])
            await f.locator('#cp').tap() if r.get('lines') else None; await p.wait_for_timeout(300); await look(p, f, '4-copied', size); await ctx.close()
            if not shots: continue
            for name, init, framed in (('5-framed-held', SLOW, 'allow-scripts allow-same-origin'), ('6-phone-held', SLOW, ''), ('8-framed-sealed', None, 'allow-scripts')):
                ctx, p, f, er = await page(size, init, framed); await f.locator('#go').tap(); await f.wait_for_function('() => window.__held !== undefined || window.__stopped', timeout=40000); await p.wait_for_timeout(200); await look(p, f, name, size)
                if (await f.evaluate('() => window.__held') == 30) != (init == SLOW): bad.append(f'{name}: it did not see that the page is held to 30')
                await ctx.close()
            ctx, p, f, er = await page(size); await f.locator('#go').tap(); await p.wait_for_timeout(9000); await f.evaluate(HIDE); await f.wait_for_function('() => window.__stopped', timeout=30000); await p.wait_for_timeout(200); await look(p, f, '7-interrupted', size); await ctx.close()
        await b.close()
    print('\n'.join(bad) if bad else 'the page: ok'); return not bad


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('--run', action='store_true'); a.add_argument('--shots', metavar='DIR'); o = a.parse_args()
    make(o.out); print(o.out, os.path.getsize(o.out) // 1024, 'KB')
    if o.shots: os.makedirs(o.shots, exist_ok=True)
    if (o.run or o.shots) and not asyncio.run(play(o.out, o.shots)): sys.exit(1)
