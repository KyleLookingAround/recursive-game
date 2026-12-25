// The robot workshop on the map (docs/founder/PLAN.md, part 3): the shed by the railway, the two outlines the player taps, the
// robots that walk to them, and the first one's walk into the player's office. The rules decide how many robots there are
// (src/sim/workshop.ts); here each one is walked to where it was sent, and what it builds grows when it gets there. Painted by the
// 3D look (src/study/works.ts, through WORK3). Nothing here changes a number, and nothing here moves the camera by itself.

import { ORDERS, WORKS, buildShed, canShed, firstOut, greeted, machineLearns, onOffer, orderOf, pointAt, sentTo, shedOpen } from '../sim/workshop.ts';
import type { Order, OrderId } from '../sim/workshop.ts';
import { fmt } from '../sim/logic.ts';
import { RESERVED } from '../data/rooms.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { playing } from './bench.ts';
import { evCur } from './events.ts';
import { examBusy } from './exam.ts';
import { PLACES, WORKS_G } from './gardens.ts';
import { gradBusy } from './graduation.ts';
import { LAY, TS, doorOf } from './layout.ts';
import { buzz } from './modals.ts';
import { HOLDS, contentEvent, note } from './notes.ts';
import { DECK, DECKED, HAND, ONCE, onceClose, deck, setOnceTold, shownFor, startOnce, stepOnce, toShow } from './once.ts';
import { LABEL, alpha } from './paint.ts';
import { closeSheet, hint, setSheet, sheet, show } from './panels.ts';
import { $, s } from './state.ts';
import { POINTS, WALK_X, smooth, via as between } from './walks.ts';
import type { P } from './walks.ts';
import { KEEP, RIVER, keepSide, roundCore } from '../river/plan.ts';
import { said as here_ } from '../river/words.ts';

/** On the river (?river) all of this has ground of its own: each place and way below is given twice, today's after the river's. Robots keep to the people's side of the bridge. */
const NODES: Readonly<Record<string, P>> = POINTS, via: typeof between = (...a) => RIVER ? keepSide(between(a[0], a[1]), KEEP.people) : between(...a);
/** A box in tiles. */
export interface Box { x: number; y: number; w: number; h: number }
const F: Box = RIVER ? { x: -14, y: 19.6, w: 12, h: 7.4 } : RESERVED.factory!;
/** The shed's foot on the factory's ground (tiles): its middle, its size, and its four places from west to east. */
export const SHED = { x: F.x + F.w / 2, y: F.y + 2.5, w: 8.4, d: 3 };
export const padX = (i: number) => SHED.x - SHED.w / 2 + (i + .5) * SHED.w / 4;
export const PAD_Y = SHED.y + .55;
/** Where robots wait: rows on the grass of the goods yard, south of the shed. */
export const waitAt = (i: number): P => [F.x + .75 + (i % 10) * 1.0, F.y + 5.75 + ((i / 10) | 0) * .95];
/** The path from the shed to the training block's east door, where the east path begins. */
const FAC: P[] = RIVER ? smooth([[SHED.x, SHED.y + 2.05], [-5, SHED.y + 2.1], [-2.9, 24.7], NODES.yard!]) : smooth([[SHED.x, SHED.y + 2.05], [27.6, SHED.y + 2.05], [26.1, 51], [25.1, 46.8], [23.4, 42.4], [22.1, 38], [22.15, 34.2], NODES.be!]);
/** Where the hedge maze stands, and its hedges: a maze of its own, the same in every lab. `hedges` are in the order they are planted. */
export const MAZE = RIVER ? { x: -10.7, y: 4.75, n: 9, m: 4, door: 1 } : { x: RESERVED.hedgeMaze!.x + .5, y: RESERVED.hedgeMaze!.y - .1, n: 6, m: 6, door: 3 }; // n cells wide, m deep
const cells = (() => { const n = MAZE.n, open = new Set<string>(), seen = new Set<number>([0]), at = [0]; let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  while (at.length) { const c = at[at.length - 1]!, x = c % n, y = (c / n) | 0, go = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a!, y + b!]).filter(([a, b]) => a! >= 0 && b! >= 0 && a! < n && b! < MAZE.m && !seen.has(b! * n + a!)); if (!go.length) { at.pop(); continue; }
    const [a, b] = go[Math.floor(r() * go.length)]!, d = b! * n + a!; seen.add(d); open.add(Math.min(c, d) + ',' + Math.max(c, d)); at.push(d); }
  return open; })();
export const hedges: { way: 'E' | 'N'; x: number; y: number }[] = (() => { const n = MAZE.n, m = MAZE.m, out: { way: 'E' | 'N'; x: number; y: number }[] = [];
  for (let y = 0; y <= m; y++) { for (let x = 0; x < n; x++) if (y === 0 || y === m || !cells.has((y - 1) * n + x + ',' + (y * n + x))) out.push({ way: 'E', x: MAZE.x + x + .5, y: MAZE.y + y });
    if (y < m) for (let x = 0; x <= n; x++) if (x === 0 || x === n && y !== MAZE.door || x > 0 && x < n && !cells.has(y * n + x - 1 + ',' + (y * n + x))) out.push({ way: 'N', x: MAZE.x + x, y: MAZE.y + y + .5 }); }
  return out; })();
