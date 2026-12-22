#!/usr/bin/env python3
"""One page that times the new look on a real phone.

Usage:  python3 tools/phone_test.py out.html [--mins 240]      after `npm run build`
        python3 tools/phone_test.py out.html --run             also run it here, headless, and print what it found
        python3 tools/phone_test.py out.html --run --shot r.png  tap the button as a player would, and keep a picture of the result

The page is dist/index.html with a script in front of it. It opens straight into the new look on a save made here, kept in
memory: the browser's own storage is never read or written, so a player's save is safe, and nothing is sent anywhere. Its
"speed test" button moves the camera by itself (rest, pan, zoom, pinch) under three looks in turn, twice, in opposite orders:

  today   the game as it draws now
  all     the game with every sprite of the new look over it, each thing drawn once: the most the new look could cost
  new     the new look's own page

and then shows, for each, the time spent in the page's own code each frame and the time from one frame to the next, and
the work done each frame (pictures copied, their pixels, shapes drawn, canvases made again), which no other load changes.

Covers: src/study/** (what the new look costs on a phone)
"""
import argparse, asyncio, json, os, subprocess, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

FRONT = r"""<script>
(() => { 'use strict';
const mem = { 'recursive-v5': SAVE, 'recursive-v5-t': String(Date.now()) };
const fake = { getItem: k => k in mem ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear() {}, key: () => null, get length() { return Object.keys(mem).length; } };
let safe = false; try { Object.defineProperty(window, 'localStorage', { configurable: true, get: () => fake }); safe = window.localStorage === fake; } catch (e) {}
if (!safe && location.protocol !== 'file:') { document.documentElement.innerHTML = '<p style="font:20px monospace;color:#fff;background:#111;padding:24px">This test could not set the browser\'s storage aside, so it has stopped before touching a save.</p>'; throw new Error('storage'); }
window.__q = 'study&near&home&z=17.4&at=10.4,0';

// the time spent in the page's own code each frame: everything it runs from requestAnimationFrame
const raf = window.requestAnimationFrame.bind(window), now = () => performance.now(); let code = 0;
window.requestAnimationFrame = f => raf(t => { const a = now(); try { f(t); } finally { code += now() - a; } });
const frame = () => new Promise(r => raf(r));

// the work of a frame, counted: only while a counting pass runs, so the timed passes pay nothing for it
const work = { pics: 0, px: 0, shapes: 0, made: 0, madePx: 0 }; let undo = [];
function count(on) { for (const u of undo) u(); undo = []; if (!on) return; const P = CanvasRenderingContext2D.prototype, C = HTMLCanvasElement.prototype;
  const wrap = (o, n, f) => { const d = Object.getOwnPropertyDescriptor(o, n); Object.defineProperty(o, n, f(d)); undo.push(() => Object.defineProperty(o, n, d)); };
  wrap(P, 'drawImage', d => ({ ...d, value: function (...a) { const m = this.getTransform(), el = a[0], far = a.length > 5, x = far ? a[5] : a[1], y = far ? a[6] : a[2], w = far ? a[7] : a.length > 3 ? a[3] : el.width || el.naturalWidth || 0, h = far ? a[8] : a.length > 3 ? a[4] : el.height || el.naturalHeight || 0;
    const X = [m.e + x * m.a, m.e + (x + w) * m.a], Y = [m.f + y * m.d, m.f + (y + h) * m.d], on = (v, most) => Math.max(0, Math.min(most, Math.max(...v)) - Math.max(0, Math.min(...v))); // the part that lands on the canvas: the rest is never painted
    work.pics++; work.px += on(X, this.canvas.width) * on(Y, this.canvas.height); return d.value.apply(this, a); } }));
  for (const n of ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'clearRect']) wrap(P, n, d => ({ ...d, value: function (...a) { work.shapes++; return d.value.apply(this, a); } }));
  wrap(C, 'width', d => ({ ...d, set(v) { work.made++; work.madePx += v * this.height; d.set.call(this, v); } })); }

const MOVES = { rest: (c, o, i) => {}, pan: (c, o, i) => { c.user = 1; c.ts = c.s = o.s; c.ux = c.x = o.x + 20 * Math.sin(i / 47); c.uy = c.y = o.y + 150 * Math.sin(i / 60); },
  zoom: (c, o, i) => { c.user = 1; c.ts = c.s = o.s * (1.2 + .4 * Math.sin(i / 60)); c.ux = c.x = o.x; c.uy = c.y = o.y; },
  pinch: (c, o, i) => { c.user = 1; c.ts = c.s = o.s * (1.2 - .4 * Math.cos(Math.PI * (((i / 75) | 0) + Math.min(1, (i % 75) / 30)))); c.ux = c.x = o.x; c.uy = c.y = o.y; } };
const LOOKS = ['today', 'all', 'new'], at = (v, q) => v.length ? v.slice().sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))] : 0, mean = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;

async function run(say, o = {}) { const N = o.frames || 75, T = {}, W = {}, P = window.__phone, c = P.cam; for (let i = 0; i < 600 && !P.ready(); i++) await frame();
  for (const l of LOOKS) { T[l] = {}; W[l] = {}; for (const m in MOVES) T[l][m] = { code: [], gap: [] }; }
  const home = {}, go = async (l, m, n, i0, keep) => { const o = home[l]; let last = 0; code = 0; for (let i = 0; i < n; i++) { MOVES[m](c, o, i0 + i); const t = await frame(); if (keep && last) { keep.gap.push(t - last); keep.code.push(code); } code = 0; last = t; } };
  const set = async l => { P.setLook(l); for (let i = 0; i < 45; i++) await frame(); if (!home[l]) home[l] = { s: c.s, x: c.x, y: c.y }; };
  const orders = o.once ? [LOOKS] : [LOOKS, LOOKS.slice().reverse()]; let step = 0, steps = orders.length * 3 * 4 + 12;
  for (let r = 0; r < orders.length; r++) for (const l of orders[r]) { await set(l); for (const m in MOVES) { say(`timing ${++step} of ${steps}: ${l}, ${m}`); await go(l, m, 12, r * N, null); await go(l, m, N, r * N + 12, T[l][m]); } }
  count(true); for (const l of LOOKS) { await set(l); for (const m in MOVES) { say(`counting ${++step} of ${steps}: ${l}, ${m}`); await go(l, m, 8, 0, null); for (const k in work) work[k] = 0; const n = 40; await go(l, m, n, 8, null); W[l][m] = Object.fromEntries(Object.entries(work).map(([k, v]) => [k, v / n])); } } count(false);
  await set('new'); const R = { device: { ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, safe }, looks: {} };
  for (const l of LOOKS) { const all = { code: [], gap: [] }, by = {}; for (const m in MOVES) { const t = T[l][m]; all.code.push(...t.code); all.gap.push(...t.gap); by[m] = { code: at(t.code, .5), codeMean: mean(t.code), code95: at(t.code, .95), gap: mean(t.gap), gap95: at(t.gap, .95), ...W[l][m] }; }
    const tick = at(all.gap, .5); R.looks[l] = { code: at(all.code, .5), codeMean: mean(all.code), code95: at(all.code, .95), gap: mean(all.gap), gap95: at(all.gap, .95), late: all.gap.filter(g => g > tick * 1.5).length / Math.max(1, all.gap.length), tick, by }; }
  return R; }

const f1 = v => v.toFixed(1), pc = (a, b) => b ? (a / b >= 1 ? '+' : '') + Math.round(100 * (a / b - 1)) + '%' : '', big = v => v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'K' : Math.round(v) + '';
function show(box, R) { const t = R.looks.today, d = R.device; let h = `<div style="font-size:13px;opacity:.7">${d.w}×${d.h} @${d.dpr}, a frame every ${f1(t.tick)} ms${d.safe ? '' : ' · storage not set aside'}</div>`;
  for (const l of LOOKS) { const x = R.looks[l]; h += `<div style="margin-top:10px;font-size:14px;color:#ff8a3d">${l === 'today' ? 'TODAY' : l === 'all' ? 'TODAY + ALL NEW SPRITES' : 'NEW LOOK'}</div>
<div style="font-size:24px;font-weight:600">code ${f1(x.codeMean)} ms <span style="font-size:15px;opacity:.75">${l === 'today' ? '' : pc(x.codeMean, t.codeMean)}</span></div>
<div style="font-size:17px">slowest 5% ${f1(x.code95)} ms <span style="opacity:.75">${l === 'today' ? '' : pc(x.code95, t.code95)}</span></div>
<div style="font-size:15px">frame ${f1(x.gap)} ms · late ${(100 * x.late).toFixed(0)}% · worst ${f1(x.gap95)}</div>`;
    h += '<div style="font-size:10.5px;opacity:.8;white-space:pre">      code  gap pics    px shapes made\n' + Object.entries(x.by).map(([m, b]) => `${m.padEnd(5)} ${f1(b.codeMean).padStart(4)} ${f1(b.gap).padStart(4)} ${big(b.pics).padStart(4)} ${big(b.px).padStart(5)} ${big(b.shapes).padStart(6)} ${f1(b.made).padStart(4)}`).join('\n') + '</div>'; }
  h += `<div style="margin-top:12px;font-size:11.5px;opacity:.7">code: the page's own work each frame, mean. frame, gap: from one frame to the next. late: frames that took more than one and a half ticks. worst: the slowest 5% of frames. pics, px, shapes, made: pictures copied, their pixels, shapes drawn and canvases made again, each frame.</div>`;
  box.innerHTML = h; const b = document.createElement('button'); b.textContent = 'close'; b.style.cssText = 'margin:14px 8px 0 0;font:15px monospace;padding:10px 18px;background:#222;color:#fff;border:1px solid #555;border-radius:8px'; b.onclick = () => box.parentNode.remove(); box.append(b);
  const a = document.createElement('button'); a.textContent = 'again'; a.style.cssText = b.style.cssText; a.onclick = () => { box.parentNode.remove(); start(); }; box.append(a); }
async function start() { const veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;z-index:99999;touch-action:none'; const box = document.createElement('div');
  box.style.cssText = 'position:absolute;left:8px;right:8px;bottom:8px;padding:10px 12px;background:rgba(10,10,12,.96);color:#eee;font:14px ui-monospace,Menlo,monospace;border:1px solid #444;border-radius:10px;max-height:96%;overflow:auto'; veil.append(box); document.body.append(veil);
  for (const e of ['pointerdown', 'touchstart', 'wheel']) veil.addEventListener(e, v => { if (!v.target.closest('button')) { v.preventDefault(); v.stopPropagation(); } }, { passive: false });
  box.textContent = 'starting'; const R = await run(t => { box.textContent = t + ' · leave the phone alone'; }); window.__result = R; show(box, R); }
window.__phoneRun = o => run(() => {}, o);
addEventListener('DOMContentLoaded', () => { const b = document.createElement('button'); b.textContent = 'speed test'; b.style.cssText = 'position:fixed;right:8px;top:46%;z-index:99998;font:600 13px ui-monospace,Menlo,monospace;padding:9px 12px;background:#ff7a1a;color:#111;border:0;border-radius:8px'; b.onclick = start; document.body.append(b); });
})();
</script>
"""


