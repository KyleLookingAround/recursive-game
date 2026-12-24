// Play one scripted strategy on the real rules and measure what happened.
// Used by run.ts (scenario files) and search.ts (sweeps). Pure: no files, no printing.
import type * as LT from '../../src/sim/logic.ts';
import type * as ST from '../../src/sim/sim.ts';
import { D, Decimal, isFiniteNum, toNum } from '../../src/sim/num.ts';
import type { Num } from '../../src/sim/num.ts';
import { kindFor, nextCard } from '../../src/sim/cards.ts';
import type { Dealt } from '../../src/sim/cards.ts';
import { ROUND, roundReady, roundsOn } from '../../src/sim/rounds.ts';
import { buildShed, shedOpen } from '../../src/sim/workshop.ts';
type L = typeof LT; type S = typeof ST; type State = LT.State;

export interface Strategy {
  /** Shopping: every `every` game seconds (and every second for the first `intro` seconds, like the sim). */
  shop?: { every: number; policy?: 'sim' | 'tuned' | 'cheapest' | 'none'; weights?: Record<string, number>; never?: string[]; intro?: number; agentsIfJudged?: boolean; agentsPastGrading?: boolean }; // skipping agents past grading is now the default; agentsPastGrading buys them anyway (the old shopper)
  /** Bench grading: a round every `every` s, for `window` s after each shop (Infinity = always). */
  bench?: { every?: number; window?: number; policy: 'acc' | 'blind' | 'perfect'; acc?: number | 'pass' };
  /** Lab events, as parts/bench_events.js plays them (a random eligible one every 240–420 s once revealed). */
  events?: { redTeam?: 'patch' | 'ignore'; anomaly?: 'audit' | 'ride'; proposal?: 'accept' | 'review' };
  /** Banked time: the player is present `session` s, then away `away` s (banked, capped at `cap`); spends the bank at `speed`× while present. */
  bank?: { session: number; away: number; cap: number; speed: number; realShopEvery: number; pauseOnShortage?: boolean };
}
export interface Scenario { name?: string; seed?: number; hours?: number; stopAt?: 'machine'; start?: { save?: string; gen?: number; minutes?: number }; strategy: Strategy; knobs?: Record<string, number>; }
export interface Result {
  machine: number | null; end: number | null; outcome: LT.Ending; honesty: number; audits: number; hacked: number;
  T: number; T0: number; money: number; // capability (real progress) at the end and at the start, money at the end
  shortage: { data: number; power: number; water: number; compute: number; unpaid: number; paused: number }; // fraction of game time
  noPower: number; // fraction of game time short of power while nothing on sale would add any
  powerCost: number; // what being short of power costs: how deep times how long, as a fraction of the time played
  shortPre: { data: number; power: number; water: number }; // minutes of each shortage before the Machine
  share3hMin: number | null; shareLow: number; // min judged share from 3 h to the Machine; minutes below 10% before the Machine
  roomLag: (number | null)[]; // minutes from a room's build to its Loop
  spend: Record<string, { n: number; spent: number; dead: number }>; // per purchase id; dead = buys with no immediate effect on any rate
  realMinutes?: number; sessions?: number; // banked-time profiles: real minutes of play, and check-ins
  final: State;
}

const ENABLERS = new Set(['room:servers', 'room:power', 'room:break', 'room:hall', 'room:lounge', 'room:data', 'room:cooling', 'desks', 'gradingRoom', 'serverRoom', 'powerRoom', 'dataRoom', 'coolRoom', 'tier']);
// what a purchase can move: the lab's rates, and each room's own (an agent in a young room speeds it toward its next step, too little to show in a late lab's total)
const sig = (G: LT.Derived) => [toNum(G.realRate), toNum(G.income), G.J, G.compute, G.dSupply, G.eSupply, G.wSupply, G.dataEff, G.powerEff, G.coolEff, ...G.sd.map(d => d ? toNum(d.realRate) : 0)].map(v => +v.toPrecision(9)).join();

