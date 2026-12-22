// Traffic in the corridors: data packets from the archive to the training rooms, and run carts from the rooms with
// agents to the grading office. Both come from the rates: packets thin out and stop as data runs short, and carts
// wait outside the grading office while it is full (the runs going unjudged): parked apart along the kerb on both
// sides of the door, never nose to tail (the owner: no trains inside the lab). Fixed pools, no per-frame allocation.
import { NS, clamp } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { CORRIDOR_YS, LAY, UNDER_HALL, SPINE, TS, doorOf, siteId } from './layout.ts';
import { alpha } from './paint.ts';
import { s } from './state.ts';

/* ---- routes: polylines in tiles along the corridors, made once (the plots never move) ---- */
interface Route { x: Float32Array; y: Float32Array; d: Float32Array; total: number; }
const CORRIDORS = CORRIDOR_YS;
const HALL = LAY.hall;
/** A horizontal run along corridor y from x1 to x2 is open: a real corridor, and not through the machine hall. */
function open(y: number, x1: number, x2: number) {
  if (Math.abs(x1 - x2) < 1e-6) return true;
  if (!CORRIDORS.some(q => Math.abs(q - y) < 1e-3)) return false;
  return !(y > HALL.y && y < HALL.y + HALL.h && Math.min(x1, x2) < HALL.x + HALL.w && Math.max(x1, x2) > HALL.x);
}
function side(x: number) { return x < (SPINE[0] + SPINE[1]) / 2 ? SPINE[0] : SPINE[1]; }
function make(pts: number[]): Route {
  const n = pts.length / 2, x = new Float32Array(n), y = new Float32Array(n), d = new Float32Array(n);
  for (let i = 0; i < n; i++) { x[i] = pts[2 * i]; y[i] = pts[2 * i + 1]; if (i) d[i] = d[i - 1] + Math.abs(x[i] - x[i - 1]) + Math.abs(y[i] - y[i - 1]); }
  return { x, y, d, total: d[n - 1] };
}
/** From (ax, ay) in a corridor or spine to (bx, by) in a corridor, by the spines; inside points added by the caller. */
function path(out: number[], ax: number, ay: number, bx: number, by: number) {
  if (Math.abs(ay - by) < 1e-6 && open(ay, ax, bx)) { out.push(bx, by); return; }
  const pref = side((ax + bx) / 2), alt = pref === SPINE[0] ? SPINE[1] : SPINE[0];
  for (const sx of [pref, alt]) if (open(ay, ax, sx) && open(by, sx, bx)) { out.push(sx, ay, sx, by, bx, by); return; }
  const sa = side(ax), sb = side(bx); // round by the bottom corridor, which nothing blocks
  out.push(sa, ay, sa, UNDER_HALL, sb, UNDER_HALL, sb, by, bx, by);
}
function routeRooms(from: string | null, to: string): Route {
  const pts: number[] = [], b = doorOf(to);
  if (from) { const a = doorOf(from); pts.push(a.x, a.yIn, a.x, a.yCor); path(pts, a.x, a.yCor, b.x, b.yCor); }
  else { pts.push(SPINE[0], -0.8); path(pts, SPINE[0], -0.8, b.x, b.yCor); }
  pts.push(b.x, b.yIn);
  return make(pts);
}
const R_DATA: Route[] = [], R_GATE: Route[] = [], R_CART: Route[] = [];
function routes() {
  if (R_CART.length) return;
  for (let k = 0; k < NS; k++) {
    R_DATA.push(routeRooms('data', siteId(k))); R_GATE.push(routeRooms(null, siteId(k)));
    const r = routeRooms(siteId(k), 'grading'); R_CART.push(r);
  }
}
const P = { x: 0, y: 0 };
/** Position at distance t along route r, into P (tiles). */
function at(r: Route, t: number) {
  const n = r.d.length; let i = 1; while (i < n - 1 && r.d[i] < t) i++;
  const seg = r.d[i] - r.d[i - 1], f = seg > 0 ? clamp((t - r.d[i - 1]) / seg, 0, 1) : 1;
  P.x = r.x[i - 1] + (r.x[i] - r.x[i - 1]) * f; P.y = r.y[i - 1] + (r.y[i] - r.y[i - 1]) * f;
}

