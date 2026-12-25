// The workshop as the 3D look paints it: the shed and its line, the robots, and what they build, each as far built as robots have
// reached it (src/ui/workshop.ts). Half built is the finished picture cut: a jetty by its sections, a glasshouse by its bays, a maze
// hedge by hedge. What stands still is one cached picture each; robots and whatever stands before somebody go among the people.
import type { Ctx } from '../ui/canvas.ts';
import { COL, LOOK } from '../ui/colours.ts';
import { TS } from '../ui/layout.ts';
import { drawPicture, inView } from '../ui/still.ts';
import { s } from '../ui/state.ts';
import { ROOM_DEFS } from '../data/rooms.ts';
import { orderOf } from '../sim/workshop.ts';
import type { OrderId } from '../sim/workshop.ts';
import { CANOPY, GLASS, JETTY, TOWER, PAD_Y, SHED, SITES, WORK3, arrived, engAt, engineers, finished, hedges, onLine, padX, rise, swing, waitAt, waiting, walkers, workers } from '../ui/workshop.ts';
import { DECK, DECKED, ONCE, deck, hanging, helper, lying as down, shownFor } from '../ui/once.ts';
import type { Plank } from '../ui/once.ts';
import { flying, sleepers } from '../ui/waking.ts';
import { drawEnvelope } from '../ui/examroom.ts';
import type { Blanket, Thing } from '../ui/habits.ts';
import { RIVER } from '../river/plan.ts';
import { CHALK, DOORSTEP, GOALS, REST, blankets, chalks, fast, idle, lamps, letters, minds, LOOSE, board, copies, doorRow, potAt, pots, row, stacks, there } from '../ui/habits.ts';
import { alpha, hash } from '../ui/paint.ts';
import { begin, here, into, looks, pic, ready } from './folk.ts';
import type { Look } from './folk.ts';

/** The workshop's sheet is here. The first time this is asked, as the plot opens, the sheet is sent for: it has come long before the shed is paid for. */
const worksIn = () => here('w_shed');
/** The lamp on the shed's south-east corner, over the yard where the robots wait. */
const LAMP = [SHED.x + SHED.w / 2 + .75, SHED.y + 2.15] as const;
const K = 1.04, BIG = 1.12; // a builder is as tall as the people (BIG, study.ts)
/** One thing to draw among the people, by its foot. */
export interface WorkBit { n: string; x: number; y: number; p: null; f: boolean; k: number; look?: Look; over?: (c: Ctx) => void }
const box = (b: { x: number; y: number; w: number; h: number }, m = 1.4) => ({ x: (b.x - m) * TS, y: (b.y - m) * TS, w: (b.w + 2 * m) * TS, h: (b.h + 2 * m) * TS });
const clip = (c: Ctx, x: number, y: number, w: number, h: number, f: () => void) => { c.save(); c.beginPath(); c.rect(x * TS, y * TS, w * TS, h * TS); c.clip(); into(c, f); c.restore(); };
/** What stands of an order with `a` of its robots there. */
function thing(c: Ctx, id: OrderId, a: number) { const n = orderOf(id).need, f = Math.min(1, a / n), S = SITES[id]!.box; if (a <= 0) return;
  if (id === 'jetty') clip(c, S.x - 1, JETTY.y - a * JETTY.step, S.w + 2, a * JETTY.step + 1, () => pic(c, 'w_jetty', JETTY.x, JETTY.y, false, JETTY.k));
  else if (id === 'canopy') { into(c, () => pic(c, 'picnic', CANOPY.x, CANOPY.y + .12, false, .66)); if (f < 1) clip(c, S.x - .3, S.y - 1, .3 + S.w * f, S.h + 2.4, () => pic(c, 'w_canopy', CANOPY.x, CANOPY.y, false, CANOPY.k)); }
  else if (id === 'maze') into(c, () => { for (const h of hedges.slice(0, Math.round(hedges.length * f))) pic(c, 'w_hedge_' + h.way, h.x, h.y, false, 1); });
  else if (id === 'tower') tower(c, f);
  else if (id === 'glasshouse') { const x = GLASS.x - 2.3, y = S.y - 1, h = S.h + 2.5, bays = (v: number) => Math.max(0, Math.min(1, v)) * 4.6; clip(c, x - .6, y, .6 + bays(f * 2) + (f >= .5 ? 1.5 : 0), h, () => pic(c, 'w_glass_frame', GLASS.x, GLASS.y)); if (f > .5) clip(c, x - .6, y, .6 + bays(f * 2 - 1) + (f >= 1 ? 1.5 : 0), h, () => pic(c, 'w_glass', GLASS.x, GLASS.y)); } }
