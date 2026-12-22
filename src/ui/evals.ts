// The evals division (founder brief 4 of 21 Dec, 12:11): the second building across the road (its shell and reserved
// plots there from the start, dark and empty), the evals office inside it, and the people who move for it: a grader
// crosses the road to check a fresh held-out set while it is written (the grading office's lost time), then carries
// the set to its training room. Every number of EVALS shows here: each room's leak (its cabinet's seal and the pages
// drifting out), what a leaked set over-reports (the wall screen: famous test against a fresh copy), the refresh under
// way (a dashed outline round its cabinet and a progress bar), the sets the office keeps fresh (a lit lamp over the
// cabinet and a line down to a desk under it), and the eval writers at their desks.
import { EVALS, kept } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { rr } from './canvas.ts';
import { COL } from './colours.ts';
import { LAY, SPINE, TS, isBuilt, siteAvail, siteId, spotsOf } from './layout.ts';
import type { Plot } from './layout.ts';
import { FONT, alpha } from './paint.ts';
import { act, go, goHome, idle, newPerson, people, pop, routeTo, setPeople } from './people.ts';
import type { Person } from './people.ts';
import { desk, mon } from './rooms.ts';
import { building, buildingShadow } from './shell.ts';
import { court } from './yards.ts';
import { s } from './state.ts';
import { inView } from './still.ts';

/** The second building's shell (tiles): across the road from the lab, as wide as it. Its door faces the crossing at
   the lab's entrance path (SPINE[0]); its corridor runs along its south wall. */
export const NORTH = { x0: SPINE[0] - 0.45, x1: SPINE[1] + 0.45, y0: -10.5, y1: -4.85 };
/** Plots in the second building that no room uses yet: reserved, drawn empty, so a later room lands in a slot that
   was already there. */
const RESERVED: Plot[] = [{ x: 7.4, y: -9.9, w: 5.2, h: 4 }, { x: 12.6, y: -9.9, w: 5.4, h: 4 }];
const CROSS = [3, 3], NONE: number[] = [];

/** The second building, drawn on the lawn before the trees: shell, corridor, reserved plots, the crossing, and the
   cable under the street once the evals office is open ("The cable went under the street before the people did"). */
