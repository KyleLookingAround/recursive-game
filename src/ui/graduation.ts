// Graduated rooms on the map (R13, docs/ideas/ROOM-LOOPS.md): what a room's loop built leaves the room and stands
// in the world as a thing of its own. Each thing has a plot reserved from the start (GPLOT), outside the fitted lab or
// on what is already drawn there (a corridor, the server room, the Mazes screen), so nothing moves when one appears.
// When a room graduates while the player watches, a spark leaves the room's wall screen for the plot and the thing
// builds up under a scan line (about 2.4 s); then it is calm, moving only with a cause (data on the conveyor, a build
// for the crane, power for the fab, water for the wet lab). Loaded saves show what has graduated, without the show.
import { NS } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { FONT, alpha } from './paint.ts';
import { LAY, SPINE, TS } from './layout.ts';
import type { Plot } from './layout.ts';
import { LINE_X } from './campus.ts';
import { MAX_RACKS, rackX, rackY } from './racks.ts';
import { toast } from './modals.ts';
import { pop } from './people.ts';
import { buildFx, mon } from './rooms.ts';
import type { State } from '../sim/logic.ts';
import { s } from './state.ts';

/** Each room's graduated thing, on its plot (tiles), reserved from the start. */
export const GPLOT: Plot[] = [
  { x: 6 + 12 / TS, y: 5 + 12 / TS, w: 32 / TS, h: 32 / TS },        // Mazes: the sub-lab, at the left of the room's wall screen
  { x: SPINE[0] - .3, y: 4.8, w: SPINE[1] - SPINE[0] + .3, h: 20.1 }, // Sorting: the conveyor, along the corridors' south edges
  { x: -2.95, y: 11.9, w: 1.5, h: 2 },                               // Arithmetic: the proof checker, on the lawn by the grading office
  { x: 20.45, y: 32.6, w: .9, h: .9 },                               // Block towers: the crane's footing, east of the data halls
  { x: -6.1, y: 37.4, w: 3.2, h: 3.4 },                              // Circuits: the fab, west of the substation, on the power line
  { x: 21.9, y: 25.5, w: 2.8, h: 3 },                                // Protein folding: the wet lab, east of the cooling plant
  { x: 3.1, y: 30.65, w: 2.7, h: 1.15 },                             // Drawing: the studio, under the data archive
  LAY.servers,                                                       // GPU kernels: the server room's racks
];
const SAY = [
  'Mazes graduated: a small lab now runs inside the room, on the left of its screen.',
  'Sorting graduated: a conveyor carries data from the archive to every room.',
  'Arithmetic graduated: a proof checker stands on the lawn by the grading office.',
  'Block towers graduated: a crane stands on the campus, east of the data halls.',
  'Circuits graduated: a chip fab stands west of the substation, on the power line.',
  'Protein folding graduated: a wet lab stands east of the cooling plant.',
  'Drawing graduated: a studio stands under the data archive.',
  'GPU kernels graduated: every rack runs the kernels it wrote.',
];
const ARC = 1.2, BUILD = 1.2; // seconds: the spark's flight, then the build

/* ---- which rooms have graduated, and the show when one does ---- */
const shown = new Uint8Array(NS); // 1 once the thing stands on its plot
const fx = new Float32Array(NS).fill(-1); // seconds into the show, or -1
let seenS: State | null = null;
/** Follow s.grad: a room that graduates while the lab is open gets the show; a loaded save just stands. */
export function stepGrad(dt: number) {
  const g = s.grad || []; drawn.fill(0);
  if (seenS !== s) { seenS = s; for (let k = 0; k < NS; k++) { shown[k] = g[k] ? 1 : 0; fx[k] = -1; } return; }
  for (let k = 0; k < NS; k++) {
    if (g[k] && !shown[k] && fx[k] < 0) { fx[k] = 0; mon[k].flash = 2; }
    if (!g[k]) { shown[k] = 0; fx[k] = -1; continue; }
    if (fx[k] >= 0) {
      const was = fx[k]; fx[k] += dt;
      if (was < ARC && fx[k] >= ARC) shown[k] = 1;
      if (fx[k] >= ARC + BUILD) { fx[k] = -1; const p = GPLOT[k]; pop(p.x + p.w / 2, p.y + Math.min(p.h, 2) / 2, 'graduated', COL.or2); toast(SAY[k], false, 5200); }
    }
  }
}
/** How built the thing is (0..1): 1 when calm, rising under the scan line during the show. */
function built(k: number) { return !shown[k] ? 0 : fx[k] < 0 ? 1 : Math.min(1, (fx[k] - ARC) / BUILD); }

