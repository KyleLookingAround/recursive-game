// What hangs over the river's map as page elements, so that they take a thumb and read aloud: a slip at a room in trouble, the
// price beside the next room's blueprint, and the same words at the screen's edge for a room out of view. One function (`lay`)
// places every one of them, so that none covers another, a room's name or its dot. Room names stay on the canvas (rooms.ts).
import { MACHINE_COST, fmt } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import { LAY, TS, opensIn, roomName, siteCost, siteWait, visibleRooms } from '../ui/layout.ts';
import { closeSheet, openRoom, openSite, roadAt, showRoad } from '../ui/panels.ts';
import { machineOffered } from '../ui/sockets.ts';
import { reportErr } from '../ui/report.ts';
import { BOARDS3, NAMES, nameAt } from '../ui/rooms.ts';
import { $, s } from '../ui/state.ts';
import { buzz } from '../ui/modals.ts';
import { AFTER, EDGE, benchCover, cam, free, inside, lookRoom, view } from '../ui/world.ts';
import { SLIPPED } from '../ui/dots.ts';
import { wakeClose } from '../ui/waking.ts';
import { BRIDGE, PANELS, RIVER, short } from './plan.ts';
import type { Sign } from '../ui/tag.ts';
import { newJudged, slips } from './slips.ts';
import type { Slip } from './slips.ts';

/** The orange tag: the buy the lab needs most (docs/design/PANELS.md, 5). Which one, its words and what a tap opens are the dock's (it sets `now` and `tap`); this file places it, lines its room and draws the cord.
 *  `ok`: there is money for it, so it is filled orange; else it is dark with a bar, `share` of the way there. Null: nothing worth a tag. A plot has its own price, orange once it can be paid, and takes no second tag. `text` may have two lines, the reason and the price, with a "\n" between. */
