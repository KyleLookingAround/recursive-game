// Headless balance sim: four player profiles play the real rules on a fixed seed.
// node src/sim/sim.ts [profile|all] [traceEverySecs] [--seed N] [--json]
import * as L from './logic.ts';
import type { State } from './logic.ts';
import { D, Decimal, isFiniteNum } from './num.ts';
import type { Num } from './num.ts';
import { fileURLToPath } from 'node:url';
import { ACTS, markActs } from './acts.ts';
import { benchRoom, cheatShare } from './cards.ts';
import { ROUND, roundReady, roundsOn } from './rounds.ts';

/** The evals office's kept places, as a player who minds them picks (founder reviews of 21 Dec, 22:50, and 22 Dec, 01:30,
 *  brief T). A room about to graduate (its loop there or a step away) whose set is near EVALS.warn gets a place at once, the
 *  newest first; otherwise, every PICK.every seconds at most, the most leaked set past PICK.leak gets one. Each takes the place
 *  (`grads` false: a player who never graduates rooms, who only minds honesty) of the room that needs it least: never one still about to graduate; one that has graduated first, then the freshest. */
export const PICK = { every: 600, leak: 0.5, near: 0.4 };
const picked = new WeakMap<State, number>();
export function pickFour(s: State, grads = true) {
  if (!s.rooms.evals || !s.keep) return;
  for (let n = 0; n < s.keep.length; n++) {
    const G = L.derive(s), g = L.graduation(s, G), late = grads && !!s.machine;
    const soon = (k: number) => late && !g[k].done && !g[k].queued && s.st[k].auto >= 3 && G.loops[k] >= L.gradDepth(k, s) - 1;
    let k = L.newestFirst(s).find(k => s.st[k].built && soon(k) && s.leak[k] >= PICK.near && !L.kept(s, k) && !L.ordered(s, k)) ?? -1; const urgent = k >= 0;
    if (!urgent && s.t - (picked.get(s) ?? -Infinity) >= PICK.every - 1) { let w = PICK.leak;
      for (const x of s.st) if (x.built && !L.kept(s, x.k) && !L.ordered(s, x.k) && s.leak[x.k] > w) { w = s.leak[x.k]; k = x.k; } }
    const out = s.keep.filter(q => !soon(q)).sort((a, b) => +!g[a].done - +!g[b].done || s.leak[a] - s.leak[b])[0];
    if (k < 0 || out == null || !L.swapKept(s, k, out)) return;
    if (!urgent) picked.set(s, s.t);
  }
}
// which wage each hire pays (for the wage check before hiring)
const WAGE_OF: Record<string, string> = { graders: 'grader', engineers: 'eng', experts: 'expert', curators: 'curator' };
/** Whether the shopper buys a full room more desks: until the room is automated, and in the first room FIRST_DESKS times
 *  whenever that is (once it is automated, as low on the list as a hire there). The first rack opens automation at about
 *  4 minutes; without this the shopper stopped at four desks in the room that leads all game, where it always had six or
 *  more, and every ending came later for no reason of the rules'. */
export const FIRST_DESKS = 2;
export const wantsDesks = (x: L.Station) => x.auto < 1 || (x.k === 0 && x.lvl < FIRST_DESKS);
/** One shopping visit. `never`: what this player never does: 'picks' (never changes the evals office's kept sets) 'room:evals'
 *  (never builds it) or 'graduate' (so the kept sets are not picked for it). */
