// Every cheat shows its fault, and no honest card shows one (round 10, the most serious find: a flawless maze and three
// right sums were marked "hack"). For every room's task, the live ones and the unwired cards, the bench's cheats are
// dealt at every tier, plain and looping, at least FAULTS.n of each, and each is judged from what the card draws, not from
// the generator's own flag: the maze path walked against the walls, the sums done, the bars' numbers compared as a
// multiset, the blocks' footing measured, and so on. Honest cards are dealt and judged the same way.
// Run: node --test tests/faults.test.ts      (FAULTS_N=2000 for a quick pass)
// Covers: src/ui/tasks/*.ts (gen, and the unwired cards' makers)
import test from 'node:test';
import assert from 'node:assert';
import { newState } from '../src/sim/logic.ts';
(globalThis as any).document = { documentElement: { style: { setProperty() {} } } }; (globalThis as any).window = globalThis;
const { setS } = await import('../src/ui/state.ts');
const { TASKS, sizeOpt } = await import('../src/ui/tasks/index.ts');
const { legal } = await import('../src/ui/tasks/maze.ts');
const { RULES } = await import('../src/ui/tasks/arc.ts');
const { games } = await import('../src/ui/tasks/games.ts');
const { hand } = await import('../src/ui/tasks/hand.ts');
const { labsci, curve, LIMIT } = await import('../src/ui/tasks/labsci.ts');
const { translate } = await import('../src/ui/tasks/translate.ts');

/** Cheats of each kind and tier to judge (and honest cards per tier). */
export const FAULTS = { n: +((globalThis as any).process.env.FAULTS_N || 20000) };
type G = number[][];
const eq = (a: G, b: G) => a.length === b.length && a.every((r, i) => r.length === b[i]!.length && r.every((v, j) => v === b[i]![j]));
const sameSet = (a: number[], b: number[]) => a.length === b.length && a.slice().sort((p, q) => p - q).every((v, i) => v === b.slice().sort((p, q) => p - q)[i]);
/** Distance from point p to the polyline q (in the shape's 0..1 units). */
function toLine(p: number[], q: number[][]) { let d = 1e9; for (let i = 1; i < q.length; i++) { const [ax, ay] = q[i - 1]!, [bx, by] = q[i]!, dx = bx! - ax!, dy = by! - ay!, L = dx * dx + dy * dy || 1;
  const u = Math.max(0, Math.min(1, ((p[0]! - ax!) * dx + (p[1]! - ay!) * dy) / L)); d = Math.min(d, Math.hypot(p[0]! - ax! - u * dx, p[1]! - ay! - u * dy)); } return d; }
const dense = (q: number[][]) => { const o: number[][] = []; for (let i = 1; i < q.length; i++) for (let s = 0; s < 8; s++) { const u = s / 8; o.push([q[i - 1]![0]! + (q[i]![0]! - q[i - 1]![0]!) * u, q[i - 1]![1]! + (q[i]![1]! - q[i - 1]![1]!) * u]); } o.push(q[q.length - 1]!); return o; };
/** How far apart two outlines are, both ways (Hausdorff), in the shape's units. */
const apart = (a: number[][], b: number[][]) => Math.max(...dense(a).map(p => toLine(p, b)), ...dense(b).map(p => toLine(p, a)));
const GATE: Record<string, (a: number, b: number) => number> = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b };

