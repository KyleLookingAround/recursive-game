// Rooms that have passed their exam, on the map (docs/ideas/ROOM-LOOPS.md; src/sim/exam.ts): what a room's loop built leaves the room and stands
// in the world as a thing of its own. Each kind of thing (a room's `grad.kind` in content/rooms.json) has a drawer here
// and a plot reserved from the start (GPLOT), outside the fitted lab or
// on what is already drawn there (a corridor, the server room), so nothing moves when one appears. Mazes' has none: it is a job (exam.ts).
// When a room passes while the player watches, its envelope opens on its last cards (letterNow(), drawn by exam.ts); then a spark leaves the room's wall screen for the plot and the thing
// builds up under a scan line (about 2.4 s); then it is calm, moving only with a cause (data on the conveyor, a build
// for the crane, power for the fab, water for the wet lab). Loaded saves show what has graduated, without the show.
import { GRAD_K, NS, ROOM_DEFS } from '../sim/logic.ts';
import type { GradKind } from '../data/types.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { FONT, alpha } from './paint.ts';
import { DROP, LAY, TS, doorOf, siteId } from './layout.ts';
import type { Plot } from './layout.ts';
import { LINE_X, SOUTH3, lid, run } from './campus.ts';
import { MAX_RACKS, rackX, rackY } from './racks.ts';
import { toast } from './modals.ts';
import { pop } from './people.ts';
import { wayParts } from './walks.ts';
import { buildFx, mon } from './rooms.ts';
import type { State } from '../sim/logic.ts';
import { s } from './state.ts';

const CI_AT = GRAD_K.ci >= 0 ? ROOM_DEFS[GRAD_K.ci].plot : { x: 0, y: 30 }; // the room the CI booth stands beside
const PUZ_AT = GRAD_K.puzzles >= 0 ? ROOM_DEFS[GRAD_K.puzzles].plot : { x: 6, y: 30, w: 6, h: 4 }; // the room the puzzle board stands under
const ARENA_AT = GRAD_K.arena >= 0 ? ROOM_DEFS[GRAD_K.arena].plot : { x: 12, y: 30, w: 6, h: 4 }; // the room the arena stands east of
/** Each kind of thing, on its plot (tiles), reserved from the start. */
export const GPLOT: Record<Exclude<GradKind, 'grades'>, Plot> = {
  pipeline: { x: 11.6, y: 13.2, w: 13, h: 7.4 }, // Sorting: the conveyor, along the ways from the library to every room; its show is the stretch over the lawn
  proof: { x: -3.6, y: LAY.grading.y + 1.9, w: 1.5, h: 2 },                                 // Arithmetic: the proof checker, on the lawn by the grading office
  crew: { x: 23.6, y: 24.6, w: .9, h: .9 },                                  // Block towers: the crane's footing, east of the data halls
  fab: { x: -6.1, y: 37.4 + DROP, w: 3.2, h: 3.4 },                                  // Circuits: the fab, west of the substation, on the power line
  wetlab: { x: -4.9, y: 35.2, w: 2.8, h: 3 },                                // Protein folding: the wet lab, on the grass west of its room
  studio: { x: 9.2, y: 39.8, w: 2.7, h: 1.15 },                              // Drawing: the studio, on the grass south of its room
  kernels: LAY.servers,                                                       // GPU kernels: the server room's racks
  ci: { x: CI_AT.x + 2.2, y: CI_AT.y - 3.2, w: 1.5, h: 2.4 },                          // Code repair: the CI booth, on the west lawn beside the room
  puzzles: { x: PUZ_AT.x + 1.1, y: PUZ_AT.y - 1.9, w: 4.2, h: 1.15 },            // Abstraction: the puzzle board, on the lawn under the building, beside the studio
  arena: { x: ARENA_AT.x + 1.2, y: 31.2, w: 5, h: 3.4 },          // Games: the arena, on the east lawn past the fibre trench
};
/** The plot of what room k builds (none for a room with no exam, nor for Mazes, whose job stands nowhere). */
const plotOf = (k: number): Plot | null => { const g = ROOM_DEFS[k].grad; return g && g.kind !== 'grades' ? GPLOT[g.kind] : null; };
export const gradPlot = plotOf;
/** The room that graduates into this kind, if it is built into the room list and its thing stands. */
const K = GRAD_K, up = (kind: GradKind) => K[kind] >= 0 && !!shown[K[kind]];
const ARC = 1.2, BUILD = 1.2; // seconds: the spark's flight, then the build
/** Seconds after a show before the next may start: its toast's time, so two shows never overlap (founder brief 5 of
 *  21 Dec, 12:11: two at once means neither is seen). Rooms that graduate together wait their turn, lowest first. */