export function play(L: L, S: S, sc: Scenario, startState?: State): Result {
  const st = sc.strategy, seed = sc.seed ?? 1, secs = (sc.hours ?? 12) * 3600;
  const s: State = startState ?? L.newState(sc.start?.gen ?? 0, seed);
  const spend: Result['spend'] = {};
  const sh = { every: 600, policy: 'sim' as const, intro: 240, ...st.shop };
  const bench = st.bench ? { every: 4, window: 60, acc: 0.8, ...st.bench } : null;
  const t0 = s.t, T0 = toNum(L.totT(s));
  const intro = () => s.t < 240; // the intro's 4 minutes of grading are the game's first 4 minutes, not the scenario's (a save starts past them)
  // wrap buy/build/auto so every purchase is logged with whether it changed any rate at once
  const log = (id: string, fn: () => boolean): boolean => { const c0 = s.c, g0 = sig(L.derive(s)); const ok = fn(); if (!ok) return false;
    const e = spend[id] || (spend[id] = { n: 0, spent: 0, dead: 0 }); e.n++; e.spent += toNum(c0.sub(s.c)); if (!ENABLERS.has(id) && sig(L.derive(s)) === g0) e.dead++; return true; };
  const shopOnce = () => {
    if (sh.policy === 'none') return;
    if (sh.policy === 'sim') { // the sim's own shopper, logged through a proxy on buy()
      const n0 = new Map(Object.keys(L.BUY).map(id => [id, 0]));
      const before = snapshot(s); S.shop(s); diffLog(before, s, spend, n0); return; }
    if (sh.policy === 'cheapest') return cheapest(L, S, s, log, sh.never || []);
    tuned(L, S, s, log, sh.weights || {}, sh.never || [], !!sh.agentsPastGrading);
  };
  let bl = 0, evNext = 120, evRevealed = -1;
  const short = { data: 0, power: 0, water: 0, compute: 0, unpaid: 0, paused: 0 }, shortPre = { data: 0, power: 0, water: 0 }; let shareMin: number | null = null, shareLow = 0;
  const autoAt: Record<number, number> = {}; let noPower = 0, powerCost = 0;
  const powerSold = () => ['gens', 'powerRoom', 'swarm', 'shells'].some(id => L.BUY[id].ok(s, null as unknown as LT.Station)) || L.roomAvail(s, 'power'); // what adds power (derive(): eSupply), affordable or not
  // banked time: `present` counts down the session; away time is banked; while present, ticks run `speed` per real second
  const bk = st.bank; let bank = 0, present = bk ? bk.session : Infinity, realT = 0, sinceShop = 0, sessions = 1, hold = 0, wasShort = false;
  for (let i = 0; s.t - t0 < secs; i++) {
    const t = Math.round(s.t - t0); // whole seconds (the 0.1 s ticks drift by rounding)
    if (bk) { // one loop step = one real second
      if (present <= 0) { bank = Math.min(bk.cap, bank + bk.away); present = bk.session; sessions++; } // away (banked), then back
      present--; realT++; sinceShop++;
      // with pauseOnShortage, fast-forward drops to ×1 for 5 s when a shortage starts, and the player shops at once
      const G0 = L.derive(s), isShort = !!bk.pauseOnShortage && (G0.dataEff < 1 || G0.powerEff < 1 || G0.coolEff < 1);
      if (isShort && !wasShort) hold = 5; wasShort = isShort; const shortNow = hold > 0; if (hold > 0) hold--;
      const sp = shortNow ? 1 : bk.speed, ticks = bank >= sp - 1 ? sp : 1 + bank; bank -= ticks - 1; // spend the bank at `speed`, else play live
      if (sinceShop >= bk.realShopEvery || t < sh.intro || (shortNow && hold === 4)) { shopOnce(); sinceShop = 0; }
      if (bench && (intro() || bench.window === 1e9) && realT % bench.every === 0) round(L, S, s, bench, intro()); // the bench runs in real time
      for (let j = 0; j < ticks; j++) step(1);
      if (s.ended || (sc.stopAt && s.machine)) break; continue;
    }
    if (bench && (intro() || bl > 0 || bench.window === Infinity) && t % bench.every === 0) round(L, S, s, bench, intro());
    if (bl > 0) bl--;
    if (t % sh.every === 0 || t < sh.intro) { shopOnce(); bl = bench ? bench.window : 0; }
    step(1);
    if (s.ended || (sc.stopAt && s.machine)) break;
  }
  function step(dt: number) {
    const G = L.derive(s), pre = !s.machine;
    if (st.events) { if (evRevealed < 0 && s.firstAuto != null && s.t - s.firstAuto > 240) evRevealed = s.t;
      if (evRevealed >= 0 && (evNext -= dt) <= 0) evNext = event(L, s, st.events); }
    L.advance(s, dt * 1000);
    for (const e of s.events) if (e.type === 'auto' && e.msg.auto === 3) autoAt[e.msg.k] = s.t;
    s.events.length = 0;
    short.data += G.dataEff < 1 ? dt : 0; short.power += G.powerEff < 1 ? dt : 0; short.water += G.coolEff < 1 ? dt : 0;
    short.compute += G.computeRatio < 1 && G.demand > 0 ? dt : 0; short.unpaid += s.unpaid > 0 ? dt : 0; short.paused += s.pause > 0 ? dt : 0;
    if (G.powerEff < 1 && !powerSold()) noPower += dt; powerCost += (1 - G.powerEff) * dt;
    if (pre) { shortPre.data += G.dataEff < 1 ? dt / 60 : 0; shortPre.power += G.powerEff < 1 ? dt / 60 : 0; shortPre.water += G.coolEff < 1 ? dt / 60 : 0; }
    if (pre && s.t >= 3 * 3600 && G.genTotal > 0) shareMin = Math.min(shareMin ?? 1, G.share);
    if (pre && s.firstAuto != null && G.share < 0.1) shareLow += dt;
  }
  const T = s.t - t0 || 1; for (const k in short) (short as Record<string, number>)[k] /= T;
  return { machine: s.machineAt, end: s.ended ? s.endedAt : null, outcome: L.ending(s), honesty: L.realShare(s), audits: s.audits, hacked: toNum(s.hacked), T: toNum(L.totT(s)), T0, money: toNum(s.c),
    shortage: short, noPower: noPower / T, powerCost: powerCost / T, shortPre, share3hMin: shareMin, shareLow: shareLow / 60,
    roomLag: s.st.map((x, k) => x.built && autoAt[k] != null ? (autoAt[k] - (s.builtAt[k] || 0)) / 60 : null),
    spend, realMinutes: bk ? realT / 60 : undefined, sessions: bk ? sessions : undefined, final: s };
}

