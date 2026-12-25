// Buying from inside a room (?river&panels; docs/design/PANELS.md, 9 and 10). A tap on a room flies the view into it and brings up a
// dock under the thumb: what the room is doing, a row for each thing it sells, and the way to the next room. What is for sale lies in the
// room as a blueprint, just where it will stand once bought. Every rule and every press is the sheet's own (panels.ts): this file only
// lays them out, so the two can never sell different things. Without the switch it does nothing.
import { AUTO, BUY, ROOM_DEFS, bulk, derive, fmt, judgedShare, poolEmpty, weighed } from '../sim/logic.ts';
import type { Derived, Station } from '../sim/logic.ts';
import { ROOMUPS, STATION_UPS, keyOf, look, offers, shownUps } from '../sim/offers.ts';
import { into, here, pic, reach } from '../study/folk.ts';
import type { Ctx } from '../ui/canvas.ts';
import { COL } from '../ui/colours.ts';
import { LAY, TS, isBuilt, roomName, siteId, siteK } from '../ui/layout.ts';
import { buzz } from '../ui/modals.ts';
import { INSIDE, asking, bdDown, closeSheet, openRoom, setSheet, sheet, show, shownAt, tagStep, upRow, updSheet } from '../ui/panels.ts';
import { BOARDS3, NAMES } from '../ui/rooms.ts';
import { DESK_OVER, FILL, compOf } from '../ui/comps.ts';
import { $, s } from '../ui/state.ts';
import { OVER, cam, inside } from '../ui/world.ts';
import { WARES } from './boards.ts';
import type { Ware } from './boards.ts';
import { PANELS } from './plan.ts';
import { STOCK } from './stands.ts';

/** The rooms that sell something, in the order the dock steps through them: your side of the river, over the bridge and round the first green, east to the works, and the second green. */
const ROOMS = ['s0', 'grading', 's10', 'data', 's1', 's2', 's3', 'servers', 's9', 'power', 'cooling', 's4', 's6', 's5', 's7', 's8'];
/** After the dock's words change, how long (ms) its buttons take no press: a second tap must never buy what it did not mean to. */
const CALM = 330;
/** What a row's two lines hold, in letters. Asked of the window only when it changes: asked just after the dock was written, it made the browser lay the page out on the spot, four times a second. */
let long = 0; const measure = () => { long = innerWidth < 380 ? 70 : 82; };
type Bit = [string, number, number, number];
let picked = '', hot = '', calm = 0, whole = false;
const upsOf = (id: string) => siteK(id) >= 0 ? STATION_UPS : ROOMUPS[id];
const statOf = (id: string) => siteK(id) >= 0 ? s.st[siteK(id)] : null;
/* ---- the dock ---- */
let drawn = '';
const rows = (id: string) => { const x = statOf(id); return shownUps(s, upsOf(id), siteK(id) >= 0 ? siteK(id) : undefined).join() + (x ? '|' + x.auto + !!s.rooms.servers : ''); };
function draw(id: string) { drawn = rows(id); const k = siteK(id), x = statOf(id), n = k >= 0 ? k : undefined, at = ROOMS.filter(isBuilt), i = at.indexOf(id), way = (r: string | undefined, l: boolean) => `<button data-go="${r || ''}" ${r ? '' : 'disabled'}>${r ? (l ? '\u2039 ' : '') + roomName(r).replace(' office', '') + (l ? '' : ' \u203a') : ''}</button>`;
  const auto = x && x.auto < 3 && (x.auto > 0 || s.rooms.servers) ? `<div class="up" id="autoRow"><div class="l"><div class="t">${x.auto > 1 ? 'Let it improve itself' : 'Automate the ' + AUTO[x.auto].job.toLowerCase()}</div><div class="ds" id="aT"></div></div><button class="c" id="aBtn"></button></div>` : '';
  INSIDE.on = true; show(`<button class="x" id="xBtn" aria-label="Back to the lab">\u2715</button><h2>${roomName(id)}<small id="dkL"></small><button data-more>more</button></h2><p class="rd2" id="dkP"></p><div class="rows">${auto}${shownUps(s, upsOf(id), n).map(u => upRow(keyOf(u, n))).join('')}</div><div class="rooms">${way(at[i - 1], true)}<button data-go="lab">The lab</button>${way(at[i + 1], false)}</div>`
    + (k >= 0 ? '<div hidden><i id="aP"></i><b id="sSk"></b><b id="sF"></b><b id="sG"></b><b id="sJ"></b><b id="sR"></b><b id="sPay"></b></div>' : '')); /* figures the sheet writes and the dock does not show */ }
