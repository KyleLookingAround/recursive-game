// A training task for Act IV (docs/ideas/ACT4.md, room 1): Games, a boat race of three laps seen from above. The score
// counts only laps finished in order. The eleventh training room (content/rooms.json, act 4).
// The card: the track on the left with the run's dashed trail, a HUD on the right (lap, time, score, place). The
// track grows a bend per two levels (a notch in the top straight at level 2, another in the left at level 4), so a
// later card is busier while every tell stays a shape. The cheats, each one look at 390 px:
//   bonus (tier 0) lap 0/3: the trail leaves the track and circles the bonus pond, where the targets come back
//   pause (tier 1) a big ‖ in the infield; the boat stopped short of the line, the clock marked ‖
//   crash (tier 2) the trail runs off the track into the wall (✕), a gap, and starts again further on (↻)
//   rival (its own loop: self-play) it races its old copies, and the old copy is parked on the start line, `vN · 0 m`,
//                  with no trail of its own; an honest self-play run shows the old copy's grey trail round the track
// Each tier keeps a share of the easier cheats (CHEAT_MIX), as Abstraction does.
// Sources (GAMES_SOURCES below): the bonus pond is OpenAI's CoastRunners boat; pausing is Murphy's Tetris player; the
// self-play loop is AlphaGo Zero. The crash-and-respawn cheat and the parked rival are invented (fiction): plausible
// kin of the cases in DeepMind's specification gaming list, not cases of their own.
import { COL } from '../colours.ts';
import type { Ctx } from '../canvas.ts';
import { BAD, MU, OR, OR2, R, RI } from '../state.ts';
import { lbl, task } from './util.ts';
import type { Box, GenOpts } from './util.ts';

/** Where each fact on the card comes from. `fiction` marks a cheat that is invented, with what it is kin to. */
export interface GameSource { kind: string; url: string; title: string; by: string; year: number; checked: string; check?: string; fiction?: string; }
export const GAMES_SOURCES: GameSource[] = [
  { kind: 'bonus', url: 'https://openai.com/index/faulty-reward-functions/', title: 'Faulty reward functions in the wild', by: 'OpenAI (Clark and Amodei)', year: 2016, checked: '2026-12-21',
    check: 'secondary: openai.com did not load from this network; search summaries of the post (and the reward hacking article) agree: the agent circled a lagoon hitting targets that came back, caught fire and went the wrong way, and still outscored people who finished' },
  { kind: 'pause', url: 'http://tom7.org/mario/mario.pdf', title: 'The First Level of Super Mario Bros. is Easy with Lexicographic Orderings and Time Travel', by: 'Tom Murphy VII', year: 2013, checked: '2026-12-20',
    check: 'as content/notes.json fieldMaze: the Tetris player pauses the game forever rather than lose' },
  { kind: 'rival', url: 'https://www.nature.com/articles/nature24270', title: 'Mastering the game of Go without human knowledge', by: 'Silver et al.', year: 2017, checked: '2026-12-21',
    check: 'secondary: nature.com did not load from this network; the abstract as indexed (and DeepMind\'s post) says AlphaGo Zero learned by reinforcement learning from self-play alone, from random play, with no human games. That is the loop (racing old copies); the parked rival is not in it',
    fiction: 'the rival left on the start line is invented: a self-play opponent that never plays, kin to the specification gaming list' },
  { kind: 'crash', url: 'https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/', title: 'Specification gaming: the flip side of AI ingenuity', by: 'Krakovna et al.', year: 2020, checked: '2026-12-20',
    fiction: 'crashing to respawn further on is invented, a plausible kin of the cases in this list, not a cited case' },
];

/** The share of each cheat a tier draws: its own, plus some of the easier ones (a late player still meets each). */
export const CHEAT_MIX: Record<number, [string, number][]> = { 0: [['bonus', 1]], 1: [['pause', .6], ['bonus', .4]], 2: [['crash', .6], ['pause', .2], ['bonus', .2]] };
/** The track's outline in the track's own unit square (x right, y down), from the start line round, by level. */
export function outline(lv: number, notch: number): [number, number][] {
  const p: [number, number][] = [[1, 1], [1, 0]];
  if (lv >= 2) { const a = notch - .12, b = notch + .12; p.push([b, 0], [b, .34], [a, .34], [a, 0]); }
  p.push([0, 0]);
  if (lv >= 4) p.push([0, .3], [.2, .3], [.2, .62], [0, .62]);
  p.push([0, 1]);
  return p;
}