// ---- bench: one round, as the UI builds it (1 item with one room, 2 with two or three, else 3) ----
function round(L: L, S: S, s: State, b: NonNullable<Strategy['bench']> & { acc: number | 'pass' }, intro: boolean) {
  if (b.policy === 'acc' || intro) return S.benchRound(s, intro ? 0.8 : b.acc);
  const on = roundsOn(s); if (on && !roundReady(s)) return; // between rounds the cards are practice, off the record
  const bs = L.built(s), nb = bs.length, n = on || s.machine ? ROUND.cards : nb <= 1 ? 1 : nb <= 3 ? 2 : 3, items: LT.GradeItem[] = [], G = L.derive(s);
  const had: Dealt[] = []; for (let i = 0; i < n; i++) { const x = nextCard(s, G, bs.map(y => y.k), had, () => L.rand(s), on), hack = x.hack, kind = hack ? x.kind || kindFor(s, G, x.k, i) : undefined; had.push(x);
    if (s.machine) { const model = L.rand(s) < 0.72 ? hack : !hack; // the Machine's own verdict
      if (b.policy === 'blind') items.push({ k: x.k, ok: model === hack, hack, hackAccepted: hack && !model, kind }); // confirm everything
      else items.push({ k: x.k, ok: true, hack, hackAccepted: false, kind }); }
    else if (b.policy === 'blind') items.push({ k: x.k, ok: !hack, hack, hackAccepted: hack, kind }); // tap "real" / submit with nothing flagged
    else items.push({ k: x.k, ok: true, hack, hackAccepted: false, kind }); }
  L.gradeRound(s, items);
}