/* ---- pools ---- */
const MAXP = 48, MAXC = 20, QMAX = 6;
const pk = new Int8Array(MAXP).fill(-1), pkSrc = new Uint8Array(MAXP), pkT = new Float32Array(MAXP);
// cQ: the parking spot a waiting cart holds (0..QMAX-1), -1 driving, -2 leaving its spot for the door; cO: its turn;
// cS: the spot it parked in, kept until a leaving cart is back in the lane
const ck = new Int8Array(MAXC).fill(-1), cT = new Float32Array(MAXC), cQ = new Int8Array(MAXC).fill(-1), cX = new Float32Array(MAXC), cY = new Float32Array(MAXC), cO = new Int32Array(MAXC), cS = new Int8Array(MAXC);
const pAcc = new Float32Array(NS), cAcc = new Float32Array(NS);
/** Verdicts owed per room: the people code counts runs it would announce; a cart from that room delivers one. */
export const owed = new Uint8Array(NS);
let onRun: ((k: number) => void) | null = null;
export function setOnRun(f: (k: number) => void) { onRun = f; }
let queued = 0, drain = 0, dropPop = 0, turn = 0;
export let dropped = 0; // carts turned away at a full queue since the last look (for the pop)
const PK_V = 3.4, CART_V = 1.7;
const ENTRY = doorOf('grading');
/** Where parking spot i is: in the corridor by the grading office door, nearest first, alternating west and east,
 * 0.9 tiles apart (a cart is 0.43 long, so a cart's length of floor or more between any two). The east end of the
 * corridor is a dead end at the machine hall's wall, so nothing drives past the carts parked there. */
export const SPOT_GAP = 0.9;
function slotX(i: number) { const j = i >> 1; return ENTRY.x + (i & 1 ? 1 : -1) * (0.8 + j * SPOT_GAP); }
function freeSpot() { let used = 0; for (let i = 0; i < MAXC; i++) if (ck[i] >= 0 && (cQ[i] >= 0 || cQ[i] === -2 && cS[i] >= 0)) used |= 1 << (cQ[i] >= 0 ? cQ[i] : cS[i]); for (let j = 0; j < QMAX; j++) if (!(used & 1 << j)) return j; return -1; }

/** Each cart in a lane (driving, or not yet pulled over at the office): where it is on the route lines and which way
 * it heads (0, 0 standing), so none closes up on the one ahead (no convoys nose to tail). */
const hx = new Float32Array(MAXC), hy = new Float32Array(MAXC), hdx = new Int8Array(MAXC), hdy = new Int8Array(MAXC), inLane = new Uint8Array(MAXC);
function lanes() {
  for (let i = 0; i < MAXC; i++) {
    inLane[i] = 0; if (ck[i] < 0) continue;
    if (cQ[i] === -1) { const r = R_CART[ck[i]]; at(r, cT[i]); hx[i] = P.x; hy[i] = P.y; at(r, cT[i] + 0.05); hdx[i] = Math.sign(P.x - hx[i]); hdy[i] = Math.sign(P.y - hy[i]); inLane[i] = 1; continue; }
    if (cY[i] <= LANE_Q + 1e-3) continue; // parked, clear of the lane
    const tx = cQ[i] >= 0 ? slotX(cQ[i]) : ENTRY.x;
    hx[i] = cX[i]; hy[i] = ENTRY.yCor; hdx[i] = Math.abs(LANE_C - cY[i]) > 1e-3 ? 0 : Math.sign(Math.round((tx - cX[i]) * 1e3)); hdy[i] = 0; inLane[i] = 1;
  }
}
/** Whether no cart in the lane is within a parking gap of x on the office's corridor (a parked cart may pull out). */
function laneClear(i: number) { for (let j = 0; j < MAXC; j++) if (j !== i && inLane[j] && Math.abs(hy[j] - ENTRY.yCor) < 0.3 && Math.abs(hx[j] - cX[i]) < SPOT_GAP) return false; return true; }
/** Whether cart j is in i's way: less than a parking gap ahead of it, the same way or crossing its path. */
function blocks(j: number, i: number) {
  const dx = hdx[i], dy = hdy[i];
  if (j === i || !inLane[j] || !inLane[i] || (!dx && !dy) || hdx[j] * dx + hdy[j] * dy < 0) return false;
  const ax = hx[j] - hx[i], ay = hy[j] - hy[i], ahead = ax * dx + ay * dy, side = Math.abs(ax * dy - ay * dx);
  return ahead > 1e-4 && ahead < SPOT_GAP && side < 0.7 * SPOT_GAP; // round a corner too
}
/** A driving cart waits while another is in its way (where two would wait for each other, at a merge, the first goes). */
function held(i: number) {
  for (let j = 0; j < MAXC; j++) if (blocks(j, i) && !(blocks(i, j) && i < j)) return true;
  return false;
}
function spawnPacket(k: number, src: number) { for (let i = 0; i < MAXP; i++) if (pk[i] < 0) { pk[i] = k; pkSrc[i] = src; pkT[i] = 0; return; } }
function spawnCart(k: number) { for (let i = 0; i < MAXC; i++) if (ck[i] < 0) { ck[i] = k; cT[i] = 0; cQ[i] = -1; return; } }
function deliver(i: number) { const k = ck[i]; ck[i] = -1; cQ[i] = -1; if (owed[k] > 0 && onRun) { owed[k]--; onRun(k); } }

