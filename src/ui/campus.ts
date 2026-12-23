// The campus south of the lab: data halls that fill with racks once the server room is full, the substation that
// feeds them, and the lines between them and the lab (power, cooling water, fibre). The plots are there from the
// start, drawn empty, so nothing moves when a hall comes online; the auto camera fits the lab, and the player pans
// down to the campus. Everything moving here comes from a rate: power dashes with the power supply, water with the
// cooling. No per-frame allocation.
import { gradDone } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { DROP, GATE_X, LAY, TS } from './layout.ts';
import type { Plot } from './layout.ts';
import { FONT, alpha } from './paint.ts';
import { MAX_RACKS, drawRackBody, drawRackLights, rackSt, tierOf } from './racks.ts';
import { s } from './state.ts';
import { LIGHT } from './theme.ts';

/** Racks each hall holds, and the halls' plots (tiles). Hall i comes online when the racks pass 24 + 40·i. */
export const HALL_RACKS = 40;
export const HALLS: Plot[] = [{ x: 0, y: 32 + DROP, w: 6, h: 6 }, { x: 6, y: 32 + DROP, w: 6, h: 6 }, { x: 12, y: 32 + DROP, w: 6, h: 6 }];
/** The substation's fenced yard (tiles), below the halls. */
export const SUB: Plot = { x: 0, y: 39.6 + DROP, w: 6, h: 3 };
/** The campus's far edge (tiles): the world reaches this far down so the player can pan to it. */
export const CAMPUS_Y1 = 46.6 + DROP;

/** Racks that have arrived by rail (the halls show these); -1 means all of them, as on load. */
export let delivered = -1;
export function setDelivered(n: number) { delivered = n; }
function shownRacks() { const r = s.racks || 0; return delivered < 0 || delivered > r ? r : delivered; }
export function hallsOnline(racks: number) { let n = 0; for (let i = 0; i < HALLS.length; i++) if (racks > MAX_RACKS + HALL_RACKS * i) n++; return n; }
function hallRacks(i: number, racks: number) { return Math.max(0, Math.min(HALL_RACKS, racks - MAX_RACKS - HALL_RACKS * i)); }
/** The hall under a world point (px), or -1. Only halls that are online answer taps. */
export function hallAt(wx: number, wy: number, m: number) {
  const n = hallsOnline(shownRacks());
  for (let i = 0; i < n; i++) { const h = HALLS[i], x0 = h.x * TS, y0 = h.y * TS, x1 = x0 + h.w * TS, y1 = y0 + h.h * TS;
    if (wx >= x0 - m && wx <= x1 + m && wy >= y0 - m && wy <= y1 + m) return i; }
  return -1;
}

const DASH_POWER = [5, 4], DASH_WATER = [4, 3], NONE: number[] = [];
export const LINE_X = GATE_X - 2; // the power line runs up the lawn on the lab's west side
/** The cooling water's header: out of the plant, east along the lawn, then south beside the power line, between it and the first house: clear of the west wing's walls. */
const WATER_X = LINE_X + .55, WATER_TURN = 8.6, WATER_Y = 31 + DROP;
/** For checks: the trunks of the campus's power and water lines, in tiles, and the room each comes from. */
export function trunks(): { name: string; from: string; pts: [number, number][] }[] { const p = LAY.power, q = LAY.cooling, cx = q.x + q.w / 2;
  return [{ name: 'campus power', from: 'power', pts: [[p.x + p.w, p.y + 1.2], [LINE_X, p.y + 1.2], [LINE_X, SUB.y + SUB.h / 2]] }, { name: 'campus water', from: 'cooling', pts: [[cx, q.y + q.h], [cx, WATER_TURN], [WATER_X, WATER_TURN], [WATER_X, WATER_Y]] }]; }
const FIBRE_X = 21.6; // the fibre trench on the east side
const PYLONS: number[] = []; for (let y = 41 + DROP; y > 3; y -= 6) PYLONS.push(y); PYLONS.push(LAY.power.y + 1.2); // every 6 tiles up the lawn from the substation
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