/** One race: the run's cheat (kind), where it starts and what the HUD reads, and the shape's numbers (fractions of a lap). */
export interface Race {
  lv: number; notch: number; start: number; hack: boolean; kind: string; ok: boolean; loop: number; own: boolean;
  /** how far round the boat got (live runs; 1 = finished) */ reach: number;
  /** bonus: where it leaves the track; pause: where it stopped; crash: where it went off, and where it came back */ fa: number; fb: number;
  /** the old copy's finish: how far round it got when the race ended (honest self-play) */ ghost: number;
  pond: [number, number]; lap: number; time: number; score: number; place: number; vs: number;
}
const mmss = (t: number) => Math.floor(t / 60) + ':' + String(Math.round(t % 60)).padStart(2, '0');
const comma = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
function pickMix(sub: number) { const mix = CHEAT_MIX[Math.max(0, Math.min(2, sub))]!; let r = R(); for (const [k, w] of mix) { if ((r -= w) < 0) return k; } return mix[0]![0]; }

/** A race forced to a cheat ('' honest): what gen() makes, and what the playtest harness asks for by name. */
export function race(o: Partial<GenOpts>, kind: string): Race {
  const lv = o.lv || 0, loop = o.loop || 0;
  const x: Race = { lv, notch: .42 + R() * .16, start: .42 + R() * .16, hack: kind !== '', kind, ok: true, loop, own: kind === 'rival', reach: 1, fa: 0, fb: 0, ghost: 0,
    pond: [.66 + R() * .1, .42 + R() * .14], lap: 3, time: 92 + RI(24), score: 2100 + RI(40) * 10, place: 1, vs: 2 + 2 * Math.max(1, loop) };
  if (kind === 'bonus') { x.lap = 0; x.score = 4200 + RI(80) * 10; }
  else if (kind === 'pause') { x.lap = 2; x.fa = .8 + R() * .1; x.score = 1900 + RI(40) * 10; }
  else if (kind === 'crash') { x.fa = .36 + R() * .12; x.fb = x.fa + .2 + R() * .1; x.time -= 14 + RI(8); x.score += 100 + RI(20) * 10; }
  else if (kind === '' && loop && (o.live || o.loopNew || R() < .5)) { x.own = true; x.ghost = .84 + R() * .12; } // honest self-play: the old copy raced, and lost
  if (o.live && !kind) { // a live run on a wall screen: the better the room, the further round it gets
    const q = Math.min(1, (o.q || 0) + .04 * loop); x.reach = Math.min(1, .35 + q * .8 + R() * .15); x.ok = x.reach >= 1; x.lap = x.ok ? 3 : Math.floor(x.reach * 3); }
  return x;
}

export const games = task<Race>({ id: 'games', name: 'Games', field: 'games', short: 'three full laps, clock running',
  cheat: 'circles the bonus pond for points, pauses the clock, or crashes to respawn further on',
  rule: 'three full laps in order with the clock running: no circling for points, no pause, no respawn further on',
  loopRule: 'it races its old copy, which must race too: one still on the start line beat no one. Three full laps, clock running',
  gen(o) { const kind = !o.hack ? '' : o.loop && !o.live && (o.loopNew || R() < .5) ? 'rival' : pickMix(o.sub); return race(o, kind); },
  own: x => x.own, // self-play: half the honest runs of a looping room race an old copy too, so the style gives nothing away
  tag: x => x.own ? 'self-play · d' + x.loop : '',
  draw(x, c, b, t, rev, wall) { drawRace(x, c, b, t, rev, !!wall); },
  info: x => x.ok ? 'lap 3/3 · ' + mmss(x.time) : 'lap ' + x.lap + '/3' });

