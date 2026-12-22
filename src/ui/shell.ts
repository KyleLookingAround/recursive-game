// The lab building round its rooms: outer walls and their shadow on the lawn, the corridors' floor, and the bare plots
// of rooms to come.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { LAB_Y1, LAY, SPINE, TS, outside } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { LIGHT, outline } from './theme.ts';

const X0 = SPINE[0] * TS - 10, Y0 = -TS - 2, W = (SPINE[1] - SPINE[0]) * TS + 20, H = (LAB_Y1 + 2) * TS + 4;
/** The lab building's box in world px. */
export const LAB_BOX = { x: X0, y: Y0, w: W, h: H };

/** A building's floor and outer wall: big worn floor tiles, every other one a shade lighter and some rubbed away. World px. */
export function building(c: Ctx, x: number, y: number, w: number, h: number) {
  c.fillStyle = COL.corridor; c.fillRect(x, y, w, h); c.fillStyle = alpha('corridorDash', .3);
  for (let j = 0; j < h / 22; j++) for (let i = j % 2; i < w / 22; i += 2) if (hash(i * 5 + j * 11) >= .35) c.fillRect(x + i * 22, y + j * 22, Math.min(22, w - i * 22), Math.min(22, h - j * 22));
  c.strokeStyle = COL.shellEdge; c.lineWidth = LIGHT.cap + 1; c.strokeRect(x, y, w, h); c.strokeStyle = alpha('white', .1); c.lineWidth = .8; c.strokeRect(x - 1.4, y - 1.4, w + 2.8, h + 2.8);
}
/** The shadow a building throws on the lawn, and its south front. */
export function buildingShadow(c: Ctx, x: number, y: number, w: number, h: number) {
  c.strokeStyle = alpha('void', .16); for (let i = 4; i > 0; i--) { c.lineWidth = i * 3; c.strokeRect(x, y + 3, w, h + 4); }
  c.fillStyle = COL.wallFoot; c.fillRect(x - 1.5, y + h, w + 3, 6);
}
/** The bare plot of a room to come: a slab with stubs where its fittings will go. (x, y, w, h) in world px; the caller traces its edge. */
export function slab(c: Ctx, x: number, y: number, w: number, h: number, trace: (gap: boolean) => void) {
  c.fillStyle = COL.foundation; c.beginPath(); trace(false); c.fill(); c.strokeStyle = alpha('steel', .16); c.lineWidth = 1; c.beginPath(); trace(true); c.stroke();
  c.fillStyle = alpha('steel', .14); for (let i = 1; i * 33 < w - 6; i++) for (let j = 1; j * 29 < h - 6; j++) c.fillRect(x + i * 33 - 1.5, y + j * 29 - 1.5, 3, 3);
}
/** The lab building and the bare plots in it. `shown`: whether a plot is drawn as a room or a site. */
export function drawShell(c: Ctx, shown: (id: string) => boolean) {
  building(c, X0, Y0, W, H);
  for (const id in LAY) { if (shown(id) || outside(id)) continue; const r = LAY[id]; slab(c, r.x * TS, r.y * TS, r.w * TS, r.h * TS, gap => outline(c, id, gap)); }
  const ex = SPINE[0] * TS; c.fillStyle = COL.corridor; c.fillRect(ex - 7, Y0 - 2, 14, 5); c.fillStyle = alpha('lamp', .16); c.fillRect(ex - 7, Y0 - 2, 14, 8); // the front door, open and lit
}
/** A plot that can be built: its outline in chalk over a faint blueprint, orange once you can pay. `soon`: a plot that
   opens later, its drawing in grey, with nothing to buy yet. */
export function drawSite(c: Ctx, id: string, ready: boolean, soon = false) {
  const ink = soon ? 'steel' : 'or';
  const r = LAY[id], x = r.x * TS, y = r.y * TS, w = r.w * TS, h = r.h * TS;
  c.save(); c.beginPath(); outline(c, id); c.clip(); c.fillStyle = COL.foundation; c.fillRect(x, y, w, h); c.fillStyle = alpha(ink, ready ? .07 : .03); c.fillRect(x, y, w, h);
  c.strokeStyle = alpha(ink, ready ? .1 : soon ? .08 : .05); c.lineWidth = .6; c.beginPath(); for (let i = 11; i < w; i += 11) { c.moveTo(x + i, y); c.lineTo(x + i, y + h); } for (let j = 11; j < h; j += 11) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke(); c.restore();
  c.setLineDash([5, 4]); c.strokeStyle = ready ? COL.or : COL.rule; c.lineWidth = 1.4; c.beginPath(); outline(c, id, true); c.stroke(); c.setLineDash([]);
}
