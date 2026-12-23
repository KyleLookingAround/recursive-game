// The Machine's first job, tried before it is built (docs/ideas/FIRST-JOB.md). Plays the real rules on a patched copy (off.ts)
// where Mazes' exam gives it the bench's rounds, and the kept sets, the leaks and the graduation prices are gone. Nothing here
// is in the game; src/ is untouched.
//   node tools/balance/firstjob.ts casual,active,... [plans] [--seed 1,2,3] [--set each=10,last=12,...] [--log]
// Players: the sims' five, or casual:0.9 (as good as that), casual:0.7:stops (never grades again once Mazes improves
// itself, or has passed), casual:0.7:scrape (never pays for clean data or curators).
// Plans: today | gone (leaks, sets and prices gone, nothing in their place) | job (all of it). Times in minutes, honesty in points.
import type * as LT from '../../src/sim/logic.ts';
import { OFF, load } from './off.ts';

/** each: seconds a right call of the Machine's adds (the player's: 40). last, need: the exam. ladder: what makes its rounds
 *  come sooner: 'code' (Code repair built, searching, looping), 'maze' (Mazes' own loop depth), 'both' (whichever is further).
 *  steps: the depths of 'maze'. early: 1, every room sits its exam as soon as it improves itself; 0, only Mazes does before the
 *  Machine, and the others once their loop is as deep as a graduation asked. sub: 1, Mazes gets its sub-lab too, when it is that deep.
 *  late: what the other rooms' exam asks (right, of the last). first: an exam room's cards come first (at most two a round);
 *  2, only the room nearest to passing. gap: seconds between two exams. */
export const JOB = { each: 10, last: 12, need: 8, ladder: 'both', steps: [6, 8, 10], late: [8, 12], every: [300, 120, 60, 30], early: 0, sub: 1, first: 1, gap: 90 };
export type Job = typeof JOB;
type Own = LT.State & { mine?: (0 | 1)[][]; jobAt?: number; jobT?: number; jobN?: number; jobRight?: number; jobSec?: number };

