#!/usr/bin/env python3
"""One page that times the 3D look against the flat one on a real phone.

Usage:  python3 tools/phone_test.py out.html [--mins 240]       after `npm run build`
        python3 tools/phone_test.py out.html --run              also run it here, headless, and print what it found
        python3 tools/phone_test.py out.html --run --shot r.png tap the button as a player would, and keep a picture of the result

The page holds the built game once and opens it twice, each in a frame of its own: the flat look and the 3D look, on the
same save made here. A save is kept in memory: the browser's own storage is never read or written, so a player's save is
safe, and nothing is sent anywhere. Its "speed test" button shows one frame at a time and moves its camera by itself:

  day rest, day pan, day zoom, night rest (the lab's clock set to one at night)

each look in turn, twice, in opposite orders, and then says in plain words how many frames came late in each look (a
frame is late when it took more than one and a half of the screen's ticks), with the page's own work per frame under it.

Read the late frames and the frame-to-frame time, not the work, across looks: a browser paints after the page's code has
run, except where a blend other than the plain one makes it paint at once. The 3D look's night multiplies its light over
the map, so about 10 ms of painting that the flat look does after its code falls inside the 3D look's (measured here: 10 ms
in the canvas's `restore` at night, the same 10 ms after the code by day).

Covers: src/study/** (what the 3D look costs on a phone)
"""
import argparse, asyncio, glob, json, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# In front of the game, inside each frame: storage set aside, the look asked for, the hour its light is drawn for, and the time spent in the page's own code.
INNER = r"""<script>
(() => { 'use strict';
const mem = { 'recursive-v5': SAVE, 'recursive-v5-t': String(Date.now()) };
const fake = { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear() {}, key: () => null, get length() { return Object.keys(mem).length; } };
let safe = false; try { Object.defineProperty(window, 'localStorage', { configurable: true, get: () => fake }); safe = window.localStorage === fake; } catch (e) {}
if (!safe) { document.documentElement.innerHTML = '<p style="font:20px monospace;color:#fff;background:#111;padding:24px">This test could not set the browser\'s storage aside, so it has stopped before touching a save.</p>'; throw new Error('storage not set aside'); }
window.__q = LOOK;
const raf = window.requestAnimationFrame.bind(window), now = () => performance.now(); let code = 0;
window.requestAnimationFrame = f => raf(t => { const a = now(); try { f(t); } finally { code += now() - a; } });
window.__speed = { frame: () => new Promise(r => raf(r)), took: () => { const c = code; code = 0; return c; },
  hour: h => { if (h == null) delete window.__hour; else window.__hour = h; } }; // the hour the lab's light is drawn for, or (no hour) the real one
})();
</script>
"""

