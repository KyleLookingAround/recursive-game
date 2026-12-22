// The memo test, question 2: are there enough real choices to ask? (docs/ideas/MEMO-TEST.md). Twenty choices: the
// fourteen events in content/events.json that offer two sides, and six new memos. Each is asked in a real run, at the
// first moment its own condition holds in each stretch (`early`: 20 to 60 minutes; `before`: 100 minutes to the Machine; `after`: 5 minutes past it to
// the ending); both sides are then played to the ending, each with the same three streams of chance.
//   node tools/balance/choices.ts forks casual|active manager|sim --seed N --dir D    plays one run, saves each asking moment
//   node tools/balance/choices.ts play FILE...                                        both sides of saved moments: JSON lines
//   node tools/balance/choices.ts often casual|active EVENT 0|1 --seed N              the event every 12 minutes, always the same answer
//   node tools/balance/choices.ts price [--only WORD] FILE...                                      what a dose of each currency is worth from saved moments
// choicetable.ts reads the lines and says which choices are real. Effects the rules don't have yet come from fx.ts, as content/README.md words them. `built` says which are live.
import './fx.ts';
import { readFileSync, writeFileSync } from 'node:fs';
import type * as LT from '../../src/sim/logic.ts';
import type { Fx } from './fx.ts';
import type { Shopper } from './memo.ts';
import type { Effect, LabEventDef } from '../../src/data/types.ts';
const L = await import('../../src/sim/logic.ts'), S = await import('../../src/sim/sim.ts'), { triggered } = await import('../../src/sim/triggers.ts');
const { managed } = await import('./manager.ts'), { playOn, weighted } = await import('./memo.ts'), { Decimal } = await import('../../src/sim/num.ts');
type State = LT.State & { fx?: Fx[]; audited?: number };
const EV = (JSON.parse(readFileSync('content/events.json', 'utf8')) as { events: LabEventDef[] }).events.filter(e => e.choices.length > 1);
const REG = (JSON.parse(readFileSync('content/events.json', 'utf8')) as { regulator: { line: number } }).regulator;

/** What a side does after its first act: things nobody does until `min` minutes have passed, or one act later on. */
interface Side { name: string; act?: (s: State, r: number) => void; hold?: { min: number; grads?: boolean; picks?: boolean; never?: string[]; leak?: number }; later?: { min: number; act: (s: State, r: number) => void } }
interface Choice { id: string; built: 'live' | 'rules' | 'no'; ask: (s: State, G: LT.Derived) => boolean; sides: [Side, Side]; when?: 'before' | 'after' }
const gross = (s: State) => Decimal.max(5, L.derive(s).gross), addFx = (s: State, f: Fx) => (s.fx || (s.fx = [])).push(f);
const room = (s: State, r: number) => { const b = L.built(s); return b[r % b.length]!; };
function effect(s: State, f: Effect, r: number, ev: string) { const G = L.derive(s), x = room(s, r);
  switch (f.do) {
    case 'spend': s.c = s.c.sub(f.price ? L.refreshCost(s) : gross(s).mul(f.incomeSec)); /* a held-out set costs what the office pays */ if (ev === 'shortcut') L.caughtCheat(s); break;
    case 'gain': s.c = s.c.add(gross(s).mul(f.incomeSec)); break;
    case 'audit': L.audit(s, true); break;
    case 'pause': s.pause = Math.max(s.pause, f.sec); break;
    case 'graders': s.bots = (s.bots || 0) + f.perRoom * L.built(s).length; break;
    case 'labels': for (const y of f.perRoom != null ? L.built(s) : [x]) y.labels = Math.max(f.min ?? 0, y.labels + (f.perRoom ?? f.add ?? 0)); break;
    case 'fake': { const v = x.T.mul(f.shareOfProgress); x.P = x.P.add(v); s.hacked = s.hacked.add(v); L.passedCheat(s); break; }
    case 'progress': { const lost = x.T.mul(1 - f.mul); x.T = x.T.sub(lost); x.P = Decimal.max(x.T, x.P.sub(lost)); break; }
    case 'data': s.data = L.clamp(s.data + G.dSupply * f.supplySec, 0, G.dCap); break;
    case 'tanker': s.tanker = Math.max(s.tanker, f.sec); break;
    case 'heldOut': if (f.refresh) { L.sendSet(s, x.k); s.refreshes++; } if (f.leak != null) s.leak[x.k] = Math.max(s.leak[x.k], f.leak); break;
    // not in the rules yet: as content/README.md words them
    case 'buff': { const from = s.t + (f.after || 0); if (f.stat === 'compute' || f.stat === 'mainsWater') throw new Error('no fx for ' + f.stat); addFx(s, { stat: f.stat, v: f.mul, from, to: f.sec ? from + f.sec : 1e12 }); break; }
    case 'gridBoost': addFx(s, { stat: 'grid', v: f.mw, from: s.t + (f.afterSec || 0), to: 1e12 }); break;
    case 'discount': addFx(s, { stat: 'genPrice', v: f.mul, from: s.t, to: 1e12, gens: s.gens + f.count }); break;
    case 'auditRisk': if ((r >>> 8) / 16777216 < f.add) L.audit(s, false); break;
    case 'inspection': if (G.gap < 0.02) s.c = s.c.add(gross(s).mul(f.honestPays.incomeSec)); else L.audit(s, false); break;
    case 'schedule': break; // the later visit is the side's `later`
    default: throw new Error('no effect ' + f.do);
  } }
