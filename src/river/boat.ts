// The boat that brings racks, generators and chillers to the far bank (docs/ideas/WAYS.md), and the jetty it ties up at. It
// comes from the right, lies in front of the meadow while it is unloaded, and goes back the way it came; it never passes the
// bridge. Looks only: what was bought works when the rules say so.
import type { Ctx } from '../ui/canvas.ts';
import { COL, LOOK } from '../ui/colours.ts';
import { LAY, TS, isBuilt } from '../ui/layout.ts';
import { alpha, hash } from '../ui/paint.ts';
import { into, pic, ready } from '../study/folk.ts';
import { AT, JETTY, RIVER } from './plan.ts';
import type { P } from './plan.ts';
import { GLOWS, LIGHTS, MOVERS, STANDS } from './stands.ts';
import { TAPS, gone, setOut } from './vehicles.ts';
import { BOATS, KINDS, along, newPort, order, says, step } from './cargo.ts';
import type { Goods, Load } from './cargo.ts';
import type { Look } from '../study/folk.ts';
import { SHIRT, pop } from '../ui/people.ts';
import { setOff, walkAll, whereNow } from './hands.ts';
import type { Hand } from './hands.ts';
import { fromJetty } from '../ui/walks.ts';
import { note } from '../ui/notes.ts';
import { OR2 } from '../ui/state.ts';
import { COMES } from '../ui/world.ts';

const TILT = 20 * Math.PI / 180, SIZE: Record<Goods, number> = { rack: .5, generator: .42, chiller: .42 };

const L = LOOK.river, there = () => isBuilt('servers');
/** The jetty, once there is a server room to bring anything to: planks on posts, from the bank out to the boat's side. */
STANDS.push({ key: () => there() ? 'j' : '', boxes: () => there() ? [[JETTY.x0 - .3, JETTY.y0, JETTY.x1 - JETTY.x0 + .6, 3]] : [],
  paint: (c, near) => { if (!there() || !near(JETTY.x0 + .7, JETTY.y0 + 1, 3)) return; const { x0, x1, y0, y1 } = JETTY, w = x1 - x0; c.fillStyle = alpha('void', .45); c.fillRect((x0 + .22) * TS, (y0 + .3) * TS, w * TS, (y1 - y0 - .3) * TS);
    c.fillStyle = L.post; for (const x of [x0 + .1, x1 - .22]) for (let y = y0 + .15; y < y1 - .6; y += .7) c.fillRect(x * TS, y * TS, .14 * TS, .55 * TS); // its legs, in the water
    for (let y = y0, i = 0; y < y1; y += .27, i++) { c.fillStyle = L.deck[Math.floor(hash(i * 7 + 3) * 3)]; c.fillRect(x0 * TS, y * TS, w * TS, .24 * TS); c.fillStyle = alpha('void', .5); c.fillRect(x0 * TS, (y + .24) * TS, w * TS, .03 * TS); }
    c.fillStyle = L.post; c.fillRect(x0 * TS, y0 * TS, w * TS, .05 * TS); for (const [x, y] of [[x0 - .06, y0 + .1], [x1 - .14, y0 + .1], [x0 - .06, y0 + 1.1]] as P[]) { c.fillStyle = L.post; c.fillRect(x * TS, (y - .38) * TS, .2 * TS, .48 * TS); c.fillStyle = L.rail; c.fillRect(x * TS, (y - .42) * TS, .2 * TS, .12 * TS); } } }); // bollards

/** The middle of a boat of this size as it lies at the jetty. */
export const berth = (size: number): P => [JETTY.stern[0] - Math.cos(TILT) * BOATS[size].long / 2, JETTY.stern[1] - Math.sin(TILT) * BOATS[size].long / 2];
/** Draws the boat with its middle at (x, y) and what is left of its cargo. Its bow is to the west both ways: it backs out as it came, for there is no room to turn between the banks and the bridge. */
export function drawBoat(c: Ctx, x: number, y: number, size: number, cargo: Goods[]) { if (!ready) return; const { at, long } = BOATS[size], aft = long / 2 - .7; LIGHTS.push([x + Math.cos(TILT) * aft, y + Math.sin(TILT) * aft - .2]);
  into(c, () => { pic(c, 'r_boat' + size, x, y); cargo.slice(0, at.length).forEach((g, i) => { const d = at[i]; pic(c, g, x + Math.cos(TILT) * d, y + Math.sin(TILT) * d - .2, false, SIZE[g]); }); }); }

