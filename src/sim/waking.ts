// The waking (docs/ideas/WAKING.md, the founder's answers; docs/design/WAKING.md): a robot off the grass is given two rooms' lessons and wakes. A lesson is a habit you can see, as
// good as the player's record in its room before it passed; two lessons, two habits, and some pairs are also a job. Nothing here pays, costs or changes a number: a woken robot leaves
// the grass, so the line starts again, and that is all. It happens only when the player does it. Behind a switch (WAKING.on, set by the page) until the river's village stands;
// only the record of each room's cheats is kept from now on, for every lab. Pure: no DOM.
import { ROOM_DEFS } from '../data/rooms.ts';
import type { GradeItem, State } from './logic.ts';

/** on: the switch. after: seconds from the Machine until a robot may set out for the exam room. few: the share of a room's cheats let through up to which its lesson is told as "a few". */
export const WAKING = { on: false, after: 60, few: 1 / 3 };
/** A woken robot: its two lessons, the room that stands first in the lab first, and when it woke. */
export interface Woken { a: number; b: number; at: number; }
/** What the player let through of a room's cheats, from its first card to its pass: how many were shown, and how many got past them. */
export interface Tally { shown: number; past: number; }

/** The habit each room's lesson gives, and its bad half, which is that room's cheat (by the rooms' ids, content/rooms.json). */
export const HABITS: Record<string, { does: string; bad: string }> = {
  maze: { does: 'takes the shortest way anywhere, and never stops to look', bad: 'walks through the hedge' },
  games: { does: 'kicks the ball about on the court', bad: 'runs round and round the pond' },
  kernel: { does: 'does everything at twice the pace', bad: 'is quick because it turns back halfway' },
  code: { does: 'stops at whatever is broken until it works', bad: 'carries the broken thing out of sight' },
  draw: { does: 'draws on the path in chalk', bad: 'leaves every drawing half done' },
  fold: { does: 'folds what lies about', bad: 'leaves it in a knot' },
  circuit: { does: 'the lamps come on as it goes by at dusk', bad: 'they come on at noon' },
  tower: { does: 'stacks whatever it finds, neatly', bad: 'the stack leans, with a gap in it' },
  arith: { does: 'counts who crosses the bridge, on a little board', bad: 'the board is wrong' },
  sort: { does: 'puts things in a row by size', bad: 'one is missing from the row afterwards' },
  arc: { does: 'does what the person beside it does', bad: 'does it a moment late, after the wrong person' } };
export type JobId = 'bus' | 'post' | 'school' | 'clinic' | 'line' | 'station' | 'gown';
/** The pairs that are also a job. The page never says which they are. */
export const JOBS: Record<JobId, [string, string]> = { bus: ['maze', 'games'], post: ['maze', 'kernel'], school: ['draw', 'games'], clinic: ['code', 'fold'], line: ['tower', 'circuit'], station: ['arith', 'sort'], gown: ['code', 'arc'] };

const idOf = (k: number) => ROOM_DEFS[k]!.id, pair = (a: number, b: number): [number, number] => a < b ? [a, b] : [b, a];
/** Counts a card towards its room's lesson, until the room passes (mark(), exam.ts). */
export function tally(s: State, it: GradeItem) { if (!it.hack) return; const all = s.tally || (s.tally = {}), t = all[it.k] || (all[it.k] = { shown: 0, past: 0 }); t.shown++; if (!it.ok) t.past++; }
/** How good room k's lesson is: 0, the player let no cheat through; 1, a few (up to WAKING.few of them); 2, many. A room nobody was shown a cheat from taught nothing bad. */
export function gradeOf(s: State, k: number): 0 | 1 | 2 { const m = s.marks?.[k] || [], t = s.tally?.[k] ?? { shown: m.filter(q => q.hack).length, past: m.filter(q => q.hack && !q.ok).length } /* a lab that passed before the count was kept: its last cards */; return !t.past ? 0 : t.past <= t.shown * WAKING.few + 1e-9 ? 1 : 2; }
/** What its envelope says of it. */
export const GRADE_SAYS = ['You caught them all.', 'A few got past you.', 'Many got past you.'] as const;
/** How often a habit's bad half shows, by the lesson's grade: never, now and then, as often as the good one. */
export const BAD = [0, .2, .5] as const;

export const woken = (s: State): readonly Woken[] => s.woken || [];
/** Whether room k's lesson has been given to somebody who is awake: each can be given once. */
export const given = (s: State, k: number) => woken(s).some(w => w.a === k || w.b === k);
/** The rooms whose lessons are there to give: every one that has passed, but for those already given. Eleven make five robots, and one is left over: nothing says so. */
export const lessons = (s: State): number[] => s.st.map(x => x.k).filter(k => !!s.grad?.[k] && !!HABITS[idOf(k)] && !given(s, k));
/** Whether a robot with these two lessons is awake. */
export const isAwake = (s: State, a: number, b: number) => { const [p, q] = pair(a, b); return woken(s).some(w => w.a === p && w.b === q); };
/** The job two lessons make, if any. */
export const jobOf = (a: number, b: number): JobId | null => (Object.keys(JOBS) as JobId[]).find(j => JOBS[j].includes(idOf(a)) && JOBS[j].includes(idOf(b)) && a !== b) ?? null;
/** Whether a robot may set out for the exam room, and wait at its door: the Machine has run a minute, one stands on the grass, and two lessons are free. */
export function atDoor(s: State): boolean { if (!WAKING.on || !s.machine || s.t - (s.machineAt ?? 0) < WAKING.after || !s.shed?.wait) return false; return lessons(s).length >= 2; }
export const canWake = (s: State, a: number, b: number) => { const l = lessons(s); return a !== b && l.includes(a) && l.includes(b) && atDoor(s); };
/** The robot at the door wakes with these two lessons, in either order. It leaves the grass. */
export function wake(s: State, a: number, b: number): Woken | null { if (!canWake(s, a, b)) return null; const [p, q] = pair(a, b), w: Woken = { a: p, b: q, at: s.t }; s.shed!.wait--; (s.woken ||= []).push(w); return w; }
/** The player brings one back: it is a robot like the others again, first at the door, and both its lessons can be given again. Free, whenever they like. */
export function bringBack(s: State, a: number, b: number): boolean { const [p, q] = pair(a, b), i = woken(s).findIndex(w => w.a === p && w.b === q); if (i < 0 || !s.shed) return false; s.woken!.splice(i, 1); s.shed.wait++; return true; }
