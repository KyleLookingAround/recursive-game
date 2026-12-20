# Balance: current pacing

There are no length targets. The game gets longer only as quality content is added (owner's decision, 20 Dec 2026). This table records the **current pacing**, measured by the headless sim (`node src/sim/sim.ts --seed N`), as a guard against changing it by accident.

`python3 test.py --sims` runs seeds 1 to 3, compares every number with this table, and fails if one is outside the tolerance or the outcome differs. It also runs seed 1 twice and fails unless both print the same.

- A change meant to leave the game as it is must leave these numbers identical on seeds 1 to 3.
- A commit that adds content, or otherwise changes pacing on purpose, may move the table: update it in the same commit, and say in the message how far it moved.
- A purchase the sim never makes can hide a trap for players too: check it (wasted buys were found twice).
- The first era should come about 50 minutes after the Machine. If it comes at the same moment, pre-Machine progress has got too fast.

Tolerance: ±10%

## Current pacing

Minutes to reach the Machine and the ending (Omega), and how the run ends.

<!-- pacing: start -->
| Profile | Seed | Machine | Ending | Outcome |
|---|---|---|---|---|
| idle | 1 | 220 | 346 | honest |
| idle | 2 | 220 | 347 | honest |
| idle | 3 | 220 | 347 | honest |
| casual | 1 | 190 | 288 | honest |
| casual | 2 | 200 | 294 | honest |
| casual | 3 | 200 | 296 | honest |
| active | 1 | 154 | 233 | honest |
| active | 2 | 154 | 232 | honest |
| active | 3 | 154 | 232 | honest |
| cheater | 1 | 210 | 318 | fooled |
| cheater | 2 | 210 | 318 | fooled |
| cheater | 3 | 210 | 318 | fooled |
<!-- pacing: end -->

## Profiles

| Profile | Plays like |
|---|---|
| idle | Checks in every 20 minutes, never grades. |
| casual | Shops every 10 minutes, then grades for a minute at 70%. |
| active | Shops every 30 seconds and grades all the time at 80%. |
| cheater | Shops every 5 minutes and spams Crunch. Should end "fooled". |

All profiles grade for the first 4 minutes, as the intro asks.

## History

- v5.4 (unseeded, Math.random): idle 220/347, casual 200/296, active 155/233, cheater 210/318.
- v5.4 seeded (state ver 9): the table above. The numbers moved by at most 10 minutes from the unseeded runs, from the seeding alone.
