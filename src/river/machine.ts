// The Machine on the river (docs/design/RIVER.md, part 4): its core in the middle of the way, a cabinet for every training room
// round the walls, the belt that carries the papers in from the south bridge and out over the north one, and its cables from the
// server room. A cart leaves its papers at the south hatch, and another sets off from the north one with what came out. What it says is the rules' own: a cabinet lights when its room improves itself, the core when the Machine is
// switched on, and as many papers come out as there are runs somebody outside still judges. Nothing here explains it.
import type { Ctx } from '../ui/canvas.ts';
import { COL, LOOK } from '../ui/colours.ts';
import { TS, isBuilt } from '../ui/layout.ts';
import { alpha } from '../ui/paint.ts';
import { socketsOf } from '../ui/sockets.ts';
import { s } from '../ui/state.ts';
import { way, lane } from '../ui/walks.ts';
import { into, pic, ready } from '../study/folk.ts';
import { BELT, BRIDGE, CORE, IGNITES, PLOTS, RIVER, SWITCH } from './plan.ts';
import { STANDS } from './stands.ts';
import type { P } from './plan.ts';

const up = () => RIVER && isBuilt('hall'), H = PLOTS.hall;
/** Where the cabinets stand, in tiles: down the west wall and down the east one. The rooms take them in turn, in the order of the rooms. */
const WEST = [1.55, 2.35, 3.15, 3.95, 4.75, 5.55], EAST = [1.95, 2.75, 3.55, 4.35, 5.15];
const against = (y: number, side: number): P => [H.x + H.w / 2 + side * (Math.sqrt((H.w / 2) ** 2 - (y - H.h / 2) ** 2) - .44), H.y + y];
export const CABS: P[] = WEST.flatMap((y, i) => EAST[i] === undefined ? [against(y, -1)] : [against(y, -1), against(EAST[i], 1)]);
const loops = (i: number) => !!s.st[i]?.built && s.st[i].auto >= 3;

/* ---- switching it on ---- */
/** Seconds since the Machine was switched on while the player watched (long past for one that was on already): the cabinets that are lit run up one after the other, and then the core. */
let on = 1e3, was = -1; const RISE = 1.6, CORE_AT = IGNITES - RISE, EACH = (CORE_AT - .3) / 11;
/** How bright the core is, 0 to 1. */
export const blaze = () => !s.machine ? 0 : Math.max(0, Math.min(1, (on - CORE_AT) / RISE));
let seen = 0; function clock(now: number) { const dt = Math.min(.1, Math.max(0, now - seen) / 1e3); seen = now; if (was < 0) was = s.machine; if (!was && s.machine) on = SWITCH.wait ? -1 : 0; else if (!s.machine) on = 1e3; else on = SWITCH.wait ? -1 : on < 0 ? 0 : on + dt; was = s.machine; }

/** What the page lays over a cabinet: a flash as it lights when the Machine is switched on, and a pale frame on a dark one whose room would bring the Machine nearer. Its lights are in its picture. */
function pane(c: Ctx, i: number) { const [x, y] = CABS[i], can = !loops(i) && socketsOf(s)[i], X = (x - .36) * TS, Y = (y - .72) * TS, w = .72 * TS, h = .5 * TS, f = s.machine && loops(i) ? 1 - (on - i * EACH) / .5 : 0;
  if (f > 0 && f <= 1) { c.fillStyle = alpha('lamp', f * .8); c.fillRect(X, Y, w, h); }
  if (can) { c.strokeStyle = can > 1 ? COL.tx : COL.soft; c.lineWidth = can > 1 ? 1.3 : .8; c.strokeRect(X, Y, w, h); } }
/** For the room's picture: each cabinet, dark or lit, and what of that the picture is made again for. */
export const cabs = (): [string, number, number][] => CABS.slice(0, s.st.length).map(([x, y], i) => [loops(i) ? 'r_cab_on' : 'r_cab', x, y]);
export const cabKey = () => cabs().map(q => q[0].length > 5 ? 1 : 0).join('') + (blaze() > 0 ? 'm' : '');
/** Its cable over the floor to the core, with a light running in along it while the Machine is on. */
function cable(c: Ctx, i: number, now: number) { const [x, y] = CABS[i], side = Math.sign(CORE.x - x), d = Math.hypot(CORE.x - x, CORE.y - y), f = (d - CORE.r + .06) / d, a: P = [x + side * .38, y - .38], b: P = [x + (CORE.x - x) * f, y + (CORE.y - y) * f], m: P = [(a[0] + b[0]) / 2, a[1]], lit = loops(i);
  const line = (col: string, w: number) => { c.strokeStyle = col; c.lineWidth = w * TS; c.beginPath(); c.moveTo(a[0] * TS, a[1] * TS); c.quadraticCurveTo(m[0] * TS, m[1] * TS, b[0] * TS, b[1] * TS); c.stroke(); };
  line(LOOK.conduit[0], .15); line(lit ? COL.orDeep : LOOK.conduit[1], .05); if (lit) line(alpha('or', s.machine ? .55 : .3), .09);
  if (lit && s.machine) { const t = (now / 1600 + i / 11) % 1, u = 1 - t; c.fillStyle = COL.lamp; c.beginPath(); c.arc((u * u * a[0] + 2 * u * t * m[0] + t * t * b[0]) * TS, (u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]) * TS, .06 * TS, 0, 7); c.fill(); } }
