// What hangs over the river's map as page elements, so that they take a thumb and read aloud: a slip at a room in trouble, the
// price beside the next room's blueprint, and the same words at the screen's edge for a room out of view. One function (`lay`)
// places every one of them, so that none covers another, a room's name or its dot. Room names stay on the canvas (rooms.ts).
import { fmt } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import { LAY, TS, opensIn, roomName, siteCost, siteWait, visibleRooms } from '../ui/layout.ts';
import { closeSheet, openRoom, openSite } from '../ui/panels.ts';
import { reportErr } from '../ui/report.ts';
import { BOARDS3, NAMES, nameAt } from '../ui/rooms.ts';
import { $, s } from '../ui/state.ts';
import { buzz } from '../ui/modals.ts';
import { AFTER, benchCover, cam, free, lookRoom, view } from '../ui/world.ts';
import { SLIPPED } from '../ui/dots.ts';
import { RIVER } from './plan.ts';
import { newJudged, slips } from './slips.ts';
import type { Slip } from './slips.ts';

type Rect = [number, number, number, number]; // x, y, w, h in CSS px from the lab's corner
interface Board { el: HTMLButtonElement; w: number; id: string; text: string; site: boolean; shown: string; at: string }
const H = 24, GAP = 3, boards: Record<string, Board> = {}, judged = newJudged(); let edge: Board | null = null, list: Slip[] = [], asked = -1, seen: unknown = null;
const hit = (a: Rect, b: Rect) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
const go = (id: string, site: boolean) => { buzz(8); lookRoom(id); try { if (site) openSite(id); else openRoom(id); } catch (e) { reportErr(e); closeSheet(); } };
function make(cls: string): Board { const el = document.createElement('button'); el.className = cls; $('lab').appendChild(el); const b: Board = { el, w: 0, id: '', text: '', site: false, shown: '', at: '' }; el.onclick = () => go(b.id, b.site); return b; }
const say = (b: Board, text: string) => { if (b.text !== text) { b.text = text; b.el.textContent = text; b.w = b.el.offsetWidth; } };
const show = (b: Board, at: Rect | null) => { const v = at ? 'visible' : 'hidden', t = at ? `translate(${Math.round(at[0])}px,${Math.round(at[1])}px)` : b.at; if (v !== b.shown) b.el.style.visibility = b.shown = v; if (t !== b.at) b.el.style.transform = b.at = t; }; // written only when it changes: each write makes the page lay itself out again
/** The first of these corners where a box w wide lies whole in the free window and touches nothing in `full`, or null. */
function lay(w: number, at: [number, number][], full: Rect[]): Rect | null { for (const [x0, y] of at) { const r: Rect = [Math.max(4, Math.min(view.w - w - 4, x0)), y, w, H]; if (y < free.top || y + H > free.bottom + 2 || Math.abs(r[0] - x0) > 60 || full.some(q => hit(r, q))) continue; full.push(r); return r; } return null; }
/** What a plot's tag says: its room, and its price, or when it can be paid or opens. */
function price(id: string, G: Derived): [string, boolean] { const n = roomName(id), c = siteCost(id); if (siteWait(id) > 0) return [n + ' ' + opensIn(id), false]; if (s.c.gte(c)) return [n + ' $' + fmt(c), true]; const t = G.income.gt(0) ? s.c.neg().add(c).div(G.income).toNumber() : Infinity; return [n + ' $' + fmt(c) + (t < 60 ? ' in ' + Math.ceil(t) + ' s' : t < 3600 ? ' in ' + Math.ceil(t / 60) + ' min' : ''), false]; }
/** Once a frame, after the map. */
function step(G: Derived) { const now = performance.now(), V = visibleRooms(), k = cam.s, X = (x: number) => (x * TS - cam.x) * k, Y = (y: number) => (y * TS - cam.y) * k, far = k * TS < 13 || NAMES.off;
  if (seen !== s || now - asked > 250 || now < asked) { asked = now; seen = s; list = slips(s, G, judged, i => roomName('s' + i)); SLIPPED.clear(); for (const q of list) SLIPPED.add(q.id); }
  const full: Rect[] = [], used = new Set<string>(); for (const v of V) if (!v.site) for (const n of [v.id, v.id + ' (its second line)']) { const q = nameAt[n]; if (q) full.push([X(q[0]), Y(q[1]), q[2] * TS * k + 14, q[3] * TS * k]); }
  if (BOARDS3.of) for (const v of V) if (!v.site) for (const q of BOARDS3.of(v.id)) full.push([X(q[0]), Y(q[1]), q[2] * TS * k, q[3] * TS * k]); // nor does anything lie on a room's board
  const rect = (id: string): Rect => { const r = LAY[id]; return [X(r.x), Y(r.y), r.w * TS * k, r.h * TS * k]; }, half = (r: Rect) => Math.max(0, Math.min(r[0] + r[2], view.w) - Math.max(r[0], 0)) * Math.max(0, Math.min(r[1] + r[3], free.bottom) - Math.max(r[1], free.top)) >= .5 * r[2] * r[3];
  let away: Slip | null = null;
  for (const q of list) { const r = rect(q.id), n = nameAt[q.id]; if (!half(r)) { away ||= q; continue; } if (far || !n) continue; const b = boards[q.id] ||= make('slip'); b.id = q.id; b.site = false; say(b, q.text); used.add(q.id); const x = X(n[0]), y = Y(n[1]), h = n[3] * TS * k; show(b, lay(b.w, [[x, y + h + GAP], [x, y - H - GAP], [x + n[2] * TS * k + 16, y + h - H]], full)); }
  for (const v of V) { if (!v.site || far) continue; const r = rect(v.id); if (!half(r)) continue; const b = boards[v.id + '+'] ||= make('ptag'), [t, ok] = price(v.id, G); b.id = v.id; b.site = true; b.el.classList.toggle('dark', !ok); b.el.classList.toggle('now', ok); say(b, t); used.add(v.id + '+');
    const at: [number, number][] = [[r[0] + r[2] + 9, r[1] + r[3] / 2 - H / 2], [r[0] - b.w - 9, r[1] + r[3] / 2 - H / 2], [r[0] + r[2] / 2 - b.w / 2, r[1] - H - 8], [r[0] + r[2] / 2 - b.w / 2, r[1] + r[3] + 8], [r[0] + r[2] / 2 - b.w / 2, r[1] + 4]]; const clear = V.filter(o => o.id !== v.id).map(o => rect(o.id)), p = lay(b.w, at, [...full, ...clear]); if (p) full.push(p); show(b, p || lay(b.w, at, full)); } // on open ground if there is any beside it, else over a neighbour's edge
  for (const id in boards) if (!used.has(id)) show(boards[id], null);
  // a room in trouble out of view: the same words at the side it lies on, one at a time
  const e = edge ||= make('slip edgeslip'); if (!away || NAMES.off || benchCover) { show(e, null); return; } const r = rect(away.id), cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2, side = cx < 0 ? 'l' : cx > view.w ? 'r' : cy < free.top ? 'u' : 'd'; e.id = away.id; say(e, (side === 'l' ? '\u2190 ' : side === 'u' ? '\u2191 ' : '') + away.text + (side === 'r' ? ' \u2192' : side === 'd' ? ' \u2193' : ''));
  const y0 = Math.max(free.top + 4, Math.min(free.bottom - H - 6, cy - H / 2)), x = side === 'l' ? 4 : side === 'r' ? view.w - e.w - 4 : Math.max(4, Math.min(view.w - e.w - 4, cx - e.w / 2)), at: [number, number][] = []; for (let d = 0; d < free.bottom - free.top; d += 14) at.push([x, y0 - d], [x, y0 + d]); show(e, lay(e.w, at, full)); }

if (RIVER) { AFTER.push(G => { try { step(G); } catch (e) { reportErr(e); } });
  if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __boards: () => ({ slips: list, judged, on: [...Object.values(boards), edge!].filter(b => b && b.el.style.visibility !== 'hidden').map(b => { const q = b.el.getBoundingClientRect(); return { id: b.id, text: b.text, site: b.site, edge: b === edge, box: [q.left, q.top, q.width, q.height] }; }) }), __names: (on: boolean) => { NAMES.off = !on; } }); }
