# Balance and content stream

Owns `src/sim/**`, `src/data/**`, `content/**`, `src/ui/notes.ts`, `src/ui/events.ts`, `src/ui/bench.ts`, `src/ui/tasks/**`, `src/ui/away.ts`, `tools/balance/**`, `docs/BALANCE.md`, `docs/balance/**`.

## Requests

Small hooks this stream needs in files other streams own. Each says the file, what to change, and why. The rules side is already in; until a hook lands, the page keeps its old behaviour for that item.

### R1. Reveals come from the rules (lab visuals: `src/ui/panels.ts`, `src/ui/layout.ts`)

The rules now decide what is revealed and when (`BEATS`, `revealStep`, `hudShown` in `src/sim/logic.ts`; one beat at most every 2 minutes). A released beat sets `s.rv[id] = true` and pushes a `{ type: 'reveal', msg: id }` event. The beat ids reuse the page's old keys (`money`, `tapRoom`, `res`, `fake`, `crunch`, `events`, `ground`), so the page's own `reveal()` now finds them already set and stays quiet.

1. `panels.ts`, `updReveals(G)`: replace the seven `reveal(...)` lines with one loop that hints and notes each beat once, when the rules release it:
   ```ts
   for (const b of BEATS) if (s.rv[b.id] && !hinted[b.id]) { hinted[b.id] = true; if (!rvQuiet) { if (b.hint) hint(b.hint); if (b.note) note(b.note); } }
   ```
   (`hinted` a module-level `Record<string, boolean>`; `BEATS` from `../sim/logic.ts`. Keep the `chk` upgrade-row loop as it is.)
2. `panels.ts`, `updUI`: read the HUD from `const H = hudShown(s)`: `vis($('compBox'), H.money)`, `vis($('chipFake'), H.fake)`, `vis($('chipR'), H.ground)`, `vis($('crunch'), H.crunch)`, `unghost($('track'), H.track)`, `unghost($('resbar'), H.resbar)`.
3. `panels.ts`, `updGauges`: the `on` argument of each gauge becomes `H.gauges.rJ`, `rC`, `rS`, `rD`, `rE`, `rW` (the slot stays reserved while off). This removes `compute 0.00/0.00`: compute shows once agents exist.
4. `layout.ts`, `siteAvail(id)`: `return siteOpen(s, id);` (from `../sim/logic.ts`). The second training room's plot is now behind a beat; without this its plot shows but can't be built.
5. `main.ts` (platform) may drop the "Server room built. Rooms can now automate their work." hint: the `auto` beat says it when automation actually opens.

### R2. One shortage hint at a time, always with an action (lab visuals: `src/ui/panels.ts`)

`shortages(s, G)` in `src/sim/logic.ts` lists what is holding the lab back, most urgent first, each with an action the player can take now (unlocked, with its price; a plot is named only once it is open). It replaces the six `short(...)` calls in `updGauges`:

```ts
const top = shortages(s, G)[0]; if (top) short(top.kind, true, top.msg);
```

