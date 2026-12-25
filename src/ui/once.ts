// Show it once (docs/design/SHOW-ONCE.md), on the river and behind `?once`: the player lays the first plank of the jetty, and each robot
// copies the plank before it. This file has the plank's swing, the hand, and the shape the jetty takes from the one number the save
// keeps (s.shed.shown). Painted by src/study/works.ts. Looks only: robots set out and an order counts as they always did.
import type { OrderId } from '../sim/workshop.ts';
import { RIVER } from '../river/plan.ts';
import { lc } from './canvas.ts';
import { query } from './query.ts';
import { $, s } from './state.ts';
import type { P } from './walks.ts';

export const ONCE = RIVER && query.has('once');
/** The jetty on the river is planks on posts, with the switch or without; without it nobody lays the first, and it is straight. */
export const DECKED = RIVER;
/** The jetty: its first plank's middle, a plank's width and depth, how far from one to the next (tiles), how many, and the way the jetty points, in degrees east of north: straight out, so that a slant to either side shows. */
export const DECK = { x: 1.8, y: 18.14, w: 1.25, d: .172, step: .2, n: 14, way: 0 };
/** most: the first plank's angle at the worst moment, in degrees. more: the share of it each plank adds to the one before. swing: seconds there and back;
 *  free, held: how fast the swing dies down, a second, on the rope and in the hand (an ordinary hand ends with a bend of about 20 degrees, somebody who holds it still for five seconds with none); push: how much the hand sets it swinging. close: how many lie by the time the view goes home, `each` seconds apart, after the robot has looked for `look`. after: seconds nothing else comes up once the view sets out for home. alone: seconds until the robot lays it itself. */
export const HAND = { most: 9, more: .35, swing: 1.5, free: .05, held: .3, push: .8, fall: .35, close: 8, each: .75, look: 1.1, alone: 60, after: 8 };
/** Where the plank hangs at first. */
const HANG: P = [1.8, 15.8];
/** The view while it hangs (tiles). */
const VIEW = { x: -2.2, y: 12.9, w: 7.6, h: 7.4 };

export interface Plank { x: number; y: number; a: number }
/** The planks of a jetty whose first lies `first` degrees off: each copies the one before it, so the turn grows, and the jetty with it. */
export function deck(first: number): Plank[] { const out: Plank[] = []; let x = DECK.x, y = DECK.y; for (let i = 0; i < DECK.n; i++) { const more = first * HAND.more * i, h = (DECK.way + more) * Math.PI / 180; out.push({ x, y, a: DECK.way + first + more }); x += DECK.step * Math.sin(h); y -= DECK.step * Math.cos(h); } return out; }

/** Which way the jetty heads at its end, in degrees east of north; and how somebody sits there, their legs over the water: a picture, and whether it is mirrored. */
export const heading = () => { const z = deck(shownFor('jetty') ?? 0)[DECK.n - 1]!; return z.a; };
export const sitsThere = (): [string, boolean] => { const h = heading(); return h > 32 ? ['p_sit_E_0', false] : h < -32 ? ['p_sit_E_0', true] : ['p_type_N_0', false]; };
/** The way back to the bank for somebody out on the planks at (x, y): over them, to where the path to the jetty begins. null: they are not on it. (The nearest path from its end is across the river.) */
export function ashore(x: number, y: number): P[] | null { if (!DECKED || x > 4 || y > DECK.y - .3 || y < DECK.y - 4) return null; const L = deck(shownFor('jetty') ?? 0); let k = -1, d = .8; L.forEach((q, i) => { const e = Math.hypot(q.x - x, q.y - y); if (e < d) { d = e; k = i; } }); return k < 0 ? null : [...L.slice(0, k).filter((_, i) => i % 3 === 0).reverse().map(q => [q.x, q.y] as P), [.75, 18.55], [-.4, 19.3], [-1.12, 20.8], [-1.2, 24.6]]; }