export interface Tag { id: string; text: string; ok: boolean; share: number }
/** `sign`: the next step for the screen's edge, when its room or plot is out of view, and `open`: what a tap on it does. */
export const TAG: { now: ((G: Derived) => Tag | null) | null; tap: ((id: string) => void) | null; sign: ((G: Derived) => Sign | null) | null; open: ((q: Sign) => void) | null } = { now: null, tap: null, sign: null, open: null };
/** Inside a room: what is for sale there, each at the blueprint it will be (inside.ts). `at`: that blueprint's box, in tiles; `clear`: what it had better not cover, [x, y, w, h, how much that matters]. */
export interface Ware { id: string; text: string; hot: boolean; picked: boolean; rich: boolean; slip?: boolean; at: [number, number, number, number]; clear: [number, number, number, number, number][]; tap: () => void }
export const WARES: { now: ((G: Derived) => Ware[]) | null } = { now: null };
type Rect = [number, number, number, number]; // x, y, w, h in CSS px from the lab's corner
interface Board { el: HTMLButtonElement; w: number; id: string; text: string; site: boolean; shown: string; at: string }
const H = 24, GAP = 3, CORD = 10, boards: Record<string, Board> = {}, judged = newJudged(); let edge: Board | null = null, tag: Board | null = null, list: Slip[] = [], asked = -1, seen: unknown = null;
const hit = (a: Rect, b: Rect) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
const go = (id: string, site: boolean) => { buzz(8); lookRoom(id); try { if (site) openSite(id); else openRoom(id); } catch (e) { reportErr(e); closeSheet(); } };
function make(cls: string): Board { const el = document.createElement('button'); el.className = cls; $('lab').appendChild(el); const b: Board = { el, w: 0, id: '', text: '', site: false, shown: '', at: '' }; el.onclick = () => go(b.id, b.site); return b; }
const say = (b: Board, text: string) => { if (b.text !== text) { b.text = text; b.el.textContent = text; b.w = b.el.offsetWidth; } };
const show = (b: Board, at: Rect | null) => { const v = at ? 'visible' : 'hidden', t = at ? `translate(${Math.round(at[0])}px,${Math.round(at[1])}px)` : b.at; if (v !== b.shown) b.el.style.visibility = b.shown = v; if (t !== b.at) b.el.style.transform = b.at = t; }; // written only when it changes: each write makes the page lay itself out again
/** What each button placed this frame takes of the finger, 10 px over and under it: two never share any. */
let thumbs: Rect[] = [];
const thumb = (r: Rect): Rect => [r[0], r[1] - 10, r[2], r[3] + 20];
/** The first of these corners where a box w wide lies whole in the free window and touches nothing in `full`, or null. */
function lay(w: number, at: [number, number][], full: Rect[], h = H, tight = false, m = tight ? view.x : 0 /* into the page's margin */): Rect | null { for (const [x0, y] of at) { const r: Rect = [Math.max(4 - m, Math.min(view.w + m - w - 4, x0)), y, w, h]; if (y < free.top || y + h > free.bottom + 2 || Math.abs(r[0] - x0) > 60 || full.some(q => hit(r, q)) || thumbs.some(q => hit(tight ? r : thumb(r), q))) continue; full.push(r); thumbs.push(thumb(r)); return r; } return null; }
/** What a plot's tag says: its room, and its price, or when it can be paid or opens. */
function price(id: string, G: Derived): [string, boolean] { const n = roomName(id), c = siteCost(id); if (siteWait(id) > 0) return [n + ' ' + opensIn(id), false]; if (s.c.gte(c)) return [n + ' $' + fmt(c), true]; const t = G.income.gt(0) ? s.c.neg().add(c).div(G.income).toNumber() : Infinity; return [n + ' $' + fmt(c) + (t < 60 ? ' in ' + Math.ceil(t) + ' s' : t < 3600 ? ' in ' + Math.ceil(t / 60) + ' min' : ''), false]; }
/** Writes a slip out of view, with an arrow to the side its room lies on. */
function edgeWords(e: Board, q: Slip, r: Rect) { const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2, side = cx < 0 ? 'l' : cx > view.w ? 'r' : cy < free.top ? 'u' : 'd'; e.id = q.id; say(e, (side === 'l' ? '\u2190 ' : side === 'u' ? '\u2191 ' : '') + q.text + (side === 'r' ? ' \u2192' : side === 'd' ? ' \u2193' : '')); return side; }
let rested = 0; const found: Record<string, { key: string; clear: unknown; at: [number, number][] }> = {};
/** Where a price may stand inside a room, the best first: near what it is for, and on as little as can be of the room's table, its desks and its robots. Worked out once for each view and each thing bought. */
function spots(g: Ware, w: number, [x, y, bw, bh]: Rect, more: [number, number][]): [number, number][] { const X = (v: number) => (v * TS - cam.x) * cam.s, Y = (v: number) => (v * TS - cam.y) * cam.s, key = [g.id, w, Math.round(cam.x), Math.round(cam.y), cam.s, free.top, free.bottom].join(), was = found[g.id]; if (was?.key === key && was.clear === g.clear) return was.at;
  const R = LAY[inside.id], room: Rect = [X(R.x), Y(R.y), R.w * TS * cam.s, R.h * TS * cam.s], share = (px: number, py: number, [a, b, c, d]: Rect) => Math.max(0, Math.min(px + w, a + c) - Math.max(px, a)) * Math.max(0, Math.min(py + 40, b + d) - Math.max(py, b)) / (w * 40);
  const T = g.clear.map(([a, b, c, d, k]): [Rect, number] => [[X(a), Y(b), c * TS * cam.s, d * TS * cam.s], k]), L: [number, number, number][] = []; for (let py = free.top; py <= free.bottom - 38; py += 9) for (let px = 4; px <= view.w - w - 4; px += 12) { const gap = Math.hypot(Math.max(0, x - px - w, px - x - bw), Math.max(0, y - py - 40, py - y - bh)); let over = 0; for (const [q, k] of T) over += share(px, py, q) * k; L.push([px, py, (gap ? Math.abs(gap - 6) : 6) + over * 160 + (1 - share(px, py, room)) * 45]); }
  L.sort((a, b) => a[2] - b[2]); found[g.id] = { key, clear: g.clear, at: [...L.slice(0, 200).map(([a, b]): [number, number] => [a, b]), ...more] }; return found[g.id].at; }
