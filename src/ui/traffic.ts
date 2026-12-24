// Traffic in the corridors: run carts from the rooms with agents to the grading office, as many as the rates say. Carts
// wait outside the grading office while it is full (the runs going unjudged): parked apart along the kerb on both
// sides of the door, never nose to tail (the owner: no trains inside the lab). Fixed pools, no per-frame allocation.
import { NS, clamp, judgedShare } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { TS, doorOf, siteId } from './layout.ts';
import { way } from './walks.ts';
import { CORE, KEEP, RIVER, keepSide } from '../river/plan.ts';
import { alpha } from './paint.ts';
import { s } from './state.ts';

/* ---- routes: polylines in tiles along the hallways and paths (walks.ts), made once (the plots never move) ---- */
interface Route { x: Float32Array; y: Float32Array; d: Float32Array; total: number; }
function make(pts: number[]): Route {
  const n = pts.length / 2, x = new Float32Array(n), y = new Float32Array(n), d = new Float32Array(n);
  for (let i = 0; i < n; i++) { x[i] = pts[2 * i]; y[i] = pts[2 * i + 1]; if (i) d[i] = d[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]); }
  return { x, y, d, total: d[n - 1] };
}
function routeRooms(from: string, to: string): Route {
  const pts: number[] = [], a = doorOf(from), b = doorOf(to); pts.push(a.xIn, a.yIn);
  for (const [x, y] of RIVER ? keepSide(way(from, to), KEEP.papers) : way(from, to)) pts.push(x, y); pts.push(b.xIn, b.yIn);
  return make(pts);
}
const HATCH = 5.5; // tiles from the core to where a cart is out of sight in the south hatch, and a little less than to where one comes out of the north one
const R_CART: Route[] = [], INTO: number[] = []; // INTO: on the river, how far along a room's way the Machine's core is (0: not on it)
function routes() {
  if (R_CART.length) return;
  for (let k = 0; k < NS; k++) { const r = routeRooms(siteId(k), 'grading'); R_CART.push(r); INTO.push(0); if (RIVER) for (let i = 1; i < r.x.length; i++) if (r.y[i - 1] > CORE.y && r.y[i] <= CORE.y && Math.abs(r.x[i] - CORE.x) < 1) INTO[k] = r.d[i - 1] + (r.y[i - 1] - CORE.y) / (r.y[i - 1] - r.y[i]) * (r.d[i] - r.d[i - 1]); }
}
const P = { x: 0, y: 0 };
/** Position at distance t along route r, into P (tiles). */
function at(r: Route, t: number) {
  const n = r.d.length; let i = 1; while (i < n - 1 && r.d[i] < t) i++;
  const seg = r.d[i] - r.d[i - 1], f = seg > 0 ? clamp((t - r.d[i - 1]) / seg, 0, 1) : 1;
  P.x = r.x[i - 1] + (r.x[i] - r.x[i - 1]) * f; P.y = r.y[i - 1] + (r.y[i] - r.y[i - 1]) * f;
}

/** The way route r heads at distance t, into N: a unit vector. */
const N = { x: 0, y: 0 };
function heading(r: Route, t: number) { const n = r.d.length; let i = 1; while (i < n - 1 && r.d[i] <= t) i++; const x = r.x[i] - r.x[i - 1], y = r.y[i] - r.y[i - 1], l = Math.hypot(x, y) || 1; N.x = x / l; N.y = y / l; }

/* ---- pools ---- */
const MAXC = 20, QMAX = 6;
// cQ: the parking spot a waiting cart holds (0..QMAX-1), -1 driving, -2 leaving its spot for the door; cO: its turn;
// cS: the spot it parked in, kept until a leaving cart is back in the lane
const ck = new Int8Array(MAXC).fill(-1), cT = new Float32Array(MAXC), cQ = new Int8Array(MAXC).fill(-1), cX = new Float32Array(MAXC), cY = new Float32Array(MAXC), cO = new Int32Array(MAXC), cS = new Int8Array(MAXC);
const cAcc = new Float32Array(NS);
/** Verdicts owed per room: the people code counts runs it would announce; a cart from that room delivers one. */
export const owed = new Uint8Array(NS);
let onRun: ((k: number) => void) | null = null;
export function setOnRun(f: (k: number) => void) { onRun = f; }
let queued = 0, drain = 0, dropPop = 0, turn = 0;
export let dropped = 0; // carts turned away at a full queue since the last look (for the pop)
const CART_V = 1.7;
const ENTRY = doorOf('grading');
/** Which side of the hallway the office is on: waiting carts pull over to it (their cY is measured away from it). */
const SIDE = ENTRY.yIn > ENTRY.yCor ? -1 : 1;
/** Where parking spot i is: in the corridor by the grading office door, nearest first, alternating west and east,
 * 0.9 tiles apart (a cart is 0.43 long, so a cart's length of floor or more between any two). The east end of the
 * corridor is a dead end at the machine hall's wall, so nothing drives past the carts parked there. */