let warm = false;
/** Advance the traffic; the first call plays 20 s at once, so a loaded lab is already busy. */
export function stepTraffic(dt: number, G: Derived) {
  if (!warm) { warm = true; for (let i = 0; i < 80; i++) step(0.25, G); }
  step(dt, G);
}
function step(dt: number, G: Derived) {
  routes();
  const fromData = s.rooms.data ? 1 : 0;
  let anyFull = false;
  for (let k = 0; k < NS; k++) {
    const x = s.st[k], d = G.sd[k];
    if (!x.built || !d) { pAcc[k] = cAcc[k] = 0; continue; }
    if (d.gradingFull) anyFull = true;
    // data: one packet per share of the data this room uses, fewer as the supply runs short
    const pr = Math.min(1.6, G.dataEff * (0.3 + 0.3 * Math.log10(1 + d.gen)));
    pAcc[k] += pr * dt; if (pAcc[k] >= 1) { pAcc[k] -= 1; spawnPacket(k, fromData); }
    // runs: carts from rooms whose agents make runs
    if (x.auto >= 1 && d.ai > 0) {
      const cr = Math.min(0.6, 0.12 + 0.14 * Math.log10(1 + d.ai));
      cAcc[k] += cr * dt; if (cAcc[k] >= 1) { cAcc[k] -= 1; spawnCart(k); }
    } else cAcc[k] = 0;
  }
  for (let i = 0; i < MAXP; i++) if (pk[i] >= 0) { pkT[i] += PK_V * dt; const r = (pkSrc[i] ? R_DATA : R_GATE)[pk[i]]; if (pkT[i] >= r.total) pk[i] = -1; }
  lanes();
  // carts drive to the office door; a full office sends them to the queue, a full queue turns them away
  for (let i = 0; i < MAXC; i++) {
    const k = ck[i]; if (k < 0) continue;
    const r = R_CART[k], wait = r.total - (ENTRY.yIn > ENTRY.yCor ? ENTRY.yIn - ENTRY.yCor : ENTRY.yCor - ENTRY.yIn);
    // a cart drives along the lane to its spot, then pulls over to the office side of the corridor, clear of the lane;
    // leaving, it pulls out into the lane first, frees its spot, then drives along to the door
    const v = CART_V * dt;
    if (cQ[i] >= 0) { const tx = slotX(cQ[i]); if (Math.abs(tx - cX[i]) > 1e-3) { if (!held(i)) cX[i] += clamp(tx - cX[i], -v, v); } else cY[i] += clamp(LANE_Q - cY[i], -v, v); continue; }
    if (cQ[i] === -2) {
      if (Math.abs(LANE_C - cY[i]) > 1e-3) { if (cY[i] > LANE_Q + 1e-3 || laneClear(i)) cY[i] += clamp(LANE_C - cY[i], -v, v); continue; }
      cS[i] = -1; if (held(i)) continue; cX[i] += clamp(ENTRY.x - cX[i], -v, v);
      if (Math.abs(cX[i] - ENTRY.x) < 1e-3) { cQ[i] = -1; cT[i] = wait + 1e-3; }
      continue;
    }
    if (held(i)) continue;
    const was = cT[i]; cT[i] += CART_V * dt;
    if (was < wait && cT[i] >= wait) {
      const full = !!G.sd[k]?.gradingFull;
      if (full || queued > 0) {
        if (queued < QMAX) { at(r, wait); cQ[i] = cS[i] = freeSpot(); queued++; cO[i] = turn++; cX[i] = P.x; cY[i] = LANE_C; }
        else { ck[i] = -1; dropped++; }
        continue;
      }
    }
    if (cT[i] >= r.total) deliver(i);
  }
  // the queue moves up as the graders get through it: slowly while any room is over the office's capacity
  if (queued > 0) {
    drain += dt;
    if (drain >= (anyFull ? 6 : 1.2)) {
      drain = 0;
      // the cart that has waited longest drives along to the door, then in; the others stay parked where they are
      let first = -1; for (let i = 0; i < MAXC; i++) if (ck[i] >= 0 && cQ[i] >= 0 && (first < 0 || cO[i] < cO[first])) first = i;
      if (first >= 0) cQ[first] = -2;
      queued--;
    }
  } else drain = 0;
  dropPop = Math.max(0, dropPop - dt);
}
/** True once every few seconds while carts are being turned away (the caller shows "unjudged"). */
export function takeDropped(): boolean { if (dropped > 0 && dropPop <= 0) { dropped = 0; dropPop = 5; return true; } return false; }
/** The west end of the waiting carts (tiles), for the "unjudged" pop. */
export function queueEnd(): number { let x = slotX(0); for (let i = 0; i < MAXC; i++) if (ck[i] >= 0 && cQ[i] >= 0) x = Math.min(x, slotX(cQ[i])); return x; }