/** The bell tower up to `f` of its height. The cut is straight, so a scaffold always stands against it, its planks laid over the cut. */
const tower = (c: Ctx, f: number) => { const foot = TOWER.y + 1.05, cut = foot - f * TOWER.top; if (f >= 1) { into(c, () => pic(c, 'w_tower', TOWER.x, TOWER.y)); return; }
  clip(c, TOWER.x - 2, cut, 6, foot + 2 - cut, () => pic(c, 'w_tower', TOWER.x, TOWER.y)); const top = Math.min(cut + .83, foot + .3); c.fillStyle = COL.rule; for (const x of [-1.02, 0, 1.02]) c.fillRect((TOWER.x + x) * TS - .55, cut * TS, 1.1, (foot + .3 - cut) * TS); // its poles, down to the ground
  into(c, () => { for (let y = top; y <= foot + .3; y += 2.1) for (const x of [-.52, .52]) pic(c, 'w_scaffold', TOWER.x + x, y); }); }; // planks at the cut, and at every third level under it, so that the stone shows between
let bellEl: HTMLCanvasElement | null = null; const BD = 4;
/** The bell in its opening, hung from its beam: turned by the page, from one picture. */
function bell(c: Ctx) { if (!worksIn()) return; if (!bellEl) { bellEl = document.createElement('canvas'); bellEl.width = bellEl.height = 1.6 * TS * BD; const g = bellEl.getContext('2d')!; g.setTransform(BD, 0, 0, BD, .8 * TS * BD, 1.1 * TS * BD); into(g, () => pic(g, 'w_bell', 0, 0)); }
  const y = TOWER.y + .5 - 3.57 * .707, up = .707; c.save(); c.translate(TOWER.x * TS, (y - up) * TS); c.rotate(swing()); c.drawImage(bellEl, -.8 * TS, (up - 1.1) * TS, 1.6 * TS, 1.6 * TS); c.restore(); }
/* Before the sheet has come its pictures are made all the same, with what they lack noted: then each is made again in its turn, one a frame (still.ts). Skipped until it came, they were all made in one. */
WORK3.ground = c => { if (!ready) return; worksIn(); /* sends for the sheet as the plot opens */ if (s.shed?.at == null) return; begin(c);
  const up = rise(), R = { x: SHED.x - SHED.w / 2, y: SHED.y - 3, w: SHED.w, h: 5 };
  if (up < 1) { const top = R.y - .6 + (R.h + 1.2) * (1 - up); clip(c, R.x - 1, top, R.w + 3, R.h + 2, () => pic(c, 'w_shed', SHED.x, SHED.y)); into(c, () => pic(c, 'crane', SHED.x + 5, SHED.y + 1.4, true, .7)); } // it goes up from the ground, with the crane that lifts it
  else drawPicture(c, 'w_shed', box(R, 1.6), '', false, c => into(c, () => { pic(c, 'w_shed', SHED.x, SHED.y); pic(c, 'post', LAMP[0], LAMP[1], false, .8); }));
  if (DECKED) { const n = down(arrived('jetty'), orderOf('jetty').need); if (n) { const L = deck(shownFor('jetty') ?? 0), B = { x: -2.2 * TS, y: 13.4 * TS, w: 8 * TS, h: 13 * TS }; if (inView(B.x + B.w / 2, B.y + B.h / 2, B.w)) drawPicture(c, 'once_jetty', B, n + '|' + L[0]!.a, false, c => jetty(c, L, n)); } }
  for (const id in SITES) { const a = arrived(id as OrderId); if (a <= 0 || DECKED && id === 'jetty') continue; const b = box(SITES[id as OrderId]!.box); if (!inView(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w, b.h))) continue; drawPicture(c, 'w_' + id, id === 'tower' ? box({ x: TOWER.x - 1, y: TOWER.y - 5, w: 4, h: 7 }) : b, '' + a, false, c => thing(c, id as OrderId, a)); if (id === 'tower' && finished(id)) bell(c); } };