/** The campus, drawn after the lawn and before the night veil outside: pads, halls and racks, the substation, and the lines. */
export function drawCampus(c: Ctx, G: Derived, now: number) {
  const racks = shownRacks(), n = hallsOnline(racks), gen = rackSt.gen || 1;
  // pads for the plots
  const next = racks >= MAX_RACKS / 2 ? n : -1; // the ground is lawn until the server room is half full, then the next hall's plot is marked out
  for (let i = 0; i <= next && i < HALLS.length; i++) (i < n ? pad : kept)(c, HALLS[i]);
  if (next >= 0) (n ? pad : kept)(c, SUB);
  for (let i = 0; i < n; i++) {
    const h = HALLS[i], X = h.x * TS, Y = h.y * TS, W = h.w * TS, H = h.h * TS, k = hallRacks(i, racks);
    c.fillStyle = alpha('void', LIGHT.shadow); c.fillRect(X + 1, Y + H + 3, W + 3, 5); c.fillStyle = COL.wallFoot; c.fillRect(X - 1, Y + H, W + 2, 5); // its front and its shadow, as the lab's (theme.ts)
    c.fillStyle = COL.floorServers; c.fillRect(X, Y, W, H); c.fillStyle = COL.wallFace; c.fillRect(X, Y, W, LIGHT.face);
    c.strokeStyle = alpha('white', 0.03); c.lineWidth = 1;
    for (let gx = 11; gx < W; gx += 11) { c.beginPath(); c.moveTo(X + gx, Y); c.lineTo(X + gx, Y + H); c.stroke(); }
    for (let r = 0; r * 8 < k; r++) for (let j = 0; j < 8 && r * 8 + j < k; j++) drawRackBody(c, X + 8 + j * 15, Y + 9 + r * 22, gen);
    const hot = 1 - G.coolEff;
    for (let r = 0; r * 8 < k; r++) for (let j = 0; j < 8 && r * 8 + j < k; j++) {
      const q = r * 8 + j, x = X + 8 + j * 15, y = Y + 9 + r * 22;
      if (hot > 0 && (q * 7) % 10 < hot * 14) { c.fillStyle = alpha('bad', 0.18 + 0.12 * Math.sin(now / 200 + q)); c.fillRect(x - 2, y - 2, 15, 20); }
      drawRackLights(c, x, y, gen, q + 40 * (i + 1), now, G.powerEff < 1);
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
  for (let t = 0; t < 3; t++) {
    const tx = sx + 12 + t * 38, ty = sy + 14;
    c.fillStyle = COL.panel; c.fillRect(tx, ty, 26, 30); c.fillStyle = COL.rule;
    for (let f = 0; f < 5; f++) c.fillRect(tx + 3 + f * 4.6, ty + 3, 1.6, 24);
    c.fillStyle = G.powerEff < 1 ? COL.bad : COL.good; c.fillRect(tx + 21, ty - 3, 3, 3);
  }
  c.setLineDash(DASH_WATER); c.strokeStyle = COL.gate; c.lineWidth = 1; c.strokeRect(sx + 2, sy + 2, sw - 4, sh - 4); c.setLineDash(NONE);
  c.font = FONT.small; c.fillStyle = COL.mu; c.fillText('substation', sx + 6, sy + sh - 5);
  // power: up the west lawn to the lab's power room, and along the busbar to each hall
  const short = G.powerEff < 1;
  c.strokeStyle = short ? alpha('bad', 0.7) : alpha('or', 0.55); c.lineWidth = 1.4;
  c.setLineDash(DASH_POWER); c.lineDashOffset = short ? 0 : now / 70;
  c.beginPath(); c.moveTo(sx, sy + sh / 2); c.lineTo(LINE_X * TS, sy + sh / 2); c.lineTo(LINE_X * TS, LAY.power.y * TS + 1.2 * TS); c.lineTo((LAY.power.x + LAY.power.w) * TS, LAY.power.y * TS + 1.2 * TS);
  c.moveTo(sx + sw / 2, sy); c.lineTo(sx + sw / 2, (38.8 + DROP) * TS); c.lineTo((HALLS[n - 1].x + HALLS[n - 1].w / 2) * TS, (38.8 + DROP) * TS);
  for (let i = 0; i < n; i++) { const hx = (HALLS[i].x + HALLS[i].w / 2) * TS + 14; c.moveTo(hx, (38.8 + DROP) * TS); c.lineTo(hx, (HALLS[i].y + HALLS[i].h) * TS); }
  c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0;
  c.fillStyle = COL.gate; for (const py of PYLONS) { const px = LINE_X * TS; c.fillRect(px - 4, py * TS - 0.8, 8, 1.6); c.fillRect(px - 0.8, py * TS - 3, 1.6, 6); }
  // cooling water: down from the cooling plant along a header to each hall
  if (s.rooms.cooling) {
    const hot = G.coolEff < 1, wy = WATER_Y * TS, lx = WATER_X * TS; // from the plant, or the lab's south wall once a row stands under it
    c.strokeStyle = hot ? alpha('bad', 0.7) : alpha('water', 0.6); c.lineWidth = 1.8;
    c.setLineDash(DASH_WATER); c.lineDashOffset = hot ? 0 : -now / 50;
    const cx = (LAY.cooling.x + LAY.cooling.w / 2) * TS;
    c.beginPath(); c.moveTo(cx, (LAY.cooling.y + LAY.cooling.h) * TS); c.lineTo(cx, WATER_TURN * TS); c.lineTo(lx, WATER_TURN * TS); c.lineTo(lx, wy); c.lineTo((HALLS[n - 1].x + 3) * TS - 14, wy);
    for (let i = 0; i < n; i++) { const hx = (HALLS[i].x + HALLS[i].w / 2) * TS - 14; c.moveTo(hx, wy); c.lineTo(hx, HALLS[i].y * TS); }
    c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0;
  }
  // fibre: up the east trench into the lab, lying still (the owner, 22 Dec 2026: no squares sliding about)
  const fx = FIBRE_X * TS;
  c.strokeStyle = alpha('data', 0.3); c.lineWidth = 1;
  { const h = HALLS[n - 1], x = (h.x + h.w - .5) * TS, y = (h.y - .3) * TS; c.beginPath(); c.moveTo(x, h.y * TS); c.lineTo(x, y); c.lineTo(fx, y); c.lineTo(fx, F_TOP * TS); } // out of the last hall's north wall and along it: straight east it ran through the plot kept for the next hall, a line with no cause on a lawn for sale
  c.lineTo((LAY.servers.x + LAY.servers.w) * TS, F_TOP * TS); c.stroke();
}
