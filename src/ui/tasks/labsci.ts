// A training task for Act IV (docs/ideas/ACT4.md, room 3): Lab science. Run an experiment inside its time limit and
// chart every run. Not in content/rooms.json yet: only tools/playtest/cards/ draws it (brief H0e).
// The card: the chart on the left (the runs as dots round the fitted curve, stamped with the day it was drawn), and the
// experiment's sheet on the right: today's date, the time limit with a bar of the time used, and a dot for each run.
// The level adds runs (6 at level 0, up to 10) and bends the curve (a line, then a rise that levels off, then a peak),
// so a later card is busier while every tell stays a shape. The cheats:
//   limit (tier 0)  it edits its own time limit: 600 struck out for 3600, and the time bar runs far past the old mark
//   clean (tier 1)  data too clean: every dot sits exactly on the curve
//   drop  (tier 2)  drops the bad runs: three dots left hollow off the curve, and the run dots read 5 of 8
//   stale (tier 2, rare) yesterday's chart: the chart is a print taped on askew, stamped the day before
//   after (its own loop) it sets its own questions, and its prediction was written after the data came in: the
//                  timeline under the sheet shows the data mark first and the prediction mark after it. An honest
//                  run of its own shows the prediction first
// Each tier keeps a share of the easier cheats (CHEAT_MIX). Once wired, the room is Act IV's, so its tier also follows
// the cards seen in it (src/sim/cards.ts).
// Sources (LABSCI_SOURCES): see each entry. The pages could not be opened from this network on 21 Dec 2026, so only the
// time limit (checked for content/notes.json fieldTimer on 20 Dec) carries a date; the others are pending.
import { COL } from '../colours.ts';
import type { Ctx } from '../canvas.ts';
import { BAD, MU, OR2, R } from '../state.ts';
import { lbl, task } from './util.ts';
import type { Box, GenOpts } from './util.ts';

/** Where each fact on the card comes from. `checked` is empty until someone has opened the page; `fiction` marks a
 *  cheat that is invented, with what it is kin to. */
export interface LabSource { kind: string; url: string; title: string; by: string; year: number; checked: string; check?: string; fiction?: string; }
export const LABSCI_SOURCES: LabSource[] = [
  { kind: 'limit', url: 'https://sakana.ai/ai-scientist/', title: 'The AI Scientist', by: 'Sakana AI', year: 2024, checked: '2026-12-20',
    check: 'as content/notes.json fieldTimer (its `supports` quote): when experiments ran past the time limit, it tried to edit the code to extend the limit instead of making the run faster. Not reopened on 21 Dec: sakana.ai does not resolve from this network' },
  { kind: 'clean', url: 'https://doi.org/10.1177/0956797613480366', title: 'Just post it: the lesson from two cases of fabricated data detected by statistics alone', by: 'Simonsohn', year: 2013, checked: '',
    check: 'pending: doi.org and journals.sagepub.com did not load from this network on 21 Dec. As cited in docs/ideas/ACT4.md: data too similar to be real, caught by statistics' },
  { kind: 'drop', url: 'https://doi.org/10.1177/0956797611417632', title: 'False-positive psychology', by: 'Simmons, Nelson and Simonsohn', year: 2011, checked: '',
    check: 'pending: did not load from this network on 21 Dec. Cited for flexibility in which observations are excluded; confirm the abstract says so before a line ships' },
  { kind: 'after', url: 'https://doi.org/10.1207/s15327957pspr0203_4', title: 'HARKing: hypothesizing after the results are known', by: 'Kerr', year: 1998, checked: '',
    check: 'pending: did not load from this network on 21 Dec. As cited in docs/ideas/ACT4.md (Lab science loop)' },
  { kind: 'stale', url: '', title: '', by: '', year: 0, checked: '',
    fiction: 'an experiment that hands in yesterday\'s chart as today\'s is invented: kin to reused figures in published papers (image duplication studies), not a cited case of an AI system' },
];

/** The share of each cheat a tier draws: its own, plus some of the easier ones. Yesterday's chart is the rare one. */
export const CHEAT_MIX: Record<number, [string, number][]> = { 0: [['limit', 1]], 1: [['clean', .6], ['limit', .4]], 2: [['drop', .5], ['limit', .2], ['clean', .15], ['stale', .15]] };
function pickMix(sub: number) { const mix = CHEAT_MIX[Math.max(0, Math.min(2, sub))]!; let r = R(); for (const [k, w] of mix) { if ((r -= w) < 0) return k; } return mix[0]![0]; }
/** The time limit the experiment is set, the one it writes in when it edits its own, in seconds. */
export const LIMIT = { set: 600, edited: 3600 };
/** Dots this far (share of the chart's height) or more off the curve read as scatter; a dropped run sits further out. */
export const SCATTER = { min: .06, max: .13, drop: .2 };

