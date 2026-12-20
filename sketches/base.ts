/* The lab as ui.html draws it today (ground, shell, corridors, room floors and walls, desks, people),
   ported line for line so the sketches sit in the real context. The port already has these in
   src/ui; this file exists for the preview page and for the w.plan frame, which must look exactly
   like the player's own screen. */
import { COL, alpha, FONT, Token } from './palette.js';
import { TS, LAY, SPINE, CORRIDOR_YS, WORLD, SHELL, ROAD_Y, rr } from './geom.js';

const FLOOR: Record<string, Token> = {
  office: 'floorOffice', lounge: 'floorLounge', break: 'floorBreak', servers: 'floorServers', power: 'floorPower',
  cooling: 'floorCooling', data: 'floorData', grading: 'coal', hall: 'floorHall',
};

export const ROOM_NAMES: Record<string, string> = {
  power: 'power room', servers: 'server room', break: 'break room', office: 'your office', grading: 'grading office',
  hall: 'machine hall', lounge: 'expert lounge', data: 'data archive', cooling: 'cooling plant',
  s0: 'mazes', s1: 'sorting', s2: 'arithmetic', s3: 'block towers', s4: 'circuits', s5: 'protein folding', s6: 'drawing', s7: 'gpu kernels',
};

/* Trees outside, from ui.html TREES. */
export const TREES: ReadonlyArray<{ x: number; y: number; r: number }> = [
  [-2.2, 3], [-2.4, 9], [-2, 15.5], [-2.3, 22], [-2.1, 27.5], [20.4, 2.5], [20.6, 8], [20.3, 13.5], [20.5, 19], [20.2, 25], [20.6, 29.5], [3, 30.9], [15, 30.8],
].map(([x, y], i) => ({ x, y, r: 0.7 + ((i * 37) % 5) / 10 }));

/* Grass, road, kerb, entrance path, sign and trees (drawOutside without trucks, solar or the night veil). */
export function drawGround(c: CanvasRenderingContext2D, n: number, now: number): void {
  const X0 = WORLD.x0 - 200, Y0 = WORLD.y0 - 200, WW = WORLD.x1 - WORLD.x0 + 400, WH = WORLD.y1 - WORLD.y0 + 400;
  c.fillStyle = n > 0.5 ? COL.grassNight : COL.grass; c.fillRect(X0, Y0, WW, WH);
  const ry = ROAD_Y;
  c.fillStyle = COL.road; c.fillRect(X0, ry - TS * 0.7, WW, TS * 1.4);
  c.strokeStyle = COL.rule; c.lineWidth = 1; c.setLineDash(DASH8); c.beginPath(); c.moveTo(X0, ry); c.lineTo(WORLD.x1 + 200, ry); c.stroke(); c.setLineDash(NODASH);
  c.fillStyle = COL.kerb; c.fillRect(X0, ry + TS * 0.7, WW, 4); c.fillRect(SPINE[0] * TS - 6, ry + TS * 0.7, 12, (-1 - (-3.6 + 0.7)) * TS + 2);
  c.fillStyle = COL.card; c.fillRect(SPINE[0] * TS + 10, -1.9 * TS, 64, 11); c.strokeStyle = COL.edge; c.strokeRect(SPINE[0] * TS + 10, -1.9 * TS, 64, 11);
  c.font = FONT.tiny; c.fillStyle = COL.or; c.fillText('RECURSIVE LABS', SPINE[0] * TS + 14, -1.9 * TS + 8);
  for (let i = 0; i < TREES.length; i++) {
    const t = TREES[i], x = t.x * TS, y = t.y * TS, r = t.r * TS, sw = Math.sin(now / 1400 + i) * 1.2;
    c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x + 3, y + 4, r, r * 0.6, 0, 0, 7); c.fill();
    c.fillStyle = n > 0.5 ? COL.treeNight : COL.tree; c.beginPath(); c.arc(x + sw, y, r, 0, 7); c.fill();
    c.fillStyle = n > 0.5 ? COL.leafNight : COL.leaf; c.beginPath(); c.arc(x + sw - r * 0.25, y - r * 0.25, r * 0.55, 0, 7); c.fill();
  }
}

/* The night veil drawOutside lays over everything outside (drawn before the building). */
export function drawNightVeil(c: CanvasRenderingContext2D, n: number): void {
  if (n <= 0) return;
  c.fillStyle = 'rgba(5,8,20,' + (Math.round(n * 0.45 * 40) / 40).toFixed(3) + ')'; // cosmetic: 41 possible strings
  c.fillRect(WORLD.x0 - 200, WORLD.y0 - 200, WORLD.x1 - WORLD.x0 + 400, WORLD.y1 - WORLD.y0 + 400);
}

const DASH8 = [8, 8], DASH24 = [2, 4], NODASH: number[] = [];