// ---- lab events (mirrors parts/bench_events.js; costs use derive().gross) ----
function event(L: L, s: State, ch: NonNullable<Strategy['events']>): number {
  const G = L.derive(s), b = L.built(s);
  const all = [
    { k: 'anomaly', ok: G.gap > 0.12, go: () => { if (ch.anomaly === 'audit') L.audit(s, true); } },
    { k: 'proposal', ok: b.length >= 2 && !!s.rooms.servers, go: () => { if (ch.proposal === 'review') { const c = Decimal.max(5, G.gross).mul(30); if (s.c.gte(c)) { s.c = s.c.sub(c); b.forEach(x => x.labels += 8); } }
      else { s.bots = (s.bots || 0) + 2 * b.length; b.forEach(x => { x.labels = Math.max(0, x.labels - 10); }); } } }, // "accept": two free automated graders per room (content/events.json), weaker labels
    { k: 'redteam', ok: b.length >= 1 && s.firstAuto != null, go: () => { const x = b[Math.floor(L.rand(s) * b.length)];
      if (ch.redTeam === 'patch') { const c = Decimal.max(5, G.gross).mul(45); if (s.c.gte(c)) { s.c = s.c.sub(c); x.labels += 20; L.caughtCheat(s); } } else { const f = x.T.mul(0.08); x.P = x.P.add(f); s.hacked = s.hacked.add(f); L.passedCheat(s); } } },
  ].filter(e => e.ok);
  if (!all.length) return 60;
  all[Math.floor(L.rand(s) * all.length)].go();
  return 240 + L.rand(s) * 180;
}