/** By night: the lamp on its cabin keeps the deck and what stands on it bright, and lies on the water beside it. Drawn over the dark, so what stands before the boat (Abstraction, once it is up) is left out. */
function lamp(c: Ctx, night: number, x: number, y: number, size: number, cargo: Goods[]) { const r = LAY[AT.arc], long = BOATS[size].long, X = (x + Math.cos(TILT) * (long / 2 - .7)) * TS, Y = (y + Math.sin(TILT) * (long / 2 - .7) - .3) * TS, R = 2.4 * TS; c.save();
  if (isBuilt(AT.arc)) { c.beginPath(); c.rect((x - 8) * TS, (y - 8) * TS, 16 * TS, (r.y - 1 - y + 8) * TS); c.rect((r.x + r.w) * TS, (y - 8) * TS, 8 * TS, 16 * TS); c.clip(); }
  c.globalAlpha = .6 * night; drawBoat(c, x, y, size, cargo); LIGHTS.pop(); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; const q = c.createRadialGradient(X, Y, 0, X, Y, R); q.addColorStop(0, alpha('lamp', .42 * night)); q.addColorStop(.35, alpha('lamp', .16 * night)); q.addColorStop(1, alpha('lamp', 0)); c.fillStyle = q; c.fillRect(X - R, Y - R, 2 * R, 2 * R);
  c.strokeStyle = COL.lamp; c.lineWidth = .06 * TS; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const u = (-.5 + hash(i + 11) * .55) * long, v = -.95 - hash(i + 31) * .9, wx = x + Math.cos(TILT) * (u + long * .25) - Math.sin(TILT) * v, wy = y + Math.sin(TILT) * (u + long * .25) + Math.cos(TILT) * v, w = .12 + .2 * hash(i + 51); c.globalAlpha = night * (.5 - .3 * hash(i + 31)); c.beginPath(); c.moveTo((wx - w) * TS, wy * TS); c.lineTo((wx + w) * TS, wy * TS); c.stroke(); } c.restore(); }
/* ---- the trip ---- */
const port = newPort(), AWAY: P = [37.5, 27.2], BEND: P = [29, 24.7]; // where it is out of sight of home, and where it leaves the middle of the river for the jetty
const curve = (a: P, m: P, b: P, f: number): P => [0, 1].map(i => a[i] * (1 - f) ** 2 + 2 * m[i] * f * (1 - f) + b[i] * f * f) as P;
/** Bought: it comes by the next boat (world.ts, hwCheck). */
export function send(add: Partial<Load>) { order(port, add); }
/** A save was loaded in place: what is there was not just delivered. */
export function quietPort() { Object.assign(port, newPort()); hands.length = 0; gone('boat'); }
const hands: Hand[] = [], ROOM: Record<Goods, string> = { rack: 'servers', generator: 'power', chiller: 'cooling' }; // who takes the cargo to its room, from the jetty along the path between the servers and the works
/** Where the boat is now, for a tap and for checks: its middle, or null when none is out. */
const place = (): P | null => { const T = port.trip; return T && curve(AWAY, BEND, berth(T.size), along(T)); };
function trip(c: Ctx, dt: number) { if (!there()) return; const T0 = port.trip, e = step(port, dt, () => setOut('boat', true)), T = port.trip;
  if (e === 'gone') gone('boat'); if (e === 'tied' && T) { const n = KINDS.filter(k => T.load[k]); pop(JETTY.stern[0] - 1.4, JETTY.stern[1] - 2.9, n.map(k => '+' + T.load[k] + ' ' + k + (T.load[k] > 1 ? 's' : '')).join('  '), OR2); if (T.load.rack) note('firstBoat'); }
  if (e === 'ashore' && T0) { const g = T0.cargo[T0.ashore - 1], w = fromJetty(ROOM[g]); if (w.length > 1) { hands.push(setOff([[JETTY.x0 + .65, JETTY.y0 + .7], ...w], 'eng', g, SIZE[g])); } }
  const p = place(); if (T && p) drawBoat(c, p[0], p[1], T.size, T.cargo.slice(T.ashore)); walkAll(c, hands, dt); }

if (RIVER) { COMES.goods = send; { const quiet = COMES.quiet; COMES.quiet = () => { quiet?.(); quietPort(); }; } let still: { size: number; cargo: Goods[] } | null = null; MOVERS.push((c, _now, dt) => { if (still) drawBoat(c, ...berth(still.size), still.size, still.cargo); else trip(c, dt); });
  GLOWS.push((c, night) => { const T = port.trip, p = place(); if (still) lamp(c, night, ...berth(still.size), still.size, still.cargo); else if (T && p) lamp(c, night, p[0], p[1], T.size, T.cargo.slice(T.ashore)); });
  TAPS.push((x, y) => { const T = port.trip, p = place(); if (!T || !p) return null; const dx = x - p[0], dy = y - p[1], u = dx * Math.cos(TILT) + dy * Math.sin(TILT), v = -dx * Math.sin(TILT) + dy * Math.cos(TILT); return Math.abs(u) < BOATS[T.size].long / 2 + .3 && v > -1.3 && v < .9 ? says(T) : null; });
  if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __boatStill: (size: number, cargo: Goods[]) => { still = { size, cargo }; }, __boat: () => ({ trip: port.trip && { ...port.trip }, wait: { ...port.wait }, at: place(), hands: hands.map(h => [...whereNow(h), h.g]) }) }); }