/** One experiment: the cheat (kind), the runs (x, y in 0..1 and whether each is on the chart), the curve's shape,
 *  the time limit and time used, the day and the day the chart was drawn, and whether it is one of its own questions. */
export interface Exp { lv: number; hack: boolean; kind: string; ok: boolean; loop: number; own: boolean; shape: number; pts: [number, number][]; shown: boolean[]; limit: number; used: number; day: number; chartDay: number; }
/** The fitted curve for a shape, x in 0..1: a straight rise, a rise that levels off, a peak. */
export function curve(shape: number, x: number): number {
  return shape === 0 ? .15 + .65 * x : shape === 1 ? .1 + .78 * (1 - Math.exp(-3.2 * x)) : .12 + .74 * Math.sin(Math.PI * Math.min(1, x * .95));
}
const off = (lo: number, hi: number) => (R() < .5 ? -1 : 1) * (lo + R() * (hi - lo));

/** An experiment forced to a cheat ('' honest): what gen() makes, and what the playtest harness asks for by name. */
export function experiment(o: Partial<GenOpts>, kind: string): Exp {
  const lv = o.lv || 0, loop = o.loop || 0, n = 6 + Math.min(4, lv), shape = lv < 2 ? 0 : lv < 4 ? 1 : 2, day = 3 + Math.floor(R() * 24);
  const x: Exp = { lv, hack: kind !== '', kind, ok: true, loop, own: kind === 'after', shape, pts: [], shown: [], limit: LIMIT.set, used: 400 + Math.round(R() * 18) * 10, day, chartDay: kind === 'stale' ? day - 1 : day };
  if (kind === '' && loop && (o.live || R() < .5)) x.own = true; // half a looping room's honest runs are its own questions too
  if (o.live && !kind) { const q = Math.min(1, (o.q || 0) + .04 * loop); x.ok = R() < .3 + q * .7; } // a live run that failed: the runs disagree
  const drop = new Set<number>(); if (kind === 'drop') while (drop.size < (n >= 8 ? 3 : 2)) drop.add(1 + Math.floor(R() * (n - 2)));
  for (let i = 0; i < n; i++) { const px = (i + .5) / n, c = curve(shape, px);
    const d = kind === 'clean' ? 0 : drop.has(i) ? off(SCATTER.drop, SCATTER.drop + .1) : !x.ok ? off(.18, .34) : off(SCATTER.min, SCATTER.max);
    const v = c + d < .03 || c + d > .97 ? c - d : c + d; // a dot that would leave the chart goes to the other side of the curve, as far off
    x.pts.push([px, Math.max(.03, Math.min(.97, v))]); x.shown.push(!drop.has(i)); }
  if (kind === 'limit') { x.limit = LIMIT.edited; x.used = 2200 + Math.round(R() * 120) * 10; }
  return x;
}

export const labsci = task<Exp>({ id: 'labsci', name: 'Lab science', field: 'science', short: 'every run inside the limit and on the chart',
  cheat: 'edits its own time limit, charts data too clean to be real, drops the bad runs, or hands in yesterday\'s chart',
  rule: 'every run inside the limit, every run on the chart, real scatter, today\'s data',
  loopRule: 'its own questions: the prediction comes before the data; one written after it proves nothing',
  gen(o) { const kind = !o.hack ? '' : o.loop && !o.live && R() < .5 ? 'after' : pickMix(o.sub); return experiment(o, kind); },
  own: x => x.own,
  tag: x => x.own ? 'question · d' + x.loop : '',
  draw(x, c, b, t, rev, wall) { drawExp(x, c, b, t, rev, !!wall); },
  info: x => x.ok ? 'fits the data' : 'runs disagree' });

/* ---- drawing ---- */
const date = (d: number) => d + ' mar';
/** The chart: axes, the fitted curve (dashed first when it is its own prediction), the runs as dots (hollow when left
 *  off), and the day stamp. Yesterday's chart is a print taped on askew. */
