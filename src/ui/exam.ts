// The exams on the page (docs/ideas/FIRST-JOB.md, "The scene's contract"): the scene that starts with the last Automate in
// Mazes (its table changes, the envelope comes, its first round), the envelope the other rooms' exams come in, and their rows in the
// sheets. The rules are in src/sim/exam.ts. What the scene looks like is the 3D look's: it sets EXAM3.draw and reads
// examView() every frame; until it does, a plain stand-in is drawn, so that the scene can be played and checked.
import { fmt, loopDepth } from '../sim/logic.ts';
import { JOB, JOB_K, askOf, exams, jobEvery, jobIn, jobNext, marksOf, passed, startJob, taught } from '../sim/exam.ts';
import type { Mark } from '../sim/exam.ts';
import { clock, times, ROUND } from '../sim/rounds.ts';
import { playing, renderBench } from './bench.ts';
import type { Ctx } from './canvas.ts';
import { COL } from './colours.ts';
import { compOf } from './comps.ts';
import { evCur } from './events.ts';
import { bring, carry, drawEnvelope, drop } from './examroom.ts';
import { letterNow } from './graduation.ts';
import { LAY, PLAN, TS, siteId } from './layout.ts';
import { toast } from './modals.ts';
import { alpha } from './paint.ts';
import { HOLD, pop } from './people.ts';
import { $, OR2, cosmetic, s, ui } from './state.ts';
import { TK, dealAgain, genTask, howDealt } from './tasks/index.ts';
import type { Box } from './tasks/util.ts';
import { wakeBusy } from './waking.ts';
import { inView, lookRoom } from './world.ts';
export { examRoomLit } from '../sim/exam.ts';

/** The scene's marks, in seconds (`at` only ever goes forward, and a skip jumps to the end): the maze is lifted off, the table lights, the envelope comes, its first round, the model's words, the carts, the end. */
export const EXAM_AT = { lift: 2, light: 6, letter: 8, runs: 11, show: 13, words: 17.5, carts: 18, end: 20 }; // `runs`: the envelope opens and its cards are dealt on the table; `show`: the first of the three runs starts
/** A card the player called: whether the call was right, what the run was, and the card itself, drawn small. */
export interface ExamCard { right: boolean; cheat: boolean; draw(c: Ctx, box: Box): void; }
/** One of the first three runs: the attempt (as mon[k].x), a cheat or not, its own mark (true for ✓), how far it is drawn, and whether the mark shows. */
export interface ExamRun { x: any; cheat: boolean; passed: boolean; t: number; marked: boolean; }
/** What the map draws. before: today's wooden table. playing: `at` runs. waiting: the table is new, the envelope lies sealed (at = 11). after: all in place. */
export interface ExamView { part: 'before' | 'playing' | 'waiting' | 'after'; at: number; cards: ExamCard[]; runs: ExamRun[]; }
/** The 3D look's own drawing of the scene and of what stays after it. */
export const EXAM3: { draw: ((c: Ctx, view: ExamView, now: number) => void) | null } = { draw: null };

let of: unknown = null, part: ExamView['part'] = 'before', at = 0, asked = false, first: { x: any; cheat: boolean; passed: boolean }[] = [];
/** The scene is playing: hints, event cards and fast-forward wait for it. */
export const examBusy = () => part === 'playing';
HOLD.is = p => part === 'playing' && p.role !== 'courier' && p.cur === siteId(JOB_K); // Mazes' own people, and anybody passing through, stay where they are until the scene is over
const looping = () => s.st[JOB_K].built && s.st[JOB_K].auto >= 3;

/* ---- the cards, dealt again as they were ---- */
const pics = new WeakMap<Mark, any>();
const cardOf = (k: number, m: Mark): ExamCard => ({ right: !!m.ok, cheat: !!m.hack, draw(c, box) { let x = pics.get(m); if (!x) pics.set(m, x = dealAgain(k, m.run, !!m.hack)); TK[k].draw(x, c, box, 1, true); } });
const cardsOf = (k: number) => marksOf(s, k).map(m => cardOf(k, m));
/** The envelope of another room's exam, for the seconds before what it built goes up: the room, the seconds so far, and its cards. */
export function examOf(): { k: number; at: number; cards: ExamCard[] } | null { const l = letterNow(); return l && { ...l, cards: cardsOf(l.k) }; }

