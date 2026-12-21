// The evals division (founder brief 4 of 21 Dec, 12:11): the second building across the road (its shell and reserved
// plots there from the start, dark and empty), the evals office inside it, and the people who move for it: a grader
// crosses the road to check a fresh held-out set while it is written (the grading office's lost time), then carries
// the set to its training room. Every number of EVALS shows here: each room's leak (its cabinet's seal and the pages
// drifting out), what a leaked set over-reports (the wall screen: famous test against a fresh copy), the refresh under
// way (a dashed outline round its cabinet and a progress bar), and the eval writers at their desks.
import { EVALS } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { rr } from './canvas.ts';
import { COL } from './colours.ts';
import { LAY, SPINE, TS, siteId, spotsOf } from './layout.ts';
import type { Plot } from './layout.ts';
import { FONT, alpha } from './paint.ts';
import { act, go, goHome, idle, newPerson, people, pop, setPeople } from './people.ts';
import type { Person } from './people.ts';
import { desk, mon } from './rooms.ts';
import { s } from './state.ts';

/** The second building's shell (tiles): across the road from the lab, as wide as it. Its door faces the crossing at
   the lab's entrance path (SPINE[0]); its corridor runs along its south wall. */
export const NORTH = { x0: SPINE[0] - 0.45, x1: SPINE[1] + 0.45, y0: -10.5, y1: -4.85 };
/** Plots in the second building that no room uses yet: reserved, drawn empty, so a later room lands in a slot that
   was already there. */
const RESERVED: Plot[] = [{ x: 6, y: -9.9, w: 6, h: 4 }, { x: 12, y: -9.9, w: 6, h: 4 }];
const DASH = [2, 4], CROSS = [3, 3], NONE: number[] = [];

/** The second building, drawn on the lawn before the trees: shell, corridor, reserved plots, the crossing, and the
   cable under the street once the evals office is open ("The cable went under the street before the people did"). */
export function drawNorth(c: Ctx) {
  const X0 = NORTH.x0 * TS, X1 = NORTH.x1 * TS, Y0 = NORTH.y0 * TS, Y1 = NORTH.y1 * TS;
  c.fillStyle = COL.shell; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  c.strokeStyle = COL.shellEdge; c.lineWidth = 2; c.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
  c.fillStyle = COL.corridor; c.fillRect(X0 + 2, (LAY.evals.y + LAY.evals.h) * TS + 2, X1 - X0 - 4, Y1 - (LAY.evals.y + LAY.evals.h) * TS - 4);
  c.fillStyle = COL.corridor; c.fillRect(SPINE[0] * TS - 6, Y1 - 2, 12, 4); // the door, facing the crossing
  c.setLineDash(DASH); c.strokeStyle = COL.corridorDash; c.lineWidth = 1;
  for (const r of RESERVED) c.strokeRect(r.x * TS + 3, r.y * TS + 3, r.w * TS - 6, r.h * TS - 6);
  c.setLineDash(NONE);
  // the crossing: zebra stripes over the road on the entrance path's line, and the pavement on the far side
  const ry = -3.6 * TS, x = SPINE[0] * TS;
  c.fillStyle = COL.kerb; c.fillRect(X0 - 40, ry - TS * 0.7 - 4, X1 - X0 + 80, 4); c.fillRect(x - 6, Y1, 12, ry - TS * 0.7 - 4 - Y1);
  c.fillStyle = alpha('paper', 0.18); for (let i = 0; i < 5; i++) c.fillRect(x - 7, ry - TS * 0.62 + i * TS * 0.27, 14, TS * 0.13);
  if (s.rooms.evals) { // the cable under the street: faint dashes from the lab's north wall to the second building
    c.setLineDash(CROSS); c.strokeStyle = alpha('data', 0.35); c.lineWidth = 1;
    c.beginPath(); c.moveTo(x + 10, -TS - 2); c.lineTo(x + 10, Y1); c.stroke(); c.setLineDash(NONE);
  }
}

