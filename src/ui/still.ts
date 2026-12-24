// Each room's still layer: floor, light, walls and furniture that never change, painted once into a canvas and copied
// every frame (architecture decision 5). A layer is made at the map's own scale and set down on whole pixels, so the copy
// needs no resampling, which is most of its cost. While the scale moves (a pinch, the camera's glide) the old layer is
// stretched; once it rests, the rooms in view are remade one a frame. And the ground, and each
// building with its rooms, is one picture, copied once a frame, at rest and while the map is panned.
import { lc } from './canvas.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { LAY, TS, doorOf } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { HALL_UP, dress } from './setdress.ts';
import { DOOR, LIGHT, lookOf, outline } from './theme.ts';

/** World px of margin round a room in its layer, for its walls' caps at the sides and its foot, shadow and doorway light
   above and below. As small as they allow: every copied pixel costs, seen or not. */
let MX = 3, MY = 13;
/** The 3D look paints a room's layer itself: floor and walls, a tile high at the back, so the layer's margins grow. */
let paintOf: ((c: Ctx, id: string) => void) | null = null;
export function setRoomPaint(f: typeof paintOf) { paintOf = f; MX = f ? 12 : 3; MY = f ? 28 : 13; forgetStills(); }
interface Still { q: number; el: HTMLCanvasElement }
const stills = new Map<string, Still>();
let want = 2, spare = 1, rest = 0, ox = 0, oy = 0;
/** Frames the scale must hold before the layers are remade. */
const REST = 6;
/** `n` counts the frames drawn, for whatever must do a thing once a frame; `lacks` the pictures that were wanted and had not come (folk.ts). */
export const tick = { n: 0, lacks: 0 };
/** Once a frame, before the rooms: the scale the map is drawn at (canvas px per world px) and where world (0, 0) falls on the canvas. */
/** Whether the player is moving the camera (fingers, wheel), as against the camera travelling by itself to a room or a scene. */
let byHand = true;
export function setStillView(s: number, x: number, y: number, hand = true) { byHand = hand; tick.n++; rest = Math.abs(s - want) < 1e-6 ? rest + 1 : 0; want = s; ox = x; oy = y; spare = 1;
  still = Math.abs(ox - px) < .02 && Math.abs(oy - py) < .02 && rest > 0 ? still + 1 : 0; px = ox; py = oy; turn = nextStale(); }

