// Each room's still layer: floor, light, walls and furniture that never change, painted once into a canvas and copied
// every frame (architecture decision 5). The layer is remade when the map's scale needs a sharper or a smaller one, at
// most one room a frame, so a pinch never stalls.
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { LAY, TS, doorOf } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { dress } from './setdress.ts';
import { DOOR, LIGHT, lookOf, outline } from './theme.ts';

/** World px of margin round a room in its layer: its front wall's foot, its shadow and the doorway's light. */
const M = 16;
const STEPS = [2, 3, 5, 8];
interface Still { q: number; el: HTMLCanvasElement }
const stills = new Map<string, Still>();
let want = 2, spare = 1;
/** Once a frame, before the rooms: the scale the map is drawn at, in canvas px per world px. */
export function setStillScale(s: number) { want = STEPS.find(q => q >= s - .15) || STEPS[STEPS.length - 1]; spare = 1; }

/** Copies room `id`'s floor, walls and furniture onto the map. */
export function drawStill(c: Ctx, id: string) {
  const r = LAY[id]; let t = stills.get(id);
  if (!t || (t.q !== want && spare-- > 0)) { t = make(id, want, t?.el); stills.set(id, t); }
  c.drawImage(t.el, r.x * TS - M, r.y * TS - M, r.w * TS + 2 * M, r.h * TS + 2 * M);
}
function make(id: string, q: number, old?: HTMLCanvasElement): Still {
  const r = LAY[id], el = old || document.createElement('canvas'); el.width = Math.ceil((r.w * TS + 2 * M) * q); el.height = Math.ceil((r.h * TS + 2 * M) * q);
  const c = el.getContext('2d')!; c.setTransform(q, 0, 0, q, (M - r.x * TS) * q, (M - r.y * TS) * q); paint(c, id); return { q, el };
}

function paint(c: Ctx, id: string) {
  const r = LAY[id], L = lookOf(id), X = r.x * TS, Y = r.y * TS, W = r.w * TS, H = r.h * TS, top = r.door === 'top', dx = doorOf(id).x * TS, wy = top ? Y : Y + H, out = top ? -1 : 1;
  // light from the doorway on the corridor floor
  { const g = c.createLinearGradient(0, wy, 0, wy + out * 15); g.addColorStop(0, alpha('lamp', LIGHT.spill)); g.addColorStop(1, alpha('lamp', 0)); c.fillStyle = g;
    c.beginPath(); c.moveTo(dx - DOOR, wy); c.lineTo(dx + DOOR, wy); c.lineTo(dx + DOOR * 1.7, wy + out * 15); c.lineTo(dx - DOOR * 1.7, wy + out * 15); c.fill(); }
  // the front wall's foot and its shadow, broken at the door
  c.save(); c.beginPath(); c.rect(X - M, Y + H / 2, W + 2 * M, H); if (!top) c.rect(dx - DOOR, Y + H - 1, 2 * DOOR, M + 1); c.clip('evenodd');
  for (let i = 3; i > 0; i--) { c.fillStyle = alpha('void', LIGHT.shadow * .4); c.beginPath(); outline(c, id, false, 0, LIGHT.foot + i * 1.5); c.fill(); }
  c.fillStyle = COL.wallFoot; c.beginPath(); outline(c, id, false, 0, LIGHT.foot); c.fill(); c.restore();
  // the floor, its light and its furniture, inside the outline
  c.save(); c.beginPath(); outline(c, id); c.clip();
  c.fillStyle = COL[L.a]; c.fillRect(X, Y, W, H); FLOOR[L.floor](c, X, Y, W, H, COL[L.b]);
  { const g = c.createRadialGradient(X + W / 2, Y + H * .5, 6, X + W / 2, Y + H * .5, Math.hypot(W, H) * .56); g.addColorStop(0, alpha('lamp', LIGHT.pool)); g.addColorStop(.45, alpha('lamp', LIGHT.pool * .4)); g.addColorStop(.46, alpha('lamp', LIGHT.pool * .4)); g.addColorStop(1, alpha('lamp', 0)); c.fillStyle = g; c.fillRect(X, Y, W, H);
    const v = c.createRadialGradient(X + W / 2, Y + H * .5, Math.min(W, H) * .45, X + W / 2, Y + H * .5, Math.hypot(W, H) * .56); v.addColorStop(0, alpha('void', 0)); v.addColorStop(1, alpha('void', LIGHT.corner)); c.fillStyle = v; c.fillRect(X, Y, W, H); }
  // the back wall: its face under the cap, a skirting line, and the shade it stands in
  c.fillStyle = COL.wallFace; c.beginPath(); c.rect(X - 1, Y - 1, W + 2, H + 2); outline(c, id, false, 0, LIGHT.face); c.fill('evenodd');
  if (top) { c.fillStyle = COL[L.b]; c.fillRect(dx - DOOR, Y, 2 * DOOR, LIGHT.face + .5); }
  { const g = c.createLinearGradient(0, Y + LIGHT.face, 0, Y + LIGHT.face + 9); g.addColorStop(0, alpha('void', .4)); g.addColorStop(1, alpha('void', 0)); c.fillStyle = g; c.fillRect(X, Y + LIGHT.face, W, 9); }
  { const g = c.createLinearGradient(X, 0, X + 7, 0); g.addColorStop(0, alpha('void', .3)); g.addColorStop(1, alpha('void', 0)); c.fillStyle = g; c.fillRect(X, Y, 7, H); }
  dress(c, id); c.restore();
  // the walls' caps, lit along their upper edge
  c.lineJoin = 'round'; c.strokeStyle = id === 'grading' ? alpha('slate', .45) : COL.wallCap; c.lineWidth = LIGHT.cap; c.beginPath(); outline(c, id, true); c.stroke();
  c.strokeStyle = alpha('white', .13); c.lineWidth = .8; c.beginPath(); outline(c, id, true, 0, -LIGHT.cap / 2 + .4); c.stroke();
  // the door's jambs
  c.fillStyle = COL.wallCap; c.fillRect(dx - DOOR - 1.5, wy - 2.2, 2.4, 4.4); c.fillRect(dx + DOOR - .9, wy - 2.2, 2.4, 4.4);
}

