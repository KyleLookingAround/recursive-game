// Buying from inside a room (?river&panels; docs/design/PANELS.md, 9 and 10). A tap on a room flies the view into it and brings up a
// dock under the thumb: what the room is doing, a row for each thing it sells, and the way to the next room. What is for sale lies in the
// room as a blueprint, just where it will stand once bought. Every rule and every press is the sheet's own (panels.ts): this file only
// lays them out, so the two can never sell different things. Without the switch it does nothing.
import { AUTO, BUY, bulk, derive, fmt, judgedShare, weighed } from '../sim/logic.ts';
import type { Derived, Station } from '../sim/logic.ts';
import { ROOMUPS, STATION_UPS, keyOf, look, offers, shownUps } from '../sim/offers.ts';
import { into, here, pic, reach } from '../study/folk.ts';
import type { Ctx } from '../ui/canvas.ts';
import { COL } from '../ui/colours.ts';
import { LAY, TS, isBuilt, roomName, siteK } from '../ui/layout.ts';
import { buzz } from '../ui/modals.ts';
import { INSIDE, closeSheet, openRoom, setSheet, show, stepAt, upRow, updSheet } from '../ui/panels.ts';
import { BOARDS3, NAMES } from '../ui/rooms.ts';
import { $, s } from '../ui/state.ts';
import { OVER, cam, inside } from '../ui/world.ts';
import { WARES } from './boards.ts';
import type { Ware } from './boards.ts';
import { PANELS } from './plan.ts';
import { STOCK } from './stands.ts';

/** The rooms that can be gone into so far, in the order the dock steps through them. The others keep their sheets. */
const ROOMS = ['s0', 'grading'];
/** After the dock's words change, how long (ms) its buttons take no press: a second tap must never buy what it did not mean to. */
const CALM = 330;
type Bit = [string, number, number, number];
let picked = '', hot = '', calm = 0, whole = false;
const upsOf = (id: string) => siteK(id) >= 0 ? STATION_UPS : ROOMUPS[id];
const statOf = (id: string) => siteK(id) >= 0 ? s.st[siteK(id)] : null;
/** The way the tags name what a press buys, `n` of it. */
const SAYS: Record<string, (n: number) => string> = { res: () => 'A researcher', agents: n => n > 1 ? n + ' AI agents' : 'An AI agent', desks: () => '2 more desks', graders: () => 'A grader', tier: () => 'Better checks', bots: n => n > 1 ? n + ' auto graders' : 'An auto grader', gradingRoom: () => '3 more desks' };

/* ---- the dock ---- */
function draw(id: string) { const k = siteK(id), x = statOf(id), n = k >= 0 ? k : undefined, at = ROOMS.filter(isBuilt), i = at.indexOf(id), way = (r: string | undefined, l: boolean) => `<button data-go="${r || ''}" ${r ? '' : 'disabled'}>${r ? (l ? '\u2039 ' : '') + roomName(r).replace(' office', '') + (l ? '' : ' \u203a') : ''}</button>`;
  const auto = x && x.auto < 3 && (x.auto > 0 || s.rooms.servers) ? `<div class="up" id="autoRow"><div class="l"><div class="t">Automate the ${AUTO[x.auto].job.toLowerCase()}</div><div class="ds" id="aT"></div></div><button class="c" id="aBtn"></button></div>` : '';
  INSIDE.on = true; show(`<button class="x" id="xBtn" aria-label="Back to the lab">\u2715</button><h2>${roomName(id)}<small id="dkL"></small><button data-more>more</button></h2><p class="rd2" id="dkP"></p><div class="rows">${auto}${shownUps(s, upsOf(id), n).map(u => upRow(keyOf(u, n))).join('')}</div><div class="rooms">${way(at[i - 1], true)}<button data-go="lab">The lab</button>${way(at[i + 1], false)}</div>`
    + (k >= 0 ? '<div hidden><i id="aP"></i><b id="sSk"></b><b id="sF"></b><b id="sG"></b><b id="sJ"></b><b id="sR"></b><b id="sPay"></b></div>' : '')); /* figures the sheet writes and the dock does not show */ }
function enter(id: string): boolean { if (whole || !ROOMS.includes(id) || !isBuilt(id)) { whole = false; return false; }
  const k = siteK(id), first = inside.id !== id; if (first) { picked = hot = ''; calm = performance.now(); } setSheet(k >= 0 ? { type: 'st', k } : { type: 'room', id }); draw(id); inside.id = NAMES.hide = id; inside.foot = $('sheet').offsetTop - $('lab').getBoundingClientRect().top; updSheet(derive(s)); return true; }