/* ---- the scene ---- */
const EACH = (EXAM_AT.words - EXAM_AT.show) / ROUND.cards, DRAWN = .72; // seconds for each of the three runs, and the share of them it is being drawn
export function examView(): ExamView {
  const open = part === 'playing' && passed(s, JOB_K);
  return { part, at: part === 'before' ? 0 : part === 'after' ? EXAM_AT.end : at, cards: part === 'before' ? [] : cardsOf(JOB_K),
    runs: open ? first.map((r, i) => { const t = (at - EXAM_AT.show) / EACH - i; return { ...r, t: Math.max(0, Math.min(1, t / DRAWN)), marked: t >= DRAWN }; }) : [] }; }
/** The middle of Mazes' table, in tiles. */
export function tablePt(): [number, number] { const id = siteId(JOB_K), r = LAY[id], t = PLAN.look3 ? compOf(id).props.find(p => p[0] === 'maze_table') : null; return t ? [r.x + t[1], r.y + t[2]] : [r.x + r.w / 2, r.y + r.h * .62]; }
/** Whether the scene may start or go on: no sheet, no round being played, no event card, no robot being woken, and Mazes in the window. The camera is asked to go there once. */
function clear(): boolean {
  if ($('modal').classList.contains('show') || playing() || evCur || wakeBusy() || document.hidden) return false;
  if (ui.open) { ui.open = false; renderBench(); } // the bench lies over the map
  if (inView(siteId(JOB_K))) return true;
  if (!asked) { asked = true; lookRoom(siteId(JOB_K)); } return false; }
function begin(from: number) { part = 'playing'; at = from; asked = false; lookRoom(siteId(JOB_K), 1); if (!from) { const [x, y] = tablePt(); bring(siteId(JOB_K), x + 2.3, y + 2, EXAM_AT.runs - 1); } }
/** The first round's three runs: what the rules drew, shown as real attempts at a maze. */
function deal() { first = (s.job?.first || []).map(r => ({ x: cosmetic(() => genTask(JOB_K, { live: !r.hack, q: 1, hack: r.hack, sub: 1 })), cheat: r.hack, passed: r.ok !== r.hack })); }
/** The round counts: the clock gains its seconds, over the table. */
function count() { if (startJob(s)) { const [x, y] = tablePt(); pop(x, y - .8, '+' + s.job!.right * JOB.each + ' s of ' + times(ROUND.x), OR2, true); } }
const said = { improves: () => toast('Mazes now improves itself.', false, 2600), watched: () => toast('"I have watched you call ' + fmt(s.seen?.[JOB_K] || 0) + ' of these. Let me do some."', false, 3600), beside: () => toast('Mazes grades beside you now.', false, 4200) };
function finish() { carry(1); if (passed(s, JOB_K)) { count(); part = 'after'; at = EXAM_AT.end; first = []; } else { part = 'waiting'; at = EXAM_AT.runs; } }
/** dt: real seconds. */
export function stepExam(dt: number) {
  if (of !== s) { of = s; drop(); asked = false; first = []; part = passed(s, JOB_K) ? 'after' : looping() ? 'waiting' : 'before'; at = part === 'after' ? EXAM_AT.end : part === 'waiting' ? EXAM_AT.runs : 0; return; } // a loaded lab shows how things stand, without the scene
  if (part === 'before') { if (looping() && clear()) begin(0); return; }
  if (part === 'waiting') { if (passed(s, JOB_K) && clear()) { begin(EXAM_AT.runs); deal(); } return; }
  if (part !== 'playing') return;
  if (ui.open || $('modal').classList.contains('show')) { skipExam(); return; } // the player has gone to the bench or a sheet
  const was = at, hit = (n: number) => was < n && at >= n; at = Math.min(was < EXAM_AT.runs && !passed(s, JOB_K) ? EXAM_AT.runs : EXAM_AT.end, at + dt); // never past `runs` and back: the map draws every second from `at` alone
  if (was < EXAM_AT.runs) carry(at / (EXAM_AT.runs - 1));
  if (hit(EXAM_AT.light)) said.improves();
  if (hit(EXAM_AT.runs)) { if (!passed(s, JOB_K)) { finish(); return; } deal(); }
  if (hit(EXAM_AT.words)) { count(); said.watched(); }
  if (at >= EXAM_AT.end) { finish(); said.beside(); }
}
/** A tap on the map skips to the end, with everything in place. True if there was a scene to skip. */
export function skipExam(): boolean { if (part !== 'playing') return false; const won = passed(s, JOB_K); drop(); /* a skip is a cut to the end, and by then the courier has gone: nobody is put at the table */ finish(); (won ? said.beside : said.improves)(); return true; }