/** The way through the maze from its door to a cell, in tiles. */
export function through(to: number): P[] { const n = MAZE.n, from = MAZE.door * n + n - 1, by = new Map<number, number>([[from, -1]]), q = [from]; for (const c of q) for (const d of [c + 1, c - 1, c + n, c - n]) if (cells.has(Math.min(c, d) + ',' + Math.max(c, d)) && !by.has(d)) { by.set(d, c); q.push(d); }
  const out: P[] = []; for (let c = to; c >= 0; c = by.get(c)!) out.unshift([MAZE.x + c % n + .5, MAZE.y + ((c / n) | 0) + .27]); return out; }

/* ---- what is built, and where ---- */
/** A thing robots build: its foot, the box its outline takes and a tap reads, the way there from the block's east door, where they work, and whoever uses it once it is finished. */
interface Site { at: P; box: Box; road: () => P[]; work: P[]; seats: { at: P; way: () => P[] }[]; meet: string }
/** On the river: round the games room's west side to the bank. */
const BY_JETTY: P[] = [NODES.garden || [0, 0], [.3, 25.12], [-.65, 24.5], [-.75, 19.4], [-.2, 18.4], [.75, 18.35]];
const POND = PLACES.find(p => p.id === 'pond') || { x: 0, y: 0 }, HEDGE_DOOR: P = [MAZE.x + MAZE.n + .55, MAZE.y + MAZE.door + .6], GH = RIVER ? { x: 26.05, y: 15.7, w: 4.9 } : RESERVED.glasshouse!, M = NODES;
export const JETTY = { x: RIVER ? 1.6 : POND.x + 1.1, y: RIVER ? 17.85 : POND.y + 1.62, k: .84, step: .62 * .84, w: .84 }, CANOPY = RIVER ? { x: 21, y: 4.85, k: .7 } : { x: 14.25, y: 23.05, k: .7 }, GLASS = { x: GH.x + GH.w / 2, y: GH.y + 2.5 }, TOWER = RIVER ? { x: 23.7, y: 6.6, top: 6.15 } : { x: -3.05, y: 29.35, top: 6.15 };
const lawnTo = (...p: P[]) => () => [...via('be', 'bend', 'east').slice(1), [19.4, 24.55] as P, ...p];
export const SITES: Partial<Record<OrderId, Site>> = {
  jetty: { at: [JETTY.x, JETTY.y], box: DECKED ? { x: DECK.x - DECK.w / 2 - .12, y: DECK.y - DECK.step * (DECK.n - 1) - .3, w: DECK.w + .24, h: DECK.step * (DECK.n - 1) + .6 } : { x: JETTY.x - .6, y: JETTY.y - 1.75, w: 1.2, h: 1.85 }, road: RIVER ? () => [...via('yard', 'garden').slice(1, -1), ...BY_JETTY.slice(1)] : lawnTo([18.9, 23.7]), work: RIVER ? [[-.2, 18.45], [.9, 18.3]] : [[19.55, 23.35], [18.35, 23.05]], meet: RIVER ? 'garden' : 'lawn',
    seats: DECKED ? [DECK.n - 1, DECK.n - 7].map((i, k) => ({ get at() { const q = deck(shownFor('jetty') ?? 0)[i]!, t = q.a * Math.PI / 180; return k ? [q.x - .2 * Math.cos(t), q.y - .2 * Math.sin(t)] as P : [q.x - .12 * Math.sin(t), q.y + .12 * Math.cos(t) + (Math.abs(q.a) > 32 ? .12 : 0)] as P; }, way: () => [NODES.garden!, [-.6, 24.6], [-.6, 19.6], [.2, 18.9], [.9, 18.6], ...deck(shownFor('jetty') ?? 0).slice(0, i).filter((_, j) => j % 3 === 0).map(q => [q.x, q.y] as P)] })) : [[-.2, -1.25], [.22, -.85]].map(([x, y]) => ({ at: [JETTY.x + x!, JETTY.y + y!] as P, way: () => RIVER ? [...BY_JETTY.slice(1), [JETTY.x, JETTY.y + .1]] : [[18.2, 24], [JETTY.x, JETTY.y + .2]] as P[] })) },
  canopy: { at: [CANOPY.x, CANOPY.y], box: { x: CANOPY.x - 1.15, y: CANOPY.y - 1.3, w: 2.3, h: 1.9 }, road: RIVER ? () => [...via('yard', 'bg').slice(1), [22.9, 13.6], [23.3, 9], [22.9, 7.1]] : lawnTo([17.4, 24.5], M.lawn!, [15.9, 23.6]), work: RIVER ? [[23.2, 7.3], [22.4, 6.6]] : [[16.1, 23.3], [15.3, 22.9]], meet: RIVER ? 'stop' : 'lawn',
    seats: [[-.42, -.32], [.42, -.32], [-.42, .52], [.42, .52]].map(([x, y]) => ({ at: [CANOPY.x + x!, CANOPY.y + y!] as P, way: () => [...(RIVER ? [[23.1, 4.6], [23, 6.2]] : [[15.9, 23.75]]), [CANOPY.x + x! + (x! > 0 ? .5 : -.5), CANOPY.y + .75]] as P[] })) },
  maze: { at: [MAZE.x, MAZE.y], box: { x: MAZE.x - .3, y: MAZE.y - .6, w: MAZE.n + .6, h: MAZE.m + .7 }, road: () => RIVER ? [...via('yard', 'bw').slice(1), [-.9, 9.4], HEDGE_DOOR] : [...via('be', 'w4').slice(1), [-2.6, HEDGE_DOOR[1]], HEDGE_DOOR], work: [[HEDGE_DOOR[0] + (RIVER ? .1 : 1), HEDGE_DOOR[1] + (RIVER ? 2.4 : .7)], [HEDGE_DOOR[0], HEDGE_DOOR[1] + .7]], meet: RIVER ? 'bw' : 'w4',
    seats: [0, 14, 21, 31, 33].map(c => ({ at: through(c).at(-1)!, way: () => [HEDGE_DOOR, ...through(c).slice(0, -1)] })) },
  glasshouse: { at: [GLASS.x, GLASS.y], box: { x: GLASS.x - 2.45, y: GLASS.y - 2.2, w: 4.9, h: 3.7 }, road: () => RIVER ? [...via('yard', 'be').slice(1), ...GLASS_WAY.slice(1)] : [...via('be', 'w1', 'east').slice(1), ...GLASS_WAY.slice(1)], work: [[GLASS.x + 2.9, GLASS.y + 1.9], [GLASS.x + 1.4, GLASS.y + 1.9]], meet: RIVER ? 'be' : 'w1',
    seats: [[-1.3, 1.75], [.5, 1.75], [1.5, 1.8]].map(([x, y]) => ({ at: [GLASS.x + x!, GLASS.y + y!] as P, way: () => GLASS_WAY.slice(1, -1) })) },
  tower: { at: [TOWER.x, TOWER.y], box: { x: TOWER.x - 1.15, y: TOWER.y - 1.85, w: 2.3, h: 3 }, road: () => RIVER ? [...via('yard', 'bg').slice(1), [22.9, 13.6], [23.3, 9]] : [...via('be', 'w4').slice(1), [WALK_X, 31.2], [-2.3, 30.95]], work: RIVER ? [[23, 9.2], [23.4, 8.4]] : [[-4.3, 31.3], [-3.3, 31.1]], meet: RIVER ? 'stop' : 'w4', seats: [] } };