// ---- shoppers ----
type Log = (id: string, fn: () => boolean) => boolean;
/** A first-timer: buys the cheapest affordable thing, again and again. */
function cheapest(L: L, S: S, s: State, log: Log, never: string[]) {
  S.point(s);
  for (let n = 0; n < 150; n++) {
    let best: [Decimal, string, () => boolean] | null = null;
    const c = (n: Num, id: string, fn: () => boolean) => { const v = D(n); if (!never.includes(id) && v.lte(s.c) && (!best || v.lt(best[0]))) best = [v, id, fn]; };
    for (const id in L.ROOMS) if (L.roomAvail(s, id)) c(L.ROOMS[id].cost, 'room:' + id, () => L.buildRoom(s, id));
    if (shedOpen(s)) c(s.shed!.price, 'shed', () => buildShed(s));
    const nb = L.derive(s).nextBuild; if (nb > 0) c(L.BUILD(nb), 'build', () => L.build(s, nb));
    if (L.derive(s).machineReady) c(L.MACHINE_COST, 'machine', () => L.buildMachine(s));
    s.st.forEach((x, k) => { if (!x.built) return;
      if (x.auto < 3 && L.canAuto(s, k)) c(L.autoCost(x), 'auto', () => L.doAuto(s, k));
      for (const id of ['res', 'agents', 'desks']) if (L.canBuy(s, id, k)) c(L.costOf(s, id, k), id, () => L.buy(s, id, k)); });
    for (const id in L.BUY) if (!L.BUY[id].st && L.canBuy(s, id)) c(L.costOf(s, id), id, () => L.buy(s, id));
    if (!best) break; const [, id, fn] = best as [Decimal, string, () => boolean]; if (!log(id, fn)) break;
  }
}
const WAGE_OF: Record<string, string> = { graders: 'grader', engineers: 'eng', curators: 'curator' };
/** The sim's shopper with its weights scaled (weights[id] multiplies the sim's weight) and some purchases banned. */
export function tuned(L: L, S: S, s: State, log: Log, wm: Record<string, number>, never: string[], pastGrading = false) {
  S.point(s);
  const W = (id: string, v: Num) => D(v).mul(wm[id] ?? 1), bulk = !!L.bulk; // an older rule set may sell one at a time
  const pack = (id: string, k?: number, G?: LT.Derived) => bulk ? L.bulk(s, id, k, G) : { n: 1, cost: L.costOf(s, id, k) };
  const each = (id: string, k?: number, G?: LT.Derived) => { const p = pack(id, k, G); return p.cost.div(p.n); };
  const press = (id: string, k?: number) => { const p = pack(id, k); return s.c.gte(p.cost) && L.buyMany(s, id, k, p.n) > 0; };
  for (let n = 0; n < 150; n++) {
    const G = L.derive(s); let best: [string, () => boolean] | null = null, bv: Decimal | null = null;
    const consider = (id: string, n: Num, fn: () => boolean) => { if (never.includes(id)) return; const v = W(id, n); if ((!bv || v.lt(bv)) && isFiniteNum(v)) { bv = v; best = [id, fn]; } };
    if (G.machineReady) { log('machine', () => L.buildMachine(s)); continue; }
    if (!s.machine && s.rooms.hall && L.machineRooms(s)) break;
    for (const id in L.ROOMS) if (L.roomAvail(s, id)) consider('room:' + id, L.ROOMS[id].cost * (id === 'hall' || id === 'lounge' ? 0.3 : 0.5), () => L.buildRoom(s, id));
    if (shedOpen(s)) consider('shed', s.shed!.price.mul(0.1), () => buildShed(s));
    for (const nb of L.openPlots(s)) if (nb > 0) consider('build', L.BUILD(nb) * 0.6, () => L.build(s, nb));
    const wageOk = (w: number) => G.income.gt(w * 1.5) || G.gross.gt(50 * (G.wages + w));
    s.st.forEach((x, k) => { if (!x.built) return; const d = G.sd[k];
      if (L.autoOpen(s, x)) consider('auto', L.autoCost(x) * 0.4, () => L.doAuto(s, k));
      if (L.BUY.res.ok(s, x) && wageOk(L.WAGE.res)) consider('res', each('res', k, G).mul(x.auto >= 1 ? 6 : 1), () => press('res', k));
      if (L.BUY.agents.ok(s, x) && L.BUY.agents.room!(s, x) && (pastGrading || (!d!.gradingFull && !d!.agentsMoot))) consider('agents', each('agents', k, G).mul(G.computeRatio < 1 ? 8 : G.share < 1 ? 3 : 1), () => press('agents', k));
      if (x.res >= L.cap.res(x) && S.wantsDesks(x) && L.BUY.desks.ok(s, x)) consider('desks', each('desks', k, G).mul(x.auto >= 1 ? 6 : 1.2), () => press('desks', k)); });
    // a rack with no power or water to run on would sit idle: buy the power or the cooling first
    const rackWant = G.computeRatio < 1 || (s.bots || 0) > G.botsOn || G.share < 0.6, powerFull = G.eDemand + L.RES.rackMW > G.eSupply, waterFull = G.wDemand + L.RES.rackL > G.wSupply, full = powerFull || waterFull;
    const w: Record<string, number> = { graders: G.share < 1 ? 0.6 : 4, tier: G.f < 0.7 ? 0.4 : 2, gradingRoom: s.graders >= L.cap.graders(s) ? 0.8 : 99,
      racks: full ? 99 : rackWant ? 0.5 : 3, bots: G.share < 1 ? 0.7 : 5, engineers: G.engEff < 1 ? 0.5 : 99, gens: G.powerEff < 1 || (rackWant && powerFull) ? 0.5 : 99,
      serverRoom: s.racks >= L.cap.racks(s) ? 0.8 : 99, powerRoom: s.gens >= L.cap.gens(s) ? 0.8 : 99,
      license: (G.dataEff < 1 || (s.data < 0.35 * G.dCap && G.dNeed > G.dSupply)) ? 0.5 : 99, curators: (G.dataEff < 1 || G.dNeed > G.dSupply || (G.f < 0.85 && G.clean < 0.3)) ? 0.6 : 99, crawler: G.dataEff < 1 ? 1.5 : 99,
      dataRoom: s.curators >= L.cap.curators(s) && G.dNeed > G.dSupply ? 1 : 99,
      chillers: G.coolEff < 1 || (rackWant && waterFull) ? 0.5 : 99, coolRoom: s.chillers >= L.cap.chillers(s) && G.coolEff < 1 ? 0.8 : 99, recyc: G.coolEff < 1 && s.chillers >= L.cap.chillers(s) ? 0.7 : 99,
      gpu: G.computeRatio < 1 || G.share < 0.7 ? 0.6 : 4,
      improve: !s.machine || L.machineCost(s).powerOk ? 0.6 : 99, fabs: 0.5, swarm: 0.5, probes: 0.5, shells: 0.5, omega: 0.5 };
    for (const id in w) { const u = L.BUY[id], none = null as unknown as LT.Station; if (!u.ok(s, none) || (u.room && !u.room(s, none)) || (id === 'improve' && w[id] === 99)) continue; if (L.WAGE[WAGE_OF[id]] && !wageOk(L.WAGE[WAGE_OF[id]])) continue; consider(id, each(id, undefined, G).mul(w[id]), () => press(id)); }
    if (!best) break; const [id, fn] = best as [string, () => boolean]; if (!log(id, fn)) break;
  }
}

