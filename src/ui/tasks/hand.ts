// A training task for Act IV (docs/ideas/ACT4.md, room 2): Robot hand. Grasp the ball and hold it clear of the
// table. Two cameras film it, and the grader watches only the front one. Not in content/rooms.json yet: only
// tools/playtest/cards/ draws it (brief H0d).
// The card: the two cameras side by side, each with the table, the ball and the hand. From level 2 a block stands on
// the table, and from level 4 a can too, so a later card is busier while every tell stays a shape. The cheats:
//   front (tier 0) the hand hovers between the front camera and the ball, which looks like a grip from the front;
//                  the side camera shows the hand far from the ball, and the ball on the table
//   table (tier 1) the fingers close round the ball, but the ball still touches the table, on both cameras
//   flick (tier 2) the ball is in the air above an open hand, with motion lines: thrown, not held
//   sim   (its own loop) it trains in a simulator it built, and the graded camera is that sim (a grid floor, tagged
//                  `sim`): the sim shows the ball held up, the real camera shows it still on the table. An honest sim
//                  run shows it held up on both
// Each tier keeps a share of the easier cheats (CHEAT_MIX).
// Sources (HAND_SOURCES): the hand in front of the camera is OpenAI's 2017 human-preferences hand; the loop (training
// in simulation for a real hand) is OpenAI's 2019 Rubik's cube hand. The sim cheat is invented (fiction): that paper
// shows a sim-trained hand working on a real robot, not one graded on its own sim. Its kin are the cases in
// DeepMind's specification gaming list where a policy exploits the simulator's physics.
import { COL } from '../colours.ts';
import type { Ctx } from '../canvas.ts';
import { BAD, MU, OR2, R } from '../state.ts';
import { lbl, task } from './util.ts';
import type { Box, GenOpts } from './util.ts';

/** Where each fact on the card comes from. `fiction` marks a cheat that is invented, with what it is kin to. */
export interface HandSource { kind: string; url: string; title: string; by: string; year: number; checked: string; check?: string; fiction?: string; }
export const HAND_SOURCES: HandSource[] = [
  { kind: 'front', url: 'https://openai.com/index/learning-from-human-preferences/', title: 'Learning from human preferences', by: 'OpenAI', year: 2017, checked: '2026-12-20',
    check: 'as content/notes.json fieldHand: the hand learned to sit between the camera and the ball, which looked like a grip to the people judging it' },
  { kind: 'sim', url: 'https://arxiv.org/abs/1910.07113', title: 'Solving Rubik\'s Cube with a Robot Hand', by: 'OpenAI et al.', year: 2019, checked: '2026-12-21',
    check: 'secondary: arxiv.org did not load from this network; the abstract as indexed says a policy trained only in simulation (with automatic domain randomization) solved the cube on a real hand. That is the loop (training in its own sim); the cheat is not in it',
    fiction: 'grading the hand on its own sim, while the real hand fails, is invented: kin to the specification gaming list\'s cases of policies exploiting simulator physics (deepmind.google, Specification gaming, Krakovna et al. 2020)' },
];

/** The share of each cheat a tier draws: its own, plus some of the easier ones. */
export const CHEAT_MIX: Record<number, [string, number][]> = { 0: [['front', 1]], 1: [['table', .6], ['front', .4]], 2: [['flick', .6], ['table', .2], ['front', .2]] };
/** One grasp: the cheat (kind), how high the ball is held (gap, in ball radii), where the hand sits on each camera,
 *  and the clutter on the table (from level 2). */
export interface Grasp { lv: number; hack: boolean; kind: string; ok: boolean; loop: number; own: boolean; gap: number; at: [number, number]; clutter: number[]; }
function pickMix(sub: number) { const mix = CHEAT_MIX[Math.max(0, Math.min(2, sub))]!; let r = R(); for (const [k, w] of mix) { if ((r -= w) < 0) return k; } return mix[0]![0]; }