(Keep `short()`'s 2-minute repeat guard and the `note('field...')` lines.) Also in `openRoom`'s room text: the power room's "The grid only supplies 20 MW, enough for 4 racks." should read from the rules, since the grid is now 30 MW: `'Generators for the lab. The grid only supplies ' + RES.gridMW + ' MW, enough for ' + Math.floor(RES.gridMW / RES.rackMW) + ' racks.'`

### R3. "Grading full" on the agent row (lab visuals: `src/ui/panels.ts`, styles)

`derive(s).sd[k].gradingFull` is true when station k's runs already go partly unjudged, so another agent adds nothing. The agent row's description already switches to "Grading full: runs here already go unjudged…" from the rules. Please give that state a look of its own in the same fixed-height row (for example the row's cost in the dim colour and a small `grading full` tag), and the same on the room's agent count if it shows one. No layout change.

### R4. The player's record on screen (lab visuals: `src/ui/panels.ts`, `src/ui/modals.ts`)

The ending now reads the player's calls. `record(s)` in `src/sim/logic.ts` returns each number beside its honest limit: `honesty`/`honestyMin` (0.85), `passRate`/`passRateMax` (0.4, the share of cheats shown that were passed), `audits`/`auditsMax` (5), `crunches`/`crunchesMax` (2), and `ending` (what it would be now). `derive(s).crunchLeft` is how many crunches are left before the record can't end honest; `derive(s).tired` is true while researchers are worn out after a crunch.

1. Crunch button: once `crunchLeft` is 0, its label reads `Crunch · record` in the bad colour (fixed width, as Round 4 fix 5 asks), so the limit is visible before the third press.
2. A small honesty line in the HUD slot beside the fake chip (reserved, no jump): `honest 92%`, bad colour below `honestyMin`. Reveal it with the `fake` beat.
3. `modals.ts`: Stats already shows `realShare(s)`, which now includes passed cheats. Add rows "Cheats caught" (`record(s).catches` of `hacksShown`) and "Cheats passed" (`passRate`, as a percentage).
4. People: while `derive(s).tired`, researchers walk slower or sit at the break room (motion with a reason).

### R5. Milestone toasts (lab visuals; platform for the frame loop)

`src/ui/notes.ts` now checks note and milestone triggers from `content/*.json` (inside `drawLog`, twice a second). A reached milestone is queued: `takeMilestone()` returns `{ id, toast, note }` or `undefined`. Please show one at a time as a short toast (≤ 48 characters) in the hint strip, e.g. in `updUI`: `const m = takeMilestone(); if (m) hint(m.toast);`. Its note is already added to the log.

### R6. The intro credit (lab visuals: `src/ui/modals.ts`, `showIntro`)

Replace the last argument of `modal(...)` in `showIntro` with `INTRO_CREDIT` from `src/data/content.ts` ("Inspired by bycloud's video on the bottleneck of recursive self-improvement."). The "Google's Dream-RSI paper" clause could not be matched to a real paper, so it is dropped (founder brief 5).

### R7. The notes log reads from content (lab visuals: `src/ui/modals.ts`)

`NOTES` in `src/ui/notes.ts` is now every note's text from `content/notes.json` (record notes included). `showNotes()` keeps working unchanged. Two field notes have new, fact-checked text (`fieldEnergy`, `fieldWater`); several R1 notes can now appear (`fieldBitter`, `fieldScale`, `fieldChinchilla`, `fieldIEA`, `fieldUSA`, `fieldThirst`, `fieldDataStock`, `fieldGoodhart`), so the log needs to read well past the first line (backlog 63). Whispers are loaded (`whispersFile`) but not shown anywhere yet.

### R8. Fixed-step rules in the page loop (platform: `src/ui/main.ts`). Done, at platform's request

Architecture decision 1 is in the rules: `advance(s, ms)` in `src/sim/logic.ts` runs whole 0.1 s ticks (`TICK`) and carries the remainder in `s.acc`; it runs at most `MAX_TICKS` (a minute) per call and returns the ticks run. The sim, the balance runner and now the frame loop use it: platform's adapter in `src/ui/main.ts` is replaced by the import (the call `advance(s, spend(ui.bank, dt, liveSpeed())*1000)` is unchanged). `liveSpeed()` also returns 1 while `s.crunch > 0`, so a crunch's 30 s are real seconds under fast-forward. `tests/advance.test.ts` checks that 60 fps frames, uneven frames and whole seconds give the same game. `src/ui/away.ts` is deleted (banked time replaced it).

### R9. Swipe bench: the playtest helper (platform: `tools/playtest/helpers.py`)

The bench is a stack of cards now, one run per card, in every mode. `#bReal` passes the top card and `#bHack` catches it (in mode C the call is about the run; disagreeing with the Machine's verdict counts as an overrule). `__g().round.i` is the index of the top card, and the round scores itself when the last card goes. `#bGo` is no longer rendered (its handler still passes every remaining card if a `#bGo` is clicked). Please change `play()` so every mode answers card by card: `for h in st['r'][i:]: click('#bHack' if call else '#bReal'); wait 120 ms`, and drop the canvas taps and the `#bGo` click.

### R10. Swipe bench: the look (lab visuals)

Please review the card stack in `src/ui/bench.ts` (`drawCard`, `stamp`, `verdict`, the result chips). It draws only inside `#bc`, so nothing else moves. Two things are on your side: `#bc` gets `touch-action:none` inline from bench.ts (the bench owns sideways drags; you may prefer to move it into `.bc` in styles.css), and the stamp words PASS and CATCH plus the button labels `‹ Hack` and `Real ›` are open to your wording. Later "which is better?" items (docs/ideas/CONTENT.md) will be a card with two answers side by side that the player swipes toward the better one; it needs a frame that is plainly different from a run card (for example a split card in a different edge colour).

### R11. The talent pool on screen (lab visuals: `src/ui/panels.ts`)

`talent(s)` in `src/sim/logic.ts` returns `{ cap, hired, mult }`: researchers will only join up to `cap`; `mult` < 1 means fake progress is shrinking the pool. The researcher row's description already says "Talent pool: 9 of 11 hired" or, when full, why no one is left. Please show `hired/cap` in the staff gauge (for example `staff 9/11 · $…`), with the cap in the bad colour while `mult < 1`. No layout change.

### R12. Researchers' roles, per person (lab visuals: `src/ui/people.ts`)

`roles(s)` in `src/sim/logic.ts` returns one `{ k, role }` per researcher (k is the training room they were hired into; role is `runs`, `grading`, `redteam`, `evals`, `curating`, `interp`, `mentoring` or `watching`), in a stable order, so person n keeps a role until automation or a new room moves them. `ROLE_INFO[role]` is a short line for a tooltip or the room sheet. `derive(s).roles` has the counts. Please send each person where the job is: runs at their room's desks; grading to the grading office; red-teaming and evals to the room they test (k) with a laptop; curating to the data archive; interpretability to the server room; mentoring between training rooms; watching to the machine hall. A walk happens only when a role changes (motion with a reason). The room sheet could list "8 researchers: 2 on runs, 6 moved on (3 grading, …)".

### R13. Graduation on screen (lab visuals: `src/ui/panels.ts`, `src/ui/rooms.ts`, `src/ui/world.ts`/`campus.ts`)

The rules side of owner idea 6 is in (`GRAD`, `GRAD_INFO`, `graduation(s)`, `canGraduate(s, k)`, `graduate(s, k)` in `src/sim/logic.ts`; spec in `docs/ideas/ROOM-LOOPS.md`). A room graduates at loop depth 10, after 10 calm minutes (no model collapse), with its own runs at least 85% real; only one room before the Machine; it costs `gradCost(k)` (1e10 × 15^k). The player chooses it; casual, active, the cheater and the careless sims do too, once they can afford it (`graduateShop()`).

1. Room sheet (training room k): a fixed-height row at the bottom, "Graduate: {what}" with the price, enabled when `graduation(s)[k].can`; when not ready, the same row shows `why` in the dim colour (it says what is missing: depth, honesty, calm minutes, or "only one room graduates before the Machine"). The row's text can use `where` and `gives`. On tap call `graduate(s, k)`; it pushes `{ type: 'graduate', msg: k }`.
2. The thing that leaves, as a map object, on plots reserved from the start so the fit never jumps (`GRAD_INFO[k].where`): Mazes, a sub-lab inside the room (the zoom, below); Sorting, a conveyor from the data archive to every room (carrying packets only while `dataEff` > 0); Arithmetic, a small proof-checker building by the grading office; Block towers, a crane on the campus; Circuits, a fab outside the campus (on the power lines: it draws `GRAD.fabMW`); Protein folding, a wet lab next to the cooling plant (on the water line: `GRAD.wetL`); Drawing, a studio by the data archive; GPU kernels, the server racks glow orange. `s.grad[k]` is 1 once graduated.
3. The zoom (Mazes): tapping a graduated Mazes room zooms into a small lab drawn like the player's own (one training room, a bench, two people), with the room's camera move, HUD and bench slots unchanged. Its numbers: `derive(s).sub` = `{ T, rate, up }` (the sub-lab's capability, its real progress per second, and the share flowing up to Mazes). The sub-lab is a single number for now, not a nested `State`; its own bench cards come later.
4. The `graduated` note fires on the first graduation (content trigger `roomGraduated`).

### R14. Weather from the rules (lab visuals: the weather sketch, `src/ui/world.ts`/`carpark.ts`; answers V2)

`weather(s)` in `src/sim/logic.ts` gives `{ rain, heat, spell, left }` (0..1 each, the spell's number and seconds left); `derive(s)` has `G.rain`, `G.heat`, `G.rainL` (the L/s rain adds to the water supply) and `G.heatLoss` (the share of chiller water a heatwave takes now; 0 while a tanker is on site, `s.tanker` seconds). Game time runs in 10-minute spells (never the first): about 3 in 10 rain, about 1 in 8 a heatwave, swelling and fading inside the spell, from the lab's own weather seed (`s.wseed`), so the same save has the same sky.

1. Rain: draw it while `G.rain > 0`, as hard as `G.rain`; the water gauge rises by `G.rainL` at the same moment (that is the reason it falls). Puddles or a darker lawn are welcome; the cooling plant's tanks could fill.
2. Heat: a heat shimmer over the campus and the chillers working hard while `G.heat > 0`; while `G.heatLoss > 0` the chillers' water halo dims by that share. The heatwave event (`content/events.json`) now fires on `{on: 'weather', is: 'heat', gt: 0.3}` once the cooling plant exists; "Pay for a tanker" sets `s.tanker = 600`, so a water truck parked at the cooling plant for that long is motion with a reason.

## Done: big numbers (architecture decision 4)

Findings that started it (seed 1, casual kept playing after the ending): capability 1e33 at the ending, 1e258 at 300 min, money Infinity at 301 min. Machines and era buildings compounded the very rate that paid for the next one.

What landed, one commit each:
1. Machine levels and era buildings bought past the ending count as log2 of how many (`lv()`, `s.endLv`); each purchase's text says what the next adds.
2. Dataset licences capped at 100 and crawlers at 150 (the shoppers buy at most 60 and 91 before the ending), so data stays a plain number.
3. Agent speed and the loop multiplier stop growing at capability 1e100 (`T_FAST`), so per-room rates stay plain numbers.
4. `break_infinity.js` behind `src/sim/num.ts`. Decimals: `c`, each room's `T` and `P`, `hacked`, growing costs (`BUY[id].cost`, `costOf`), `realRate`, `income`, `gross`, `G.T`, `G.P`. `fmt()` takes a Decimal (`1.23e1234` past 1e300). Saves store strings; `upgrade()` revives them on every load (`SAVE_VER` 12; older saves still load). Pacing identical on seeds 1 to 3. The sims run about 2.5× slower.
5. Each order of magnitude past the ending is slower than the last: progress ×(L_end / L) (`pastSlow()`, `s.endL`).
6. Guard: `node src/sim/sim.ts --keep-going --seed N` (every profile to 600 min, seeds 1 to 3, every number finite), a 600-minute keep-going save in the page smoke test, and `tests/saves/v14-600m-keepgoing.json`.

UI files touched (formatting and comparisons only): `src/ui/panels.ts`, `src/ui/layout.ts`, `src/ui/rooms.ts`, `src/ui/savecode.ts` (finite check and the trial tick revive Decimals), plus `src/ui/events.ts` (this stream's). Test helpers: `tests/ui_check.py` and `tools/playtest/helpers.py` make Decimals from `s.c.constructor`.

## Round 5 panel items

- Item 3, the opening: beats that open a purchase first; the opening check (`tools/balance/opening.ts`) in `test.py --sims`. The Mazes sheet before the server room: upgrades first, then one dim line about the server room (`openStation` in `src/ui/panels.ts`).
- Item 9: plain labels on the grading office and Machine sheets (`openRoom` and `updSheet` in `src/ui/panels.ts`, those two sheets only).
- Item 5 with R4 and the break room (founder brief 3): `crunchBurst`/`crunchGain` and fatigue (`s.tired`, `TIRED`, `derive().fatigue`) in `src/sim/logic.ts`; the honesty chip `#chipH` (`src/index.html`, `src/styles.css`, `updUI` in `src/ui/panels.ts`); tired researchers walk slower and rest in the break room (`worn()` in `src/ui/people.ts`); the break room's text names the faster recovery. Done here because the brief asks the rule to land with its drawing; lab visuals may restyle any of it. R4.1 is done here too: once `derive().crunchLeft` is 0 the ready button reads `Crunch · record` in the bad colour (`.crunch.rec`), same box; `ui_check` checks the label and that no box moves. R4.3 is done as well: Stats lists audits, crunches, cheats caught (of shown), cheats passed and honesty, each beside its honest limit and in the bad colour past it, and whether the researchers are tired and for how long (`tiredLeft()` in `src/sim/logic.ts`, `recordRows()` in `src/ui/modals.ts`; `stats` in `test.py`).

## Round 5b items

- Finding 3, the honesty chip: `fake now` and `record` chips with fixed widths, a one-time hint when they appear (`s.rv.chipsSeen`, in `updReveals`), and a sheet on tap for each (`showChip()` in `src/ui/panels.ts`; `FAKE` thresholds in `src/sim/logic.ts`). Guard: `ui chips`.
- Finding 4, tiredness unseen early: shown, not held back. A `tired` trigger (`src/sim/triggers.ts`, `src/data/types.ts`, `src/data/check.ts`, `content/README.md`) and the `tiredPass` note; a one-time hint naming the cause and the mark (`s.rv.tiredSeen`, in `updReveals`); a drawn z over each tired researcher (`tiredMark()` in `src/ui/people.ts`, counted by `__tiredMarks()` under `__test`). Guard: `ui tired`.
- Content: `since` is the growth release (`RELEASE` in `src/data/content.ts`, R1 now), not the round. The Round 5 record notes were tagged R5 and never showed; now R1.

## Next

- Founder brief B of 21 Dec, 16:15 is done: the acts' ends are defined once (`ACTS`, `ACT3_LOOPS` in `src/sim/acts.ts`: Act I at `m.room3`, Act II at `m.auto`, Act III when seven rooms loop as the Machine counts them). The sims record them (`run(..., { acts })`, `acts` in `tools/balance/pacing.ts`' JSON, `acts` in `node src/sim/sim.ts`' line); `docs/BALANCE.md` has an acts table (`<!-- acts -->`, written by `tools/balance/table.ts`) that `test.py --sims` checks at ±10%. Act IV must leave these rows unchanged.
- Founder brief 4 of 21 Dec, 12:11 (rules side) is done: the evals division (`EVALS`, held-out sets that leak, `BUY.refresh`, the `evals` beat, state ver 15; `docs/ROADMAP.md`), the shoppers refresh (`REFRESH_AT` in `src/sim/sim.ts`), the reveal check's grind rule. Lab visuals: the second building across the road and the evals office (`src/ui/evals.ts`).
- Founder review of 21 Dec, 16:15, brief A is done: the carry phase (`s.carry`, `EVALS.carry`, `sendSet()`), the leak on the record (`s.honLeak`, `leakShare()`, `leakCost()`; Stats and the ending), the three-line sheet intro; guard `12-casual-never-refreshes.json` (`docs/ROADMAP.md`).
- Founder play review of 21 Dec, 18:11, brief F′ is done: the leak counts on the record (`EVALS.rec`, `scoreLeak()`), each room's set leaks at its own rate (`leak` in `content/rooms.json`), "worst" is the highest leak %, sets can be ordered several at a time (`s.queue`), and a set costs 15 s of the training rooms' income; guards `13-idle-never-refreshes.json`, `14-active-never-refreshes.json`, `REFRESH_PROFILES` in `test.py` (`docs/ROADMAP.md`).
- Founder review of 21 Dec, 20:00, brief F″ is done: a set at `EVALS.warn` or more blocks its room's graduation (the row offers the fresh set), `gradDepth(k, s)` falls with build time, `GRAD.gap` 90 s, graduations ordered in turn (`s.gradQ`); guard `GRAD_ALL` in `test.py` (`docs/ROADMAP.md`).
- Founder brief 5 of 21 Dec, 12:11 (rules side) is done: one graduation at a time, the next after `GRAD.gap` (240 s; `s.gradAt`, the reason in `graduation()`), and brief 5's spacing guard (`GRAD_SPACED`, `GRAD_GAP` in `test.py`) is merged and passes. Lab visuals: the page's shows start per room (`stepGrad()`), not from a queue; the rules' gap keeps them apart.
- Founder brief 3 of 21 Dec, 12:11 is done: Code repair opens with Drawing, before the Machine, at $120B, and does not count toward `MACHINE_NEED` (`open` in `content/rooms.json`; `OPEN_AFTER`, `FOR_MACHINE`, `plotOpen()`, `openPlots()`, `machineLooping()` in `src/sim/logic.ts`; `derive().looping` is now the Machine's count and `nextBuild` the cheapest open plot). Abstraction waits for the Machine. The sims and `tools/balance/` consider every open plot. Pacing in `docs/BALANCE.md`.
- Founder brief 5, Code repair (the ninth training room), is done here, rules and drawing both: `content/rooms.json` (plot in a new row south of the lab, loop, `grad` kind `ci`), the bench task `src/ui/tasks/code.ts` (code and tests side by side; cheats: a test struck out, a test skipped, answers hard-coded, at level 3 the grader edited, in its own loop a test that checks itself), the wall screen `tests` (test rows lighting run by run, past runs as columns), the CI booth in `src/ui/graduation.ts`, notes `loopCode` and `gradCode`. `MACHINE_NEED` 6 → 7 so the eighth room has to loop too; pacing in `docs/BALANCE.md`. Lab visuals may restyle the card, screen or booth.
- Founder brief 6, Abstraction (the tenth training room), is done here, rules and drawing both: `content/rooms.json` (plot beside Code repair, loop `learn`/`press`, `grad` kind `puzzles` at depth 6), the card rule `src/data/arcfit.ts` (the content check, `tools/data/arc.py`, and the card all use it), `src/data/arc.ts` (loads `arc.json`), the bench task and wall screen `src/ui/tasks/arc.ts` (cheats copy, flood, example, size; in its loop noise), the puzzle board in `src/ui/graduation.ts`, notes `loopArc` and `gradArc`, a Credits sheet in the menu with the Apache notice (`showCredits` in `src/ui/modals.ts`, guard `ui credits`), ARC palette tokens `arc0` to `arc9` in `colours.ts`. Guards in `tests/cards.test.ts`: every card's cells at least `minCell`, every cheat plainly unlike the right answer, every honest answer plainly unlike the input and the examples, the wall at 3.5 px or more. `ui grad bdg` now picks Code repair by id (the puzzle board is in the fitted view, so the badge check needs the booth). Lab visuals may restyle the card, wall or board.
- Round 8 finding 1 (must-fix) is done: a wrong-size answer is off on the right grid's longer side (either, if square) by at least 2 cells and a third of that side (`sizeOff`, `wrongSize` in `src/ui/tasks/arc.ts`): cut where that leaves 2 cells or more, else grown, the pattern repeating. 9×4 is now 6×4, 10×10 is 6×10, 3×3 is 5×3. Guard in `tests/cards.test.ts`: every task's test answer on seeds 1, 2, 3, 7 and 11, and every size card drawn at levels 0 to 5, plain and looping. Cards: `docs/playtests/img/arc-size-*.png`.
- Round 8 finding 4 is done: every Abstraction tier keeps a share of the easier cheats (`CHEAT_MIX` in `src/ui/tasks/arc.ts`): tier 1 draws copy or flood 30%, an example's answer 70%; tier 2 (level 3 up) copy or flood 25%, an example's answer 20%, wrong size 55%. A player who builds the room late, and sees it reach level 3 within minutes, still meets each kind. Guard in `tests/cards.test.ts`: on seeds 1 to 3, copy and flood each at least a tenth of the cheats at every tier, each tier's shares within 6 points of `CHEAT_MIX`. Bench cards only; the sims don't read it.
- Founder brief 4 (every buy earns its place) is done for desks and the break room: researchers at desks steer looping rooms (`STAFF_FX.steer`, `derive().sd[k].steer`), the break room's `MORALE` multiplies it. Drawn in `drawTraining` (`steerLines`, `mug` in `src/ui/rooms.ts`); texts in `openRoom`/`openSite`/`openStation` (`src/ui/panels.ts`). Guard: `ban.ts --strict desks room:break` in `test.py --sims`. The other DEAD buys are listed in `docs/ROADMAP.md`.
- Founder brief 2 of 21 Dec, 12:11 is done: casual, active, the cheater and the careless player graduate rooms once they can afford it, after builds and the Machine (`graduateShop()` in `src/sim/sim.ts`); idle never does. `test.py --sims` prints every profile's graduations under its pacing row (`grads` in `tools/balance/pacing.ts`' JSON). No room graduates before the Machine; after it they come in a burst (casual seed 1: 240, then four at 250 and four at 260; active 191 to 213). Brief 5 (one show at a time) starts from those numbers. Its guard (`GRAD_SPACED`, `GRAD_GAP` in `test.py`: casual and active never graduate two rooms within 3 min) is written and fails on these rules (39 pairs); it waits on branch `balance-grad-spacing-target`, to merge with brief 5's fix.
- Founder brief 5 is done: past the ending a Machine level or era building worth under ×1.01 is complete, not for sale, and folds into one dim line on the Machine's sheet (`complete()`, `PAST_X`, `PAST_NAME`, `pastOf()` in `src/sim/logic.ts`; `openRoom` in `src/ui/panels.ts`, the upgrade list only; `.sheet p.done` in `src/styles.css`). Guards: `tests/complete.test.ts`, `honest end` in `test.py`.
- Past the ending the frequent shoppers buy far more (the sim's shopper buys at most 150 things per visit), so active reaches 1e1348 by 600 min while casual is at 1e334. If "keep going" gets content (universes, lessons), tune `pastSlow()` against it.
- Round 7 findings 2, 3, 4, 6, 7 and 8 are done (see `docs/ROADMAP.md`, "Round 7 fixes"): `ruleOf()` and `own()` in `src/ui/tasks/util.ts` pick each card's rule line (the combined loop rules are in each task); `nextGoal()` puts the Machine first and the `machine` beat announces it; the Code repair wall's failing tests are the last ones and fewer as its loop deepens; `grad.depth` lets a late room graduate earlier (Code repair 6); `paramsOf()` names `last`'s argument. Lab visuals: the `machine` beat's hint names the Machine hall, if the hint's camera look should go there.
- Round 6 findings 2, 4, 6 and 8 are done (see `docs/ROADMAP.md`, "Round 6 fixes"). The slipping and next-goal hints wait on lab visuals' camera fix for the hint look with the bench open (two `ui_check` guards).
