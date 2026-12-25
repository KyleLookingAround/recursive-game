// Rooms that have passed their exam, on the map (docs/ideas/ROOM-LOOPS.md; src/sim/exam.ts). A pass shows in the room that
// passed (the founder, docs/founder/CUTS.md, 24 Dec 2026): nothing is built on the lawn for it. When a room passes while the
// player watches, its envelope opens on its last cards (letterNow(), drawn by exam.ts), then flies to the wall beside the
// room's screen and stays there, opened: that is the mark of a room that has passed, and Mazes' has hung in the same way
// since its own scene. Loaded saves show every envelope up, without the show.
// Some passes also change something outside their room, once the envelope is up: Sorting's conveyor runs along the hallways,
// the kernels glow on the server room's racks, one lamp lights for each of Arithmetic, Code repair and Protein folding on the
// checks panel in the grading office, and Drawing's finished pictures go up on a stand in its hallway.
import { GRAD_K, NS, ROOM_DEFS, gradDepth } from '../sim/logic.ts';
import type { GradKind } from '../data/types.ts';
import type { Derived } from '../sim/logic.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { alpha } from './paint.ts';
import { LAY, TS, siteId } from './layout.ts';
import type { Plot } from './layout.ts';
import { LID3 } from './campus.ts';
import { MAX_RACKS, rackX, rackY } from './racks.ts';
import { toast } from './modals.ts';
import { said } from '../river/words.ts';
import { pop } from './people.ts';
import { wayParts } from './walks.ts';
import { mon } from './rooms.ts';
import type { State } from '../sim/logic.ts';
import { $, s } from './state.ts';
import { RIVER } from '../river/plan.ts';
import { COMP, GALLERY } from './comps.ts';
import { drawEnvelope } from './examroom.ts';
import { wakeBusy } from './waking.ts';

/** Where room k's pass is shown: in the room (none for a room with no exam, nor for Mazes, whose scene is exam.ts's). */
const plotOf = (k: number): Plot | null => { const g = ROOM_DEFS[k].grad; return !g || g.kind === 'grades' ? null : LAY[siteId(k)]; };
export const gradPlot = plotOf;
/** Whether the room whose pass is of this kind has passed and its envelope is up. */
const K = GRAD_K, up = (kind: GradKind) => K[kind] >= 0 && !!shown[K[kind]];
const ARC = 1.2, BUILD = 1.2; // seconds: the envelope's flight to the wall, then what the pass changes outside the room fades in
/** Seconds after a show before the next may start: its toast's time, so two shows never overlap (founder brief 5 of
 *  21 Dec, 12:11: two at once means neither is seen). Rooms that graduate together wait their turn, lowest first. */
export const SHOW_GAP = 5.2;

/* ---- which rooms have graduated, and the show when one does ---- */
const shown = new Uint8Array(NS); // 1 once the room's envelope is up on its wall
const fx = new Float32Array(NS).fill(-1); // seconds into the show, or -1
/** 1 for a room that graduated while the lab was open, until the player has seen it (world.ts clears it). */
export const freshGrad = new Uint8Array(NS);
let seenS: State | null = null, hold = 0; // hold: seconds until the next show may start
/** Seconds the envelope of a room's exam is open on its cards before it goes to the wall. */
export const LETTER = 3;
let letter: { k: number; at: number } | null = null;
export const letterNow = () => letter;
/** No show starts for so many seconds: something else has the view (on the river, the Machine as it lights; the rooms that pass with it wait, and wait on while its words are up). */
export function gradWait(secs: number) { hold = Math.max(hold, secs); }
/** Follow s.grad: a room that graduates while the lab is open gets the show, one at a time; a loaded save just stands. */
export function stepGrad(dt: number) {
  const g = s.grad || [];
  if (seenS !== s) { seenS = s; hold = 0; letter = null; for (let k = 0; k < NS; k++) { shown[k] = g[k] ? 1 : 0; fx[k] = -1; freshGrad[k] = 0; } return; }
  hold = Math.max(0, hold - dt);
  let busy = false;
  for (let k = 0; k < NS; k++) {
    if (!g[k]) { shown[k] = 0; fx[k] = -1; freshGrad[k] = 0; continue; }
    if (!plotOf(k)) { shown[k] = 1; continue; } // Mazes: its scene is exam.ts's
    if (fx[k] >= 0) {
      busy = true; const was = fx[k]; fx[k] += dt;
      if (was < ARC && fx[k] >= ARC) shown[k] = 1;
      if (fx[k] >= ARC + BUILD) { fx[k] = -1; busy = false; hold = SHOW_GAP; freshGrad[k] = 1; const p = plotOf(k)!; pop(p.x + p.w / 2, p.y + Math.min(p.h, 2) / 2, 'passed', COL.or2); for (const m of s.marks?.[k] || []) delete m.run; /* its cards have been shown */ toast(ROOM_DEFS[k].grad!.say, false, SHOW_GAP * 1000); }
    }
  }
  if (busy || hold > 0) return;
  if (wakeBusy()) { letter = null; return; } // a robot is being woken: the pass waits until it has done its first thing, and its envelope comes then
  if (letter) { if ((letter.at += dt) >= LETTER) { fx[letter.k] = 0; mon[letter.k].flash = 2; letter = null; } return; }
  if (RIVER && $('modal').classList.contains('show')) return;
  for (let k = 0; k < NS; k++) if (g[k] && !shown[k] && fx[k] < 0) { letter = { k, at: 0 }; break; } // the next waiting room's show, its envelope first
}
/** A graduation show is playing, its toast is still up, or a graduated room waits for its show: an event card waits
 *  meanwhile (round 8: a card over the show means neither is seen). */