/** The row the room needs most, if any of it matters now: what the "next:" line names when that is here, else the dearest that matters. It is the one orange thing. */
function best(id: string, G: Derived): string { const st = stepAt(), k = siteK(id), L = look(s, G), all = [...offers(s, id, L)]; if (st?.at === id && st.btn && all.some(o => o.button === st.btn)) return st.btn; const eased = all.find(o => o.matters && o.button !== 'aBtn' && L.eases.has(o.button.slice(2).split('@')[0])); if (eased) return eased.button; /* what a shortage asks for */ const good = all.filter(o => o.matters); if (good.some(o => o.button === hot)) return hot; if (good.some(o => o.button === 'aBtn')) return 'aBtn';
  const c = (b: string) => weighed(s, b.slice(2).split('@')[0], k >= 0 ? k : undefined, G); return good.sort((a, b) => c(b.button).cmp(c(a.button)))[0]?.button || ''; }
function fill(G: Derived) { const id = inside.id; if (!id || !$('dkP')) return; const k = siteK(id), x = statOf(id), d = k >= 0 ? G.sd[k] : null; hot = best(id, G);
  const tick = (i: number) => x!.auto > i ? '<i class="on">\u2713 ' + AUTO[i].job + '</i>' : '<i>' + AUTO[i].job + '</i>', u = Math.max(0, G.genTotal * (1 - judgedShare(G)));
  $('dkL').textContent = d ? 'lv' + (d.level + 1) : ''; const why = picked && document.getElementById(picked)?.querySelector('.ds')?.textContent;
  const h = why ? why.replace(/</g, '&lt;') : d ? [0, 1, 2].map(tick).join(' &nbsp; ') + '<br>' + fmt(d.gen) + ' runs a second, ' + (d.judged >= d.gen * .995 ? 'every one judged' : Math.round(d.judged / Math.max(1e-9, d.gen) * 100) + '% of them judged') : fmt(G.genTotal - u) + ' of ' + fmt(G.genTotal) + ' runs a second get judged.' + (u >= .5 ? '<br>The other ' + fmt(u) + ' count for nothing.' : '');
  if ($('dkP').dataset.t !== h) { $('dkP').dataset.t = h; $('dkP').innerHTML = h; }
  const a = document.getElementById('aBtn'); if (a && !(a as HTMLButtonElement).disabled) a.textContent = a.textContent!.replace(/^.*\$/, '$'); /* the row has said "automate" */
  for (const e of $('sheet').querySelectorAll<HTMLElement>('.up')) { const b = e.id === 'autoRow' ? 'aBtn' : e.id; e.classList.toggle('hot', b === hot); e.classList.toggle('picked', b === picked); } }
function leave() { if (!inside.id) return; inside.id = NAMES.hide = ''; picked = hot = ''; $('modal').classList.remove('dock'); }

/* ---- the blueprints: where what is for sale will stand ---- */
const key = (id: string) => { const x = statOf(id); return [id, x && [x.res, x.agents, x.lvl, x.auto], s.graders, s.bots, s.tier, s.rlvl.grading].join(); };
/** What only makes way for it, or comes with it. */
const MOVED = /^(chair|boxes|bench_packed)/;
/** What a buy would add to the room: what stands there with it, less what stands there now. The buy is made and taken back within the call. */
function brings(id: string, u: string, n: number): Bit[] { if (!STOCK.of) return []; const x = statOf(id), was = new Set(STOCK.of(id).map(String)), keep = x && { ...x }, all = { graders: s.graders, bots: s.bots, tier: s.tier, grading: s.rlvl.grading };
  try { if (u === 'aBtn') x!.auto++; else for (let i = 0; i < n; i++) BUY[u].buy(s, x as Station); return STOCK.of(id).filter(b => !was.has(String(b)) && !MOVED.test(b[0])) as Bit[]; }
  finally { if (x) Object.assign(x, keep); s.graders = all.graders; s.bots = all.bots; s.tier = all.tier; s.rlvl.grading = all.grading; } }
interface Plan { bits: Bit[]; box: [number, number, number, number]; el?: HTMLCanvasElement; a?: number }
const plans: Record<string, Plan> = {}; let of = '';
function planOf(id: string, b: string, u: string, n: number): Plan | null { const now = key(id); if (of !== now) { of = now; for (const q in plans) delete plans[q]; }
  const q = b + n; if (!plans[q]) { const r = LAY[id], bits = brings(id, u, n).map(([p, x, y, k]): Bit => [p, r.x + x, r.y + y, k]); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [p, x, y, k] of bits) { const [l, t, w, h] = reach(p); x0 = Math.min(x0, x - l * k); y0 = Math.min(y0, y - t * k); x1 = Math.max(x1, x + w * k); y1 = Math.max(y1, y + h * k); }
    if (!bits.length && (u === 'tier' || u === 'aBtn')) { const w = BOARDS3.of?.(id)[0]; if (w) [x0, y0, x1, y1] = [w[0], w[1], w[0] + Math.min(w[2], id === 's0' ? 3.4 : 9), w[1] + w[3]]; } /* what changes the room's own sign, and puts nothing on the floor */ plans[q] = { bits, box: [x0, y0, x1 - x0, y1 - y0] }; }
  return plans[q].box[2] > 0 ? plans[q] : null; }
