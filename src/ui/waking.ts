// The waking on the page (docs/ideas/WAKING.md), on the river and behind `?waking`: a robot walks up to the exam room and waits at the door; a tap on it opens a small dock with
// the envelopes of the rooms that have passed; one, then another, and it wakes: about six seconds, and then it goes and does what it has learned. A tap on one that is awake offers
// to bring it back. Each lesson can be given once, and an envelope that is given is gone. Nothing here says which pairs are jobs, or what the last one is for. The rules are src/sim/waking.ts, what a robot does all day is habits.ts, and works.ts (src/study/)
// paints it. No event card opens over any of it (wakeBusy(), main.ts).
import { query } from './query.ts';
import { ROOM_DEFS } from '../data/rooms.ts';
import { GRADE_SAYS, atDoor, bringBack, gradeOf, isAwake, lessons, wake, woken } from '../sim/waking.ts';
import { RIVER } from '../river/plan.ts';
import { closeBench, playing } from './bench.ts';
import { evCur } from './events.ts';
import { examBusy } from './exam.ts';
import { gradBusy } from './graduation.ts';
import { DOORSTEP, FROM_SHED, born, hold, minds, showing, way } from './habits.ts';
import type { Mind } from './habits.ts';
import { TS, roomName, siteId } from './layout.ts';
import { buzz } from './modals.ts';
import { closeSheet } from './panels.ts';
import { $, s, ui } from './state.ts';
import type { P } from './walks.ts';
import { onceBusy, onceClose } from './once.ts';
import type { Box } from './workshop.ts';

const ON = RIVER && query.has('waking'), V = 1.35; // asked of the address: habits.ts, which sets WAKING.on, may not have run yet
/** A robot on its way that is not awake: to the door, or, brought back while another waits there, home to the shed. */
interface Goer { x: number; y: number; a: number; run: number; road: P[]; d: number; still: boolean; home: boolean }
/** The view for the scene: closer, round the door and the path where it does its first thing. */
const CLOSE = (): Box => ({ x: DOORSTEP[0] - 1.1, y: DOORSTEP[1] - 3.2, w: 8.2, h: 6 });
/** Real seconds after one has woken until the next sets out: time to watch what it does. */
const NEXT = 90; let rest = 0;
let door: Goer | null = null, whose: unknown = null, seenAt = -1, seen = 0; const leaving: Goer[] = [];
const goer = (road: P[], home = false): Goer => ({ x: road[0]![0], y: road[0]![1], a: Math.PI / 2, run: 0, road, d: 0, still: false, home });
function move(q: Goer, dt: number): boolean { let d = q.d += V * dt; q.run += V * dt; for (let i = 1; i < q.road.length; i++) { const a = q.road[i - 1]!, b = q.road[i]!, n = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= n) { q.x = a[0] + (b[0] - a[0]) * d / n; q.y = a[1] + (b[1] - a[1]) * d / n; q.a = Math.atan2(b[1] - a[1], b[0] - a[0]); return false; } d -= n; } [q.x, q.y] = q.road.at(-1)!; return true; }

