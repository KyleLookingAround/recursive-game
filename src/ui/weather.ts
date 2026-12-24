// The weather on the map, drawn from the rules (`weather(s)` through derive: G.rain, G.heat, G.heatLoss, s.tanker).
// Weather shows once the water gauge does (`showSky`). Rain falls as hard as G.rain, in the same tick the water gauge
// rises by G.rainL: streaks outside the building in two depths, short streaks and splash rings on its roof (off the
// room names, so they stay clear), the lawns darken, puddles take the drops and the water tower's tank ripples. Nothing
// falls while G.rain is 0. A heatwave (G.heat) shimmers over the grounds and warms the light; the chillers dim and run hot by the share of their water it takes (G.heatLoss, 0 while a tanker is on
// site). Fixed pools, no per-frame allocation.
import { WEATHER } from '../sim/logic.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { DROP, PLAN, TS } from './layout.ts';
import { alpha, hash } from './paint.ts';
import { RIVER } from '../river/plan.ts';

/* ---- rain: streaks in screen space, so the shower looks the same at any zoom ---- */
const MAXR = 110;
const rx = new Float32Array(MAXR), ry = new Float32Array(MAXR), rv = new Float32Array(MAXR);
for (let i = 0; i < MAXR; i++) { rx[i] = hash(i * 3 + 1); ry[i] = hash(i * 3 + 2); rv[i] = 0.8 + 0.4 * hash(i * 3 + 3); }
let drops = 0, wet = 0, sky = true;
/** Weather shows once the water gauge does (the rules' `water` beat): before that, rain changes nothing the player can
   see, and streaks over an early lab read as scratches (Round 5b). The world sets this each frame. */
export function showSky(on: boolean) { sky = on; }
const SLANT = 0.16; // wind: px across per px down

/** Streaks to draw for a rain strength 0..1: none at 0, at least one above it. */
export function rainDrops(rain: number) { return rain > 0 ? Math.max(1, Math.round(MAXR * Math.min(1, rain))) : 0; }

/** Ease the wet ground toward the rain (wets in about 20 s, dries in about a minute). Call once a frame. */
export function stepWet(G: Derived, dt: number) {
  const t = sky ? Math.min(1, G.rain || 0) : 0, r = t > wet ? 1 / 20 : 1 / 60;
  wet += Math.max(-r * dt, Math.min(r * dt, t - wet));
}

/** Puddles on the lawns and pads (tiles): they show with the wet ground and take the drops while it rains. */
const PUDDLES = (RIVER ? [] : [[-3.6, 10, 0.9], [-4.4, 24.8, 0.7], [22.9, 12.4, 0.8], [22.3, 24.2, 0.7], [11.6, 18.2, 0.8], [15.2, 23.8, 0.6],
  [19.8, 33.6, 0.9], [2.4, 43.6, 0.8], [15.5, 46.1, 0.7], [19.6, 40.2, 0.6], [6.5, -2.5, 0.8], [14.2, -2.4, 0.7]]).map(([x, y, r]) => [x, y > 30 ? y + DROP : y, r]); // south of the lab they move down with its rows

