// Set dressing: the furniture and fittings that never move, painted once into each room's still layer (still.ts).
// Nothing here shows a number or a state: what changes is drawn live by rooms.ts.
// No text either (the layers are cached before a font may have loaded).
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import type { Colour } from './colours.ts';
import { LAY, TS } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { LIGHT, inlayOf } from './theme.ts';

/** How far the Machine stands north of its hall's middle (world px): the name needs the south wall. */
export const HALL_UP = 13;
/** A solid thing seen from the south: its shadow, its top (w by d) and its front (h tall). World px, (x, y) its top left. */
export function block(c: Ctx, x: number, y: number, w: number, d: number, h: number, top: Colour, front: Colour) {
  c.fillStyle = alpha('void', LIGHT.shadow); c.fillRect(x + 1, y + d + h, w, 2);
  c.fillStyle = COL[front]; c.fillRect(x, y + d, w, h);
  c.fillStyle = COL[top]; c.fillRect(x, y, w, d);
}
function shade(c: Ctx, x: number, y: number, rx: number, ry: number) { c.fillStyle = alpha('void', LIGHT.shadow); c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
function disc(c: Ctx, x: number, y: number, r: number, col: string) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function pad(c: Ctx, x: number, y: number, w: number, h: number, r: number, col: string) { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
/** A potted plant: leaves in two greens over a pot. (x, y) is the pot's foot. */
export function plant(c: Ctx, x: number, y: number, r: number, seed: number) {
  shade(c, x + 1, y, r * .9, r * .35);
  c.fillStyle = COL.pot; c.fillRect(x - r * .4, y - r * .7, r * .8, r * .7);
  for (let i = 0; i < 7; i++) { const a = i * .9 + hash(seed) * 6, d = r * (.35 + .3 * hash(seed + i)); disc(c, x + Math.cos(a) * d, y - r * 1.15 + Math.sin(a) * d * .8, r * .42, i % 3 ? COL.plant : COL.leafLight); }
}
/** A rug: a tone, with a thin border inside its edge. */
function rug(c: Ctx, x: number, y: number, w: number, h: number, t: Colour, a: number) {
  pad(c, x, y, w, h, 3, alpha(t, a)); c.strokeStyle = alpha(t, Math.min(1, a * 1.6)); c.lineWidth = .8; c.beginPath(); c.roundRect(x + 2.5, y + 2.5, w - 5, h - 5, 2); c.stroke();
}
/** A shelf of books or binders against the back wall. */
function shelf(c: Ctx, x: number, y: number, w: number, h: number, tones: Colour[], seed: number) {
  block(c, x, y, w, 2, h, 'walnut', 'hairDark');
  for (let row = 0; row * 6 + 6 <= h; row++) for (let i = 0; i * 2.4 + 3 < w; i++) { const v = hash(seed + row * 40 + i); if (v < .16) continue;
    const t = 3.4 + v * 1.4; c.fillStyle = alpha(tones[(v * 97 | 0) % tones.length], .75); c.fillRect(x + 1.4 + i * 2.4, y + 2 + row * 6 + (5.4 - t), 1.8, t); }
}
/** A cushioned seat facing south: back, arms and seat. */
function sofa(c: Ctx, x: number, y: number, w: number) {
  shade(c, x + w / 2 + 1, y + 14, w / 2, 2); pad(c, x, y, w, 13, 3, COL.cloth2); pad(c, x + 2.5, y + 4, w - 5, 8, 2, COL.cloth);
  c.strokeStyle = alpha('void', .3); c.lineWidth = .7; c.beginPath(); for (let i = 1; i < w / 18; i++) { c.moveTo(x + i * 18, y + 4.5); c.lineTo(x + i * 18, y + 11.5); } c.stroke();
}

/* What a training room teaches, inlaid in its floor: you know the room before you read its name. Lines only, quiet
   enough to walk on. (x, y, w, h) is the floor under the wall screen; u its unit. */
const INLAY: Record<string, (c: Ctx, x: number, y: number, w: number, h: number) => void> = {
  maze: (c, x, y, w, h) => { const u = h / 5; for (let i = 0; i < w / u - 1; i++) for (let j = 0; j < 5; j++) { const v = hash(i * 9 + j); c.moveTo(x + i * u, y + j * u); if (v < .5) c.lineTo(x + (i + 1) * u, y + j * u); else c.lineTo(x + i * u, y + (j + 1) * u); } },
  sort: (c, x, y, w, h) => { const n = 9, p = w / n; for (let i = 0; i < n; i++) { const t = h * (i + 1.5) / (n + 1); c.rect(x + i * p + 2, y + h - t, p - 4, t); } },
  arith: (c, x, y, w, h) => { const u = 13; for (let i = 0; i * u + 8 < w; i++) for (let j = 0; j * u + 8 < h; j++) { const X = x + i * u + 6, Y = y + j * u + 6; c.moveTo(X - 2.5, Y); c.lineTo(X + 2.5, Y); if ((i + j) % 2) { c.moveTo(X, Y - 2.5); c.lineTo(X, Y + 2.5); } } },
  tower: (c, x, y, w, h) => { const u = h / 4; for (let j = 0; j < 4; j++) for (let i = 0; i * u * 2 < w - u; i++) c.rect(x + i * u * 2 + (j % 2) * u, y + j * u, u * 2, u); },
  circuit: (c, x, y, w, h) => { for (let i = 0; i < 6; i++) { const X = x + w * (i + .5) / 6, Y = y + h * (.2 + .6 * hash(i + 3)); c.moveTo(X, y); c.lineTo(X, Y); c.lineTo(X + 7, Y + 7); c.lineTo(X + 7, y + h - 3); c.moveTo(X + 8.8, y + h - 2); c.arc(X + 7, y + h - 2, 1.8, 0, 7); } },
  fold: (c, x, y, w, h) => { for (let s = 0; s < 2; s++) for (let i = 0; i <= w; i += 2) { const Y = y + h / 2 + Math.sin(i * .09 + s * Math.PI) * h * .36; i ? c.lineTo(x + i, Y) : c.moveTo(x, Y); } for (let i = 6; i < w; i += 9) { const q = Math.sin(i * .09) * h * .36; c.moveTo(x + i, y + h / 2 - q); c.lineTo(x + i, y + h / 2 + q); } },
  draw: (c, x, y, w, h) => { for (let i = 0; i < 4; i++) { const X = x + w * (i + .6) / 4.4, Y = y + h * (.35 + .3 * (i % 2)), r = 6 + 6 * hash(i + 11); c.moveTo(X + r, Y); c.arc(X, Y, r, 0, 7); c.moveTo(X - r, Y + r); c.lineTo(X + r * 1.6, Y - r * 1.2); } },
  kernel: (c, x, y, w, h) => { const u = h / 3; for (let i = 0; i < w / u - .5; i++) for (let j = 0; j < 3; j++) { c.rect(x + i * u + 2, y + j * u + 2, u - 4, u - 4); if ((i + j) % 3 === 0) c.rect(x + i * u + 5, y + j * u + 5, u - 10, u - 10); } },
  games: (c, x, y, w, h) => { for (let i = 0; i < 3; i++) c.roundRect(x + 6 + i * 6, y + 1 + i * 5, w - 12 - i * 12, h - 2 - i * 10, (h - 2 - i * 10) / 2); for (let j = 0; j < 4; j++) c.rect(x + w * .5 + (j % 2) * 3, y + 1 + j * 2.5, 3, 2.5); }, // a race track, and its line
  code: (c, x, y, w, h) => { for (let j = 0; j * 5 + 3 < h; j++) { const v = hash(j + 21), a = (j % 4) * 7; c.moveTo(x + a, y + j * 5 + 3); c.lineTo(x + a + w * (.2 + v * .3), y + j * 5 + 3); c.moveTo(x + w * .6 + a, y + j * 5 + 3); c.lineTo(x + w * .6 + a + w * .2 * v, y + j * 5 + 3); } },
  arc: (c, x, y, w, h) => { const u = h / 4; for (let i = 0; i < w / u - 1; i++) for (let j = 0; j < 4; j++) if (hash(i * 7 + j + 5) < .45) c.rect(x + i * u, y + j * u, u, u); },
};
const PLAIN = (c: Ctx, x: number, y: number, w: number, h: number) => { for (let i = 0; i < 3; i++) c.rect(x + i * 7, y + i * 5, w - i * 14, h - i * 10); };

const TRAIN = (c: Ctx, X: number, Y: number, W: number, H: number, task: string) => {
  const y = Y + H - 36, h = 28; c.save(); c.beginPath(); c.rect(X + 7, y, W - 14, h); c.clip();
  c.beginPath(); (INLAY[task] || PLAIN)(c, X + 8, y + 1, W - 16, h - 2); c.strokeStyle = alpha('or2', .13); c.lineWidth = 1.4; c.stroke(); c.restore();
  const sy = Y + H - 39, g = c.createRadialGradient(X + W / 2, sy, 4, X + W / 2, sy + 14, W * .55); g.addColorStop(0, alpha('or', .1)); g.addColorStop(1, alpha('or', 0)); c.fillStyle = g; c.fillRect(X + 1, sy, W - 2, 37); // the wall screen's light on the floor
};
/** The still furniture of each room that is not a training room. (X, Y, W, H) its box in world px. */
const DRESS: Record<string, (c: Ctx, X: number, Y: number, W: number, H: number) => void> = {
  office: (c, X, Y, W, H) => {
    rug(c, X + 13, Y + 34, 44, 36, 'or', .13);
    shelf(c, X + 5, Y + 4, 32, 13, ['or2', 'slate', 'paper2', 'brown', 'data'], 5);
    pad(c, X + 62, Y + 58, 11, 10, 3, COL.cloth2); pad(c, X + 63.5, Y + 60, 8, 6, 2, COL.cloth); // the visitor's chair
    plant(c, X + W - 9, Y + 38, 6.5, 2);
  },
  break: (c, X, Y, W, H) => {
    block(c, X + 6, Y + 5, 50, 6, 7, 'deskTop', 'counter'); block(c, X + 58, Y + 3, 10, 4, 14, 'metal', 'gate'); // the counter and the fridge
    c.fillStyle = COL.dim; c.fillRect(X + 66, Y + 10, .8, 4); c.fillStyle = COL.steel; c.fillRect(X + 32, Y + 6.5, 9, 3); // the sink
    for (let i = 0; i < 3; i++) { c.fillStyle = COL.deskEdge; c.fillRect(X + 9 + i * 16, Y + 12.5, 14, 4.5); c.fillStyle = COL.metal; c.fillRect(X + 14 + i * 16, Y + 13.5, 4, .7); }
    sofa(c, X + 38, Y + 44, 42);
    const tx = X + W - 24, ty = Y + 33; shade(c, tx + 1, ty + 6, 10, 4); disc(c, tx, ty + 1.5, 9.5, COL.deskEdge); disc(c, tx, ty, 9.5, COL.deskTop); disc(c, tx - 3, ty - 2, 1.4, COL.paper); disc(c, tx + 3.5, ty + 1.5, 1.4, COL.paper);
  },
  lounge: (c, X, Y, W, H) => {
    rug(c, X + 9, Y + 25, W - 18, 46, 'gold', .1);
    shelf(c, X + 6, Y + 4, W / 2 - 20, 13, ['gold', 'brown', 'slate', 'cloth'], 31); shelf(c, X + W / 2 + 13, Y + 4, W / 2 - 26, 13, ['gold', 'slate', 'walnut', 'paper2'], 47);
    plant(c, X + W - 9, Y + H - 7, 6, 8);
  },
  servers: (c, X, Y, W, H) => {
    for (let i = 0; i < 3; i++) { const g = c.createLinearGradient(0, Y + 28 + i * 26, 0, Y + 36 + i * 26); g.addColorStop(0, alpha('water', .2)); g.addColorStop(1, alpha('water', 0)); c.fillStyle = g; c.fillRect(X + 9, Y + 28 + i * 26, W - 18, 8); } // cold aisles
    c.fillStyle = alpha('steel', .5); c.fillRect(X + 4, Y + 4, W - 8, 1); c.fillStyle = alpha('steel', .25); for (let x = X + 6; x < X + W - 6; x += 5) c.fillRect(x, Y + 3, 1, 3); // the cable tray
  },
  power: (c, X, Y, W, H) => {
    c.save(); c.beginPath(); c.rect(X + 6, Y + H - 26, W - 12, 3); c.clip(); c.fillStyle = alpha('gold', .35); for (let x = X; x < X + W; x += 8) { c.beginPath(); c.moveTo(x, Y + H - 23); c.lineTo(x + 4, Y + H - 23); c.lineTo(x + 7, Y + H - 26); c.lineTo(x + 3, Y + H - 26); c.fill(); } c.restore(); // the yellow line people stay behind
    c.fillStyle = alpha('or', .4); c.fillRect(X + 4, Y + 4.4, W - 8, 1.2);
  },
  cooling: (c, X, Y, W, H) => {
    c.lineWidth = 2; c.strokeStyle = COL.chillerEdge; c.beginPath(); for (const y of [4, 7]) { c.moveTo(X + 3, Y + y); c.lineTo(X + W / 2 - 13, Y + y); c.moveTo(X + W / 2 + 13, Y + y); c.lineTo(X + W - 3, Y + y); } c.stroke(); // supply and return, either side of the door
    c.fillStyle = alpha('water', .5); for (const y of [3.5, 6.5]) c.fillRect(X + 3, Y + y, W / 2 - 16, .7);
    c.strokeStyle = alpha('void', .5); c.lineWidth = 1; for (let i = 0; i < 4; i++) { const x = X + 20 + i * (W - 60) / 3; c.beginPath(); c.roundRect(x - 6, Y + 66, 12, 4, 1); c.stroke(); } // floor drains
  },
  data: (c, X, Y, W, H) => {
    c.fillStyle = alpha('data', .07); c.fillRect(X + 6, Y + 44, W - 12, 12); // the runner between the stacks and the desks
    block(c, X + W - 13, Y + 60, 8, 5, 10, 'steel', 'shelf'); plant(c, X + W - 22, Y + 70, 4.5, 14);
  },
  grading: (c, X, Y, W, H) => {
    // pigeonholes of papers along the back wall, and a runner between the desks and the door
    block(c, X + 7, Y + 5, W - 34, 2.5, 11, 'steel', 'shelf');
    for (let i = 0; i * 7 + 8 < W - 34; i++) for (let j = 0; j < 2; j++) { c.fillStyle = COL.ink; c.fillRect(X + 8.5 + i * 7, Y + 8.5 + j * 5, 5.5, 3.8); const v = hash(i * 2 + j + 60); if (v > .25) { c.fillStyle = v > .9 ? COL.or2 : COL.paper2; c.fillRect(X + 9 + i * 7, Y + 12.3 + j * 5 - v * 3, 4.5, v * 3); } }
    c.fillStyle = alpha('slate', .07); c.fillRect(X + W / 2 - 13, Y + 26, 26, H - 27);
  },
  hall: (c, X, Y, W, H) => {
    const cx = X + W / 2, cy = Y + H / 2 - HALL_UP;
    disc(c, cx, cy, 34, alpha('or', .07));
    shade(c, cx + 1, cy + 6, 27, 22); disc(c, cx, cy + 3, 25, COL.deskEdge); disc(c, cx, cy, 25, COL.floorHall2); // the plinth
    c.strokeStyle = alpha('or2', .5); c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, 25, 0, 7); c.stroke();
    c.fillStyle = alpha('or', .16); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; c.fillRect(cx + Math.cos(a) * 34 - .8, cy + Math.sin(a) * 34 - .8, 1.6, 1.6); }
  },
};
/** Paints room `id`'s still furniture (and a training room's inlay) in world px. */
export function dress(c: Ctx, id: string) {
  const r = LAY[id], X = r.x * TS, Y = r.y * TS, W = r.w * TS, H = r.h * TS, t = inlayOf(id);
  if (t) TRAIN(c, X, Y, W, H, t); else DRESS[id]?.(c, X, Y, W, H);
}