const GLASS_WAY: P[] = RIVER ? smooth([NODES.be!, [25, 17.2], [25.6, 19.6], [GLASS.x + .4, GLASS.y + 2.1]]) : smooth([NODES.w1!, [-5, 7.9], [-11, 7.1], [-17, 7], [GLASS.x + .4, GLASS.y + 2.1]]), MAZE_WAY: P[] = RIVER ? [] : [NODES.w4!, HEDGE_DOOR].map(([x, y], i) => i ? [x, y] : [x, HEDGE_DOOR[1]]);
/** What this file can show of an order. */
const shows = (o: Order) => !!SITES[o.id];

/* ---- who walks where ---- */
/** Someone on the way: a robot to its work (`to` an order), to the grass, into the player's office or home again; or one of the two engineers coming down. */
export interface Walker { to: OrderId | 'grass' | 'hello' | 'home' | 'eng'; road: P[]; len: number; d: number; x: number; y: number; a: number; run: number; wait: number; load: boolean; i: number; no: number; back?: boolean; still?: boolean }
export const walkers: Walker[] = [];
/** How many robots have reached each thing: what stands there is as far built as that. */
const here: Partial<Record<OrderId, number>> = {}; let onGrass = 0, whose: unknown = null, gap = 0, sentOut = 0, engs = 0, told = false, risen = 9;
const V = 1.35, OUT = 8; let hallWas = false;
const len = (l: P[]) => l.reduce((n, q, i) => i ? n + Math.hypot(q[0] - l[i - 1]![0], q[1] - l[i - 1]![1]) : 0, 0);
function send(to: Walker['to'], road: P[], load = false, i = 0) { walkers.push({ to, road, len: len(road), d: 0, x: road[0]![0], y: road[0]![1], a: Math.PI / 2, run: 0, wait: 0, load, i, no: ++sentOut }); }
const fromShed = (i = 3): P[] => [[padX(i), PAD_Y + .3], [padX(i), SHED.y + 2.05]];
export const arrived = (id: OrderId) => here[id] || 0;
export const finished = (id: OrderId) => arrived(id) >= orderOf(id).need;
/** Up the long walk and in at the player's door: through the block's hallway to the walk, along it to the first house, and on to the rug, on the visitor's
 *  side of the desk. Never behind it: that place is kept for the end of the story. */
