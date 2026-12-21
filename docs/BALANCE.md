# Balance: current pacing

There are no length targets. The game gets longer only as quality content is added (owner's decision, 20 Dec 2026). This table records the **current pacing**, measured by the headless sim (`node src/sim/sim.ts --seed N`), as a guard against changing it by accident.

`python3 test.py --sims` runs seeds 1 to 3, compares every number with this table, and fails if one is outside the tolerance or the outcome differs. It also runs seed 1 twice and fails unless both print the same.

- A change meant to leave the game as it is must leave these numbers identical on seeds 1 to 3.
- A commit that adds content, or otherwise changes pacing on purpose, may move the table: update it in the same commit, and say in the message how far it moved.
- A purchase the sim never makes can hide a trap for players too: check it (wasted buys were found twice).
- The first era should come 50 to 70 minutes after the Machine (`docs/ideas/GROWTH.md`). If it comes at the same moment, pre-Machine progress has got too fast. `test.py --sims` prints every profile's minutes and holds casual, active and the careless player to 50 to 70 on every seed (`ERA_GAP`). Idle and the cheater vary more (45 to 73 and 42: idle steps 20 minutes at a time, the cheater crunches through), so theirs are only printed. An act that goes in before the Machine shortens the gap: move `ERAS` and the era buildings' prices with it.

Tolerance: ±10%

## Current pacing

Minutes to reach the Machine and the ending (Omega), and how the run ends.

<!-- pacing: start -->
| Profile | Seed | Machine | Ending | Outcome |
|---|---|---|---|---|
| idle | 1 | 260 | 341 | honest |
| idle | 2 | 260 | 372 | honest |
| idle | 3 | 240 | 339 | honest |
| casual | 1 | 230 | 314 | honest |
| casual | 2 | 230 | 330 | honest |
| casual | 3 | 220 | 304 | honest |
| active | 1 | 185 | 266 | honest |
| active | 2 | 185 | 265 | honest |
| active | 3 | 182 | 257 | honest |
| cheater | 1 | 225 | 288 | fooled |
| cheater | 2 | 225 | 288 | fooled |
| cheater | 3 | 220 | 283 | fooled |
| careless | 1 | 200 | 284 | fooled |
| careless | 2 | 198 | 283 | fooled |
| careless | 3 | 199 | 283 | fooled |
<!-- pacing: end -->

## Acts

Minutes to the end of each act before the Machine, then the Machine, to one decimal. The acts are `docs/ideas/GROWTH.md`'s, and each end is defined once, in `ACTS` in `src/sim/acts.ts`:

- **Act I, Garage:** the third training room is built (milestone `m.room3`).
- **Act II, Startup:** the first room is automated (`m.auto`).
- **Act III, Scale-up:** seven rooms loop, counted as the Machine counts them (`ACT3_LOOPS`, the Machine's need on 21 Dec 2026; Code repair's loop does not count). It stays at seven when Act IV raises the Machine's need.
- **Act IV, Frontier lab:** the lab has the rooms the Machine needs: `MACHINE_NEED` looping and `MACHINE_BUILT` of Act IV's own built (`machineRooms()`; eight and one, Games, on 21 Dec 2026). It moves on purpose as each later Act IV room lands.

`test.py --sims` checks every time here at the same ±10% as the table above (a time that never comes fails too). It is the guard that a later act leaves the ones before it where they are. Act II can end before Act I (the careless player automates Mazes before building the third room), and Act IV ends at a shopping visit, with the Machine a visit or more later while its price is saved for. The acts are milestones, not a strict order. Times come in steps of a profile's shopping visit (idle 20 min, casual 10), so a small rule change can move a whole step.

<!-- acts: start -->
| Profile | Seed | Act I | Act II | Act III | Act IV | Machine |
|---|---|---|---|---|---|---|
| idle | 1 | 20.0 | 40.0 | 220.0 | 240.0 | 260.0 |
| idle | 2 | 20.0 | 20.0 | 240.0 | 260.0 | 260.0 |
| idle | 3 | 20.0 | 40.0 | 220.0 | 240.0 | 240.0 |
| casual | 1 | 20.0 | 20.0 | 200.0 | 220.0 | 230.0 |
| casual | 2 | 10.0 | 10.0 | 200.0 | 220.0 | 230.0 |
| casual | 3 | 10.0 | 20.0 | 190.0 | 210.0 | 220.0 |
| active | 1 | 9.5 | 10.5 | 158.0 | 168.5 | 185.0 |
| active | 2 | 9.5 | 10.5 | 157.5 | 168.0 | 184.5 |
| active | 3 | 9.5 | 12.5 | 155.5 | 166.0 | 181.5 |
| cheater | 1 | 15.0 | 15.0 | 195.0 | 215.0 | 225.0 |
| cheater | 2 | 15.0 | 15.0 | 195.0 | 215.0 | 225.0 |
| cheater | 3 | 10.0 | 15.0 | 190.0 | 210.0 | 220.0 |
| careless | 1 | 12.0 | 11.0 | 172.0 | 184.0 | 200.0 |
| careless | 2 | 11.0 | 11.0 | 170.0 | 183.0 | 198.0 |
| careless | 3 | 10.0 | 11.0 | 171.0 | 183.0 | 199.0 |
<!-- acts: end -->

## Profiles

| Profile | Plays like |
|---|---|
| idle | Checks in every 20 minutes, never grades. |
| casual | Shops every 10 minutes, then grades for a minute at 70%. Graduates rooms. |
| active | Shops every 30 seconds and grades all the time at 80%. Graduates rooms. |
| cheater | Shops every 5 minutes and spams Crunch. Graduates rooms. Should end "fooled". |
| careless | Shops every minute and taps the bench without looking (right half the time). Graduates rooms. Must not end "honest". |

All profiles grade for the first 4 minutes, as the intro asks.

**The evals division** (`shop()` in `src/sim/sim.ts`): every profile builds the evals office when its plot opens and, on each shopping visit with no refresh under way, refreshes the held-out set that over-reports the most of the lab's progress (`worstLeak()`) once its leak times its room's share of progress passes `REFRESH_AT` (0.04). One set is written at a time, so a profile refreshes at most one set a visit: idle every 20 minutes, casual every 10. A written set is then carried over the road for `EVALS.carry` (15 s), and its room's leak clears only when it arrives (founder review of 21 Dec, 16:15); the next set may be written meanwhile, but a set on its way is not written twice (`carrying()`), and `worstLeak()` skips it.

**Saving for the Machine:** once the lab has the rooms the Machine needs, every profile stops buying and saves for it, but still takes any room's next automation that costs under a tenth of its price (`SMALL_STEP`), as the next goal tells a player to. That is how Games loops before the Machine for every profile that grades.

**The leak on the record** (same review, follow-up 3): `s.honLeak` sums, tick by tick like `s.hon`, the share of claimed progress that was leaked held-out sets; `leakShare()` is its average and `leakCost()` says whether it is what cost the honest ending (the ending is not honest, but would be with that share counted real). Stats and the ending name it. Guard: `tools/balance/scenarios/12-casual-never-refreshes.json` (in `GUARDS`, `test.py --sims`): casual with the tuned shopper, which never refreshes, ends "mostly" with the leak named as the cost on seeds 1 to 3 (honesty 84%, 83%, 85%; the leak 8 to 9% of claimed progress, against 3 to 5% for a player who refreshes), while the same player with the sim's shopper, which refreshes, ends honest.

**Graduation** (`graduateShop()` in `src/sim/sim.ts`): casual, active, the cheater and the careless player graduate every room they can, lowest first, at the start of each shopping visit, before the shopper spends, but never while the Machine is ready or being saved for, and never out of the price of the next training room once its plot is open. The cheater takes any boost going and the careless player taps whatever is offered; after the Machine their rooms' runs are real enough (85%) to graduate, and both still end fooled. Idle stays the baseline that never graduates: it buys only what the shop list offers and never opens a room's sheet, where graduation is. `test.py --sims` prints every profile's graduation times under its pacing row; `node src/sim/sim.ts` prints them as `grads k@min`, and `--reveals` lists them.

**Graduation spacing (founder brief 5 of 21 Dec, 12:11):** `test.py --sims` fails if casual or active graduate two rooms less than 3 minutes apart on any seed (`GRAD_SPACED`, `GRAD_GAP` in `test.py`). On the rules before brief 5 it failed: casual graduated four rooms at one shopping visit, twice, and active's ten came 0 to 2.5 minutes apart (39 pairs on seeds 1 to 3). Now each graduation makes the next wait `GRAD.gap` (4 min) while the lab settles it in, so casual graduates one room a visit and active one every 4 minutes. The guard is not to be loosened.

The ending reads the record (`record()` in `src/sim/logic.ts`): honest needs honesty ≥ 85% (the real share of progress, less half of every point of cheats passed above 20%), at most 40% of the cheats shown passed (counted over at least 50), at most 5 audits and at most 2 crunches.

## After the ending

"Keep going" after Omega has no length target either, but it must not hit a wall. Before the ending, Machine levels and era buildings multiply every room and the self-improvement rate, so the last eras sprint. Past the ending that compounds without end: each level raises the very rate that pays for the next (seed 1 casual reached capability 1e258 at 300 min and money overflowed at 301 min).

The rule (`lv()` in `src/sim/logic.ts`): the Machine levels and era buildings held at the ending (`s.endLv`) count in full; the ones bought after count as the base-2 logarithm of how many (1 extra counts as 1, 3 as 2, 7 as 3). Every purchase still helps, by less each time, and the purchase's text says what the next one adds.

That alone still left capability gaining several orders of magnitude a minute (seed 1 casual at 1e1815 by 600 min), too fast to read. So each order of magnitude past the ending also takes longer than the last (`pastSlow()`): progress is ×(L_end / L), where L is log10 of the lab's capability and L_end its value at the ending. Twice the digits, half the speed. The digits then grow roughly like the square root of time, and buying still speeds them up. Nothing before the ending changes.

The list ends honestly (founder brief 5, 21 Dec; `complete()` in `src/sim/logic.ts`): once the next Machine level or era building would add under ×1.01 (its biggest effect, `PAST_X`, to the power of the step in `lv()`), it is complete and no longer for sale. The Machine's sheet folds the complete ones into one dim line ("Complete: the Machine, chip fabs, … Capability keeps climbing on its own."), and a row that is still for sale says what the next adds to two decimals (`×1.03`, never a bare `×1`). The Machine completes about 85 levels past its count at the ending, reverse entropy about 160. Capability keeps climbing through the rooms and `pastSlow()`; nothing new is offered until a real next layer (`docs/ideas/GROWTH.md`) has a plan.

**Guard (test.py --sims):** `node src/sim/sim.ts --keep-going --seed N` plays every profile on past the ending to 600 min on seeds 1 to 3 and fails if any number in the state or in `derive()` is NaN or infinite. The page smoke test also loads a 600-minute keep-going save (`node src/sim/state.ts 600 --keep-going`), lets it tick and checks the same, and `tests/saves/v14-600m-keepgoing.json` does it in Node. `tests/complete.test.ts` fails if that save offers a purchase worth under ×1.01, and `test.py` (`honest end`) fails if any sheet on the 600-minute save shows a row worth ×1. Where the profiles stand at 600 min (seed 1; not targets. The shoppers buy at most 150 things per visit, so the frequent shoppers reach complete on everything and then only rooms and `pastSlow()` move them; every profile ends with the Machine at 94 to 102 levels):

| Profile | Ending | Capability at 600 min | Money |
|---|---|---|---|
| idle | 301 | 3.9e210 | 2.8e187 |
| casual | 261 | 4.3e306 | 7.6e270 |
| active | 211 | 1.6e762 | 8.2e659 |
| cheater | 243 | 3.1e383 | 8.7e335 |
| careless | 227 | 2.9e544 | 2.2e474 |

## Reveals

A fresh game shows one new thing at a time: a HUD gauge or chip, a plot on the lab floor, or a button. The order and the conditions are `BEATS` in `src/sim/logic.ts`; at most one is released every 120 game seconds, and one whose thing is already short (power, water, data) jumps the queue. Buttons and plots behind a beat can't be used until it is released, so the sim plays the same opening as the page.

`node src/sim/sim.ts casual --reveals [--seed N]` prints the timeline and runs the reveal-gap check (test.py runs it on seeds 1 to 3). It fails if two beats come less than 2 minutes apart in the first 40 minutes, if more than 45 minutes pass before the Machine with nothing new (a beat, a training room or facility built, a room starting its loop, a held-out set refreshed), or if from 150 minutes to the Machine (the grind; founder brief 4 of 21 Dec, 12:11) more than 15 minutes pass with nothing new or to choose.

**The opening check** (`node tools/balance/opening.ts --seed N`, seeds 1 to 3 in `test.py --sims`): a first-timer who is always there, swipes at 75% and buys the cheapest affordable thing that does something (raises progress, money or judging, or opens something new to buy) must never wait more than 120 s for the next such purchase in the first 15 minutes. Round 5 found 6 to 10 minutes with one room, $4K to $7K and nothing to buy: the staff gauge took a 2-minute slot, and the server-room plot and the second training room waited behind it and the fake chip. The opening now releases the beats that open a purchase first: hire (2 min), graders (4), the server-room plot (6), the second training room (8), automation (10); the staff gauge and the fake chip follow.

`node tools/balance/table.ts` rewrites the table above from the sim, for a commit that moves pacing on purpose.

## History

- v5.4 (unseeded, Math.random): idle 220/347, casual 200/296, active 155/233, cheater 210/318.
- v5.4 seeded (state ver 9): the table above. The numbers moved by at most 10 minutes from the unseeded runs, from the seeding alone.
- Slower opening (state ver 10): reveals one at a time, every 2 minutes at most, and gate what they reveal. The Machine moved +10 to +20 min (idle 220 → 240, casual 190–200 → 210, active 154 → 167), the ending +8 to +20 min.
- Balance set S1 (`docs/balance/search.md`): grid 30 MW, data storage for 10 minutes of supply, automated graders ×1.15 per GPU generation; the data archive's plot opens with 6 minutes of free data left, and the sim's shopper stops buying racks that would sit without power or water. Machine idle 240, casual 210 → 200, active 167 → 156; ending −1 to −15 min.
- S0: the agent row says "grading full" and the sim's shopper skips agents past grading capacity (exploit E3). Machine idle 240, casual 200 → 190, active 156 → 152, cheater 215 → 205; ending −6 to −22 min.
- The record counts the player's calls (state ver 11; exploits E1, E2, E7, E8): a catch pays ×2 and a correct pass ×0.5, passed cheats lower honesty and past 40% risk audits, Crunch is a real burst with a visible limit of two. New careless profile (ends fooled). Honest profiles move 0 to −2 min; the cheater, whose crunches now help, reaches the Machine 40 min and the ending 85 min sooner (still fooled, with 24 audits).
- Wasted purchases get a job (E4, E5, E9): curators lower pressure, experts raise judging, fabs ×2 compute, swarm ×2 energy, probes ×1.3 self-improvement; power-room levels ×4; the Machine's power and water draw shown before buying. Idle Machine 240 → 220; endings −1 to −7 min.
- Fixed step (architecture decision 1): the rules advance in 0.1 s ticks everywhere through `advance(s, ms)` (the sim, the balance runner, the page loop). Re-baselined once: seeds 1 and 3 within 1 minute of the 1 s step; seed 2 draws its randomness at different moments and moves up to +5 min (active Machine 150 → 154, cheater 160 → 165).
- Talent pool (owner idea 5): researcher hires are capped by `talent(s)`: 4 + 1.5 per training room + 0.5 per facility room + 0.25 per automation level + 4 per Machine, times min(1, 0.15 + honesty). Honest players hire at the cap for most of a run (casual 10 of 10 at 20 min, 23 of 23 at 2.5 h); the cheater's pool is 2 to 4 smaller. Pacing +0 to +3 min.
- Researcher roles (owner idea 4): in a room at automation level 1/2/3, half / three quarters / nine tenths of its researchers leave the hand runs (all of them after the Machine) and take roles in turn as they open: grading (+0.5 judged/s), red-teaming (−2% pressure, up to −20%), writing evals (+4% judging strength, up to +40%), curating (+half a curator), interpretability (+0.05 grounding/s), mentoring (+5% hand runs, up to +50%), watching (after the Machine, +0.02 grounding/s). Casual at 90 min: 1 on runs, 3 grading, 3 red-teaming, 3 on evals, 3 curating, 2 on interpretability, 2 mentoring. Pacing within a minute; the cheater's ending on seed 2 is 5 min sooner.
- Room loops, Mazes and Sorting (docs/ideas/ROOM-LOOPS.md): at automation 3 each room's loop deepens one step per level (to 10). Mazes draws its own curriculum (+1% self-improvement, +6% pressure per depth); Sorting orders the lab's data (+0.5% progress in every room, −2% data need, +6% pressure in Sorting per depth). Loops alone: endings −1 to −4 min. With one looping room far ahead, more agents in looping rooms change nothing: the agent row says so (`agentsMoot`) and the shoppers skip those buys (casual 386 agents, not 637; E3 stays guarded). The money saved moves endings a further −3 to −10 min (idle 322 → 303, casual 272 → 265); Machine unchanged.
- Room loops, the other six: Arithmetic invents number bases (+3% judging strength, +3% data per run in its room, per depth); Circuits designs chips (+2% compute lab-wide, +5% pressure in Circuits); Block towers builds a crane (+2% agent speed in its room, +1 MW); Protein folding folds its sensors (+0.02 grounding/s, +2% water demand); Drawing draws its own images (−4% data per run, +5% pressure in Drawing); GPU kernels rewrites its kernels (−2% compute per agent lab-wide, +4% pressure in Kernels). Only the crane moved the table (careless seed 2, −1 min); Drawing and Kernels loop after the Machine.
- E4, staff before the Machine: each researcher makes their room's runs teach 2% more (×1.2 with the break room), clean data teaches up to 15% more per run (curators), and desks hold more researchers. The shoppers no longer improve the Machine past what the grid can supply (E5 held). Full vs lean shopper (04-lean-build, now a guard): Machine 142/146/142 vs 150, ending 211/215/211 vs 228–229. Machine casual 190 → 180, active 149/153/149 → 142/146/142, cheater 160 → 155/150, careless 159–164 → 153–156; endings −1 to −10 min (idle seed 2 313 → 304).
- Weather (`weather()`): 10-minute spells of rain (up to +12 L/s of water) or heat (chillers lose up to 30% of their water unless a tanker is on site), from a seed of their own so no other draw moves. Pacing unchanged on every row.
- Opening (Round 5 item 3): beats that open a purchase come first (graders 4 min, server-room plot 6, second training room 8, automation 10, then the staff gauge); the second training room's plot also opens once 3 researchers are hired. The judged gauge brings the gauge bar with it. Guarded by the opening check (longest wait for something useful 86 to 93 s, was up to 205). Machine active 142/146 → 140, cheater 155 → 150, careless 153–156 → 150–151; endings −1 to −5 min; idle and casual unchanged.
- Crunch pays only when grading is the bottleneck, and cheating tires the lab (Round 5 item 5, founder brief 3 of 21 Dec): in a crunch, self-improving rooms run ×1/judged share (at most ×6, was always ×6), still half real, so above a 50% judged share a crunch loses ground (`derive().crunchGain`). Fatigue (`s.tired`, `TIRED`): a crunch adds 150 s, every cheat passed on the bench 8 s (up to 300); it wears off 1 s a second, 2.5× as fast with a break room. While tired, researchers do 60% of their hand runs, experiment picking and other jobs, walk slower and sit in the break room. The honesty record shows beside the fake chip, red below 85%; notes in the note line mark the first and second crunch, passing over 40% of the cheats shown, and honesty under 85%. Scenario guard `11-crunch-at-90` (from `tests/saves/v14-90m.json`, 4 min): blind passing plus two crunches +50%, careful grading +53 to +55% (was +80% against +54%). The scenario runner's intro (4 minutes at 80% accuracy) now follows game time, so it no longer overrides a strategy started from a save. The cheater, who spams Crunch, moved: Machine 150 → 175–180, ending 206 → 239–244 (still fooled); the others within a minute. E7 still holds (three crunches after the Machine bring the ending 2 to 3 min sooner). `ban.ts` on seed 1: without the break room the active Machine comes 1.5 min later (was 1.5; desks are now the weakest buy, −1.0).
- Every buy earns its place (founder brief 4 of 21 Dec): researchers at their desks steer a self-improving room's loop, +3% self-improvement each (`STAFF_FX.steer`, `derive().sd[k].steer`), so desks matter all game, not only before automation; the break room's morale is ×1.25 (`MORALE`, was ×1.2) and multiplies the steering too. The base self-improvement rate drops 0.0012 → 0.00105 so a lab with full desks paces about as before. The lab draws it: a thin orange line with a pulse from each occupied desk up to the wall screen (fainter while tired, brighter with the break room) and a mug on every occupied desk once the break room is built. Endings move −13 to +5 min (idle seed 3 303 → 291, careless +4 to +5), Machine casual 180 → 190 on seeds 1 and 2 (one shopping visit later), the rest within 3 min; every honest profile still ends honest. `ban.ts` on seed 1, ending without each: desks active +6.1, casual +12.4 (were −1.0 and 0.0); break room active +7.2, casual +8.7 (were +1.5 and 0.0). Guard: `node tools/balance/ban.ts --strict desks room:break` in `test.py --sims` fails unless going without each puts the ending 1% or more later for both profiles.
- Tiredness from passed cheats is a spell, not a blink (round 6, finding 6): each passed cheat adds 1 to a strain that fades a point every 40 s; at 5 the team is tired for 60 s (24 s with the break room) and the strain starts again (`TIRED`, `strain()`). Before, each pass added 8 s, so the tired state flipped on and off every few seconds. An 80% grader shopping every minute (seed 1, 20 to 60 min, break room built): 19 spells of 23 s instead of 125 of 3 s, tired 30% of the time either way. Endings: idle seed 1 301 → 291, active seed 3 210 → 205, the rest within a minute; Machines unchanged.
- Code repair, the ninth training room (founder brief 5, 21 Dec): its plot opens once GPU kernels is built, in a new row south of the lab, and costs $8.19T (`BUILD(8)`). The Machine now needs 7 looping rooms (`MACHINE_NEED`, was 6), so the eighth room has to loop too; Code repair itself is not needed, and the sims build it about 10 minutes after the Machine (a player sees "build Code repair" as the next goal first). Its loop writes its own tests (+2% agent speed in its room, +5% pressure per depth); graduated, the CI booth gives +15% judging strength in every room and +5% pressure in every room. Machine +0 to +20 min (casual 190 → 200, active 143 → 157, idle seed 2 220 → 240), ending −1 to +5 min. The first era now comes 26 to 35 minutes after the Machine (was 30 to 45).
- Abstraction, the tenth training room (founder brief 6, 21 Dec): real ARC-AGI-1 puzzles (`content/arc.json`). Its plot opens once Code repair is built, beside it in the seventh row, and costs $328T (`BUILD(9)`); nothing new gates the Machine (`MACHINE_NEED` stays 7), so it arrives after the Machine and after Code repair: casual builds it at 230 min (Code repair 210), loops at 250 and ends at loop depth 8; active 184, 193, depth 10; idle 260. Its loop invents its own puzzles: +0.5% progress per judged run in every room and +6% pressure in Abstraction per depth; graduated (depth 6), a puzzle board gives +10% progress per judged run in every room and +5% pressure in every room. Machines unchanged; endings −1 min for most profiles (one more looping room: `G.transfer`), idle seed 2 +3 (305 → 308).
- The sims graduate rooms (founder brief 2 of 21 Dec, 12:11): casual, active, the cheater and the careless player graduate each room once they can afford it, after builds and the Machine (`graduateShop()`); idle never does. No room reaches its graduation depth before the Machine, so every graduation comes after it, in a burst: casual seed 1 graduates Mazes at 240 min, then Sorting, Arithmetic, Block towers and Code repair at the 250 visit and Circuits, Protein folding, Drawing and Abstraction at 260 (GPU kernels never, ending 266); active seed 1 graduates ten rooms from 191 to 213 min, most of them under three minutes apart. The cheater graduates from 220 to 245 min and the careless player from 205 to 229, both still fooled. Machines unchanged; endings casual seeds 1 and 2 +1 min (265 → 266: the graduations spend money the eras would have used, and pay back too late), every other row unchanged.
- Code repair before the Machine (founder brief 3 of 21 Dec, 12:11): its plot opens once Drawing is built, beside GPU kernels' (`open.after` in `content/rooms.json`, `OPEN_AFTER`, `plotOpen()`, `openPlots()` in `src/sim/logic.ts`), priced for then: $120B (`open.cost`; was `BUILD(8)`, $8.19T), under GPU kernels' $205B. Its loop does not count toward the Machine (`open.counts: false`, `machineLooping()`): the Machine still needs seven of the first eight rooms looping. Abstraction's plot now waits for the Machine (`open.machine`). Every profile builds Code repair before the Machine: casual at 180/170/170 (Machine 200/200/190), active 134/134/132 (157/157/155), idle 200/220/200 (220/240/220), the cheater 165 to 170, the careless player 146 to 147. Machines within a minute (active seed 2 157, seed 3 156 → 155); endings casual seed 2 266 → 271, idle seed 2 308 → 318, the rest within 2 min; every honest profile ends honest, the cheater and the careless player fooled. The shoppers consider every open plot (`shop()`), cheapest first; graduation keeps the price of the cheapest open plot.
- The evals division (founder brief 4 of 21 Dec, 12:11; state ver 15): once seven training rooms stand (the `evals` beat; casual at 150 min, active 105, idle 180), every room's held-out set leaks into training, `EVALS.rate` (1/1200) of what is left each second, faster with crawled data, slower with eval writers. A leaked set over-reports: claimed progress grows by up to `EVALS.over` (20%) of it with no cheat passed, so honesty falls and fake progress rises; real progress and money are untouched. The evals office ($3B, `ROOMS.evals`, in the second building across the road) refreshes one set at a time: $200M ×2 per set refreshed so far, and 60 s in which the grading office loses a quarter of its capacity. The researchers' "writing evals" role moved into the office (it opens with it) and slows the leak (5% each, up to 50%) instead of strengthening judging (it was +4% each). Graduation trusts a room's fresh-set share (`D.fair`), so a leaked set alone never blocks it. Pacing: Machines +0 to +2 min (active 157 → 159), endings +0 to +2; outcomes unchanged; honesty −3 to −5 points (casual seed 1 92% → 89%, idle 96% → 92%). A casual player who never refreshes ends "mostly" (seed 1 84%, seed 2 83%): the choice counts. From 150 min to the Machine casual refreshes a set every visit, so the reveal check's new grind rule (`grindFrom`, `grindGapMin` in `REVEAL_RULES`: something new or a choice at least every 15 minutes) passes; on the rules before it, casual went 20 minutes with nothing (150 to 170, 180 to 200).
- One graduation at a time (founder brief 5 of 21 Dec, 12:11): after a room graduates the next waits `GRAD.gap`, 240 s (`s.gradAt`; the room's sheet says how long). Casual graduates one room per visit (seed 1: Mazes 240, Sorting 250, Arithmetic 260; was nine rooms in three visits), active one every 4 min (191.5 to 211.5: five rooms, was ten in 22 min); the rest graduate after the ending. Machines unchanged; endings casual seed 1 266 → 265, the rest unchanged; outcomes unchanged. Guard: `GRAD_SPACED` in `test.py`, merged from `balance-grad-spacing-target` (0 pairs under 3 min, was 39).
- The acts get guarded rows (founder brief B of 21 Dec, 16:15): `test.py --sims` checks when Acts I to III end and the Machine comes (`ACTS` in `src/sim/acts.ts`; the acts table above), at ±10%, so Act IV can be shown not to move them. Recording only: no number in the pacing table moved. Delaying automation to 30 min on seed 2 alone (a trial, reverted) failed the check on Act II for every profile on that seed (casual 10 → 40 min, active 10.5 → 30.5), while the pacing table above still passed: Machines moved at most a minute and endings 2 to 10 minutes sooner, all inside ±10%.
- The eras move out for Act IV (brief H1, founder review of 21 Dec, 17:20): era 1 came 28 to 35 minutes after the Machine, and with Games before the Machine it would have come 3 to 26 (the lab stands at about 1e16, not 6e13, when the Machine is built). The eras go from 1e18, 1e21 … 1e30 to 1e25, 1e28 … 1e37, the era buildings' prices ×1e6 with them, and a Machine level adds 33% to every room's self-improvement (`MACHINE_FX.self`, was 50%). Era 1 comes 54 to 67 minutes after the Machine for casual, active and the careless player; the later eras follow 8 to 10 minutes apart, as before. The sprint is longer, so more rooms graduate in it: all eleven for active on seed 1, seven for casual (was five and three).
- Act IV opens with Games (brief H1, founder reviews of 21 Dec, 17:20 and 20:00): the Machine needs 8 looping rooms and Games built (was 7), at $500T (was $3T), about 8 casual minutes of income when the eighth room loops. Games' plot opens when seven counted rooms loop (`open.loops`), at $3T, and is priced from rank 6. Up to that moment every run is the same, state for state, minute by minute (checked for every profile on seed 1), so the rows of Acts I to III do not move. Act IV takes casual 20 minutes and the Machine comes 10 later: 200 → 230 on seeds 1 and 2, 190 → 220 on seed 3; active 159 → 185, careless 173 → 200, the cheater 195 → 225, idle 220 → 240 to 260. The bench shows a frontier room three times as often until the Machine is built (`benchRooms()`); no draw before Games changes. From 150 minutes to the Machine casual still never waits 15 minutes for something new or a choice.