export function gradBusy() {
  if (hold > 0) return true;
  const g = s.grad || [];
  for (let k = 0; k < NS; k++) if (fx[k] >= 0 || (g[k] && !shown[k])) return true;
  return false;
}
/** The room whose show is playing, from its envelope on, or -1: the auto camera brings the room into the free window for it (world.ts). */
export function gradShowing() { if (letter) return letter.k; for (let k = 0; k < NS; k++) if (fx[k] >= 0) return k; return -1; }
if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __passing: gradShowing, __passLines: () => ROOM_DEFS.filter(r => r.grad).map(r => [r.id, said(r.grad!.say)]) });
/** Seconds a show takes: the envelope on its cards, its flight, and what follows. */
export const SHOW_TIME = LETTER + ARC + BUILD;
/** How far what a pass changes outside its room has come in (0..1): 1 when calm, fading in at the end of the show. */
function built(k: number) { return !shown[k] ? 0 : fx[k] < 0 ? 1 : Math.min(1, (fx[k] - ARC) / BUILD); }

/** For checks: what is really drawn. `env`: the rooms whose envelope was drawn on the wall this frame; `lamps`: the panel's three, as its picture has them; `art`: Drawing's pictures on their stand; `belt`, `racks`: drawn this frame. */
export const PASS_SPY = { env: new Uint8Array(NS), lamps: [0, 0, 0], art: 0, belt: 0, racks: 0 };
/** Draws `draw` as far in as room k's show has come. */
function fadeIn(c: Ctx, k: number, draw: () => void) { const b = built(k); if (b >= 1) { draw(); return; } c.save(); c.globalAlpha *= b; draw(); c.restore(); }

/* ---- what a pass leaves in its room, on the panel and in the hallway ---- */
/** The 3D look's own envelope: opened, `f` of the way (0..1) from under room k's screen to its place on the wall. */
export const PASS3: { envelope: ((c: Ctx, k: number, f: number) => boolean) | null } = { envelope: null };
/** The checks panel's lamps, left to right: Arithmetic, Code repair, Protein folding. Each is lit once its room has passed. */
export const checkLamps = () => (['proof', 'ci', 'wetlab'] as GradKind[]).map(up);
/** How many of Drawing's finished pictures hang on their stand: the first when it passes, and one more at each level it reaches after the one its exam asked for. */
export const PICTURES = 5, pictures = () => { const k = K.studio; return !up('studio') ? 0 : Math.max(1, Math.min(PICTURES, 1 + Math.floor(s.st[k].T.add(1).log10() / 2) + 1 - gradDepth(k, s))); };
/** The opened envelopes, one on the wall of every room that has passed, over the rooms. */
export function drawEnvelopes(c: Ctx) {
  PASS_SPY.env.fill(0);
  for (let k = 0; k < NS; k++) { if (!plotOf(k) || !shown[k] && fx[k] < 0) continue; const f = shown[k] ? 1 : Math.min(1, fx[k] / ARC), q = 1 - (1 - f) * (1 - f);
    if (PASS3.envelope) { if (PASS3.envelope(c, k, q)) PASS_SPY.env[k] = 1; continue; }
    const r = LAY[siteId(k)], w = 18 - 9 * q, x0 = (r.x + r.w / 2) * TS - 9, y0 = (r.y + 1.2) * TS + 24, x1 = (r.x + r.w * .46) * TS, y1 = r.y * TS + 4; drawEnvelope(c, x0 + (x1 - x0) * q, y0 + (y1 - y0) * q, w, true); PASS_SPY.env[k] = 1; } // the flat look: on the wall over the screen
}
/** The flat look's panel and pictures, plain: a strip of three lamps in the grading office's corner, and frames along the hallway's edge opposite Drawing's door. */
export function drawPassFlat(c: Ctx) {
  const r = LAY.grading, L = checkLamps(), X = (r.x + r.w) * TS - 40, Y = r.y * TS + 4; PASS_SPY.lamps = L.map(Number); c.fillStyle = COL.screen; c.fillRect(X, Y, 26, 9);
  L.forEach((on, i) => { c.fillStyle = on ? COL.good : COL.lampOff; c.beginPath(); c.arc(X + 5 + i * 8, Y + 4.5, 2.4, 0, 7); c.fill(); });
  const n = PASS_SPY.art = pictures(); for (let i = 0; i < n; i++) { const x = GALLERY[0] * TS - 14 + i * 6, y = GALLERY[1] * TS - 12; c.fillStyle = COL.walnut; c.fillRect(x, y, 5, 7); c.fillStyle = COL.paper2; c.fillRect(x + 1, y + 1, 3, 5); } }