interface Scene { at: 'hang' | 'fall' | 'copy'; t: number; x: number; y: number; a: number; va: number; held: boolean; dx: number; dy: number; laid: number; seen: boolean; hand: boolean }
let lately = 0, scene: Scene | null = null, whose: unknown = null, look: ((b: typeof VIEW | null, secs: number) => void) | null = null, told: ((hand: boolean) => void) | null = null;
/** The map's camera (world.ts): goes close to a place and stays, or home after so many seconds. */ export function setOnceLook(f: typeof look) { look = f; }
/** What happens once the first robot has laid its share (workshop.ts); `hand`: the first plank was the player's. */ export function setOnceTold(f: typeof told) { told = f; }
/** The plank hangs, falls or is being copied in the close view: nothing opens over it, and no price or tag lies there. */
export const onceClose = () => !!scene && scene.seen;
/** The same, and for `after` seconds more once the view has set out for home: time to look at it before anything else comes. */
export const onceBusy = () => onceClose() || lately > 0;
export const shownFor = (id: OrderId): number | undefined => s.shed?.shown?.[id];
/** Whether a tap on this order's outline hands the player the first piece. */
export const toShow = (id: OrderId) => ONCE && id === 'jetty' && !!s.shed && shownFor(id) == null && !s.shed.sent[id] && !scene;
export function startOnce() { scene = { at: 'hang', t: 0, x: HANG[0], y: HANG[1], a: HAND.most, va: 0, held: false, dx: 0, dy: 0, laid: 0, seen: true, hand: false }; look?.(VIEW, 1e4); }
const keep = (a: number) => { (s.shed!.shown ||= {}).jetty = Math.round(a * 10) / 10; };
/** The player let go: it drops into its place, at the angle it hung. */
function letGo(q: Scene) { q.held = false; q.hand = true; q.at = 'fall'; q.t = 0; keep(q.a); }
/** Nobody laid it: the robot does, straight. `stay`: the player is still looking. */
function alone(stay: boolean) { const q = scene; if (!q || q.at !== 'hang') return; q.held = false; q.at = 'fall'; q.t = 0; q.a = 0; keep(0); if (!stay) leave(q); }
function leave(q: Scene) { q.seen = false; look?.(null, 0); }
/** How many planks lie there, with `a` of `n` robots come. */
export const lying = (a: number, n: number) => scene ? scene.at === 'hang' || scene.at === 'fall' ? 0 : scene.laid : !ONCE ? Math.round(DECK.n * Math.min(1, a / n)) : Math.max(s.shed?.shown?.jetty != null ? HAND.close : 0, Math.round(HAND.close + (DECK.n - HAND.close) * Math.min(1, a / n)) * (a > 0 ? 1 : 0));
/** For the painter: the plank in the air, and the robot that holds its rope. */
export const hanging = () => scene && scene.at !== 'copy' ? { x: scene.x, y: scene.y, a: DECK.way + scene.a, held: scene.held, fall: scene.at === 'fall' } : null;
export const helper = () => scene && { look: scene.at === 'copy' && scene.t < HAND.look, laying: scene.at === 'copy' && scene.t >= HAND.look, laid: scene.laid, t: scene.t };

/** dt: real seconds. `come`: whether a robot has reached the jetty. */
export function stepOnce(dt: number, come: boolean) {
  if (!ONCE) return; if (whose !== s) { whose = s; scene = null; lately = 0; look?.(null, 0); } lately = Math.max(0, lately - dt);
  const q = scene; if (!q) { if (s.shed && s.shed.shown?.jetty == null && come) keep(0); return; } // a lab closed while the plank hung, or built before there was a plank to lay
  if (q.at === 'hang') { if (document.hidden || $('modal').classList.contains('show')) return;
    const w = 2 * Math.PI / HAND.swing; for (let i = 0; i < 4; i++) { q.va += (-w * w * q.a - 2 * (q.held ? HAND.held : HAND.free) * q.va) * dt / 4; q.a += q.va * dt / 4; } q.a = Math.max(-HAND.most, Math.min(HAND.most, q.a));
    if (!q.held && (q.t += dt) > HAND.alone) alone(true); return; }
  q.t += dt;
  if (q.at === 'fall') { const f = Math.min(1, q.t / HAND.fall), g = f * f; q.x += (DECK.x - q.x) * g; q.y += (DECK.y - q.y) * g; if (f >= 1) { q.at = 'copy'; q.t = 0; q.laid = 1; } return; }
  const n = 1 + Math.max(0, Math.floor((q.t - HAND.look) / HAND.each)); q.laid = Math.min(HAND.close, n);
  if (n > HAND.close) { const saw = q.seen; if (saw) { look?.(null, 0); lately = HAND.after; } scene = null; told?.(q.hand); } }