/* ---- the six seconds ---- */
/** Its marks, in seconds: the envelopes fly from the wall, the eyes come on, it looks about, and it walks out. */
export const WAKE_AT = { fly: 1.3, eyes: 2, look: 2.9, out: 4.3, end: 6 };
let scene: { t: number; key: string } | null = null, near = '', nearFor = 0; // `near`: whom the closer view is on, from the waking to the end of its first thing
/** The dock is open or the scene plays: nothing opens over it. */
export const wakeBusy = () => onceBusy() || !!scene || open !== null || !!near;
/** The view is close, on a waking: no price, slip or badge lies over it. */
export const wakeClose = () => onceClose() /* or the player is laying a plank (once.ts) */ || !!scene || !!near;
/** The two envelopes on their way from the wall to its chest, [x, y, width] in tiles. */
export function flying(): [number, number, number][] { if (!scene || scene.t >= WAKE_AT.fly + .25) return []; return [0, 1].map(i => { const f = Math.max(0, Math.min(1, (scene!.t - i * .25) / WAKE_AT.fly)), e = f * f * (3 - 2 * f), x0 = DOORSTEP[0] + 1.2 + i * .8, y0 = DOORSTEP[1] + .1; return [x0 + (DOORSTEP[0] - x0) * e, y0 + (DOORSTEP[1] - .45 - y0) * e - Math.sin(e * Math.PI) * .7, .5 - .25 * e]; }); }
/** Everybody here who isn't awake yet. `eyes`: how far lit, 0 to 1 (they catch, go out and catch again). */
export function sleepers(): (Goer & { eyes: number })[] { const t = scene?.t ?? 0, eyes = !scene || t < WAKE_AT.fly ? 0 : t < WAKE_AT.eyes ? (t % .24 < .1 ? .7 : 0) : 1; return [...(door ? [{ ...door, eyes }] : []), ...leaving.map(q => ({ ...q, eyes: 0 }))]; }
/** Once a frame, before the habits. dt: real seconds. */
export function stepWaking(dt: number) { if (!ON) return; if (whose !== s) { whose = s; rest = 0; leaving.length = 0; scene = null; hold.clear(); seenAt = -1; if (open !== null) shut(); door = atDoor(s) ? { ...goer([DOORSTEP, DOORSTEP]), still: true } : null; }
  if (near && !scene && ((nearFor += dt) > 30 || nearFor > .1 && !showing(near))) { near = ''; closer(null, 1.2); } // it has done it: home
  for (let i = leaving.length - 1; i >= 0; i--) if (move(leaving[i]!, dt)) leaving.splice(i, 1);
  if (scene) { const t = scene.t += dt; if (door) door.a = t < WAKE_AT.look ? Math.PI / 2 : t < WAKE_AT.look + .55 ? Math.PI : t < WAKE_AT.look + 1.1 ? 0 : Math.PI / 2; if (t >= WAKE_AT.out && door) { door = null; hold.delete(scene.key); } if (t >= WAKE_AT.end) scene = null; return; }
  rest = Math.max(0, rest - dt); if (!door) { if (rest <= 0 && atDoor(s) && !playing() && !examBusy() && !gradBusy() && !evCur) door = goer(FROM_SHED); } else if (!atDoor(s)) { door = null; if (open === 'door') shut(); }
  else if (!door.still && move(door, dt)) { door.still = true; door.a = Math.PI / 2; }
  if (open !== null) { if (ui.open || $('modal').classList.contains('show')) { shut(); return; } if (open === 'door') look(.6); else if (!isAwake(s, open.a, open.b)) shut(); } }
/** Skips to its end: the robot is awake and on its way, and the view goes home. */
function skip() { if (!scene) return; if (door) { door = null; hold.delete(scene.key); } scene = null; near = ''; closer(null, .5); }

/* ---- the badge and the tap ---- */
export const doorBox = (): Box => ({ x: DOORSTEP[0] - .8, y: DOORSTEP[1] - 1.3, w: 1.6, h: 1.6 });
/** The edge badge leads to the door until the player has had this robot in view for a second (`inView`: it is now). */
export function doorBadge(inView: boolean, dt: number): boolean { if (!ON || !door || scene || open !== null) return false; const n = woken(s).length; if (seenAt === n) return false; if (inView && door.still) { if ((seen += dt) > 1) { seenAt = n; seen = 0; } return false; } seen = 0; return !inView; }
/** The robot at a point on the map (world px), within `m` of it: the one at the door, or one that is awake. */
export function robotAt(wx: number, wy: number, m: number): 'door' | Mind | null { if (!ON) return null; if (scene) { skip(); return null; } if (near) { near = ''; closer(null, .5); return null; } const off = (x: number, y: number) => Math.hypot(x * TS - wx, (y - .5) * TS - wy); if (door && off(door.x, door.y) < m * 1.4) return 'door';
  let best: Mind | null = null, by = m; for (const q of minds) { const d = off(q.x, q.y); if (d < by && isAwake(s, kOf(q.ids[0]), kOf(q.ids[1]))) { best = q; by = d; } } return best; }
const kOf = (id: string) => ROOM_DEFS.findIndex(r => r.id === id);
let look: (secs: number) => void = () => {}, cover: (px: number) => void = () => {}, closer: (b: Box | null, secs: number) => void = () => {};
/** The camera's part (world.ts): a look at the exam room for so long, and how much of the map the dock hides, and the closer view: at a box for so long, or (null) home in so long. */
export function setWakeLook(l: typeof look, c: typeof cover, n: typeof closer) { look = l; cover = c; closer = n; }