const widths: Record<string, number> = {}; let measured = 0;
/** How wide these words are on this board, on one line or two: measured once, so that trying both costs no layout. */
function wide(b: Board, text: string): number { const w = widths[text]; if (w) return w; if (++measured > 400) { measured = 0; for (const t in widths) delete widths[t]; } b.el.classList.toggle('two', text.includes('\n')); say(b, text); return widths[text] = b.w; }
/** The next step's sign at the screen's edge (the founder and the coordinator, 25 Dec 2026): it lies against the edge it points to, at the height of what it points to, or down against the buttons for something
 *  below. A run of buys on one side changes its words where it stands. On no name, price or board, and on no room, but for one the edge itself cuts in half, where nobody takes it for that room's; without such a place there is none, and the badge leads as it did. Over the open bench it stands where the badge did. */
let sign: Board | null = null, since = 0, held: { side: string; at: Rect; cam: string } | null = null;
function noSign() { since = 0; held = null; if (sign) show(sign, null); }
function signStep(q: Sign | null, rect: (id: string) => Rect, half: (r: Rect) => boolean, V: { id: string }[], full: Rect[], cut: Set<Rect>) {
  if (!q || !V.some(v => v.id === q.id) || half(rect(q.id))) { noSign(); return; }
  const now = performance.now(), r = rect(q.id), over = [-r[0], r[0] + r[2] - view.w, free.top - r[1], r[1] + r[3] - free.bottom], side = 'lrud'[over.indexOf(Math.max(...over))]!, b = sign ||= make('esign'); since ||= now;
  b.id = q.id; b.el.onclick = () => { buzz(8); TAG.open?.(q); }; b.el.classList.toggle('plot', q.plot); say(b, (side === 'r' ? q.name + ' \u2192' : { l: '\u2190 ', u: '\u2191 ', d: '\u2193 ' }[side] + q.name) + '\n' + q.more);
  const h = 40, x0 = 4 - view.x, x1 = view.w + view.x - 4 - b.w, y0 = free.top + 4, y1 = free.bottom - h, cx = Math.max(x0, Math.min(x1, r[0] + r[2] / 2 - b.w / 2)), cy = Math.max(y0, Math.min(y1, r[1] + r[3] / 2 - h / 2)), at: [number, number][] = [], key = [cam.x, cam.y, cam.s].map(v => v.toFixed(1)).join();
  const drawn = (p: Rect | null) => { held = p && { side, at: p, cam: key }; if (p && now - since < 400) { show(b, null); return; } /* a step that is only passing through shows nothing */ show(b, p); if (p) EDGE.said = true; };
  if (benchCover) { /* over the open bench it stands in the badge's own place, beside the zoom buttons: on a small phone the strip of map above them is a row of roofs */ const x = innerWidth < 380 ? 144 : 148, room = view.w + view.x - 4 - x; b.el.classList.toggle('tight', b.w > room); const w = b.w > room ? b.el.offsetWidth : b.w; drawn(w > room ? null : [x, $('lab').clientHeight - 10 - h - benchCover, w, h]); return; }
  b.el.classList.remove('tight');
  if (held && held.side === side && held.cam === key) at.push([side === 'r' ? x1 : held.at[0], held.at[1]]);
  if (side === 'l' || side === 'r') for (let d = 0; d < y1 - y0; d += 8) for (const y of [cy - d, cy + d]) { if (y >= y0 && y <= y1) at.push([side === 'l' ? x0 : x1, y]); } else for (let d = 0; d < x1 - x0; d += 8) for (const x of [cx - d, cx + d]) if (x >= x0 && x <= x1) at.push([x, side === 'u' ? y0 : y1]);
  const others = V.filter(v => v.id !== q.id).map(v => rect(v.id)), p = lay(b.w, at, [...full, ...others], h, false, view.x) || lay(b.w, at, [...full.filter(f => !cut.has(f)), ...others.filter(half)], h, false, view.x); drawn(p); }