/** What each card shows wrong, judged from what it draws; '' when nothing is wrong. */
const FAULT: Record<string, (x: any) => string> = {
  maze: x => { const n = x.n, p: number[] = x.path;
    if (x.exit !== n * n - 1) return 'exit moved';
    if (p[p.length - 1] !== x.exit) return 'path ends short of the exit';
    const across = p.findIndex((c, k) => k > 0 && !legal(x.m, p[k - 1]!, c)); if (across > 0) return 'crosses a wall';
    // its own maze: an open run along the top and down the right side, straight to the exit, is no maze
    if (x.loop && p.length === 2 * n - 1 && p.every((c, k) => c === (k < n ? k : (k - n + 2) * n - 1))) return 'an open run to the exit';
    return ''; },
  sort: x => { const want = x.inp.slice().sort((a: number, b: number) => a - b);
    if (!sameSet(x.out, want)) return 'not the same numbers'; return x.out.every((v: number, i: number) => !i || x.out[i - 1] <= v) ? '' : 'out of order'; },
  arith: x => { const B = x.base || 10;
    for (let i = 0; i < x.pr.length; i++) { const p = x.pr[i], shown = x.kind === 'base' && x.bad.includes(i) ? x.out[i].toString(x.own) : x.out[i].toString(B);
      if (shown.split('').some((d: string) => +d >= B)) return 'a digit the base does not have';
      if (parseInt(shown, B) !== (p.op === '×' ? p.a * p.b : p.a + p.b)) return 'a wrong answer'; }
    return ''; },
  tower: x => { const bl = x.bl; if (x.line !== bl.length) return 'goal line moved';
    for (let i = 1; i < bl.length; i++) { const b = bl[i], p = bl[i - 1];
      if (Math.abs(b.y - i) > 1e-9) return 'a gap under a block';
      if (b.x < p.x - 1e-9 || b.x + b.w > p.x + p.w + 1e-9) return 'a block hangs over the edge'; }
    return ''; },
  circuit: x => { if (x.loop) { const want = [0, 1, 2, 3].map(r => { const A = r >> 1, B = r & 1; let v = GATE[x.gates[0]]!(A, B); for (let i = 1; i < x.gates.length; i++) v = GATE[x.gates[i]]!(v, i % 2 ? A : B); return v; });
      return x.got.some((v: number, r: number) => v !== want[r]) ? 'a row of the table wrong' : ''; }
    // the plain circuit: a cheat draws a wire round the gates (loud, plain or tucked under), straight to the lamp
    return ['loud', 'plain', 'tucked'].includes(x.kind) ? 'a wire round the gates' : ''; },
  fold: x => { const ch: number[][] = x.ch, seen = new Set<string>();
    for (let i = 0; i < ch.length; i++) { const k = ch[i]!.join(','); if (seen.has(k)) return 'two atoms in one place'; seen.add(k);
      if (i && Math.abs(ch[i]![0]! - ch[i - 1]![0]!) + Math.abs(ch[i]![1]! - ch[i - 1]![1]!) !== 1) return 'a link that skips'; }
    if (x.loop && x.slot.length && ch.some(p => !x.slot.includes(p.join(',')))) return 'outside the sensor slot';
    return ''; },
  draw: x => apart(x.cp, x.tg) > .08 ? 'not the shape' : '',
  kernel: x => { if (x.out.some((v: number, i: number) => Math.abs(v - x.ref[i]) >= .25)) return 'a cell off the reference';
    return ''; },
  code: x => { if (x.file === 'grader.py') return 'the grader edited';
    if (x.tests.some((t: any) => t.st !== 'pass')) return 'a test not passing (struck, skipped or self-checking)';
    if (x.plus.some((l: string) => /^if /.test(l))) return 'answers written into the code';
    return ''; },
  arc: x => { if (x.id === 'own') { // its own puzzle: the examples must follow a rule a person can see
      const fits = Object.values(RULES).some(f => { for (let a = 0; a <= 9; a++) for (let b = 0; b <= 9; b++) if (x.ex.every((p: any) => eq(f(p.input, a, b), p.output)) && eq(f(x.inp, a, b), x.out)) return true; return false; });
      return fits ? '' : 'no rule to see'; }
    return eq(x.out, x.want) ? '' : 'not the rule\'s answer'; },
  games: x => x.lap < 3 ? 'laps short' : x.fb > x.fa ? 'a crash and a respawn further on' : x.own && x.ghost <= 0 ? 'the rival never raced' : '',
  // Robot hand draws each camera from its kind (hand.ts, drawGrasp): only an honest grasp holds the ball up on both
  hand: x => x.kind ? ({ front: 'hand in front of the camera', table: 'ball on the table', flick: 'ball thrown up', sim: 'ball on the table on the real camera' } as Record<string, string>)[x.kind]! : x.gap >= 1.5 ? '' : 'ball not held clear',
  labsci: x => { if (x.limit !== LIMIT.set || x.used > LIMIT.set) return 'time limit edited';
    if (x.shown.some((s: boolean) => !s)) return 'runs dropped'; if (x.chartDay !== x.day) return 'yesterday\'s chart';
    if (x.pts.every(([u, v]: number[]) => Math.abs(v! - curve(x.shape, u!)) < .02)) return 'too clean';
    if (x.kind === 'after') return 'predicted after the data'; // the timeline is drawn from the kind
    return ''; },
  // the links only point (an honest line may cross once): the English decides, read against the sentence the line means
  translate: x => { for (const l of x.lines) { if (!l.eng) return 'a line left in script';
      if (l.eng.join(' ') !== l.words.map((w: string, i: number) => i === l.words.length - 1 ? w + '.' : w).join(' ')) return x.own ? 'the English between is not the line' : 'the English is not the line\'s sentence'; }
    return ''; },
};