/* Building floor, outer wall, corridors and the dashed outlines of unbuilt plots. */
export function drawShell(c: CanvasRenderingContext2D, built: Record<string, boolean>): void {
  c.fillStyle = COL.shell; c.fillRect(SHELL.x, SHELL.y, SHELL.w, SHELL.h);
  c.strokeStyle = COL.shellEdge; c.lineWidth = 2; c.strokeRect(SHELL.x, SHELL.y, SHELL.w, SHELL.h);
  c.fillStyle = COL.corridor;
  for (let i = 0; i < CORRIDOR_YS.length; i++) c.fillRect(SPINE[0] * TS - 8, (CORRIDOR_YS[i] - 0.5) * TS, (SPINE[1] - SPINE[0]) * TS + 16, TS);
  c.fillRect(SPINE[0] * TS - 8, -TS, 16, 30 * TS); c.fillRect(SPINE[1] * TS - 8, -TS, 16, 30 * TS);
  c.setLineDash(DASH24); c.strokeStyle = COL.corridorDash; c.lineWidth = 1;
  for (const id in LAY) { if (built[id]) continue; const r = LAY[id]; c.strokeRect(r.x * TS + 3, r.y * TS + 3, r.w * TS - 6, r.h * TS - 6); }
  c.setLineDash(NODASH);
}

/* ui.html wall(): floor, floor texture, tile grid, walls with the door gap, room name. */
export function drawWall(c: CanvasRenderingContext2D, id: string, lit: boolean, label = true): void {
  const r = LAY[id], X = r.x * TS, Y = r.y * TS, W = r.w * TS, H = r.h * TS;
  c.fillStyle = COL[FLOOR[id] || 'floor']; c.fillRect(X, Y, W, H);
  if (id === 'office' || id === 'lounge') { c.fillStyle = 'rgba(120,70,40,.07)'; c.fillRect(X + 6, Y + 6, W - 12, H - 12); }
  if (id === 'break') { c.strokeStyle = 'rgba(140,100,60,.07)'; c.lineWidth = 1; c.beginPath(); for (let i = 4; i < H; i += 5) { c.moveTo(X, Y + i); c.lineTo(X + W, Y + i); } c.stroke(); }
  if (id === 'servers' || id === 'cooling' || id === 'data') {
    c.strokeStyle = 'rgba(120,160,200,.05)'; c.lineWidth = 1; c.beginPath();
    for (let i = 11; i < W; i += 11) { c.moveTo(X + i, Y); c.lineTo(X + i, Y + H); }
    for (let j = 11; j < H; j += 11) { c.moveTo(X, Y + j); c.lineTo(X + W, Y + j); } c.stroke();
  }
  if (id === 'power') { c.fillStyle = 'rgba(230,190,60,.06)'; for (let i = 0; i < W; i += 14) { c.beginPath(); c.moveTo(X + i, Y + H - 4); c.lineTo(X + i + 7, Y + H - 4); c.lineTo(X + i + 3, Y + H); c.lineTo(X + i - 4, Y + H); c.fill(); } }
  c.strokeStyle = 'rgba(255,255,255,.025)'; c.lineWidth = 1; c.beginPath();
  for (let i = 1; i < r.w; i++) { c.moveTo(X + i * TS, Y); c.lineTo(X + i * TS, Y + H); }
  for (let j = 1; j < r.h; j++) { c.moveTo(X, Y + j * TS); c.lineTo(X + W, Y + j * TS); } c.stroke();
  wallLines(c, id, lit ? COL.or : COL.edge, 2);
  if (label) { c.font = FONT.label; c.fillStyle = COL.mu; c.textAlign = 'left'; c.fillText(ROOM_NAMES[id] || id, X + 4, Y + H - 4); }
}

/* The wall outline with its door gap, in any colour and width (also used by the w.plan frame). */
export function wallLines(c: CanvasRenderingContext2D, id: string, col: string, lw: number): void {
  const r = LAY[id], X = r.x * TS, Y = r.y * TS, W = r.w * TS, H = r.h * TS, dx = (r.x + r.w / 2) * TS;
  c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  if (r.door === 'top') { c.moveTo(dx - 10, Y); c.lineTo(X, Y); c.lineTo(X, Y + H); c.lineTo(X + W, Y + H); c.lineTo(X + W, Y); c.lineTo(dx + 10, Y); }
  else { c.moveTo(dx + 10, Y + H); c.lineTo(X + W, Y + H); c.lineTo(X + W, Y); c.lineTo(X, Y); c.lineTo(X, Y + H); c.lineTo(dx - 10, Y + H); }
  c.stroke();
}