/** Once a frame, after the map. */
function step(G: Derived) { const now = performance.now(), V = visibleRooms(), k = cam.s, X = (x: number) => (x * TS - cam.x) * k, Y = (y: number) => (y * TS - cam.y) * k, far = k * TS < 13 || NAMES.off;
  if (seen !== s || now - asked > 250 || now < asked) { asked = now; seen = s; list = slips(s, G, judged, i => roomName('s' + i)); SLIPPED.clear(); for (const q of list) SLIPPED.add(q.id); }
  if (wakeClose()) { for (const id in boards) show(boards[id]!, null); if (tag) show(tag, null); if (edge) show(edge, null); noSign(); EDGE.slip = EDGE.said = false; NAMES.line = undefined; return; } // a robot is being woken, in the close view
  const rect = (id: string): Rect => { const r = LAY[id]; return [X(r.x), Y(r.y), r.w * TS * k, r.h * TS * k]; }, half = (r: Rect) => Math.max(0, Math.min(r[0] + r[2], view.w) - Math.max(r[0], 0)) * Math.max(0, Math.min(r[1] + r[3], free.bottom) - Math.max(r[1], free.top)) >= .5 * r[2] * r[3];
  thumbs = []; const cut = new Set<Rect>(), full: Rect[] = [], used = new Set<string>(); for (const v of V) if (!v.site) for (const n of [v.id, v.id + ' (its second line)']) { const q = nameAt[n]; if (q) full.push([X(q[0]), Y(q[1]), q[2] * TS * k + 14, q[3] * TS * k]); }
  if (BOARDS3.of) for (const v of V) if (!v.site) for (const q of BOARDS3.of(v.id)) { const b: Rect = [X(q[0]), Y(q[1]), q[2] * TS * k, q[3] * TS * k]; full.push(b); if (!half(rect(v.id))) cut.add(b); } // nor does anything lie on a room's board
  const T = !inside.id && TAG.now?.(G) || null; /* inside a room its own prices say it (WARES) */ const one = short() && !!T && !far && V.some(v => v.id === T.id && !v.site) && half(rect(T.id)); // on a short phone the tag comes before the slips
  let away: Slip | null = null;
  for (const q of list) { const r = rect(q.id), n = nameAt[q.id]; if (inside.id ? q.id !== inside.id : !half(r)) { away ||= q; continue; } if (inside.id || one) continue; /* its dock says it */ if (far || !n) continue; const b = boards[q.id] ||= make('slip'); b.id = q.id; b.site = false; say(b, q.text); used.add(q.id); const x = X(n[0]), y = Y(n[1]), h = n[3] * TS * k; show(b, lay(b.w, [[x, y + h + GAP], [x, y - H - GAP], [x + n[2] * TS * k + 16, y + h - H]], full)); }
  // then the tag, on open ground beside its room if there is any, tied to the wall by a cord; it never lies on a name, a board or a slip
  NAMES.line = undefined; let tagged = false; if (T || tag) { const b = tag ||= make('otag'); let p: Rect | null = null; if (T && !far && V.some(v => v.id === T.id && !v.site) && half(rect(T.id))) { const h = T.text.includes('\n') ? 40 : H; b.el.classList.toggle('two', h > H); SLIPPED.add(T.id); say(b, T.text); b.id = T.id; b.el.onclick = () => { buzz(8); TAG.tap?.(T.id); }; b.el.classList.toggle('dark', !T.ok); b.el.style.setProperty('--p', Math.round(Math.max(0, Math.min(1, T.share)) * 100) + '%');
      const r = rect(T.id), mx = r[0] + r[2] / 2 - b.w / 2, my = r[1] + r[3] / 2 - h / 2, at: [number, number, string][] = [...[0, 1, -1, 2, -2, 3, -3].map(i => i * 12).filter(d => Math.abs(d) < r[3] / 2 - 4).flatMap(d => [[r[0] + r[2] + CORD, my + d, 'l'], [r[0] - b.w - CORD, my + d, 'r']] as [number, number, string][]), ...[0, 1, 2, 3].flatMap(i => [[mx, r[1] + r[3] + CORD + i * 14, 'u'], [mx, r[1] - TS * k - h - CORD - i * 14, 'd']] as [number, number, string][])], others = V.filter(o => o.id !== T.id).map(o => rect(o.id));
      for (const clear of [[...full, ...others], full]) for (const [x, y, side] of at) if (!p && (p = lay(b.w, [[x, y]], clear, h))) { b.el.dataset.side = Math.abs(p[0] - x) < 1 || side === 'u' || side === 'd' ? side : ''; b.el.style.setProperty('--c', Math.round(side === 'u' ? p[1] - r[1] - r[3] : side === 'd' ? r[1] - TS * k - p[1] - h : CORD) + 'px'); if (clear !== full) full.push(p); } if (p && T.ok) NAMES.line = T.id; } show(b, p); tagged = !!p; }
  for (const v of [...V.filter(v => v.site && s.c.gte(siteCost(v.id))), ...V.filter(v => v.site && s.c.lt(siteCost(v.id)))]) { if (far || inside.id) continue; /* what can be paid has the first choice of ground; inside a room only its own prices stand there (the founder) */ const r = rect(v.id); if (!half(r)) continue; const b = boards[v.id + '+'] ||= make('ptag'), [t, ok] = price(v.id, G); b.id = v.id; b.site = true; b.el.classList.toggle('dark', !ok); b.el.classList.toggle('now', ok); used.add(v.id + '+');
    // on open ground if there is any beside it, on one line or two; else over a neighbour's edge or inside the plot itself; and at the last over a corner of its own plot, whatever name or board
    // that covers: a badge leads here, and a plot without a name or a price is a dead end (the founder, 24 Dec 2026: the archive on a small phone, once Arithmetic stood beside it)
    const clear = V.filter(o => o.id !== v.id).map(o => rect(o.id)), t2 = t.replace(' $', '\n$'); let p: Rect | null = null, said = t;
    for (const [words, h, open] of [[t, H, 1], [t2, 40, 1], [t, H, 0], [t2, 40, 0]] as const) { if (p) break; const w = wide(b, words), mx = r[0] + r[2] / 2 - w / 2, my = r[1] + r[3] / 2 - h / 2; said = words;
      const at: [number, number][] = [[r[0] + r[2] + 9, my], [r[0] - w - 9, my], [mx, r[1] - h - 8], [mx, r[1] + r[3] + 8], [mx, r[1] - h - 20], [mx, r[1] - h - 32], [mx, r[1] + 4], ...[.5, .8, .2].flatMap(f => [[mx, r[1] + r[3] * f - h / 2], [r[0] + 4, r[1] + r[3] * f - h / 2]] as [number, number][])];
      p = lay(w, at, open ? [...full, ...clear] : full, h); if (p && open) full.push(p); }
    if (!p) { const w = wide(b, t2), ys = [r[3] - 42, 2, r[3] / 2 - 20, -42, r[3] + 2, -52, r[3] / 2 - 40, r[3] - 20]; p = lay(w, [r[0] + r[2] - w - 2, r[0] + 2, r[0] + r[2] + 4, r[0] - w - 4].flatMap(x => ys.map((d): [number, number] => [x, r[1] + d])), [], 40, true); } if (p) { b.el.classList.toggle('two', said !== t); say(b, said); } show(b, p); }
  const e = edge ||= make('slip edgeslip'); let corner: Rect | null = null; if (inside.id && away) { edgeWords(e, away, rect(away.id)); corner = lay(e.w, [[view.w - e.w - 4, free.bottom - H - 6]], full); } // inside a room trouble elsewhere keeps to the lower right corner, and the prices keep off it
  for (const g of WARES.now?.(G) || []) { const id = 'for sale ' + g.id, b = boards[id] ||= make(g.slip ? 'slip' : 'ptag two'); b.id = g.id; b.el.onclick = g.tap; b.el.classList.toggle('hot', g.hot); b.el.classList.toggle('picked', g.picked); b.el.classList.toggle('dark', !g.rich); say(b, g.text); used.add(id);
    const [x, y, w, h] = [X(g.at[0]), Y(g.at[1]), g.at[2] * TS * k, g.at[3] * TS * k], mx = x + w / 2 - b.w / 2, my = y + h / 2 - 20, at: [number, number][] = [[mx, y + h + 6], [mx, y - 46], [x + w + 6, my], [x - b.w - 6, my], [mx, my]]; show(b, lay(b.w, cam.s === rested ? spots(g, b.w, [x, y, w, h], at) : at, full, g.slip ? H : 40)); }
  rested = cam.s;
  // the Machine's own price, on its island, once its rooms are ready: the largest buy in the game stands where it will light (the founder)
  if (machineOffered(s) && !far && !inside.id && half(rect('hall'))) { const b = boards['hall+'] ||= make('ptag'), r = rect('hall'), ok = s.c.gte(MACHINE_COST), t = G.income.gt(0) ? s.c.neg().add(MACHINE_COST).div(G.income).toNumber() : Infinity; b.id = 'hall'; b.site = false; b.el.classList.toggle('dark', !ok); b.el.classList.toggle('now', ok); say(b, 'The Machine $' + fmt(MACHINE_COST) + (ok ? '' : t < 60 ? ' in ' + Math.ceil(t) + ' s' : t < 3600 ? ' in ' + Math.ceil(t / 60) + ' min' : '')); used.add('hall+');
    const x = r[0] + r[2] / 2 - b.w / 2, y = r[1] + r[3]; show(b, lay(b.w, [[x, y - 20], [x, y + 6], [x, r[1] - H - 8], [r[0] + r[2] + 9, r[1] + r[3] / 2]], full)); }
  // the Machine's board (docs/design/PANELS.md, 7), from the day its plot opens: until then the island is a green and promises nothing (the founder). Behind the panels' switch
  const plot = PANELS && !inside.id && V.some(v => v.id === 'hall'); NAMES.skip = plot ? 'hall' : ''; if (plot && !far) { const b = boards['the machine'] ||= make('mboard'), n = roadAt(G) + 1; b.el.onclick = () => { buzz(8); showRoad(); }; if (b.text !== n + '') { b.text = n + ''; b.el.innerHTML = 'the machine<span>' + '<i class="on"></i>'.repeat(n) + '<i></i>'.repeat(5 - n) + '</span>'; b.el.setAttribute('aria-label', 'The Machine: step ' + n + ' of 5'); b.w = b.el.offsetWidth; }
    used.add('the machine'); const x = X(BRIDGE.x), y = Y(25.9); show(b, x < 0 || x > view.w ? null : lay(b.w, [[x - b.w / 2, y], [x + 24, y], [x - b.w - 24, y], [x - b.w / 2, y + 20]], full, 42)); }
  for (const id in boards) if (!used.has(id)) show(boards[id], null);
  // a room in trouble out of view: the same words at the side it lies on, one at a time
  EDGE.slip = false; EDGE.said = tagged && !!T?.ok; if (inside.id) { show(e, corner); noSign(); return; }
  const next = () => { if (far || NAMES.off || machineOffered(s, true)) noSign(); else signStep(TAG.sign?.(G) || null, rect, half, V, full, cut); };
  if (!away || one && tagged || NAMES.off || benchCover) { show(e, null); next(); return; } const r = rect(away.id), cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2, side = edgeWords(e, away, r);
  const y0 = Math.max(free.top + 4, Math.min(free.bottom - H - 6, cy - H / 2)), x = side === 'l' ? 4 : side === 'r' ? view.w - e.w - 4 : Math.max(4, Math.min(view.w - e.w - 4, cx - e.w / 2)), at: [number, number][] = []; for (let d = 0; d < free.bottom - free.top; d += 14) at.push([x, y0 - d], [x, y0 + d]); const p = lay(e.w, at, full); EDGE.slip = !!p; show(e, p); if (p) noSign(); else next(); }

if (RIVER) { document.documentElement.classList.add('river'); /* for what the style sheet does on this map only */ AFTER.push(G => { try { step(G); } catch (e) { reportErr(e); } });
  if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __tag: (t: Tag | null) => { TAG.now = () => t; if (!t) TAG.sign = null; /* the next step says nothing: the badge speaks */ }, __boards: () => ({ slips: list, judged, on: [...Object.values(boards), edge!, tag!, sign!].filter(b => b && b.el.style.visibility !== 'hidden').map(b => { const q = b.el.getBoundingClientRect(); return { id: b.id, text: b.text, site: b.site, edge: b === edge, sign: b === sign, box: [q.left, q.top, q.width, q.height] }; }) }), __mapNames: (on: boolean) => { NAMES.off = !on; } }); }