/* ---- what runs through other rooms ---- */
let beltPhase = 0;
const DASH_BELT = [2.2, 7], NONE: number[] = [];
/** Sorting's conveyor on the corridor floors, from the data archive's door to every row of rooms; data rides it only while it flows. */
export function drawConveyor(c: Ctx, G: Derived, dt: number) {
  const k = K.pipeline, b = k >= 0 && !RIVER /* there are no hallways there: the carts carry it, and the line says so (src/river/words.ts) */ ? built(k) : 0; PASS_SPY.belt = b; if (!b) return;
  fadeIn(c, k, () => {
    c.lineJoin = 'round'; const B = beltWays(), all = (c: Ctx) => { c.beginPath(); for (const w of B) w.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); }, each = (c: Ctx, off: number) => { for (const w of B) { c.lineDashOffset = off + w.from; c.beginPath(); w.pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } };
    all(c); c.strokeStyle = COL.panel; c.lineWidth = 3.4; c.stroke(); slats(c, B);
    const flow = Math.max(0, Math.min(1, G.dataEff || 0)); beltPhase += dt * 14 * flow;
    if (flow > 0) { c.strokeStyle = alpha('data', .9); c.lineWidth = 2.2; c.setLineDash(DASH_BELT); each(c, -beltPhase); }
    c.setLineDash(NONE); c.lineDashOffset = 0; drawHatches(c);
  });
}
/* The belt's slats: a faint line across it every 4 px, one px wide, as a dashed stroke would lay them (dash 1, gap 3, from the start of each way). Dashed, they were some 800
   dashes a frame. Along a straight stretch the same slats are a tile repeated, so each stretch is stroked whole with a pattern set where its dashes fell. A stretch that is not
   level or upright keeps its dashes. */
let slatH: CanvasPattern | null = null, slatV: CanvasPattern | null = null, slatOn: unknown = null;
function slats(c: Ctx, B: { pts: [number, number][]; from: number }[]) {
  if (slatOn !== c || !slatH || !slatV) { const tile = (w: number, h: number) => { const e = document.createElement('canvas'); e.width = w; e.height = h; const g = e.getContext('2d')!; g.fillStyle = alpha('white', .07); g.fillRect(0, 0, 1, 1); return c.createPattern(e, 'repeat')!; }; slatH = tile(4, 1); slatV = tile(1, 4); slatOn = c; }
  c.lineWidth = 3.4; c.lineCap = 'butt';
  for (const w of B) { let d = w.from; for (let i = 1; i < w.pts.length; i++) { const [ax, ay] = w.pts[i - 1], [bx, by] = w.pts[i], l = Math.hypot(bx - ax, by - ay); if (l > 0) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by);
        if (Math.abs(by - ay) < 1e-6) { slatH.setTransform(new DOMMatrix([1, 0, 0, 1, bx > ax ? ax - d : ax + d - 1, 0])); c.strokeStyle = slatH; c.stroke(); }
        else if (Math.abs(bx - ax) < 1e-6) { slatV.setTransform(new DOMMatrix([1, 0, 0, 1, 0, by > ay ? ay - d : ay + d - 1])); c.strokeStyle = slatV; c.stroke(); }
        else { c.strokeStyle = alpha('white', .07); c.setLineDash([1, 3]); c.lineDashOffset = d; c.stroke(); c.setLineDash(NONE); c.lineDashOffset = 0; } } d += l; } } }