export const SPOT_GAP = 0.9;
function slotX(i: number) { const j = i >> 1; return ENTRY.x + (i & 1 ? 1 : -1) * (0.8 + j * SPOT_GAP); }
function freeSpot() { let used = 0; for (let i = 0; i < MAXC; i++) if (ck[i] >= 0 && (cQ[i] >= 0 || cQ[i] === -2 && cS[i] >= 0)) used |= 1 << (cQ[i] >= 0 ? cQ[i] : cS[i]); for (let j = 0; j < QMAX; j++) if (!(used & 1 << j)) return j; return -1; }

/** Each cart in a lane (driving, or not yet pulled over at the office): where it is on the route lines and which way
 * it heads (0, 0 standing), so none closes up on the one ahead (no convoys nose to tail). */
const hx = new Float32Array(MAXC), hy = new Float32Array(MAXC), hdx = new Float32Array(MAXC), hdy = new Float32Array(MAXC), inLane = new Uint8Array(MAXC);
function lanes() {
  for (let i = 0; i < MAXC; i++) {
    inLane[i] = 0; if (ck[i] < 0) continue;
    if (cQ[i] === -1) { const r = R_CART[ck[i]]; at(r, cT[i]); hx[i] = P.x; hy[i] = P.y; heading(r, cT[i]); hdx[i] = N.x; hdy[i] = N.y; inLane[i] = 1; continue; }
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
  if (cQ[i] === -1) { // driving: every cart is bound for the office, so near each other they keep a gap in the road left to go, and join a path or a hallway one behind another
    const a = R_CART[ck[i]].total - cT[i];
    for (let j = 0; j < MAXC; j++) { if (j === i || ck[j] < 0 || !inLane[j] || cQ[j] !== -1 || Math.hypot(hx[j] - hx[i], hy[j] - hy[i]) > 3) continue;
      const b = R_CART[ck[j]].total - cT[j]; if (a - b < SPOT_GAP && (b < a - 1e-4 || Math.abs(b - a) <= 1e-4 && j < i)) return true; }
  }
  for (let j = 0; j < MAXC; j++) if (blocks(j, i) && !(blocks(i, j) && i < j)) return true;
  return false;
}
const cFree: boolean[] = []; // whether a cart set out with nobody pushing it: decided once, as it leaves its room, so no robot ever vanishes from behind a cart on its way
export const cartFrom: {say: ((k: number) => void) | null} = { say: null }; // told as a cart sets out
function spawnCart(k: number) { let out = 0; for (let i = 0; i < MAXC; i++) if (ck[i] >= 0 && cQ[i] === -1) out++; if (out >= OUT) return; /* the walk is for people: a few carts are out at a time */ for (let i = 0; i < MAXC; i++) if (ck[i] < 0) { ck[i] = k; cT[i] = 0; cQ[i] = -1; cFree[i] = !!CART3.self && CART3.self(); cartFrom.say?.(k); return; } }
/** A cart sets out from room k now (the scene in Mazes: the first cart that drives itself). It carries nothing the rules count. */
export function sendCart(k: number) { if (R_CART[k]) spawnCart(k); }
function deliver(i: number) { const k = ck[i]; ck[i] = -1; cQ[i] = -1; if (owed[k] > 0 && onRun) { owed[k]--; onRun(k); } }

/** On the river, once the Machine runs: what nobody outside can judge went into it and does not come out, so nothing waits at the grading office's door and its pile runs down (the founder, 24 Dec 2026). */
export const inIt = () => RIVER && s.machine > 0 && !!s.rooms.hall;
let warm = false;
/** Advance the traffic; the first call plays 20 s at once, so a loaded lab is already busy. */
export function stepTraffic(dt: number, G: Derived) {
  if (!warm) { warm = true; for (let i = 0; i < 80; i++) step(0.25, G); }
  step(dt, G);
}
function step(dt: number, G: Derived) {
  routes();
  let anyFull = false;
  for (let k = 0; k < NS; k++) {
    const x = s.st[k], d = G.sd[k];
    if (!x.built || !d) { cAcc[k] = 0; continue; }
    if (d.gradingFull && !inIt()) anyFull = true;
    // runs: carts from rooms whose agents make runs
    if (x.auto >= 1 && d.ai > 0) {
      const cr = Math.min(0.6, 0.12 + 0.14 * Math.log10(1 + d.ai));
      cAcc[k] += cr * RATE * dt; if (cAcc[k] >= 1) { cAcc[k] -= 1; spawnCart(k); }
    } else cAcc[k] = 0;
  }
  if (RIVER) { const k = CART3.belt?.(dt, judgedShare(G)) ?? -1; if (k >= 0) for (let i = 0; i < MAXC; i++) if (ck[i] < 0) { ck[i] = k; cT[i] = INTO[k] + HATCH + .3; cQ[i] = -1; cFree[i] = true; break; } } // a cart full of what the belt has brought out rolls from its other end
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
    if (RIVER && INTO[k] && was < INTO[k] - HATCH && cT[i] >= INTO[k] - HATCH && CART3.feed?.(k)) { ck[i] = -1; continue; } // into the hatch of the Machine's belt, which has its papers from there (src/river/machine.ts)
    if (was < wait && cT[i] >= wait) {
      const full = !!G.sd[k]?.gradingFull && !inIt();
      if (full || queued > 0) {
        if (queued < QCAP) { at(r, wait); cQ[i] = cS[i] = freeSpot(); queued++; cO[i] = turn++; cX[i] = P.x; cY[i] = LANE_C; }
        else { ck[i] = -1; if (!CART3.pile) dropped++; }
        continue;
      }
    }
    if (cT[i] >= r.total) deliver(i);
  }
  // the queue moves up as the graders get through it: slowly while any room is over the office's capacity
  if (queued > 0) {
    drain += dt;
    if (drain >= (anyFull ? 6 * Math.min(4, MAXC / OUT) : 1.2)) { // where fewer carts are out, the full office takes them in as much more slowly: those that wait are seen waiting
      drain = 0;
      // the cart that has waited longest drives along to the door, then in; the others stay parked where they are
      let first = -1; for (let i = 0; i < MAXC; i++) if (ck[i] >= 0 && cQ[i] >= 0 && (first < 0 || cO[i] < cO[first])) first = i;
      if (first >= 0) cQ[first] = -2;
      queued--;
    }
  } else drain = 0;
  { const want = inIt() ? 0 : pileFor(judgedShare(G)); if (want !== PILE.n && (pileT += dt) > 1.5) { pileT = 0; PILE.n += Math.sign(want - PILE.n); }
    if (CART3.pile && anyFull && PILE.n > 0) dropped = 1; } // and "unjudged" is said over it while the office is full (takeDropped spaces the words) // the pile follows the rules' own number, a sheet at a time, never the carts that happened to be turned away
  dropPop = Math.max(0, dropPop - dt);
}
/** True once every few seconds while carts are being turned away (the caller shows "unjudged"). */
export function takeDropped(): boolean { if (dropped > 0 && dropPop <= 0) { dropped = 0; dropPop = 5; return true; } return false; }
/** The west end of the waiting carts (tiles), for the "unjudged" pop. */
export function queueEnd(): number { let x = slotX(0); for (let i = 0; i < MAXC; i++) if (ck[i] >= 0 && cQ[i] >= 0) x = Math.min(x, slotX(cQ[i])); return x; }