/** Floor finishes: the second tone laid over the first. */
const FLOOR: Record<string, (c: Ctx, X: number, Y: number, W: number, H: number, b: string) => void> = {
  boards(c, X, Y, W, H, b) { for (let j = 0; j * 5.5 < H; j++) { let x = X - hash(j * 5) * 30; for (let i = 0; x < X + W; i++) { const w = 22 + hash(j * 31 + i) * 26; c.globalAlpha = hash(j * 17 + i * 3) * .9; c.fillStyle = b; c.fillRect(x, Y + j * 5.5, w - .7, 4.8); x += w; } } c.globalAlpha = 1; },
  carpet(c, X, Y, W, H, b) { c.fillStyle = b; for (let i = 0, n = W * H / 9; i < n; i++) c.fillRect(X + hash(i * 2) * W, Y + hash(i * 2 + 1) * H, 1.1, 1.1); },
  checker(c, X, Y, W, H, b) { c.fillStyle = b; for (let j = 0; j * 11 < H; j++) for (let i = j % 2; i * 11 < W; i += 2) c.fillRect(X + i * 11, Y + j * 11, 11, 11); },
  raised(c, X, Y, W, H, b) { c.fillStyle = b; for (let j = 0; j * 11 < H; j++) for (let i = 0; i * 11 < W; i++) { c.globalAlpha = .55 + .45 * hash(i * 13 + j); c.fillRect(X + i * 11 + .5, Y + j * 11 + .5, 10, 10); } c.globalAlpha = 1; },
  concrete(c, X, Y, W, H, b) { c.fillStyle = b; for (let i = 0; i < 26; i++) { c.globalAlpha = .35; c.beginPath(); c.ellipse(X + hash(i + 90) * W, Y + hash(i + 190) * H, 5 + hash(i) * 13, 3 + hash(i + 40) * 8, hash(i) * 3, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = alpha('void', .35); for (let x = 44; x < W; x += 44) c.fillRect(X + x, Y, .8, H); c.fillRect(X, Y + H / 2, W, .8); },
  slate(c, X, Y, W, H, b) { c.fillStyle = b; for (let j = 0; j * 16 < H; j++) for (let i = -1; i * 28 < W; i++) { c.globalAlpha = .25 + .75 * hash(i * 7 + j * 3 + 2); c.fillRect(X + i * 28 + (j % 2) * 14 + .6, Y + j * 16 + .6, 26.8, 14.8); } c.globalAlpha = 1; },
  rings(c, X, Y, W, H, b) { c.strokeStyle = b; for (let i = 1; i < 12; i++) { c.lineWidth = i % 2 ? 6 : 1; c.beginPath(); c.arc(X + W / 2, Y + H / 2, i * 11, 0, 7); c.stroke(); } },
  lab(c, X, Y, W, H, b) { c.fillStyle = b; c.beginPath(); c.roundRect(X + 6, Y + 50, W - 12, H - 56, 3); c.fill(); },
};