export function shop(s: State, never?: string[]) {
  if (!never?.includes('picks')) pickFour(s, !never?.includes('graduate'));
  for (let n = 0; n < 150; n++) {
    const G = L.derive(s); let best: (() => unknown) | null = null, bv: Decimal | null = null;
    const consider = (v: Num, fn: () => unknown) => { const d = D(v); if ((!bv || d.lt(bv)) && isFiniteNum(d)) { bv = d; best = fn; } };
    if (G.machineReady) { L.buildMachine(s); continue; }
    if (!s.machine && s.rooms.hall && L.machineRooms(s)) { // save up for the Machine, but keep automating the rooms while the next step is small change beside it
      const x = s.st.filter(x => L.autoOpen(s, x) && L.autoCost(x) < L.MACHINE_COST * L.SMALL_STEP).sort((a, b) => L.autoCost(a) - L.autoCost(b))[0];
      if (x && L.doAuto(s, x.k)) continue; break; }
    for (const id in L.ROOMS) if (L.roomAvail(s, id) && !never?.includes('room:' + id)) consider(L.ROOMS[id].cost * (id === 'hall' || id === 'lounge' ? 0.3 : 0.5), () => L.buildRoom(s, id));
    for (const nb of L.openPlots(s)) if (nb > 0) consider(L.BUILD(nb) * 0.6, () => L.build(s, nb));
    const wageOk = (w: number) => G.income.gt(w * 1.5) || G.gross.gt(50 * (G.wages + w));
    s.st.forEach((x, k) => { if (!x.built) return; const d = G.sd[k];
      if (L.autoOpen(s, x)) consider(L.autoCost(x) * 0.4, () => L.doAuto(s, k));
      if (L.BUY.res.ok(s, x) && wageOk(L.WAGE.res)) consider(L.costOf(s, 'res', k).mul(x.auto >= 1 ? 6 : 1), () => L.buy(s, 'res', k));
      if (L.BUY.agents.ok(s, x) && L.BUY.agents.room!(s, x) && !d!.gradingFull && !d!.agentsMoot) consider(L.costOf(s, 'agents', k).mul(G.computeRatio < 1 ? 8 : G.share < 1 ? 3 : 1), () => L.buy(s, 'agents', k));
      if (x.res >= L.cap.res(x) && wantsDesks(x) && L.BUY.desks.ok(s, x)) consider(L.costOf(s, 'desks', k).mul(x.auto >= 1 ? 6 : 1.2), () => L.buy(s, 'desks', k)); });
    // a rack with no power or water to run on would sit idle: buy the power or the cooling first
    const rackWant = G.computeRatio < 1 || (s.bots || 0) > G.botsOn || G.share < 0.6, powerFull = G.eDemand + L.RES.rackMW > G.eSupply, waterFull = G.wDemand + L.RES.rackL > G.wSupply, full = powerFull || waterFull;
    const w: Record<string, number> = { graders: G.share < 1 ? 0.6 : 4, tier: G.f < 0.7 ? 0.4 : 2, gradingRoom: s.graders >= L.cap.graders(s) ? 0.8 : 99,
      racks: full ? 99 : rackWant ? 0.5 : 3, bots: G.share < 1 ? 0.7 : 5, engineers: G.engEff < 1 ? 0.5 : 99, gens: G.powerEff < 1 || (rackWant && powerFull) ? 0.5 : 99,
      serverRoom: s.racks >= L.cap.racks(s) ? 0.8 : 99, powerRoom: s.gens >= L.cap.gens(s) ? 0.8 : 99,
      license: (G.dataEff < 1 || G.collapse > 0.3 || (s.data < 0.35 * G.dCap && G.dNeed > G.dSupply)) ? 0.5 : 99, curators: (G.dataEff < 1 || G.dNeed > G.dSupply || (G.f < 0.85 && G.clean < 0.3)) ? 0.6 : 99, crawler: G.dataEff < 1 ? 1.5 : 99,
      dataRoom: s.curators >= L.cap.curators(s) && G.dNeed > G.dSupply ? 1 : 99,
      chillers: G.coolEff < 1 || (rackWant && waterFull) ? 0.5 : 99, coolRoom: s.chillers >= L.cap.chillers(s) && G.coolEff < 1 ? 0.8 : 99, recyc: G.coolEff < 1 && s.chillers >= L.cap.chillers(s) ? 0.7 : 99,
      gpu: G.computeRatio < 1 || G.share < 0.7 ? 0.6 : 4,
      experts: s.machine ? 0.5 : 3, improve: s.machine && !L.machineCost(s).powerOk ? 4 : 0.6, fabs: 0.5, swarm: 0.5, probes: 0.5, shells: 0.5, omega: 0.5 };
    for (const id in w) { const u = L.BUY[id], none = null as unknown as L.Station; if (!u.ok(s, none) || (u.room && !u.room(s, none))) continue; if (L.WAGE[WAGE_OF[id]] && !wageOk(L.WAGE[WAGE_OF[id]])) continue; consider(u.cost(s, none).mul(w[id]), () => L.buy(s, id)); }
    if (!best || (best as () => unknown)() === false) break;
  }
}
/** One go at the bench, right `acc` of the time (or 'pass': every card passed as real, cheats and all): a round of the free flow, or the round that waits. Between rounds the cards are
 *  practice, off the record, so there is nothing to do: it returns no cards. */