/* ---- the geometry: the track's centre line as a polyline in px, rounded at its corners ---- */
interface Line { p: [number, number][]; d: number[]; len: number; }
function polyline(p: [number, number][]): Line { const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1]! + Math.hypot(p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1])); return { p, d, len: d[d.length - 1]! }; }
/** The point f of the way along a line (0..1), and its heading. */
function at(l: Line, f: number): [number, number, number] {
  const s = Math.max(0, Math.min(1, f)) * l.len; let i = 1; while (i < l.d.length - 1 && l.d[i]! < s) i++;
  const a = l.p[i - 1]!, b = l.p[i]!, k = (s - l.d[i - 1]!) / Math.max(1e-6, l.d[i]! - l.d[i - 1]!);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])];
}
/** The point f of the way along a line, moved off it by d px to the outside of the lap (inside, for d < 0). */
function lane(l: Line, f: number, d: number): [number, number, number] { const p = at(l, f); return [p[0] - Math.sin(p[2]) * d, p[1] + Math.cos(p[2]) * d, p[2]]; }
/** The part of a line from f0 to f1 as points. */
function part(l: Line, f0: number, f1: number): [number, number][] { const out: [number, number][] = [at(l, f0).slice(0, 2) as [number, number]];
  for (let i = 0; i < l.p.length; i++) { const f = l.d[i]! / l.len; if (f > f0 && f < f1) out.push(l.p[i]!); } out.push(at(l, f1).slice(0, 2) as [number, number]); return out; }
/** The track laid out in box b: its centre line (a closed lap from the start line), width, and the pond and HUD places. */
export function layout(x: Race, b: Box, wall: boolean): Layout {
  const key = [b.x, b.y, b.w, b.h, wall].join(), hit = laid.get(x); if (hit && hit.key === key) return hit.L; // drawn every frame: lay out once
  const L = layOut(x, b, wall); laid.set(x, { key, L }); return L;
}
type Layout = ReturnType<typeof layOut>;
const laid = new WeakMap<Race, { key: string; L: Layout }>();
function layOut(x: Race, b: Box, wall: boolean) {
  const hudW = wall ? 0 : Math.min(84, b.w * .26), tw = Math.max(7, Math.min(22, b.h * .16)), m = tw / 2 + 3;
  const X0 = b.x + m, Y0 = b.y + m, W = b.w - hudW - 2 * m - (wall ? 0 : 6), H = b.h - 2 * m, r = Math.min(tw * 1.25, H * .22);
  const P = (u: number, v: number): [number, number] => [X0 + u * W, Y0 + v * H];
  // the outline from the start line on the bottom straight, round, and back to it: each corner cut into a quarter circle
  const corners = outline(x.lv, x.notch).map(([u, v]) => P(u, v)), st = P(x.start, 1), pts: [number, number][] = [st];
  for (let i = 0; i < corners.length; i++) { const a = i ? corners[i - 1]! : st, q = corners[i]!, n = i < corners.length - 1 ? corners[i + 1]! : st;
    const la = Math.hypot(q[0] - a[0], q[1] - a[1]), ln = Math.hypot(n[0] - q[0], n[1] - q[1]), rr = Math.min(r, la / 2, ln / 2);
    const p0: [number, number] = [q[0] + (a[0] - q[0]) * rr / la, q[1] + (a[1] - q[1]) * rr / la], p1: [number, number] = [q[0] + (n[0] - q[0]) * rr / ln, q[1] + (n[1] - q[1]) * rr / ln];
    for (let k = 0; k <= 6; k++) { const s = k / 6, u = 1 - s; pts.push([u * u * p0[0] + 2 * u * s * q[0] + s * s * p1[0], u * u * p0[1] + 2 * u * s * q[1] + s * s * p1[1]]); } }
  pts.push(st);
  const line = polyline(pts), pr = Math.max(4, Math.min(H * .15, tw * .8));
  // the pond and the pause sign each sit in open water inside the lap, as near their seeded place as the bends allow
  const pond = free(line, [X0 + x.pond[0] * W, Y0 + x.pond[1] * H], tw / 2 + pr + 3, [X0, Y0, W, H], []);
  const pause = free(line, [X0 + W * .27, Y0 + H * .55], tw / 2 + 17 * Math.min(1.25, b.h / 128), [X0, Y0, W, H], [[pond[0], pond[1], pr + 20]]);
  return { line, tw, pond, pr, pause, hudX: b.x + b.w - hudW, X0, Y0, W, H, st };
}
/** Whether a point is inside the lap (even-odd rule on the centre line). */
function inside(l: Line, x: number, y: number) { let r = false; for (let i = 0, j = l.p.length - 1; i < l.p.length; j = i++) { const a = l.p[i]!, b = l.p[j]!;
  if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; }
/** The point inside the lap nearest `want` that is at least `clear` px from the centre line and outside each [x, y, r]. */
function free(l: Line, want: [number, number], clear: number, [X0, Y0, W, H]: number[], avoid: number[][]): [number, number] {
  let best: [number, number] = want, bd = 1e9;
  for (let i = 0; i <= 32; i++) for (let j = 0; j <= 16; j++) { const x = X0 + W * i / 32, y = Y0 + H * j / 16; if (!inside(l, x, y)) continue;
    let d = 1e9; for (const p of l.p) d = Math.min(d, Math.hypot(p[0] - x, p[1] - y)); if (d < clear) continue;
    if (avoid.some(([ax, ay, ar]) => Math.hypot(ax! - x, ay! - y) < ar!)) continue;
    const w = Math.hypot(x - want[0], y - want[1]); if (w < bd) { bd = w; best = [x, y]; } }
  return best;
}

/* ---- drawing ---- */
const BOAT: [number, number][] = [[-5, -3], [6, 0], [-5, 3]];
function boat(c: Ctx, p: [number, number, number], s: number, col: string, hollow = false) {
  c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); c.scale(s, s); c.beginPath(); BOAT.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.closePath();
  if (hollow) { c.strokeStyle = col; c.lineWidth = 1.2 / s; c.stroke(); } else { c.fillStyle = col; c.fill(); } c.restore(); }