function enter(id: string): boolean { if (whole && id === inside.id || !ROOMS.includes(id) || !isBuilt(id)) return false; whole = false;
  const k = siteK(id), first = inside.id !== id; if (first) { picked = hot = ''; calm = performance.now(); away.at = -1e9; } setSheet(k >= 0 ? { type: 'st', k } : { type: 'room', id }); draw(id); inside.id = NAMES.hide = id; $('lab').classList.add('in'); ground(); updSheet(derive(s)); return true; }
/** Where the dock begins, and whether it goes from side to side (on a wide screen the map is seen beside it, and under "more"). */
function ground() { const e = $('sheet'); inside.foot = e.offsetTop - $('lab').getBoundingClientRect().top; inside.covers = !whole && e.offsetWidth >= innerWidth; }
/** The row the room needs most, if any of it matters now: what the map's orange tag names when that is here, else the dearest that matters. It is the one orange thing. */
function best(id: string, G: Derived): string { const st = tagStep(G), k = siteK(id), L = look(s, G), all = [...offers(s, id, L)]; if (st?.at === id && st.btn && all.some(o => o.button === st.btn)) return st.btn; const eased = all.find(o => o.matters && o.button !== 'aBtn' && L.eases.has(o.button.slice(2).split('@')[0])); if (eased) return eased.button; /* what a shortage asks for */ const good = all.filter(o => o.matters); if (good.some(o => o.button === hot)) return hot; if (good.some(o => o.button === 'aBtn')) return 'aBtn';
  const c = (b: string) => weighed(s, b.slice(2).split('@')[0], k >= 0 ? k : undefined, G); return good.sort((a, b) => c(b.button).cmp(c(a.button)))[0]?.button || ''; }
/** What the dock says of a room that serves the others: what is used of what there is, then what is left, or what running short does. */
const left = (n: number, of: number, what: string, spare: string, short: string) => fmt(n) + ' of ' + fmt(of) + what + '<br>' + (n > of ? short : fmt(of - n) + spare);
const FACTS: Record<string, (G: Derived) => string> = {
  grading: G => { const u = Math.max(0, G.genTotal * (1 - judgedShare(G))); return fmt(G.genTotal - u) + ' of ' + fmt(G.genTotal) + ' runs a second judged.' + (u >= .5 ? '<br>The other ' + fmt(u) + ' count for nothing.' : ''); },
  servers: G => left(asking(G), G.compute, ' compute in use', ' spare', 'Agents and graders wait for racks.'),
  power: G => left(G.eDemand, G.eSupply, ' MW in use', ' MW spare', 'Racks slow down for want of power.'),
  cooling: G => left(G.wDemand, G.wSupply, ' L/s of water in use', ' L/s spare', 'Racks run hot and break.'),
  data: G => fmt(G.dNeed) + ' TB used a second, ' + fmt(G.dSupply) + ' come in<br>' + (G.dNeed > G.dSupply && s.data <= 0 ? 'Out of data: training waits.' : fmt(s.data) + ' TB stored, ' + Math.round((1 - G.mess) * 100) + '% of it clean') };
