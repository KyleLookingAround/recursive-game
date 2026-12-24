// The exams, and the job that Mazes gets for passing its own (docs/ideas/FIRST-JOB.md, decided by the founder on 23 Dec 2026).
// A room that improves itself passes once the player has called enough of its last cards right (askOf()). Nothing is pressed or
// paid, nothing is failed: its cards come first on the bench until it has them (examNext()). From then on Mazes grades rounds
// beside the player, as often right as they are: ten seconds of the lab's speed a call, on the bench's one clock (rounds.ts),
// more often as Mazes' own level rises. The other rooms sit theirs once the Machine is on, and what each built gets a
// building (GRAD, logic.ts). Pure: no DOM.
import { ROOM_DEFS, gradIndex } from '../data/rooms.ts';
import { ROUND, boostLeft, roundReady } from './rounds.ts';
import { GRAD, ev, gradDepth, leave, loopDepth, mix32, newestFirst } from './logic.ts';
import type { Derived, GradeItem, State } from './logic.ts';
import { tally } from './waking.ts';

/** cards, right: Mazes' exam (`right` of its last `cards`); late: the other rooms'. each: seconds a right call of Mazes' adds (the player's:
 *  ROUND.each). every: seconds between its rounds, by its level (`level`: where each step after the first comes). hold: seconds its
 *  first round waits for the page to show it (startJob()); a lab nobody watches loses no more than that. cheats: the share of its first round's
 *  runs that cheat (at least one does, so the player sees what it does with one).
 *  quiet: seconds of the boost left under which the round button lights, once Mazes grades (roundLit()).
 *  Before you change what an exam asks, or which cards come (benchRoom()): measure a guesser, right 5 times in 10, against 7.22 rooms passed, the game before the workshop, not the 7.47 of today. The
 *  founder accepted that gain once (docs/BALANCE.md, "The exams"). */
export const JOB = { cards: 12, right: 8, late: { cards: 6, right: 4 }, each: 10, level: [6, 8, 10], every: [300, 120, 60, 30], hold: 120, cheats: 0.45, quiet: 60 };
/** The room whose job is grading the rounds: Mazes. */
export const JOB_K = gradIndex('grades');
/** A card the player has called: right (1) or wrong, whether the run cheated, and, from the page, how to deal it again (tasks/index.ts). */
export interface Mark { ok: 0 | 1; hack: 0 | 1; run?: string; }
/** The job, from the exam on: when it was passed, seconds until its next round, the rounds graded, the last one's right calls, and
 *  the first round's runs, each a cheat or not and called right or not. */
export interface Job { at: number; wait: number; n: number; right: number; first?: { hack: boolean; ok: boolean }[]; }

/** What room k's exam asks: `right` of its last `cards`. */
export const askOf = (k: number) => k === JOB_K ? { cards: JOB.cards, right: JOB.right } : JOB.late;
/** The last cards the player has called from room k, oldest first, as many as its exam looks at. */
export const marksOf = (s: State, k: number): Mark[] => s.marks?.[k] || [];
export const rightOf = (s: State, k: number) => marksOf(s, k).reduce((n, m) => n + m.ok, 0);
export const passed = (s: State, k: number) => !!s.grad?.[k];
/** The rooms that were built and never passed their exam, in the order they stand in the lab. */
export const neverPassed = (s: State) => s.st.map((_, k) => k).filter(k => s.st[k]!.built && !!ROOM_DEFS[k]!.grad && !passed(s, k));
/** What the ending says of them, by the names the player knows; nothing if there are none. */
export function neverPassedLine(names: string[]): string { const n = names.length; if (!n) return '';
  const who = n > 3 ? ['Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'][n - 4] ?? n : n > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[n - 1] : names[0];
  return n === 1 ? `${who} never passed its exam. It ran to the end all the same.` : `${who}${n > 3 ? ' rooms' : ''} never passed their exams. They ran to the end all the same.`; }
const earned = (s: State, k: number) => rightOf(s, k) >= askOf(k).right;
/** Count a call towards its room's exam. A room that has passed keeps the cards it passed on, and so does one that has earned its pass and could sit now: it only waits its turn
 *  (stepExams()), and a card called wrong meanwhile can't take the pass away. */
export function mark(s: State, it: GradeItem) {
  if (passed(s, it.k)) return; tally(s, it); if (earned(s, it.k) && mayPass(s, it.k)) return; const all = s.marks || (s.marks = []), l = all[it.k] || (all[it.k] = []);
  l.push({ ok: it.ok ? 1 : 0, hack: it.hack ? 1 : 0, ...(it.run ? { run: it.run } : {}) }); while (l.length > askOf(it.k).cards) l.shift(); }

/** Whether the exam room over the road is lit: from the first room that improves itself. */
export const examRoomLit = (s: State) => s.st.some(x => x.built && x.auto >= 3);
/** Whether room k may sit its exam now: Mazes as soon as it improves itself; the others once the Machine is on, when their loop is
 *  as deep as what they build needs (gradDepth()). */
export const mayPass = (s: State, k: number, loops = loopDepth(s.st[k]!)) => { const x = s.st[k]!; return !!ROOM_DEFS[k]!.grad && x.built && x.auto >= 3 && !passed(s, k) && (k === JOB_K || (!!s.machine && loops >= gradDepth(k, s))); };
/** The room whose cards come first on the bench: of those that improve themselves and have not earned their exam, one that could sit it now
 *  before one that can't yet, and then the nearest to it (-1: none). `not`: a room to leave out. */