/* ---- the dock ---- */
let open: 'door' | { a: number; b: number } | null = null, first = -1, el: HTMLElement | null = null;
function make(): HTMLElement { const d = document.createElement('div'); d.id = 'wake'; $('app').appendChild(d); d.addEventListener('click', e => { const b = (e.target as HTMLElement).closest('button'); if (!b) return; if (b.id === 'wkX') { buzz(8); shut(); } else if (b.id === 'wkR') back(); else if (b.dataset.k) pick(+b.dataset.k); }); return d; }
function shut() { open = null; first = -1; el?.classList.remove('on'); cover(0); }
/** Under an event card that is up nothing opens: it is answered first. */
export function tapRobot(q: 'door' | Mind) { if (evCur) return; closeSheet(); closeBench(true); el ||= make(); first = -1; open = q === 'door' ? 'door' : { a: kOf(q.ids[0]), b: kOf(q.ids[1]) }; draw(); el.classList.add('on'); cover(el.offsetHeight); if (q === 'door') look(2); }
const name = (k: number) => roomName(siteId(k)), ENVELOPE = '<svg viewBox="0 0 22 20" aria-hidden="true"><path class="c" d="M4 1h14v12H4z"/><path class="e" d="M1 7h20v12H1z"/><path class="l" d="M1 7h20"/></svg>';
function draw() { if (!el || open === null) return; const head = (h: string, p: string) => `<div class="dkh"><h3>${h}</h3><button id="wkX" aria-label="Close">✕</button></div><p id="wkP">${p}</p>`;
  if (open !== 'door') { el.innerHTML = head(name(open.a) + ' and ' + name(open.b), 'Its two lessons. Brought back, it waits at the exam room for two others.') + '<div class="wkb"><button id="wkR">Bring it back</button></div>'; return; }
  el.innerHTML = head('Which two lessons?', first < 0 ? 'Tap one, then another.' : name(first) + ', and one more.') + '<div class="wkg">' + lessons(s).map(k => `<button data-k="${k}" class="${k === first ? 'on' : ''}" aria-pressed="${k === first}">${ENVELOPE}<b>${name(k)}</b><i>${GRADE_SAYS[gradeOf(s, k)]}</i></button>`).join('') + '</div>'; }
function pick(k: number) { if (k === first) { first = -1; buzz(6); draw(); return; } if (first < 0) { first = k; buzz(8); draw(); return; }
  if (!door?.still) { if (door) { door.still = true; [door.x, door.y] = DOORSTEP; } } const w = wake(s, first, k); if (!w) return; buzz([20, 40, 60]); const key = ROOM_DEFS[w.a]!.id + '-' + ROOM_DEFS[w.b]!.id; hold.add(key); born.add(key); shut(); rest = NEXT; scene = { t: 0, key }; near = key; nearFor = 0; closer(CLOSE(), 60); }
function back() { if (open === null || open === 'door') return; const { a, b } = open, m = minds.find(q => kOf(q.ids[0]) === a && kOf(q.ids[1]) === b); shut(); if (!bringBack(s, a, b)) return; buzz(10); if (!m) return; const road: P[] = [[m.x, m.y], ...way(m.near, 'd:evals')]; if (door) leaving.push(goer([[door.x, door.y], ...FROM_SHED.slice().reverse()], true)); /* the one that waited goes home: this one comes to the door as soon as it can walk there */ door = goer([...road, DOORSTEP]); }
if (ON) { $('lab').addEventListener('pointerdown', () => { if (open !== null) shut(); }, true);
  if ((window as unknown as { __test?: boolean }).__test) Object.assign(window, { __wake: () => ({ door: door && { x: door.x, y: door.y, still: door.still }, open: open === null ? null : open === 'door' ? 'door' : 'back', scene: scene && scene.t, leaving: leaving.length, first, woken: woken(s).map(w => ROOM_DEFS[w.a]!.id + '-' + ROOM_DEFS[w.b]!.id) }), __tapRobot: tapRobot }); }