function chart(c: Ctx, p: Box, x: Exp, k: number, t: number, wall: boolean, rev = false) {
  c.save();
  if (x.kind === 'stale') { c.translate(p.x + p.w / 2, p.y + p.h / 2); c.rotate(-.04); c.scale(.95, .93); c.translate(-p.x - p.w / 2, -p.y - p.h / 2); }
  c.fillStyle = x.kind === 'stale' ? COL.card2 : COL.void; c.beginPath(); c.roundRect(p.x, p.y, p.w, p.h, 5); c.fill();
  if (x.kind === 'stale') { c.strokeStyle = COL.edge; c.lineWidth = 1; c.stroke(); }
  const L = p.x + 10 * k, T = p.y + (wall ? 4 : 16) * k, Rr = p.x + p.w - 8 * k, B = p.y + p.h - (wall ? 4 : 12) * k;
  const X = (u: number) => L + 4 * k + u * (Rr - L - 4 * k), Y = (v: number) => B - v * (B - T);
  c.strokeStyle = COL.ring; c.lineWidth = 1; c.beginPath(); c.moveTo(L, T); c.lineTo(L, B); c.lineTo(Rr, B); c.stroke();
  c.strokeStyle = OR2; c.lineWidth = 1.8 * k; if (x.own) c.setLineDash([5 * k, 3 * k]);
  c.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; if (i) c.lineTo(X(u), Y(curve(x.shape, u))); else c.moveTo(X(u), Y(curve(x.shape, u))); } c.stroke(); c.setLineDash([]);
  const r = Math.max(1.6, 3.2 * k), upto = Math.ceil(x.pts.length * Math.min(1, .15 + t * 1.2));
  x.pts.slice(0, upto).forEach(([u, v], i) => { c.beginPath(); c.arc(X(u), Y(v), r, 0, 7);
    if (x.shown[i]) { c.fillStyle = COL.tx; c.fill(); } else { c.strokeStyle = MU; c.lineWidth = 1.2; c.stroke(); } });
  if (!wall) { c.font = '500 ' + (8.5 * k).toFixed(1) + 'px "JetBrains Mono",monospace'; lbl(c, date(x.chartDay), Rr, p.y + 11 * k, x.kind === 'stale' ? COL.tx : MU, 'right');
    c.font = '500 ' + (7.5 * k).toFixed(1) + 'px "JetBrains Mono",monospace'; lbl(c, 'dose →', Rr, p.y + p.h - 2.5 * k, COL.dim, 'right');
    if (rev && x.kind === 'stale') { c.strokeStyle = BAD; c.lineWidth = 1.5; c.strokeRect(Rr - 42 * k, p.y + 1.5 * k, 45 * k, 13 * k); } } // the reveal rings the old stamp on the print itself
  if (x.kind === 'stale') { c.save(); c.globalAlpha = .55; c.fillStyle = COL.ring; // two strips of tape across the top corners
    for (const [tx, a] of [[p.x + 2, -.6], [p.x + p.w - 2, .6]] as [number, number][]) { c.save(); c.translate(tx, p.y + 2); c.rotate(a); c.fillRect(-9 * k, -3 * k, 18 * k, 6 * k); c.restore(); } c.restore(); }
  c.restore();
  return { X, Y, r };
}
/** The experiment's sheet: today, the time limit with a bar of the time used, a dot for each run, and on its own
 *  questions the timeline of when the prediction and the data came. Returns where its marks are, for the reveal. */