export function examNext(s: State, not = -1): number { let k = -1, by = Infinity;
  for (const x of s.st) if (x.k !== not && x.built && x.auto >= 3 && !passed(s, x.k) && ROOM_DEFS[x.k]!.grad) { const short = askOf(x.k).right - rightOf(s, x.k), at = short + (mayPass(s, x.k) ? 0 : 100); if (short > 0 && at < by) { by = at; k = x.k; } }
  return k; }
/** Once the Machine is on: the room that lacks only cards for its exam, whose cards the next round brings (-1: none). The round button says so. */
export const examWaits = (s: State) => { const k = s.machine ? examNext(s) : -1; return k >= 0 && mayPass(s, k) ? k : -1; };
/** Whether the round button is lit. Until Mazes grades, whenever a round waits. From then on only when the hand is wanted: the lab's speed is nearly
 *  out, or a room lacks only cards for its exam. Otherwise it says in plain grey that a round is ready, and still opens. */
export const roundLit = (s: State) => roundReady(s) && (!s.job?.n || boostLeft(s) < JOB.quiet || examWaits(s) >= 0);

export interface Exam { k: number; done: boolean; right: number; cards: number; need: number; wait: '' | 'loop' | 'machine' | 'depth'; depth: number; what: string; gives: string; }
/** Where every room's exam stands, for its sheet. `wait`: what it waits for besides cards (improving itself, the Machine, or a deeper loop). */
export const exams = (s: State): Exam[] => s.st.map((x, k) => { const g = ROOM_DEFS[k]!.grad, a = askOf(k), depth = gradDepth(k, s);
  return { k, done: passed(s, k), right: rightOf(s, k), cards: a.cards, need: a.right, depth, what: g?.what || '', gives: g?.gives || '',
    wait: !x.built || x.auto < 3 ? 'loop' : k === JOB_K ? '' : !s.machine ? 'machine' : loopDepth(x) < depth ? 'depth' : '' }; });

/** Mazes' level, the number its sheet and its screen show ("lv6"): its loop's depth. */
const jobLevel = (s: State) => loopDepth(s.st[JOB_K]!);
const step = (s: State) => JOB.level.filter(n => jobLevel(s) >= n).length;
/** Seconds between two of Mazes' rounds, and the level that brings the next step, with its wait (null on the last). */
export const jobEvery = (s: State) => JOB.every[step(s)]!;
export const jobNext = (s: State) => { const i = step(s); return i < JOB.level.length ? { level: JOB.level[i]!, every: JOB.every[i + 1]! } : null; };
/** Seconds until Mazes' next round. A level gained meanwhile brings it closer. */
export const jobIn = (s: State) => s.job ? Math.max(0, Math.min(s.job.wait, jobEvery(s))) : 0;
/** How often Mazes is right: as often as the player has been. */
export const taught = (s: State) => s.stats.benchTotal ? s.stats.benchRight / s.stats.benchTotal : 0;
/** A draw of the job's own, so that its rounds leave the player's cards as they were. */
const draw = (s: State, n: number) => mix32((s.wseed ^ Math.imul(n + 1, 0x6C8E9CF5)) >>> 0) / 4294967296;
const calls = (s: State, n: number) => { const q = taught(s); return Array.from({ length: ROUND.cards }, (_, i) => draw(s, n * 7 + i) < q); };
/** The job begins. Its first round's runs are known at once (the page shows them one by one before the round counts); one of them cheats. */
function newJob(s: State): Job { const first = calls(s, 0).map((ok, i) => ({ hack: draw(s, 1e6 + i) < JOB.cheats, ok })); if (!first.some(r => r.hack)) first[1]!.hack = true;
  return { at: s.t, wait: JOB.hold, n: 0, right: 0, first }; }
/** Mazes grades a round: three runs, each right call JOB.each seconds of the lab's speed, on the player's own clock. */
function jobRound(s: State) { const j = s.job!, ok = j.n || !j.first ? calls(s, j.n) : j.first.map(r => r.ok);
  j.right = ok.filter(o => o).length; j.n++; j.wait = jobEvery(s); s.boostT = Math.max(boostLeft(s), Math.min(ROUND.most, boostLeft(s) + j.right * JOB.each)); ev(s, 'jobRound', j.right); }
/** The first round, when the page shows it. */
export function startJob(s: State): boolean { if (!s.job || s.job.n) return false; jobRound(s); return true; }
/** Whether room k's own loop closed long enough ago (GRAD.after) for its pass to be seen by itself: the second hid the first (the founder, 24 Dec 2026). Mazes' scene is both at once. */
const looped = (s: State, k: number) => k === JOB_K || s.t - (s.loopAt?.[k] ?? -Infinity) >= GRAD.after;
/** dt seconds: the exams that are earned, one at a time (GRAD.gap apart, so each one is seen), and Mazes' rounds. */
export function stepExams(s: State, dt: number, G: Derived) {
  if (s.gradAt == null || s.t - s.gradAt >= GRAD.gap) { const k = [JOB_K, ...newestFirst(s)].find(k => k >= 0 && earned(s, k) && mayPass(s, k, G.loops[k]) && looped(s, k));
    if (k != null) { leave(s, k); if (k === JOB_K) s.job = newJob(s); } }
  if (s.job) { s.job.wait = (s.job.n ? jobIn(s) : s.job.wait) - dt; if (s.job.wait <= 1e-6) jobRound(s); } }
