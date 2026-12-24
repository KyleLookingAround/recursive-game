// What Ines, Otto and Bisi do all day (docs/design/PEOPLE.md): one habit each, that can be seen from home. They are staff like any other
// (people.ts): they carry papers and mend racks when they are at their desks, and nothing they do changes a number. Two things
// differ. They keep the player's hours, not the clock's, and a habit starts when the player comes back. Looks only: nothing is saved.
import { DESK, NAME, PEOPLE, whoIs } from '../river/who.ts';
import type { Who } from '../river/who.ts';
import { TAPS } from '../river/vehicles.ts';
import { LAY, isBuilt, siteId, visibleRooms } from './layout.ts';
import { HOLD, act, go, goHome, people } from './people.ts';
import type { Person } from './people.ts';
import { $, cpick, s } from './state.ts';
import { way, wayFrom } from './walks.ts';
import type { P } from './walks.ts';

/** Seconds: how long Ines eats and how long she is back at work in between; how often Otto and Bisi set out, and Bisi once the Machine stands; and how long nobody has looked before coming back counts as a return. */
export const DAY = { eat: 120, work: 240, round: 240, late: 720, away: 60 };
/** Where Ines sits: the left end of the island's bench; and where she stands once the Machine's site has taken it: at the water on your side, looking at the island. Where Bisi stands at the coffee cart. */
const BENCH: P = [9.33, 19.35], WATER: P = [9.2, 12.82], CART: P = [18.15, 5.7];
const next: Record<Who, number> = { ines: 0, otto: 0, bisi: 0 };
let lab: unknown = null, seen = 0, left = 0, back = false, hall = false, onGreen = true;
const one = (w: Who): Person | undefined => people.find(p => p.role !== 'courier' && whoIs(p) === w && !p.leaving);
/** At their desk, with nothing in hand. */
const free = (p: Person) => p.state === 'work' && !p.carry && !p.outside && p.cur === p.room && !(HOLD.is && HOLD.is(p));
/** Whether the lab can be seen: no sheet lies over it. */
const open = () => !$('modal').classList.contains('show') && !document.hidden;
/** Whether the island is still a green: no hall stands there, and none is for sale. */
const green = () => !visibleRooms().some(v => v.id === 'hall');
/** Mazes has somebody else to carry its papers. */
const spared = () => s.st[0].res > 1;

/** Along the way `l` as far as its line across (axis 0: x, 1: y) through `to`, and then straight there. */
function off(l: P[], to: P, axis: 0 | 1): P[] {
  const out: P[] = []; for (let i = 0; i < l.length; i++) { const a = l[i - 1], b = l[i]; if (a && (a[axis] - to[axis]) * (b[axis] - to[axis]) <= 0 && a[axis] !== b[axis]) { const f = (to[axis] - a[axis]) / (b[axis] - a[axis]); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); break; } out.push(b); }
  return [...out, to]; }
/** Walks out along `path` and stays at its end until `then`. */
function out(p: Person, path: P[], pose: string, secs: number, then: () => void) { const z = path[path.length - 1]; go(p, p.room, z[0], z[1], null, () => { p.cur = null; p.pose = pose; act(p, secs, null, then); }); p.path = path; p.dest = null; p.outside = true; }
function home(p: Person) { p.after = p.then = null; p.pose = undefined; p.cur = null; p.outside = false; goHome(p); }