/* ---- the stand-in, until the 3D look draws it ---- */
function marksRow(c: Ctx, cards: ExamCard[], x: number, y: number, w: number) { const n = Math.min(6, cards.length), g = w / Math.max(1, n), q = g * .84;
  cards.forEach((k, i) => { const X = x + (i % n) * g, Y = y + Math.floor(i / n) * (q + 7); c.fillStyle = COL.card2; c.fillRect(X, Y, q, q); c.save(); c.beginPath(); c.rect(X, Y, q, q); c.clip(); k.draw(c, { x: X + 1, y: Y + 1, w: q - 2, h: q - 2 }); c.restore(); mark(c, k.right, X + q / 2, Y + q + 5); }); }
function mark(c: Ctx, ok: boolean, x: number, y: number) { c.font = '700 6px "JetBrains Mono",monospace'; c.textAlign = 'center'; c.fillStyle = ok ? COL.good : COL.bad; c.fillText(ok ? '✓' : '✕', x, y); c.textAlign = 'left'; }
export function drawExam(c: Ctx, now: number) {
  const v = examView(); if (EXAM3.draw) EXAM3.draw(c, v, now);
  else if (v.part !== 'before' && v.at >= EXAM_AT.lift) { const [tx, ty] = tablePt(), W = 3.4 * TS, X = tx * TS - W / 2, Y = ty * TS - W / 2, lit = Math.max(0, Math.min(1, (v.at - EXAM_AT.light) / 1.5)), run = v.at >= EXAM_AT.show ? v.runs[Math.min(2, Math.floor((v.at - EXAM_AT.show) / EACH))] : undefined;
    c.strokeStyle = alpha('paper', .35 + .5 * lit); c.lineWidth = 1.5; c.strokeRect(X, Y, W, W);
    if (run && v.at < EXAM_AT.words) { c.fillStyle = COL.screen; c.fillRect(X, Y, W, W); TK[JOB_K].draw(run.x, c, { x: X + 3, y: Y + 3, w: W - 6, h: W - 6 }, run.t, run.cheat && run.marked); if (run.marked) mark(c, run.passed, X + W + 6, Y + 8); }
    if (v.at >= EXAM_AT.letter) { drawEnvelope(c, X + W + 3, Y + W - 12, 13, v.part === 'after' || v.runs.length > 0); if (v.runs.length) marksRow(c, v.cards, X - 6, Y - 40, W + 12); } }
  const l = EXAM3.draw ? null : examOf(); if (l) { const r = LAY[siteId(l.k)], x = (r.x + r.w / 2) * TS, y = (r.y + 1.2) * TS; drawEnvelope(c, x - 9, y + 24, 18, l.at > 1); if (l.at > 1) marksRow(c, l.cards, x - 45, y, 90); } }