/* The jetty's planks (once.ts): each is painted by itself, since each lies at an angle of its own. */
const turned = (c: Ctx, q: Plank, f: () => void) => { c.save(); c.translate(q.x * TS, q.y * TS); c.rotate(q.a * Math.PI / 180); f(); c.restore(); };
/** A plank's shadow on the water. */
const under = (c: Ctx, q: Plank) => { c.save(); c.translate(.2 * TS, .13 * TS); turned(c, q, () => { c.fillStyle = alpha('void', .45); c.fillRect(-DECK.w / 2 * TS, -DECK.step / 2 * TS, DECK.w * TS, DECK.step * TS); }); c.restore(); };
const JL = LOOK.river, UNEVEN = [0, .05, -.03, .02, .07, -.05, .03];
/** One plank, in the wood of the bridge: no two quite as long, or quite the same brown. */
const plank = (c: Ctx, q: Plank, i: number) => turned(c, q, () => { const w = (DECK.w + UNEVEN[i % 7]!) * TS, h = DECK.d * TS, x = -w / 2 + UNEVEN[(i * 3 + 1) % 7]! * .5 * TS, y = -h / 2; c.fillStyle = alpha('void', .55); c.fillRect(x, y + .045 * TS, w, h); c.fillStyle = JL.deck[Math.floor(hash(i * 7 + 3) * 3)]!; c.fillRect(x, y, w, h); c.fillStyle = alpha('white', .09); c.fillRect(x, y, w, .025 * TS); c.fillStyle = alpha('void', .4); for (const s of [-1, 1]) c.fillRect(s * (w / 2 - .13 * TS) - .02 * TS, -.02 * TS, .04 * TS, .04 * TS); });
/** The posts it stands on, in pairs: in the water, and a little above the planks. The last pair is at its end. */
const POSTS = [4, 8, DECK.n - 1];
const post = (c: Ctx, q: Plank, side: number, low: boolean) => { const t = q.a * Math.PI / 180, x = (q.x + side * (DECK.w / 2 + .03) * Math.cos(t)) * TS, y = (q.y + side * (DECK.w / 2 + .03) * Math.sin(t)) * TS, w = .15 * TS; if (low) { c.fillStyle = alpha('void', .5); c.beginPath(); c.ellipse(x + .12 * TS, y + .5 * TS, .2 * TS, .09 * TS, 0, 0, 7); c.fill(); c.fillStyle = JL.post; c.fillRect(x - w / 2, y, w, .5 * TS); return; } c.fillStyle = JL.post; c.fillRect(x - w / 2, y - .3 * TS, w, .4 * TS); c.fillStyle = JL.rail; c.fillRect(x - w / 2, y - .34 * TS, w, .09 * TS); };
/** The grass trodden on the way to its near end, from the archive's path. */
const trod = (c: Ctx) => { c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (const [w, a] of [[.95, .16], [.62, .3], [.34, .22]] as const) { c.strokeStyle = alpha('brown', a); c.lineWidth = w * TS; c.beginPath(); c.moveTo(-1.3 * TS, 25.7 * TS); c.lineTo(-1.15 * TS, 21.4 * TS); c.bezierCurveTo(-1.05 * TS, 19.6 * TS, .4 * TS, 19 * TS, (DECK.x - .1) * TS, (DECK.y + .3) * TS); c.stroke(); } c.restore(); };
/** A rowing boat, tied to the last post, off the jetty's end. */
const rower = (c: Ctx, q: Plank) => { const t = q.a * Math.PI / 180, X = q.x + 1.3 * Math.sin(t) + .3 * Math.cos(t), Y = q.y - 1.3 * Math.cos(t) + .3 * Math.sin(t) + .12, l = .92 * TS, b = .36 * TS; const px = (q.x + (DECK.w / 2 + .03) * Math.cos(t)) * TS, py = (q.y + (DECK.w / 2 + .03) * Math.sin(t) - .2) * TS, lie = t + .3, bow: [number, number] = [X * TS + Math.cos(lie) * l * .8, Y * TS + Math.sin(lie) * l * .8];
  c.save(); c.translate(X * TS, Y * TS); c.rotate(lie); const hull = (k: number) => { c.beginPath(); c.moveTo(l * k, 0); c.quadraticCurveTo(l * .45 * k, -b * 1.25 * k, -l * .8 * k, -b * .8 * k); c.lineTo(-l * .8 * k, b * .8 * k); c.quadraticCurveTo(l * .45 * k, b * 1.25 * k, l * k, 0); c.closePath(); };
  c.save(); c.translate(-.04 * TS, .2 * TS); c.fillStyle = alpha('void', .45); hull(1.02); c.fill(); c.restore(); c.fillStyle = JL.rail; hull(1); c.fill(); c.fillStyle = COL.walnut; hull(.84); c.fill(); c.fillStyle = JL.deck[1]!; for (const x of [-.45, .12]) c.fillRect(x * l, -b * .74, .17 * l, b * 1.48); c.strokeStyle = COL.tan; c.lineWidth = .06 * TS; c.beginPath(); c.moveTo(-l * .6, -b * .3); c.lineTo(l * .5, b * .22); c.stroke(); c.restore();
  c.strokeStyle = alpha('paper', .65); c.lineWidth = .04 * TS; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo((px + bow[0]) / 2, (py + bow[1]) / 2 + .3 * TS, bow[0], bow[1]); c.stroke(); };