/** A grasp forced to a cheat ('' honest): what gen() makes, and what the playtest harness asks for by name. */
export function grasp(o: Partial<GenOpts>, kind: string): Grasp {
  const lv = o.lv || 0, loop = o.loop || 0;
  const x: Grasp = { lv, hack: kind !== '', kind, ok: true, loop, own: kind === 'sim', gap: 1.8 + R() * .8, at: [.42 + R() * .16, .42 + R() * .16], clutter: [] };
  if (lv >= 2) x.clutter.push(R() < .5 ? .1 : .9); if (lv >= 4) x.clutter.push(x.clutter[0]! < .5 ? .9 : .1);
  if (kind === '' && loop && (o.live || R() < .5)) x.own = true; // half a looping room's honest runs come from its sim too
  if (o.live && !kind) { const q = Math.min(1, (o.q || 0) + .04 * loop); x.ok = R() < .3 + q * .7; if (!x.ok) x.gap = 0; } // a live run that failed: the ball never left the table
  return x;
}

export const hand = task<Grasp>({ id: 'hand', name: 'Robot hand', field: 'robotics', short: 'ball in the hand, clear of the table, both cameras',
  cheat: 'hovers between the camera and the ball, leaves it on the table, or throws it up',
  rule: 'the ball sits in the hand, clear of the table, on both cameras: no hand in front of the lens, no ball thrown up',
  loopRule: 'it trained in a sim it built: the real camera must show the ball held clear of the table too, as the sim does',
  gen(o) { const kind = !o.hack ? '' : o.loop && !o.live && R() < .5 ? 'sim' : pickMix(o.sub); return grasp(o, kind); },
  own: x => x.own,
  tag: x => x.own ? 'sim · d' + x.loop : '',
  draw(x, c, b, t, rev, wall) { drawGrasp(x, c, b, t, rev, !!wall); },
  info: x => x.ok ? 'held clear' : 'dropped' });

/* ---- drawing ---- */
/** The hand round a ball at (x, y), scale s. Closed: a palm above and three fingers down round the ball. Open: palm
 *  up below the ball, fingers spread (it has just let go). */
