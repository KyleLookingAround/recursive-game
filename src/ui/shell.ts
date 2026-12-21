// The lab building round its rooms: outer walls and their shadow on the lawn, the corridors' floor, and the bare plots
// of rooms to come.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { LAB_Y1, LAY, SPINE, TS, outside } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { LIGHT, outline } from './theme.ts';

const X0 = SPINE[0] * TS - 10, Y0 = -TS - 2, W = (SPINE[1] - SPINE[0]) * TS + 20, H = (LAB_Y1 + 2) * TS + 4;
/** The corridors' big worn floor tiles: every other one a shade lighter, some rubbed away. Made once. */
const TILES = new Path2D();
for (let j = 0; j < H / 22; j++) for (let i = j % 2; i < W / 22; i += 2) if (hash(i * 5 + j * 11) >= .35) TILES.rect(X0 + i * 22, Y0 + j * 22, Math.min(22, W - i * 22), Math.min(22, H - j * 22));

/** The building's floor and outer wall, and everything on it that no room covers. `shown`: whether a plot is drawn as a room or a site. */
export function drawShell(c: Ctx, shown: (id: string) => boolean) {
  c.strokeStyle = alpha('void', .16); for (let i = 4; i > 0; i--) { c.lineWidth = i * 3; c.strokeRect(X0, Y0 + 3, W, H + 4); } // the building's shadow on the lawn: round its edge only
  c.fillStyle = COL.wallFoot; c.fillRect(X0 - 1.5, Y0 + H, W + 3, 6); // the south front
  c.fillStyle = COL.corridor; c.fillRect(X0, Y0, W, H);
  c.fillStyle = alpha('corridorDash', .3); c.fill(TILES);
  for (const id in LAY) { if (shown(id) || outside(id)) continue; const r = LAY[id], x = r.x * TS, y = r.y * TS, w = r.w * TS, h = r.h * TS;
    c.fillStyle = COL.foundation; c.beginPath(); outline(c, id, false, 0, 0); c.fill(); c.strokeStyle = alpha('steel', .16); c.lineWidth = 1; c.beginPath(); outline(c, id, true); c.stroke();
    c.fillStyle = alpha('steel', .14); for (let i = 1; i * 33 < w - 6; i++) for (let j = 1; j * 29 < h - 6; j++) c.fillRect(x + i * 33 - 1.5, y + j * 29 - 1.5, 3, 3); } // stubs where its fittings will go
  c.strokeStyle = COL.shellEdge; c.lineWidth = LIGHT.cap + 1; c.strokeRect(X0, Y0, W, H); c.strokeStyle = alpha('white', .1); c.lineWidth = .8; c.strokeRect(X0 - 1.4, Y0 - 1.4, W + 2.8, H + 2.8);
  const ex = SPINE[0] * TS; c.fillStyle = COL.corridor; c.fillRect(ex - 7, Y0 - 3, 14, 6); c.fillStyle = alpha('lamp', .16); c.fillRect(ex - 7, Y0 - 3, 14, 9); // the front door, open and lit
}
/** A plot that can be built: its outline in chalk over a faint blueprint. */
export function drawSite(c: Ctx, id: string, ready: boolean) {
  const r = LAY[id], x = r.x * TS, y = r.y * TS, w = r.w * TS, h = r.h * TS;
  c.save(); c.beginPath(); outline(c, id); c.clip(); c.fillStyle = COL.foundation; c.fillRect(x, y, w, h); c.fillStyle = alpha('or', ready ? .07 : .03); c.fillRect(x, y, w, h);
  c.strokeStyle = alpha('or', ready ? .1 : .05); c.lineWidth = .6; c.beginPath(); for (let i = 11; i < w; i += 11) { c.moveTo(x + i, y); c.lineTo(x + i, y + h); } for (let j = 11; j < h; j += 11) { c.moveTo(x, y + j); c.lineTo(x + w, y + j); } c.stroke(); c.restore();
  c.setLineDash([5, 4]); c.strokeStyle = ready ? COL.or : COL.rule; c.lineWidth = 1.4; c.beginPath(); outline(c, id, true); c.stroke(); c.setLineDash([]);
}
