// The campus south of the lab: data halls that fill with racks once the server room is full, the substation that
// feeds them, and the lines between them and the lab (power, cooling water, fibre). The plots are there from the
// start, drawn empty, so nothing moves when a hall comes online; the auto camera fits the lab, and the player pans
// down to the campus. Everything moving here comes from a rate: power dashes with the power supply, water with the
// cooling. No per-frame allocation.
import { gradDone, powerShort } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { DROP, GATE_X, LAY, TS } from './layout.ts';
import type { Plot } from './layout.ts';
import { FONT, alpha } from './paint.ts';
import { MAX_RACKS, drawRackBody, drawRackLights, rackSt, tierOf } from './racks.ts';
import { s } from './state.ts';
import { STOP_X } from './trains.ts';
import { RIVER } from '../river/plan.ts';
import { YARD } from './plant.ts';
import { GROUNDS } from './gardens.ts';
import { LIGHT } from './theme.ts';

/** Racks each hall holds, and the halls' plots (tiles). Hall i comes online when the racks pass 24 + 40·i. */
export const HALL_RACKS = 40;
export const HALLS: Plot[] = RIVER ? [{ x: 33.3, y: 38.7, w: 6, h: 5 }, { x: 33.3, y: 45.4, w: 6, h: 5 }, { x: 25.7, y: 45.9, w: 6, h: 5 }] /* by the works (src/river/halls.ts) */ : [{ x: -8.9, y: 44.4, w: 6, h: 5 }, { x: -16.6, y: 45.2, w: 6, h: 5 }, { x: -23.5, y: 44.4, w: 6, h: 5 }]; // the works quarter, west of the walk (docs/design/CAMPUS.md, step 3): the first hall nearest the walk, a lane between it and the second, staggered; their old ground east of the walk is kept for the great hall
/** The substation's fenced yard (tiles), below the halls. */
export const SUB: Plot = { x: -8.9, y: 50.8, w: 6, h: 3 };
/** The campus's far edge (tiles): the world reaches this far down so the player can pan to it. */
export const CAMPUS_Y1 = 59;

/** Racks that have arrived by rail (the halls show these); -1 means all of them, as on load. */
export let delivered = -1;
export function setDelivered(n: number) { delivered = n; }
function shownRacks() { const r = s.racks || 0; return delivered < 0 || delivered > r ? r : delivered; }
/** The works' ground that is open now (tiles): each hall that stands or is marked out, the substation, the cooling yard with the tanker's lane, the lane to the dock and the dock. Woods stand on the rest. */
export function worksOpen(): number[][] { const racks = shownRacks(), n = hallsOnline(racks), out: number[][] = [], add = (p: Plot) => out.push([p.x, p.y, p.w, p.h]);
  for (let i = 0; i < HALLS.length && (i < n || i === n && racks >= MAX_RACKS / 2); i++) add(HALLS[i]); if (racks >= MAX_RACKS / 2) add(SUB);
  if (n) out.push([LANE_X - .7, HALLS[0].y - 1.6, 1.4, 55 - HALLS[0].y], [STOP_X - 5.4, 54.4, 10.8, 1]); if (s.rooms.cooling) out.push([YARD.x, YARD.y, YARD.w, YARD.h], [GROUNDS.x0, YARD.y - 1.4, YARD.x - GROUNDS.x0, 1.6]); return out; }
/** The lane between the first two halls, down to the dock (tile x). */
export const LANE_X = (HALLS[0].x + HALLS[1].x + HALLS[1].w) / 2;
/** How many data halls stand now. */
export function hallsUp() { return hallsOnline(shownRacks()); }
export function hallsOnline(racks: number) { let n = 0; for (let i = 0; i < HALLS.length; i++) if (racks > MAX_RACKS + HALL_RACKS * i) n++; return n; }
export function hallRacks(i: number, racks: number) { return Math.max(0, Math.min(HALL_RACKS, racks - MAX_RACKS - HALL_RACKS * i)); }
/** The hall under a world point (px), or -1. Only halls that are online answer taps. */
export function hallAt(wx: number, wy: number, m: number) {
  const n = hallsOnline(shownRacks());
  for (let i = 0; i < n; i++) { const h = HALLS[i], x0 = h.x * TS, y0 = h.y * TS, x1 = x0 + h.w * TS, y1 = y0 + h.h * TS;
    if (wx >= x0 - m && wx <= x1 + m && wy >= y0 - m && wy <= y1 + m) return i; }
  return -1;
}

