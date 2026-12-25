// Each moment the advice went from a buy to "save for" (nextstep.py), played on twice from that very state: with the buy, and without it,
// nobody touching the lab after that. "Sooner": with the buy the money for the thing saved for is there sooner, so saving first was bad advice.
import { readFileSync, readdirSync } from 'node:fs';
import * as L from '../../src/sim/logic.ts';
import type { Station } from '../../src/sim/logic.ts';
import { D } from '../../src/sim/num.ts';
import type { Decimal } from '../../src/sim/num.ts';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('../../tests/out/nextstep/', import.meta.url)), MOST = 7200, rows = +(process.argv[2] || 0);
interface Switch { t: number; was: string; btn: string; at: string; purse: number; now: string; nbtn: string; nat: string; s: string }
const load = (j: string) => L.upgrade(Object.assign(L.newState(0), JSON.parse(j)));
const kOf = (at: string) => /^s\d+$/.test(at) ? +at.slice(1) : -1;
const price = (s: L.State, btn: string, at: string): Decimal => { const k = kOf(at); if (btn === 'siteBtn') return D(k >= 0 ? L.buildCost(s, k) : L.roomCost(s, at)); if (btn === 'aBtn') return D(L.autoCost(s.st[k] as Station)); const [u, i] = btn.slice(2).split('@'); return L.costOf(s, u!, i == null ? undefined : +i); };
const until = (s: L.State, c: Decimal) => { let n = 0; for (; n < MOST && !s.c.gte(c); n++) { L.advance(s, 1000); s.events.length = 0; } return n; };
const progress = (s: L.State) => s.st.reduce((z, x) => z + (x.built ? Number(x.T.add(1).log10()) : 0), 0);
for (const f of readdirSync(DIR).filter(q => q.endsWith('.json')).sort()) {
  const A = JSON.parse(readFileSync(DIR + f, 'utf8')) as Switch[], n: Record<string, number> = { sooner: 0, same: 0, later: 0, 'cannot be bought': 0 }, more = [0, 0], out: string[] = [];
  for (const q of A) { const a = load(q.s), b = load(q.s), aim = price(a, q.nbtn, q.nat), cost = price(a, q.btn, q.at); let verdict = 'cannot be bought', ta = 0, tb = 0;
    if (q.btn.startsWith('u_')) { const [u, k] = q.btn.slice(2).split('@'); if (L.buy(b, u!, k == null ? undefined : +k)) { ta = until(a, aim); tb = until(b, aim); verdict = tb < ta ? 'sooner' : tb > ta ? 'later' : 'same';
        while (a.t < b.t) L.advance(a, 1000); while (b.t < a.t) L.advance(b, 1000); more[progress(b) > progress(a) + 1e-9 ? 0 : 1]++; } }
    n[verdict]++; out.push([(q.t / 60).toFixed(1) + ' min', q.was, 'purse $' + q.purse.toPrecision(3), 'price ' + (Number(cost) / q.purse * 100).toFixed(0) + '% of it', q.now, verdict, `${ta} s without it, ${tb} s with it`].join(' | ')); }
  console.log(`${f.replace('.json', '')}: ${A.length} switches; the thing saved for comes ${n.sooner} times sooner with the buy, ${n.same} the same, ${n.later} later, ${n['cannot be bought']} not to be bought; the lab knew more by then ${more[0]} times of ${more[0] + more[1]}`);
  if (rows) console.log(out.slice(0, rows).map(x => '  ' + x).join('\n')); }