const GONE: [RegExp, string][] = [
  [/const leakOn = !!s\.rv\.evals;/, 'const leakOn = false;'],
  [/when: s => built\(s\)\.length >= 7 \|\| !!s\.rooms\.evals,/, 'when: () => false,'], // no office, no plot, no beat
  [/export function canGraduate\(s: State, k: number\): boolean \{/, 'export function canGraduate(s: State, k: number): boolean { return false;']];
const rules = (J: Job): [RegExp, string][] => [...GONE,
  [/if \(it\.ok\) \{ ok\+\+; x\.labels\+\+;/, '{ const m = ((s as any).mine ||= []), l = (m[it.k] ||= []); l.push(it.ok ? 1 : 0); if (l.length > ' + J.last + ') l.shift(); }\n    if (it.ok) { ok++; x.labels++;'],
  [/if \(s\.strain\) s\.strain = Math\.max\(0, s\.strain - dt \/ TIRED\.strainFade\); stepRounds\(s, dt\);/, 'if (s.strain) s.strain = Math.max(0, s.strain - dt / TIRED.strainFade); stepRounds(s, dt); jobStep(s, dt, G);'],
  [/export function tick\(s: State, dt: number\) \{/, `const JOB = ${JSON.stringify(J)};
function jobRand(s: any) { s.jobR = ((s.jobR || 48271 * (s.seed || 1) + 13) * 48271) % 2147483647; return s.jobR / 2147483647; } // its own draws, so the player's cards stay the same
export function jobStepAt(s: State): number { const d = loopDepth(s.st[0]), c = s.st[8], a = JOB.ladder === 'code' ? 0 : JOB.steps.filter((n: number) => d >= n).length, b = JOB.ladder === 'maze' || !c.built ? 0 : c.auto >= 3 ? 3 : c.auto >= 2 ? 2 : 1; return Math.max(a, b); }
export function examDue(s: State, k: number, G: Derived): boolean { const x = s.st[k]; if (!x.built || x.auto < 3) return false;
  if (k === 0 ? (s as any).jobAt != null : !!s.grad?.[k]) return false;
  return k === 0 || !!JOB.early || (!!s.machine && G.loops[k] >= gradDepth(k, s)); }
function jobStep(s: any, dt: number, G: Derived) {
  const passed = (k: number) => { const [need, of] = k ? JOB.late : [JOB.need, JOB.last], l = (s.mine?.[k] || []).slice(-of); return l.reduce((a: number, b: number) => a + b, 0) >= need; };
  if (s.examAt == null || s.t - s.examAt >= JOB.gap) for (const k of [0, ...newestFirst(s).filter(k => k)]) if (examDue(s, k, G) && passed(k)) {
    s.examAt = s.t; (s.examSeen ||= {})[k] = [s.t, s.seen?.[k] || 0]; if (k === 0) { s.jobAt = s.t; s.jobT = 0; ev(s, 'graduate', 0); } else leave(s, k); break; }
  if (JOB.sub && s.jobAt != null && s.machine && !s.grad?.[0] && G.loops[0] >= gradDepth(0, s) && s.t - s.examAt >= JOB.gap) { s.examAt = s.t; leave(s, 0); }
  if (s.jobAt == null) return; const every = JOB.every[jobStepAt(s)]; s.jobT = Math.min(s.jobT, every) - dt; if (s.jobT > 1e-6) return; s.jobT = every;
  const q = s.stats.benchTotal ? s.stats.benchRight / s.stats.benchTotal : 0; let n = 0; for (let i = 0; i < 3; i++) if (jobRand(s) < q) n++;
  const was = s.boostT || 0; s.boostT = Math.max(was, Math.min(300, was + n * JOB.each)); s.jobN = (s.jobN || 0) + 1; s.jobRight = (s.jobRight || 0) + n; s.jobSec = (s.jobSec || 0) + s.boostT - was; }
export function tick(s: State, dt: number) {`]];
/** The bench's draw, where an exam's room comes first until it has passed: at most two of a round's three cards. */
const draw = (J: Job): [RegExp, string][] => [
  [/ {2}const w = ks\.map\(k => benchWeight\(s, k\)\)/, `  const goes = (k: number) => { const [need, of] = k ? ${JSON.stringify(J.late)} : [${J.need}, ${J.last}]; return ((s as any).mine?.[k] || []).slice(-of!).reduce((a: number, b: number) => a + b, 0) - need!; };
  const waits = s.st.filter(x => x.auto >= 3 && (x.k === 0 ? (s as any).jobAt == null : !s.grad?.[x.k]) && goes(x.k) < 0).map(x => x.k), next = waits.slice().sort((a, b) => goes(b) - goes(a))[0];
  const w = ks.map(k => Math.max(benchWeight(s, k), had.filter(q => q === k).length < 2 && (${J.first} === 2 ? k === next : waits.includes(k)) ? 100 : 1))`]];

export interface Out { who: string; seed: number; plan: string; machine: number; end: number; hon: number; ending: string; job: number; exams: [number, number, number][]; step: (number | null)[]; built: number[]; boosted: number[]; secs: number; bad: string[]; audits: number }
/** One run. `boosted`: the share of the time the lab was, from the first loop to the Machine, and from there to the ending. */
export async function play(who: string, seed: number, plan: string, J: Job = JOB, log = false): Promise<Out> {
  const [name, acc, how] = who.split(':') as [string, string?, string?], key = 'firstjob' + plan;
  OFF[key] = plan === 'today' ? [] : plan === 'gone' ? GONE : rules(J);
  const { L, S, done } = await load(key, [who, seed, JSON.stringify(J)].join('_').replace(/[^\w.]/g, ''), plan === 'job' && J.first ? { 'src/sim/cards.ts': draw(J) } : {});
  const P = S.PROFILES[name]!; if (acc) P.acc = +acc;
  if (how === 'scrape') for (const id of ['license', 'curators']) L.BUY[id]!.ok = () => false;
  const reveals: [number, string][] = [], grads: [number, number][] = [], step: (number | null)[] = [null, null, null, null], on = [0, 0], all = [0, 0];
  const s = S.run(name, 12, { seed, reveals, grads, watch: q => { const s = q as Own, i = s.machine ? 1 : 0;
    if (s.st.some(x => x.auto >= 3)) { all[i]!++; if ((s.boostT || 0) > 0) on[i]!++; }
    if (s.jobAt != null) { const n = (L as any).jobStepAt(s) as number; for (let j = 0; j <= n; j++) step[j] ??= s.t / 60; }
    if (how === 'stops' && s.st[0]!.auto >= 3 && (plan !== 'job' || s.jobAt != null)) P.bench = 0;
    if (log && Math.round(s.t) % 1200 === 0) console.log((s.t / 60).toFixed(0), 'depths', s.st.map(L.loopDepth).join(' '), '$' + L.fmt(s.c), 'last 12', (s.mine || []).map(l => l.reduce((a, b) => a + b, 0 as number)).join(' '), 'seen', (s.seen || []).join(' '));
    } }) as Own;
  const until = s.machineAt ?? s.t, bad = [...S.revealProblems(reveals, until, P.every), ...S.sprintProblems(reveals, s.machineAt, s.ended ? s.endedAt : null)];
  const seen = (s as any).examSeen || {};
  const o: Out = { who, seed, plan, machine: (s.machineAt ?? NaN) / 60, end: s.ended ? s.endedAt / 60 : NaN, hon: 100 * L.realShare(s), ending: L.ending(s), job: (s.jobAt ?? NaN) / 60, exams: grads.map(([t, k]) => [k, t / 60, seen[k]?.[1] ?? 0]), step, built: s.builtAt.map(t => t / 60), boosted: on.map((n, i) => 100 * n / Math.max(1, all[i]!)), secs: (s.jobSec || 0) / 60, bad, audits: s.audits };
  done(); return o;
}
export const line = (o: Out) => `${o.who.padEnd(17)} ${o.seed} ${o.plan.padEnd(5)} machine ${o.machine.toFixed(0)} end ${o.end.toFixed(0)} honesty ${o.hon.toFixed(1)} ${o.ending} boosted ${o.boosted.map(n => n.toFixed(0)).join('/')}% ladder ${o.step.map(t => t == null ? '-' : t.toFixed(0)).join('/')} exams ${o.exams.map(([k, t, n]) => k + '@' + t.toFixed(0) + (n ? '(' + n + ')' : '')).join(' ')}` + (o.bad.length ? '\n    ' + o.bad.join('\n    ') : '');
if (import.meta.url === 'file://' + process.argv[1]) {
  const a = process.argv.slice(2), opt = (k: string) => { const i = a.indexOf(k); return i >= 0 ? a.splice(i, 2)[1]! : ''; }, seeds = (opt('--seed') || '1,2,3').split(',').map(Number), set = opt('--set'), log = a.includes('--log');
  const J = { ...JOB } as Record<string, unknown>; for (const kv of set ? set.split(',') : []) { const [k, v] = kv.split('=') as [string, string]; if (!(k in J)) throw new Error('no setting ' + k); J[k] = Array.isArray(J[k]) ? v.split('/').map(Number) : typeof J[k] === 'number' ? +v : v; }
  for (const who of a[0]!.split(',')) for (const plan of (a[1] && !a[1].startsWith('--') ? a[1] : 'today,job').split(',')) for (const seed of seeds) console.log(line(await play(who, seed, plan, J as Job, log)));
}