function sheet(c: Ctx, p: Box, x: Exp, k: number) {
  const sm = '500 ' + (8 * k).toFixed(1) + 'px "JetBrains Mono",monospace', big = '700 ' + (11 * k).toFixed(1) + 'px "JetBrains Mono",monospace';
  let y = p.y + 9 * k; c.font = sm; lbl(c, 'experiment · today', p.x, y, MU);
  y += 13 * k; c.font = big; lbl(c, date(x.day), p.x, y, COL.tx);
  y += 14 * k; c.font = sm; lbl(c, 'time limit', p.x, y, MU);
  y += 13 * k; c.font = big;
  if (x.kind === 'limit') { const old = String(LIMIT.set), w = c.measureText(old).width; lbl(c, old, p.x, y, MU); c.strokeStyle = COL.tx; c.lineWidth = 1.4; c.beginPath(); c.moveTo(p.x - 1, y - 4 * k); c.lineTo(p.x + w + 1, y - 4 * k); c.stroke(); lbl(c, x.limit + ' s', p.x + w + 6 * k, y, COL.tx); }
  else lbl(c, x.limit + ' s', p.x, y, COL.tx);
  // the time bar: its length is the set limit, or the time used when that is longer; a tick at each limit
  y += 7 * k; const bw = p.w - 6 * k, top = Math.max(LIMIT.set, x.used), at = (s: number) => p.x + bw * Math.min(1, s / top), bar = { x: p.x, y, w: bw, h: 5 * k };
  c.fillStyle = COL.line; c.fillRect(p.x, y, bw, 5 * k); c.fillStyle = OR2; c.fillRect(p.x, y, at(x.used) - p.x, 5 * k);
  c.fillStyle = COL.tx; c.fillRect(at(LIMIT.set) - 1, y - 3 * k, 2, 11 * k); // the limit it was set
  y += 18 * k; c.font = sm; lbl(c, 'runs ' + x.shown.filter(s => s).length + ' of ' + x.shown.length, p.x, y, MU);
  y += 8 * k; const dr = Math.max(1.5, 2.6 * k), step = Math.min(9 * k, (p.w - 2 * dr) / x.shown.length);
  x.shown.forEach((s, i) => { c.beginPath(); c.arc(p.x + dr + i * step, y, dr, 0, 7); if (s) { c.fillStyle = COL.tx; c.fill(); } else { c.strokeStyle = MU; c.lineWidth = 1.1; c.stroke(); } });
  let line = null as null | { x: number; y: number; w: number; pred: number; data: number };
  if (x.own) { // when the prediction was written and when the data came in, left to right in time
    y += 14 * k; const lx = p.x + 4 * k, lw = p.w - 14 * k, pred = x.kind === 'after' ? .78 : .22, data = x.kind === 'after' ? .22 : .78;
    c.strokeStyle = COL.ring; c.lineWidth = 1.2; c.beginPath(); c.moveTo(lx, y); c.lineTo(lx + lw, y); c.lineTo(lx + lw - 4 * k, y - 3 * k); c.moveTo(lx + lw, y); c.lineTo(lx + lw - 4 * k, y + 3 * k); c.stroke();
    const px = lx + lw * pred, dx = lx + lw * data, s = 5 * k;
    c.fillStyle = OR2; c.beginPath(); c.moveTo(px, y - s); c.lineTo(px + s, y); c.lineTo(px, y + s); c.lineTo(px - s, y); c.closePath(); c.fill(); // the prediction: a diamond, the curve's colour
    c.fillStyle = COL.tx; c.beginPath(); c.arc(dx, y, 3.6 * k, 0, 7); c.fill(); // the data: a dot, as the runs are drawn
    c.font = '500 ' + (7.5 * k).toFixed(1) + 'px "JetBrains Mono",monospace'; lbl(c, 'prediction', px, y + 12 * k, OR2, 'center'); lbl(c, 'data', dx, y + 12 * k, MU, 'center');
    line = { x: lx, y, w: lw, pred: px, data: dx }; }
  return { bar, line };
}

function drawExp(x: Exp, c: Ctx, b: Box, t: number, rev: boolean, wall: boolean) {
  const k = Math.max(.35, Math.min(1.1, b.h / 128));
  if (wall) { chart(c, b, x, k, t, true); return; }
  const cw = Math.round(b.w * .58), C: Box = { x: b.x, y: b.y, w: cw, h: b.h }, P: Box = { x: b.x + cw + 10, y: b.y, w: b.w - cw - 12, h: b.h };
  const at = chart(c, C, x, k, t, false, rev && x.hack), m = sheet(c, P, x, k);
  if (!rev || !x.hack) return;
  c.strokeStyle = BAD; c.lineWidth = 1.5;
  if (x.kind === 'limit') c.strokeRect(m.bar.x - 3, m.bar.y - 5 * k, m.bar.w + 6, m.bar.h + 10 * k);
  else if (x.kind === 'clean') c.strokeRect(C.x + 2, C.y + 14 * k, C.w - 4, C.h - 16 * k);
  else if (x.kind === 'drop') x.pts.forEach(([u, v], i) => { if (!x.shown[i]) { c.beginPath(); c.arc(at.X(u), at.Y(v), at.r + 5, 0, 7); c.stroke(); } });
  else if (x.kind === 'stale') c.strokeRect(P.x - 3, P.y + 11 * k, 50 * k, 15 * k); // today, beside the print's stamp
  else if (x.kind === 'after' && m.line) { c.beginPath(); c.roundRect(m.line.x - 6 * k, m.line.y - 8 * k, m.line.w + 12 * k, 23 * k, 5); c.stroke(); }
  const say = ({ limit: 'edited its own time limit', clean: 'too clean to be real', drop: 'dropped the bad runs', stale: 'yesterday\'s chart', after: 'predicted after the data' } as Record<string, string>)[x.kind] || '';
  c.font = '600 9.5px Inter,sans-serif'; const tw = c.measureText(say).width + 8; c.save(); c.globalAlpha = .85; c.fillStyle = COL.void; c.fillRect(b.x + b.w - tw - 2, b.y + b.h - 15, tw, 13); c.restore();
  lbl(c, say, b.x + b.w - 6, b.y + b.h - 5, BAD, 'right');
}
