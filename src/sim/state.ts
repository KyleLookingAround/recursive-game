// node src/sim/state.ts <minutes> [--seed N] [--keep-going]  prints a save at that point in a casual-ish sim run (seed defaults to 1);
// with --keep-going the run plays on past the ending, as the "Keep going" button does; with --plot K it stops sooner, at the first second when
// room K's plot is for sale and there is money for it (a check that needs such a moment finds it, whatever the pace)
import * as L from './logic.ts';
import { shop, benchRound, seedArg } from './sim.ts';
const [seed, all] = seedArg(process.argv.slice(2)), keep = all.includes('--keep-going'), at = all.indexOf('--plot'), plot = at < 0 ? -1 : +all.splice(at, 2)[1], args = all.filter(a => a !== '--keep-going'); const mins = +args[0]; const s = L.newState(0, seed); let bl = 0;
for (let t = 0; t < mins * 60; t++) { if (t < 240 || bl > 0) { if (t % 4 === 0) benchRound(s, 0.8); bl--; } if (t % 600 === 0 || t < 240) { shop(s); bl = 60; } L.advance(s, 1000); s.events.length = 0; if ((s.ended && !keep) || (plot >= 0 && L.openPlots(s).includes(plot) && s.c.gte(L.buildCost(s, plot)))) break; } // past the ending the run is over (as in sim.ts) unless it keeps going
// keep the reveal beats; the page re-reveals upgrade rows quietly
s.events = []; s.rv.ups = {}; console.log(JSON.stringify({ s, ui: { open: false, notes: [{ k: 'start', t: 0 }], map: 'river' } }));
