// Rooms that have passed their exam, on the map (docs/ideas/ROOM-LOOPS.md; src/sim/exam.ts). A pass shows in the room that
// passed (the founder, docs/founder/CUTS.md, 24 Dec 2026): nothing is built on the lawn for it. Two things a pass makes are
// drawn here because they run through other rooms: Sorting's conveyor along the hallways and the kernels' glow on the
// server room's racks. Three passes that make checking better (Arithmetic, Code repair, Protein folding) each light a lamp
// on one panel in the grading office, and Drawing's finished pictures stand in its hallway. Mazes' is a job (exam.ts).
// When a room passes while the player watches, its envelope opens on its last cards (letterNow(), drawn by exam.ts); then
// a spark leaves the room's wall screen and the room is marked passed (about 2.4 s); then it is calm. Loaded saves show
// what has passed, without the show.
import { GRAD_K, NS, ROOM_DEFS } from '../sim/logic.ts';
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
import { pop } from './people.ts';
import { wayParts } from './walks.ts';
import { mon } from './rooms.ts';
import type { State } from '../sim/logic.ts';
import { s } from './state.ts';

/** Where the two things that run through other rooms are drawn (tiles): the rest of the passes show in their own rooms. */
export const GPLOT: { pipeline: Plot; kernels: Plot } = {
  pipeline: { x: 11.6, y: 13.2, w: 13, h: 7.4 }, // Sorting: the conveyor, along the hallways from the library to every room
  kernels: LAY.servers,                          // GPU kernels: the server room's racks
};
/** Where room k's pass is shown: its own room, or what its pass runs through (none for a room with no exam, nor for Mazes, whose job stands nowhere). */
const plotOf = (k: number): Plot | null => { const g = ROOM_DEFS[k].grad; return !g || g.kind === 'grades' ? null : g.kind === 'pipeline' || g.kind === 'kernels' ? GPLOT[g.kind] : LAY[siteId(k)]; };
export const gradPlot = plotOf;
/** The room that graduates into this kind, if it is built into the room list and its thing stands. */
const K = GRAD_K, up = (kind: GradKind) => K[kind] >= 0 && !!shown[K[kind]];
const ARC = 1.2, BUILD = 1.2; // seconds: the spark's flight, then the build
/** Seconds after a show before the next may start: its toast's time, so two shows never overlap (founder brief 5 of
 *  21 Dec, 12:11: two at once means neither is seen). Rooms that graduate together wait their turn, lowest first. */
export const SHOW_GAP = 5.2;