/* ui.html desk(): a researcher or grader desk with its monitor. */
export function desk(c: CanvasRenderingContext2D, x: number, y: number, on: boolean, ai: boolean): void {
  c.fillStyle = COL.panel; c.fillRect(x - 7, y - 9, 14, 6);
  c.fillStyle = on ? (ai ? 'rgba(237,115,31,.85)' : 'rgba(236,147,83,.55)') : COL.card2; c.fillRect(x - 4, y - 11, 8, 4);
}

/* ui.html drawPerson() without carried items or icons. */
export function drawPerson(c: CanvasRenderingContext2D, X: number, Y: number, shirt: string, skin: string, hair: string, bob: number): void {
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(X, Y + 4, 4, 1.6, 0, 0, 7); c.fill();
  c.fillStyle = shirt; rr(c, X - 3.3, Y - 3 + bob, 6.6, 6.5, 2.5); c.fill();
  c.fillStyle = skin; c.beginPath(); c.arc(X, Y - 5.2 + bob, 2.7, 0, 7); c.fill();
  c.fillStyle = hair; c.beginPath(); c.arc(X, Y - 6 + bob, 2.7, Math.PI, 0); c.fill();
}

export const SKINS = [COL.skin1, COL.skin2, COL.skin3, COL.skin4, COL.skin5];
export const HAIRS = [COL.hairDark, COL.walnut, COL.blond, COL.black, COL.auburn, COL.silver];

/* Training-room desk spots (ui.html spotsOf for s0..s7), in tiles. */
export function trainingSpot(id: string, i: number): [number, number] {
  const r = LAY[id], col = i % 5, row = (i / 5) | 0; return [r.x + 0.9 + col * 1.05, r.y + 2.85 + row * 0.55];
}

/* The training-room wall screen frame (ui.html drawTraining), returning the inner rect for a drawer. */
export function trainingScreen(c: CanvasRenderingContext2D, id: string, flash: boolean, out: { x: number; y: number; w: number; h: number }): void {
  const r = LAY[id], X = r.x * TS, Y = r.y * TS, W = r.w * TS;
  const sx = X + 8, sy = Y + 6, sw = W - 16, sh = TS * 1.95;
  c.fillStyle = COL.screen; rr(c, sx, sy, sw, sh, 3); c.fill();
  c.strokeStyle = flash ? COL.or : COL.rule; c.lineWidth = 1.2; rr(c, sx, sy, sw, sh, 3); c.stroke();
  out.x = sx + 3; out.y = sy + 3; out.w = sw - 6; out.h = sh - 6;
}

/* Screen glow under a training screen, automation lights, level tag and skill bar, as ui.html draws them. */
export function trainingChrome(c: CanvasRenderingContext2D, id: string, auto: number, level: number, skill: number): void {
  const r = LAY[id], X = r.x * TS, Y = r.y * TS, W = r.w * TS;
  const sx = X + 8, sy = Y + 6, sw = W - 16, sh = TS * 1.95;
  for (let i = 0; i < 3; i++) { c.fillStyle = auto > i ? COL.or : COL.track; c.fillRect(X + W - 30 + i * 9, Y + TS * 2.25, 7, 5); }
  c.font = FONT.tiny; const lt = 'lv' + level; const tw = c.measureText(lt).width + 5;
  c.fillStyle = 'rgba(11,12,14,.85)'; c.fillRect(sx + 2, sy + 2, tw, 8); c.fillStyle = COL.or2; c.fillText(lt, sx + 4.5, sy + 8);
  c.fillStyle = COL.track; c.fillRect(sx, sy + sh + 2, sw, 2); c.fillStyle = COL.or; c.fillRect(sx, sy + sh + 2, sw * skill, 2);
}

export { alpha };

/* wall() for a room that is not in LAY yet (new rooms): floor, tile grid, walls with a bottom door, name. */
export function drawRoomBox(c: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, floor: Token, name: string, lit: boolean): void {
  c.fillStyle = COL[floor]; c.fillRect(X, Y, W, H);
  c.strokeStyle = 'rgba(255,255,255,.025)'; c.lineWidth = 1; c.beginPath();
  for (let i = TS; i < W; i += TS) { c.moveTo(X + i, Y); c.lineTo(X + i, Y + H); }
  for (let j = TS; j < H; j += TS) { c.moveTo(X, Y + j); c.lineTo(X + W, Y + j); } c.stroke();
  const dx = X + W / 2; c.strokeStyle = lit ? COL.or : COL.edge; c.lineWidth = 2; c.beginPath();
  c.moveTo(dx + 10, Y + H); c.lineTo(X + W, Y + H); c.lineTo(X + W, Y); c.lineTo(X, Y); c.lineTo(X, Y + H); c.lineTo(dx - 10, Y + H); c.stroke();
  c.font = FONT.label; c.fillStyle = COL.mu; c.textAlign = 'left'; c.fillText(name, X + 4, Y + H - 4);
}
