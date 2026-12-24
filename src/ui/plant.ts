// The cooling plant's yard on the campus, east of the substation: a water tower and cooling towers. The yard's pad
// is there from the start; the tower and the cooling towers stand once the cooling plant is built.
// The water tower's level follows the water supply against what the lab draws: full with headroom, low as use nears
// supply, red and nearly empty in a shortage; rain rings its water while it tops the supply up. The cooling towers' steam grows with the compute in use. One cooling
// tower per few chillers, up to three. Fixed pools, no per-frame allocation.
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { lid, pad, run } from './campus.ts';
import { COL } from './colours.ts';
import { DROP, TS } from './layout.ts';
import type { Plot } from './layout.ts';
import { alpha } from './paint.ts';
import { CR, s } from './state.ts';

/** The yard (tiles), between the substation and the east lawn, above the railway's dock. */
export const YARD: Plot = { x: -25, y: 52, w: 11.4, h: 3.7 };
const WT_X = YARD.x + 9.9, BASE_Y = YARD.y + YARD.h - .3; // the water tower's centre and the ground line (tiles)
const CT_X = [YARD.x + 1.5, YARD.x + 4.05, YARD.x + 6.6]; // west of the water tower: they are the shorter, and stand clear of the name under the second hall  // cooling towers' centres
const PIPE_X = 18.65;              // the supply pipe from the cooling plant, down the east side

/** The 3D look paints the yard itself (src/study/study.ts): the level shown, the towers standing, and where steam leaves a tower (tiles above its foot). */
export const PLANT3: { draw: ((c: Ctx, G: Derived, level: number, n: number) => void) | null; mouth: number; y: number } = { draw: null, mouth: 2.05, y: 0 };
export const WT_AT = () => [WT_X, PLANT3.draw ? PLANT3.y : BASE_Y], CT_AT = (i: number) => [CT_X[i], PLANT3.draw ? PLANT3.y : BASE_Y];
let level = -1; // shown level 0..1, eased toward the target
/** The water tower's target level: full while use is under a sixth of supply, about 15% at supply, near empty past it. */
export function waterLevel(G: Derived) { if (G.wSupply <= 0) return 0.04; const r = G.wDemand / G.wSupply; return Math.max(0.04, Math.min(1, 1.15 - r)); }
/** Compute in use, 0..1 on a log scale: what the cooling towers have to carry away. */
export function steamLoad(G: Derived) { const used = Math.min(G.compute, G.demand + (G.botsOn || 0)); return used > 0 ? Math.min(1, Math.max(0.08, Math.log10(1 + used) / 5)) : 0; }
export function coolingTowers() { return s.rooms.cooling ? Math.max(1, Math.min(3, Math.ceil((s.chillers || 0) / 3))) : 0; }

/* ---- steam: puffs rise from the cooling towers, as many and as big as the load says ---- */
const MAXP = 36, px = new Float32Array(MAXP), py = new Float32Array(MAXP), pa = new Float32Array(MAXP).fill(-1), pr = new Float32Array(MAXP);
let acc = 0;
export function stepPlant(dt: number, G: Derived) {
  if (!s.rooms.cooling) { level = -1; return; }
  const t = waterLevel(G); level = level < 0 ? t : level + (t - level) * Math.min(1, dt * 0.5);
  const n = coolingTowers(), k = steamLoad(G);
  if (k > 0) {
    acc += n * (0.4 + 3.2 * k) * dt;
    while (acc >= 1) { acc -= 1; const tw = (CR() * n) | 0;
      for (let i = 0; i < MAXP; i++) if (pa[i] < 0) { px[i] = CT_X[tw] + (CR() - 0.5) * 0.6; py[i] = (PLANT3.draw ? PLANT3.y : BASE_Y) - PLANT3.mouth; pa[i] = 0; pr[i] = 0.2 + 0.3 * k; break; } }
  } else acc = 0;
  for (let i = 0; i < MAXP; i++) if (pa[i] >= 0) { pa[i] += dt / (2.2 + 1.6 * k); py[i] -= dt * 0.75; px[i] += dt * 0.22; pr[i] += dt * 0.2; if (pa[i] >= 1) pa[i] = -1; }
}