/** All of the jetty that stands: `n` planks. */
const jetty = (c: Ctx, L: Plank[], n: number) => { trod(c); L.slice(0, n).forEach(q => under(c, q)); for (const i of POSTS) if (i < n) for (const s of [-1, 1]) post(c, L[i]!, s, true); L.slice(0, n).forEach((q, i) => plank(c, q, i)); for (const i of POSTS) if (i < n) for (const s of [-1, 1]) post(c, L[i]!, s, false); if (n >= DECK.n) rower(c, L[DECK.n - 1]!); };
const WAY4 = (a: number): [string, boolean] => { const h = ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4; return [h === 1 ? 'S' : h === 3 ? 'N' : 'E', h === 2]; }, W8 = ['E', 'SE', 'S', 'SE', 'E', 'NE', 'N', 'NE'];
/** A builder's picture: `run` is how far it has walked, so a foot that is down stays put. A walk has eight steps in four pictures: the other four are the same mirrored (from the side, the same). */
function builder(a: number, run: number, load: boolean, still = false): [string, boolean] { const [w, west] = WAY4(a); if (still && w === 'S') return ['w_stand_S', false]; const f = still ? 2 : Math.floor(run * 8) % 8, flip = w === 'E' ? west : f > 3; return [`w_${load && w !== 'N' ? 'carry' : 'walk'}_${w}_${f % 4}`, flip]; }
const ENG = [looks('eng', 1), looks('eng', 4)];
/** Everything of the workshop's that goes among the people: `add` for each, by its foot; `dark` for the shadows, which lie under them all. */
export function workBits(now: number, add: (b: WorkBit) => void, dark: (x: number, y: number, k: number) => void) { if (s.shed?.at == null || !worksIn()) return; /* the shed first: asking for the sheet sends for it, and a new game wants none */
  const bot = (x: number, y: number, a: number, run: number, load: boolean, still = false) => { if (!inView(x * TS, y * TS, 40)) return; const [n, f] = builder(a, run, load, still); dark(x, y, K); add({ n, x, y, p: null, f, k: K }); };
  const man = (x: number, y: number, i: number, a: number, run: number) => { if (!inView(x * TS, y * TS, 40)) return; const h = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8; add({ n: run >= 0 ? `p_walk_${W8[h]}_${Math.floor(run * 8) % 8}` : 'p_talk_E_' + (Math.floor(now / 700 + i * 2) % 4), x, y, p: null, f: run >= 0 ? h > 2 && h < 6 : i === 1, k: BIG, look: ENG[i]! }); };
  if (rise() >= 1 && inView(SHED.x * TS, SHED.y * TS, 7 * TS)) { const w = s.shed, n = onLine(); for (let i = 0; i < n; i++) bot(padX(i), PAD_Y - .62, Math.PI / 2, 0, false, true); // the robots on the line, each behind its place
    const at = Math.min(3, Math.floor(w.part * 4)), x = padX(at); if (w.part > 0 && w.wait < 20) { dark(x, PAD_Y, K); add({ n: at < 3 ? 'w_part_' + at : 'w_stand_S', x, y: PAD_Y, p: null, f: false, k: K }); } } // the one being made: legs, body, arms, head, a place further along each quarter
  for (let i = 0, n = waiting(); i < n; i++) { const [x, y] = waitAt(i); bot(x, y, Math.PI / 2, 0, false, true); }
  for (let i = 0, n = engineers(); i < n; i++) { const [x, y] = engAt(i); man(x, y, i, 0, -1); }
  const H = ONCE ? helper() : null, air = ONCE ? hanging() : null;
  if (H) { const L = deck(shownFor('jetty') ?? 0), q = L[Math.max(0, H.laid - 1)]!, tip: [number, number] = [DECK.x, DECK.y - 3.6]; if (H.laying) bot(q.x, q.y + .1, -Math.PI / 2, H.t, false); else bot(DECK.x - 1.35, DECK.y + .1, 0, 0, false, true);
    if (air) { add({ n: '', x: air.x, y: DECK.y + 2, p: null, f: false, k: 1, over: c => { if (!air.fall) { turned(c, { x: air.x + .3, y: air.y + .62, a: air.a }, () => { c.fillStyle = alpha('void', .6); c.fillRect(-DECK.w / 2 * TS, -DECK.d / 2 * TS, DECK.w * TS, DECK.d * 1.15 * TS); }); const top: [number, number] = air.held ? [air.x, air.y - 1.5] : tip; c.strokeStyle = COL.walnut; c.lineWidth = .09 * TS; if (!air.held) { c.beginPath(); c.moveTo((DECK.x - 1.2) * TS, (DECK.y - .55) * TS); c.lineTo(tip[0] * TS, tip[1] * TS); c.stroke(); }
      c.strokeStyle = COL.paper2; c.lineWidth = .035 * TS; const A = air.a * Math.PI / 180; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(top[0] * TS, top[1] * TS); c.lineTo((air.x + s * .5 * Math.cos(A)) * TS, (air.y + s * .5 * Math.sin(A)) * TS); } c.stroke(); } plank(c, { x: air.x, y: air.y, a: air.a }, 1); if (!air.fall) turned(c, { x: air.x, y: air.y, a: air.a }, () => { const w = (DECK.w + .02) * TS, h = DECK.d * TS; c.fillStyle = alpha('cream', .62); c.fillRect(-w / 2, -h / 2, w, h); c.strokeStyle = alpha('white', .8); c.lineWidth = .02 * TS; c.strokeRect(-w / 2, -h / 2, w, h); }); /* in the light: it is what wants a finger */ } }); } }
  for (const q of workers(now)) bot(q.x, q.y, q.a, q.run, q.load);
  for (const q of walkers) if (q.d >= 0) { const still = !!q.still; if (q.to === 'eng') man(q.x, q.y, q.i, q.a, q.run); else bot(q.x, q.y, q.a, q.run, q.load, still); }
  if (finished('canopy') && inView(CANOPY.x * TS, CANOPY.y * TS, 60)) add({ n: 'w_canopy', x: CANOPY.x, y: CANOPY.y + .72, p: null, f: false, k: CANOPY.k }); } // over whoever sits under it