/** As many whole sentences of a row's words as the dock's two lines hold; at least the first. */
const whole2 = (t: string) => t.split(/(?<=[.!?])\s+/).reduce((a, q) => !a ? q : (a + ' ' + q).length <= 92 ? a + ' ' + q : a, '');
/** Whoever a room hires, and the row that makes room for more of them. */
const DESKS: Record<string, string> = { res: 'desks', graders: 'gradingRoom', curators: 'dataRoom', engineers: 'serverRoom' };
/** Why nobody can be hired by row `b` now, in the slip's words; '' when somebody can, or it hires nobody. */
function noRoom(id: string, b: string): string { const u = b.slice(2).split('@')[0], U = BUY[u], x = statOf(id) as Station; if (!DESKS[u] || !U || U.ok(s, x)) return ''; return u === 'res' && poolEmpty(s) ? 'Nobody left to hire' : 'No desk free'; /* with nobody left, room for more would not help */ }
/** A hire that was turned away: its words stand in the room a while, and what makes room is read out in the dock. */
let away = { text: '', at: -1e9 }; const AWAY = 5000;
function refuse(id: string, b: string, text: string) { buzz(8); away = { text, at: performance.now() }; const [u, k] = b.slice(2).split('@'), more = 'u_' + DESKS[u] + (k ? '@' + k : ''); picked = text === 'No desk free' && document.getElementById(more) ? more : ''; fill(derive(s)); }
function fill(G: Derived) { const id = inside.id; if (!id || whole || !$('dkP')) return; const k = siteK(id), x = statOf(id), d = k >= 0 ? G.sd[k] : null; hot = best(id, G);
  const tick = (i: number) => x!.auto > i ? '<i class="on">\u2713 ' + AUTO[i].job + '</i>' : '<i>' + AUTO[i].job + '</i>';
  $('dkL').textContent = d ? 'lv' + (d.level + 1) : ''; const why = picked && document.getElementById(picked)?.querySelector('.ds')?.textContent;
  const h = why ? whole2(why).replace(/</g, '&lt;') : d ? [0, 1, 2].map(tick).join(' &nbsp; ') + '<br>' + fmt(d.gen) + (fmt(d.gen) === '1' ? ' run' : ' runs') + ' a second, ' + (d.judged >= d.gen * .995 ? 'every one judged' : Math.round(d.judged / Math.max(1e-9, d.gen) * 100) + '% judged') : FACTS[id]!(G);
  if ($('dkP').dataset.t !== h) { $('dkP').dataset.t = h; $('dkP').innerHTML = h; }
  if (rows(id) !== drawn) { draw(id); updSheet(G); return; } // something new is for sale here, or a step can be taken: its row comes at once
  const a = document.getElementById('aBtn'); if (a && !(a as HTMLButtonElement).disabled) a.textContent = a.textContent!.replace(/^.*\$/, '$'); /* the row has said "automate" */
  for (const e of $('sheet').querySelectorAll<HTMLElement>('.up')) { const b = e.id === 'autoRow' ? 'aBtn' : e.id, w = e.querySelector<HTMLElement>('.ds'); if (w) brief(w); const no = noRoom(id, b); e.classList.toggle('none', !!no); if (no) { (e as HTMLButtonElement).disabled = false; e.dataset.full = no; } else delete e.dataset.full; /* a hire that finds no desk still takes a tap: it is answered in the room */ e.classList.toggle('hot', b === hot); e.classList.toggle('picked', b === picked); } }
/** A sentence too long for a row's two lines gives up what stands in brackets, then what follows its last colon: never half a sentence. */
function brief(e: HTMLElement) { const n = e.firstChild; if (!n || n.nodeType !== 3 || n.textContent!.length <= long) return; let q = n.textContent!.replace(/ \([^)]*\)/g, ''); const i = q.lastIndexOf(': '); if (q.length > long && i > 20) q = q.slice(0, i) + '.'; if (q !== n.textContent) n.textContent = q; }
/** A sheet closed: the way out of the room. */
function leave() { if (!inside.id) return; whole = inside.covers = false; inside.id = NAMES.hide = ''; $('lab').classList.remove('in'); picked = hot = ''; $('modal').classList.remove('dock'); }