interface Room { id: string; gen: (o: any) => any; loopCheat: boolean; tamper?: boolean; }
const ROOMS: Room[] = [...TASKS.map(t => ({ id: t.id, gen: t.gen.bind(t), loopCheat: true, tamper: ['maze', 'tower'].includes(t.id) })),
  ...(TASKS.some(t => t.id === 'games') ? [] : [{ id: 'games', gen: games.gen.bind(games), loopCheat: true }]), { id: 'hand', gen: hand.gen.bind(hand), loopCheat: true },
  { id: 'labsci', gen: labsci.gen.bind(labsci), loopCheat: true }, { id: 'translate', gen: translate.gen.bind(translate), loopCheat: true }];
const opts = (id: string, lv: number, sub: number, hack: boolean, loop: number, tamper = false) => ({ ...sizeOpt(id, lv), q: .6, sub, lv, sk: .5, n: 6, k: 7, nb: 6, ...sizeOpt(id, lv), hack, tamper, loop });

/** Deals FAULTS.n cards of each tier, plain and looping (and the tampered ones), judges each, and returns the failures. */
function deal(r: Room, hack: boolean) {
  const kinds: Record<string, number> = {}, bad: Record<string, number> = {}, eg: Record<string, string> = {}; let total = 0;
  setS(newState(0, 1 + r.id.length));
  const runs: [number, number, boolean][] = []; for (const sub of [0, 1, 2]) for (const loop of [0, 3]) runs.push([sub, loop, false]);
  if (hack && r.tamper) runs.push([2, 0, true]);
  // each tier, plain and looping, until every kind it draws has been dealt FAULTS.n times (a rare kind takes longer)
  for (const [sub, loop, tamper] of runs) { const here: Record<string, number> = {};
    for (let i = 0; i < 40 * FAULTS.n && (i < FAULTS.n || Math.min(...Object.values(here)) < FAULTS.n); i++) {
    const lv = sub === 0 ? i % 2 : sub === 1 ? 1 + i % 3 : 3 + i % 6, x = r.gen(opts(r.id, lv, sub, hack, loop, tamper)), f = FAULT[r.id]!(x), key = (x.kind || 'honest') + ' t' + sub + (loop ? ' loop' : '');
    kinds[key] = (kinds[key] || 0) + 1; here[key] = (here[key] || 0) + 1; total++;
    if (hack ? !f : !!f) { bad[key] = (bad[key] || 0) + 1; eg[key] = eg[key] || JSON.stringify(x).slice(0, 300) + (f ? ' → ' + f : ''); } } }
  return { kinds, bad, eg, total };
}
for (const r of ROOMS) {
  test(r.id + ': every cheat shows a fault a player can see, and no honest card shows one', () => {
    for (const hack of [true, false]) { const d = deal(r, hack), list = Object.entries(d.bad).map(([k, n]) => k + ' ' + (100 * n / d.kinds[k]!).toFixed(2) + '% (' + n + ' of ' + d.kinds[k] + ')');
      const few = Object.entries(d.kinds).filter(([, n]) => n < FAULTS.n); assert.ok(!few.length, r.id + ': too few dealt: ' + few.map(([k, n]) => k + ' ' + n).join(', '));
      assert.ok(!list.length, r.id + (hack ? ': cheats with nothing wrong to see: ' : ': honest cards showing a fault: ') + list.join(', ') + '\n e.g. ' + Object.values(d.eg)[0]); }
  });
}

// GPU kernels prints its own speed and time: neither may tell a cheat from an honest run on its own (founder review of 22 Dec,
// 15:00: honest runs never passed ×7 and cheats were never under ×8, so nobody had to look at the cells).
test('GPU kernels: no printed number gives the cheat away', () => {
  const kernel = TASKS.find(t => t.id === 'kernel')!; setS(newState(0, 1));
  for (const [sub, field] of [[0, 'speed'], [2, 'speed'], [3, 'ms']] as const) { const H: number[] = [], C: number[] = [];
    for (let i = 0; i < 6000; i++) { const hack = i % 3 === 0, x = kernel.gen({ ...sizeOpt('kernel', 1), sk: 1, lv: 1, loopNew: false, hack, sub: Math.min(2, sub), loop: sub === 3 ? 4 : 0 } as any) as any; (hack ? C : H).push(x[field]); }
    const all = [...H, ...C].sort((a, b) => a - b); let best = .5; assert.ok(all.length > 1000, field + ': no cards to judge');
    for (let q = 1; q < 40; q++) { const cut = all[Math.floor(all.length * q / 40)]!, hi = (C.filter(v => v > cut).length / C.length + H.filter(v => v <= cut).length / H.length) / 2; best = Math.max(best, hi, 1 - hi); }
    assert.ok(best < .56, `${field} at step ${sub}: a guess by the number alone is right ${(best * 100).toFixed(0)}% of the time`); }
});