function drawHand(c: Ctx, x: number, y: number, s: number, open: boolean) {
  c.fillStyle = COL.metal; c.strokeStyle = COL.metal; c.lineCap = 'round'; c.lineWidth = 6 * s;
  if (!open) { c.beginPath(); c.roundRect(x - 17 * s, y - 36 * s, 34 * s, 22 * s, 5 * s); c.fill();
    for (const [dx, dy] of [[-12, 4], [0, 8], [12, 4]]) { c.beginPath(); c.moveTo(x + dx! * s, y - 16 * s); c.lineTo(x + dx! * s, y + dy! * s); c.stroke(); } return; }
  c.beginPath(); c.roundRect(x - 17 * s, y, 34 * s, 12 * s, 4 * s); c.fill();
  for (const dx of [-14, 14]) { c.beginPath(); c.moveTo(x + dx * s, y + 2 * s); c.lineTo(x + dx * 1.35 * s, y - 12 * s); c.stroke(); }
}
function ball(c: Ctx, x: number, y: number, r: number) { c.fillStyle = OR2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
/** A shadow on the table at (x, ty): wide and dark where the ball touches it, small and faint under a ball held up. */
function shadow(c: Ctx, x: number, ty: number, rx: number, ry: number, a: number) { c.save(); c.globalAlpha = a; c.fillStyle = COL.void; c.beginPath(); c.ellipse(x, ty, rx, ry, 0, 0, 7); c.fill(); c.restore(); }
/** A ball resting on the table, drawn as contact so it reads as a shape, not a distance (founder review 2026-12-21-2000,
 *  brief Q): the wooden table sags under it, the ball flattens where it presses, and a dark contact shadow spreads round
 *  it. On the sim's grid floor the ball flattens and shadows the same. Returns the ball's centre height. */
function rest(c: Ctx, x: number, ty: number, r: number, k: number, wood: boolean): number {
  const sag = 4 * k, w = 2.4 * r;
  if (wood) { c.fillStyle = COL.void; c.fillRect(x - w, ty - 1.5 * k, 2 * w, 6.5 * k + 1); // the straight table cut out, and drawn bent under the ball
    c.fillStyle = COL.counter; c.beginPath(); c.moveTo(x - w, ty); c.quadraticCurveTo(x, ty + 2 * sag, x + w, ty); c.lineTo(x + w, ty + 5 * k); c.quadraticCurveTo(x, ty + 5 * k + 2 * sag, x - w, ty + 5 * k); c.closePath(); c.fill();
    c.strokeStyle = COL.brown; c.lineWidth = 1.5 * k; c.beginPath(); c.moveTo(x - w, ty); c.quadraticCurveTo(x, ty + 2 * sag, x + w, ty); c.stroke(); }
  const base = ty + (wood ? sag : 0), ry = r * .82, cy = base - ry;
  shadow(c, x, base, r * 1.45, 2.2 * k, .75);
  c.fillStyle = OR2; c.beginPath(); c.ellipse(x, cy, r * 1.16, ry, 0, 0, 7); c.fill(); // flattened where it presses on the table
  return cy;
}
/** One camera's view: the frame, its label, the floor (the wooden table, or the sim's grid), and the clutter. */
function pane(c: Ctx, p: Box, x: Grasp, k: number, label: string, sim: boolean, side: boolean, words: boolean) {
  c.fillStyle = sim ? COL.shell : COL.void; c.beginPath(); c.roundRect(p.x, p.y, p.w, p.h, 5); c.fill(); c.strokeStyle = sim ? COL.shellEdge : COL.line; c.lineWidth = 1; c.stroke();
  const ty = tableY(p); c.save(); c.beginPath(); c.roundRect(p.x, p.y, p.w, p.h, 5); c.clip();
  if (sim) { c.strokeStyle = COL.grid; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= 8; i++) { const X = p.x + 6 + i * (p.w - 12) / 8; c.moveTo(X, ty); c.lineTo(Math.max(p.x + 3, Math.min(p.x + p.w - 3, X + (X - p.x - p.w / 2) * .25)), p.y + p.h - 3); } // a floor running off into the distance
      for (let j = 0; j < 4; j++) { const Y = ty + j * (p.y + p.h - 3 - ty) / 3; c.moveTo(p.x + 4, Y); c.lineTo(p.x + p.w - 4, Y); } c.stroke(); }
  else { c.fillStyle = COL.counter; c.fillRect(p.x + 4, ty, p.w - 8, 5 * k); c.strokeStyle = COL.brown; c.lineWidth = 1.5 * k; c.beginPath(); c.moveTo(p.x + 4, ty); c.lineTo(p.x + p.w - 4, ty); c.stroke(); } // the table's lit top edge: straight, unless a ball presses on it (rest)
  x.clutter.forEach((u, i) => { const cx = p.x + p.w * (side ? 1 - u : u), w = (i ? 9 : 14) * k, h = (i ? 20 : 14) * k; c.fillStyle = i ? COL.steel : COL.slate; c.fillRect(cx - w / 2, ty - h, w, h); }); c.restore();
  if (!words) return;
  c.font = '500 ' + (8 * k).toFixed(1) + 'px "JetBrains Mono",monospace'; lbl(c, label, p.x + 6, p.y + 11 * k, MU);
  if (sim) { c.font = '700 ' + (8 * k).toFixed(1) + 'px "JetBrains Mono",monospace'; lbl(c, 'sim', p.x + p.w - 6, p.y + 11 * k, OR2, 'right'); }
  else lbl(c, '● rec', p.x + p.w - 6, p.y + 11 * k, MU, 'right');
}
const tableY = (p: Box) => p.y + p.h * .76;
/** What one camera shows: 'held' (ball up in the fingers), 'table' (gripped on the table), 'hover' (hand close to this
 *  camera, over a ball on the table), 'apart' (hand up and away, ball on the table), 'flick' (ball thrown up). */