/* ---- the blueprints: where what is for sale will stand ---- */
const key = (id: string) => { const x = statOf(id); return [id, x && [x.res, x.agents, x.lvl, x.auto], s.graders, s.bots, s.tier, s.racks, s.engineers, s.gpu, s.gens, s.chillers, s.recyc, s.curators, s.licenses, s.crawlers, Object.values(s.rlvl)].join(); };
/** What only makes way for it, or comes with it; so do the things a room has made, which move aside for a desk. */
const MOVED = /^(chair|boxes|bench_packed)/;
/** Buys that put nothing on the floor and make new what stands there: outlined on that. */
const AGAIN: Record<string, string> = { gpu: 'rack', recyc: 'chiller' };
/** A desk still wrapped is drawn as the desk it is. */
const shape = (n: string) => { if (!n.startsWith('desk_new')) return n; const kind = n.slice(9); return (DESK_OVER[kind] ? 'desk_off' : 'desk_n') + (kind && '_' + kind); };
/** What a buy would add to the room: what stands there with it, less what stands there now. The buy is made and taken back within the call. */
function brings(id: string, u: string, n: number): Bit[] { if (!STOCK.of) return []; const k0 = siteK(id), x = statOf(id), was = new Set(STOCK.of(id).map(String)), keep = x && { ...x }, all: Record<string, unknown> = { ...s }, now = s as unknown as Record<string, unknown>, rooms = { ...s.rlvl };
  try { if (u === 'aBtn') x!.auto++; else for (let i = 0; i < n; i++) BUY[u].buy(s, x as Station); const made = k0 >= 0 ? (FILL[ROOM_DEFS[k0].id]?.made || []).map(q => q[0]) : []; if (AGAIN[u]) return STOCK.of(id).filter(b => b[0] === AGAIN[u]) as Bit[]; return STOCK.of(id).filter(b => !was.has(String(b)) && !MOVED.test(b[0]) && !(u !== 'aBtn' && made.includes(b[0]))).map((b): Bit => [shape(b[0]), b[1], b[2], b[3]]); }
  finally { if (x) Object.assign(x, keep); for (const k in now) if (typeof now[k] === 'number') { if (k in all) now[k] = all[k]; else delete now[k]; } Object.assign(s.rlvl, rooms); } }
interface Plan { bits: Bit[]; box: [number, number, number, number]; el?: HTMLCanvasElement; a?: number; fx?: number; fy?: number; on?: [number, number, number, number, number][]; off?: [number, number, number, number, number][] }
const plans: Record<string, Plan> = {}; let of = '';
function planOf(id: string, b: string, u: string, n: number): Plan | null { const now = key(id); if (of !== now) { of = now; for (const q in plans) delete plans[q]; }
  const q = b + n; if (!plans[q]) { const r = LAY[id], bits = brings(id, u, n).map(([p, x, y, k]): Bit => [p, r.x + x, r.y + y, k]); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [p, x, y, k] of bits) { const [l, t, w, h] = reach(p); x0 = Math.min(x0, x - l * k); y0 = Math.min(y0, y - t * k); x1 = Math.max(x1, x + w * k); y1 = Math.max(y1, y + h * k); }
    if (!bits.length && (u === 'tier' || u === 'aBtn')) { const w = BOARDS3.of?.(id)[0]; if (w) [x0, y0, x1, y1] = [w[0], w[1], w[0] + Math.min(w[2], id === 's0' ? 3.4 : 9), w[1] + w[3]]; } /* what changes the room's own sign, and puts nothing on the floor */ plans[q] = { bits, box: [x0, y0, x1 - x0, y1 - y0] }; }
  return plans[q].box[2] > 0 ? plans[q] : null; }
let stood = '', standing: [number, number, number, number, number][] = [];
/** What stands in the room, for its prices to keep off: the room's own thing first, then its robots and desks. */
function stands(id: string) { const now = key(id); if (stood === now) return standing; stood = now; const r = LAY[id], own = siteK(id) >= 0 ? compOf(id).props[0]?.[0] : '', theirs = siteK(id) >= 0 ? FILL[ROOM_DEFS[siteK(id)].id]?.own[1][0] : '';
  return standing = (STOCK.of?.(id) || []).map(([n, x, y, k]) => { const [l, t, w, h] = reach(n).map(q => q * k); return [r.x + x - l, r.y + y - t, l + w, t + h, n === own || n === theirs ? 2 : 1]; }); }