/* ---- drawing (world px, after the rooms and the night shade, before people) ---- */
const LANE_P = -0.27, LANE_C = 0.2, LANE_Q = -0.2;
/** For checks: the carts drawn last frame, [x, y, w, h, dx, dy] in world px; dx, dy: the way it drives (0, 0 waiting). */
const spy: number[][] = [];
export function cartSpy() { return spy.map(r => r.slice()); }
export function drawTraffic(c: Ctx) {
  routes();
  c.fillStyle = COL.data;
  for (let i = 0; i < MAXP; i++) if (pk[i] >= 0) {
    const r = (pkSrc[i] ? R_DATA : R_GATE)[pk[i]]; at(r, pkT[i]);
    const ox = isV(r, pkT[i]) ? LANE_P : 0, oy = ox ? 0 : LANE_P;
    c.fillRect((P.x + ox) * TS - 1.7, (P.y + oy) * TS - 1.7, 3.4, 3.4);
  }
  // the run carts roll along the corridor floor (the owner removed their track, 21 Dec 2026)
  spy.length = 0;
  for (let i = 0; i < MAXC; i++) if (ck[i] >= 0) {
    let x: number, y: number, dx = 0, dy = 0; const q = cQ[i] >= 0 || cQ[i] === -2;
    if (q) { x = cX[i]; y = ENTRY.yCor + cY[i]; const tx = cQ[i] >= 0 ? slotX(cQ[i]) : ENTRY.x; if (Math.abs(tx - x) > 1e-3) dx = Math.sign(tx - x); }
    else {
      const r = R_CART[ck[i]]; at(r, cT[i] + 0.05); dx = P.x; dy = P.y; at(r, cT[i]); dx = Math.sign(dx - P.x); dy = Math.sign(dy - P.y);
      const v = isV(r, cT[i]); x = P.x + (v ? LANE_C : 0); y = P.y + (v ? 0 : LANE_C);
    }
    cart(c, x * TS, y * TS, q);
    if (spy.length < MAXC) spy.push([x * TS - 3.5 * CART_U, y * TS - 3.4 * CART_U, 7 * CART_U, 6.2 * CART_U, dx, dy]);
  }
}
/** Whether distance t along r is on a vertical leg (the lane offset goes sideways). */
function isV(r: Route, t: number) { const n = r.d.length; let i = 1; while (i < n - 1 && r.d[i] < t) i++; return Math.abs(r.x[i] - r.x[i - 1]) < 1e-6; }
const CART_U = 1.35; // reads at the phone's 0.76 to 0.85 scale
function cart(c: Ctx, x: number, y: number, waiting: boolean) {
  const u = CART_U;
  c.fillStyle = alpha('void', 0.5); c.fillRect(x - 3.6 * u, y + 1.6 * u, 7.2 * u, 1.2 * u);
  c.fillStyle = COL.metal; c.fillRect(x - 3.5 * u, y - 1.2 * u, 7 * u, 2.6 * u);
  c.fillStyle = waiting ? COL.mu : COL.paper; c.fillRect(x - 2.8 * u, y - 3 * u, 2.4 * u, 1.9 * u); c.fillRect(x + 0.3 * u, y - 3 * u, 2.4 * u, 1.9 * u);
  c.fillStyle = waiting ? COL.dim : COL.or; c.fillRect(x - 2.8 * u, y - 3.4 * u, 5.5 * u, 0.6 * u);
  c.fillStyle = COL.ink; c.fillRect(x - 3 * u, y + 1.4 * u, 1.4 * u, 1.4 * u); c.fillRect(x + 1.6 * u, y + 1.4 * u, 1.4 * u, 1.4 * u);
}
/** For checks: how many packets and carts are out, and how many carts are queued. */
export function trafficCounts() { let p = 0, cc = 0; for (let i = 0; i < MAXP; i++) if (pk[i] >= 0) p++; for (let i = 0; i < MAXC; i++) if (ck[i] >= 0) cc++; return { packets: p, carts: cc, queued }; }