/** The eyes of a woken robot, warm white, like a lamp in a window; from behind there are none. By the picture it walks in: where the face is in it (tiles, from the foot). */
function eyes(c: Ctx, x: number, y: number, way: string, west: boolean) { if (way === 'N') return; const X = x * TS, Y = (y - .86 * K) * TS, d = .1 * TS; for (const e of way === 'S' ? [-d, d] : [(west ? -1 : 1) * d * 1.3]) { const g = c.createRadialGradient(X + e, Y, 0, X + e, Y, 5); g.addColorStop(0, alpha('lamp', .7)); g.addColorStop(1, alpha('lamp', 0)); c.fillStyle = g; c.fillRect(X + e - 5, Y - 5, 10, 10); c.fillStyle = COL.paper; c.beginPath(); c.arc(X + e, Y, 1.25, 0, 7); c.fill(); } }
/** The ball, `t` of the way through a kick. */
const ball = (add: (b: WorkBit) => void, x: number, y: number, t = 1, k = 1) => add({ n: '', x, y, p: null, f: false, k: 1, over: c => { const X = x * TS, Y = y * TS; c.fillStyle = COL.void; c.globalAlpha = .4; c.beginPath(); c.ellipse(X + 1, Y + 1, 3.4 * k, 1.7 * k, 0, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = COL.paper; c.beginPath(); c.arc(X, Y - 2.4 * k - Math.sin(Math.min(1, t) * Math.PI) * 5, 2.7 * k, 0, 7); c.fill(); } });
/** A small goal by the middle of its foot: two posts, a bar and a net. */
function goal(c: Ctx, x: number, y: number) { const X = x * TS, Y = y * TS, w = 17, h = 13; if (!inView(X, Y, 30)) return; c.fillStyle = alpha('void', .3); c.fillRect(X - w, Y - 1, 2 * w + 5, 3); c.strokeStyle = alpha('paper', .28); c.lineWidth = .6; c.beginPath(); for (let i = -w + 3.4; i < w; i += 3.4) { c.moveTo(X + i, Y); c.lineTo(X + i, Y - h); } for (let i = 3; i < h; i += 3) { c.moveTo(X - w, Y - i); c.lineTo(X + w, Y - i); } c.stroke();
  c.strokeStyle = COL.paper2; c.lineWidth = 1.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(X - w, Y); c.lineTo(X - w, Y - h); c.lineTo(X + w, Y - h); c.lineTo(X + w, Y); c.stroke(); }
/** The field on the river's second green (it opens with Protein folding's room): there before any robot plays. */
function field(add: (b: WorkBit) => void) { if (!RIVER || !s.st.some(q => q.built && ROOM_DEFS[q.k]!.id === 'fold')) return; for (const [x, y] of GOALS) if (inView(x * TS, y * TS, 40)) add({ n: '', x, y, p: null, f: false, k: 1, over: c => goal(c, x, y) }); if (idle()) ball(add, REST[0], REST[1]); }
/** The woken robots and what they have to do with (src/ui/habits.ts). */
export function mindBits(add: (b: WorkBit) => void, dark: (x: number, y: number, k: number) => void) { field(add); const S = sleepers(); if (!there.size && !doorRow.some(Boolean) && !minds.length && !S.length || !worksIn()) return;
  for (const q of S) { if (!inView(q.x * TS, q.y * TS, 40)) continue; const [n, f] = builder(q.a, q.run, false, q.still), way = WAY4(q.a); dark(q.x, q.y, K); add({ n, x: q.x, y: q.y, p: null, f, k: K, over: q.eyes ? c => { c.globalAlpha = q.eyes; eyes(c, q.x, q.y, way[0], way[1]); } : undefined }); } // not awake yet: their faces are dark
  for (const [x, y, w] of flying()) add({ n: '', x, y: DOORSTEP[1] + .2, p: null, f: false, k: 1, over: c => drawEnvelope(c, (x - w / 2) * TS, (y - w / 3) * TS, w * TS, true) });
  add({ n: '', x: 0, y: -1e3, p: null, f: false, k: 1, over: lying }); // on the ground, under everybody
  const has = (id: string) => there.has(id), put = (n: string, x: number, y: number, k: number, over?: (c: Ctx) => void) => { if (inView(x * TS, y * TS, 40)) add({ n, x, y, p: null, f: false, k, over }); };
  if (has('code')) for (const l of lamps) if (l.state !== 'gone') { const [x, y] = l.at; add({ n: 'post', x, y, p: null, f: false, k: .8, over: l.state === 'lit' ? c => glow(c, x, y - 1.2) : undefined }); }
  if (has('circuit')) for (const l of row) put('post', l.at[0], l.at[1], .55, l.on ? c => glow(c, l.at[0], l.at[1] - .8, 17) : undefined);
  if (has('tower')) { for (const [x, y] of LOOSE) put('crate', x, y, .5); for (const q of stacks) for (let i = 0; i < q.n; i++) crate(put, q, i); }
  if (has('sort')) { pots.forEach((q, i) => { if (q != null) { const [x, y] = potAt(i); put('', x, y, 1, c => pot(c, x, y, q)); } }); }
  for (const q of [...doorRow, ...copies]) if (q) left(add, put, q);
  if (board) { const b = board; put('', b.at[0], b.at[1], 1, c => tally(c, b)); }
  for (const m of minds) {
    if (m.ball) ball(add, m.ball.x, m.ball.y, m.ball.t);
    if (!inView(m.x * TS, m.y * TS, 40)) continue; const [n, f] = builder(m.a, m.run, m.load, m.still), way = WAY4(m.a); dark(m.x, m.y, K); if (fast(m) && !m.still) { upright(n, f); add({ n: '', x: m.x, y: m.y, p: null, f, k: K, over: c => running(c, m, n, f, way) }); } else add({ n, x: m.x, y: m.y, p: null, f, k: K, over: c => { eyes(c, m.x, m.y, way[0], way[1]); if (m.bag) bag(c, m.x, m.y); } }); } }
/** The crate `i` up a stack; one done badly leans, and its third stands off to the side, with a gap under it. */
const crate = (put: (n: string, x: number, y: number, k: number, over?: (c: Ctx) => void) => void, q: { at: [number, number]; bad: boolean }, i: number) => { const x = q.at[0] + (q.bad ? i * .13 + (i === 2 ? .12 : 0) : 0), up = i * .36 + (q.bad && i >= 2 ? .16 : 0); put('', q.at[0], q.at[1] + i * .001, 1, c => box3(c, x, q.at[1] - up)); };
/** A crate standing on another, drawn by the page: the picture's own shadow would lie on the one below. */
function box3(c: Ctx, x: number, y: number) { const X = x * TS, Y = y * TS, w = 11; c.fillStyle = COL.wood; c.fillRect(X - w / 2, Y - 8, w, 8); c.fillStyle = COL.wire; c.fillRect(X - w / 2, Y - 13, w, 5.4); c.strokeStyle = alpha('void', .45); c.lineWidth = .7; c.strokeRect(X - w / 2, Y - 13, w, 13); c.beginPath(); c.moveTo(X - w / 2, Y - 7.6); c.lineTo(X + w / 2, Y - 7.6); c.moveTo(X - w / 2 + 1, Y - 1); c.lineTo(X + w / 2 - 1, Y - 6.8); c.stroke(); }
/** A pot with a plant in it, by its size, 0 to 4. */
function pot(c: Ctx, x: number, y: number, q: number) { const X = x * TS, Y = y * TS, k = .5 + q * .2, w = 6.4 * k, h = 5.6 * k; c.fillStyle = alpha('void', .35); c.beginPath(); c.ellipse(X + 1.5, Y, w * .8, w * .32, 0, 0, 7); c.fill(); c.fillStyle = COL.plant; for (const [dx, dy, r] of [[-2.6, -9.5, 2.7], [2.6, -9.5, 2.7], [0, -12, 3.3], [0, -8.4, 3]] as const) { c.beginPath(); c.arc(X + dx * k, Y + dy * k, r * k, 0, 7); c.fill(); }
  c.fillStyle = COL.wire; c.beginPath(); c.moveTo(X - w / 2, Y - h); c.lineTo(X + w / 2, Y - h); c.lineTo(X + w * .36, Y); c.lineTo(X - w * .36, Y); c.fill(); c.fillStyle = COL.paper2; c.fillRect(X - w / 2 - .4, Y - h - .6, w + .8, 1.3); }
/** The counting board on its two legs. */
function tally(c: Ctx, b: { at: [number, number]; n: number; flash: number }, upside = false) { const X = b.at[0] * TS, Y = b.at[1] * TS; c.fillStyle = COL.wire; c.fillRect(X - 7, Y - 8, 1.6, 8); c.fillRect(X + 5.4, Y - 8, 1.6, 8); c.fillStyle = COL.screen; c.beginPath(); c.roundRect(X - 10, Y - 20, 20, 13.5, 1.5); c.fill(); c.strokeStyle = COL.wire; c.lineWidth = 1.5; c.stroke(); c.fillStyle = b.flash > 0 ? COL.lamp : COL.paper; c.font = '700 11px "JetBrains Mono",monospace'; c.textAlign = 'center'; if (upside) { c.save(); c.translate(X, Y - 13.2); c.rotate(Math.PI); c.fillText('' + b.n, 0, 3.8); c.restore(); } else c.fillText('' + b.n, X, Y - 9.4); c.textAlign = 'left'; }
/** A postman's bag, at the hip, with the letters showing. */
const bag = (c: Ctx, x: number, y: number) => { const X = x * TS + 3, Y = (y - .42) * TS; c.fillStyle = COL.paper; c.fillRect(X - 3, Y - 2, 6, 3); c.fillStyle = COL.wire; c.beginPath(); c.roundRect(X - 4, Y, 8.5, 6.5, 1.5); c.fill(); };
/** A picture in chalk, as much of it as is drawn. */
function picture(c: Ctx, q: { at: [number, number]; pic: number; part: number }) { const l = CHALK[q.pic]!, S = (RIVER ? 1 : 1.25) * TS, X = q.at[0] * TS, Y = q.at[1] * TS, all = l.reduce((n, p, i) => i ? n + Math.hypot(p[0] - l[i - 1]![0], p[1] - l[i - 1]![1]) : 0, 0); let d = all * q.part; if (d <= 0) return; c.strokeStyle = alpha('paper', .62); c.lineWidth = 1.7; c.beginPath(); c.moveTo(X + l[0]![0] * S, Y + l[0]![1] * S * .8);
    for (let i = 1; i < l.length && d > 0; i++) { const [ax, ay] = l[i - 1]!, [bx, by] = l[i]!, n = Math.hypot(bx - ax, by - ay), f = Math.min(1, d / n); c.lineTo(X + (ax + (bx - ax) * f) * S, Y + (ay + (by - ay) * f) * S * .8); d -= n; } c.stroke(); }
/** A thing drawn at its own size about where it lies, the wrong way round if it is. */
function sized(c: Ctx, q: Thing, draw: () => void) { const X = q.at[0] * TS, Y = q.at[1] * TS; c.save(); c.translate(X, Y); if (q.turned) c.rotate(q.kind === 'blanket' ? 1.1 : Math.PI); c.scale(q.k, q.k); c.translate(-X, -Y); draw(); c.restore(); }
/** What stands by the exam room, and Abstraction's second ones: those that stand up (pictures and blankets lie: `lying`). */
function left(add: (b: WorkBit) => void, put: (n: string, x: number, y: number, k: number, over?: (c: Ctx) => void) => void, q: Thing) { const [x, y] = q.at; if (q.kind === 'lamp') put('post', x, y, q.k, q.lit ? c => glow(c, x, y - 1.5 * q.k, 26 * Math.min(1, q.k + .2)) : undefined);
  else if (q.kind === 'crates') { const g = Math.max(1, q.n); for (let i = 0; i < q.n; i++) { const dx = q.bad ? i * .13 + (i === 2 ? .12 : 0) : 0, up = i * .36 + (q.bad && i >= 2 ? .16 : 0), at = q.turned ? g - 1 - i : i; put('', x, y + i * .001, 1, c => sized(c, { ...q, turned: false }, () => box3(c, x + (q.turned ? at * .22 : dx), y - up))); } }
  else if (q.kind === 'pots') put('', x, y, 1, c => sized(c, { ...q, turned: false }, () => { const l = q.turned ? q.list.slice().reverse() : q.list, w = q.k < .5 ? .46 : l.length > 3 ? .48 : .3; l.forEach((v, i) => { if (v != null) pot(c, x + (i - (l.length - 1) / 2) * w, y, v); }); }));
  else if (q.kind === 'board') put('', x, y, 1, c => sized(c, { ...q, turned: false }, () => tally(c, { at: q.at, n: q.n, flash: 0 }, q.turned)));
  else if (q.kind === 'ball') ball(add, x, y, 1, q.k);
  else if (q.kind === 'letter') put('', x, y, 1, c => drawEnvelope(c, x * TS - 5 * q.k, y * TS - 7 * q.k, 10 * q.k, false)); }
/** Chalk on the path, and blankets on the grass. */
function lying(c: Ctx) { c.lineCap = c.lineJoin = 'round';
  for (const q of chalks) if (inView(q.at[0] * TS, q.at[1] * TS, 30)) picture(c, q);
  for (const l of letters) if (inView(l.at[0] * TS, l.at[1] * TS, 30)) drawEnvelope(c, (l.at[0] + .2) * TS - 4, (l.at[1] + .16) * TS, 8, false); // a letter on the doorstep, until somebody takes it in
  if (there.has('fold')) for (const b of blankets) if (inView(b.at[0] * TS, b.at[1] * TS, 30)) spread(c, b);
  for (const q of [...doorRow, ...copies]) if (q && inView(q.at[0] * TS, q.at[1] * TS, 30)) { if (q.kind === 'chalk') sized(c, q, () => picture(c, q)); else if (q.kind === 'blanket') sized(c, q, () => spread(c, { at: q.at, part: q.part, state: q.part < 1 ? 'out' : q.bad ? 'knot' : 'folded' })); } }
/** A blanket, by how far it is folded. */
function spread(c: Ctx, b: Pick<Blanket, 'at' | 'part' | 'state'>) { const X = b.at[0] * TS, Y = b.at[1] * TS; c.fillStyle = alpha('void', .35);
    if (b.state === 'knot') { c.beginPath(); c.ellipse(X + 1, Y + 3, 9, 4, 0, 0, 7); c.fill(); c.strokeStyle = COL.water; c.lineWidth = 4.2; c.beginPath(); c.moveTo(X - 11, Y + 4); c.quadraticCurveTo(X - 4, Y - 8, X + 3, Y + 1); c.quadraticCurveTo(X + 7, Y + 7, X, Y + 4); c.quadraticCurveTo(X - 7, Y - 1, X + 3, Y - 5); c.lineTo(X + 12, Y - 6); c.stroke(); c.strokeStyle = COL.paper2; c.lineWidth = 1; c.stroke(); return; }
    const f = b.state === 'folded' ? 1 : b.part, half = Math.min(1, f * 2), quarter = Math.max(0, f * 2 - 1), w = 30 - 15 * half, h = 21 - 10 * quarter, x = X - 15, y = Y - 10, up = 1 + 2.5 * f; // folded over from the right, then up from the foot
    c.beginPath(); c.roundRect(x + 1, y + 2, w, h, 2); c.fill(); c.fillStyle = COL.rule; c.fillRect(x, y, w, h); c.fillStyle = COL.water; c.beginPath(); c.roundRect(x, y - up, w, h, 1.5); c.fill(); c.fillStyle = alpha('paper', .75); for (let i = 4; i < w - 2; i += 7) c.fillRect(x + i, y - up, 2, h); c.fillStyle = alpha('paper', .5); for (let i = 4; i < h - 2; i += 7) c.fillRect(x, y - up + i, w, 1.4); }
/** One that runs leans the way it goes and leaves dust behind, so a still shows it. Its picture is turned by the page, about its foot. */
const LEAN = .26, tilted = new Map<string, HTMLCanvasElement>(), TD = 4;
/** Its picture, made before the crowd is drawn (while it is, pic() draws straight onto the map). */
function upright(n: string, f: boolean) { if (tilted.has(n + f)) return; const el = document.createElement('canvas'); el.width = 2 * TS * TD; el.height = 1.8 * TS * TD; const g = el.getContext('2d')!; g.setTransform(TD, 0, 0, TD, TS * TD, 1.5 * TS * TD); into(g, () => pic(g, n, 0, 0, f, K)); tilted.set(n + f, el); }
function running(c: Ctx, m: { x: number; y: number; a: number; run: number; bag: boolean }, n: string, f: boolean, way: [string, boolean]) { const X = m.x * TS, Y = m.y * TS, dx = Math.cos(m.a), dy = Math.sin(m.a), el = tilted.get(n + f)!;
  for (let i = 1; i < 4; i++) { const u = (m.run * 1.3 + i / 3) % 1; c.fillStyle = alpha('paper', .34 * (1 - u)); c.beginPath(); c.ellipse(X - dx * (6 + u * 15), Y - dy * (6 + u * 15) - u * 3, 2 + u * 2.6, 1.3 + u * 1.7, 0, 0, 7); c.fill(); }
  c.save(); c.translate(X, Y); if (way[0] === 'E') c.rotate(way[1] ? -LEAN : LEAN); else c.transform(1, 0, 0, .9, 0, 0); c.drawImage(el, -TS, -1.5 * TS, 2 * TS, 1.8 * TS); eyes(c, 0, 0, way[0], way[1]); if (m.bag) bag(c, 0, 0); c.restore(); }
const glow = (c: Ctx, x: number, y: number, R = 26) => { const X = x * TS, Y = y * TS, g = c.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, alpha('lamp', .75)); g.addColorStop(1, alpha('lamp', 0)); c.fillStyle = g; c.fillRect(X - R, Y - R, 2 * R, 2 * R); };
/** Lit at night, [x, y, how far, how strong]: the shed over its line, and the glasshouse. */
export const workLights = (): [number, number, number, number][] => s.shed?.at == null || !worksIn() ? [] : [[LAMP[0], LAMP[1] + .3, 4.6, 1], [SHED.x + 1.2, SHED.y + 2.9, 4.2, .8], [SHED.x - 2.4, SHED.y + 2.9, 3.6, .7], ...[0, 1, 2, 3].map(i => [padX(i), SHED.y - .2, 2.2, .75] as [number, number, number, number]), ...(finished('glasshouse') ? [[GLASS.x, GLASS.y - .2, 3, .5] as [number, number, number, number]] : [])];
export const workKey = () => s.shed?.at == null || !worksIn() ? '' : 'w' + (finished('glasshouse') ? 'g' : '');
WORK3.card = id => { if (!ready || !worksIn()) return null; const S = id === 'tower' ? { x: TOWER.x - 1.2, y: TOWER.y - 5.2, w: 2.4, h: 6.4 } : SITES[id]!.box, D = 2, W = 132, H = 78, k = Math.min(W / (S.w + .6), H / (S.h + .5)) / TS, el = document.createElement('canvas'); el.width = W * D; el.height = H * D; el.style.width = W + 'px'; el.style.height = H + 'px'; const c = el.getContext('2d')!; c.setTransform(k * D, 0, 0, k * D, (W / 2 - (S.x + S.w / 2) * TS * k) * D, (H / 2 - (S.y + S.h / 2) * TS * k) * D);
  into(c, () => { if (id === 'jetty') pic(c, 'pond', JETTY.x - 1.1, JETTY.y - 1.42, false, .92); }); thing(c, id, orderOf(id).need); if (id === 'canopy') into(c, () => pic(c, 'w_canopy', CANOPY.x, CANOPY.y, false, CANOPY.k)); if (id === 'tower') bell(c); return el; };