/** Whether anything within r of the world point (x, y) shows on the canvas (world px). */
export const inView = (x: number, y: number, r: number) => { const X = x * want + ox, Y = y * want + oy, R = r * want; return X > -R && Y > -R && X < lc.width + R && Y < lc.height + R; };
/** Copies room `id`'s floor, walls and furniture onto the map. */
export function drawStill(c: Ctx, id: string) {
  const r = LAY[id], x = (r.x * TS - MX) * want + ox, y = (r.y * TS - MY) * want + oy, w = (r.w * TS + 2 * MX) * want, h = (r.h * TS + 2 * MY) * want;
  let t = stills.get(id);
  if (x > c.canvas.width || y > c.canvas.height || x + w < 0 || y + h < 0) { // out of view: made ready for its building's picture, one a frame
    if (whole && t?.q !== want) { settled = false; if (rest >= REST && spare-- > 0) stills.set(id, make(id, want, t?.el)); } return; }
  if (!t || (t.q !== want && rest >= REST && spare-- > 0)) { t = make(id, want, t?.el); stills.set(id, t); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  if (t.q !== want) settled = false;
  if (t.q === want) c.drawImage(t.el, Math.round(x), Math.round(y)); else c.drawImage(t.el, x, y, w, h);
  c.restore();
}

/** Makes room `id`'s layer at the map's scale if it is not, one a frame: whether it is ready. */
export function prepStill(id: string): boolean { const t = stills.get(id); if (t?.q === want) return true; if (spare-- > 0) { const n = make(id, want, t?.el); stills.set(id, n); n.el.getContext('2d')!.getImageData(0, 0, 1, 1); return true; } return false; } // read back, so that it is painted in this frame: a browser paints a canvas when it is first used, and a building's rooms would all be painted in the frame its picture is made

/* Pictures: the ground, and each building with everything in it that only buying changes. When one is small enough it is
   whole, so a pan only sets it down elsewhere and a zoom stretches it, unsmoothed (smoothing cost a quarter of a frame),
   until the scale rests a tenth of a second; one too big for that is the part on the screen, for a camera at rest. */
interface Pic { el: HTMLCanvasElement | null; key: string; s: number; x: number; y: number; ready: boolean; all?: boolean; w?: { el: HTMLCanvasElement; key: string; s: number; x: number; y: number; lack: boolean } | null; lack: boolean; stale: boolean; seen: number; cx: number; cy: number } // all: it is the whole thing; w: the last whole picture, kept while the map is too far in for one: a pinch back out stretches it rather than drawing everything afresh each frame // x, y: its corner from world (0, 0), in px at scale s; ready: every room in it had a layer at the map's own scale when last drawn; lack: something in it had not come when it was made; stale: that has come now; seen: the last frame it was in view; cx, cy: its middle, in world px
const pics: Record<string, Pic> = {};
let still = 0, px = 0, py = 0, whole = false, settled = false;
/** The largest whole picture, in canvas px (24 MB). */
const MAX_PIC = 6e6;
/** Forgets every layer and picture: what stands in them has changed (the look study swaps today's furniture for the atlas's). */
export function forgetStills() { stills.clear(); for (const k in pics) delete pics[k]; }
/** The furniture has changed and the rooms' own layers have not (a late sheet of pictures came): each standing picture is made again once if something in it had not come, and shows as it was until its turn. */
export function refreshPics() { for (const k in pics) { const p = pics[k]; if (p.w?.lack) p.w = null; if (p.el && p.lack) p.stale = true; } }
/* One a frame, those in view, nearest the middle of the screen first: made all in one frame they stopped the lab for a fifth of a second and more, most of it the ground's. */
let turn = '';
function nextStale() { let id = '', by = Infinity; if (rest < REST) return id;
  for (const k in pics) { const p = pics[k]; if (!p.stale || p.seen !== tick.n - 1 || !p.all && still < 2) continue; const d = Math.hypot(p.cx * want + ox - lc.width / 2, p.cy * want + oy - lc.height / 2); if (d < by) { by = d; id = k; } }
  return id; }
/** For checks: pictures copied, drawn afresh, and made; how often the ground was made. */
export const backCount = { copied: 0, drawn: 0, made: 0, grounds: 0 };
/** For checks: the pictures with something in them that had not come when they were made. */
export const lacking = () => Object.keys(pics).filter(k => pics[k].lack);
/** Draws one thing's still parts with `draw`, from its cached picture whenever it can. `box`: where it is, in world px;
   `key`: everything besides the camera that changes what `draw` draws; `solid`: it fills its box (no blending). */
export function drawPicture(c: Ctx, id: string, box: { x: number; y: number; w: number; h: number }, key: string, solid: boolean, draw: (c: Ctx) => void, prep: (() => boolean) | null = null) {
  const p = pics[id] ||= { el: null, key: '', s: 0, x: 0, y: 0, ready: false, lack: false, stale: false, seen: 0, cx: box.x + box.w / 2, cy: box.y + box.h / 2 }; whole = box.w * box.h * want * want <= MAX_PIC;
  const bx0 = box.x * want + ox, by0 = box.y * want + oy, bx1 = bx0 + box.w * want, by1 = by0 + box.h * want; // it on the canvas
  const vx0 = Math.max(0, bx0), vy0 = Math.max(0, by0), vx1 = Math.min(c.canvas.width, bx1), vy1 = Math.min(c.canvas.height, by1); if (vx1 <= vx0 || vy1 <= vy0) { // out of view: its picture is made ahead, one now and then while the camera rests, so a drag or a pinch that brings it in has it ready
    if (whole && !turn && rest > 30 && still > 30 && (p.stale || p.key !== key || p.s !== want) && ++idle > 12) { idle = 0; settled = true; make1(c, p, bx0, by0, bx1, by1, key, solid, draw, false, true); } return; }
  p.seen = tick.n; if (p.stale && turn === id) { p.stale = false; p.key = ''; }
  let prepped = false;
  if (p.el && (p.key === key || rest < REST && byHand)) { const cur = p.key === key; // while the player's fingers move the scale, a picture whose contents have just changed (a room reached a level in the middle of a pinch) goes on being stretched as it was: a busy lab changes often, and drawn afresh its building was painted piece by piece every frame until the fingers rested
    const k = want / p.s, x = p.x * k + ox, y = p.y * k + oy, w = p.el.width * k, h = p.el.height * k, same = Math.abs(k - 1) < 1e-6;
    const near = still < 2 || Math.abs(x - Math.round(x)) < .1 && Math.abs(y - Math.round(y)) < .1; // at rest it must sit where it was drawn, not half a pixel off
    const covers = x <= vx0 + 1 && y <= vy0 + 1 && x + w >= vx1 - 1 && y + h >= vy1 - 1;
    // `prep` (the 3D look): once the scale rests, the old picture goes on being stretched while what the new one needs is made a little a frame; drawn afresh all at once, a pinch's last frame carried a building's every picture
    if (cur && covers && !same && rest >= REST && prep) prepped = prep();
    if (covers && (!cur ? !same : same ? near : rest < REST || !!prep && !prepped)) {
      backCount.copied++; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); if (same) c.drawImage(p.el, Math.round(x), Math.round(y)); else { c.imageSmoothingEnabled = false; c.drawImage(p.el, x, y, w, h); } c.restore(); return; }
  }
  if (rest < REST && p.w && p.w.key === key) { const f = p.w, k = want / f.s; backCount.copied++; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(f.el, f.x * k + ox, f.y * k + oy, f.el.width * k, f.el.height * k); c.restore(); return; }
  // its contents changed while the camera travels by itself (a scene went on a step on the way to its room): it is made again once, now, and that picture is stretched from the next frame.
  // Left as it was until the camera rests, the scene's step showed late; drawn afresh, the building was painted piece by piece every frame
  if (rest < REST && !byHand && whole && p.el && p.key !== key) { make1(c, p, bx0, by0, bx1, by1, key, solid, draw, true, true); return; }
  if (rest < REST || !(p.ready || prepped) || (!whole && still < 2)) { backCount.drawn++; settled = true; draw(c); p.ready = settled; return; }
  if (whole) make1(c, p, bx0, by0, bx1, by1, key, solid, draw, true, true); else make1(c, p, vx0, vy0, vx1, vy1, key, solid, draw, true, false);
}
let idle = 0;
/** Makes a picture of what lies in (ax, ay, bx, by) on the canvas, and sets it down if `show`. */
function make1(c: Ctx, p: Pic, ax: number, ay: number, bx: number, by: number, key: string, solid: boolean, draw: (c: Ctx) => void, show: boolean, all: boolean) {
  if (all) p.w = null; else if (p.all && p.el && p.key === key) { p.w = { el: p.el, key: p.key, s: p.s, x: p.x, y: p.y, lack: p.lack }; p.el = null; } p.all = all;
  const x0 = Math.floor(ax), y0 = Math.floor(ay), el = p.el || document.createElement('canvas'); el.width = Math.ceil(bx) - x0; el.height = Math.ceil(by) - y0; const g = el.getContext('2d', { alpha: !solid })!;
  const kx = ox, ky = oy; ox -= x0; oy -= y0; g.setTransform(want, 0, 0, want, ox, oy); const lacks = tick.lacks; draw(g); p.lack = tick.lacks > lacks; p.stale = false; ox = kx; oy = ky; // drawn at the same place, seen through another window
  backCount.made++; if (solid) backCount.grounds++; p.el = el; p.key = key; p.s = want; p.x = x0 - ox; p.y = y0 - oy; p.ready = true; if (show) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(el, x0, y0); c.restore(); }
}
function make(id: string, q: number, old?: HTMLCanvasElement): Still {
  const r = LAY[id], el = old || document.createElement('canvas'); el.width = Math.ceil((r.w * TS + 2 * MX) * q); el.height = Math.ceil((r.h * TS + 2 * MY) * q);
  const c = el.getContext('2d')!; c.setTransform(q, 0, 0, q, (MX - r.x * TS) * q, (MY - r.y * TS) * q); paint(c, id); return { q, el };
}