export const SHOW_GAP = 5.2;

/* ---- which rooms have graduated, and the show when one does ---- */
const shown = new Uint8Array(NS); // 1 once the thing stands on its plot
const fx = new Float32Array(NS).fill(-1); // seconds into the show, or -1
/** 1 for a room that graduated while the lab was open, until the player has seen what it built (world.ts clears it). */
export const freshGrad = new Uint8Array(NS);
let seenS: State | null = null, hold = 0; // hold: seconds until the next show may start
/** Seconds the envelope of a room's exam is up before what the room built goes up. */
export const LETTER = 3;
let letter: { k: number; at: number } | null = null;
export const letterNow = () => letter;
/** Follow s.grad: a room that graduates while the lab is open gets the show, one at a time; a loaded save just stands. */
export function stepGrad(dt: number) {
  const g = s.grad || []; drawn.fill(0);
  if (seenS !== s) { seenS = s; hold = 0; letter = null; for (let k = 0; k < NS; k++) { shown[k] = g[k] ? 1 : 0; fx[k] = -1; freshGrad[k] = 0; } return; }
  hold = Math.max(0, hold - dt);
  let busy = false;
  for (let k = 0; k < NS; k++) {
    if (!g[k]) { shown[k] = 0; fx[k] = -1; freshGrad[k] = 0; continue; }
    if (!plotOf(k)) { shown[k] = 1; continue; } // nothing goes up for it (Mazes: its scene is exam.ts's)
    if (fx[k] >= 0) {
      busy = true; const was = fx[k]; fx[k] += dt;
      if (was < ARC && fx[k] >= ARC) shown[k] = 1;
      if (fx[k] >= ARC + BUILD) { fx[k] = -1; busy = false; hold = SHOW_GAP; freshGrad[k] = 1; const p = plotOf(k)!; pop(p.x + p.w / 2, p.y + Math.min(p.h, 2) / 2, 'passed', COL.or2); for (const m of s.marks?.[k] || []) delete m.run; /* its cards have been shown */ toast(ROOM_DEFS[k].grad!.say, false, SHOW_GAP * 1000); }
    }
  }
  if (busy || hold > 0) return;
  if (letter) { if ((letter.at += dt) >= LETTER) { fx[letter.k] = 0; mon[letter.k].flash = 2; letter = null; } return; }
  for (let k = 0; k < NS; k++) if (g[k] && !shown[k] && fx[k] < 0) { letter = { k, at: 0 }; break; } // the next waiting room's show, its envelope first
}
/** A graduation show is playing, its toast is still up, or a graduated room waits for its show: an event card waits
 *  meanwhile (round 8: a card over the show means neither is seen). */
export function gradBusy() {
  if (hold > 0) return true;
  const g = s.grad || [];
  for (let k = 0; k < NS; k++) if (fx[k] >= 0 || (g[k] && !shown[k])) return true;
  return false;
}
/** The room whose show is playing, or -1: the auto camera brings its plot into the free window for it (world.ts). */
export function gradShowing() { for (let k = 0; k < NS; k++) if (fx[k] >= 0) return k; return -1; }
/** Seconds a show takes, the spark's flight and the build. */
export const SHOW_TIME = ARC + BUILD;
/** How built the thing is (0..1): 1 when calm, rising under the scan line during the show. */
function built(k: number) { return !shown[k] ? 0 : fx[k] < 0 ? 1 : Math.min(1, (fx[k] - ARC) / BUILD); }

