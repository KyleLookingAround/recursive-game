// Graduated rooms on the map (R13, docs/ideas/ROOM-LOOPS.md): what a room's loop built leaves the room and stands
// in the world as a thing of its own. Each kind of thing (a room's `grad.kind` in content/rooms.json) has a drawer here
// and a plot reserved from the start (GPLOT), outside the fitted lab or
// on what is already drawn there (a corridor, the server room, the Mazes screen), so nothing moves when one appears.
// When a room graduates while the player watches, a spark leaves the room's wall screen for the plot and the thing
// builds up under a scan line (about 2.4 s); then it is calm, moving only with a cause (data on the conveyor, a build
// for the crane, power for the fab, water for the wet lab). Loaded saves show what has graduated, without the show.
import { GRAD_K, NS, ROOM_DEFS, fmt } from '../sim/logic.ts';
import type { GradKind } from '../data/types.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { FONT, alpha } from './paint.ts';
import { CORRIDOR_YS, DROP, LAB_Y1, LAY, SHELL, SPINE, TS, doorOf, siteId } from './layout.ts';
import type { Plot } from './layout.ts';
import { LINE_X } from './campus.ts';
import { MAX_RACKS, rackX, rackY } from './racks.ts';
import { toast } from './modals.ts';
import { drawPerson, pop } from './people.ts';
import type { Person } from './people.ts';
import { buildFx, desk, mon } from './rooms.ts';
import type { State } from '../sim/logic.ts';
import { cosmetic, s } from './state.ts';
import { TK, genTask } from './tasks/index.ts';

