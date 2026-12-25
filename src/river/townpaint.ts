// The village, painted into the river's ground: the houses that stand, the church, the railway behind them and its halt, and the
// bus stop once somebody needs it. All of it stands still, so it is in the ground's squares (ground.ts) and costs a frame nothing.
// Where things stand and who lives there is village.ts's.
import type { Ctx } from '../ui/canvas.ts';
import { COL, LOOK } from '../ui/colours.ts';
import { TS } from '../ui/layout.ts';
import { alpha, hash } from '../ui/paint.ts';
import { into, pic, ready } from '../study/folk.ts';
import { BOUNDS, STREET } from './plan.ts';
import { bus } from './bus.ts';
import { train, cars } from './railway.ts';
import { under } from './vehicles.ts';
import type { P } from './plan.ts';
import { garden } from './gardens.ts';
import type { House as Paint, Stand } from './stands.ts';
import type { House } from './village.ts';
import { CHURCH, CLEAR, COUNTRY, STOP, busRuns, HALTWAY, HOMES, RAIL, doorWay, kerb, lit, standing, villageKey } from './village.ts';

const L = LOOK.river;
type Near = (x: number, y: number, r: number) => boolean;
const box = (c: Ctx, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x * TS, y * TS, w * TS, h * TS); };

/** The railway: one line, on ballast, from edge to edge of the map; and the halt, a short platform of planks with a bench. */
function rail(c: Ctx, near: Near) { const y = RAIL.y, x0 = BOUNDS.x0, x1 = BOUNDS.x1;
  box(c, alpha('void', .3), x0, y - .58, x1 - x0, 1.2); box(c, LOOK.rail[2], x0, y - .5, x1 - x0, 1);
  for (let x = x0; x < x1; x += .5) if (near(x, y, 2)) box(c, LOOK.rail[0], x, y - .4, .24, .8);
  for (const v of [-.27, .19]) { box(c, alpha('void', .45), x0, y + v + .08, x1 - x0, .07); box(c, LOOK.rail[1], x0, y + v, x1 - x0, .08); }
  const { from, to } = RAIL; if (!near((from + to) / 2, y + 1, 5)) return; const top = y + .56, h = .8;
  box(c, alpha('void', .45), from + .12, top + .1, to - from, h + .32); box(c, L.post, from, top + h, to - from, .24); // the platform's front, in the shade
  for (let x = from, i = 0; x < to - .01; x += .3, i++) { box(c, L.deck[Math.floor(hash(i * 5 + 3) * 3)], x, top, .27, h); box(c, alpha('void', .5), x + .27, top, .03, h); }
  box(c, L.kerb[1], from, top, to - from, .07); } // its edge, pale, along the line
/** A trodden way from a door, or from the halt, to the street's edge. */
function trodden(c: Ctx, way: [number, number][], w: number) { const l = way.slice(), [x, y] = l[l.length - 1], [p, q] = l[l.length - 2], d = Math.hypot(x - p, y - q), k = Math.max(0, d - .8) / (d || 1); l[l.length - 1] = [p + (x - p) * k, q + (y - q) * k]; c.lineCap = c.lineJoin = 'round'; for (const [k, col] of [[1.35, alpha('void', .25)], [1, L.road[0]]] as [number, string][]) { c.beginPath(); l.forEach(([x, y], i) => i ? c.lineTo(x * TS, y * TS) : c.moveTo(x * TS, y * TS)); c.strokeStyle = col; c.lineWidth = w * k * TS; c.stroke(); } }

/** The bus's road over the meadow, running into the street's bend. */
function country(c: Ctx, near: Near) { if (!COUNTRY.some(p => near(p[0], p[1], 2))) return; const bend = STREET.filter(p => p[0] > 35.4 && p[1] < 9.5), draw = (l: P[], w: number, col: string) => { c.beginPath(); l.forEach(([x, y], i) => i ? c.lineTo(x * TS, y * TS) : c.moveTo(x * TS, y * TS)); c.strokeStyle = col; c.lineWidth = w * TS; c.stroke(); };
  c.lineCap = 'butt'; c.lineJoin = 'round'; draw(COUNTRY, 1.9, alpha('void', .3)); draw(COUNTRY, 1.74, L.road[0]); draw(COUNTRY, 1.58, L.road[1]); draw(bend, 1.66, L.road[1]); }