/** Outside, under the building and over the lawns: the wet ground and the puddles. Draw before the night veil. */
export function drawWet(c: Ctx, G: Derived, now: number, x0: number, y0: number, x1: number, y1: number) {
  if (wet < 0.01) return;
  c.fillStyle = alpha('void', wet * 0.22); c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const rain = sky ? Math.min(1, G.rain || 0) : 0;
  for (let i = 0; i < PUDDLES.length; i++) {
    const [px, py, pr] = PUDDLES[i], x = px * TS, y = py * TS, r = pr * TS * (0.5 + 0.5 * wet);
    c.fillStyle = alpha('void', 0.4 * wet); c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0, 7); c.fill();
    c.fillStyle = alpha('water', 0.16 * wet); c.beginPath(); c.ellipse(x - r * 0.1, y - r * 0.05, r * 0.8, r * 0.3, 0, 0, 7); c.fill();
    c.fillStyle = alpha('white', 0.22 * wet); c.fillRect(x - r * 0.5, y - r * 0.14, r * 0.55, 1);
    if (rain > 0) for (let k = 0; k < 2; k++) { // rings where drops land
      const ph = (now / 900 + hash(i * 7 + k * 31)) % 1, rr = 1 + ph * r * 0.55, ox = (hash(i * 11 + k) - 0.5) * r;
      c.strokeStyle = alpha('silver', (1 - ph) * 0.4 * rain); c.lineWidth = 0.6;
      c.beginPath(); c.ellipse(x + ox, y, rr, rr * 0.42, 0, 0, 7); c.stroke();
    }
  }
  nDoors = 0; if (PLAN.look3) for (let i = 0; i < doors.length; i++) { // at a door that opens on the grounds: the step is wet, and drops land on it
    const [x, y] = doors[i], r = 0.75 * TS; c.fillStyle = alpha('void', 0.3 * wet); c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0, 7); c.fill(); c.fillStyle = alpha('water', 0.12 * wet); c.beginPath(); c.ellipse(x - 1, y - 0.5, r * 0.7, r * 0.26, 0, 0, 7); c.fill();
    if (rain > 0) for (let k = 0; k < 3; k++) { const ph = (now / 800 + hash(i * 17 + k * 29)) % 1, rr = 1 + ph * r * 0.5, ox = (hash(i * 5 + k * 3) - 0.5) * r * 1.3; c.strokeStyle = alpha('silver', (1 - ph) * 0.5 * rain); c.lineWidth = 0.6; c.beginPath(); c.ellipse(x + ox, y, rr, rr * 0.42, 0, 0, 7); c.stroke(); nDoors++; } }
}

/** Room names and plot titles in screen px (x, y, w, h each), set by the world each frame: rain on the roof keeps off
   them, so a name is never crossed. */
/** The buildings' roofs in world px, set by the world each frame. */
let roofs: { x: number; y: number; w: number; h: number }[] = [], doors: number[][] = [], nDoors = 0; export function setRoofs(r: typeof roofs, d: number[][] = []) { roofs = r; doors = d; }
export const nameBoxes = new Float32Array(4 * 64); let nNames = 0;
export function setNameBoxes(n: number) { nNames = Math.min(n, 64); }
const segs = new Float32Array(8 * MAXR); let nSegs = 0, nOut = 0; // the roof's streaks in the last frame, for checks
const onName = (x: number, y: number) => {
  for (let k = 0; k < nNames; k++) { const o = k * 4; if (x > nameBoxes[o] - 2 && x < nameBoxes[o] + nameBoxes[o + 2] + 2 && y > nameBoxes[o + 1] - 2 && y < nameBoxes[o + 1] + nameBoxes[o + 3] + 2) return true; }
  return false; };

/** The rain, in screen px (the camera and the map window place the roof). Outside it falls as streaks in two depths
   (short, dim far ones and longer, brighter near ones). The default camera shows almost only the roof, so the roof
   gets rain too (Round 6: grey rings alone did not read as rain): short, thin streaks, a little dimmer than outside,
   that end in a splash ring as each drop lands, and none across a room name or plot title (`nameBoxes`). */