/** Draw room k's thing revealed to `b` (0..1): clipped to the part the scan line has passed, which it marks. */
const drawn = new Uint8Array(NS); // drawn this frame (for checks)
function reveal(c: Ctx, k: number, b: number, draw: () => void) {
  drawn[k] = 1;
  if (b >= 1) { draw(); return; }
  const p = plotOf(k)!, X = p.x * TS - 6, Y = p.y * TS - 6, W = p.w * TS + 12, H = p.h * TS + 12, y = Y + H * (1 - b);
  c.save(); c.beginPath(); c.rect(X - 200, y, W + 400, H + 400); c.clip(); draw(); c.restore();
  c.fillStyle = alpha('or', .8 * (1 - b * .5)); c.fillRect(X, y - 1.5, W, 3);
}

/* ---- the things ---- */
let beltPhase = 0;
const DASH_BELT = [2.2, 7], DASH_WATER = [4, 3], DASH_POWER = [5, 4], NONE: number[] = [];
/** Sorting's conveyor on the corridor floors, from the data archive's door to every row of rooms; data rides it only while it flows. */
export function drawConveyor(c: Ctx, G: Derived, dt: number) {
  const k = K.pipeline, b = k >= 0 ? built(k) : 0; if (!b) return;
  reveal(c, k, b, () => {
    c.lineJoin = 'round'; const B = beltWays(), all = (c: Ctx) => { c.beginPath(); for (const w of B) w.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); }, each = (c: Ctx, off: number) => { for (const w of B) { c.lineDashOffset = off + w.from; c.beginPath(); w.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } };
    all(c); c.strokeStyle = COL.panel; c.lineWidth = 3.4; c.stroke(); slats(c, B);
    const flow = Math.max(0, Math.min(1, G.dataEff || 0)); beltPhase += dt * 14 * flow;
    if (flow > 0) { c.strokeStyle = alpha('data', .9); c.lineWidth = 2.2; c.setLineDash(DASH_BELT); each(c, -beltPhase); }
    c.setLineDash(NONE); c.lineDashOffset = 0; drawHatches(c);
  });
}
/* The belt's slats: a faint line across it every 4 px, one px wide, as a dashed stroke would lay them (dash 1, gap 3, from the start of each way). Dashed, they were some 800
   dashes a frame. Along a straight stretch the same slats are a tile repeated, so each stretch is stroked whole with a pattern set where its dashes fell. A stretch that is not
   level or upright keeps its dashes. */
let slatH: CanvasPattern | null = null, slatV: CanvasPattern | null = null, slatOn: unknown = null;
function slats(c: Ctx, B: { pts: [number, number][]; from: number }[]) {
  if (slatOn !== c || !slatH || !slatV) { const tile = (w: number, h: number) => { const e = document.createElement('canvas'); e.width = w; e.height = h; const g = e.getContext('2d')!; g.fillStyle = alpha('white', .07); g.fillRect(0, 0, 1, 1); return c.createPattern(e, 'repeat')!; }; slatH = tile(4, 1); slatV = tile(1, 4); slatOn = c; }
  c.lineWidth = 3.4; c.lineCap = 'butt';
  for (const w of B) { let d = w.from; for (let i = 1; i < w.pts.length; i++) { const [ax, ay] = w.pts[i - 1], [bx, by] = w.pts[i], l = Math.hypot(bx - ax, by - ay); if (l > 0) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by);
        if (Math.abs(by - ay) < 1e-6) { slatH.setTransform(new DOMMatrix([1, 0, 0, 1, bx > ax ? ax - d : ax + d - 1, 0])); c.strokeStyle = slatH; c.stroke(); }
        else if (Math.abs(bx - ax) < 1e-6) { slatV.setTransform(new DOMMatrix([1, 0, 0, 1, 0, by > ay ? ay - d : ay + d - 1])); c.strokeStyle = slatV; c.stroke(); }
        else { c.strokeStyle = alpha('white', .07); c.setLineDash([1, 3]); c.lineDashOffset = d; c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0; } } d += l; } } }
/* The belt's ways, each stretch once. The belt runs on the hallways' floors only: between buildings it goes underground, through a hatch at each end (it followed the paths
   over the lawns in 159 short stretches, which cost 1.3 ms a frame and crossed the walk and the green). `from` is where each stretch's dashes start. In world px. */