/** Ines eats alone on the island. Once its green is gone she eats standing at the water. Nobody says why. */
function eat(p: Person) { left = DAY.eat; const at = green(); out(p, at ? off(way(p.room, 'servers'), BENCH, 1) : off(p.cur ? way(p.room, 'office') : wayFrom(p.x, p.y, 'office'), WATER, 0), at ? 'p_sit_S_0' : 'p_stand_SE_0', 1e9, () => {}); onGreen = at; }
/** She is there already: the player has just come back, and sees no walk. */
function sit(p: Person) { left = DAY.eat; p.path = []; p.then = p.after = null; p.carry = null; p.cur = null; p.dest = null; p.outside = true; onGreen = green(); [p.x, p.y] = onGreen ? BENCH : WATER; p.pose = onGreen ? 'p_sit_S_0' : 'p_stand_SE_0'; act(p, 1e9, null, () => {}); }
/** Otto takes one paper to a room on foot: over the bridge, once there is a room there. */
function round(p: Person) { const L = s.st.filter(x => x.built).map(x => siteId(x.k)), far = L.filter(id => LAY[id].y > 20 && LAY[id].y < 40), id = cpick(far.length ? far : L), r = LAY[id]; go(p, id, r.x + r.w / 2, r.y + r.h - .6, 'paper', () => { p.carry = null; act(p, 3, null, () => goHome(p)); }); }
/** Bisi runs for a coffee. */
function coffee(p: Person) { out(p, off(way(p.room, null), CART, 1), 'p_mug_S_0', 5, () => home(p)); }

/** dt: real seconds. */
export function stepNamed(dt: number) {
  if (!PEOPLE) return; const now = Date.now(), ines = one('ines'), otto = one('otto'), bisi = one('bisi'), up = isBuilt('hall');
  if (lab !== s || now - seen > DAY.away * 1000) { lab = s; back = true; hall = up; } seen = now;
  if (hall !== up) { hall = up; if (bisi?.outside) home(bisi); } // the way over the island has moved
  if (back) { back = false; next.ines = 0; next.otto = 3; next.bisi = up ? DAY.late / 4 : 9; if (ines && spared() && !(HOLD.is && HOLD.is(ines))) sit(ines); }
  for (const w in next) next[w as Who] -= dt;
  if (ines) { if (ines.outside && ines.state === 'act' && open()) left -= dt;
    if (ines.outside && onGreen && !green()) { ines.after = ines.then = null; ines.pose = undefined; ines.cur = null; eat(ines); } // the site opens round her: she gets up and goes over to the water
    else if (ines.outside && ines.state === 'act' && left <= 0) { next.ines = DAY.work; home(ines); }
    else if (next.ines <= 0 && free(ines) && spared()) eat(ines); }
  if (otto && next.otto <= 0 && free(otto)) { next.otto = DAY.round; round(otto); }
  if (bisi && next.bisi <= 0 && free(bisi)) { next.bisi = up ? DAY.late : DAY.round; coffee(bisi); }
}

/** What a tap on one of them says. */
export function namedLine(w: Who): string { const up = s.machine > 0;
  return NAME[w] + '. ' + (w === 'ines' ? green() ? 'She was here first. She eats on the island.' : 'She eats by the water now.' : w === 'otto' ? up ? 'He still reads them twice.' : 'He reads every one twice.' : up ? 'She says the new one makes no sound at all.' : 'She can tell which rack it is by the sound.'); }
/** Somebody is 1.5 tiles tall and half as wide; a finger wants a little more. The nearest of the three, if the point is on one, and not in your office: there a tap is the bench's. */
function tapped(x: number, y: number): string | null { let best: Who | null = null, d = .85; for (const p of people) { const w = whoIs(p); if (!w || p.leaving || p.cur === 'office') continue; const q = Math.max(Math.abs(p.x - x), Math.abs(p.y - .55 - y) * .75); if (q < d) { d = q; best = w; } } return best && namedLine(best); }
if (PEOPLE) TAPS.unshift(tapped);
if (PEOPLE && (window as unknown as { __test?: boolean }).__test) Object.assign(window, { __named: () => people.filter(p => whoIs(p)).map(p => ({ who: whoIs(p), role: p.role, x: p.x, y: p.y, cur: p.cur, state: p.state, pose: p.pose, out: !!p.outside, carry: p.carry, desk: DESK[whoIs(p)!][1] })), __tapNamed: tapped });