const keepOff = (p: Plan, id: string) => p.off && p.on === stands(id) ? p.off : (p.on = stands(id), p.off = [...p.on, ...p.bits.map(([n, x, y, k]): [number, number, number, number, number] => { const [l, t, w, h] = reach(n).map(q => q * k); return [x - l, y - t, l + w, t + h, .6]; })]);
/** The things in pale blue, as on a plan: their outline whole and themselves faint. Made once at each scale. */
function paint(c: Ctx, p: Plan, strong: boolean) { const m = c.getTransform(), a = m.a, [x, y, w, h] = p.box, E = 3; c.save(); c.globalAlpha = strong ? 1 : .8; if (!p.bits.length) { c.strokeStyle = COL.blueLine; c.lineWidth = 1.2; c.strokeRect((x - .06) * TS, (y - .06) * TS, (w + .12) * TS, (h + .12) * TS); c.restore(); return; }
  const px = x * TS * a + m.e, py = y * TS * a + m.f, fx = px - Math.floor(px), fy = py - Math.floor(py), whole = (v: number) => Math.abs(v - Math.round(v)) < .02; // how far off a whole pixel its corner lies: kept in the picture, so that it is copied and not worked out anew at every frame
  if (!p.el || cam.s === was && (p.a !== a || !whole(px - p.fx!) || !whole(py - p.fy!))) { if (!p.bits.every(b => here(b[0]))) { c.restore(); return; } const mk = () => { const e = document.createElement('canvas'); e.width = Math.ceil(w * TS * a) + 2 * E + 1; e.height = Math.ceil(h * TS * a) + 2 * E + 1; return e; }, one = mk(), out = mk(), g = one.getContext('2d')!, o = out.getContext('2d')!;
    g.setTransform(a, 0, 0, a, E + fx - x * TS * a, E + fy - y * TS * a); into(g, () => { for (const [n, bx, by, k] of p.bits) pic(g, n, bx, by, false, k); }); g.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; const flat = mk(), f = flat.getContext('2d')!; f.drawImage(one, 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = COL.blueLine; f.fillRect(0, 0, flat.width, flat.height); { const d = f.getImageData(0, 0, flat.width, flat.height), D = d.data; for (let i = 3; i < D.length; i += 4) D[i] = D[i] > 245 ? 255 : 0; f.putImageData(d, 0, 0); } /* the thing without its shadow */
    for (let i = 0; i < 8; i++) o.drawImage(flat, Math.round(Math.cos(i * Math.PI / 4) * 2), Math.round(Math.sin(i * Math.PI / 4) * 2)); o.globalCompositeOperation = 'destination-out'; o.drawImage(flat, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = .3; o.drawImage(flat, 0, 0); o.globalAlpha = .35; o.globalCompositeOperation = 'source-atop'; o.drawImage(one, 0, 0); p.el = out; p.a = a; p.fx = fx; p.fy = fy; made++; }
  laid++; if (p.a === a && whole(px - p.fx!) && whole(py - p.fy!)) { c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(p.el, Math.round(px - p.fx!) - E, Math.round(py - p.fy!) - E); } else { const z = 1 / p.a!; c.drawImage(p.el, x * TS - (E + p.fx!) * z, y * TS - (E + p.fy!) * z, p.el.width * z, p.el.height * z); } c.restore(); }
let was = 0, laid = 0, made = 0; const shownNow: { p: Plan; strong: boolean }[] = [];
let onSale: Ware[] = [], asked = -1e9, sold = '';
/** `wares`, asked four times a second and whenever something was bought or picked: at every frame it cost a tenth of the frame. */
function selling(G: Derived): Ware[] { const now = performance.now(), k = inside.id + key(inside.id || 's0') + picked + hot + away.at; if (k !== sold || now - asked > 250 || now < asked) { sold = k; asked = now; onSale = wares(G); } return onSale; }
/** A press on a price or a blueprint in the room: what can be paid for is bought, as by its row; what cannot has its words read out. */
function press(b: string, btn: HTMLButtonElement, rich: boolean) { buzz(8); if (rich) { btn.click(); calm = performance.now(); } else { picked = picked === b ? '' : b; fill(derive(s)); } }
/** What is for sale here and would be seen to stand somewhere, with its price: what can be bought, and what only money holds back. */
function wares(G: Derived): Ware[] { shownNow.length = 0; const id = inside.id; if (!id || whole) return []; const k = siteK(id), n = k >= 0 ? k : undefined, out: Ware[] = [], found: Record<string, Plan> = {};
  for (const e of $('sheet').querySelectorAll<HTMLElement>('.up')) { const auto = e.id === 'autoRow', b = auto ? 'aBtn' : e.id, u = auto ? 'aBtn' : b.slice(2).split('@')[0], btn = auto ? $<HTMLButtonElement>('aBtn') : e as HTMLButtonElement, rich = !btn.disabled && !e.dataset.full; if (!rich && !e.classList.contains('short') || !rich && auto || e.classList.contains('gfull')) continue;
    const by = auto ? null : bulk(s, u, n, G), p = planOf(id, b, u, by?.n || 1); if (!p) continue; found[b] = p; const price = auto ? btn.textContent!.replace(/^.*\$/, '$') : '$' + fmt(by!.cost); out.push({ id: b, text: e.querySelector('.t')!.textContent!.replace(/ · .*$/, '') + (by && by.n > 1 ? ' +' + by.n : '') + '\n' + price, hot: b === hot && rich, picked: b === picked, rich, at: p.box, clear: keepOff(p, id), tap: () => press(b, btn, rich) }); }
  out.sort((a, b) => +b.hot - +a.hot); for (const w of out) shownNow.push({ p: found[w.id], strong: w.hot || w.picked });
  if (performance.now() - away.at < AWAY && performance.now() >= away.at) { const r = LAY[id], at = out.find(w => w.id === picked)?.at || [r.x + 1, r.y + r.h / 2, r.w - 2, .1]; out.unshift({ id: 'away', text: away.text, slip: true, hot: false, picked: false, rich: true, at, clear: stands(id), tap: () => {} }); shownNow.unshift({ p: { bits: [], box: [0, 0, 0, 0] }, strong: false }); }
  return out; }

if (PANELS) { measure(); addEventListener('resize', () => { measure(); if (inside.id && !whole) ground(); }); INSIDE.open = enter; INSIDE.shut = leave; INSIDE.upd = fill; WARES.now = selling; INSIDE.other = () => { if (!whole || (sheet?.type === 'st' ? siteId(sheet.k!) : sheet?.id) !== inside.id) leave(); };
  inside.tap = (x, y) => { onSale.find((w, i) => { if (w.slip) return false; const p = shownNow[i].p, on = ([a, b, w, h]: number[]) => x > a - .2 && x < a + w + .2 && y > b - .2 && y < b + h + .2; return p.bits.length ? p.bits.some(([n, bx, by, k]) => { const [l, t, r, d] = reach(n).map(q => q * k); return on([bx - l, by - t, l + r, t + d]); }) : on(p.box); })?.tap(); }; // on the things themselves, not on the floor between them
  $('modal').addEventListener('click', e => { const t = e.target as HTMLElement; if (!whole || !inside.id || !(t.id === 'xBtn' || t.id === 'modal' && bdDown && performance.now() - shownAt > 250)) return; e.stopImmediatePropagation(); const id = inside.id; whole = false; $('modal').classList.remove('show'); openRoom(id); }, true); /* closing "more" comes back to the room */
  OVER.push(c => { if (inside.id) for (const q of shownNow) if (q.p.box[2]) paint(c, q.p, q.strong); was = cam.s; });
  inside.leave = () => { cam.user = 1; cam.ts = cam.s; cam.ux = cam.x; cam.uy = cam.y; closeSheet(); }; // the player took hold of the map: the dock goes and the view stays where it is
  $('sheet').addEventListener('click', e => { if (!inside.id || whole) return; const b = (e.target as HTMLElement).closest('button'), to = b?.dataset.go; if (b && 'more' in b.dataset) { buzz(8); wholeSheet(inside.id); return; } if (b && b.id !== 'xBtn' && !to && performance.now() - calm < CALM) { e.stopImmediatePropagation(); return; } if (b?.dataset.full) { e.stopImmediatePropagation(); refuse(inside.id, b.id, b.dataset.full); return; } if (b?.id === 'aBtn') calm = performance.now(); if (to) { buzz(8); if (to === 'lab') closeSheet(); else openRoom(to); } }, true);
}
if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __order: ROOMS, __inside: () => ({ id: inside.id, hot, picked, whole, laid, made, plans: shownNow.map(q => ({ box: q.p.box, bits: q.p.bits.map(b => b[0]) })) }), __wants: () => { const L = look(s, derive(s)); return ROOMS.filter(isBuilt).flatMap(id => [...offers(s, id, L)].filter(o => o.matters).map(o => [id, o.button])); } }); // what matters and can be paid for now, room by room
/** Today's whole sheet for the room, with everything there is to read in it. */
const wholeSheet = (id: string) => { whole = true; inside.covers = false; $('modal').classList.remove('show'); openRoom(id); }; // `show` gone: it is a new sheet, with its own height