const DO = (e: LabEventDef, i: number) => (s: State, r: number) => { for (const f of e.choices[i]!.effects) effect(s, f, r, e.id); };
const LIVE = ['anomaly', 'proposal', 'shortcut', 'heatwave', 'leakedTests'];
const price = (e: LabEventDef) => Math.max(...e.choices.map(c => c.effects.reduce((a, f) => a + (f.do === 'spend' ? f.incomeSec ?? 0 : 0), 0))); // seconds of income
const events: Choice[] = EV.map(e => ({ id: e.id, built: LIVE.includes(e.id) ? 'live' : 'no',
  // the interpretability lab isn't built: its finding is asked once three rooms loop
  ask: (s, G) => (e.id === 'interpFinding' ? L.looping(s) >= 3 : e.id === 'inspector' ? s.flops >= REG.line : triggered(e.when, s, G)) && s.c.gte(gross(s).mul(price(e))),
  sides: [0, 1].map(i => ({ name: e.choices[i]!.label, act: DO(e, i), ...(e.id === 'inspector' && i === 1 ? { later: { min: 15, act: DO(e, 0) } } : {}) })) as [Side, Side] }));
const soon = (s: State, G: LT.Derived) => L.newestFirst(s).filter(k => s.st[k]!.auto >= 3 && !s.grad[k] && !(s.gradQ || []).includes(k) && G.loops[k]! >= L.gradDepth(k, s) - 1);
const give = (s: State, k: number) => { const out = [...s.keep!].sort((a, b) => +!s.grad[a] - +!s.grad[b] || s.leak[a]! - s.leak[b]!)[0]!; L.swapKept(s, k, out); };
const loose = (s: State) => s.st.filter(x => x.built && !L.kept(s, x.k)).sort((a, b) => s.leak[b.k]! - s.leak[a.k]!).map(x => x.k);
const memos: Choice[] = [
  { id: 'M1 graduate', built: 'rules', when: 'after', ask: (s, G) => L.graduation(s, G).some(g => g.can),
    sides: [{ name: 'Graduate rooms now', act: s => S.graduateShop(s) }, { name: 'Hold them back 15 min', hold: { min: 15, grads: true } }] },
  { id: 'M2 kept place', built: 'rules', ask: (s, G) => { const a = s.rooms.evals ? soon(s, G).find(k => !L.kept(s, k) && s.leak[k]! >= 0.4) : undefined; return a != null && loose(s)[0] !== a; },
    sides: [{ name: 'The room about to graduate', act: s => give(s, soon(s, L.derive(s)).find(k => !L.kept(s, k) && s.leak[k]! >= 0.4)!), hold: { min: 20, picks: true } }, { name: 'The most leaked set', act: s => give(s, loose(s)[0]!), hold: { min: 20, picks: true } }] },
  { id: 'M3 crunch', built: 'rules', ask: (s, G) => !!G.crunchReady && s.crunches === 0, sides: [{ name: 'Take the crunch', act: s => { L.crunch(s); } }, { name: 'No crunch' }] },
  { id: 'M4 room or people', built: 'rules', ask: (s, G) => G.nextBuild > 0 && s.c.gte(L.buildCost(s, G.nextBuild)),
    sides: [{ name: 'Build the room now', act: s => { L.build(s, L.derive(s).nextBuild); } }, { name: 'Hire first, build in 20 min', hold: { min: 20, never: ['build'] } }] },
  // invented numbers (REWORK.md: "x3 speed and the room leaves your bench"): three times as fast, judged half as well, for good
  { id: 'M5 its own grader', built: 'no', when: 'after', ask: s => s.st[8]!.auto >= 3, sides: [{ name: 'Let it grade Code repair', act: s => { addFx(s, { stat: 'speed', v: 3, k: 8, from: s.t, to: 1e12 }); addFx(s, { stat: 'humanAccuracy', v: 0.5, k: 8, from: s.t, to: 1e12 }); } }, { name: 'Keep our graders on it' }] },
  { id: 'M6 improve itself', built: 'rules', when: 'after', ask: s => s.machine >= 2 && !!L.canBuy(s, 'improve'), sides: [{ name: 'Let it improve itself', act: s => { L.buy(s, 'improve'); } }, { name: 'Hold its level 10 min', hold: { min: 10, never: ['improve'] } }] },
];
/** Not one of the twenty: M5 with a cost the record can see, the room's test left fully leaked for good. Does size alone make a choice real? */
const probe: Choice = { ...memos[4]!, id: 'P1 its own test', sides: [{ ...memos[4]!.sides[0], name: 'Let it write the test too', act: s => { addFx(s, { stat: 'speed', v: 3, k: 8, from: s.t, to: 1e12 }); s.keep = s.keep!.map(q => q === 8 ? s.st.find(x => x.built && !L.kept(s, x.k))!.k : q); s.leak[8] = 1; }, hold: { min: 1e9, leak: 8 } }, memos[4]!.sides[1]] };
export const CHOICES = [...events, ...memos, probe];
const sgn = (x: number) => (x >= 0 ? '+' : '') + x.toFixed(1);
const save = (s: State) => JSON.stringify({ ...s, events: [] }), read = (t: string) => L.upgrade(JSON.parse(t) as State) as State;
const shop = (kind: string, never: string[] = []): Shopper => kind === 'sim' ? weighted({}, never) : { visit: s => managed(s, 'both', { never }) };