export function benchRound(s: State, acc: number | 'pass') {
  const on = roundsOn(s); if (on && !roundReady(s)) return [];
  const b = L.built(s), n = on ? ROUND.cards : Math.min(3, b.length), items: L.GradeItem[] = [], G = L.derive(s);
  for (let i = 0; i < n; i++) { const k = benchRoom(s, b.map(y => y.k), L.rand(s), on ? items.map(x => x.k) : []); const hack = L.rand(s) < cheatShare(s, G, k), right = acc === 'pass' ? !hack : L.rand(s) < acc; items.push({ k, ok: right, hack, hackAccepted: hack && !right, catch: right && !!s.machine && L.rand(s) < 0.3 }); }
  L.gradeRound(s, items); return items;
}
/** Graduation, on a shopping visit before the shopper spends: every room that can graduate and is affordable leaves its
 *  room, the newest first (as the next goal names them), but never while the Machine is ready or being saved for, and never out of the price of the
 *  cheapest open training-room plot (builds and the Machine come first; founder brief 2 of 21 Dec, 12:11). */
export function graduateShop(s: State) {
  for (const k of L.newestFirst(s)) {
    const G = L.derive(s);
    if (!s.machine && (G.machineReady || (s.rooms.hall && L.machineRooms(s)))) return;
    const nb = G.nextBuild, keep = nb > 0 ? L.BUILD(nb) : 0;
    if (L.canGraduate(s, k) && s.c.gte(D(L.gradCost(s)).add(keep))) L.graduate(s, k);
  }
}
// grad: graduates rooms on a shopping visit (graduateShop). Casual and active do; so does the cheater (any boost it can
// take) and the careless player (taps whatever is offered). Idle stays the baseline that never does: it only buys what
// the shop list offers and never opens a room's sheet, where graduation is offered
interface Profile { every: number; bench: number; acc?: number | 'pass'; always?: boolean; grad?: boolean; }
export const PROFILES: Record<string, Profile> = { idle: { every: 1200, bench: 0, acc: 0 }, casual: { every: 600, bench: 60, acc: 0.7, grad: true }, active: { every: 30, bench: 1e9, acc: 0.8, grad: true }, cheater: { every: 300, bench: 60, acc: 'pass', grad: true }, // passes every card it is shown, cheats and all, for a minute each visit. Must end fooled
  careless: { every: 60, bench: 0, acc: 0.5, always: true, grad: true } }; // taps the bench without looking: right half the time. Must not end honest