/* ---- which rooms have graduated, and the show when one does ---- */
const shown = new Uint8Array(NS); // 1 once the thing stands on its plot
const fx = new Float32Array(NS).fill(-1); // seconds into the show, or -1
/** 1 for a room that graduated while the lab was open, until the player has seen what it built (world.ts clears it). */
export const freshGrad = new Uint8Array(NS);
let seenS: State | null = null, hold = 0; // hold: seconds until the next show may start
/** Seconds the envelope of a room's exam is up before what the room built goes up. */
export const LETTER = 3;
let letter: { k: number; at: number } | null = null;
export const letterNow = () => letter;
/** Follow s.grad: a room that graduates while the lab is open gets the show, one at a time; a loaded save just stands. */
export function stepGrad(dt: number) {
  const g = s.grad || []; drawn.fill(0);
  if (seenS !== s) { seenS = s; hold = 0; letter = null; for (let k = 0; k < NS; k++) { shown[k] = g[k] ? 1 : 0; fx[k] = -1; freshGrad[k] = 0; } return; }
  hold = Math.max(0, hold - dt);
  let busy = false;
  for (let k = 0; k < NS; k++) {
    if (!g[k]) { shown[k] = 0; fx[k] = -1; freshGrad[k] = 0; continue; }
    if (!plotOf(k)) { shown[k] = 1; continue; } // nothing goes up for it (Mazes: its scene is exam.ts's)
    if (fx[k] >= 0) {
      busy = true; const was = fx[k]; fx[k] += dt;
      if (was < ARC && fx[k] >= ARC) shown[k] = 1;
      if (fx[k] >= ARC + BUILD) { fx[k] = -1; busy = false; hold = SHOW_GAP; freshGrad[k] = 1; const p = plotOf(k)!; pop(p.x + p.w / 2, p.y + Math.min(p.h, 2) / 2, 'passed', COL.or2); for (const m of s.marks?.[k] || []) delete m.run; /* its cards have been shown */ toast(ROOM_DEFS[k].grad!.say, false, SHOW_GAP * 1000); }
    }
  }
  if (busy || hold > 0) return;
  if (letter) { if ((letter.at += dt) >= LETTER) { fx[letter.k] = 0; mon[letter.k].flash = 2; letter = null; } return; }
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
/** The room whose show is playing, or -1: the auto camera brings its plot into the free window for it (world.ts). */
export function gradShowing() { for (let k = 0; k < NS; k++) if (fx[k] >= 0) return k; return -1; }
/** Seconds a show takes, the spark's flight and the build. */
export const SHOW_TIME = ARC + BUILD;
/** How built the thing is (0..1): 1 when calm, rising under the scan line during the show. */
function built(k: number) { return !shown[k] ? 0 : fx[k] < 0 ? 1 : Math.min(1, (fx[k] - ARC) / BUILD); }

/** Draw room k's thing revealed to `b` (0..1): clipped to the part the scan line has passed, which it marks. */
const drawn = new Uint8Array(NS); // drawn this frame (for checks)
function reveal(c: Ctx, k: number, b: number, draw: () => void) {
  drawn[k] = 1;
  if (b >= 1) { draw(); return; }
  const p = plotOf(k)!, X = p.x * TS - 6, Y = p.y * TS - 6, W = p.w * TS + 12, H = p.h * TS + 12, y = Y + H * (1 - b);
  c.save(); c.beginPath(); c.rect(X - 200, y, W + 400, H + 400); c.clip(); draw(); c.restore();
  c.fillStyle = alpha('or', .8 * (1 - b * .5)); c.fillRect(X, y - 1.5, W, 3);
}

/* ---- the things ---- */
let beltPhase = 0;
const DASH_BELT = [2.2, 7], NONE: number[] = [];
/** Sorting's conveyor on the corridor floors, from the data archive's door to every row of rooms; data rides it only while it flows. */
export function drawConveyor(c: Ctx, G: Derived, dt: number) {
  const k = K.pipeline, b = k >= 0 ? built(k) : 0; if (!b) return;
  reveal(c, k, b, () => {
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
  for (let i = 0; i < n; i++) { c.strokeStyle = alpha('or', .45 + .25 * Math.sin(now / 500 + i * .7)); c.lineWidth = 1.2; c.strokeRect(rackX(i) - 1.5, rackY(i) - 1.5, 14, 19); }
}
/** The things inside the building, drawn over the rooms: the kernels' glow. A pass that shows in its own room is the room's to draw (its opened envelopes, exam.ts). */
export function drawGradRooms(c: Ctx, now: number) {
  for (let k = 0; k < NS; k++) if (shown[k] && k !== K.pipeline && k !== K.kernels && plotOf(k)) drawn[k] = 1;
  if (up('kernels') && s.rooms.servers) reveal(c, K.kernels, built(K.kernels), () => drawKernels(c, now));
}
/** The show: a spark leaves the room's wall screen, leaving a fading trail (to the belt or the racks, for the two passes that run through other rooms). */
export function drawGradFx(c: Ctx) {
  for (let k = 0; k < NS; k++) { if (fx[k] < 0 || fx[k] > ARC + .4) continue;
    const r = LAY[siteId(k)], p = plotOf(k)!, ax = (r.x + r.w / 2) * TS, ay = (r.y + 1.1) * TS, bx = (p.x + p.w / 2) * TS, by = (p.y + Math.min(p.h, 2) / 2) * TS;
    const mx = (ax + bx) / 2, my = Math.min(ay, by) - Math.max(30, Math.hypot(bx - ax, by - ay) * .25), t = Math.min(1, fx[k] / ARC), fade = fx[k] > ARC ? 1 - (fx[k] - ARC) / .4 : 1;
    const at = (u: number, o: number[]) => { const v = 1 - u; o[0] = v * v * ax + 2 * v * u * mx + u * u * bx; o[1] = v * v * ay + 2 * v * u * my + u * u * by; return o; };
    const o = [0, 0]; c.lineWidth = 2; c.strokeStyle = alpha('or', .55 * fade); c.beginPath();
    for (let i = 0; i <= 24; i++) { const u = Math.max(0, t - .35) + (t - Math.max(0, t - .35)) * i / 24; at(u, o); i ? c.lineTo(o[0], o[1]) : c.moveTo(o[0], o[1]); } c.stroke();
    if (fx[k] <= ARC) { at(t, o); c.fillStyle = COL.or2; c.beginPath(); c.arc(o[0], o[1], 3.2, 0, 7); c.fill(); c.fillStyle = alpha('or', .25); c.beginPath(); c.arc(o[0], o[1], 7, 0, 7); c.fill(); } }
}
/** For checks: which things stand, which show is running, and each plot (tiles). */
export function gradState() { return { hold, shown: Array.from(shown), fx: Array.from(fx), fresh: Array.from(freshGrad), drawn: Array.from(drawn), plots: ROOM_DEFS.map((r, k) => { const p = plotOf(k); return p ? [p.x, p.y, p.w, p.h] : null; }) }; }