/** The room's live part: cables and panes, over the room's picture. */
export function hall(c: Ctx, now: number) { clock(now); c.save(); c.lineCap = 'round'; for (let i = 0; i < CABS.length; i++) cable(c, i, now); for (let i = 0; i < CABS.length; i++) pane(c, i); c.restore(); }

/* ---- the belt ---- */
const HATCH = [BELT.y1, BELT.y0], K = .95; // their feet, south and north
let owed = 0; const count = { in: 0, out: 0, last: [] as boolean[] };
/** As many of the papers that go into the core come out as there are runs somebody outside it still judges (the header's "judged"). Until it is switched on all of them do. The misses come at even gaps, not by chance: at 80% every fifth. */
function keeps(judged: number): boolean { count.in++; owed += s.machine ? judged : 1; const out = owed >= 1 - 1e-9; count.last.push(out); if (count.last.length > 60) count.last.shift(); if (out) { owed -= 1; count.out++; } return !out; }
/** A cart brings so many stacks, and they leave the south hatch this far apart (seconds): about one a second, or a gap at every fifth can't be seen (the founder). `line`: what waits in the south hatch; `off`: what has come out, waiting for a cartful. */
const STACKS = 3, EVERY = .95, line: number[] = [], off: number[] = [], papers: { y: number; k: number }[] = [], PACE = 1.7; let next = 0, run = 0;
export function feed(k: number): boolean { if (!up()) return false; for (let i = 0; i < STACKS && line.length < 12; i++) line.push(k); return true; }
/** Moves the belt on by `dt` seconds. Returns the room of a cart that sets off from the north hatch now, or -1. */
export function carry(dt: number, judged: number): number { if (!up()) { line.length = off.length = papers.length = 0; return -1; } next -= dt; if (papers.length) run += dt * PACE;
  if (line.length && next <= 0) { papers.push({ y: HATCH[0] - 1, k: line.shift()! }); next = line.length > 6 ? .7 : EVERY; }
  for (let i = papers.length - 1; i >= 0; i--) { const p = papers[i], y = p.y; p.y -= PACE * dt; if (y > CORE.y && p.y <= CORE.y && keeps(judged)) papers.splice(i, 1); else if (p.y < HATCH[1] + .1) { papers.splice(i, 1); off.push(p.k); } }
  return off.length >= STACKS ? off.splice(0, STACKS)[0] : -1; }
const shown = (y: number) => y < HATCH[0] - 1.1 && y > BELT.under[1] || y < BELT.under[0] && y > HATCH[1] + .1;
/** Draws a cart at either end of the belt, and says whether it did: under the south hatch's hood and into the dark, or coming out behind the north one. */
export function ride(c: Ctx, x: number, y: number, dy: number, cart: () => void): boolean { if (!up() || Math.abs(x - BELT.x) > .5 || dy > -.5 || y > HATCH[0] || y < HATCH[1] - 1.7) return false; const X = BELT.x * TS;
  if (y > HATCH[0] - .7) { const f = (HATCH[0] - y) / .7, w = .34 * K * TS, t = (HATCH[0] - .46 * K) * TS, h = .43 * K * TS; c.save(); c.beginPath(); c.rect(X - w, t, 2 * w, h); c.clip(); cart(); c.fillStyle = alpha('black', Math.min(1, f * 1.3)); c.fillRect(X - w, t, 2 * w, h); c.restore(); }
  else if (y < HATCH[1] - .6) { c.save(); c.beginPath(); c.rect(X - 3 * TS, (HATCH[1] - 4) * TS, 6 * TS, 6 * TS); c.rect(X - .53 * K * TS, (HATCH[1] - 1.2 * K) * TS, 1.06 * K * TS, 3 * TS); c.clip('evenodd'); cart(); c.restore(); } return true; }