/* ---- the hand ---- */
let at: ((e: PointerEvent) => P) | null = null; /** Where a finger is on the map, in tiles (world.ts). */ export function setOnceAt(f: typeof at) { at = f; }
let mine = -1, lastX = 0, lastT = 0;
const on = (q: Scene, p: P) => Math.abs(p[0] - q.x) < 1.15 && p[1] > q.y - 1.5 && p[1] < q.y + .85;
if (ONCE) {
  // before the map's own listeners: a finger on the plank moves the plank; a finger anywhere else ends it, and never moves the map
  document.addEventListener('pointerdown', e => { const q = scene; if (!q) return; const map = e.target === lc; if (map && mine >= 0) { e.stopPropagation(); return; } if (q.at !== 'hang') { if (q.seen) { leave(q); if (map) swallow(e); } return; }
    const p = map && at ? at(e) : null; if (p && on(q, p)) { mine = e.pointerId; q.held = true; q.dx = q.x - p[0]; q.dy = q.y - p[1]; lastX = p[0]; lastT = e.timeStamp; swallow(e); try { lc.setPointerCapture(e.pointerId); } catch { /* a pointer that is gone */ } return; }
    alone(false); if (map) swallow(e); }, true);
  document.addEventListener('pointermove', e => { const q = scene; if (e.pointerId !== mine || !q || !q.held || !at) return; e.stopPropagation(); const p = at(e), step = Math.max(8, e.timeStamp - lastT) / 1000; q.va -= Math.max(-40, Math.min(40, (p[0] - lastX) / step)) * HAND.push * 10 * Math.min(1, step * 12); lastX = p[0]; lastT = e.timeStamp;
    q.x = Math.max(VIEW.x + .7, Math.min(VIEW.x + VIEW.w - .7, p[0] + q.dx)); q.y = Math.max(VIEW.y + .8, Math.min(VIEW.y + VIEW.h - .5, p[1] + q.dy)); }, true);
  const up = (e: PointerEvent) => { if (e.pointerId !== mine) return; mine = -1; e.stopPropagation(); clickless = performance.now(); if (scene?.held) letGo(scene); };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  document.addEventListener('click', e => { if (e.target === lc && performance.now() - clickless < 400) { e.stopPropagation(); clickless = -1e9; } }, true);
}
let clickless = -1e9, eaten = -1;
/** This press is not the map's: neither it nor what follows it. */
function swallow(e: PointerEvent) { e.stopPropagation(); e.preventDefault(); clickless = performance.now(); if (e.pointerId === mine) return; eaten = e.pointerId; const end = (u: PointerEvent) => { if (u.pointerId !== eaten) return; u.stopPropagation(); if (u.type === 'pointermove') return; clickless = performance.now(); for (const k of ['pointermove', 'pointerup', 'pointercancel'] as const) document.removeEventListener(k, end, true); }; for (const k of ['pointermove', 'pointerup', 'pointercancel'] as const) document.addEventListener(k, end, true); }
if ((window as unknown as { __test?: boolean }).__test && ONCE) Object.assign(window, { __once: () => ({ scene: scene && { ...scene }, shown: s.shed?.shown, deck: deck(shownFor('jetty') ?? 0), lying: s.shed ? lying(s.shed.sent.jetty || 0, 3) : 0, hand: HAND, way: DECK.way, view: VIEW }), __deck: deck, __swing: (a: number) => { if (scene) { scene.a = a; scene.va = 0; } } });
