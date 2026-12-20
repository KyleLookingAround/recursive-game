// Headless balance sim: four player profiles play the real rules on a fixed seed.
// node src/sim/sim.ts [profile|all] [traceEverySecs] [--seed N] [--json]
import * as L from './logic.ts';
import type { State } from './logic.ts';
import { fileURLToPath } from 'node:url';

// which wage each hire pays (for the wage check before hiring)
const WAGE_OF: Record<string, string> = { graders: 'grader', engineers: 'eng', experts: 'expert', curators: 'curator' };
export function shop(s: State) {
  for (let n = 0; n < 150; n++) {
    const G = L.derive(s); let best: (() => unknown) | null = null, bv = Infinity;
    const consider = (v: number, fn: () => unknown) => { if (v < bv && isFinite(v)) { bv = v; best = fn; } };
    if (G.machineReady) { L.buildMachine(s); continue; }
    if (!s.machine && s.rooms.hall && G.looping >= L.MACHINE_NEED) break; // save up for the Machine
    for (const id in L.ROOMS) if (L.roomAvail(s, id)) consider(L.ROOMS[id].cost * (id === 'hall' || id === 'lounge' ? 0.3 : 0.5), () => L.buildRoom(s, id));
    const nb = G.nextBuild; if (nb > 0 && s.st[nb - 1].built) consider(L.BUILD(nb) * 0.6, () => L.build(s, nb));
    const wageOk = (w: number) => G.income > w * 1.5 || G.gross > 50 * (G.wages + w);
    s.st.forEach((x, k) => { if (!x.built) return; const d = G.sd[k];
      if (x.auto < 3 && x.T >= L.AUTO[x.auto].T && (x.auto > 0 || s.rooms.servers)) consider(L.autoCost(x) * 0.4, () => L.doAuto(s, k));
      if (L.BUY.res.ok(s, x) && wageOk(L.WAGE.res)) consider(L.costOf(s, 'res', k) * (x.auto >= 1 ? 6 : 1), () => L.buy(s, 'res', k));
      if (L.BUY.agents.ok(s, x) && L.BUY.agents.room!(s, x)) consider(L.costOf(s, 'agents', k) * (G.computeRatio < 1 ? 8 : G.share < 1 ? 3 : 1), () => L.buy(s, 'agents', k));
      if (x.res >= L.cap.res(x) && x.auto < 1 && L.BUY.desks.ok(s, x)) consider(L.costOf(s, 'desks', k) * 1.2, () => L.buy(s, 'desks', k)); });
    const w: Record<string, number> = { graders: G.share < 1 ? 0.6 : 4, tier: G.f < 0.7 ? 0.4 : 2, gradingRoom: s.graders >= L.cap.graders(s) ? 0.8 : 99,
      racks: G.computeRatio < 1 || (s.bots||0) > G.botsOn || G.share < 0.6 ? 0.5 : 3, bots: G.share < 1 ? 0.7 : 5, engineers: G.engEff < 1 ? 0.5 : 99, gens: G.powerEff < 1 ? 0.5 : 99,
      serverRoom: s.racks >= L.cap.racks(s) ? 0.8 : 99, powerRoom: s.gens >= L.cap.gens(s) ? 0.8 : 99,
      license: (G.dataEff < 1 || G.collapse > 0.3 || (s.data < 0.35 * G.dCap && G.dNeed > G.dSupply)) ? 0.5 : 99, curators: (G.dataEff < 1 || G.dNeed > G.dSupply) ? 0.6 : 99, crawler: G.dataEff < 1 ? 1.5 : 99,
      dataRoom: s.curators >= L.cap.curators(s) && G.dNeed > G.dSupply ? 1 : 99,
      chillers: G.coolEff < 1 ? 0.5 : 99, coolRoom: s.chillers >= L.cap.chillers(s) && G.coolEff < 1 ? 0.8 : 99, recyc: G.coolEff < 1 && s.chillers >= L.cap.chillers(s) ? 0.7 : 99,
      gpu: G.computeRatio < 1 || G.share < 0.7 ? 0.6 : 4,
      experts: s.machine ? 0.5 : 3, improve: 0.6, fabs: 0.5, swarm: 0.5, probes: 0.5, shells: 0.5, omega: 0.5 };
    for (const id in w) { const u = L.BUY[id], none = null as unknown as L.Station; if (!u.ok(s, none) || (u.room && !u.room(s, none))) continue; if (L.WAGE[WAGE_OF[id]] && !wageOk(L.WAGE[WAGE_OF[id]])) continue; consider(u.cost(s, none) * w[id], () => L.buy(s, id)); }
    if (!best || (best as () => unknown)() === false) break;
  }
}
export function benchRound(s: State, acc: number) {
  const b = L.built(s), n = Math.min(3, b.length), items: L.GradeItem[] = [];
  for (let i = 0; i < n; i++) { const x = b[Math.floor(L.rand(s) * b.length)]; const hack = L.rand(s) < 0.45, right = L.rand(s) < acc; items.push({ k: x.k, ok: right, hackAccepted: hack && !right, catch: right && !!s.machine && L.rand(s) < 0.3 }); }
  s.streak = items.every(i => i.ok) ? s.streak + 1 : 0; L.gradeRound(s, items);
}
interface Profile { every: number; bench: number; acc?: number; cheat?: boolean; }
export const PROFILES: Record<string, Profile> = { idle: { every: 1200, bench: 0, acc: 0 }, casual: { every: 600, bench: 60, acc: 0.7 }, active: { every: 30, bench: 1e9, acc: 0.8 }, cheater: { every: 300, bench: 0, cheat: true } };
// opts: { seed (default 1), trace (print every N seconds) }
export function run(name: string, hours?: number, opts?: { seed?: number | null; trace?: number }) {
  opts = opts || {};
  const P = PROFILES[name], s = L.newState(0, opts.seed == null ? 1 : opts.seed); let bl = 0;
  for (let t = 0; t < (hours || 12) * 3600; t++) {
    if (t < 240 || bl > 0 || name === 'active') { if (t % 4 === 0) benchRound(s, t < 240 ? 0.8 : P.acc || 0.8); }
    if (bl > 0) bl--;
    if (t % P.every === 0 || t < 240) { shop(s); bl = P.bench; }
    if (P.cheat) L.crunch(s);
    L.tick(s, 1); s.events.length = 0;
    if (opts.trace && t % opts.trace === 0) { const G = L.derive(s); console.log((t / 60) + 'm $' + L.fmt(s.c) + ' net ' + L.fmt(G.income) + ' wages ' + L.fmt(G.wages) + ' T ' + L.fmt(G.T) + ' share ' + G.share.toFixed(2) + ' cr ' + G.computeRatio.toFixed(2) + ' racks ' + s.racks + ' gens ' + s.gens + ' eng ' + s.engineers + ' gr ' + s.graders + ' tier ' + s.tier + ' | ' + L.built(s).map(x => x.k + ':' + L.fmt(x.T) + ' a' + x.auto + ' r' + x.res + ' ag' + x.agents).join(' ')); }
    if (s.ended) break;
  }
  return s;
}
// pull `--seed N` (default 1) out of the arguments; returns [seed, other args]
export function seedArg(argv: string[]): [number, string[]] { const a = argv.slice(), i = a.indexOf('--seed'); let seed = 1;
  if (i >= 0) { seed = +a[i + 1]; a.splice(i, 2); if (!Number.isInteger(seed) || seed < 0) throw new Error('--seed needs a whole number'); }
  return [seed, a]; }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [seed, rest] = seedArg(process.argv.slice(2)), json = rest.includes('--json'), args = rest.filter(a => a !== '--json');
  const which = args[0] || 'all', tr = +args[1] || 0, rows: object[] = [];
  const m = (t: number | null | undefined) => t == null ? '-' : (t / 60).toFixed(0);
  for (const name of which === 'all' ? Object.keys(PROFILES) : [which]) {
    const s = run(name, 12, { seed, trace: tr });
    const r = (v: number | null) => v == null ? null : Math.round(v / 60);
    if (json) { rows.push({ profile: name, seed, machine: r(s.machineAt), end: s.ended ? r(s.endedAt) : null, outcome: L.ending(s), audits: s.audits }); continue; }
    console.log(name.padEnd(8), 'built:', s.builtAt.map(m).join('/'), '| machine', m(s.machineAt), '| eras', s.eraAt.slice(1).map(m).join('/'), '| end', s.ended ? m(s.endedAt) : 'no', '| T', L.fmt(L.totT(s)), '| aud', s.audits, '| hon', (L.realShare(s) * 100).toFixed(0) + '%', L.ending(s), '| staff', L.staff(s), 'racks', s.racks);
  }
  if (json) console.log(JSON.stringify(rows));
}