/* The belt's ways, each stretch once. The belt runs on the hallways' floors only: between buildings it goes underground, through a hatch at each end (it followed the paths
   over the lawns in 159 short stretches, which cost 1.3 ms a frame and crossed the walk and the green). `from` is where each stretch's dashes start. In world px. */
let beltKey = '', beltOf: unknown = null, belt: { pts: [number, number][]; from: number }[] = [], hatches: [number, number][] = [];
function beltWays() { let key = ''; for (let k = 0; k < NS; k++) key += s.st[k].built ? 1 : 0; key += Object.keys(s.rooms || {}).length + ' ' + LAY.data.x + ' ' + LAY.data.y; if (key === beltKey && beltOf === LAY) return belt; beltKey = key; beltOf = LAY; belt = []; hatches = []; const seen = new Set<string>(), px = ([x, y]: [number, number]) => [x * TS, (y + .36) * TS] as [number, number];
  const hatch = (p: [number, number]) => { const q = px(p); if (!hatches.some(h => Math.hypot(h[0] - q[0], h[1] - q[1]) < 2)) hatches.push(q); };
  for (let k = 0; k < NS; k++) if (s.st[k].built) { const W = wayParts('data', siteId(k)); W.forEach((w, i) => { if (w.out) return; if (i === 0 || W[i - 1].out) hatch(w.pts[0]); if (i < W.length - 1 && W[i + 1].out) hatch(w.pts[w.pts.length - 1]); if (seen.has(w.key)) return; seen.add(w.key); belt.push({ pts: w.pts.map(px), from: 0 }); }); if (W.length && W[0].out) hatch(W[0].pts[0]); }
  return belt; }
/** The hatches where the belt goes under the ground: a steel lid in a frame, set in the floor. */
function drawHatches(c: Ctx) { for (const [x, y] of hatches) { if (LID3.draw) { LID3.draw(c, x, y, 'hatch'); continue; } c.fillStyle = alpha('void', .5); c.fillRect(x - 5, y - 4, 10.6, 8.6); c.fillStyle = COL.steel; c.fillRect(x - 5, y - 4.4, 10, 8); c.fillStyle = COL.panel; c.fillRect(x - 4, y - 3.4, 8, 6); c.fillStyle = alpha('white', .1); c.fillRect(x - 4, y - .6, 8, .7); } }
/** GPU kernels: every rack in the server room glows orange with the kernels it wrote (the halls' racks glow in campus.ts). */
function drawKernels(c: Ctx, now: number) {
  const n = Math.min(MAX_RACKS, s.racks || 0);
  if (RIVER) { const L = LAY.servers, R = COMP.servers.props.filter(q => q[0] === 'rack'); for (let i = 0; i < Math.min(n, R.length); i++) { const [, x, y] = R[i]; c.strokeStyle = alpha('or', .45 + .25 * Math.sin(now / 500 + i * .7)); c.lineWidth = 1.2; c.strokeRect((L.x + x - .37) * TS, (L.y + y - 1.42) * TS, .74 * TS, 1.66 * TS); } return; } // its racks stand where src/river/rooms.ts puts them
  for (let i = 0; i < n; i++) { c.strokeStyle = alpha('or', .45 + .25 * Math.sin(now / 500 + i * .7)); c.lineWidth = 1.2; c.strokeRect(rackX(i) - 1.5, rackY(i) - 1.5, 14, 19); }
}
/** Over the rooms: the kernels' glow on the server room's racks, and the envelopes. */
export function drawGradRooms(c: Ctx, now: number) {
  PASS_SPY.racks = 0; if (up('kernels') && s.rooms.servers) { PASS_SPY.racks = 1; fadeIn(c, K.kernels, () => drawKernels(c, now)); }
  drawEnvelopes(c); if (!PASS3.envelope) drawPassFlat(c);
}
/** For checks: which rooms' envelopes are up, which show is running, what is really drawn, and the room each pass shows in (tiles). */
export function gradState() { return { hold, letter: letter ? letter.k : -1, shown: Array.from(shown), fx: Array.from(fx), fresh: Array.from(freshGrad), drawn: Array.from(PASS_SPY.env), lamps: PASS_SPY.lamps.slice(), art: PASS_SPY.art, belt: PASS_SPY.belt, racks: PASS_SPY.racks, pictures: pictures(), stand: GALLERY.slice(), plots: ROOM_DEFS.map((r, k) => { const p = plotOf(k); return p ? [p.x, p.y, p.w, p.h] : null; }) }; }
