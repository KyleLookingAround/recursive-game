// node src/sim/state.ts <minutes> [--seed N]  prints a save at that point in a casual-ish sim run (seed defaults to 1)
import * as L from './logic.ts';
import { shop, benchRound, seedArg } from './sim.ts';
const [seed, args] = seedArg(process.argv.slice(2)); const mins = +args[0]; const s = L.newState(0, seed); let bl = 0;
for (let t = 0; t < mins * 60; t++) { if (t < 240 || bl > 0) { if (t % 4 === 0) benchRound(s, 0.8); bl--; } if (t % 600 === 0 || t < 240) { shop(s); bl = 60; } L.advance(s, 1000); s.events.length = 0; if (s.ended) break; } // past the ending the run is over (as in sim.ts); buying on would overflow
// keep the reveal beats; the page re-reveals upgrade rows quietly
s.events = []; s.rv.ups = {}; console.log(JSON.stringify({ s, ui: { open: false, notes: [{ k: 'start', t: 0 }] } }));