function paint(c: Ctx, id: string) {
  if (paintOf) { paintOf(c, id); return; }
  const r = LAY[id], L = lookOf(id), X = r.x * TS, Y = r.y * TS, W = r.w * TS, H = r.h * TS, top = r.door === 'top', dx = doorOf(id).x * TS, wy = top ? Y : Y + H, out = top ? -1 : 1;
  // light from the doorway on the corridor floor
  { const g = c.createLinearGradient(0, wy, 0, wy + out * MY); g.addColorStop(0, alpha('lamp', LIGHT.spill)); g.addColorStop(1, alpha('lamp', 0)); c.fillStyle = g;
    c.beginPath(); c.moveTo(dx - DOOR, wy); c.lineTo(dx + DOOR, wy); c.lineTo(dx + DOOR * 1.7, wy + out * MY); c.lineTo(dx - DOOR * 1.7, wy + out * MY); c.fill(); }
  // the front wall's foot and its shadow, broken at the door
  c.save(); c.beginPath(); c.rect(X - MX, Y + H / 2, W + 2 * MX, H); if (!top) c.rect(dx - DOOR, Y + H - 1, 2 * DOOR, MY + 1); c.clip('evenodd');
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
  if (id === 'grading') glassFrame(c, X, Y, W, H, dx, top);
  // the door's jambs
  c.fillStyle = COL.wallCap; c.fillRect(dx - DOOR - 1.5, wy - 2.2, 2.4, 4.4); c.fillRect(dx + DOOR - .9, wy - 2.2, 2.4, 4.4);
}

