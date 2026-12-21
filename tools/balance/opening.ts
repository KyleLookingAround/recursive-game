// The opening check: a first-timer who is always there never waits long for something worth buying.
//   node tools/balance/opening.ts [--seed N] [--log]     (exits 1 if the longest wait is too long)
// The player swipes the bench at 75% and, every second, buys the cheapest affordable thing that does something
// (changes a rate, or opens something: a room, a plot, desks, the first rack). The check is the longest stretch in
// the first OPENING.minutes with nothing useful bought: either nothing useful is for sale, or it costs too much.
// Round 5 found 6 to 10 minutes with one room, $4K to $7K and nothing to buy.
import * as L from '../../src/sim/logic.ts';
import type { State } from '../../src/sim/logic.ts';
import { benchRound, seedArg } from '../../src/sim/sim.ts';
import { D, Decimal, toNum } from '../../src/sim/num.ts';
import type { Num } from '../../src/sim/num.ts';
import { fileURLToPath } from 'node:url';

export const OPENING = { minutes: 15, maxWait: 120, acc: 0.75 };
// useful: it raises progress, money or judging at once, or it opens something new to buy (a room, desks for a
// hire the talent pool allows, a training room, automation). The first rack counts: it opens automation.
const sig = (G: L.Derived) => [toNum(G.realRate), toNum(G.income), G.J];
const better = (a: number[], b: number[]) => b.some((v, i) => v > a[i] * (1 + 1e-9));
const OPENS = new Set(['build', 'auto']);
const forSale = (s: State) => { const o = new Set<string>(), none = null as unknown as L.Station;
  for (const id in L.ROOMS) if (L.roomAvail(s, id)) o.add('room:' + id);
  for (const id in L.BUY) { const u = L.BUY[id];
    if (u.st) s.st.forEach((x, k) => { if (x.built && u.ok(s, x) && (!u.room || u.room(s, x))) o.add(id + k); });
    else if (u.ok(s, none) && (!u.room || u.room(s, none))) o.add(id); }
  return o; };
const snap = (s: State) => JSON.stringify({ ...s, events: [] });
const restore = (s: State, j: string) => { const o = L.upgrade(Object.assign(L.newState(s.gen), JSON.parse(j))); Object.assign(s, o); };

/** Plays the opening; returns each useful purchase [game s, id, price] and the longest wait. */
export function opening(seed: number) {
  const s = L.newState(0, seed), bought: [number, string, number][] = [], end = OPENING.minutes * 60;
  const shop = () => {
    for (let n = 0; n < 50; n++) {
      const cands: [Decimal, string, () => boolean][] = [];
      const c = (v: Num, id: string, fn: () => boolean) => { const d = D(v); if (d.lte(s.c)) cands.push([d, id, fn]); };
      for (const id in L.ROOMS) if (L.roomAvail(s, id)) c(L.ROOMS[id].cost, 'room:' + id, () => L.buildRoom(s, id));
      const nb = L.derive(s).nextBuild; if (nb > 0 && L.siteOpen(s, 's' + nb)) c(L.BUILD(nb), 'build', () => L.build(s, nb));
      s.st.forEach((x, k) => { if (!x.built) return;
        if (L.canAuto(s, k)) c(L.autoCost(x), 'auto', () => L.doAuto(s, k));
        for (const id of ['res', 'agents', 'desks']) if (L.canBuy(s, id, k)) c(L.costOf(s, id, k), id, () => L.buy(s, id, k)); });
      for (const id in L.BUY) if (!L.BUY[id].st && L.canBuy(s, id)) c(L.costOf(s, id), id, () => L.buy(s, id));
      cands.sort((a, b) => a[0].cmp(b[0]));
      let got = false;
      for (const [v, id, fn] of cands) { // the cheapest one that does something
        const j = snap(s), g0 = sig(L.derive(s)), f0 = forSale(s), firstRack = id === 'racks' && s.racks === 0;
        if (!fn()) continue;
        const opened = [...forSale(s)].some(x => !f0.has(x) && !x.startsWith(id));
        if (OPENS.has(id) || firstRack || opened || better(g0, sig(L.derive(s)))) { bought.push([s.t, id, toNum(v)]); got = true; break; }
        restore(s, j); // it would do nothing: don't buy it
      }
      if (!got) break;
    }
  };
  for (let t = 0; t < end; t++) {
    if (t % 4 === 0) benchRound(s, t < 240 ? 0.8 : OPENING.acc);
    shop();
    L.advance(s, 1000); s.events.length = 0;
  }
  let wait = 0, at = 0; const times = [...bought.map(b => b[0]), end]; // from the first thing for sale (the bench comes first)
  for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] > wait) { wait = times[i] - times[i - 1]; at = times[i - 1]; }
  return { bought, wait, at, s };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [seed, rest] = seedArg(process.argv.slice(2));
  const { bought, wait, at, s } = opening(seed);
  if (rest.includes('--log')) for (const [t, id, v] of bought) console.log((t / 60).toFixed(1).padStart(6) + ' min  ' + id.padEnd(14) + ' $' + L.fmt(v));
  const ok = wait <= OPENING.maxWait;
  console.log(`opening ${seed}: longest wait for something useful in the first ${OPENING.minutes} min: ${Math.round(wait)} s from ${(at / 60).toFixed(1)} min (max ${OPENING.maxWait} s), $${L.fmt(s.c)} at ${OPENING.minutes} min, ` + (ok ? 'ok' : 'FAIL'));
  process.exit(ok ? 0 : 1);
}