/** Draw room k's thing revealed to `b` (0..1): clipped to the part the scan line has passed, which it marks. */
const drawn = new Uint8Array(NS); // drawn this frame (for checks)
function reveal(c: Ctx, k: number, b: number, draw: () => void) {
  drawn[k] = 1;
  if (b >= 1) { draw(); return; }
  const p = GPLOT[k], X = p.x * TS - 6, Y = p.y * TS - 6, W = p.w * TS + 12, H = p.h * TS + 12, y = Y + H * (1 - b);
  c.save(); c.beginPath(); c.rect(X - 200, y, W + 400, H + 400); c.clip(); draw(); c.restore();
  c.fillStyle = alpha('or', .8 * (1 - b * .5)); c.fillRect(X, y - 1.5, W, 3);
}

/* ---- the things ---- */
let beltPhase = 0;
const BELT_Y = [4.86, 9.86, 14.86, 19.86], BELT_X = SPINE[0] - .25, DOOR_X = LAY.data.x + LAY.data.w / 2, ARCHIVE_Y = 24.86;
const DASH_BELT = [2.2, 7], DASH_WATER = [4, 3], DASH_POWER = [5, 4], NONE: number[] = [];
/** Sorting's conveyor on the corridor floors, from the data archive's door to every row of rooms; data rides it only while it flows. */
export function drawConveyor(c: Ctx, G: Derived, dt: number) {
  const b = built(1); if (!b) return;
  reveal(c, 1, b, () => {
    const x0 = BELT_X * TS, x1 = SPINE[1] * TS + 6;
    c.beginPath(); c.moveTo(DOOR_X * TS, ARCHIVE_Y * TS); c.lineTo(x0, ARCHIVE_Y * TS); c.lineTo(x0, BELT_Y[0] * TS);
    for (const y of BELT_Y) { c.moveTo(x0, y * TS); c.lineTo(x1, y * TS); }
    c.strokeStyle = COL.panel; c.lineWidth = 3.4; c.stroke();
    c.strokeStyle = alpha('white', .07); c.lineWidth = 3.4; c.setLineDash([1, 3]); c.stroke();
    const flow = Math.max(0, Math.min(1, G.dataEff || 0)); beltPhase += dt * 14 * flow;
    if (flow > 0) { c.strokeStyle = alpha('data', .9); c.lineWidth = 2.2; c.setLineDash(DASH_BELT); c.lineDashOffset = -beltPhase; c.stroke(); }
    c.setLineDash(NONE); c.lineDashOffset = 0;
  });
}
/** Arithmetic's proof checker: a booth on the lawn by the grading office; its proof lines check off one by one. */
function drawProof(c: Ctx, now: number) {
  const p = GPLOT[2], X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
  c.fillStyle = alpha('void', .45); c.fillRect(X + 2, Y + 3, W, H);
  c.fillStyle = COL.card2; c.fillRect(X, Y, W, H); c.strokeStyle = alpha('slate', .5); c.lineWidth = 1.4; c.strokeRect(X, Y, W, H);
  c.strokeStyle = COL.steel; c.lineWidth = 1; c.beginPath(); c.moveTo(X + W, Y + H * .55); c.lineTo(SPINE[0] * TS - 10, Y + H * .55); c.stroke();
  c.fillStyle = COL.screen; c.fillRect(X + 4, Y + 5, W - 8, H - 16);
  const on = Math.floor(now / 700) % 5;
  for (let i = 0; i < 4; i++) { const ly = Y + 9 + i * 5.5, done = i < on;
    c.fillStyle = done ? alpha('good', .8) : alpha('slate', .35); c.fillRect(X + 7, ly, W - 22, 1.6);
    if (done) { c.strokeStyle = COL.good; c.lineWidth = .9; c.beginPath(); c.moveTo(X + W - 12, ly + .6); c.lineTo(X + W - 10.5, ly + 2); c.lineTo(X + W - 7.5, ly - 1.4); c.stroke(); } }
  c.font = FONT.tiny; c.fillStyle = COL.mu; c.textAlign = 'left'; c.fillText('proofs', X + 4, Y + H - 4);
}
/** Block towers' crane: a lattice footing and a jib that turns toward a room being built, and rests when nothing is. */
let jib = 2.6;
function drawCrane(c: Ctx, now: number, dt: number) {
  const p = GPLOT[3], cx = (p.x + p.w / 2) * TS, cy = (p.y + p.h / 2) * TS, L = 4.6 * TS, Lc = 1.3 * TS;
  let want = 2.6; for (const id in buildFx) { const r = LAY[id]; if (r) want = Math.atan2((r.y + r.h / 2) * TS - cy, (r.x + r.w / 2) * TS - cx); }
  let d = want - jib; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  jib += Math.sign(d) * Math.min(Math.abs(d), dt * .5);
  const ux = Math.cos(jib), uy = Math.sin(jib), tx = cx + ux * L, ty = cy + uy * L, bx = cx - ux * Lc, by = cy - uy * Lc;
  c.strokeStyle = alpha('void', .35); c.lineWidth = 3; c.beginPath(); c.moveTo(bx + 6, by + 8); c.lineTo(tx + 6, ty + 8); c.stroke();
  const S = p.w * TS; c.fillStyle = COL.panel; c.fillRect(cx - S / 2, cy - S / 2, S, S);
  c.strokeStyle = COL.gold; c.lineWidth = 1; c.strokeRect(cx - S / 2, cy - S / 2, S, S); c.beginPath(); c.moveTo(cx - S / 2, cy - S / 2); c.lineTo(cx + S / 2, cy + S / 2); c.moveTo(cx + S / 2, cy - S / 2); c.lineTo(cx - S / 2, cy + S / 2); c.stroke();
  c.strokeStyle = COL.gold; c.lineWidth = 2.6; c.beginPath(); c.moveTo(bx, by); c.lineTo(tx, ty); c.stroke();
  c.strokeStyle = COL.walnut; c.lineWidth = .7; c.beginPath(); for (let i = 0; i < 14; i++) { const f = i / 14, g = (i + 1) / 14, s0 = i % 2 ? 1.3 : -1.3;
    c.moveTo(cx + ux * L * f - uy * s0, cy + uy * L * f + ux * s0); c.lineTo(cx + ux * L * g + uy * s0, cy + uy * L * g - ux * s0); } c.stroke();
  c.fillStyle = COL.gate; c.fillRect(bx - 3.5, by - 3.5, 7, 7);
  const tr = .55 + .25 * Math.sin(now / 2600), hx = cx + ux * L * tr, hy = cy + uy * L * tr;
  c.fillStyle = COL.steel; c.fillRect(hx - 2, hy - 2, 4, 4); c.strokeStyle = alpha('slate', .6); c.lineWidth = .6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 3, hy + 6); c.stroke();
  c.fillStyle = (now / 900 | 0) % 2 ? COL.bad : alpha('bad', .25); c.fillRect(tx - 1.2, ty - 1.2, 2.4, 2.4);
}
/** Circuits' fab: a clean-room block with exhaust stacks, fed from the power line; the feed moves only with power to spare. */
function drawFab(c: Ctx, G: Derived, now: number) {
  const p = GPLOT[4], X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS, short = G.powerEff < 1, fy = Y + H * .5;
  c.strokeStyle = short ? alpha('bad', .7) : alpha('or', .55); c.lineWidth = 1.4; c.setLineDash(DASH_POWER); c.lineDashOffset = short ? 0 : now / 70;
  c.beginPath(); c.moveTo(LINE_X * TS, fy); c.lineTo(X + W, fy); c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0;
  c.fillStyle = alpha('void', .45); c.fillRect(X + 3, Y + 4, W, H);
  c.fillStyle = COL.card2; c.fillRect(X, Y, W, H); c.strokeStyle = COL.edge; c.lineWidth = 2; c.strokeRect(X, Y, W, H);
  c.strokeStyle = alpha('white', .05); c.lineWidth = 1; for (let gx = 8; gx < W; gx += 8) { c.beginPath(); c.moveTo(X + gx, Y + 2); c.lineTo(X + gx, Y + H - 2); c.stroke(); }
  const ccx = X + W * .42, ccy = Y + H * .45, q = 9;
  c.fillStyle = COL.screen; c.fillRect(ccx - q, ccy - q, q * 2, q * 2); c.strokeStyle = COL.or; c.lineWidth = 1.2; c.strokeRect(ccx - q, ccy - q, q * 2, q * 2);
  c.fillStyle = COL.or2; for (let i = 0; i < 4; i++) { const o = -q + 3 + i * 4.6; c.fillRect(ccx + o, ccy - q - 3, 1.4, 3); c.fillRect(ccx + o, ccy + q, 1.4, 3); c.fillRect(ccx - q - 3, ccy + o, 3, 1.4); c.fillRect(ccx + q, ccy + o, 3, 1.4); }
  c.fillStyle = alpha('or', .5 + .3 * Math.sin(now / 500)); c.fillRect(ccx - 3, ccy - 3, 6, 6);
  for (let i = 0; i < 2; i++) { const sx = X + W - 11, sy = Y + 11 + i * 16; c.fillStyle = COL.rack; c.beginPath(); c.arc(sx, sy, 4.5, 0, 7); c.fill(); c.strokeStyle = COL.gate; c.lineWidth = 1; c.stroke();
    if (!short) { const f = (now / 1800 + i * .5) % 1; c.fillStyle = alpha('white', .16 * (1 - f)); c.beginPath(); c.arc(sx + f * 6, sy - f * 10, 2.5 + f * 4, 0, 7); c.fill(); } }
  c.font = FONT.small; c.fillStyle = COL.mu; c.textAlign = 'left'; c.fillText('fab', X + 4, Y + H - 4);
}
/** Protein folding's wet lab: glass over benches of flasks, fed by a water line from the cooling plant. */
function drawWet(c: Ctx, G: Derived, now: number) {
  const p = GPLOT[5], X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS, hot = G.coolEff < 1, wy = Y + H * .5;
  c.strokeStyle = hot ? alpha('bad', .7) : alpha('water', .6); c.lineWidth = 1.8; c.setLineDash(DASH_WATER); c.lineDashOffset = hot ? 0 : -now / 50;
  c.beginPath(); c.moveTo(SPINE[1] * TS + 10, wy); c.lineTo(X, wy); c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0;
  c.fillStyle = alpha('void', .45); c.fillRect(X + 3, Y + 4, W, H);
  c.fillStyle = COL.floorCooling; c.fillRect(X, Y, W, H); c.strokeStyle = alpha('slate', .45); c.lineWidth = 2.2; c.strokeRect(X, Y, W, H);
  c.strokeStyle = alpha('white', .14); c.lineWidth = .6; c.strokeRect(X + 2, Y + 2, W - 4, H - 4);
  for (let r = 0; r < 2; r++) { const by = Y + 12 + r * 20; c.fillStyle = COL.panel; c.fillRect(X + 6, by, W - 12, 6);
    for (let i = 0; i < 5; i++) { const fx0 = X + 10 + i * 10.5, on = (Math.floor(now / 600) + i + r * 2) % 5 === 0; c.fillStyle = on ? COL.good : alpha('water', .75); c.beginPath(); c.arc(fx0, by + 3, 1.9, 0, 7); c.fill(); } }
  c.strokeStyle = COL.or2; c.lineWidth = 1; c.beginPath(); const sx = X + W - 16, sy = Y + 6; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2 + now / 1600; const px = sx + i * 1.4, py = sy + Math.sin(a) * 1.6; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
  c.font = FONT.small; c.fillStyle = COL.mu; c.textAlign = 'left'; c.fillText('wet lab', X + 4, Y + H - 4);
}
/** Drawing's studio: a low building under the data archive with three easels, each picture drawn from the last. */
function drawStudio(c: Ctx, now: number) {
  const p = GPLOT[6], X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
  c.strokeStyle = alpha('data', .5); c.lineWidth = 1; c.beginPath(); c.moveTo(X + 6, Y); c.lineTo(X + 6, 30.1 * TS); c.stroke();
  c.fillStyle = alpha('void', .45); c.fillRect(X + 2, Y + 3, W, H);
  c.fillStyle = COL.floorOffice; c.fillRect(X, Y, W, H); c.strokeStyle = COL.edge; c.lineWidth = 1.6; c.strokeRect(X, Y, W, H);
  const step = Math.floor(now / 1500);
  for (let i = 0; i < 3; i++) { const ex = X + 12 + i * 13, ey = Y + 4; c.fillStyle = COL.paper2; c.fillRect(ex, ey, 9, 9);
    const h = (step + i) % 4; c.strokeStyle = [COL.or, COL.water, COL.good, COL.or2][h]; c.lineWidth = 1.1; c.beginPath(); c.moveTo(ex + 1.5, ey + 7 - h * .5); c.quadraticCurveTo(ex + 4.5, ey + 1 + h, ex + 7.5, ey + 6); c.stroke(); }
  c.font = FONT.tiny; c.fillStyle = COL.mu; c.textAlign = 'left'; c.fillText('studio', X + W - 25, Y + H - 4);
}
/** GPU kernels: every rack in the server room glows orange with the kernels it wrote (the halls' racks glow in campus.ts). */
function drawKernels(c: Ctx, now: number) {
  const n = Math.min(MAX_RACKS, s.racks || 0);
  for (let i = 0; i < n; i++) { c.strokeStyle = alpha('or', .45 + .25 * Math.sin(now / 500 + i * .7)); c.lineWidth = 1.2; c.strokeRect(rackX(i) - 1.5, rackY(i) - 1.5, 14, 19); }
}
/** Mazes' sub-lab: a small lab drawn into the left of the room's wall screen: one training room, a bench, two people. */
function drawSubInset(c: Ctx, now: number) {
  const p = GPLOT[0], X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
  c.fillStyle = COL.shell; c.fillRect(X, Y, W, H); c.strokeStyle = COL.or; c.lineWidth = 1; c.strokeRect(X + .5, Y + .5, W - 1, H - 1);
  const rx = X + 4, ry = Y + 4, rw = W - 8, rh = 13;
  c.fillStyle = COL.floor; c.fillRect(rx, ry, rw, rh); c.strokeStyle = COL.edge; c.lineWidth = .8; c.strokeRect(rx, ry, rw, rh);
  c.fillStyle = COL.screen; c.fillRect(rx + 2, ry + 2, rw - 4, 5);
  const t = (now / 2400) % 1; c.fillStyle = COL.or2; c.fillRect(rx + 3, ry + 4, (rw - 6) * t, 1.2);
  c.fillStyle = COL.panel; c.fillRect(X + 5, Y + H - 9, 9, 4); c.fillStyle = alpha('or2', .7); c.fillRect(X + 7, Y + H - 10.5, 5, 2);
  for (let i = 0; i < 2; i++) { const f = (now / 3200 + i * .5) % 1, k = f < .5 ? f * 2 : 2 - f * 2, px = X + 9 + (W - 18) * (i ? 1 - k : k) * .9, py = Y + H - 13 + (i ? -2 : 1);
    c.fillStyle = i ? COL.slate : COL.or2; c.beginPath(); c.arc(px, py, 1.6, 0, 7); c.fill(); }
}