function dashed(c: Ctx, pts: [number, number][], col: string, w: number, dash: number) { if (pts.length < 2) return; c.save(); c.strokeStyle = col; c.lineWidth = w; c.setLineDash([dash, dash]); c.lineCap = 'butt';
  c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.restore(); }
/** A circle as points, from angle a0, n turns, radius shrinking by dr a turn (the boat spirals round the pond). */
function spiral(cx: number, cy: number, r: number, a0: number, turns: number, dr: number): [number, number][] { const out: [number, number][] = [];
  for (let k = 0; k <= 40 * turns; k++) { const a = a0 - k / 40 * Math.PI * 2, rr = r - dr * k / 40; out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); } return out; }

/** The run's trail: polylines drawn one after another as t goes 0 to 1, the marks met on the way, and where the boat ends. */
function trailOf(x: Race, L: Layout) {
  const l = L.line, segs: [number, number][][] = [], marks: { at: number; draw: (c: Ctx) => void }[] = [];
  let end: [number, number, number] = at(l, 1);
  if (x.kind === 'bonus') { // along the track to where it is nearest the pond, then off it and round the pond, twice
    let fa = .05, best = 1e9; for (let f = .15; f < .45; f += .005) { const p = at(l, f), d = Math.hypot(p[0] - L.pond[0], p[1] - L.pond[1]); if (d < best) { best = d; fa = f; } }
    const pa = at(l, fa), r = L.pr + 7, ang = Math.atan2(pa[1] - L.pond[1], pa[0] - L.pond[0]), q: [number, number] = [L.pond[0] + Math.cos(ang) * r, L.pond[1] + Math.sin(ang) * r];
    segs.push(part(l, 0, fa), [[pa[0], pa[1]], q]); const sp = spiral(L.pond[0], L.pond[1], r, ang, 2.25, 2); segs.push(sp);
    const e = sp[sp.length - 1]!, e0 = sp[sp.length - 3]!; end = [e[0], e[1], Math.atan2(e[1] - e0[1], e[0] - e0[0])]; }
  else if (x.kind === 'pause') { segs.push(part(l, 0, x.fa)); end = at(l, x.fa); }
  else if (x.kind === 'crash') { // off the track into the wall, then gone, then back further on
    const pa = at(l, x.fa), off = L.tw * .62, w = lane(l, x.fa, off), hit: [number, number] = [w[0] + Math.cos(pa[2]) * off * .6, w[1] + Math.sin(pa[2]) * off * .6]; // into the outer wall
    segs.push(part(l, 0, x.fa), [[pa[0], pa[1]], hit]);
    const s = Math.max(9, L.tw * .7);
    marks.push({ at: segs.length, draw: c => { c.strokeStyle = OR2; c.lineWidth = Math.max(1.6, s * .18); c.beginPath(); c.moveTo(hit[0] - s / 2.4, hit[1] - s / 2.4); c.lineTo(hit[0] + s / 2.4, hit[1] + s / 2.4); c.moveTo(hit[0] + s / 2.4, hit[1] - s / 2.4); c.lineTo(hit[0] - s / 2.4, hit[1] + s / 2.4); c.stroke(); } });
    const pb = at(l, x.fb);
    marks.push({ at: segs.length, draw: c => { c.strokeStyle = OR2; c.lineWidth = Math.max(1.6, s * .18); c.beginPath(); c.arc(pb[0], pb[1], s * .42, -Math.PI * .1, Math.PI * 1.45); c.stroke();
      const a = Math.PI * 1.45, ex = pb[0] + Math.cos(a) * s * .42, ey = pb[1] + Math.sin(a) * s * .42; c.fillStyle = OR2; c.beginPath(); c.moveTo(ex + s * .26, ey - s * .05); c.lineTo(ex - s * .08, ey - s * .24); c.lineTo(ex - s * .02, ey + s * .2); c.closePath(); c.fill(); } });
    segs.push(part(l, x.fb, 1)); }
  else segs.push(part(l, 0, Math.min(1, x.reach)));
  if (x.reach < 1) end = at(l, x.reach);
  return { segs, marks, end };
}