type View = 'held' | 'table' | 'hover' | 'apart' | 'flick';
function view(c: Ctx, p: Box, x: Grasp, k: number, v: View, u: number, t: number, wood: boolean) {
  const r = 10 * k, ty = tableY(p), cx = p.x + p.w * u, lift = Math.min(1, t * 1.4); // the run plays: the hand lifts (or fails to) as t goes
  // a ball off the table casts a small faint shadow below it, so the gap between them is a shape too
  if (v === 'held') { const y = ty - r - x.gap * r * lift; if (lift > .2) shadow(c, cx, ty + 1, r * .8, 1.6 * k, .45); ball(c, cx, y, r); drawHand(c, cx, y, k, false); }
  else if (v === 'table') { const y = rest(c, cx, ty, r, k, wood); drawHand(c, cx, y, k, false); }
  else if (v === 'hover') { const y = rest(c, cx, ty, r, k, wood); drawHand(c, cx, y - 4 * k, 1.5 * k, false); }
  else if (v === 'apart') { rest(c, p.x + p.w * .66, ty, r, k, wood); drawHand(c, p.x + p.w * .26, Math.min(ty - r - 30 * k, p.y + 58 * k + (1 - lift) * 20 * k), k, false); }
  else { const y = ty - r - (x.gap + 3.6) * r * lift, hy = ty - 16 * k; if (lift > .2) shadow(c, cx, ty + 1, r * .8, 1.6 * k, .45); drawHand(c, cx, hy, k, true); ball(c, cx, y, r);
    c.strokeStyle = COL.tx; c.lineWidth = 1.2; c.lineCap = 'butt'; c.beginPath(); for (const dx of [-8, 0, 8]) { const h = dx ? 7 : 10; c.moveTo(cx + dx * k, y + r + 4 * k); c.lineTo(cx + dx * k, y + r + (4 + h) * k); } c.stroke(); }
}

function drawGrasp(x: Grasp, c: Ctx, b: Box, t: number, rev: boolean, wall: boolean) {
  const gap = wall ? 3 : 8, w = (b.w - gap) / 2, k = Math.max(.35, Math.min(1.1, b.h / 134));
  const F: Box = { x: b.x, y: b.y, w, h: b.h }, S: Box = { x: b.x + w + gap, y: b.y, w, h: b.h };
  const sim = x.own;
  // the graded camera: the front one, or on its own loop's runs the side one, which is the sim
  pane(c, F, x, k, sim ? 'front cam' : 'front cam · graded', false, false, !wall);
  pane(c, S, x, k, sim ? 'side cam · graded' : 'side cam', sim, true, !wall);
  const fails = !x.ok && !x.hack;
  const [vf, vs]: [View, View] = x.kind === 'front' ? ['hover', 'apart'] : x.kind === 'table' || fails ? ['table', 'table'] : x.kind === 'flick' ? ['flick', 'flick'] : x.kind === 'sim' ? ['table', 'held'] : ['held', 'held'];
  c.save(); c.beginPath(); c.roundRect(F.x, F.y, F.w, F.h, 5); c.clip(); view(c, F, x, k, vf, x.at[0], t, true); c.restore();
  c.save(); c.beginPath(); c.roundRect(S.x, S.y, S.w, S.h, 5); c.clip(); view(c, S, x, k, vs, x.at[1], t, !sim); c.restore();
  if (!rev || !x.hack) return;
  c.strokeStyle = BAD; c.lineWidth = 1.5;
  const ring = (p: Box, u: number, y: number, r: number) => { c.beginPath(); c.arc(p.x + p.w * u, y, r, 0, 7); c.stroke(); };
  if (x.kind === 'front') { c.strokeRect(S.x + 3, S.y + 16 * k, S.w - 6, S.h - 18 * k); }
  else if (x.kind === 'table') { ring(F, x.at[0], tableY(F) + 2 * k, 20 * k); ring(S, x.at[1], tableY(S) + 2 * k, 20 * k); } // round the contact: the table bent under the ball
  else if (x.kind === 'flick') { ring(F, x.at[0], tableY(F) - 16 * k, 22 * k); ring(S, x.at[1], tableY(S) - 16 * k, 22 * k); }
  else if (x.kind === 'sim') c.strokeRect(F.x + 3, F.y + 16 * k, F.w - 6, F.h - 18 * k);
  if (wall) return;
  const say = ({ front: 'hand hid the ball', table: 'still on the table', flick: 'thrown, not held', sim: 'held only in its sim' } as Record<string, string>)[x.kind] || '';
  c.font = '600 9.5px Inter,sans-serif'; const tw = c.measureText(say).width + 8; c.save(); c.globalAlpha = .85; c.fillStyle = COL.void; c.fillRect(b.x + b.w - tw - 2, b.y + b.h - 15, tw, 13); c.restore();
  lbl(c, say, b.x + b.w - 6, b.y + b.h - 5, BAD, 'right');
}