/* ---- drawing (world px, after the rooms and the night shade, before people) ---- */
let LANE_C = 0.2, LANE_Q = -0.2, RATE = 1, QCAP = QMAX, OUT = MAXC, pileT = 0;
/** The runs waiting at the grading office's door that no cart shows: how many, and the most the pile holds. It grows while carts are turned away and goes down once the queue is gone. */
/** The runs no cart shows, as a pile of paper by the grading office: its size comes from the share of runs that go unjudged (the header's "judged"), nothing at 100% and the whole pile from 60% down. */
export const PILE = { n: 0, most: 12 };
export function pileFor(judged: number) { return Math.max(0, Math.min(PILE.most, Math.ceil((1 - judged) * PILE.most / .4 - 1e-6))); }
/** How far to the office's side of the hallway's middle the waiting carts park (tiles): the 3D look parks them at the hallway's edge, under no room's name. */
export function setKerb(d: number, lane: number, rate = 1, most = QMAX, out = MAXC) { LANE_Q = -d; LANE_C = lane; RATE = rate; QCAP = Math.min(QMAX, most); OUT = out; } // its carts and robots are bigger, so fewer of them set off and fewer wait: a few carts say it, and the pile in the grading office says the rest
/** For checks: the carts drawn last frame, [x, y, w, h, dx, dy] in world px; dx, dy: the way it drives (0, 0 waiting). */
const spy: number[][] = [];
export function cartSpy() { return spy.map(r => r.slice()); }
export function drawTraffic(c: Ctx) {
  routes();
  // the run carts roll along the corridor floor (the owner removed their track, 21 Dec 2026)
  spy.length = 0; if (CART3.pile && PILE.n > 0) CART3.pile(c, ENTRY.x, ENTRY.yCor, PILE.n);
  CART3.under?.(c);
  for (let i = 0; i < MAXC; i++) if (ck[i] >= 0) {
    let x: number, y: number, dx = 0, dy = 0; const q = cQ[i] >= 0 || cQ[i] === -2;
    if (q) { x = cX[i]; y = ENTRY.yCor + cY[i] * SIDE; const tx = cQ[i] >= 0 ? slotX(cQ[i]) : ENTRY.x; if (Math.abs(tx - x) > 1e-3) dx = Math.sign(tx - x); }
    else {
      const r = R_CART[ck[i]]; at(r, cT[i]); heading(r, cT[i]); dx = N.x; dy = N.y;
      const off = dx > .5 && P.x < ENTRY.x && Math.abs(P.y - ENTRY.yCor) < .3 ? LANE_C * (1 - 2 * clamp((P.x + 2.5) / 1.5, 0, 1)) : LANE_C; // coming in from the west it crosses over before the office's hallway, where the south side is for the carts that wait
      x = P.x - N.y * off; y = P.y + N.x * off;
    }
    if (CART3.draw) CART3.draw(c, x, y, dx, dy, cFree[i] ? cT[i] : -1, ck[i]); else cart(c, x * TS, y * TS, q);
    if (spy.length < MAXC) spy.push([x * TS - 3.5 * CART_U, y * TS - 3.4 * CART_U, 7 * CART_U, 6.2 * CART_U, dx, dy]);
  }
}
const CART_U = 1.35; // reads at the phone's 0.76 to 0.85 scale
/** The 3D look draws the paper carts itself (tiles, and the way each is heading). */
export const CART3: { draw: ((c: Ctx, x: number, y: number, dx: number, dy: number, alone: number, k: number) => void) | null; self: (() => boolean) | null; pile: ((c: Ctx, x: number, y: number, n: number) => void) | null; feed?: (k: number) => boolean; belt?: (dt: number, judged: number) => number; under?: (c: Ctx) => void } = { draw: null, self: null, pile: null }; // `alone`: how far (tiles) a cart that drives itself has come since it set out, or -1 for one that is pushed; `self`: whether carts setting out now drive themselves; `pile`: the runs waiting at the office's door; `feed`: on the river, whether the Machine's belt takes what a cart from room k brings; `belt`: moves it on, and gives the room of a cart that comes off it, or -1; `under`: what is drawn under the carts (the Machine's belt)
function cart(c: Ctx, x: number, y: number, waiting: boolean) {
  const u = CART_U;
  c.fillStyle = alpha('void', 0.5); c.fillRect(x - 3.6 * u, y + 1.6 * u, 7.2 * u, 1.2 * u);
  c.fillStyle = COL.metal; c.fillRect(x - 3.5 * u, y - 1.2 * u, 7 * u, 2.6 * u);
  c.fillStyle = waiting ? COL.mu : COL.paper; c.fillRect(x - 2.8 * u, y - 3 * u, 2.4 * u, 1.9 * u); c.fillRect(x + 0.3 * u, y - 3 * u, 2.4 * u, 1.9 * u);
  c.fillStyle = waiting ? COL.dim : COL.or; c.fillRect(x - 2.8 * u, y - 3.4 * u, 5.5 * u, 0.6 * u);
  c.fillStyle = COL.ink; c.fillRect(x - 3 * u, y + 1.4 * u, 1.4 * u, 1.4 * u); c.fillRect(x + 1.6 * u, y + 1.4 * u, 1.4 * u, 1.4 * u);
}
/** For checks: how many carts are out, how many are queued, and the most that may queue (fewer in the 3D look, whose carts are bigger). */
export function trafficCounts() { let cc = 0; for (let i = 0; i < MAXC; i++) if (ck[i] >= 0) cc++; return { carts: cc, queued, most: QCAP, pile: PILE.n }; }