/** A stack of papers in a shallow tray. */
function stack(c: Ctx, y: number) { const X = BELT.x * TS, Y = y * TS, u = 1.3 * TS; c.fillStyle = alpha('void', .4); c.fillRect(X - .2 * u, Y - .06 * u, .42 * u, .2 * u);
  for (let i = 0; i < 4; i++) { const o = (i * 7 % 3 - 1) * .015 * u; c.fillStyle = i % 2 ? COL.paper2 : COL.white; c.fillRect(X - .17 * u + o, Y - (.2 + i * .055) * u, .34 * u, .27 * u); c.fillStyle = alpha('void', .25); c.fillRect(X - .17 * u + o, Y + (.055 - i * .055) * u, .34 * u, .02 * u); }
  c.fillStyle = COL.mu; for (const q of [0, 1]) c.fillRect(X - .1 * u, Y - (.31 - q * .07) * u, (q ? .13 : .2) * u, .025 * u); }
/** While the hall is for sale its ground is a building site: a crane at the east side and what has been brought for it, clear of the way over the island. */
function yard(c: Ctx) { into(c, () => { pic(c, 'crate', 14.2, 18.1, false, .9); pic(c, 'crate', 14.75, 18.45, true, .75); pic(c, 'crane', 14.7, 20.9, true, .62); pic(c, 'boxes', 9.9, 21.2, false, .8); }); }
/** The belt, and what rides on it: it moves only while there is something on it. */
export function belt(c: Ctx) { if (!up()) { if (s.rv.site_hall && ready) yard(c); return; } const x = (BELT.x - BELT.w / 2) * TS, w = BELT.w * TS, [a, b] = BELT.under;
  for (const [y0, y1] of [[HATCH[1], a + .1], [b, HATCH[0] - 1.1]]) { const Y = y0 * TS, h = (y1 - y0) * TS; c.fillStyle = alpha('void', .4); c.fillRect(x + .06 * TS, Y, w + .1 * TS, h); c.fillStyle = COL.metal; c.fillRect(x - .05 * TS, Y, w + .1 * TS, h); c.fillStyle = LOOK.conduit[0]; c.fillRect(x, Y, w, h);
    c.strokeStyle = LOOK.conduit[1]; c.lineWidth = w * .86; c.lineCap = 'butt'; c.setLineDash([.05 * TS, .25 * TS]); c.lineDashOffset = run % .3 * TS; c.beginPath(); c.moveTo(BELT.x * TS, Y); c.lineTo(BELT.x * TS, Y + h); c.stroke(); c.setLineDash([]); }
  for (const p of papers) if (shown(p.y)) stack(c, p.y); }

/* ---- what stands still: the hatches, the cables from the server room, and the crane before there is anything ---- */
/** Two thick cables: out of the server room's door, along the path, and up over the bridge along the outside of its east rail. */
function feeds(c: Ctx) { const l = way('servers', 'hall').filter(p => p[1] > H.y + H.h - .1), k = BRIDGE.x + BRIDGE.w / 2; if (l.length < 2) return;
  for (const [by, wd] of [[.42, .13], [.6, .13]]) { const up = l.slice(Math.max(1, l.findIndex(p => Math.abs(p[1] - l[0][1]) > 1.2))), body = lane(up, by).map(([x, y]): P => y < 26 && Math.abs(x - BRIDGE.x) < 1.2 ? [k + .1 + (by - .42), y] : [x, y]), out = l[0][1] - .1 + (by - .42), q: P[] = [[l[0][0] + .1, out], [body[1]![0], out], ...body.slice(1)] /* straight out of the door and round one corner: beside the way's own turn it folded back on itself */; for (const [col, w] of [[alpha('void', .5), wd * 1.7], [LOOK.conduit[0], wd], [LOOK.conduit[1], wd * .35]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = w * TS; c.lineCap = c.lineJoin = 'round'; c.beginPath(); q.forEach(([x, y], i) => i ? c.lineTo(x * TS, y * TS) : c.moveTo(x * TS, y * TS)); c.stroke(); } } }
if (RIVER) STANDS.push({ key: () => up() ? 'm' + (isBuilt('servers') ? 1 : 0) : '', boxes: () => [],
  paint: (c, near) => { if (!up() || !ready) return; if (isBuilt('servers') && near(CORE.x + 2, 27, 11)) feeds(c); into(c, () => { for (const y of HATCH) if (near(BELT.x, y, 2)) pic(c, 'r_hatch', BELT.x, y - .3 * K, false, K); }); } });
if ((window as unknown as { __test?: boolean }).__test && RIVER) Object.assign(window, { __machine: () => ({ belt: papers.map(q => ({ y: q.y, shown: shown(q.y) })), waits: line.length, cabs: CABS, count: { ...count }, blaze: blaze(), core: CORE }) });