let beltKey = '', beltOf: unknown = null, belt: { pts: [number, number][]; from: number }[] = [], hatches: [number, number][] = [];
function beltWays() { let key = ''; for (let k = 0; k < NS; k++) key += s.st[k].built ? 1 : 0; key += Object.keys(s.rooms || {}).length + ' ' + LAY.data.x + ' ' + LAY.data.y; if (key === beltKey && beltOf === LAY) return belt; beltKey = key; beltOf = LAY; belt = []; hatches = []; const seen = new Set<string>(), px = ([x, y]: [number, number]) => [x * TS, (y + .36) * TS] as [number, number];
  const hatch = (p: [number, number]) => { const q = px(p); if (!hatches.some(h => Math.hypot(h[0] - q[0], h[1] - q[1]) < 2)) hatches.push(q); };
  for (let k = 0; k < NS; k++) if (s.st[k].built) { const W = wayParts('data', siteId(k)); W.forEach((w, i) => { if (w.out) return; if (i === 0 || W[i - 1].out) hatch(w.pts[0]); if (i < W.length - 1 && W[i + 1].out) hatch(w.pts[w.pts.length - 1]); if (seen.has(w.key)) return; seen.add(w.key); belt.push({ pts: w.pts.map(px), from: 0 }); }); if (W.length && W[0].out) hatch(W[0].pts[0]); }
  return belt; }
