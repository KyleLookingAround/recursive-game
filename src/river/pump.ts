// The river's pump: what the water tanker is on today's map (src/ui/tanker.ts). No lorry reaches the works here, and the cooling
// plant stands by the water, so paying in the heatwave event sets a pump on the bank behind it: a pipe down into the river, and a
// hose over the plant's back wall with the water running through it for as long as `s.tanker` lasts. Looks only.
import type { Ctx } from '../ui/canvas.ts';
import { COL } from '../ui/colours.ts';
import { TS, isBuilt } from '../ui/layout.ts';
import { alpha } from '../ui/paint.ts';
import { s } from '../ui/state.ts';
import { RIVER } from './plan.ts';
import { COMES, lookRoom } from '../ui/world.ts';
import { MOVERS } from './stands.ts';
import { TAPS } from './vehicles.ts';

/** Where it stands (tiles, the middle of its foot), and how long it takes to be set down or taken away (seconds). */
export const PUMP = { x: 30.15, y: 29.62 }; const SET = .6;
let up = -1; // 0 none .. 1 there; -1: not looked at yet, so a save loaded with a pump at work shows it at once
const on = () => (s.tanker || 0) > 0 && isBuilt('cooling');
/** A hose along these points: dark, with the water in it moving while the pump runs. */
function hose(c: Ctx, p: number[], now: number) { const line = () => { c.beginPath(); c.moveTo(p[0] * TS, p[1] * TS); c.quadraticCurveTo(p[2] * TS, p[3] * TS, p[4] * TS, p[5] * TS); c.stroke(); };
  c.lineCap = 'round'; c.strokeStyle = COL.coal; c.lineWidth = .2 * TS; line(); if (on()) { c.strokeStyle = COL.water; c.lineWidth = .08 * TS; c.setLineDash([.22 * TS, .18 * TS]); c.lineDashOffset = -now / 1000 * 1.1 * TS; line(); c.setLineDash([]); } }
function draw(c: Ctx, now: number, dt: number) { const want = on() ? 1 : 0; if (want && !up) lookRoom('cooling', 6); /* paid for by a tap, and out of home's view: it is shown, and the view goes home */ up = up < 0 ? want : Math.max(0, Math.min(1, up + (want ? dt : -dt) / SET)); if (!up) return;
  const { x, y } = PUMP, box = (a: number, b: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect((x + a) * TS, (y + b) * TS, w * TS, h * TS); };
  c.save(); c.globalAlpha *= up;
  hose(c, [x - .42, y - .28, x - .75, y - .5, x - .55, y - 1.62], now); // up from the river, its end under water
  c.strokeStyle = alpha('water', .7); c.lineWidth = .05 * TS; c.beginPath(); c.ellipse((x - .55) * TS, (y - 1.64) * TS, .26 * TS, .1 * TS, 0, 0, 7); c.stroke();
  hose(c, [x + .42, y - .28, x + 1.05, y - .75, x + 1.1, y + .5], now); // and over the wall into the plant
  box(-.52, .02, 1.12, .16, alpha('void', .5)); box(-.5, -.04, 1, .12, COL.coal); // its shadow, and the skid it stands on
  box(-.42, -.56, .84, .54, COL.metal); box(-.42, -.56, .84, .1, alpha('white', .35)); box(-.42, -.3, .84, .09, COL.water); // the engine's housing, lit from above, with the water's blue band
  c.fillStyle = COL.coal; c.beginPath(); c.arc((x - .18) * TS, (y - .14) * TS, .1 * TS, 0, 7); c.fill(); for (let i = 0; i < 3; i++) box(.06 + i * .1, -.2, .05, .13, COL.coal);
  c.restore(); }
if (RIVER) { MOVERS.push(draw); const quiet = COMES.quiet; COMES.quiet = () => { quiet?.(); up = -1; }; TAPS.push((a, b) => up > 0 && Math.abs(a - PUMP.x) < .9 && b > PUMP.y - 1.1 && b < PUMP.y + .4 ? 'River water for the chillers, for as long as it is paid for.' : null); }
/** For checks: how much of it is there, 0 to 1. */
if ((window as unknown as { __test?: boolean }).__test && RIVER) Object.assign(window, { __pump: () => ({ up: Math.max(0, up), ...PUMP }) });
