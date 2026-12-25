// What the cheap buys are worth: from the moments the advice said "save for" (nextstep.py writes them), the lab is played on with automations, plots and buildings alone, and then with every buy that helps
// and costs under a share of the purse. When does the first room improve itself? Docs: docs/PLAYTESTS.md, "The advice and a player who pauses".
//   node tools/playtest/playon.mts [today-390-2.5-1,today-390-2.5-2] [13,25,38]     (walks; the first switch after each of these minutes)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as L from '../../src/sim/logic.ts';
import * as O from '../../src/sim/offers.ts';

const DIR = fileURLToPath(new URL('../../tests/out/nextstep/', import.meta.url)), MOST = 180 * 60, SHARES = [0, 0.05, 0.15, 0.3, 1];
interface Switch { t: number; was: string; purse: number; now: string; s: string }
const load = (j: string) => L.upgrade(Object.assign(L.newState(0), JSON.parse(j)));
const done = (s: L.State) => s.st.some(x => x.built && x.auto >= 3);

/** One buy that helps and costs under this share of the purse, if there is one. */
function small(s: L.State, share: number): boolean {
  const G = L.derive(s), at = O.look(s, G);
  for (const id of [...L.built(s).map(x => 's' + x.k), ...Object.keys(L.ROOMS).filter(r => s.rooms[r])]) for (const o of O.offers(s, id, at)) {
    if (!o.button.startsWith('u_') || o.idle) continue;
    const [u, k] = o.button.slice(2).split('@') as [string, string?], i = k == null ? undefined : +k;
    if (O.helps(s, G, u, i) && !L.costOf(s, u, i).gt(s.c.mul(share)) && L.buy(s, u, i)) return true;
  }
  return false;
}
function big(s: L.State): boolean {
  for (const x of L.built(s)) if (L.canAuto(s, x.k)) { L.doAuto(s, x.k); return true; }
  for (const k of L.openPlots(s)) if (L.canBuild(s, k)) { L.build(s, k); return true; }
  for (const r of Object.keys(L.ROOMS)) if (r !== 'hall' && !s.rooms[r] && L.siteOpen(s, r) && L.canRoom(s, r)) { L.buildRoom(s, r); return true; }
  return false;
}
/** A player who looks sees every row. */
function look(s: L.State): void {
  for (const x of L.built(s)) for (const u of O.STATION_UPS) s.rv.ups[O.keyOf(u, x.k)] = true;
  for (const r in O.ROOMUPS) for (const u of O.ROOMUPS[r]!) s.rv.ups[u] = true;
}
function on(j: string, share: number): string {
  const s = load(j), t0 = s.t; let n = 0;
  while (!done(s) && s.t - t0 < MOST) {
    look(s);
    for (let i = 0; i < 60; i++) { if (big(s)) continue; if (share && small(s, share)) n++; else break; }
    for (let i = 0; i < 10; i++) L.advance(s, 1000);
    s.events.length = 0;
  }
  return `${done(s) ? 'at ' + (s.t / 60).toFixed(0) : 'not in 180 more'} min${share ? ` (${n} buys)` : ''}`;
}
const said = (h: number) => h === 0 ? 'automations and plots alone' : h < 1 ? `and what helps under ${h * 100}%` : 'and whatever helps';
for (const f of (process.argv[2] || 'today-390-2.5-1,today-390-2.5-2').split(',')) {
  const all = JSON.parse(readFileSync(DIR + f + '.json', 'utf8')) as Switch[];
  for (const m of (process.argv[3] || '13,25,38').split(',').map(Number)) {
    const q = all.find(x => x.t >= m * 60); if (!q) continue;
    console.log(`${f}, minute ${(q.t / 60).toFixed(1)}, "${q.was}" gave way to "${q.now}", purse $${Math.round(q.purse)}: ` + SHARES.map(h => said(h) + ' ' + on(q.s, h)).join('; '));
  }
}