/** The things inside the building, drawn over the rooms: the sub-lab on the Mazes screen and the kernels' glow. */
export function drawGradRooms(c: Ctx, now: number) {
  if (shown[0] && s.st[0].built) reveal(c, 0, built(0), () => drawSubInset(c, now));
  if (shown[7] && s.rooms.servers) reveal(c, 7, built(7), () => drawKernels(c, now));
}
/** The things on the grounds, drawn with the campus, under the trees (the crane, which is tall, comes after them). */
export function drawGradGrounds(c: Ctx, G: Derived, now: number) {
  if (shown[2]) reveal(c, 2, built(2), () => drawProof(c, now));
  if (shown[4]) reveal(c, 4, built(4), () => drawFab(c, G, now));
  if (shown[5]) reveal(c, 5, built(5), () => drawWet(c, G, now));
  if (shown[6]) reveal(c, 6, built(6), () => drawStudio(c, now));
}
export function drawGradCrane(c: Ctx, now: number, dt: number) { if (shown[3]) reveal(c, 3, built(3), () => drawCrane(c, now, dt)); }
/** The show: a spark flies from the room's wall screen to the plot, leaving a fading trail. */
export function drawGradFx(c: Ctx) {
  for (let k = 0; k < NS; k++) { if (fx[k] < 0 || fx[k] > ARC + .4) continue;
    const r = LAY['s' + k], p = GPLOT[k], ax = (r.x + r.w / 2) * TS, ay = (r.y + 1.1) * TS, bx = (p.x + p.w / 2) * TS, by = (p.y + Math.min(p.h, 2) / 2) * TS;
    const mx = (ax + bx) / 2, my = Math.min(ay, by) - Math.max(30, Math.hypot(bx - ax, by - ay) * .25), t = Math.min(1, fx[k] / ARC), fade = fx[k] > ARC ? 1 - (fx[k] - ARC) / .4 : 1;
    const at = (u: number, o: number[]) => { const v = 1 - u; o[0] = v * v * ax + 2 * v * u * mx + u * u * bx; o[1] = v * v * ay + 2 * v * u * my + u * u * by; return o; };
    const o = [0, 0]; c.lineWidth = 2; c.strokeStyle = alpha('or', .55 * fade); c.beginPath();
    for (let i = 0; i <= 24; i++) { const u = Math.max(0, t - .35) + (t - Math.max(0, t - .35)) * i / 24; at(u, o); i ? c.lineTo(o[0], o[1]) : c.moveTo(o[0], o[1]); } c.stroke();
    if (fx[k] <= ARC) { at(t, o); c.fillStyle = COL.or2; c.beginPath(); c.arc(o[0], o[1], 3.2, 0, 7); c.fill(); c.fillStyle = alpha('or', .25); c.beginPath(); c.arc(o[0], o[1], 7, 0, 7); c.fill(); } }
}
/** For checks: which things stand, which show is running, and each plot (tiles). */
export function gradState() { return { shown: Array.from(shown), fx: Array.from(fx), drawn: Array.from(drawn), plots: GPLOT.map(p => [p.x, p.y, p.w, p.h]) }; }