const DASH_POWER = [5, 4], DASH_WATER = [4, 3], NONE: number[] = [];
export const LINE_X = LANE_X - .35; // the flat look's power line: down the lane between the first two halls, from the power room to the substation
/** The cooling water's header: out of the plant, east along the lawn, then south beside the power line, between it and the first house: clear of the west wing's walls. */
const WATER_Y = HALLS[0].y - 1.25; // the halls' water header: north of their back walls and their plates, clear of the works' path
/** For checks: the trunks of the campus's power and water lines, in tiles, and the room each comes from. */
export function trunks(): { name: string; from: string; pts: [number, number][] }[] { const p = LAY.power, q = LAY.cooling, cx = q.x + q.w / 2;
  return [{ name: 'campus power', from: 'power', pts: [[LINE_X, p.y + p.h], [LINE_X, SUB.y + SUB.h / 2], [SUB.x, SUB.y + SUB.h / 2]] }, { name: 'campus water', from: 'cooling', pts: [[cx, q.y + q.h], [cx, WATER_Y]] }]; }
const FIBRE_X = 22.75; // the fibre trench on the east side
export const PYLONS: number[] = []; // the flat look's masts: none since the power room stands beside the halls
/** For checks: the lines last drawn on the south grounds (tiles: x0, y0, x1, y1) and the words written there (x, y, w, h). No line runs over a word. */
export const SOUTH_SPY: { lines: number[][]; words: number[][] } | null = (window as unknown as { __test?: boolean }).__test ? { lines: [], words: [] } : null;
/** A line on the ground through these points (world px), added to the path being drawn. */
/** A main where it goes into the ground: a short run straight out from the wall (down, or up for `dir` -1) to a lid. World px. */
const lids: [number, number, 'p' | 'w'][] = [];
function stub(c: Ctx, x: number, y: number, kind: 'p' | 'w') { const Y = kind === 'w' ? WATER_Y * TS : y + 1.5 * TS; lids.push([x, Y, kind]); if (SOUTH_SPY) SOUTH_SPY.lines.push([(x - 4.5) / TS, Y / TS, (x + 4.5) / TS, Y / TS]); } // a main comes up at a lid across the works' path from its plant: no line is drawn over the path
/** The 3D look stands a model where a main comes up, and where the belt goes under (src/study/study.ts). */
export const LID3: { draw: ((c: Ctx, x: number, y: number, kind: 'p' | 'w' | 'hatch') => void) | null } = { draw: null };
export function lid(c: Ctx, x: number, y: number, kind: 'p' | 'w' = 'p') { if (LID3.draw) { LID3.draw(c, x, y, kind); return; } c.fillStyle = alpha('void', .45); c.fillRect(x - 4.4, y - 3.4, 9.4, 7.4); c.fillStyle = COL.steel; c.fillRect(x - 4.5, y - 3.8, 9, 7); c.fillStyle = COL.panel; c.fillRect(x - 3.5, y - 2.8, 7, 5); }
export function run(c: Ctx, ...p: number[]) { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) { c.lineTo(p[i], p[i + 1]); if (SOUTH_SPY) SOUTH_SPY.lines.push([p[i - 2] / TS, p[i - 1] / TS, p[i] / TS, p[i + 1] / TS]); } }
const LABELS = ['data hall 1', 'data hall 2', 'data hall 3'];

const F_TOP = LAY.servers.y + 2; // where the fibre goes into the lab

/** The paved ground a hall or a yard stands on: the paths' stone, kerbed and rounded into the lawn, its slabs just showing. */
export function pad(c: Ctx, p: Plot) {
  const X = p.x * TS, Y = p.y * TS, W = p.w * TS, H = p.h * TS, box = (m: number, r: number, col: string, dy = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(X - m, Y - m + dy, W + 2 * m, H + 2 * m, r); c.fill(); };
  box(8, 12, alpha('void', 0.3), 3); box(8, 12, COL.pathEdge); box(5.5, 10, COL.path); box(5.5, 10, alpha('void', 0.28));
  c.strokeStyle = alpha('wallCap', 0.1); c.lineWidth = 0.8; c.beginPath(); for (let x = 22; x < W; x += 22) { c.moveTo(X + x, Y - 6); c.lineTo(X + x, Y + H + 6); } for (let y = 22; y < H; y += 22) { c.moveTo(X - 6, Y + y); c.lineTo(X + W + 6, Y + y); } c.stroke();
}

/** Ground kept for a hall or a yard, with nothing on it yet: lawn mown short in stripes inside a dashed edge. */
function kept(c: Ctx, p: Plot) {
  const X = p.x * TS + 3, Y = p.y * TS + 3, W = p.w * TS - 6, H = p.h * TS - 6; c.fillStyle = alpha('leafLight', 0.07); c.fillRect(X, Y, W, H);
  c.fillStyle = alpha('leafLight', 0.07); for (let x = 0; x < W; x += 28) c.fillRect(X + x, Y, Math.min(14, W - x), H);
  c.strokeStyle = alpha('paper', 0.3); c.lineWidth = 1; c.setLineDash([5, 4]); c.strokeRect(X, Y, W, H); c.setLineDash(NONE);
}