export function drawRain(c: Ctx, G: Derived, dt: number, W: number, H: number, cam: { x: number; y: number; s: number }, view: { x: number; y: number }) {
  const n = rainDrops(sky ? G.rain || 0 : 0); drops = n; nSegs = nOut = 0; if (!n) return;
  const fall = H * 1.6 * dt;
  for (let i = 0; i < n; i++) { ry[i] += rv[i] * fall / H; rx[i] += rv[i] * fall * SLANT / W; if (ry[i] > 1) { ry[i] -= 1.05; rx[i] = hash(i * 13 + (now32++ & 1023)); } if (rx[i] > 1) rx[i] -= 1; }
  const roof = (x: number, y: number) => { const X = (x - view.x) / cam.s + cam.x, Y = (y - view.y) / cam.s + cam.y; for (const b of roofs) if (X > b.x - UP && X < b.x + b.w + UP && Y > b.y - UP * 4 && Y < b.y + b.h + UP) return true; return false; }, UP = PLAN.look3 ? 0.4 * TS : 0; // the look's walls stand a tile and a half above a floor's north edge, and a streak is drawn upwards from where it lands
  for (let pass = 0; pass < 4; pass++) { // far streaks, near streaks outside; streaks, then splashes, on the roof
    c.strokeStyle = pass === 0 ? alpha('silver', 0.26) : pass === 1 ? alpha('soft', 0.5) : pass === 2 ? alpha('soft', 0.42) : alpha('silver', 0.34);
    c.lineWidth = pass === 1 ? 1.1 : pass === 2 ? 0.9 : 0.7; c.beginPath();
    for (let i = 0; i < n; i++) {
      const x = rx[i] * W, y = ry[i] * H, near = i % 3 === 0;
      if (roof(x, y)) {
        if (pass < 2 || PLAN.look3) continue; // the 3D look's rooms are open to the eye, not to the sky: no rain on a floor (it shows on the grass and at the doors)
        const ph = (ry[i] * 7 + rv[i] * 3) % 1; // each drop falls a while, then splashes for a moment, here and there
        if (ph < 0.22) { if (pass !== 3) continue; const r = 0.8 + ph * 12; if (onName(x, y)) continue; c.moveTo(x + r, y); c.ellipse(x, y, r, r * 0.45, 0, 0, 7); }
        else if (pass === 2) for (let j = 0; j < 2; j++) { // two streaks a drop on the roof (the second half a screen off), so the shower reads
          const sx = j ? ((rx[i] + 0.37) % 1) * W : x, sy = j ? ((ry[i] + 0.53) % 1) * H : y;
          if (j && !roof(sx, sy)) continue;
          const l = (near ? 11 : 7) * rv[i], x1 = sx - l * SLANT, y1 = sy - l;
          if (onName(sx, sy) || onName(x1, y1) || onName((sx + x1) / 2, (sy + y1) / 2)) continue;
          c.moveTo(sx, sy); c.lineTo(x1, y1); const o = nSegs++ * 4; segs[o] = sx; segs[o + 1] = sy; segs[o + 2] = x1; segs[o + 3] = y1;
        }
      } else {
        if (pass !== (near ? 1 : 0)) continue;
        const l = (near ? 15 : 7) * rv[i]; c.moveTo(x, y); c.lineTo(x - l * SLANT, y - l); nOut++;
      }
    }
    c.stroke();
  }
}
/** For checks: how many streaks fell on the open ground in the last frame. */
export const lawnStreaks = () => nOut;
/** For checks: the streaks drawn on the roof in the last frame, [x0, y0, x1, y1] in screen px. */
export function roofStreaks() { const out: number[][] = []; for (let k = 0; k < nSegs; k++) out.push(Array.from(segs.subarray(k * 4, k * 4 + 4))); return out; }
let now32 = 0;

/* ---- heat ---- */
let shimmer = 0, chill = 0;
/** How hard the chillers are struggling, 0..1: the share of their water the heatwave takes, against its most. */
export function chillDim(G: Derived) { chill = Math.min(1, Math.max(0, (G.heatLoss || 0) / WEATHER.heatChill)); return chill; }

/** Outside, under the building: a warm cast and heat shimmer rising off the grounds, as strong as G.heat. */
export function drawHeat(c: Ctx, G: Derived, now: number, x0: number, y0: number, x1: number, y1: number) {
  const h = sky ? Math.min(1, G.heat || 0) : 0; shimmer = h; chillDim(G); if (h <= 0) return;
  c.fillStyle = alpha('or', 0.07 * h); c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const gap = 3.4 * TS, rise = (now / 45) % gap, a = -3 * TS, b = 22.5 * TS, top = -4.5 * TS, bot = (47.6 + DROP) * TS;
  c.strokeStyle = alpha('soft', 0.14 * h); c.lineWidth = 1.2; c.beginPath();
  for (let y = bot - rise; y > top; y -= gap) {
    for (let x = a; x <= b; x += 9) { const yy = y + Math.sin(x * 0.07 + now / 260 + y * 0.3) * 2.2; if (x === a) c.moveTo(x, yy); else c.lineTo(x, yy); }
  }
  c.stroke();
}
/** Over the whole map, after everything: the light warms a little in a heatwave. */
export function drawHeatCast(c: Ctx, G: Derived, W: number, H: number) {
  const h = sky ? Math.min(1, G.heat || 0) : 0; if (h > 0) { c.fillStyle = alpha('or', 0.04 * h); c.fillRect(0, 0, W, H); }
}
/** For checks: the shimmer's strength and how dim the chillers were drawn, in the last frame. */
export function heatState() { return { shimmer, chill }; }

/** For checks: streaks drawn in the last frame, and how wet the ground is. */
export function rainState() { return { drops, max: MAXR, wet, doors: nDoors }; }