OUTER = r"""<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><title>Recursive: speed of the 3D look</title>
<style>html,body{margin:0;height:100%;background:#0b0b0d;overflow:hidden}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style></head><body>
<script type="text/plain" id="game">GAME</script>
<script>
(() => { 'use strict';
const SAVE = SAVEJSON, INNER = INNERJSON, page = document.getElementById('game').textContent.replace(/<\\\/script/g, '</' + 'script');
const LOOKS = ['flat', 'new'], Q = { flat: 'flat', new: 'look' }, F = {};
for (const l of LOOKS) { const f = document.createElement('iframe'), i = page.indexOf('<script'); f.srcdoc = page.slice(0, i) + INNER.replace('SAVE', () => JSON.stringify(SAVE)).replace('LOOK', () => JSON.stringify(Q[l])) + page.slice(i); f.style.display = l === 'new' ? 'block' : 'none'; document.body.append(f); F[l] = f; }
const win = l => F[l].contentWindow, show = l => { for (const k of LOOKS) F[k].style.display = k === l ? 'block' : 'none'; }; // the look that is not shown is not drawn: a frame out of sight gets no frames
const MOVES = { rest: (c, o, i) => {}, pan: (c, o, i) => { c.user = 1; c.ts = c.s = o.s; c.ux = c.x = o.x + 20 * Math.sin(i / 47); c.uy = c.y = o.y + 150 * Math.sin(i / 60); },
  zoom: (c, o, i) => { c.user = 1; c.ts = c.s = o.s * (1.2 + .4 * Math.sin(i / 60)); c.ux = c.x = o.x; c.uy = c.y = o.y; } };
const CASES = [['day rest', 12, 'rest'], ['day pan', 12, 'pan'], ['day zoom', 12, 'zoom'], ['night rest', 1, 'rest']];
const at = (v, q) => v.length ? v.slice().sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))] : 0, mean = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;

async function run(say, o = {}) { const N = o.frames || 150, T = {}, home = {};
  for (const l of LOOKS) { T[l] = {}; for (const [n] of CASES) T[l][n] = { code: [], gap: [] }; }
  const ready = async l => { show(l); const w = win(l); for (let i = 0; i < 900 && !(w.__speed && w.__phone && (l === 'flat' || w.__phone.ready())); i++) await new Promise(r => requestAnimationFrame(r)); if (!w.__phone) throw new Error('the ' + l + ' look did not start'); };
  const go = async (l, m, n, i0, keep) => { const w = win(l), S = w.__speed, c = w.__phone.cam, h = home[l]; let last = 0; S.took(); for (let i = 0; i < n; i++) { MOVES[m](c, h, i0 + i); const t = await S.frame(); if (keep && last) { keep.gap.push(t - last); keep.code.push(S.took()); } else S.took(); last = t; } };
  for (const l of LOOKS) { await ready(l); win(l).__speed.hour(12); await go(l, 'rest', 60, 0, null); const c = win(l).__phone.cam; home[l] = { s: c.s, x: c.x, y: c.y }; }
  const orders = o.once ? [LOOKS] : [LOOKS, LOOKS.slice().reverse()]; let step = 0; const steps = orders.length * LOOKS.length * CASES.length;
  for (let r = 0; r < orders.length; r++) for (const l of orders[r]) { show(l); for (const [n, hour, m] of CASES) { say(`timing ${++step} of ${steps}: ${l}, ${n}`); const w = win(l), c = w.__phone.cam; w.__speed.hour(hour); c.user = 0; await go(l, 'rest', 40, 0, null); await go(l, m, 12, r * N, null); await go(l, m, N, r * N + 12, T[l][n]); } }
  for (const l of LOOKS) { win(l).__speed.hour(null); win(l).__phone.cam.user = 0; } show('new');
  const all = []; for (const l of LOOKS) for (const [n] of CASES) all.push(...T[l][n].gap); const tick = at(all, .1); // the screen's own tick: the quick frames, not the middle one (a slow phone's middle frame is already late)
  const R = { device: { ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio }, tick, looks: {} };
  for (const l of LOOKS) { const by = {}; let late = 0, n = 0; for (const [k] of CASES) { const t = T[l][k], x = t.gap.filter(g => g > tick * 1.5).length; late += x; n += t.gap.length; by[k] = { late: x, frames: t.gap.length, code: mean(t.code), code95: at(t.code, .95), gap: mean(t.gap), gap95: at(t.gap, .95) }; } R.looks[l] = { late, frames: n, by }; }
  return R; }

const f1 = v => v.toFixed(1);
function report(box, R) { const d = R.device, A = R.looks.flat, B = R.looks.new;
  let h = `<div style="font-size:12px;opacity:.7">${d.w}×${d.h} @${d.dpr}, the screen ticks every ${f1(R.tick)} ms</div>
<div style="margin-top:8px;font-size:15px;color:#ff8a3d">FRAMES THAT CAME LATE</div>
<div style="font-size:21px;font-weight:600">flat look: ${A.late} of ${A.frames}</div><div style="font-size:21px;font-weight:600">3D look: ${B.late} of ${B.frames}</div>`;
  for (const [k] of CASES) { const a = A.by[k], b = B.by[k]; h += `<div style="margin-top:9px;font-size:14px;color:#ff8a3d">${k}</div>
<div style="font-size:14px;white-space:pre">flat  late ${String(a.late).padStart(3)} of ${a.frames}  work ${f1(a.code).padStart(4)} ms\n3D    late ${String(b.late).padStart(3)} of ${b.frames}  work ${f1(b.code).padStart(4)} ms</div>
<div style="font-size:11.5px;opacity:.75;white-space:pre">slowest 5% of work: ${f1(a.code95)} / ${f1(b.code95)} ms\nframe to frame:     ${f1(a.gap)} / ${f1(b.gap)} ms</div>`; }
  h += `<div style="margin-top:10px;font-size:11.5px;opacity:.7">late: a frame that took more than one and a half ticks of the screen. work: the time inside the page's own code each frame, mean. It is not the whole cost of a frame, and the two looks split it differently: the browser paints most of a frame after the code has ended, but the 3D look's night makes it paint in the middle of the code, so its night work reads high for the same frame. Late frames and frame to frame count everything: go by those. Each look ran every case twice, in opposite orders.</div>`;
  box.innerHTML = h; const mk = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'margin:12px 8px 0 0;font:15px monospace;padding:10px 18px;background:#222;color:#fff;border:1px solid #555;border-radius:8px'; b.onclick = f; box.append(b); };
  mk('close', () => box.parentNode.remove()); mk('again', () => { box.parentNode.remove(); start(); }); mk('show flat', () => { box.parentNode.remove(); show('flat'); }); }
async function start() { const veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;z-index:99999;touch-action:none'; const box = document.createElement('div');
  box.style.cssText = 'position:absolute;left:8px;right:8px;bottom:8px;padding:10px 12px;background:rgba(10,10,12,.96);color:#eee;font:14px ui-monospace,Menlo,monospace;border:1px solid #444;border-radius:10px;max-height:96%;overflow:auto'; veil.append(box); document.body.append(veil);
  for (const e of ['pointerdown', 'touchstart', 'wheel']) veil.addEventListener(e, v => { if (!v.target.closest('button')) { v.preventDefault(); v.stopPropagation(); } }, { passive: false });
  box.textContent = 'starting';
  try { const R = await run(t => { box.textContent = t + ' · leave the phone alone'; }); window.__result = R; report(box, R); } catch (e) { box.textContent = 'stopped: ' + e.message; window.__result = { error: e.message }; } }
window.__phoneRun = o => run(() => {}, o);
const b = document.createElement('button'); b.textContent = 'speed test'; b.style.cssText = 'position:fixed;right:8px;top:46%;z-index:99998;font:600 13px ui-monospace,Menlo,monospace;padding:9px 12px;background:#ff7a1a;color:#111;border:0;border-radius:8px'; b.onclick = start; document.body.append(b);
})();
</script></body></html>
"""