// opts: { seed (default 1), trace (print every N seconds) }
// reveals: [game seconds, what] for each new thing shown (a beat, a training room, the Machine, an era)
// keepGoing: play on past the ending (the "Keep going" button) instead of stopping there
// never: what the player never does (shop())
// stop: end the run at the first game second this holds (tests: the cards seen when the Machine stands)
// grads: [game seconds, room index] for each graduation
// acts: the game second each act in ACTS (src/sim/acts.ts) first ends, null until it does
// watch: called after each game second, before its events are cleared (tests read the state there)
// cards: called after each bench round with the cards graded (tests count what a player met)
// marks: [game seconds, mark] for each compute mark the counter passes (COMPUTE_MARKS: alexnet, gpt3, line, frontier, beyond)
export function run(name: string, hours?: number, opts?: { seed?: number | null; trace?: number; reveals?: [number, string][]; grads?: [number, number][]; acts?: (number | null)[]; marks?: [number, string][]; watch?: (s: State) => void; cards?: (s: State, items: L.GradeItem[]) => void; keepGoing?: boolean; never?: string[]; stop?: (s: State) => boolean }) {
  opts = opts || {};
  const P = PROFILES[name], s = L.newState(0, opts.seed == null ? 1 : opts.seed), marks = opts.marks ? L.COMPUTE_MARKS() : []; let bl = 0;
  for (let t = 0; t < (hours || 12) * 3600; t++) {
    if (t < 240 || bl > 0 || P.bench >= 1e9 || P.always) { if (t % 4 === 0) { const items = benchRound(s, t < 240 ? 0.8 : P.acc || 0.8); if (opts.cards && items.length) opts.cards(s, items); } }
    if (bl > 0) bl--;
    if (t % P.every === 0 || t < 240) { if (P.grad) graduateShop(s); shop(s, P.grad ? opts.never : [...(opts.never || []), 'graduate']); bl = P.bench; }
    L.advance(s, 1000); // ten 0.1 s ticks
    if (opts.reveals) for (const e of s.events) { const what = e.type === 'reveal' ? e.msg + (s.rv['short:' + e.msg] ? ' (short)' : s.rv['own:' + e.msg] ? ' (own)' : '') : e.type === 'build' ? 'room ' + e.msg : e.type === 'auto' && e.msg.auto === 3 ? 'room ' + e.msg.k + ' loops' : e.type === 'machine' ? 'machine' : e.type === 'era' ? 'era ' + e.msg : e.type === 'graduate' ? 'room ' + e.msg + ' graduates'
      : e.type === 'room' ? e.msg + ' built' : e.type === 'refresh' ? 'refresh ' + e.msg : e.type === 'pick' ? 'pick ' + e.msg : null; if (what) opts.reveals.push([s.t, what]); }
    if (opts.grads) for (const e of s.events) if (e.type === 'graduate') opts.grads.push([s.t, e.msg]);
    if (opts.acts) markActs(s, opts.acts);
    while (marks.length && s.flops >= marks[0][1]) opts.marks!.push([s.t, marks.shift()![0]]);
    if (opts.watch) opts.watch(s);
    s.events.length = 0;
    if (opts.trace && t % opts.trace === 0) { const G = L.derive(s); console.log((t / 60) + 'm $' + L.fmt(s.c) + ' net ' + L.fmt(G.income) + ' wages ' + L.fmt(G.wages) + ' T ' + L.fmt(G.T) + ' share ' + G.share.toFixed(2) + ' cr ' + G.computeRatio.toFixed(2) + ' racks ' + s.racks + ' gens ' + s.gens + ' eng ' + s.engineers + ' gr ' + s.graders + ' tier ' + s.tier + ' | ' + L.built(s).map(x => x.k + ':' + L.fmt(x.T) + ' a' + x.auto + ' r' + x.res + ' ag' + x.agents).join(' ')); }
    if (s.ended && !opts.keepGoing) break;
    if (opts.stop?.(s)) break;
  }
  return s;
}
/** Every number in the state and in derive() that is not finite (NaN or ±Infinity), by path. The keep-going guard wants none. */
export function nonFinite(s: State): string[] {
  const bad: string[] = [];
  const walk = (v: unknown, path: string) => {
    if (typeof v === 'number') { if (!Number.isFinite(v)) bad.push(path + ' = ' + v); }
    else if (v instanceof Decimal) { if (!isFiniteNum(v)) bad.push(path + ' = ' + v); }
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, path + '.' + k);
  };
  walk({ ...s, events: [] }, 's'); walk(L.derive(s), 'G');
  return bad;
}
export const KEEP_GOING = { minutes: 600 };
export const REVEAL_RULES = { earlyMin: 40, minGap: 120, maxGapMin: 45, grindFrom: 150, grindGapMin: 15, visits: 2, sprintGapMin: 15 };
/** The reveal-gap check: early on (first earlyMin minutes) no two reveals within minGap seconds; and no stretch
 *  longer than maxGapMin minutes without one, from the start until `until` (game seconds). Returns the problems. */
