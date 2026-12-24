// The exam room (docs/ideas/FIRST-JOB.md): the building across the road. It stands dark and unnamed until the first room
// improves itself (examRoomLit(), src/sim/exam.ts); then it is lit. Nothing in it is bought or asks for anything: the
// envelopes come from there, each a room's last cards with the player's marks on them. Its wall shows one envelope for
// each training room, opened once that room has passed. A courier walks an envelope over the road (bring()).
import { ROOM_DEFS } from '../sim/logic.ts';
import { examRoomLit, passed } from '../sim/exam.ts';
import { given } from '../sim/waking.ts';
import type { Ctx } from './canvas.ts';
import { rr } from './canvas.ts';
import { COL } from './colours.ts';
import { EXAM_ROOM, GATE_X, LAY, TS, doorOf, spotsOf } from './layout.ts';
import type { Plot } from './layout.ts';
import { alpha } from './paint.ts';
import { act, go, goHome, homeOf, newPerson, people, routeTo, setPeople } from './people.ts';
import type { Person } from './people.ts';
import { desk } from './rooms.ts';
import { PEOPLE, whoIs } from '../river/who.ts';
import { wayFrom } from './walks.ts';
import { s } from './state.ts';

/** The building over the road, in tiles (for checks). */
export const NORTH = { x0: LAY[EXAM_ROOM].x, x1: LAY[EXAM_ROOM].x + LAY[EXAM_ROOM].w, y0: LAY[EXAM_ROOM].y, y1: LAY[EXAM_ROOM].y + LAY[EXAM_ROOM].h };
const CROSS = [3, 3], NONE: number[] = [];

/** The way over the road: the crossing, and the cable under the street once the building is lit. */
export function drawNorth(c: Ctx) {
  // the crossing: zebra stripes over the road on the entrance path's line, and the pavement on the far side
  const ry = -3.6 * TS, x = GATE_X * TS;
  c.fillStyle = COL.kerb; c.fillRect(x - 60, ry - TS * 0.7 - 4, 260, 4);
  c.fillStyle = alpha('paper', 0.18); for (let i = 0; i < 5; i++) c.fillRect(x - 7, ry - TS * 0.62 + i * TS * 0.27, 14, TS * 0.13);
  if (examRoomLit(s)) { // the cable under the street: faint dashes from the lab's north wall to the building
    c.setLineDash(CROSS); c.strokeStyle = alpha('data', 0.35); c.lineWidth = 1;
    c.beginPath(); c.moveTo(x + 10, -TS - 2); c.lineTo(x + 10, -5.4 * TS); c.stroke(); c.setLineDash(NONE);
  }
}
/** An envelope, w wide, at (x, y) in the lab's px: sealed, or opened with its cards standing out of it. */
export function drawEnvelope(c: Ctx, x: number, y: number, w: number, open: boolean) {
  const h = w * .66; if (open) { c.fillStyle = COL.paper2; c.fillRect(x + w * .14, y - h * .35, w * .72, h * .8); }
  c.fillStyle = COL.paper; c.fillRect(x, y, w, h); c.strokeStyle = alpha('void', .45); c.lineWidth = Math.max(.5, w * .05);
  c.beginPath(); if (open) { c.moveTo(x, y); c.lineTo(x + w, y); } else { c.moveTo(x, y); c.lineTo(x + w / 2, y + h * .55); c.lineTo(x + w, y); } c.stroke();
  if (!open) { c.fillStyle = COL.or; c.beginPath(); c.arc(x + w / 2, y + h * .55, w * .11, 0, 7); c.fill(); }
}
/** The wall: an envelope for each training room that has an exam, opened once it has passed, and gone once its lesson has been given to a robot (waking.ts). */
export function drawExamWall(c: Ctx, x: number, y: number, w: number, h: number) {
  const ks = s.st.filter(q => q.built && ROOM_DEFS[q.k].grad).map(q => q.k), cols = Math.max(4, Math.ceil(ks.length / 2)), gw = w / cols, e = Math.min(gw * .62, h * .5);
  c.fillStyle = COL.screen; rr(c, x, y, w, h, 3); c.fill(); c.strokeStyle = COL.rule; c.lineWidth = 1.2; rr(c, x, y, w, h, 3); c.stroke();
  ks.forEach((k, i) => given(s, k) || drawEnvelope(c, x + (i % cols) * gw + (gw - e) / 2, y + h * (i < cols ? .16 : .6), e, passed(s, k)));
}
/** The room in the flat look: the wall, and the desks. */
export function drawExamRoom(c: Ctx, r: Plot) {
  drawExamWall(c, r.x * TS + 8, r.y * TS + 5, r.w * TS - 16, 27);
  spotsOf(EXAM_ROOM).slice(0, 5).forEach(([x, y]) => desk(c, x * TS, y * TS, false, false));
}

