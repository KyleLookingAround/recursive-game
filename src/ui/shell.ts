// The lab building round its rooms: outer walls and their shadow on the lawn, the corridors' floor, the courtyards
// where rooms may stand later, and the plots for sale.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { LAY, SHELL, SPINE, TS } from './layout.ts';
import { drawCourts } from './yards.ts';
import { alpha, hash } from './paint.ts';
import { LIGHT, outline } from './theme.ts';

/** The lab building's box now, in world px (layout.ts grows it with the lab). */
export const labBox = () => ({ x: SHELL.x0 * TS, y: SHELL.y0 * TS, w: (SHELL.x1 - SHELL.x0) * TS, h: (SHELL.y1 - SHELL.y0) * TS });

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
/** The lab building and the courtyards in it. `shown`: whether a plot is drawn as a room or a site. */
export function drawShell(c: Ctx, shown: (id: string) => boolean) {
  const B = labBox(); building(c, B.x, B.y, B.w, B.h);
  drawCourts(c, shown);
  const ex = SPINE[0] * TS; c.fillStyle = COL.corridor; c.fillRect(ex - 7, B.y - 2, 14, 5); c.fillStyle = alpha('lamp', .16); c.fillRect(ex - 7, B.y - 2, 14, 8); // the front door, open and lit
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