export function revealProblems(all: [number, string][], until: number, every = 0): string[] {
  const list = all.filter(r => !r[1].startsWith('refresh ')); // a held-out set refreshed is a chore, not news (founder review of 21 Dec, 22:50)
  // spacing applies between beats (things the game puts on screen), except a beat a shortage opened ("data (short)") or the player's own step did ("build1 (own)";
  // founder brief O); rooms the player builds, a room starting its
  // loop, the Machine and eras count as something new for the long-gap rule only
  const bad: string[] = [], R = REVEAL_RULES, beat = new Set(L.BEATS.map(b => b.id)); let prev: [number, string] = [0, 'start'], prevBeat: [number, string] | null = null;
  for (const r of list) { if (r[0] > until) break;
    if (beat.has(r[1])) { if (r[0] < R.earlyMin * 60 && prevBeat && r[0] - prevBeat[0] < R.minGap - 1e-6) bad.push(`${r[1]} only ${(r[0] - prevBeat[0]).toFixed(1)} s after ${prevBeat[1]} at ${(r[0] / 60).toFixed(1)} min`); prevBeat = r; }
    if (r[0] - prev[0] > R.maxGapMin * 60) bad.push(`${((r[0] - prev[0]) / 60).toFixed(0)} min with nothing new before ${r[1]} at ${(r[0] / 60).toFixed(0)} min`);
    prev = r; }
  if (until - prev[0] > R.maxGapMin * 60 && isFinite(until)) bad.push(`${((until - prev[0]) / 60).toFixed(0)} min with nothing new after ${prev[1]}`);
  // the grind (founder brief 4 of 21 Dec, 12:11): from grindFrom minutes to the Machine, something new or a real choice (a
  // facility built, a room looping) at least every grindGapMin minutes, or, for a profile that shops every `every` seconds,
  // never more than REVEAL_RULES.visits of its visits if that is longer
  const gap = Math.max(R.grindGapMin * 60, R.visits * every) + 1; // a second of rounding: the shops' clock and the ticks'
  let last = R.grindFrom * 60, lastWhat = 'the start of the grind';
  for (const r of list) { if (r[0] <= last) continue; if (r[0] > until) break;
    if (r[0] - last > gap) bad.push(`${((r[0] - last) / 60).toFixed(0)} min with nothing new or to choose after ${lastWhat} (${(last / 60).toFixed(0)} min), before ${r[1]}`);
    last = r[0]; lastWhat = r[1]; }
  if (isFinite(until) && until > R.grindFrom * 60 && until - last > gap) bad.push(`${((until - last) / 60).toFixed(0)} min with nothing new or to choose before the Machine, after ${lastWhat}`);
  return bad;
}
/** The sprint (founder review of 21 Dec, 21:10, brief R): from the Machine to the ending never more than sprintGapMin
 *  minutes without something new: an era, a graduation, a room built or looping, a beat. A held-out set refreshed is a chore
 *  by then, and a change to the kept sets the player's own doing: neither is news, so neither counts. */