/** The seal's colour for a set this leaked: fresh, leaking, mostly read. */
const seal = (lk: number) => lk < 0.25 ? COL.good : lk < EVALS.warn ? COL.or2 : COL.bad;
/** The evals office: its wall screen, a cabinet per training room's held-out set, and desks for the eval writers. */
export function drawEvalsRoom(c: Ctx, r: Plot, now: number, G: Derived) {
  const X = r.x * TS, Y = r.y * TS, W = r.w * TS, ks = s.st.filter(x => x.built).map(x => x.k), n = Math.max(1, ks.length);
  // the wall screen: each room's score on the famous test (orange) against a fresh copy (grey); the gap is the leak
  const sx = X + 8, sy = Y + 5, sw = W - 16, sh = 27, base = sy + sh - 4, top = sy + 9, gw = (sw - 8) / n;
  c.fillStyle = COL.screen; rr(c, sx, sy, sw, sh, 3); c.fill(); c.strokeStyle = COL.rule; c.lineWidth = 1.2; rr(c, sx, sy, sw, sh, 3); c.stroke();
  ks.forEach((k, i) => { const d = G.sd[k], famous = d ? 0.45 + 0.5 * d.skill : 0.5, fresh = famous * (1 - (d ? d.over : 0) / EVALS.over * 0.6), gx = sx + 4 + i * gw;
    c.fillStyle = COL.or; c.fillRect(gx + gw * 0.14, base - famous * (base - top), gw * 0.32, famous * (base - top));
    c.fillStyle = COL.ring; c.fillRect(gx + gw * 0.5, base - fresh * (base - top), gw * 0.32, fresh * (base - top));
    if (famous - fresh > 0.15) { c.fillStyle = COL.bad; c.fillRect(gx + gw * 0.5, base - famous * (base - top), gw * 0.32, 1); } });
  c.fillStyle = COL.rule; c.fillRect(sx + 3, base, sw - 6, 0.8);
  c.font = FONT.tiny; c.fillStyle = COL.or2; c.fillText('famous', sx + 4, sy + 7); c.fillStyle = COL.mu; c.fillText('fresh', sx + 32, sy + 7);
  // the cabinets: one held-out set per training room; the seal shows its leak, and pages drift out once it leaks
  const cy = Y + 38, pitch = (W - 16) / n, cw = Math.min(13, pitch - 2.5);
  ks.forEach((k, i) => { const cx = X + 8 + i * pitch + (pitch - cw) / 2, lk = s.leak[k] || 0;
    c.fillStyle = COL.shelf; c.fillRect(cx, cy, cw, 15);
    c.fillStyle = COL.panel; c.fillRect(cx + 1, cy + 1, cw - 2, 6); c.fillRect(cx + 1, cy + 8, cw - 2, 6);
    c.fillStyle = COL.edge; c.fillRect(cx + cw / 2 - 1.5, cy + 3.5, 3, 0.8); c.fillRect(cx + cw / 2 - 1.5, cy + 10.5, 3, 0.8);
    c.fillStyle = seal(lk); c.fillRect(cx + cw - 3, cy - 2.5, 2, 2);
    if (lk > 0.25 && s.fresh !== k) { const m = Math.min(3, 1 + ((lk - 0.25) * 4) | 0); // pages drift out of the gap, more as more of it has been read
      for (let p = 0; p < m; p++) { const f = (now / 2600 + p / m + i * 0.13) % 1, px = cx + cw - 1 + f * 4 + Math.sin(f * 9 + p) * 1.2, py = cy + 7 + f * 9;
        c.fillStyle = alpha('paper', 0.9 * (1 - f * f)); c.fillRect(px, py, 2.4, 3); } }
    if (s.fresh === k) { // a fresh set is being written: a dashed outline sweeps round the cabinet, with its progress below
      c.setLineDash(CROSS); c.lineDashOffset = -now / 60; c.strokeStyle = COL.or; c.lineWidth = 1; c.strokeRect(cx - 2, cy - 2, cw + 4, 19); c.setLineDash(NONE); c.lineDashOffset = 0;
      const q = Math.max(0, Math.min(1, 1 - s.freshT / EVALS.sec)); c.fillStyle = COL.track; c.fillRect(cx - 2, cy + 18.5, cw + 4, 1.5); c.fillStyle = COL.or; c.fillRect(cx - 2, cy + 18.5, (cw + 4) * q, 1.5); } });
  // desks for the eval writers (researchers whose job is writing evals walk here: people.ts)
  const sp = spotsOf('evals'), writers = G.roles.evals || 0, shown = Math.min(sp.length, Math.max(5, writers));
  for (let i = 0; i < shown; i++) desk(c, sp[i][0] * TS, sp[i][1] * TS, i < writers, false);
}

/* ---- a fresh set crosses the road ---- */
let lastFresh = -2, checker: Person | null = null, couriers = 0;
/** Where a fresh set is put down in training room k (by the door), and the evals office's desk for the grader checking it. */
function dropPt(k: number): [number, number] { const r = LAY[siteId(k)]; return [r.x + r.w - 1, r.y + r.h - 0.8]; }
function checkPt(): [number, number] { const r = LAY.evals; return [r.x + r.w - 0.8, r.y + 2.5]; }
/** The set arrives: the room's screen flashes and says so. */
function arrive(k: number) { const [tx, ty] = dropPt(k); pop(tx, ty - 0.8, 'fresh tests', COL.good); if (mon[k]) mon[k].flash = Math.max(mon[k].flash, 0.8); }
/** Follow the rules' refresh: when one starts an idle grader crosses the road to check it (the grading office's lost
   time); when it is done that grader carries the set to its room, or, if no grader went, someone from the evals office
   does. A loaded save starts with nothing on the way. */
export function stepEvals() {
  if (lastFresh === -2 || !s.rooms.evals) { lastFresh = s.fresh; return; }
  if (s.fresh === lastFresh) return;
  const done = lastFresh; lastFresh = s.fresh;
  if (done >= 0) {
    const k = done, [tx, ty] = dropPt(k), p = checker && people.includes(checker) && !checker.leaving ? checker : null; checker = null;
    if (p) { p.state = 'work'; p.after = null; p.icon = null; go(p, siteId(k), tx, ty, 'set', () => act(p, 1, null, () => { arrive(k); goHome(p); })); }
    else if (couriers < 3) { const [cx, cy] = checkPt(), q = newPerson('courier', 'evals', 0, false); q.x = cx; q.y = cy; q.cur = 'evals'; couriers++;
      setPeople([...people, q]);
      go(q, siteId(k), tx, ty, 'set', () => act(q, 1, null, () => { arrive(k); go(q, 'evals', cx, cy, null, () => { setPeople(people.filter(o => o !== q)); couriers--; }); })); }
  }
  if (s.fresh >= 0 && !checker) { const g = idle('grader'), [cx, cy] = checkPt();
    if (g) { checker = g; const h = g; go(h, 'evals', cx, cy, null, () => act(h, 1e6, 'pen', () => {})); } }
}
/** For checks: the refresh the page follows, the grader checking it, and the couriers on the way. */
export function evalsState() { return { lastFresh, checker: checker ? { x: checker.x, y: checker.y, state: checker.state, carry: checker.carry } : null, couriers,
  carrying: people.filter(p => p.carry === 'set').map(p => ({ x: p.x, y: p.y, role: p.role })) }; }