export function drawNorth(c: Ctx) {
  const X0 = NORTH.x0 * TS, X1 = NORTH.x1 * TS, Y0 = NORTH.y0 * TS, Y1 = NORTH.y1 * TS;
  const open = isBuilt('evals') || siteAvail('evals'); // lawn until the evals office can be built, then the whole building at once
  if (open && inView((X0 + X1) / 2, (Y0 + Y1) / 2, (X1 - X0) / 2)) { // the same walls, floor and front as the lab's (shell.ts)
    buildingShadow(c, X0, Y0, X1 - X0, Y1 - Y0); building(c, X0, Y0, X1 - X0, Y1 - Y0); for (const r of RESERVED) court(c, r.x * TS, r.y * TS, r.w * TS, r.h * TS, r.w * 10 | 0);
    const x = SPINE[0] * TS; c.fillStyle = COL.corridor; c.fillRect(x - 7, Y1 - 3, 14, 9); c.fillStyle = alpha('lamp', .16); c.fillRect(x - 7, Y1 - 5, 14, 11); // the door, facing the crossing, open and lit
  }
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
  // the sets the office keeps fresh (EVALS.keep, the player's pick): a line from each kept cabinet down to the desks, with a
  // pulse along it only while that set is being written
  const seats = spotsOf('evals'), keepKs = ks.filter(k => kept(s, k));
  // the cabinets: one held-out set per training room; the seal shows its leak, and pages drift out once it leaks
  const cy = Y + 38, pitch = (W - 16) / n, cw = Math.min(13, pitch - 2.5);
  ks.forEach((k, i) => { const cx = X + 8 + i * pitch + (pitch - cw) / 2, lk = s.leak[k] || 0;
    c.fillStyle = COL.shelf; c.fillRect(cx, cy, cw, 15);
    c.fillStyle = COL.panel; c.fillRect(cx + 1, cy + 1, cw - 2, 6); c.fillRect(cx + 1, cy + 8, cw - 2, 6);
    c.fillStyle = COL.edge; c.fillRect(cx + cw / 2 - 1.5, cy + 3.5, 3, 0.8); c.fillRect(cx + cw / 2 - 1.5, cy + 10.5, 3, 0.8);
    c.fillStyle = seal(lk); c.fillRect(cx + cw - 3, cy - 2.5, 2, 2);
    const ki = keepKs.indexOf(k);
    if (ki >= 0) { // kept: its lamp is lit, and a desk works on it
      c.fillStyle = COL.lamp; c.fillRect(cx, cy - 2.5, cw - 5, 1.6); c.strokeStyle = COL.or; c.lineWidth = 0.9; c.strokeRect(cx, cy, cw, 15);
      const q = seats[Math.min(4, Math.round(ki * 4 / Math.max(1, keepKs.length - 1)))], x0 = cx + cw / 2, y0 = cy + 16, x1 = q[0] * TS, y1 = q[1] * TS - 12.6, ym = y0 + 1.6 + (ki % 2) * 1.6; // across under the cabinets, then down to its desk's screen
      c.strokeStyle = alpha('or', 0.75); c.lineWidth = 0.9; c.beginPath(); c.moveTo(x0, y0 - 1); c.lineTo(x0, ym); c.lineTo(x1, ym); c.lineTo(x1, y1); c.stroke();
      if (s.fresh === k) { const f = (now / 900) % 1; c.fillStyle = COL.or2; c.beginPath(); c.arc(x1 + (x0 - x1) * f, ym, 1.4, 0, 7); c.fill(); } }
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
/** One courier per set on its way (the rules' s.carry): who carries it, and the route they walk, with its length. */
interface Walk { k: number; p: Person; pts: [number, number][]; len: number; spawned: boolean; }
let lastFresh = -2, checker: Person | null = null, walks: Walk[] = [];
/** Where a fresh set is put down in training room k (by the door), and the evals office's desk for the grader checking it. */
function dropPt(k: number): [number, number] { const r = LAY[siteId(k)]; return [r.x + r.w - 1, r.y + r.h - 0.8]; }
function checkPt(): [number, number] { const r = LAY.evals; return [r.x + r.w - 0.8, r.y + 2.5]; }
/** The set arrives: the room's screen flashes and says so. */
function arrive(k: number) { const [tx, ty] = dropPt(k); pop(tx, ty - 0.8, 'fresh tests', COL.good); if (mon[k]) mon[k].flash = Math.max(mon[k].flash, 0.8); }
/** Someone sets off with room k's fresh set: the grader who checked it if they are in the office, else a courier from
   the evals office. Their route is fixed now; stepEvals walks them along it by the rules' clock. */
function setOff(k: number) {
  const c0 = checker && people.includes(checker) && !checker.leaving ? checker : null, g = c0 && c0.cur === 'evals' && c0.state === 'act' ? c0 : null; checker = null;
  if (c0 && !g) { c0.after = null; c0.icon = null; goHome(c0); } // still on the way over: no set to carry yet, so back to work
  let p: Person, spawned = false;
  if (g) { p = g; p.after = null; p.icon = null; }
  else { const [cx, cy] = checkPt(); p = newPerson('courier', 'evals', 0, false); p.x = cx; p.y = cy; p.cur = 'evals'; spawned = true; setPeople([...people, p]); }
  const [tx, ty] = dropPt(k), pts: [number, number][] = [[p.x, p.y], ...routeTo(p, siteId(k), tx, ty) as [number, number][]];
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  p.state = 'walk'; p.led = true; p.path = []; p.then = null; p.dest = siteId(k); p.carry = 'set';
  walks.push({ k, p, pts, len, spawned });
}
/** Put a courier where the share f (0..1) of their route takes them. */
function place(w: Walk, f: number) { let d = Math.max(0, Math.min(1, f)) * w.len;
  for (let i = 1; i < w.pts.length; i++) { const [ax, ay] = w.pts[i - 1], [bx, by] = w.pts[i], l = Math.hypot(bx - ax, by - ay);
    if (d <= l || i === w.pts.length - 1) { const q = l > 0 ? Math.min(1, d / l) : 1; w.p.x = ax + (bx - ax) * q; w.p.y = ay + (by - ay) * q; return; } d -= l; } }
/** The set is in: the room's leak cleared this tick (the rules), so the courier hands it over and goes back. */
function handOver(w: Walk) { const p = w.p; place(w, 1); p.led = false; p.carry = null; p.cur = siteId(w.k); p.state = 'work'; arrive(w.k);
  if (!w.spawned) act(p, 1, null, () => goHome(p));
  else { const [cx, cy] = checkPt(); act(p, 1, null, () => go(p, 'evals', cx, cy, null, () => setPeople(people.filter(o => o !== p)))); } }
/** Follow the rules' refresh. When one starts, an idle grader crosses the road to check it (the grading office's lost
   time). When it is written, that grader (or, if none went, a courier from the evals office) carries it over the road,
   walked by the rules' clock so they reach the room's door exactly as the carry ends and the room's leak clears: the
   number never moves before its cause. A set an event hands over (the heldOut effect) goes the same way. A loaded
   save picks up any set already on the road, part of the way there. */
export function stepEvals() {
  const on = (s.carry || []);
  if (lastFresh === -2 || !s.rooms.evals) { lastFresh = s.fresh; if (!s.rooms.evals) return; }
  for (const w of walks.slice()) { const c = on.find(c => c.k === w.k);
    if (!people.includes(w.p)) { walks = walks.filter(o => o !== w); continue; }
    if (c) place(w, 1 - c.t / EVALS.carry); else { walks = walks.filter(o => o !== w); handOver(w); } }
  for (const c of on) if (!walks.some(w => w.k === c.k)) { setOff(c.k); place(walks[walks.length - 1], 1 - c.t / EVALS.carry); }
  if (s.fresh !== lastFresh) { lastFresh = s.fresh;
    if (s.fresh >= 0 && !checker) { const g = idle('grader'), [cx, cy] = checkPt();
      if (g) { checker = g; const h = g; go(h, 'evals', cx, cy, null, () => act(h, 1e6, 'pen', () => {})); } } }
}
/** For checks: the refresh the page follows, the grader checking it, and the sets on their way (who carries each,
   where they are, how far along their route, and the rules' seconds left). */
export function evalsState() { return { lastFresh, checker: checker ? { x: checker.x, y: checker.y, state: checker.state, carry: checker.carry } : null,
  couriers: walks.length, carry: (s.carry || []).map(c => ({ k: c.k, t: c.t })),
  carrying: walks.map(w => ({ k: w.k, x: w.p.x, y: w.p.y, role: w.p.role, at: dropPt(w.k) })) }; }