const RUG = [.95, 3.55]; const OFFICE = doorOf('office'), TO_DOOR: P[] = RIVER ? [] : [...fromShed(0), ...FAC.slice(1), ...via('be', 'w4').slice(1), ...via('w4', 'w1', 'walk').slice(1), ...via('w1', 'd:office').slice(1)], HELLO: P[] = [], IN: P[] = [[OFFICE.x, OFFICE.yIn], [LAY.office!.x + (RIVER ? RUG[0] : 1.42), LAY.office!.y + (RIVER ? RUG[1] : 3.32)]]; let DOOR = 0;
/** The way is read as the robot sets out: on the river it bends round the Machine once that stands. */
function hello(): P[] { if (RIVER) TO_DOOR.splice(0, TO_DOOR.length, ...fromShed(3), ...FAC.slice(1), ...via('yard', 'd:office').slice(1)); HELLO.splice(0, HELLO.length, ...TO_DOOR, ...IN); DOOR = len(TO_DOOR); return HELLO; } hello();
/** The first robot stands on the rug now, so the player's figure looks up from the desk to it. */
export const visited = () => walkers.some(q => q.to === 'hello' && !q.back && q.wait > 0);
/** The first robot is at the player's door or inside: no event card opens over it (main.ts). */
export const visiting = () => walkers.some(q => q.to === 'hello' && (q.back ? q.d < q.len - DOOR + .5 : q.d >= DOOR - .5));
/** Something lies over the office, or has the player's eyes: a round, a card, a sheet, a scene. The robot stops at the door until it is gone. */
const covered = () => playing() || !!evCur || examBusy() || gradBusy() || $('modal').classList.contains('show');
const away = (w: Walker['to']) => walkers.some(q => q.to === w);
/** How many robots stand on the line now: the first is missing while it is out. */
export const onLine = () => s.shed ? Math.max(0, s.shed.line - (away('hello') ? 1 : 0)) : 0;
export const waiting = () => onGrass;
export const engineers = () => engs;
/** How far the shed itself has gone up, 0 to 1, just after it is bought. */
export const rise = () => Math.min(1, risen / 3.5);
/** It is going up now: nothing may open over it (main.ts). */
export const rising = () => s.shed?.at != null && rise() < 1;
function move(w: Walker, dt: number) { const by = Math.min(V * dt, w.len - w.d); w.d += by; w.run += by; let t = w.d;
  for (let i = 1; i < w.road.length; i++) { const a = w.road[i - 1]!, b = w.road[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (t <= l && l > 0 || i === w.road.length - 1) { const f = l ? Math.min(1, t / l) : 1; w.x = a[0] + (b[0] - a[0]) * f; w.y = a[1] + (b[1] - a[1]) * f; if (l) w.a = Math.atan2(b[1] - a[1], b[0] - a[0]); return; } t -= l; } }
/** What the loaded lab already has is there: nobody walks for it. A thing finished while its last robots were still walking gets its line in the log now. */
function settle() { walkers.length = 0; for (const o of ORDERS) here[o.id] = sentTo(s, o.id); onGrass = s.shed?.wait || 0; engs = s.shed?.at != null ? 2 : 0; risen = 9; told = s.shed?.at != null; for (const o of ORDERS) if (finished(o.id)) contentEvent({ built: o.id }); }
/** Once a frame. `ran`: the seconds of the lab's time this frame was given. (Read from the lab's own clock, which moves in steps of a tenth, one frame in
 *  five looked fast, and every robot on its way was gone.) */
export function stepWorkshop(dt: number, ran: number) { if (whose !== s) { whose = s; rung = 9; settle(); } if (RIVER && hallWas !== !!s.rooms.hall) { hallWas = !!s.rooms.hall; if (hallWas) for (const q of walkers) { const r = roundCore(q.road); if (r === q.road) continue; const i = r.findIndex((p, k) => p !== q.road[k]), past = q.d >= len(r.slice(0, i)) + 7.1, more = len(r) - q.len; q.road = r; q.len += more; if (past) q.d += more; } } /* whoever is on the way as the Machine's hall goes up goes round it */
  stepOnce(dt, arrived('jetty') > 0); const w = s.shed, fast = ran > dt * 2.5; if (!w || w.at == null) { risen = 0; engs = 0; return; }
  risen += dt; rung += dt; if (!told) { told = true; hint('Tap a dashed outline on the map: the robots will build that.'); }
  if (fast) { const busy = walkers.filter(q => q.to !== 'hello'); for (const q of busy) walkers.splice(walkers.indexOf(q), 1); for (const o of ORDERS) if (arrived(o.id) < sentTo(s, o.id)) arrive(o.id, sentTo(s, o.id), false); onGrass = w.wait; engs = 2; } // at several times the speed nobody could be followed: they are where they were sent
  gap -= dt; const out = walkers.length;
  if (engs + walkers.filter(q => q.to === 'eng').length < 2 && s.rooms.servers && gap <= 0) { gap = .9; const i = engs + walkers.filter(q => q.to === 'eng').length; send('eng', [...(RIVER ? via('d:servers', 'yard') : via('d:servers', 'be', 'east')), ...FAC.slice().reverse().slice(1), engAt(i)], false, i); }
  let pending = false; for (const o of ORDERS) { const n = walkers.filter(q => q.to === o.id).length; if (arrived(o.id) + n < sentTo(s, o.id)) { if (!shows(o)) { here[o.id] = sentTo(s, o.id); continue; } if (out < OUT && gap <= 0) { gap = 1.3; const from = onGrass > w.wait ? [waitAt(--onGrass), [waitAt(onGrass)[0], SHED.y + 2.05] as P] : fromShed(); send(o.id, [...from, ...FAC.filter(q => RIVER ? q[0] > from[1]![0] : q[0] < Math.min(27.6, from[1]![0])), ...SITES[o.id]!.road()], true); } pending = true; break; } }
  if (onGrass > w.wait) { if (!pending) onGrass = w.wait; } else if (onGrass + walkers.filter(q => q.to === 'grass').length < w.wait && gap <= 0) { gap = .8; const i = onGrass + walkers.filter(q => q.to === 'grass').length, p = waitAt(i); send('grass', [...fromShed(), [p[0], SHED.y + 2.05], p], false, i); }
  // the first robot, once: it waits for a quiet moment, and stops at the door while anything lies over the office
  if (w.made >= 1 && w.hello !== 2 && !away('hello') && !playing() && !examBusy() && !gradBusy()) { greeted(s, 1); send('hello', hello().slice()); }
  for (let i = walkers.length - 1; i >= 0; i--) { const q = walkers[i]!; q.still = q.to === 'hello' && !q.back && (q.d >= q.len || q.d < DOOR && q.d + V * dt >= DOOR && covered()); if (q.d < q.len) { if (!q.still) move(q, dt); continue; }
    if (q.to === 'hello' && !q.back) { q.a = 0; if (q.wait > 0 && covered()) continue; if ((q.wait += dt) < 6) continue; greeted(s, 2); q.back = true; q.road = q.road.slice().reverse(); q.d = 0; continue; }
    walkers.splice(i, 1); if (q.to === 'grass') onGrass++; else if (q.to === 'eng') engs++; else if (q.to !== 'home' && q.to !== 'hello') arrive(q.to, arrived(q.to) + 1, true); } }
const DONE: Partial<Record<OrderId, string>> = { jetty: 'The jetty is finished. The pond has somewhere to stand.', canopy: 'The roof at the coffee cart is up. Lunch is outside now.', maze: 'The hedge maze is planted. People go in, and most come out.', glasshouse: 'The glasshouse is finished. Something in it is already growing.', tower: 'The bell tower is finished. It will ring once for each room that passes.' };
let rung = 9; /** A room has passed its exam: the bell swings once. */ export function ring() { if (finished('tower')) rung = 0; }
/** The bell's tilt now, in radians. */ export const swing = () => rung > 5 ? 0 : .55 * Math.sin(rung * 4.2) * Math.exp(-rung * .75);
function arrive(id: OrderId, n: number, seen: boolean) { here[id] = n; if (!finished(id)) return; contentEvent({ built: id }); /* its line in the log */ hint(DONE[id] || 'The robots have finished ' + orderOf(id).name + '.');
  if (seen) for (let i = 0; i < 3; i++) { const r = [...SITES[id]!.road().slice().reverse(), ...FAC.slice().reverse().slice(1), ...fromShed().reverse()]; r[0] = SITES[id]!.work[i % 2]!; send('home', r); walkers[walkers.length - 1]!.wait = 0; walkers[walkers.length - 1]!.d = -i * 1.2; } }
/** Where the two engineers stand: at each end of the line. */
export const engAt = (i: number): P => [SHED.x + (i ? 1 : -1) * (SHED.w / 2 - .3), SHED.y + 1.05];
/** The robots at work on something: up to three, each carrying from the pile to the edge of it and going back for more. */
export function workers(now: number): { x: number; y: number; a: number; run: number; load: boolean }[] { const id = s.shed?.on; if (!id || !SITES[id] || finished(id)) return []; const [p, q] = SITES[id]!.work as [P, P], l = Math.hypot(q[0] - p[0], q[1] - p[1]), T = l / .8, out = [];
  for (let i = 0; i < Math.min(3, arrived(id)); i++) { const t = (now / 1000 / T + i * .66) % 2, f = t < 1 ? t : 2 - t, e = f * f * (3 - 2 * f), a = Math.atan2(q[1] - p[1], q[0] - p[0]); out.push({ x: p[0] + (q[0] - p[0]) * e, y: p[1] + (q[1] - p[1]) * e + i * .5, a: t < 1 ? a : a + Math.PI, run: t * l, load: t < 1 }); } return out; }

/* ---- the ground, and who uses what is finished ---- */
/** The finished jetty's boards, [x, y, w, h] in tiles: the one dry way over the water (null until it is finished). */
export const boards = () => DECKED ? finished('jetty') ? (L => { const x = Math.min(...L.map(q => q.x)) - DECK.w / 2, y = Math.min(...L.map(q => q.y)) - .3; return [x, y, Math.max(...L.map(q => q.x)) + DECK.w / 2 - x, DECK.y + .3 - y]; })(deck(shownFor('jetty') ?? 0)) : null : finished('jetty') ? [JETTY.x - JETTY.w / 2, JETTY.y - 3 * JETTY.step, JETTY.w, 3 * JETTY.step] : null;
/** Everything about the workshop the ground's picture depends on. */
const begun = (id: OrderId) => arrived(id) > 0 || onOffer(s).some(o => o.id === id);
{ WORKS_G.key = () => s.shed ? '|w' + (s.shed.at != null ? 1 : 0) + (begun('maze') ? 'm' : '') + (begun('glasshouse') ? 'g' : '') + (begun('tower') ? 't' : '') : '';
WORKS_G.paths = () => s.shed?.at == null ? [] : [FAC, ...(begun('maze') && !RIVER ? [MAZE_WAY] : []), ...(begun('glasshouse') ? RIVER ? [between('bg', 'be'), GLASS_WAY] : [GLASS_WAY] : [])];
WORKS_G.clear = () => { if (!s.shed) return []; const out = [[F.x - 1, F.y - 1.5, F.w + 2, F.h + 4]]; for (const id of ['maze', 'glasshouse', 'tower'] as OrderId[]) if (s.shed.at != null && begun(id)) { const b = SITES[id]!.box; out.push([b.x, b.y, b.w, b.h]); } return out; };
for (const id of ['jetty', 'canopy', 'maze', 'glasshouse'] as OrderId[]) { const S = SITES[id]!, [x, y] = S.at; PLACES.push({ id, x, y, box: [S.box.x - x, S.box.y - y, S.box.x + S.box.w - x, S.box.y + S.box.h - y], seats: S.seats.map(q => [q.at[0] - x, q.at[1] - y] as [number, number]), open: () => { if (DECKED && id === 'jetty') SITES.jetty!.seats.forEach((q, i) => { const p = PLACES.find(o => o.id === 'jetty')!.seats[i]!, a = q.at; p[0] = a[0] - x; p[1] = a[1] - y; }); /* they sit where its planks went */ return !!s.shed && whose === s && finished(id); },
  road: (from, i) => [...via(from ? 'd:' + from : 'gate', S.meet), ...S.seats[i]!.way(), S.seats[i]!.at] }); } }

/* ---- the player's hand ---- */
export const FACTORY: Box = { x: SHED.x - SHED.w / 2 - .2, y: SHED.y - 3, w: SHED.w + .4, h: 4.8 };
/** What a look at the shed must show: its ground, the name over the roof, and the price under the plot. */
export const FACTORY_VIEW: Box = { x: FACTORY.x - .6, y: FACTORY.y - 3, w: FACTORY.w + 1.2, h: FACTORY.h + 6.5 };
/** What the workshop has at a point on the map (world px), within `m` of it: the shed, or an outline that can be pointed at. */
export function worksAt(wx: number, wy: number, m: number): 'shed' | OrderId | null { if (!s.shed) return null; const on = (b: Box) => wx > b.x * TS - m && wx < (b.x + b.w) * TS + m && wy > b.y * TS - m && wy < (b.y + b.h) * TS + m;
  if (s.shed.at != null) for (const o of onOffer(s)) if (SITES[o.id] && on(SITES[o.id]!.box)) return o.id; return on(FACTORY) ? 'shed' : null; }
export const worksBox = (id: string): Box => id === 'shed' ? FACTORY : SITES[id as OrderId]!.box;
/** The player has seen the plot, so the badge no longer leads there until the shed can be paid for. */ export const sawPlot = () => { if (shedOpen(s)) s.rv.plotSeen = true; };
/** What the edge badge should point at: the ground until it has been seen once and again while the shed can be bought, or an outline while robots stand about for want of one. */
export function worksBadge(): string | null { return shedOpen(s) ? canShed(s) || !s.rv.plotSeen ? 'shed' : null : s.shed && !s.shed.on && s.shed.wait > 0 ? onOffer(s).find(shows)?.id ?? null : null; }
export function choose(id: OrderId) { const yours = toShow(id); /* asked first: robots that wait on the grass are sent at once */ if (pointAt(s, id) || s.shed?.on === id && yours) { buzz(10); if (yours) startOnce(); } }
/** The player taps one of them. */
export function tapWorks(id: 'shed' | OrderId) { if (id === 'shed' || s.shed?.on === id && !toShow(id)) openWorks(); else choose(id); }
const CARD: Partial<Record<OrderId, string>> = { jetty: 'a jetty on the pond', canopy: 'a roof and tables at the coffee cart', maze: 'the hedge maze', glasshouse: 'the glasshouse', tower: 'the bell tower' };
/** The shed's sheet. Before it is built: its price. After: one sentence, and what is on offer as outlines to tap. */
export function openWorks() { sawPlot(); setSheet({ type: 'works', id: 'shed' }); const built = s.shed?.at != null, two = onOffer(s).filter(shows);
  show('<button class="x" id="xBtn">✕</button><div class="k">' + here_('by the railway') + '</div><h2>Workshop</h2><p id="wkS">' + said() + '</p>' + (built ? two.length ? '<div class="wk">' + two.map(o => '<button class="wko" data-w="' + o.id + '"><span class="wkp" id="wkp_' + o.id + '"></span><b>' + here_(CARD[o.id]!) + '</b><i id="wkn_' + o.id + '">' + count(o) + '</i></button>').join('') + '</div>' : '' : '<button class="btn" id="wkB">' + price() + '</button>')); updWorks(); }
const count = (o: Order) => sentTo(s, o.id) + ' of ' + o.need + ' robots', price = () => (canShed(s) ? 'Build it · $' : 'Needs $') + fmt(s.shed!.price);
const said = () => here_(says());
const says = () => { const w = s.shed!, on = w.on && orderOf(w.on), left = on ? on.need - sentTo(s, on.id) : 0; return (w.at == null ? 'The model can find its way now. It has nothing to walk with. A shed here will make robots, and you say what they build.'
  : w.line < WORKS.crew ? ['None', 'One', 'Two', 'Three'][w.line] + ' of the first four ' + (w.line > 1 ? 'are' : 'is') + ' here. They stay to help make the rest. ' + (on ? 'Then: ' + on.name + '.' : 'Tap what comes then.')
  : on ? 'The robots are building ' + on.name + ': ' + left + ' more to come.' : onOffer(s).some(shows) ? (w.wait ? w.wait + (w.wait === 1 ? ' robot is' : ' robots are') + ' waiting on the grass. ' : '') + 'Tap what they will build.' : (w.wait ? w.wait + (w.wait === 1 ? ' robot is' : ' robots are') + ' waiting on the grass. ' : '') + 'There is no more ground marked out for them yet.') + (machineLearns(s) ? ' The Machine learns from what they built.' : ''); };
function text(id: string, t: string) { const e = document.getElementById(id); if (e && e.textContent !== t) e.textContent = t; }
/** Five times a second, with the other sheets. */
export function updWorks() { if (sheet?.type !== 'works' || !s.shed) return; text('wkS', said()); const b = document.getElementById('wkB') as HTMLButtonElement | null; if (b) { b.disabled = !canShed(s); text('wkB', price()); }
  for (const o of onOffer(s)) { const e = document.querySelector<HTMLElement>('[data-w="' + o.id + '"]'); if (!e) continue; e.classList.toggle('on', s.shed.on === o.id); text('wkn_' + o.id, count(o)); const p = $('wkp_' + o.id); if (WORK3.card && !p.firstChild) { const c = WORK3.card(o.id); if (c) p.append(c); } } }
/** The auto camera's own timed look at a place (lookAtPlace, world.ts): it comes home by itself. */ let lookOnce: ((b: Box) => void) | null = null; export function setLookOnce(f: typeof lookOnce) { lookOnce = f; }
let flyBox: ((b: Box) => void) | null = null; /** The map's own camera, for a card tapped in the sheet: the player asked to go there. */ export function setFly(f: typeof flyBox) { flyBox = f; }
$('sheet').addEventListener('click', e => { if (sheet?.type !== 'works') return; const b = (e.target as HTMLElement).closest('button'); if (!b) return;
  if (b.id === 'wkB') { if (buildShed(s)) { buzz([20, 30, 40]); closeSheet(); lookOnce?.(FACTORY_VIEW); } } else if (b.dataset.w) { const id = b.dataset.w as OrderId; const show = toShow(id); closeSheet(); choose(id); if (!show) flyBox?.(SITES[id]!.box); } });

setOnceTold(hand => { if (hand) note('onceShown'); const L = deck(shownFor('jetty') ?? 0).slice(0, HAND.close).reverse().map(q => [q.x, q.y] as P); send('home', [...L, ...SITES.jetty!.road().slice().reverse(), ...FAC.slice().reverse().slice(1), ...fromShed().reverse()]); }); // and it goes home over its own planks
if (ONCE) { const also = HOLDS.of; HOLDS.of = id => id === 'builtJetty' /* it says that nobody had to show them */ || !!also?.(id); }

/* ---- drawn over the night: outlines and their words ---- */
/** The look: `ground` paints what stands (under the people), `bits` the robots and whatever stands before somebody, `card` the picture on a card in the sheet. */
export const WORK3: { ground: ((c: Ctx, now: number) => void) | null; card: ((id: OrderId) => HTMLCanvasElement | null) | null } = { ground: null, card: null };
export function drawWorks(c: Ctx, now: number) { if (s.shed) WORK3.ground?.(c, now); }
/** Under an outline's name: how long until a robot sets out for it, then how many are there. With nothing chosen: how many it takes. */
const sub = (o: Order) => s.shed!.on === o.id && !sentTo(s, o.id) ? 'in ' + Math.max(1, Math.ceil(firstOut(s) / 60)) + ' min' : arrived(o.id) || s.shed!.on === o.id ? arrived(o.id) + ' of ' + o.need : o.need + ' robots';
const names: Record<string, string> = { jetty: 'jetty', canopy: 'roof', maze: 'hedge maze', glasshouse: 'glasshouse', tower: 'bell tower' };
function tag(c: Ctx, x: number, y: number, name: string, sub: string, hot: boolean) { let X = x * TS; const Y = y * TS, h = 11 * LABEL.k, h2 = sub ? 9 * LABEL.k : 0; c.textAlign = 'left'; c.font = LABEL.name; let w = c.measureText(name).width; c.font = LABEL.tag; w = Math.max(w, sub ? c.measureText(sub).width : 0) + 7;
  if (RIVER) { const m = c.getTransform(), edge = (c.canvas.width - m.e) / m.a - 3; if (X < edge && X + w > edge) X = edge - w; } // it keeps itself inside the glass
  c.fillStyle = alpha('void', .75); c.fillRect(X, Y, w, h + h2); c.fillStyle = hot ? COL.or : COL.edge; c.fillRect(X, Y, 1.4, h + h2); c.font = LABEL.name; c.fillStyle = COL.soft; c.fillText(name, X + 4, Y + h - 2.5); if (sub) { c.font = LABEL.tag; c.fillStyle = hot ? COL.or2 : COL.mu; c.fillText(sub, X + 4, Y + h + h2 - 3); } }
function dashed(c: Ctx, b: Box, hot: boolean) { c.setLineDash([5, 4]); c.lineWidth = 1.6; c.strokeStyle = hot ? COL.or : alpha('paper', .62); c.beginPath(); c.roundRect(b.x * TS, b.y * TS, b.w * TS, b.h * TS, 5); c.stroke(); c.setLineDash([]); }
/** `words`: false on the whole campus, where each building goes by one plate (drawSigns, world.ts) and small words can't be read. */
export function drawOutlines(c: Ctx, words: boolean) { if (!s.shed || onceClose()) return; /* while the plank hangs it is the only thing that wants a finger */ c.save();
  if (s.shed.at == null) { const b = FACTORY, ok = canShed(s); c.fillStyle = alpha('or', .06); c.fillRect(b.x * TS, b.y * TS, b.w * TS, b.h * TS); dashed(c, b, true); if (words) tag(c, b.x + .3, b.y + b.h + .15, 'workshop', (ok ? 'build it · $' : 'needs $') + fmt(s.shed.price), ok); }
  else { if (words) tag(c, FACTORY.x + .1, FACTORY.y - .1 - 11 * LABEL.k / TS, 'workshop', '', false); /* over the roof: the grass under the shed is where robots wait */
    for (const o of onOffer(s)) { const S = SITES[o.id]; if (!S) continue; const hot = s.shed.on === o.id; dashed(c, S.box, hot); if (words && (hot || !s.shed.on)) /* with one chosen, the other keeps its outline and gives up its words */ tag(c, S.box.x, o.id === 'jetty' ? S.box.y + S.box.h + .1 : S.box.y - .12 - 20 * LABEL.k / TS, names[o.id]!, sub(o), hot); } }
  c.restore(); }
if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __works: () => ({ walkers: walkers.map(q => ({ to: q.to, x: q.x, y: q.y, back: !!q.back, wait: q.wait, no: q.no, left: q.len - q.d, still: !!q.still })), here: { ...here }, grass: onGrass, line: onLine(), engs, paths: WORKS_G.paths(), sites: Object.fromEntries(Object.entries(SITES).map(([id, q]) => [id, q!.box])), hello: HELLO, plot: FACTORY, boards: boards(), door: OFFICE, visiting: visiting() }), __tapWorks: tapWorks, __openWorks: openWorks });