/** The grading office is glass: a pale pane on every wall, steel posts each tile, and a thin glint along the inside. */
function glassFrame(c: Ctx,X: number,Y: number,W: number,H: number,dx: number,top: boolean){
  c.strokeStyle=alpha('white',.16);c.lineWidth=.6;c.strokeRect(X+2,Y+2,W-4,H-4);
  c.fillStyle=COL.steel;const dy=top?Y:Y+H;
  for(let x=X;x<=X+W+.1;x+=TS){if(Math.abs(x-dx)<11)continue;c.fillRect(x-1.2,Y-1.8,2.4,3.6);c.fillRect(x-1.2,Y+H-1.8,2.4,3.6);}
  for(let y=Y+TS;y<Y+H-.1;y+=TS){c.fillRect(X-1.8,y-1.2,3.6,2.4);c.fillRect(X+W-1.8,y-1.2,3.6,2.4);}
  c.fillStyle=COL.steel;c.fillRect(dx-11,dy-1.8,2,3.6);c.fillRect(dx+9,dy-1.8,2,3.6);}
/** Floor finishes: the second tone laid over the first. */
const FLOOR: Record<string, (c: Ctx, X: number, Y: number, W: number, H: number, b: string) => void> = {
  boards(c, X, Y, W, H, b) { for (let j = 0; j * 5.5 < H; j++) { let x = X - hash(j * 5) * 30; for (let i = 0; x < X + W; i++) { const w = 22 + hash(j * 31 + i) * 26; c.globalAlpha = hash(j * 17 + i * 3) * .9; c.fillStyle = b; c.fillRect(x, Y + j * 5.5, w - .7, 4.8); x += w; } } c.globalAlpha = 1; },
  carpet(c, X, Y, W, H, b) { c.fillStyle = b; for (let i = 0, n = W * H / 9; i < n; i++) c.fillRect(X + hash(i * 2) * W, Y + hash(i * 2 + 1) * H, 1.1, 1.1); },
  checker(c, X, Y, W, H, b) { c.fillStyle = b; for (let j = 0; j * 11 < H; j++) for (let i = j % 2; i * 11 < W; i += 2) c.fillRect(X + i * 11, Y + j * 11, 11, 11); },
  raised(c, X, Y, W, H, b) { c.fillStyle = b; for (let j = 0; j * 11 < H; j++) for (let i = 0; i * 11 < W; i++) { c.globalAlpha = .55 + .45 * hash(i * 13 + j); c.fillRect(X + i * 11 + .5, Y + j * 11 + .5, 10, 10); } c.globalAlpha = 1; },
  concrete(c, X, Y, W, H, b) { c.fillStyle = b; for (let i = 0; i < 26; i++) { c.globalAlpha = .35; c.beginPath(); c.ellipse(X + hash(i + 90) * W, Y + hash(i + 190) * H, 5 + hash(i) * 13, 3 + hash(i + 40) * 8, hash(i) * 3, 0, 7); c.fill(); } c.globalAlpha = 1; c.fillStyle = alpha('void', .35); for (let x = 44; x < W; x += 44) c.fillRect(X + x, Y, .8, H); c.fillRect(X, Y + H / 2, W, .8); },
  slate(c, X, Y, W, H, b) { c.fillStyle = b; for (let j = 0; j * 16 < H; j++) for (let i = -1; i * 28 < W; i++) { c.globalAlpha = .25 + .75 * hash(i * 7 + j * 3 + 2); c.fillRect(X + i * 28 + (j % 2) * 14 + .6, Y + j * 16 + .6, 26.8, 14.8); } c.globalAlpha = 1; },
  rings(c, X, Y, W, H, b) { c.strokeStyle = b; c.globalAlpha = .45; for (let i = 1; i < 12; i++) { c.lineWidth = i % 2 ? 6 : 1; c.beginPath(); c.arc(X + W / 2, Y + H / 2 - HALL_UP, i * 11, 0, 7); c.stroke(); } c.globalAlpha = 1; },
  lab(c, X, Y, W, H, b) { c.fillStyle = b; c.beginPath(); c.roundRect(X + 6, Y + H - 38, W - 12, 32, 3); c.fill(); },
};