export function sprintProblems(list: [number, string][], machineAt: number | null, endedAt: number | null): string[] {
  if (machineAt == null || endedAt == null) return ['the run never reached the ' + (machineAt == null ? 'Machine' : 'ending')];
  const bad: string[] = []; let last = machineAt, lastWhat = 'the Machine';
  for (const [t, what] of [...list.filter(([t, w]) => t > machineAt && t <= endedAt && !/^(refresh|pick) /.test(w)), [endedAt, 'the ending'] as [number, string]]) {
    if (t - last > REVEAL_RULES.sprintGapMin * 60) bad.push(`${((t - last) / 60).toFixed(0)} min with nothing new after ${lastWhat} (${(last / 60).toFixed(0)} min), before ${what}`);
    last = t; lastWhat = what; }
  return bad;
}
// pull `--seed N` (default 1) out of the arguments; returns [seed, other args]
export function seedArg(argv: string[]): [number, string[]] { const a = argv.slice(), i = a.indexOf('--seed'); let seed = 1;
  if (i >= 0) { seed = +a[i + 1]; a.splice(i, 2); if (!Number.isInteger(seed) || seed < 0) throw new Error('--seed needs a whole number'); }
  return [seed, a]; }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [seed, rest] = seedArg(process.argv.slice(2)), json = rest.includes('--json'), args = rest.filter(a => a !== '--json' && a !== '--reveals' && a !== '--keep-going');
  if (rest.includes('--reveals')) { // the casual player's reveal timeline and the reveal-gap check; exits 1 on a problem
    const list: [number, string][] = [], s = run(args[0] || 'casual', 12, { seed, reveals: list });
    for (const [t, what] of list) if (t < 3600 * 6) console.log((t / 60).toFixed(1).padStart(6) + ' min  ' + what);
    const bad = [...revealProblems(list, s.machineAt ?? s.t, PROFILES[args[0] || 'casual'].every), ...sprintProblems(list, s.machineAt, s.ended ? s.endedAt : null)];
    console.log(bad.length ? 'reveal gaps: FAIL\n  ' + bad.join('\n  ') : 'reveal gaps: ok (one at a time early on, never ' + REVEAL_RULES.maxGapMin + ' min without something new before the Machine, never ' + Math.max(REVEAL_RULES.grindGapMin, REVEAL_RULES.visits * PROFILES[args[0] || 'casual'].every / 60) + ' min from ' + REVEAL_RULES.grindFrom + ' min, never ' + REVEAL_RULES.sprintGapMin + ' min from the Machine to the ending)');
    process.exit(bad.length ? 1 : 0);
  }
  if (rest.includes('--keep-going')) { // the keep-going guard: every profile plays on past the ending to 600 min; every number must stay finite. Exits 1 if not
    let bad = 0;
    for (const name of args[0] && args[0] !== 'all' ? [args[0]] : Object.keys(PROFILES)) {
      const s = run(name, KEEP_GOING.minutes / 60, { seed, keepGoing: true }), nf = nonFinite(s), G = L.derive(s);
      bad += nf.length;
      console.log(name.padEnd(8), String(seed).padStart(4), ' end', s.ended ? (s.endedAt / 60).toFixed(0) : '-', ' at', (s.t / 60).toFixed(0), 'min: T', L.fmt(G.T), '$' + L.fmt(s.c), '+' + L.fmt(G.realRate) + '/s',
        'machine', s.machine, nf.length ? ' FAIL not finite: ' + nf.slice(0, 5).join(', ') : ' finite ok');
    }
    process.exit(bad ? 1 : 0);
  }
  const which = args[0] || 'all', tr = +args[1] || 0, rows: object[] = [];
  const m = (t: number | null | undefined) => t == null ? '-' : (t / 60).toFixed(0);
  for (const name of which === 'all' ? Object.keys(PROFILES) : [which]) {
    const grads: [number, number][] = [], acts: (number | null)[] = ACTS.map(() => null), marks: [number, string][] = [], s = run(name, 12, { seed, trace: tr, grads, acts, marks });
    const r = (v: number | null) => v == null ? null : Math.round(v / 60);
    if (json) { rows.push({ profile: name, seed, machine: r(s.machineAt), end: s.ended ? r(s.endedAt) : null, outcome: L.ending(s), audits: s.audits }); continue; }
    console.log(name.padEnd(8), 'built:', s.builtAt.map(m).join('/'), '| acts', acts.map(m).join('/'), '| machine', m(s.machineAt), '| grads', grads.map(([t, k]) => k + '@' + m(t)).join(' ') || '-', '| eras', s.eraAt.slice(1).map(m).join('/'), '| end', s.ended ? m(s.endedAt) : 'no', '| T', L.fmt(L.totT(s)), '| aud', s.audits, '| hon', (L.realShare(s) * 100).toFixed(0) + '%', L.ending(s), '| staff', L.staff(s), 'racks', s.racks);
    console.log(''.padEnd(8), 'compute marks:', marks.map(([t, k]) => k + ' ' + m(t)).join(', ') || 'none'); // the minute the counter passes each (FLOP)
  }
  if (json) console.log(JSON.stringify(rows));
}