/* ---- an envelope crosses the road ---- */
/** Someone on their way with an envelope: the way still to go, and its length. */
interface Walk { p: Person; pts: [number, number][]; len: number; /** Ines (who.ts): from here on she has the envelope, a share of the way */ from?: number }
let walk: Walk | null = null;
/** How fast the courier walks (tiles a second): they set off as far away as the time they have allows. */
const PACE = 2.6;
/** A courier sets off for the point (x, y) in room `id`, to arrive in `sec` seconds. carry() moves them. */
export function bring(id: string, x: number, y: number, sec: number) {
  drop(); if (PEOPLE && fetchIt(id, x, y, sec)) return; const r = LAY[EXAM_ROOM], p = newPerson('courier', EXAM_ROOM, 0, false); p.x = r.x + r.w - .8; p.y = r.y + 2.5; p.cur = EXAM_ROOM;
  let pts: [number, number][] = [[p.x, p.y], ...routeTo(p, id, x, y) as [number, number][]], len = 0; const l = (i: number) => Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  for (let i = 1; i < pts.length; i++) len += l(i);
  let cut = len - PACE * sec; while (cut > 0 && pts.length > 2 && l(1) <= cut) { cut -= l(1); len -= l(1); pts = pts.slice(1); } // they start on the way, not at the door
  if (cut > 0 && pts.length > 1) { const f = Math.min(1, cut / l(1)), [a, b] = [pts[0], pts[1]]; len -= cut; pts[0] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
  p.state = 'walk'; p.led = true; p.path = []; p.then = null; p.dest = id; p.carry = 'set'; walk = { p, pts, len }; setPeople([...people, p]); carry(0);
}
/** Ines is the courier: she goes from wherever she is towards the exam room for half the time, meets the envelope there, and comes back with it. So she is never in two places. False: she isn't in. */
function fetchIt(id: string, x: number, y: number, sec: number): boolean {
  const p = people.find(o => whoIs(o) === 'ines' && !o.leaving); if (!p) return false; type Pts = [number, number][]; const size = (l: Pts) => l.reduce((n, q, i) => i ? n + Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) : 0, 0);
  const far: Pts = [[p.x, p.y], ...routeTo(p, EXAM_ROOM, LAY[EXAM_ROOM].x + 2, LAY[EXAM_ROOM].y + 2) as Pts], out: Pts = [far[0]], door = doorOf(id); let gone = 0, i = 1;
  const back = (): Pts => { const [a, b] = out[out.length - 1]; return [...wayFrom(a, b, id) as Pts, [door.xIn, door.yIn], [x, y]]; };
  for (; i < far.length - 1; i++) { const [a, b] = out[out.length - 1], l = Math.hypot(far[i][0] - a, far[i][1] - b); if (gone + l + size([far[i], ...back()]) > PACE * sec) { const f = Math.max(0, Math.min(1, (PACE * sec - gone - size([[a, b], ...back()])) / 2 / (l || 1))); out.push([a + (far[i][0] - a) * f, b + (far[i][1] - b) * f]); break; } gone += l; out.push(far[i]); }
  const pts = [...out, ...back()], len = size(pts); p.role = 'courier'; p.pose = undefined; p.outside = false; p.icon = null; p.after = p.then = null; p.state = 'walk'; p.led = true; p.path = []; p.dest = id; p.carry = null; walk = { p, pts, len, from: size(out) / len }; carry(0); return true; }
/** She is staff again, at her desk or on her way to it. */
function hers(p: Person, there: boolean) { p.role = 'res'; p.led = false; p.carry = null; p.after = p.then = null; p.icon = null; if (there) { [p.x, p.y] = homeOf(p); p.path = []; p.cur = p.room; p.state = 'work'; } else goHome(p); }
/** The share f (0 to 1) of the way done. At 1 the envelope is put down and the courier goes back. */
export function carry(f: number) {
  if (!walk) return; const w = walk, p = w.p; if (!people.includes(p)) { walk = null; return; }
  let d = Math.max(0, Math.min(1, f)) * w.len;
  for (let i = 1; i < w.pts.length; i++) { const [ax, ay] = w.pts[i - 1], [bx, by] = w.pts[i], l = Math.hypot(bx - ax, by - ay), q = l > 0 ? Math.min(1, d / l) : 1; p.x = ax + (bx - ax) * q; p.y = ay + (by - ay) * q; if (d <= l) break; d -= l; }
  if (w.from != null) p.carry = f > w.from ? 'set' : null;
  if (f < 1) return; walk = null; p.led = false; p.carry = null; p.cur = p.dest || null; p.state = 'work'; const r = LAY[EXAM_ROOM];
  const home = () => PEOPLE && p.room !== EXAM_ROOM ? hers(p, false) : go(p, EXAM_ROOM, r.x + r.w - .8, r.y + 2.5, null, () => setPeople(people.filter(o => o !== p))), more = COURIER.then && COURIER.then(p.cur || '');
  if (more && p.cur) act(p, more.secs, null, () => go(p, p.cur!, more.x, more.y, 'set', () => { p.carry = null; act(p, more.after, null, home); })); else act(p, 1, null, home); // the 3D look may keep them at the table while the envelope is open, then send them to pin it on the wall on their way out

}
/** What the courier does after the envelope is down, if the look has more for them: stay `secs`, then carry it to (x, y) in that room and stay there `after` seconds before going back. */
export const COURIER: { then: ((room: string) => { secs: number; x: number; y: number; after: number } | null) | null } = { then: null };
/** Nobody is on the way any more (a new lab was loaded, or the player skipped ahead). */
export function drop() { walk = null; if (PEOPLE) for (const o of people) if (o.role === 'courier' && o.room !== EXAM_ROOM) hers(o, true); if (people.some(o => o.role === 'courier')) setPeople(people.filter(o => o.role !== 'courier')); } // wherever they are: on the way, at the table or at the wall
/** For checks: the courier, while one is on the way. */
export const courier = () => walk && { x: walk.p.x, y: walk.p.y, carry: walk.p.carry, len: walk.len };