def make(out, mins):
    page = open(os.path.join(HERE, 'dist', 'index.html'), encoding='utf-8').read()
    save = json.loads(subprocess.run(['node', 'src/sim/state.ts', str(mins), '--seed', '1'], cwd=HERE, capture_output=True, text=True, check=True).stdout)
    if isinstance(save.get('ui'), dict): save['ui']['open'] = False  # the bench closed: the map is what is timed
    html = OUTER.replace('SAVEJSON', json.dumps(json.dumps(save)).replace('</', '<\\/'), 1).replace('INNERJSON', json.dumps(INNER).replace('</', '<\\/'), 1)
    for f in glob.glob(os.path.join(HERE, 'dist', '*.webp')): shutil.copy(f, os.path.dirname(os.path.abspath(out)))  # the pictures that come after the page lie beside it
    i = html.index('GAME</script>'); open(out, 'w', encoding='utf-8').write(html[:i] + page.replace('</script', '<\\/script') + html[i + 4:])


async def run(out, shot):
    sys.path[:0] = [os.path.join(HERE, 'tools'), os.path.join(HERE, 'tests')]; import golden
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox', '--allow-file-access-from-files'], **({'executable_path': golden.CHROME} if os.path.exists(golden.CHROME) else {}))
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        p = await ctx.new_page(); er = []; p.on('pageerror', lambda e: er.append(str(e)[:300])); await p.goto('file://' + os.path.abspath(out)); await p.wait_for_timeout(2500)
        if shot:  # as the owner will: the button, the whole run, and a picture of what it shows
            await p.screenshot(path=shot.replace('.png', '-open.png')); await p.get_by_text('speed test').tap(); await p.wait_for_function('() => window.__result', timeout=300000); await p.wait_for_timeout(300); await p.screenshot(path=shot); r = await p.evaluate('() => __result')
        else: r = await p.evaluate("() => __phoneRun({ frames: 40, once: true })")
        cdp = await ctx.new_cdp_session(p); kept = (await cdp.send('DOMStorage.getDOMStorageItems', {'storageId': {'securityOrigin': 'file://', 'isLocalStorage': True}}))['entries']
        await b.close()
    print('errors', er[:3], '· left in the browser\'s own storage:', kept)
    if 'error' in r: print('stopped:', r['error']); return
    print(f"a tick every {r['tick']:.1f} ms")
    for l, x in r['looks'].items():
        print(f"{l:5} late {x['late']} of {x['frames']}")
        for k, w in x['by'].items(): print(f"   {k:10} late {w['late']:3} of {w['frames']}  work {w['code']:5.1f} ms  slowest 5% {w['code95']:5.1f}  frame to frame {w['gap']:5.1f}")


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('--mins', default='240'); a.add_argument('--run', action='store_true'); a.add_argument('--shot', help='with --run: tap the button and save a picture of the result'); o = a.parse_args()
    make(o.out, o.mins); print(o.out, os.path.getsize(o.out) // 1024, 'KB')
    if o.run: asyncio.run(run(o.out, o.shot))