/* ---- the sheets' rows ---- */
const wait = (sec: number) => sec < 60 ? sec + ' seconds' : sec === 60 ? 'minute' : sec / 60 + ' minutes', cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Whether room k's sheet has a row for its exam: Mazes' from the bench's first rounds, another's once it improves itself. */
export const hasExam = (k: number) => !!exams(s)[k].what && (k === JOB_K ? s.firstAuto != null : s.st[k].auto >= 3);
/** The row: words only, in a height that never changes. Nothing in it is pressed or paid. */
export const examRow = () => '<div class="sec">Exam</div><div class="up exam" id="xRow"><div class="l"><div class="t" id="xT"></div><div class="ds" id="xD"></div></div></div>';
export function examWords(k: number): [string, string] {
  const e = exams(s)[k], so = ' ' + e.right + ' right so far.', stand = e.right >= e.need ? ' You have called enough of them.' : so;
  if (e.done && k === JOB_K) { const n = jobNext(s); return ['Grades as you taught it: ' + Math.round(taught(s) * 10) + ' in 10', 'A round of three every ' + wait(jobEvery(s)) + ', ' + JOB.each + ' seconds of the lab\'s speed for each right call.' + (n ? ' Level ' + n.level + ': every ' + wait(n.every) + '.' : '')]; }
  if (e.done) return ['Passed: ' + e.what, cap(e.gives) + '.'];
  return ['Call ' + e.need + ' of its last ' + e.cards + ' cards right', ({ loop: 'It counts once ' + TK[k].name + ' improves itself.' + stand, machine: 'It counts once the Machine is on.' + stand, depth: 'It counts at level ' + e.depth + ': now ' + loopDepth(s.st[k]) + '.' + stand, '': e.right >= e.need ? stand.trim() + ' Exams pass one at a time.' : 'Its cards come first on the bench.' + so })[e.wait] + (k === JOB_K ? ' Then it grades rounds beside you.' : ' Then: ' + e.what + '.')]; }
export function updExam(k: number) { const r = document.getElementById('xRow'); if (!r) return; const [t, d] = examWords(k); if ($('xT').textContent !== t) $('xT').textContent = t; if ($('xD').textContent !== d) $('xD').textContent = d; r.classList.toggle('done', exams(s)[k].done); }
/** The exam room's list: every training room, and how its exam stands: "3 of 4", then "ready" once it has cards enough and only waits, then "passed". */
export const examList = () => '<table class="stats">' + exams(s).filter(e => e.what && s.st[e.k].built).map(e => '<tr><td>' + TK[e.k].name + '</td><td id="xl' + e.k + '"></td></tr>').join('') + '</table>';
export function updExamList() { for (const e of exams(s)) { const el = document.getElementById('xl' + e.k); if (!el) continue; const t = e.done ? 'passed' : e.right >= e.need ? 'ready' : e.right + ' of ' + e.need; if (el.textContent !== t) el.textContent = t; } }
/** Between rounds, what Mazes did: "Mazes: 2 of 3. Again in 3:10." ('' until it grades). */
export const jobLine = () => s.job?.n ? 'Mazes: ' + s.job.right + ' of ' + ROUND.cards + '. Again in ' + clock(jobIn(s)) + '.' : '';

// Checks: the view, and a jump to a second of the scene (it plays on from there).
{ const W = window as unknown as Record<string, unknown>; if (W.__test) { W.__exam = () => ({ ...examView(), marks: EXAM_AT, mazes: marksOf(s, JOB_K).length, need: askOf(JOB_K).right });
  W.__examAt = (sec: number) => { if (part !== 'playing') begin(0); at = sec; if (sec >= EXAM_AT.runs && passed(s, JOB_K) && !first.length) deal(); };
  /** Whether a card called on the bench is dealt again exactly as it was, for room k (n cards, half of them cheats). */
  W.__cardAgain = (k: number, n = 40) => { let bad = 0; for (let i = 0; i < n; i++) { const x = genTask(k, { hack: i % 2 === 1, sub: i % 3 }); if (JSON.stringify(x) !== JSON.stringify(dealAgain(k, howDealt(x), i % 2 === 1))) bad++; } return bad; }; } }