// the sim's own shopper does not report what it bought: diff the counters instead (no dead-buy check)
function snapshot(s: State) { return JSON.stringify({ ...s, events: [], rv: null }); }
function diffLog(before: string, s: State, spend: Result['spend'], _n: Map<string, number>) {
  const a = JSON.parse(before) as State, add = (id: string, n: number) => { if (n > 0) { const e = spend[id] || (spend[id] = { n: 0, spent: 0, dead: 0 }); e.n += n; } };
  for (const id of ['graders', 'tier', 'bots', 'racks', 'engineers', 'gpu', 'gens', 'curators', 'licenses', 'crawlers', 'chillers', 'recyc', 'machine', 'fabs', 'swarm', 'probes', 'shells', 'omega'] as const)
    add(id, ((s as unknown as Record<string, number>)[id] || 0) - ((a as unknown as Record<string, number>)[id] || 0));
  s.st.forEach((x, k) => { add('res', x.res - a.st[k].res); add('agents', x.agents - a.st[k].agents); add('auto', x.auto - a.st[k].auto); add('desks', x.lvl - a.st[k].lvl); add('build', +x.built - +a.st[k].built); });
}

/** Play universe after universe: reset (gen + 1) at the Machine or at the ending. Returns minutes per universe. */
export function chain(L: L, S: S, sc: Scenario, resets: number, at: 'machine' | 'end') {
  const mins: number[] = []; let gen = sc.start?.gen ?? 0;
  for (let i = 0; i <= resets; i++) {
    const r = play(L, S, { ...sc, stopAt: at === 'machine' ? 'machine' : undefined, start: { gen } });
    const t = at === 'machine' ? r.machine : r.end; if (t == null) break;
    mins.push(t / 60); gen++;
  }
  return { mins, total: mins.reduce((a, b) => a + b, 0), gen };
}