const SUB_AT = GRAD_K.sublab >= 0 ? ROOM_DEFS[GRAD_K.sublab].plot : { x: 0, y: 0 }; // the room the sub-lab lives in
const CI_AT = GRAD_K.ci >= 0 ? ROOM_DEFS[GRAD_K.ci].plot : { x: 0, y: 30 }; // the room the CI booth stands beside
const PUZ_AT = GRAD_K.puzzles >= 0 ? ROOM_DEFS[GRAD_K.puzzles].plot : { x: 6, y: 30, w: 6, h: 4 }; // the room the puzzle board stands under
const ARENA_AT = GRAD_K.arena >= 0 ? ROOM_DEFS[GRAD_K.arena].plot : { x: 12, y: 30, w: 6, h: 4 }; // the room the arena stands east of
/** Each kind of graduated thing, on its plot (tiles), reserved from the start. */
export const GPLOT: Record<GradKind, Plot> = {
  sublab: { x: SUB_AT.x + 12 / TS, y: SUB_AT.y + 12 / TS, w: 32 / TS, h: 32 / TS }, // Mazes: the sub-lab, at the left of the room's wall screen
  pipeline: { x: SPINE[0] - .3, y: CORRIDOR_YS[0] + .3, w: SPINE[1] - SPINE[0] + .3, h: doorOf('data').yCor - CORRIDOR_YS[0] + .1 }, // Sorting: the conveyor, along the corridors' south edges
  proof: { x: -2.95, y: LAY.grading.y + 1.9, w: 1.5, h: 2 },                                 // Arithmetic: the proof checker, on the lawn by the grading office
  crew: { x: 20.45, y: 32.6 + DROP, w: .9, h: .9 },                                  // Block towers: the crane's footing, east of the data halls
  fab: { x: -6.1, y: 37.4 + DROP, w: 3.2, h: 3.4 },                                  // Circuits: the fab, west of the substation, on the power line
  wetlab: { x: 21.9, y: LAY.cooling.y + .5, w: 2.8, h: 3 },                                 // Protein folding: the wet lab, east of the cooling plant
  studio: { x: 3.1, y: 30.65 + DROP, w: 2.7, h: 1.15 },                              // Drawing: the studio, under the data archive
  kernels: LAY.servers,                                                       // GPU kernels: the server room's racks
  ci: { x: -2.95, y: CI_AT.y + .6, w: 1.5, h: 2.4 },                          // Code repair: the CI booth, on the west lawn beside the room
  puzzles: { x: PUZ_AT.x + .9, y: LAB_Y1 + 1.6, w: 4.2, h: 1.15 },            // Abstraction: the puzzle board, on the lawn under the building, beside the studio
  arena: { x: SPINE[1] + 1.85, y: ARENA_AT.y + .9, w: 3.4, h: 2.5 },          // Games: the arena, on the east lawn past the fibre trench
};
/** Room k's graduated thing's plot (none for a room that can't graduate). */
const plotOf = (k: number) => { const g = ROOM_DEFS[k].grad; return g ? GPLOT[g.kind] : null; };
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
/** Follow s.grad: a room that graduates while the lab is open gets the show, one at a time; a loaded save just stands. */
export function stepGrad(dt: number) {
  const g = s.grad || []; drawn.fill(0);
  if (seenS !== s) { seenS = s; hold = 0; for (let k = 0; k < NS; k++) { shown[k] = g[k] ? 1 : 0; fx[k] = -1; freshGrad[k] = 0; } return; }
  hold = Math.max(0, hold - dt);
  let busy = false;
  for (let k = 0; k < NS; k++) {
    if (!g[k]) { shown[k] = 0; fx[k] = -1; freshGrad[k] = 0; continue; }
    if (fx[k] >= 0) {
      busy = true; const was = fx[k]; fx[k] += dt;
      if (was < ARC && fx[k] >= ARC) shown[k] = 1;
      if (fx[k] >= ARC + BUILD) { fx[k] = -1; busy = false; hold = SHOW_GAP; freshGrad[k] = 1; const p = plotOf(k)!; pop(p.x + p.w / 2, p.y + Math.min(p.h, 2) / 2, 'graduated', COL.or2); toast(ROOM_DEFS[k].grad!.say, false, SHOW_GAP * 1000); }
    }
  }
  if (busy || hold > 0) return;
  for (let k = 0; k < NS; k++) if (g[k] && !shown[k] && fx[k] < 0) { fx[k] = 0; mon[k].flash = 2; break; } // the next waiting room's show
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
const BELT_Y = CORRIDOR_YS.filter(y => Math.abs(y - doorOf('data').yCor) > .01).map(y => y + .36), BELT_X = SPINE[0] - .25, DOOR_X = LAY.data.x + LAY.data.w / 2, ARCHIVE_Y = doorOf('data').yCor + .36;
const DASH_BELT = [2.2, 7], DASH_WATER = [4, 3], DASH_POWER = [5, 4], NONE: number[] = [];
/** Sorting's conveyor on the corridor floors, from the data archive's door to every row of rooms; data rides it only while it flows. */
export function drawConveyor(c: Ctx, G: Derived, dt: number) {
  const k = K.pipeline, b = k >= 0 ? built(k) : 0; if (!b) return;
  reveal(c, k, b, () => {
    const x0 = BELT_X * TS, x1 = SPINE[1] * TS + 6;
    c.beginPath(); c.moveTo(DOOR_X * TS, ARCHIVE_Y * TS); c.lineTo(x0, ARCHIVE_Y * TS); c.lineTo(x0, BELT_Y[0] * TS); c.moveTo(x0, ARCHIVE_Y * TS); c.lineTo(x0, Math.max(ARCHIVE_Y, ...BELT_Y) * TS); // and down to the rows under the archive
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
  const p = GPLOT.proof, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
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
  const p = GPLOT.wetlab, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS, hot = G.coolEff < 1, wy = Y + H * .5;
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
/** Code repair's CI booth: a rack of test lights on the lawn, wired to the lab. Its lights go green in turn, faster the more
 * runs the grading office judges (G.J), and now and then one is amber: a test that only checks itself. */
function drawCI(c: Ctx, G: Derived, now: number) {
  const p = GPLOT.ci, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
  c.strokeStyle = COL.steel; c.lineWidth = 1; c.beginPath(); c.moveTo(X + W, Y + H * .3); c.lineTo(SPINE[0] * TS - 10, Y + H * .3); c.stroke();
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
  c.strokeStyle = COL.steel; c.lineWidth = 1; c.beginPath(); c.moveTo(X + W / 2, Y); c.lineTo(X + W / 2, SHELL.y1 * TS); c.stroke(); // wired to the lab's south wall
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
  c.strokeStyle = COL.steel; c.lineWidth = 1; c.beginPath(); c.moveTo(SPINE[1] * TS + 10, cy); c.lineTo(X + 4, cy); c.stroke(); // wired to the lab's east wall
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
/** Drawing's studio: a low building under the data archive with three easels, each picture drawn from the last. */
function drawStudio(c: Ctx, now: number) {
  const p = GPLOT.studio, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
  c.strokeStyle = alpha('data', .5); c.lineWidth = 1; c.beginPath(); c.moveTo(X + 6, Y); c.lineTo(X + 6, SHELL.y1 * TS); c.stroke();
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
  const p = GPLOT.sublab, X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS;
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
  if (up('sublab') && s.st[K.sublab].built) reveal(c, K.sublab, built(K.sublab), () => drawSubInset(c, now));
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

/* ---- the Mazes zoom: a lab inside the lab (R13.3) ----
   Tapping the sub-lab on the Mazes screen (or "look inside" on the room's sheet) zooms the camera into it, and the
   small lab fades up in the map window: one training room whose wall screen runs its own mazes, the bench next door,
   two people between them, and its numbers from derive(s).sub. The HUD and the bench keep their slots; tapping the
   map or "back to the lab" zooms out again. */
const zoom = { want: false, t: 0 };
const subMon: { x: any; t: number; hold: number } = { x: null, t: 0, hold: 0 };
const subDone = () => K.sublab >= 0 && !!(s.grad && s.grad[K.sublab]);
const ZOOM_S = .5; // seconds in or out
export function openSub() { if (!subDone() || !s.st[K.sublab].built) return false; zoom.want = true; return true; }
export function closeSub() { zoom.want = false; }
export const subOpen = () => zoom.want;
/** Ease the zoom; returns how far in it is (0..1, eased). */
export function stepSub(dt: number) {
  if (zoom.want && !subDone()) zoom.want = false;
  zoom.t = Math.max(0, Math.min(1, zoom.t + (zoom.want ? dt : -dt) / ZOOM_S));
  const e = zoom.t; return e * e * (3 - 2 * e);
}
/** The sub-lab's rectangle on the map (world px) and whether a world point taps it. */
export function subAt(wx: number, wy: number, m: number) { if (!subDone() || !up('sublab')) return false; const p = GPLOT.sublab;
  return wx >= p.x * TS - m && wx <= (p.x + p.w) * TS + m && wy >= p.y * TS - m && wy <= (p.y + p.h) * TS + m; }
/** The camera while zooming: the sub-lab's centre glides to the middle of the free window as the scale grows. */
export function subCam(e: number, cam: { x: number; y: number; s: number }, W: number, top: number, bottom: number) {
  const p = GPLOT.sublab, cx = (p.x + p.w / 2) * TS, cy = (p.y + p.h / 2) * TS, Zs = Math.max(cam.s, (W - 24) / (p.w * TS));
  const sc = cam.s * Math.pow(Zs / cam.s, e), px = ((cx - cam.x) * cam.s) * (1 - e) + (W / 2) * e, py = ((cy - cam.y) * cam.s) * (1 - e) + ((top + bottom) / 2) * e;
  return { s: sc, x: cx - px / sc, y: cy - py / sc };
}
/** The box the zoomed view draws in (canvas px), for the back button and checks. */
export const subBox = { x: 0, y: 0, w: 0, h: 0 };
const fakePeople: Person[] = [0, 1].map(i => ({ role: 'res', room: 'sub', spot: i, skin: i ? COL.skin2 : COL.skin4, hair: i ? COL.walnut : COL.hairDark, x: 0, y: 0, path: [], state: 'walk', bob: i * 2 } as unknown as Person));
/** Draw the sub-lab in the map window, faded up by a (0..1). */
export function drawSub(c: Ctx, G: Derived, e: number, now: number, dt: number, vx: number, vy: number, W: number, top: number, bottom: number) {
  const a = Math.max(0, Math.min(1, (e - .35) / .65)); if (a <= 0) return;
  const X = vx + 10, Y = vy + top + 4, Wb = W - 20, Hb = Math.max(100, bottom - top - 8);
  subBox.x = X; subBox.y = Y; subBox.w = Wb; subBox.h = Hb;
  c.save(); c.globalAlpha = a;
  c.fillStyle = COL.void; c.fillRect(0, 0, W + 2 * vx, c.canvas.height); // the map goes dark around the small lab
  c.strokeStyle = alpha('or', .55); c.lineWidth = 1; c.strokeRect(X + .5, Y + .5, Wb - 1, Hb - 1);
  c.font = '500 11px "JetBrains Mono",monospace'; c.textAlign = 'right'; c.fillStyle = COL.or2; c.fillText('the lab inside mazes', X + Wb - 10, Y + 22);
  // the small lab and its numbers (derive(s).sub): the lab over the numbers, or beside them when the bench leaves
  // only a short window
  const LW = 9.8 * TS, LH = 5.3 * TS, C0 = Y + 44, CH = Hb - 52, side = CH < 200, sub = G.sub;
  const rows: [string, string][] = [['capability', fmt(sub.T)], [side ? 'grows' : 'improves itself', '+' + fmt(sub.rate) + '/s'], [side ? 'to Mazes' : 'flows up to Mazes', '+' + fmt(sub.up) + '/s']];
  let u: number, lx: number, ly: number, nx0: number, nx1: number, ny: number;
  if (side) { u = Math.max(.4, Math.min((CH - 4) / LH, (Wb * .5) / LW)); lx = X + 12; ly = C0 + Math.max(0, (CH - LH * u) / 2); nx0 = lx + LW * u + 16; nx1 = X + Wb - 12; ny = C0 + Math.max(12, (CH - 34) / 2 + 4); }
  else { const NB = 46; u = Math.max(.6, Math.min((Wb - 24) / LW, (CH - NB - 18) / LH)); ly = C0 + Math.max(0, (CH - (LH * u + 18 + NB)) / 2); lx = X + Wb / 2 - LW * u / 2; nx0 = X + 14; nx1 = X + Wb - 14; ny = ly + LH * u + 18 + 12; }
  rows.forEach(([l, v], i) => { const y = ny + i * 17; c.textAlign = 'left'; c.fillStyle = COL.mu; c.font = '500 11px "JetBrains Mono",monospace'; c.fillText(l, nx0, y);
    c.textAlign = 'right'; c.fillStyle = i === 2 ? COL.or2 : COL.tx; c.font = '600 12px "JetBrains Mono",monospace'; c.fillText(v, nx1, y); });
  c.textAlign = 'left';
  c.translate(lx, ly); c.scale(u, u);
  c.fillStyle = COL.shell; c.fillRect(-6, -6, LW + 12, LH + 12); c.strokeStyle = COL.shellEdge; c.lineWidth = 2; c.strokeRect(-6, -6, LW + 12, LH + 12);
  c.fillStyle = COL.corridor; c.fillRect(-4, 4.2 * TS, LW + 8, TS);
  const room = (x: number, w: number, floor: string, name: string) => { const R0 = x * TS, Wr = w * TS, Hr = 4 * TS, dx = R0 + Wr / 2;
    c.fillStyle = floor; c.fillRect(R0, 0, Wr, Hr); c.strokeStyle = COL.edge; c.lineWidth = 2; c.beginPath(); c.moveTo(dx + 10, Hr); c.lineTo(R0 + Wr, Hr); c.lineTo(R0 + Wr, 0); c.lineTo(R0, 0); c.lineTo(R0, Hr); c.lineTo(dx - 10, Hr); c.stroke();
    c.font = FONT.label; c.fillStyle = COL.mu; c.fillText(name, R0 + 4, Hr - 4); };
  room(0, 6.4, COL.floor, 'training room'); room(6.8, 3, COL.floorOffice, 'bench');
  // the wall screen runs the sub-lab's own mazes, as good as its capability
  const q = Math.max(.05, Math.min(.95, sub.T.add(1).log10() / 24));
  if (!subMon.x || subMon.hold > 1.4) { subMon.x = cosmetic(() => genTask(K.sublab, { live: true, q, hack: false, sub: 1, loop: 0 })); subMon.t = 0; subMon.hold = 0; }
  if (subMon.t < 1) subMon.t = Math.min(1, subMon.t + dt / 1.7); else subMon.hold += dt;
  const sx = 8, sy = 6, sw = 6.4 * TS - 16, sh = TS * 1.95;
  c.fillStyle = COL.screen; c.fillRect(sx, sy, sw, sh); c.strokeStyle = COL.rule; c.lineWidth = 1.2; c.strokeRect(sx, sy, sw, sh);
  c.save(); c.beginPath(); c.rect(sx + 1, sy + 1, sw - 2, sh - 2); c.clip(); TK[K.sublab].draw(subMon.x, c, { x: sx + 3, y: sy + 3, w: sw - 6, h: sh - 6 }, subMon.t, false); c.restore();
  for (let i = 0; i < 3; i++) desk(c, (1.3 + i * 1.9) * TS, 3.0 * TS, true, i === 0);
  desk(c, 8.3 * TS, 2.4 * TS, true, true); c.font = FONT.small; c.fillStyle = COL.or2; c.fillText('real or hack?', 6.95 * TS, 1.1 * TS);
  // two researchers: one carries a run from the room to the bench, the other walks back
  for (let i = 0; i < 2; i++) { const p = fakePeople[i], f = (now / 7000 + i * .5) % 1, k = f < .5 ? f * 2 : 2 - f * 2;
    p.x = 3.2 + (8.3 - 3.2) * k; p.y = 4.7; p.bob += dt * 8; p.carry = (f < .5) === !i ? 'paper' : null; drawPerson(c, p); }
  c.restore();
}
