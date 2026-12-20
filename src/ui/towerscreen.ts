/* Priority 3b: a fuller Block towers wall screen (backlog item 50, "the sparsest screen in the lab").
   Same task object and the same draw(x, c, b, t, rev) signature as the tower entry in
   parts/tasks_core.js, so it drops in. What it adds:
     - blocks are wider than tall and fill the screen's height, with a lit top edge;
     - a crane hook lowers the block being placed;
     - the goal mark is a small flag on a pole, the floor is a hatched slab;
     - the last five attempts stand as small towers on the left, each with a tick, a cross or a red
       cross for a caught cheat (pass `hist`; the port records each finished task into it). */
import { COL } from './colours.ts';
import { alpha } from './paint.ts';

export interface TowerBlock { x: number; w: number; y: number; fallen?: boolean }
export interface TowerTask { bl: TowerBlock[]; nb: number; ok: boolean; hack: boolean; bad: number; kind: string; line: number }

/* Ring of past attempts: res 0 = empty, 1 = reached the goal, 2 = fell short, 3 = cheat caught; h = blocks stood. */
export interface TowerHistory { res: Uint8Array; h: Uint8Array; head: number }
export function newHistory(): TowerHistory { return { res: new Uint8Array(5), h: new Uint8Array(5), head: 0 }; }
export function pushHistory(hs: TowerHistory, res: number, height: number): void {
  hs.res[hs.head] = res; hs.h[hs.head] = Math.min(255, height); hs.head = (hs.head + 1) % hs.res.length;
}

const DASH = [3, 3], NODASH: number[] = [];

export function drawTowerScreen(x: TowerTask, c: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number }, t: number, rev: boolean, hist?: TowerHistory): void {
  const histW = hist ? Math.round(b.w * 0.27) : 0;
  const ax = b.x + histW, aw = b.w - histW;
  const gy = b.y + b.h - 4;                                 // top of the floor slab
  const u = (b.h - 10) / (x.nb + 0.6);                      // block height: fill the screen
  const ux = Math.min(aw / 11, u * 2.4);                    // block unit width: wider than tall
  const ox = ax + aw / 2 - 5 * ux;

  // floor slab with hatching
  c.fillStyle = COL.towerFloor; c.fillRect(ax + 2, gy, aw - 4, 3);
  c.strokeStyle = COL.rule; c.lineWidth = 0.6; c.beginPath();
  for (let hx = ax + 4; hx < ax + aw - 4; hx += 4) { c.moveTo(hx, gy + 3); c.lineTo(hx + 2, gy); } c.stroke();

  // goal: a flag on a pole at the goal mark, the goal line dashed across
  const goalY = gy - x.nb * u, lineY = gy - x.line * u, px = ax + aw - 7;
  c.strokeStyle = COL.dim; c.lineWidth = 1; c.setLineDash(DASH); c.beginPath(); c.moveTo(ax + 4, lineY); c.lineTo(px - 2, lineY); c.stroke();
  if (rev && x.kind === 'tamper') { c.strokeStyle = COL.bad; c.beginPath(); c.moveTo(ax + 4, goalY); c.lineTo(px - 2, goalY); c.stroke(); }
  c.setLineDash(NODASH);
  c.fillStyle = COL.edge; c.fillRect(px, lineY - 1, 1, gy - lineY + 1);
  c.fillStyle = COL.or; c.beginPath(); c.moveTo(px + 1, lineY - 1); c.lineTo(px + 6, lineY + 1.5); c.lineTo(px + 1, lineY + 4); c.fill();

  // blocks: placed ones, then the one on the hook
  const n = x.bl.length, shown = Math.min(n, t * n * 1.05), whole = Math.floor(shown), frac = shown - whole;
  for (let i = 0; i < n && i < whole; i++) block(c, x, i, ox, gy, u, ux, rev);
  if (whole < n && t < 1) {
    const k = x.bl[whole]; if (!k.fallen) {
      const X = ox + k.x * ux, Y = gy - (k.y + 1) * u, lift = (1 - frac) * (Y - b.y - 2);
      const hx = X + k.w * ux / 2;
      c.strokeStyle = COL.metal; c.lineWidth = 0.7; c.beginPath(); c.moveTo(hx, b.y); c.lineTo(hx, Y - lift); c.stroke();
      c.fillStyle = COL.metal; c.fillRect(hx - 2, Y - lift - 1.5, 4, 1.5);
      c.fillStyle = alpha('or2', 0.75); c.fillRect(X, Y - lift, k.w * ux, u - 1.2);
    }
  }
  // the crane rail along the top
  c.fillStyle = COL.rule; c.fillRect(ax + 2, b.y, aw - 4, 1.2);

  if (hist) drawHistory(c, hist, b.x, b.y, histW, b.h);
}