def make(out, mins):
    page = open(os.path.join(HERE, 'dist', 'index.html'), encoding='utf-8').read()
    save = json.loads(subprocess.run(['node', 'src/sim/state.ts', str(mins), '--seed', '1'], cwd=HERE, capture_output=True, text=True, check=True).stdout)
    if isinstance(save.get('ui'), dict): save['ui']['open'] = False  # the bench closed: the map is what is timed
    front = FRONT.replace('SAVE', json.dumps(json.dumps(save)).replace('</', '<\\/'), 1)
    i = page.index('<script'); open(out, 'w', encoding='utf-8').write(page[:i] + front + page[i:])


async def run(out, shot):
    sys.path[:0] = [os.path.join(HERE, 'tools'), os.path.join(HERE, 'tests')]; import golden
    from playwright.async_api import async_playwright
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--no-sandbox'], **({'executable_path': golden.CHROME} if os.path.exists(golden.CHROME) else {}))
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        p = await ctx.new_page(); er = []; p.on('pageerror', lambda e: er.append(str(e)[:300])); await p.goto('file://' + os.path.abspath(out)); await p.wait_for_timeout(1500)
        if shot:  # as the owner will: the button, the whole run, and a picture of what it shows
            await p.screenshot(path=shot.replace('.png', '-open.png')); await p.get_by_text('speed test').tap(); await p.wait_for_function('() => window.__result', timeout=100000); await p.wait_for_timeout(300); await p.screenshot(path=shot); r = await p.evaluate('() => __result')
        else: r = await p.evaluate("() => __phoneRun({ frames: 40, once: true })")
        cdp = await ctx.new_cdp_session(p); kept = (await cdp.send('DOMStorage.getDOMStorageItems', {'storageId': {'securityOrigin': 'file://', 'isLocalStorage': True}}))['entries']
        await b.close()
    print('errors', er[:3], '· left in the browser\'s own storage:', kept)
    for l, x in r['looks'].items():
        print(f"{l:6} code mean {x['codeMean']:.1f} ms")
        for m, w in x['by'].items(): print(f"   {m:5} pictures {w['pics']:6.0f}  pixels {w['px'] / 1e6:6.2f}M  shapes {w['shapes']:6.0f}  canvases made {w['made']:5.2f} ({w['madePx'] / 1e6:.2f}M px)")


if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('--mins', default='240'); a.add_argument('--run', action='store_true'); a.add_argument('--shot', help='with --run: tap the button and save a picture of the result'); o = a.parse_args()
    make(o.out, o.mins); print(o.out, os.path.getsize(o.out) // 1024, 'KB')
    if o.run: asyncio.run(run(o.out, o.shot))