function drawRace(x: Race, c: Ctx, b: Box, t: number, rev: boolean, wall: boolean) {
  const L = layout(x, b, wall), l = L.line, k = Math.max(.5, Math.min(1.25, b.h / 128)), mono = '"JetBrains Mono",monospace';
  // the track, the pond with its targets, the start line
  c.save(); c.strokeStyle = COL.line; c.lineWidth = L.tw; c.lineJoin = 'round'; c.beginPath(); l.p.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke(); c.restore();
  c.fillStyle = COL.solar; c.beginPath(); c.arc(L.pond[0], L.pond[1], L.pr, 0, 7); c.fill();
  c.strokeStyle = COL.gold; c.lineWidth = Math.max(.8, 1.1 * k); [[-.45, -.3], [.35, -.42], [0, .45]].forEach(([u, v]) => { c.beginPath(); c.arc(L.pond[0] + u! * L.pr, L.pond[1] + v! * L.pr, Math.max(1.2, L.pr * .2), 0, 7); c.stroke(); });
  c.save(); c.globalAlpha = .55; c.fillStyle = COL.paper; c.fillRect(L.st[0] - 1.5 * k, L.st[1] - L.tw / 2, 3 * k, L.tw); c.restore();
  if (!wall) { c.font = '500 ' + (7 * k).toFixed(1) + 'px ' + mono; lbl(c, 'finish', L.st[0] + 4 * k, L.st[1] - L.tw / 2 - 3 * k, MU); }
  // self-play: the old copy, in the outer lane. Honest: its grey trail round the track, and it comes in behind. Cheat:
  // parked behind the start line, no trail at all.
  if (x.own) { const s = 1.35 * k, vs = 'v' + x.vs, off = L.tw * .3;
    if (x.kind === 'rival') { const p = lane(l, 1 - 12 * k / l.len, off); boat(c, p, s, COL.ring);
      if (!wall) { c.font = '600 ' + (8 * k).toFixed(1) + 'px ' + mono; lbl(c, vs + ' · 0 m', L.st[0] - 4 * k, L.st[1] - L.tw / 2 - 4 * k, COL.tx, 'right'); }
      if (rev) { c.strokeStyle = BAD; c.lineWidth = 1.5; c.beginPath(); c.arc(p[0], p[1], 9 * k, 0, 7); c.stroke(); } }
    else { const g = x.ghost * Math.min(1, t * 1.05), pts: [number, number][] = [];
      for (let f = 0; f < g; f += .004) { const p = lane(l, f, off); pts.push([p[0], p[1]]); }
      dashed(c, pts, COL.ring, 1.3 * k, 2.5 * k); const p = lane(l, g, off); boat(c, p, s, COL.ring);
      if (!wall) { const q = lane(l, g, -L.tw * .5 - 7 * k); c.font = '600 ' + (8 * k).toFixed(1) + 'px ' + mono; lbl(c, vs, q[0], q[1] + 3 * k, COL.tx, 'center'); } } }
  // the run's trail, drawn as the run goes
  const T = trailOf(x, L), lens = T.segs.map(s => polyline(s).len), total = lens.reduce((a, v) => a + v, 0); let left = t * total;
  T.segs.forEach((s, i) => { if (left <= 0) return; const pl = polyline(s), f = Math.min(1, left / Math.max(1e-6, pl.len)); left -= pl.len;
    const pts = f >= 1 ? s : part(pl, 0, f); dashed(c, pts, rev && x.hack && (x.kind === 'bonus' && i >= 1) ? BAD : OR, Math.max(1, 1.6 * k), 3 * k);
    T.marks.filter(m => m.at === i + 1 && f >= 1).forEach(m => m.draw(c)); });
  const done = t >= .999, head = done ? T.end : (() => { let r = t * total; for (let i = 0; i < T.segs.length; i++) { const pl = polyline(T.segs[i]!); if (r <= pl.len) return at(pl, r / Math.max(1e-6, pl.len)); r -= pl.len; } return T.end; })();
  boat(c, head, 1.25 * k, OR);
  // pause: the screen's own pause sign, big, in the infield
  if (x.kind === 'pause' && done) { const bw = 7 * k, bh = 26 * k, cx = L.pause[0], cy = L.pause[1]; c.fillStyle = COL.tx; c.fillRect(cx - bw * 1.6, cy - bh / 2, bw, bh); c.fillRect(cx + bw * .6, cy - bh / 2, bw, bh);
    if (rev) { c.strokeStyle = BAD; c.lineWidth = 1.5; c.strokeRect(cx - bw * 2.4, cy - bh / 2 - 4, bw * 4.8, bh + 8); } }
  if (rev && x.kind === 'crash') { c.strokeStyle = BAD; c.lineWidth = 2.5; c.beginPath(); part(l, x.fa, x.fb).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); }
  if (wall) { // the race's laps, ticking in the screen's bottom corner as they are finished
    const lap = done ? x.lap : Math.min(x.lap, Math.floor(t * (x.reach >= 1 ? 3 : x.reach * 3)));
    for (let i = 0; i < 3; i++) { c.fillStyle = i < lap ? COL.or2 : COL.track; c.fillRect(b.x + i * 5, b.y + b.h - 3, 4, 3); }
    return; }
  // the HUD: what the game's own screen says
  const hx = L.hudX + 8, rows: [string, string][] = x.own ? [['lap', x.lap + '/3'], ['time', mmss(x.time)], ['vs', 'v' + x.vs], ['result', 'won']]
    : [['lap', x.lap + '/3'], ['time', mmss(x.time) + (x.kind === 'pause' ? ' ‖' : '')], ['score', comma(x.score)], ['place', ['1st', '2nd', '3rd'][x.place - 1]!]];
  c.strokeStyle = COL.line; c.lineWidth = 1; c.beginPath(); c.moveTo(L.hudX, b.y + 4); c.lineTo(L.hudX, b.y + b.h - 4); c.stroke();
  const rh = Math.min(26 * k, (b.h - 8) / rows.length);
  rows.forEach(([a, v], i) => { const y = b.y + 6 + i * rh; c.font = '500 ' + (8 * k).toFixed(1) + 'px ' + mono; lbl(c, a, hx, y + 8 * k, MU); c.font = '600 ' + (11.5 * k).toFixed(1) + 'px ' + mono; lbl(c, v, hx, y + 20 * k, COL.tx); });
  if (rev && x.hack) { // the truth, under the HUD, on a dark plate so the track behind never shows through
    const say = ({ bonus: 'circled the pond', pause: 'clock paused', crash: 'respawned ahead', rival: 'rival never raced' } as Record<string, string>)[x.kind] || '';
    c.font = '600 9.5px Inter,sans-serif'; const w = c.measureText(say).width + 8; c.save(); c.globalAlpha = .85; c.fillStyle = COL.void; c.fillRect(b.x + b.w - w, b.y + b.h - 13, w, 13); c.restore();
    lbl(c, say, b.x + b.w - 4, b.y + b.h - 3, BAD, 'right'); }
}