/** The things in pale blue, as on a plan: their outline whole and themselves faint. Made once at each scale. */
function paint(c: Ctx, p: Plan, strong: boolean) { const m = c.getTransform(), a = m.a, [x, y, w, h] = p.box, E = 3; c.save(); c.globalAlpha = strong ? 1 : .8; if (!p.bits.length) { c.strokeStyle = COL.blueLine; c.lineWidth = 1.2; c.strokeRect((x - .06) * TS, (y - .06) * TS, (w + .12) * TS, (h + .12) * TS); c.restore(); return; }
  if (!p.el || p.a !== a && cam.s === was) { if (!p.bits.every(b => here(b[0]))) { c.restore(); return; } const mk = () => { const e = document.createElement('canvas'); e.width = Math.ceil(w * TS * a) + 2 * E; e.height = Math.ceil(h * TS * a) + 2 * E; return e; }, one = mk(), out = mk(), g = one.getContext('2d')!, o = out.getContext('2d')!;
    g.setTransform(a, 0, 0, a, E - x * TS * a, E - y * TS * a); into(g, () => { for (const [n, bx, by, k] of p.bits) pic(g, n, bx, by, false, k); }); g.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; const flat = mk(), f = flat.getContext('2d')!; f.drawImage(one, 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = COL.blueLine; f.fillRect(0, 0, flat.width, flat.height); { const d = f.getImageData(0, 0, flat.width, flat.height), D = d.data; for (let i = 3; i < D.length; i += 4) D[i] = D[i] > 190 ? 255 : 0; f.putImageData(d, 0, 0); } /* the thing without its shadow */
    for (let i = 0; i < 8; i++) o.drawImage(flat, Math.round(Math.cos(i * Math.PI / 4) * 2), Math.round(Math.sin(i * Math.PI / 4) * 2)); o.globalCompositeOperation = 'destination-out'; o.drawImage(flat, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = .3; o.drawImage(flat, 0, 0); o.globalAlpha = .35; o.globalCompositeOperation = 'source-atop'; o.drawImage(one, 0, 0); p.el = out; p.a = a; }
  const z = 1 / p.a!; c.drawImage(p.el, x * TS - E * z, y * TS - E * z, p.el.width * z, p.el.height * z); c.restore(); }
let was = 0; const shownNow: { p: Plan; strong: boolean }[] = [];
/** What is for sale here and would be seen to stand somewhere, with its price: what can be bought, and what only money holds back. */
function wares(G: Derived): Ware[] { shownNow.length = 0; const id = inside.id; if (!id) return []; const k = siteK(id), n = k >= 0 ? k : undefined, out: Ware[] = [];
  for (const e of $('sheet').querySelectorAll<HTMLElement>('.up')) { const auto = e.id === 'autoRow', b = auto ? 'aBtn' : e.id, u = auto ? 'aBtn' : b.slice(2).split('@')[0], btn = auto ? $<HTMLButtonElement>('aBtn') : e as HTMLButtonElement, rich = !btn.disabled; if (!rich && !e.classList.contains('short') || !rich && auto || e.classList.contains('gfull')) continue;
    const by = auto ? null : bulk(s, u, n, G), p = planOf(id, b, u, by?.n || 1); if (!p) continue; const price = auto ? btn.textContent!.replace(/^.*\$/, '$') : '$' + fmt(by!.cost); shownNow.push({ p, strong: b === hot || b === picked });
    out.push({ id: b, text: (auto ? 'Automate the ' + AUTO[statOf(id)!.auto].job.toLowerCase() : SAYS[u](by!.n)) + '\n' + price, hot: b === hot && rich, picked: b === picked, rich, at: p.box, tap: () => { buzz(8); picked = picked === b ? '' : b; fill(derive(s)); } }); }
  return out.sort((a, b) => +b.hot - +a.hot); }

if (PANELS) { INSIDE.open = enter; INSIDE.shut = leave; INSIDE.upd = fill; WARES.now = wares; OVER.push(c => { if (inside.id) for (const q of shownNow) paint(c, q.p, q.strong); was = cam.s; });
  inside.leave = () => { cam.user = 1; cam.ts = cam.s; cam.ux = cam.x; cam.uy = cam.y; closeSheet(); }; // the player took hold of the map: the dock goes and the view stays where it is
  $('sheet').addEventListener('click', e => { if (!inside.id) return; const b = (e.target as HTMLElement).closest('button'), to = b?.dataset.go; if (b && 'more' in b.dataset) { buzz(8); wholeSheet(inside.id); return; } if (b && b.id !== 'xBtn' && !to && performance.now() - calm < CALM) { e.stopImmediatePropagation(); return; } if (b?.id === 'aBtn') calm = performance.now(); if (to) { buzz(8); if (to === 'lab') closeSheet(); else openRoom(to); } }, true);
}
if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __inside: () => ({ id: inside.id, hot, picked, plans: shownNow.map(q => ({ box: q.p.box, bits: q.p.bits.map(b => b[0]) })) }) });
/** Today's whole sheet for the room, with everything there is to read in it. */
const wholeSheet = (id: string) => { closeSheet(); whole = true; openRoom(id); };