/** The 3D look paints the halls and the substation itself (src/study/study.ts): `racks` shown, `n` halls standing, the racks' generation. The plots kept for later, and the lines, stay this file's. */
export const SOUTH3: { names: (() => void) | null; campus: ((c: Ctx, G: Derived, racks: number, n: number, gen: number) => void) | null; /** One hall as it stands, for the river, where it is painted into the ground; and its name. */ hall: ((c: Ctx, i: number, k: number, gen: number, hot: number, short: boolean) => void) | null; name: ((c: Ctx, i: number) => void) | null } = { names: null, campus: null, hall: null, name: null };
/** The campus, drawn after the lawn and before the night veil outside: pads, halls and racks, the substation, and the lines. */
export function drawCampus(c: Ctx, G: Derived, now: number) {
  const racks = shownRacks(), n = hallsOnline(racks), gen = rackSt.gen || 1;
  // pads for the plots
  const next = racks >= MAX_RACKS / 2 ? n : -1; // the ground is lawn until the server room is half full, then the next hall's plot is marked out
  const L3 = SOUTH3.campus;
  for (let i = L3 ? n : 0; i <= next && i < HALLS.length; i++) (i < n ? pad : kept)(c, HALLS[i]);
  if (next >= 0 && !(L3 && n)) (n ? pad : kept)(c, SUB);
  if (L3) L3(c, G, racks, n, gen);
  for (let i = 0; i < n && !L3; i++) {
    const h = HALLS[i], X = h.x * TS, Y = h.y * TS, W = h.w * TS, H = h.h * TS, k = hallRacks(i, racks), ROW = (H - 31) / 4; // five rows of racks down the hall
    c.fillStyle = alpha('void', LIGHT.shadow); c.fillRect(X + 1, Y + H + 3, W + 3, 5); c.fillStyle = COL.wallFoot; c.fillRect(X - 1, Y + H, W + 2, 5); // its front and its shadow, as the lab's (theme.ts)
    c.fillStyle = COL.floorServers; c.fillRect(X, Y, W, H); c.fillStyle = COL.wallFace; c.fillRect(X, Y, W, LIGHT.face);
    c.strokeStyle = alpha('white', 0.03); c.lineWidth = 1;
    for (let gx = 11; gx < W; gx += 11) { c.beginPath(); c.moveTo(X + gx, Y); c.lineTo(X + gx, Y + H); c.stroke(); }
    for (let r = 0; r * 8 < k; r++) for (let j = 0; j < 8 && r * 8 + j < k; j++) drawRackBody(c, X + 8 + j * 15, Y + 9 + r * ROW, gen);
    const hot = 1 - G.coolEff;
    for (let r = 0; r * 8 < k; r++) for (let j = 0; j < 8 && r * 8 + j < k; j++) {
      const q = r * 8 + j, x = X + 8 + j * 15, y = Y + 9 + r * ROW;
      if (hot > 0 && (q * 7) % 10 < hot * 14) { c.fillStyle = alpha('bad', 0.18 + 0.12 * Math.sin(now / 200 + q)); c.fillRect(x - 2, y - 2, 15, 20); }
      drawRackLights(c, x, y, gen, q + 40 * (i + 1), now, powerShort(G));
      if (gradDone(s, 'kernels')) { c.strokeStyle = alpha('or', 0.45 + 0.25 * Math.sin(now / 500 + q * 0.7)); c.lineWidth = 1.2; c.strokeRect(x - 1.5, y - 1.5, 14, 19); } // GPU kernels graduated: every rack runs its kernels
    }
    // a hall is its own building: a thick shell with the door facing the lab
    c.strokeStyle = COL.wallCap; c.lineWidth = LIGHT.cap; c.strokeRect(X, Y, W, H);
    c.fillStyle = COL.floorServers; c.fillRect(X + W / 2 - 9, Y - 2, 18, 4);
    c.font = FONT.label; c.fillStyle = COL.mu; c.fillText(LABELS[i], X + 4, Y + H - 4);
    if (tierOf(gen) === 6) { c.font = FONT.small; c.fillStyle = COL.or2; c.fillText('gen ' + (gen | 0), X + W - 32, Y + H - 4); }
  }
  if (n === 0) return;
  // the substation: transformers behind a fence, humming while it carries power
  const sx = SUB.x * TS, sy = SUB.y * TS, sw = SUB.w * TS, sh = SUB.h * TS;
  for (let t = 0; t < 3 && !L3; t++) {
    const tx = sx + 12 + t * 38, ty = sy + 14;
    c.fillStyle = COL.panel; c.fillRect(tx, ty, 26, 30); c.fillStyle = COL.rule;
    for (let f = 0; f < 5; f++) c.fillRect(tx + 3 + f * 4.6, ty + 3, 1.6, 24);
    c.fillStyle = powerShort(G) ? COL.bad : COL.good; c.fillRect(tx + 21, ty - 3, 3, 3);
  }
  if (!L3) { c.setLineDash(DASH_WATER); c.strokeStyle = COL.gate; c.lineWidth = 1; c.strokeRect(sx + 2, sy + 2, sw - 4, sh - 4); c.setLineDash(NONE);
    c.font = FONT.small; c.fillStyle = COL.mu; c.fillText('substation', sx + 6, sy + sh - 5); }
  // power: up the west lawn to the lab's power room, and along the busbar to each hall
  const short = powerShort(G);
  c.strokeStyle = short ? alpha('bad', 0.7) : alpha('or', 0.55); c.lineWidth = 1.4;
  c.setLineDash(DASH_POWER); c.lineDashOffset = short || L3 ? 0 : now / 70; // the 3D look's lines lie still: what they carry shows where it arrives
  if (SOUTH_SPY) SOUTH_SPY.lines.length = 0;
  c.beginPath(); if (L3) { stub(c, (LAY.power.x + 1.2) * TS, (LAY.power.y + LAY.power.h) * TS, 'p'); } // the 3D look: mains run underground (docs/design/CAMPUS.md): a lid shows where the main comes up by the power room
  else run(c, LINE_X * TS, (LAY.power.y + LAY.power.h) * TS, LINE_X * TS, sy + sh / 2, sx, sy + sh / 2);
  { const feed = (i: number) => (HALLS[i].x + HALLS[i].w - .5) * TS, bus = sy + 1.2 * TS; run(c, feed(0), sy, feed(0), (HALLS[0].y + HALLS[0].h) * TS); // the first hall stands over the substation; the busbar runs east from it, south of the others' names, and each feed goes in at its hall's east end, clear of the name under it
    if (n > 1) run(c, sx, bus, feed(n - 1), bus); for (let i = 1; i < n; i++) run(c, feed(i), bus, feed(i), (HALLS[i].y + HALLS[i].h) * TS); }
  c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0;
  c.fillStyle = COL.gate; if (!L3) for (const py of PYLONS) { const px = LINE_X * TS; c.fillRect(px - 4, py * TS - 0.8, 8, 1.6); c.fillRect(px - 0.8, py * TS - 3, 1.6, 6); }
  // cooling water: down from the cooling plant along a header to each hall
  if (s.rooms.cooling) {
    const hot = G.coolEff < 1, wy = WATER_Y * TS; 
    c.strokeStyle = hot ? alpha('bad', 0.7) : alpha('water', 0.6); c.lineWidth = 1.8;
    c.setLineDash(DASH_WATER); c.lineDashOffset = hot || L3 ? 0 : -now / 50;
    const cx = (LAY.cooling.x + LAY.cooling.w / 2) * TS;
    const feed = (i: number) => (HALLS[i].x + HALLS[i].w - 1.3) * TS; // into each hall's north wall east of its plate
    c.beginPath(); if (L3) { stub(c, cx, (LAY.cooling.y + LAY.cooling.h) * TS, 'w'); run(c, feed(0), wy, feed(n - 1), wy); } // underground from the plant: it comes up at the header, behind the halls
    else { run(c, cx, (LAY.cooling.y + LAY.cooling.h) * TS, cx, wy); run(c, feed(0), wy, Math.min(cx, feed(n - 1)), wy); }
    for (let i = 0; i < n; i++) run(c, feed(i), wy, feed(i), HALLS[i].y * TS);
    c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0;
  }
  if (L3) { for (const [x, y, k] of lids) lid(c, x, y, k); lids.length = 0; return; } // and the fibre is in the ground
  // fibre: up the east trench into the lab, lying still (the owner, 22 Dec 2026: no squares sliding about)
  const fx = FIBRE_X * TS;
  c.strokeStyle = alpha('data', 0.3); c.lineWidth = 1;
  { const h = HALLS[n - 1], x = (h.x + h.w - .9) * TS, y = (WATER_Y + .35) * TS; // north of every hall's plot, built or kept
    c.beginPath(); run(c, x, h.y * TS, x, y, fx, y, fx, F_TOP * TS); } // out of the last hall's north wall and along it: straight east it ran through the plot kept for the next hall, a line with no cause on a lawn for sale
  c.lineTo((LAY.servers.x + LAY.servers.w) * TS, F_TOP * TS); c.stroke();
}