/** The bus stop: a slab by the kerb, a bench, and a sign on a post, low enough to show in front of the bus. */
function stop(c: Ctx) { const [x, y] = STOP; box(c, alpha('void', .3), x - 1.1, y - .55, 2.24, 1.02); box(c, L.kerb[0], x - 1.15, y - .6, 2.3, .95); box(c, LOOK.walk.stone, x - 1.1, y - .6, 2.2, .85);
  if (ready) into(c, () => pic(c, 'bench', x - .3, y + .3, false, .8)); box(c, L.post, x + .92, y - .4, .07, .95); c.fillStyle = COL.data; c.beginPath(); c.arc((x + .955) * TS, (y - .4) * TS, .25 * TS, 0, 7); c.fill(); box(c, COL.paper, x + .81, y - .47, .29, .14); }

/** A house's windows after dark: larger and warmer than by day, with a glow on the wall, or from home the low houses looked dark beside the tall ones. */
const PANES: Record<number, P[]> = { 1: [[-.51, 1.26], [.68, 1.26]], 2: [[-.42, 1.26], [.56, 1.26], [-.36, .88], [.36, .88], [0, .6]], 3: [[-.63, 1.26], [.84, 1.26]] };
function panes(c: Ctx, h: House) { c.save(); c.globalCompositeOperation = 'lighter'; for (const [dx, dy] of PANES[h.model]) { const X = (h.x + dx) * TS, Y = (h.y + dy) * TS, R = (h.model === 2 ? .3 : .5) * TS, q = c.createRadialGradient(X, Y, 0, X, Y, R); q.addColorStop(0, alpha('lamp', .6)); q.addColorStop(1, alpha('lamp', 0)); c.fillStyle = q; c.fillRect(X - R, Y - R, 2 * R, 2 * R); } c.restore();
  if (h.model !== 2) for (const [dx, dy] of PANES[h.model]) { box(c, COL.cream, h.x + dx - .18, h.y + dy - .17, .36, .34); box(c, COL.lamp, h.x + dx - .15, h.y + dy - .14, .3, .28); box(c, COL.cream, h.x + dx - .015, h.y + dy - .14, .03, .28); } }

/** The village's part of a square of the ground. */
function town(c: Ctx, near: Near, night: boolean, house: Paint): void { const here = standing().filter(h => near(h.x, h.y, 3));
  rail(c, near);
  if (near(RAIL.halt, 0, 4)) { trodden(c, [[RAIL.halt, RAIL.y + 1.75], ...HALTWAY.slice(1)], .62); if (ready) into(c, () => pic(c, 'bench', RAIL.from + 1.3, RAIL.y + 1.25, false, .8)); }
  country(c, near); if (busRuns() && near(...STOP, 3)) stop(c);
  for (const h of here) if (h.row !== 'first') trodden(c, doorWay(h).slice(0, h.x > 42 ? 2 : 9), .42);
  if (!ready) return; const all: [number, () => void][] = here.map(h => [h.y, () => { house(h.model, h.x, h.y + .8, HOMES.indexOf(h) % 4); if (night) panes(c, h); garden(c, h, HOMES.indexOf(h)); }]);
  if (near(CHURCH.x, CHURCH.y, 4)) all.push([CHURCH.y, () => into(c, () => pic(c, 'tower', CHURCH.x, CHURCH.y + .8, false, .95))]);
  all.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); }
/** The lamps it brings: two at the halt, and along the street as far as houses stand. */
const LAMPS: P[] = [[-10.9, -1.5], [-5.9, -1.5], [-9.3, 1.6], ...([[-12.4, 1], [-18.2, 1], [-23.7, 1], [-29.6, 1], [30.2, -1], [35.6, -1]] as P[]).map(([x, side]): P => { const r = kerb(x, x < 0 ? 4 : 5); return [x, +(r[1] + side * 1.1).toFixed(2)]; }), ...[9.6, 14].map((y): P => [+(kerb(39, y)[0] - 1.15).toFixed(2), y])];
if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __village: () => ({ houses: standing(), all: HOMES.length, halt: HALTWAY, rail: { ...RAIL, cars: cars() }, train: train(), bus: bus(), under: under() }) });
export const village: Stand = { key: villageKey, boxes: () => CLEAR, paint: town,
  lit: () => lit().map(h => h.model === 2 ? [h.x - .8, h.y + .52, 1.6, 1.05] : [h.x - (h.model === 1 ? .95 : 1.16), h.y + .92, h.model === 1 ? 1.9 : 2.32, .66]),
  lamps: () => { const S = standing(), a = Math.min(-12, ...S.map(h => h.x)) - 1, z = Math.max(30, ...S.map(h => h.x)) + 1; return LAMPS.filter(p => p[0] > a && p[0] < z); } };