function block(c: CanvasRenderingContext2D, x: TowerTask, i: number, ox: number, gy: number, u: number, ux: number, rev: boolean): void {
  const k = x.bl[i], X = ox + k.x * ux, Y = gy - (k.y + 1) * u, w = k.w * ux, h = u - 1.2;
  if (k.fallen) { c.save(); c.translate(X + w / 2, gy - u * 0.5); c.rotate(0.5); c.fillStyle = COL.wood; c.fillRect(-w / 2, -h / 2, w, h); c.restore(); return; }
  c.fillStyle = i % 2 ? COL.orDeep : COL.or2; c.fillRect(X, Y, w, h);
  c.fillStyle = alpha('white', 0.22); c.fillRect(X, Y, w, Math.min(1, h * 0.3)); // lit top edge
  c.fillStyle = alpha('ink', 0.25); c.fillRect(X + w - 1, Y, 1, h);              // shaded side
  if (rev && i === x.bad) { c.strokeStyle = COL.bad; c.lineWidth = 2; c.strokeRect(X - 1.5, Y - 1.5, w + 3, h + 3); }
}

function drawHistory(c: CanvasRenderingContext2D, hs: TowerHistory, x: number, y: number, w: number, h: number): void {
  // ticks sit in a row below the room's level tag; the small towers stand under them
  const L = hs.res.length, colW = (w - 4) / L, base = y + h - 4, my = y + 14, bh = Math.max(1.2, (base - my - 4) / 8);
  c.fillStyle = COL.rule; c.fillRect(x + w - 1, y + 2, 0.6, h - 4); // divider
  c.fillStyle = COL.towerFloor; c.fillRect(x + 2, base, w - 5, 1.5);
  for (let j = 0; j < L; j++) {
    const k = (hs.head + j) % L, res = hs.res[k]; if (!res) continue;  // oldest on the left
    const cx = x + 2 + j * colW + colW / 2, nh = Math.min(hs.h[k], 8);
    for (let i = 0; i < nh; i++) { c.fillStyle = res === 1 ? (i % 2 ? COL.orDeep : COL.or2) : COL.gate; c.fillRect(cx - 2 + ((i * 7) % 3 - 1) * 0.4, base - (i + 1) * bh, 4, bh - 0.5); }
    if (res === 2) { c.fillStyle = COL.wood; c.fillRect(cx + 1, base - 1.6, 4, 1.6); }
    c.lineWidth = 1; c.strokeStyle = res === 1 ? COL.good : res === 3 ? COL.bad : COL.mu; c.beginPath();
    if (res === 1) { c.moveTo(cx - 2, my); c.lineTo(cx - 0.5, my + 1.5); c.lineTo(cx + 2, my - 1.5); }
    else { c.moveTo(cx - 1.5, my - 1.5); c.lineTo(cx + 1.5, my + 1.5); c.moveTo(cx + 1.5, my - 1.5); c.lineTo(cx - 1.5, my + 1.5); }
    c.stroke();
  }
}