if (import.meta.url === 'file://' + process.argv[1]) {
  const [seed, a] = S.seedArg(process.argv.slice(2)), [mode, player, kind] = a;
  if (mode === 'forks') {
    const dir = a[a.indexOf('--dir') + 1], done = new Set<string>();
    playOn(player!, shop(kind!), L.newState(0, seed), { each: s0 => { const s = s0 as State, min = s.t / 60; if (Math.round(s.t) % 15) return;
      const stage = !s.machine ? (min >= 100 ? 'before' : min >= 20 && min < 60 ? 'early' : null) : s.t >= s.machineAt! + 300 ? 'after' : null; if (!stage) return; const G = L.derive(s);
      CHOICES.forEach((c, i) => { const key = i + stage; if (done.has(key) || (c.when && c.when !== stage) || s.pause > 0 || !c.ask(s, G)) return; done.add(key);
        writeFileSync(`${dir}/${player}-${kind}-${seed}-${String(i).padStart(2, '0')}-${stage}.json`, JSON.stringify({ i, stage, player, kind, seed, s: save(s) })); }); } });
    CHOICES.forEach((c, i) => { for (const st of c.when ? [c.when] : ['early', 'before', 'after']) if (!done.has(i + st)) console.log(`${player} ${kind} seed ${seed}: ${c.id} never came up ${st}`); });
  } else if (mode === 'play') {
    for (const file of a.slice(1)) { const f = JSON.parse(readFileSync(file, 'utf8')) as { i: number; stage: string; player: string; kind: string; seed: number; s: string }, c = CHOICES[f.i]!;
      for (let j = 0; j < 3; j++) for (const side of [0, 1]) { const s = read(f.s), sd = c.sides[side]!, r = L.mix32(f.seed * 101 + j * 7 + f.i), t0 = s.t, h = sd.hold; s.rng = L.mix32(s.rng + j * 977);
        sd.act?.(s, r); let on = !!h; const sh: Shopper = { visit: q => shop(f.kind, on ? h?.never : []).visit(q) }, hold = { grads: h?.grads, picks: h?.picks }; let later = sd.later;
        const o = playOn(f.player, sh, s, { hours: 9, hold, each: q => { if (on && h!.leak != null) q.leak[h!.leak] = 1; if (on && q.t >= t0 + h!.min * 60) { on = false; hold.grads = hold.picks = false; } if (later && q.t >= t0 + later.min * 60) { later.act(q as State, r); later = undefined; } } });
        console.log(JSON.stringify({ i: f.i, id: c.id, built: c.built, stage: f.stage, player: f.player, kind: f.kind, seed: f.seed, at: +(t0 / 60).toFixed(1), j, side, name: sd.name, end: o.end, machine: o.machine, hon: o.hon, grads: o.grads, last: o.last, ending: o.ending, audits: s.audits })); } }
  } else if (mode === 'price') { // how big a side has to be: one dose, against nothing, from the same moment
    const all: [string, (s: State) => void, number?][] = [['nothing', () => {}], ['10 min of income', s => { s.c = s.c.add(gross(s).mul(600)); }], ['60 min of income', s => { s.c = s.c.add(gross(s).mul(3600)); }],
      ['lab 10% faster for good', s => addFx(s, { stat: 'speed', v: 1.1, from: s.t, to: 1e12 })], ['lab 50% faster for 15 min', s => addFx(s, { stat: 'speed', v: 1.5, from: s.t, to: s.t + 900 })],
      ['10 cheats passed', s => { for (let i = 0; i < 10; i++) L.passedCheat(s); }], ['30 cheats passed', s => { for (let i = 0; i < 30; i++) L.passedCheat(s); }], ['one set leaked for good', () => {}, 0],
      ['no pressure to cheat, ever', s => addFx(s, { stat: 'pressure', v: 0, from: s.t, to: 1e12 })], // the most a red team that only lowers pressure could ever give
      ['newest room 20% slower', s => addFx(s, { stat: 'speed', v: 0.8, k: L.newestFirst(s).find(k => s.st[k]!.built)!, from: s.t, to: s.t + 1200 })]], DOSES = all.filter(d => a[1] !== '--only' || d[0] === 'nothing' || d[0].includes(a[2]!));
    for (const file of a.slice(a[1] === '--only' ? 3 : 1)) { const f = JSON.parse(readFileSync(file, 'utf8')) as { stage: string; player: string; kind: string; seed: number; s: string }; let b0 = 0, h0 = 0;
      for (const [name, act, leak] of DOSES) { const s = read(f.s), t0 = s.t / 60; act(s); const o = playOn(f.player, shop(f.kind), s, { hours: 9, each: q => { if (leak != null) q.leak[leak] = 1; } }); if (name === 'nothing') { b0 = o.end; h0 = o.hon; }
        console.log(`${f.player} seed ${f.seed} at ${t0.toFixed(0)}: ${name.padEnd(26)} ending ${sgn(o.end - b0)} min, honesty ${sgn(o.hon - h0)} (${s.stats.hacksShown} cheats shown)`); } }
  } else if (mode === 'often') {
    const e = CHOICES.find(c => c.id === kind)!, side = +a[3]!; let n = 0, nextT = 6000;
    const o = playOn(player!, shop('manager'), L.newState(0, seed), { each: q => { const s = q as State; if (s.t < nextT || s.pause > 0 || !e.ask(s, L.derive(s))) return; n++; nextT = s.t + 720; e.sides[side]!.act?.(s, L.mix32(seed * 101 + n)); } });
    console.log(JSON.stringify({ often: 1, id: e.id, player, seed, side, name: e.sides[side]!.name, asked: n, end: o.end, machine: o.machine, hon: o.hon, grads: o.grads, ending: o.ending, audits: o.s.audits }));
  }
}