/** The yard: its pad always; the pipe, the water tower and the cooling towers with the cooling plant. */
export function drawPlant(c: Ctx, G: Derived, now: number) {
  if (!s.rooms.cooling) return; // lawn until there is a cooling plant
  const hot = G.coolEff < 1, n = coolingTowers();
  if (!PLANT3.draw) pad(c, YARD);
  // the supply pipe: out of the cooling plant, down the east side, along the yard to every tower
  c.strokeStyle = hot ? alpha('bad', 0.7) : alpha('water', 0.6); c.lineWidth = 1.8; c.setLineDash(DASH); c.lineDashOffset = hot || PLANT3.draw ? 0 : -now / 50;
  c.beginPath(); if (PLANT3.draw) run(c, (YARD.x + .2) * TS, (BASE_Y + 0.35) * TS, WT_X * TS, (BASE_Y + 0.35) * TS); /* the 3D look: the main comes up inside the yard */ else run(c, (YARD.x - .8) * TS, (YARD.y - 8.85) * TS, (YARD.x - .8) * TS, (BASE_Y + 0.35) * TS, WT_X * TS, (BASE_Y + 0.35) * TS); c.stroke(); if (PLANT3.draw) { c.setLineDash(NONE); lid(c, (YARD.x + .2) * TS, (BASE_Y + 0.35) * TS); } // off the plant's line down the west lawn (campus.ts), and along the yard to every tower c.setLineDash(NONE); c.lineDashOffset = 0;
  if (PLANT3.draw) { PLANT3.draw(c, G, Math.max(0, level), n); steam(c); return; }
  // the water tower: four legs, a tank cut away to show its level
  const wx = WT_X * TS, tw = 1.5 * TS, th = 1.25 * TS, top = (BASE_Y - 2.55) * TS, bot = top + th;
  c.fillStyle = alpha('void', 0.45); c.beginPath(); c.ellipse(wx + 6, BASE_Y * TS + 1, tw * 0.55, 4, 0, 0, 7); c.fill();
  c.strokeStyle = COL.gate; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(wx - tw * 0.38, bot); c.lineTo(wx - tw * 0.48, BASE_Y * TS); c.moveTo(wx + tw * 0.38, bot); c.lineTo(wx + tw * 0.48, BASE_Y * TS);
  c.moveTo(wx - tw * 0.12, bot); c.lineTo(wx - tw * 0.16, BASE_Y * TS); c.moveTo(wx + tw * 0.12, bot); c.lineTo(wx + tw * 0.16, BASE_Y * TS);
  c.moveTo(wx - tw * 0.43, bot + 0.5 * (BASE_Y * TS - bot)); c.lineTo(wx + tw * 0.43, bot + 0.5 * (BASE_Y * TS - bot)); c.stroke();
  c.fillStyle = COL.tank; c.fillRect(wx - tw / 2, top, tw, th);
  const lv = Math.max(0, level), wl = bot - lv * (th - 3);
  c.fillStyle = hot ? alpha('bad', 0.75) : alpha('water', 0.8); c.fillRect(wx - tw / 2 + 2, wl, tw - 4, bot - wl - 1.5);
  c.fillStyle = alpha('white', 0.25); c.fillRect(wx - tw / 2 + 2, wl, tw - 4, 1);
  if (G.rain > 0) for (let k = 0; k < 3; k++) { // rain: rings on the water as the tank fills
    const ph = (now / 700 + k / 3) % 1, rr = 1 + ph * 5, ox = (k - 1) * tw * 0.28;
    c.strokeStyle = alpha('white', (1 - ph) * 0.5 * Math.min(1, G.rain)); c.lineWidth = 0.6; c.beginPath(); c.ellipse(wx + ox, wl + 1, rr, rr * 0.35, 0, 0, 7); c.stroke();
  }
  c.strokeStyle = COL.chillerEdge; c.lineWidth = 1.2; c.strokeRect(wx - tw / 2, top, tw, th);
  c.fillStyle = COL.chillerEdge; c.beginPath(); c.moveTo(wx - tw / 2 - 2, top); c.lineTo(wx, top - 7); c.lineTo(wx + tw / 2 + 2, top); c.fill(); // the roof
  // cooling towers: concrete hyperboloids, steam above them
  for (let i = 0; i < 3; i++) {
    const cx = CT_X[i] * TS, b = BASE_Y * TS, h = 2 * TS, wb = 0.95 * TS, wm = 0.62 * TS, wt = 0.7 * TS, ty = b - h;
    if (i >= n) { c.strokeStyle = COL.corridorDash; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, b - 3, wb, 4, 0, 0, 7); c.stroke(); continue; } // its footing waits
    c.fillStyle = alpha('void', 0.45); c.beginPath(); c.ellipse(cx + 7, b + 1, wb, 4.5, 0, 0, 7); c.fill();
    c.fillStyle = COL.towerFloor; c.beginPath(); c.moveTo(cx - wb, b);
    c.quadraticCurveTo(cx - wm, b - h * 0.55, cx - wt, ty); c.lineTo(cx + wt, ty); c.quadraticCurveTo(cx + wm, b - h * 0.55, cx + wb, b); c.closePath(); c.fill();
    c.fillStyle = alpha('white', 0.06); c.beginPath(); c.moveTo(cx - wb, b); c.quadraticCurveTo(cx - wm, b - h * 0.55, cx - wt, ty); c.lineTo(cx - wt * 0.35, ty); c.quadraticCurveTo(cx - wm * 0.4, b - h * 0.55, cx - wb * 0.4, b); c.fill();
    c.fillStyle = COL.coal; c.beginPath(); c.ellipse(cx, ty, wt, 3, 0, 0, 7); c.fill();
    c.strokeStyle = COL.ring; c.lineWidth = 0.8; c.beginPath(); c.ellipse(cx, ty, wt, 3, 0, 0, 7); c.stroke();
  }
  steam(c);
}
function steam(c: Ctx) {
  for (let i = 0; i < MAXP; i++) if (pa[i] >= 0) {
    const a = pa[i], o = (a < 0.15 ? a / 0.15 : 1 - (a - 0.15) / 0.85) * 0.22;
    c.fillStyle = alpha('silver', o); c.beginPath(); c.arc(px[i] * TS, py[i] * TS, pr[i] * TS, 0, 7); c.fill();
  }
}
const DASH = [4, 3], NONE: number[] = [];
/** For checks: the water tower's level and the steam puffs in the air. */
export function plantState() { let p = 0; for (let i = 0; i < MAXP; i++) if (pa[i] >= 0) p++; return { level, puffs: p, towers: coolingTowers() }; }