/** The hatches where the belt goes under the ground: a steel lid in a frame, set in the floor. */
function drawHatches(c: Ctx) { for (const [x, y] of hatches) { c.fillStyle = alpha('void', .5); c.fillRect(x - 5, y - 4, 10.6, 8.6); c.fillStyle = COL.steel; c.fillRect(x - 5, y - 4.4, 10, 8); c.fillStyle = COL.panel; c.fillRect(x - 4, y - 3.4, 8, 6); c.fillStyle = alpha('white', .1); c.fillRect(x - 4, y - .6, 8, .7); } }
/** Arithmetic's proof checker: a booth on the lawn by the grading office; its proof lines check off one by one. */
function drawProof(c: Ctx, now: number) {
  const p = GPLOT.proof, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
  c.fillStyle = alpha('void', .45); c.fillRect(X + 2, Y + 3, W, H);
  c.fillStyle = COL.card2; c.fillRect(X, Y, W, H); c.strokeStyle = alpha('slate', .5); c.lineWidth = 1.4; c.strokeRect(X, Y, W, H);
  if (!SOUTH3.campus) { c.strokeStyle = COL.steel; c.lineWidth = 1; c.beginPath(); c.moveTo(X + W, Y + H * .55); c.lineTo(LAY.grading.x * TS, Y + H * .55); c.stroke(); } // its cable to the office: in the ground in the 3D look, where the walk runs between them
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
  const p = GPLOT.crew, cx = (p.x + p.w / 2) * TS, cy = (p.y + p.h / 2) * TS, L = 4.6 * TS, Lc = 1.3 * TS;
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
  const p = GPLOT.fab, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS, short = G.powerEff < 1, fy = Y + H * .5;
  c.strokeStyle = short ? alpha('bad', .7) : alpha('or', .55); c.lineWidth = 1.4; c.setLineDash(DASH_POWER); c.lineDashOffset = short ? 0 : now / 70;
  c.beginPath(); run(c, SOUTH3.campus ? X - 1.1 * TS : LINE_X * TS, fy, X + W, fy); c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0; if (SOUTH3.campus) lid(c, X - 1.1 * TS, fy); // the 3D look: the main comes up a step from its wall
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
/** Protein folding's wet lab: glass over benches of flasks, fed from the campus's water line. */
function drawWet(c: Ctx, G: Derived, now: number) {
  const p = GPLOT.wetlab, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS, hot = G.coolEff < 1, wy = Y + H * .5;
  c.strokeStyle = hot ? alpha('bad', .7) : alpha('water', .6); c.lineWidth = 1.8; c.setLineDash(DASH_WATER); c.lineDashOffset = hot ? 0 : -now / 50;
  c.beginPath(); run(c, SOUTH3.campus ? X - 1.1 * TS : (LINE_X + .55) * TS, wy, X + W, wy); c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0; if (SOUTH3.campus) lid(c, X - 1.1 * TS, wy);
  c.fillStyle = alpha('void', .45); c.fillRect(X + 3, Y + 4, W, H);
  c.fillStyle = COL.floorCooling; c.fillRect(X, Y, W, H); c.strokeStyle = alpha('slate', .45); c.lineWidth = 2.2; c.strokeRect(X, Y, W, H);
  c.strokeStyle = alpha('white', .14); c.lineWidth = .6; c.strokeRect(X + 2, Y + 2, W - 4, H - 4);
  for (let r = 0; r < 2; r++) { const by = Y + 12 + r * 20; c.fillStyle = COL.panel; c.fillRect(X + 6, by, W - 12, 6);
    for (let i = 0; i < 5; i++) { const fx0 = X + 10 + i * 10.5, on = (Math.floor(now / 600) + i + r * 2) % 5 === 0; c.fillStyle = on ? COL.good : alpha('water', .75); c.beginPath(); c.arc(fx0, by + 3, 1.9, 0, 7); c.fill(); } }
  c.strokeStyle = COL.or2; c.lineWidth = 1; c.beginPath(); const sx = X + W - 16, sy = Y + 6; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2 + now / 1600; const px = sx + i * 1.4, py = sy + Math.sin(a) * 1.6; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
  c.font = FONT.small; c.fillStyle = COL.mu; c.textAlign = 'left'; c.fillText('wet lab', X + 4, Y + H - 4);
}
/** Code repair's CI booth: a rack of test lights on the lawn, wired to the lab. Its lights go green in turn, faster the more
 * runs the grading office judges (G.J), and now and then one is amber: a test that only checks itself. */
function drawCI(c: Ctx, G: Derived, now: number) {
  const p = GPLOT.ci, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
  c.strokeStyle = COL.steel; c.lineWidth = 1; c.beginPath(); c.moveTo(X + W / 2, Y + H); c.lineTo(X + W / 2, CI_AT.y * TS); c.stroke();
  c.fillStyle = alpha('void', .45); c.fillRect(X + 2, Y + 3, W, H);
  c.fillStyle = COL.card2; c.fillRect(X, Y, W, H); c.strokeStyle = alpha('slate', .5); c.lineWidth = 1.4; c.strokeRect(X, Y, W, H);
  c.fillStyle = COL.screen; c.fillRect(X + 4, Y + 5, W - 8, H - 16);
  const lit = Math.floor(now / (500 + 1500 * (1 - Math.min(1, (G.J || 0) / 40)))) % 13; // faster the more runs the lab judges
  for (let i = 0; i < 12; i++) { const cx = X + 7 + (i % 3) * 7, cy = Y + 8 + Math.floor(i / 3) * 7.5, self = (i * 5 + Math.floor(now / 9000)) % 11 === 0;
    c.fillStyle = i < lit ? (self ? alpha('or2', .85) : alpha('good', .85)) : alpha('slate', .3); c.fillRect(cx, cy, 4.5, 4.5); }
  c.font = FONT.tiny; c.fillStyle = COL.mu; c.textAlign = 'left'; c.fillText('ci', X + 4, Y + H - 4);
}
/** Abstraction's puzzle board: a low board on the lawn under the room, wired to it, setting the lab three puzzles at a
 * time (an input and its answer each). A new set comes up faster the more runs the grading office judges (G.J); now and
 * then one is noise in an amber frame: a puzzle only the model can solve. */
const PUZ_SHAPES = [0b111101111, 0b010111010, 0b100110111, 0b111010010, 0b001011111, 0b101010101, 0b110011001];
function drawPuzzles(c: Ctx, G: Derived, now: number) {
  const p = GPLOT.puzzles, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
  c.strokeStyle = COL.steel; c.lineWidth = 1; c.beginPath(); c.moveTo(X + W / 2, Y + H); c.lineTo(X + W / 2, PUZ_AT.y * TS); c.stroke(); // wired to its room
  c.fillStyle = alpha('void', .45); c.fillRect(X + 2, Y + 3, W, H);
  c.fillStyle = COL.card2; c.fillRect(X, Y, W, H); c.strokeStyle = alpha('slate', .5); c.lineWidth = 1.4; c.strokeRect(X, Y, W, H);
  const set = Math.floor(now / (900 + 2600 * (1 - Math.min(1, (G.J || 0) / 40)))); // a new set the faster the lab judges
  const cols = [COL.arc1, COL.arc2, COL.arc3, COL.arc4, COL.arc6, COL.arc8], q = 2.6;
  for (let i = 0; i < 3; i++) { const bx = X + 5 + i * (W - 10) / 3, by = Y + 4, k = set * 3 + i, shape = PUZ_SHAPES[k % PUZ_SHAPES.length]!, col = cols[(k * 5) % cols.length]!;
    const junk = (k * 7) % 23 === 0; // now and then a puzzle only the model can solve
    for (let g = 0; g < 2; g++) for (let n = 0; n < 9; n++) { const r = Math.floor(n / 3), cc = n % 3, m = g ? 2 - cc : cc; // the answer: the input mirrored
      const on = junk && g ? (k * 31 + n * 17) % 3 > 0 : (shape >> (r * 3 + m)) & 1;
      c.fillStyle = on ? (junk && g ? cols[(k + n) % cols.length]! : col) : COL.arc0; c.fillRect(bx + g * (3 * q + 4) + cc * q, by + r * q, q - .4, q - .4); }
    if (junk) { c.strokeStyle = alpha('or2', .9); c.lineWidth = .8; c.strokeRect(bx + 3 * q + 3.5, by - .5, 3 * q + 1, 3 * q + 1); } }
  c.font = FONT.tiny; c.fillStyle = COL.mu; c.textAlign = 'left'; c.fillText('puzzles', X + W - 30, Y + H - 4);
}
/** Games' arena: a small stadium on the east lawn. The new model's boat (orange) races an old copy (grey) round it, a lap
 * for every so many runs the lab judges (G.J): with nothing judged, nobody races. The scoreboard fills three lights as the laps go. */
let lapF = 0;
function drawArena(c: Ctx, G: Derived, dt: number) {
  const p = GPLOT.arena, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS, cx = X + W / 2, cy = Y + H / 2 + 3, rx = W / 2 - 4, ry = H / 2 - 7;
  const oval = (a: number, b: number, col: string, w = 0) => { c.beginPath(); c.ellipse(cx, cy, a, b, 0, 0, 7); if (w) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); } else { c.fillStyle = col; c.fill(); } };
  c.save(); c.translate(2, 3); oval(rx + 3, ry + 3, alpha('void', .45)); c.restore();
  c.save(); c.translate(0, 3); oval(rx + 3, ry + 3, COL.wallFoot); c.restore(); oval(rx + 3, ry + 3, COL.wallFace); oval(rx + 3, ry + 3, COL.wallCap, 1.6); // the stands: a wall like the lab's, seen from the south
  c.setLineDash([1.5, 2.5]); oval(rx, ry, alpha('paper', .35), 1.6); c.setLineDash(NONE); // seats
  oval(rx - 3.5, ry - 3.5, COL.solar); oval(rx - 13, ry - 11, COL.grass); // the water, and the green in the middle
  lapF = (lapF + dt * .3 * Math.min(1, (G.J || 0) / 40)) % 3; // three laps to a race, as on the card
  const lane = (f: number, d: number, col: string) => { const a = Math.PI / 2 - f * Math.PI * 2, x = cx + Math.cos(a) * (rx - d), y = cy + Math.sin(a) * (ry - d), h = Math.atan2(-Math.cos(a) * (ry - d), Math.sin(a) * (rx - d));
    c.save(); c.translate(x, y); c.rotate(h); c.fillStyle = col; c.beginPath(); c.moveTo(3.4, 0); c.lineTo(-2.6, -1.8); c.lineTo(-2.6, 1.8); c.closePath(); c.fill(); c.restore(); };
  c.fillStyle = alpha('paper', .6); c.fillRect(cx - .6, cy + ry - 11, 1.2, 7.5); // the finish line
  lane(lapF - .06 * Math.min(1, lapF * 2), 5.6, COL.ring); lane(lapF, 8.8, COL.or);
  c.fillStyle = COL.screen; c.fillRect(cx - 11, Y - 1, 22, 7); c.strokeStyle = COL.edge; c.lineWidth = .8; c.strokeRect(cx - 11, Y - 1, 22, 7); // the scoreboard
  for (let i = 0; i < 3; i++) { c.fillStyle = i <= lapF - .001 ? COL.or2 : alpha('slate', .3); c.fillRect(cx - 8 + i * 6, Y + 1, 4, 3); }
  c.font = FONT.tiny; c.fillStyle = COL.mu; c.textAlign = 'center'; c.fillText('arena', cx, cy + 2.5); c.textAlign = 'left';
}
/** Drawing's studio: a low building on the lawn south of the room with three easels, each picture drawn from the last. */
function drawStudio(c: Ctx, now: number) {
  const p = GPLOT.studio, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
  c.strokeStyle = alpha('data', .5); c.lineWidth = 1; c.beginPath(); c.moveTo(X + 6, Y); c.lineTo(X + 6, (LAY[siteId(K.studio)].y + LAY[siteId(K.studio)].h + 1) * TS); c.stroke();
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
/** The things inside the building, drawn over the rooms: the kernels' glow. */
export function drawGradRooms(c: Ctx, now: number) {
  if (up('kernels') && s.rooms.servers) reveal(c, K.kernels, built(K.kernels), () => drawKernels(c, now));
}
/** The things on the grounds, drawn with the campus, under the trees (the crane, which is tall, comes after them). */
export function drawGradGrounds(c: Ctx, G: Derived, now: number, dt: number) {
  if (up('proof')) reveal(c, K.proof, built(K.proof), () => drawProof(c, now));
  if (up('fab')) reveal(c, K.fab, built(K.fab), () => drawFab(c, G, now));
  if (up('wetlab')) reveal(c, K.wetlab, built(K.wetlab), () => drawWet(c, G, now));
  if (up('studio')) reveal(c, K.studio, built(K.studio), () => drawStudio(c, now));
  if (up('ci')) reveal(c, K.ci, built(K.ci), () => drawCI(c, G, now));
  if (up('puzzles')) reveal(c, K.puzzles, built(K.puzzles), () => drawPuzzles(c, G, now));
  if (up('arena')) reveal(c, K.arena, built(K.arena), () => drawArena(c, G, dt));
}
export function drawGradCrane(c: Ctx, now: number, dt: number) { if (up('crew')) reveal(c, K.crew, built(K.crew), () => drawCrane(c, now, dt)); }
/** The show: a spark flies from the room's wall screen to the plot, leaving a fading trail. */
export function drawGradFx(c: Ctx) {
  for (let k = 0; k < NS; k++) { if (fx[k] < 0 || fx[k] > ARC + .4) continue;
    const r = LAY[siteId(k)], p = plotOf(k)!, ax = (r.x + r.w / 2) * TS, ay = (r.y + 1.1) * TS, bx = (p.x + p.w / 2) * TS, by = (p.y + Math.min(p.h, 2) / 2) * TS;
    const mx = (ax + bx) / 2, my = Math.min(ay, by) - Math.max(30, Math.hypot(bx - ax, by - ay) * .25), t = Math.min(1, fx[k] / ARC), fade = fx[k] > ARC ? 1 - (fx[k] - ARC) / .4 : 1;
    const at = (u: number, o: number[]) => { const v = 1 - u; o[0] = v * v * ax + 2 * v * u * mx + u * u * bx; o[1] = v * v * ay + 2 * v * u * my + u * u * by; return o; };
    const o = [0, 0]; c.lineWidth = 2; c.strokeStyle = alpha('or', .55 * fade); c.beginPath();
    for (let i = 0; i <= 24; i++) { const u = Math.max(0, t - .35) + (t - Math.max(0, t - .35)) * i / 24; at(u, o); i ? c.lineTo(o[0], o[1]) : c.moveTo(o[0], o[1]); } c.stroke();
    if (fx[k] <= ARC) { at(t, o); c.fillStyle = COL.or2; c.beginPath(); c.arc(o[0], o[1], 3.2, 0, 7); c.fill(); c.fillStyle = alpha('or', .25); c.beginPath(); c.arc(o[0], o[1], 7, 0, 7); c.fill(); } }
}
/** For checks: which things stand, which show is running, and each plot (tiles). */
export function gradState() { return { hold, shown: Array.from(shown), fx: Array.from(fx), fresh: Array.from(freshGrad), drawn: Array.from(drawn), plots: ROOM_DEFS.map((r, k) => { const p = plotOf(k); return p ? [p.x, p.y, p.w, p.h] : null; }) }; }
