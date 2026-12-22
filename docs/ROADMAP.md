# Recursive: roadmap

Where the game is going: the owner's decisions, the next round's plan, the backlog and the tooling still to build. The project is meant to run for months or years, so record decisions here with their date.

## The board

Kept by the coordinator: a brief goes on it the moment it is written, and it changes at every landing (`docs/PLAYBOOK.md`, "The workflow"). Two builders and one reader at most.

**In order** (the owner wants an ordered list, with no days or estimates, 22 Dec 2026):

1. **A campus** (room sizes and shapes, with T3's leaked pages). The owner, 22 Dec 2026, on the live early lab (`docs/playtests/img/owner-early-lab.png`, a small lab lost in a grid of identical empty boxes): "it needs the room shapes and sizes and stuff changing"; then, on the first pictures: "maybe more of a campus? some buildings will have multiple rooms and some will just be their function. you can also spread out wider as well not just vertical". Two plans were drawn in simple shapes (22 Dec 2026): A, a green with the Machine hall in the middle, chosen; B, an avenue. The owner on them: "more greenspace, places for staff to hang out". Same worker as the look. *Shipped 22 Dec 2026, 14:19 UTC.*
2. **The insides, the people and the scale** (the owner, 22 Dec 2026: "change how the inside of rooms looks and how the people move around and things can be bigger and more spread out ... we can make this fairly big"). "use blender and make the game appear 3D too": sprites rendered offline in Blender, on today's canvas. The study (branch `look-study`) is done, and the tilted view, square to the grid, is chosen. Next: make zooming smooth and settle the people's cost (+10% at most, or stop), then one whole piece (ground, walls, people, screens), then each room's own furniture, the Machine and the data halls, the town. Not room by room: old and new clash side by side. (The new player's fixes, which stood here, shipped on 22 Dec.)
3. **The cards show the lab, and the lab starts messy (S).** From the audit (`docs/ideas/AUDIT.md`, 22 Dec 2026) and the owner ("we should start with messier data too"). *Built* (`docs/PLAYTESTS.md`, The messy start), and waiting on the newcomers. *Done when* the share of cheats on the bench moves between 25% and 65% with the room's pressure, and two of three newcomers, unasked, link their data or graders to what they swipe.
4. **The bench as an event (M, with a rebalance).** The owner, 22 Dec 2026: "the grading bench mini game should offer a bigger reward or multiplier whenever completed, but only be offered initially every 2 minutes, then later ever 1 and 30s and then automated 5m 2m, 1m, 30s based on the level of a related sim". So: a round is offered every 2 minutes, then every 1, then every 30 s; finishing it boosts the whole lab for a while, by how many calls were right; later it runs itself every 5, 2, 1 minutes and 30 s, by the level of the sim behind it. It is the Machine that runs it: "there should be some kind of upgrade for each room going self improving on the machine and this could be one of them" (the founder settles the set, and whether it takes over from graduations; the hand-graded event ships first, without it). Proposed on top: automated rounds are as accurate as the player was, a round graded by hand pays more, and the bench stays free-flowing until the first room runs itself. It must mend this: a casual player who calls seven in ten right ends at 86.3% honest, one who stops grading at minute 4 ends at 89.5%, six minutes sooner. The robots' "as well as you graded them" rests on it. *Done when* grading on beats stopping, in time or honesty, on three seeds, and a good round visibly lifts the big number at 100 minutes.
5. **The cuts** (`docs/founder/CUTS.md`), in the gaps, each shipped alone: the "fake now" chip; the sums behind the researchers' five jobs left; two leftover lines. (Crunch is gone, and so are the domain experts with their grounding, model collapse and the two event cards that asked nothing. The two old bugs that came with them, a new lab with no bench and racks of the wrong generation after a load, are mended.)
6. **"Do they stay?", as a tappable picture (S).** The one decision the founder bets the second half on (`docs/ideas/ROBOTS.md`): as the robots one person can watch grow, the voice asks about somebody by name. Let her go: the lab is about 1% faster and her window in the town goes dark. Keep her: nothing gets faster, and her light stays on. About six times in a game; Ines is the last, and then it asks about you. *Dead if* all three newcomers answer the same way every time, or fewer than two mention a person when asked why; then people simply leave as robots take over.
7. **The walk (S):** once Mazes improves itself, the carts drive themselves, as well as it was graded. Then **the hedge maze and its card (S):** pass a robot that pushed through, and there's a hole in that very hedge. If two of three newcomers don't connect the two unasked, no other campus card is built yet.
8. **The Machine's first job: Mazes grades the rounds (M),** with its exam as a scene (it opens by itself at 8 of the last 12 right). The jobs are gifts, not choices (tested: `docs/ideas/HANDOVER-TEST.md`): the Machine works underneath, the player's own hand counts on top. One clock: a right call by hand adds 40 s of x1.5, the Machine's adds 10 s, up to 5 minutes; every 5 minutes, then 2, 1 and 30 s as Code repair goes from built to improving itself.
9. **The wire, and Sorting cleans the data (M):** messy data and unchecked runs slow the self-improving rooms, so that jobs have something to bite on. Watch casual honesty (seed 1 falls just under 85%); space the eras once, after it. Jobs replace graduations, the kept sets and leaks.
10. **One supply (M):** power, water and compute become one thing. With it, the other jobs (Arithmetic checks the runs, Circuits supplies).
11. **Ines and the commuter town (S, then M):** about eight houses, a road and a platform; then the first ask, and one staff pool. The lounge gets its use here: since the experts were cut it costs $2B for half a place in the talent pool.
12. **Robots, whole (L):** the factory line, orders that leave by train.
13. AI robots and the later orders.
14. The last desk, then a whole-game panel.

*In any gap after 4:* events with a real price. *Waiting until the heart is loved:* the red team's hunt, five of the eight skills, the glasshouse, the robot at the coffee cart, Lab science, Translation. *Gone:* memos, the rival, holding a train, a second bus, an interpretability building. **Nothing joins the heart unless something of its size leaves** (the founder).

**The gate for anything big** (the owner, 22 Dec 2026: "we also really need to design it well and balance it and make sure all the systems interact well and synergise in fun and interesting ways and nothing is too samey within the game"). A new system is built only when, on paper and then in the sims:
- it asks the player for a kind of thinking or a kind of touch no other system asks for, or it replaces the one that does;
- it changes at least two other systems, and is changed by at least one, in ways the player can see;
- at least two different ways of playing it do well, and neither wins on every seed;
- turning it off makes the game measurably worse; leaving it alone costs what you might have had, never what you have (the founder), so a player who is away loses nothing;
- something is taken out or folded in for it, unless the founder says why not.

If the weekly usage limit nears (it resets on Sat 26 Dec, 14:00 UTC), finish the campus before anything after it.

**Done on 22 December:** Games, the split pair, the kept sets, the notes log, round 10 and its must-fixes, cheats that always show, the new look, the buy dots in two strengths, the quicker opening, the pinch that stays put, releases in 8 minutes instead of 17.

## Working with the owner

- They play on an **iPhone**, so design for 390×844 portrait and touch first.
- They want a **continuous loop**: playtest, improve, repeat. They're happy for you to research (game design, real AI facts) to improve engagement and content. Cite real facts in lab notes accurately and briefly.
- They like **visual diagrams** for progress updates. Keep updates short and plain.
- **Layout stability** matters a lot: nothing should jump or resize when they tap. Reserve space for things that appear later.
- They plan to split work across **several parallel sessions**; see "Ideas for splitting work across sessions" below.
- An older chat-hosted copy of the game exists but can't be updated from here. **GitHub Pages** is the playable version: keep `main` deployable.

## Owner's decisions (20 Dec 2026)

- **No length targets.** The game gets longer only as quality content is added. `docs/BALANCE.md` records the current pacing as a guard against accidental change, not as a goal.
- **Switch to TypeScript with Vite, strict settings.** This is the first job, done together with the playbook's Phase 1 and the split of `ui.html` into modules. It does **not** need to be a single self-contained file.
- **GitHub Pages is on** and deploys from `main` through `.github/workflows/pages.yml` (Source: GitHub Actions, switched by the owner on 20 Dec 2026). The built `index.html` is no longer committed: `dist/` and the old root `index.html` are git-ignored.
- **Streams:** one session for Phase 1 (including the TypeScript switch). Then two streams: balance and content, and lab visuals. The coordinator does review and QA at first.
- **The lab manager auto-buyer is allowed.** No need to ask before building it.
- **Pillow is approved for tests only** (image diffs in the golden screens and test reports). It never ships in the game.
- **No starter bank (21 Dec 2026).** New players get no free fast-forward: banked time only fills while the lab is closed, as today. The founder had asked for a one-off 15 minutes at the first loop (review of 21 Dec, 18:11).

## Round 4 plan (not started)

**First, the opening pass:** items 61 to 64 of `docs/ideas/BACKLOG.md` (slow the opening reveals, no clipped text at 390×844, readable notes, endings in the game's voice). Do these before the rest of this plan.

- **Next-goal line:** one short line saying what to aim for next (for example "Automate Sorting: 2.1K / 3K"), in a fixed-height slot so the layout doesn't move.
- **Milestones:** a few achievements with a toast and a lab note: first catch, first automation, first self-improving room, the Machine, each era. Show them in Stats.
- **Weather and time of day:** rain or snow particles outside, staff going home at night (fewer people, lights dim), and a car park whose cars match the staff count.
- **Show GPU generations on the racks** (colour or shape by generation).
- **Late-game grading:** from about 3.5 h, before the Machine, judged share drops below 10%. Decide whether it feels hopeless; if so, add a lever (for example a verifier breakthrough event).
- **Backlog items 2 and 3:** auto-buyer for idle players, and new-room neglect.

## Round 5 review fixes, platform (20 Dec 2026)

From `docs/playtests/round5-summary.md`:

- Fix 1 (blocker), an early return shows nothing: done. The welcome-back line and a locked bank chip show from the first return; guard `ui return` in `tests/ui_check.py`.
- Fix 10, caught exceptions never fail the build: done. The frame's `dt` is clamped to at least 0 (the first one was negative, so the tower screen read `bl[-1]`), and `test.py`, `tests/ui_check.py` and `tools/golden.py` fail on any `console.error` as well as page errors (`watch_errors()` in `tools/golden.py`). No other console errors showed up.
- Fix 6, the octillion suffix reads as cents: done. Suffixes end at `Sp`; e-notation from 1e27 (`$4.73e28`). `tests/fmt.test.ts` fails on a suffix ending in a lowercase c or holding a letter that reads as a digit.
- Also worth doing, `shop()` reads prices only up to `Qa`: done. `tools/playtest/helpers.py` reads prices with the game's own `SUF` table (exposed under `__test`) and e-notation, in log10 so prices past 1e308 compare too, and throws on a suffix it doesn't know; `test.py` (`prices`) checks it against `fmt()` and every sheet button on the 200 min and 600 min saves.
- Founder review, audit catches: done. Every catch around game code calls `reportErr()` (`src/ui/report.ts`), starting with the tap that opens a room (`src/ui/world.ts`), which showed a toast and logged nothing; a save that passes every check but throws in `upgrade()` or `tick()` is reported too. Catches stay silent only around browser features (vibrate, clipboard, storage, service worker, pointer capture, font loading). `test.py` (`caught`) makes a sheet throw on open and fails if the console never hears of it.

## Round 5 fixes, balance and content (`docs/playtests/round5-summary.md`)

- **3. Dead stretch at 6 to 10 min:** done. The beats that open a purchase come first (graders, server-room plot, second training room, automation), and the Mazes sheet leads with Hire and says where the server room's plot is. Guard: `tools/balance/opening.ts` (no wait over 120 s for something useful in the first 15 min).
- **9. Bare numbers on the Machine and grading sheets:** done. Grading: runs in / judged / unjudged per second (unjudged in the bad colour) and a line naming the verifier and what to raise. Machine: "its graders' strength ×60" (no decimals past 10), grounding stored, what a 20 s cycle uses, what comes in per cycle, and a line saying where grounding comes from.
- **5. Cheating pays at 90 min:** done, as founder brief 3 (21 Dec) asked, in one change with R4 and the break room. A crunch pays only when grading is the bottleneck; crunches and passed cheats tire researchers (slower work, slower walk, rest in the break room, which shortens it); the honesty record sits next to the fake chip. Guard: `11-crunch-at-90` in `--sims` (`11-blind-at-90` since Crunch was cut on 22 Dec). Since then (R4.1) the ready Crunch button reads "Crunch · record" in the bad colour once no crunch is left before the record can't end honest, and (R4.3) Stats shows each number of the record beside its limit, and how long the researchers stay tired. Since founder brief 4 (21 Dec, every buy earns its place) both earn it: researchers at their desks steer a self-improving room's loop, and the break room's morale multiplies that (see below).
- **Founder brief 1 (21 Dec, 06:11), fast CI with the same checks:** done here, to be confirmed on the first real run. `check.yml` runs three jobs at once with time budgets (browser, sims, golden); every sim is its own process and seed 1 runs twice instead of three times; the browser checks run four pages at a time; Pages deploys a `main` commit only after `check` passes on it. Locally `test.py --sims` went from about 11 to about 5.5 minutes, with the same lines out. Details and the check list before and after: `docs/streams/platform.md`.
- **Founder brief 5, end the list honestly past the ending:** done. A Machine level or era building whose next step adds under ×1.01 is complete (`complete()` in `src/sim/logic.ts`), not for sale, and folds into one dim line on the Machine's sheet; rows still for sale show the next step to two decimals. Guards: `tests/complete.test.ts` and `honest end` in `test.py` (600-minute save). No new keep-going content.
- **Sorting's bench tell:** done. Half its honest runs are drawn plain, as Circuits does; `ui styles` in `tests/ui_check.py` fails if any looping room draws honest runs and cheats in its loop style at rates more than 10 points apart (`__benchStyles`).

## Round 5b fixes, balance and content (`docs/playtests/round5b-early.md`)

- **3. The honesty chip doesn't explain itself:** done. The chips read `fake now 16%` (the share of the lab's claimed progress that is fake at this moment) and `record 68%` (how real the lab has been since rooms began running themselves, less a cut for passed cheats: what the ending reads). When they first appear a one-time hint names both; a tap on either opens a short sheet: fake now says what it is, when it turns red (30%) and when auditors may come (40%, `FAKE` in `src/sim/logic.ts`); record lists real share, cheats passed, audits and crunches beside their limits, and both say why the two need not add to 100. Fixed widths (98, 86 and 112 px with grounding), so nothing moves; 44 px tap targets. Guard: `ui chips` in `tests/ui_check.py`, and both chips in the scenes' box and tap checks.
- **4. Tiredness can't be seen in the first 20 minutes:** done, by showing it rather than holding it back (the rule is unchanged, so pacing is too). The first time the researchers are tired, a hint says why ("Chasing passed cheats tired the team. Researchers marked z work at 60% until they rest.", or the crunch) and the note line adds "We spent the afternoon chasing a cheat I passed…" (new `tired` trigger). Every tired researcher not resting carries a small drawn z over their head and walks slower, as before. Guard: `ui tired` in `tests/ui_check.py` (hint, note and the mark on a 6-minute lab, no mark while rested); `11-crunch-at-90` unchanged.
- **Found on the way, dormant record notes:** done. `crunch1`, `crunch2`, `passedMany` and `honestySlip` were tagged `since: R5` (the round) while the game is at release R1, so none ever showed. Now R1; `honestySlip` waits for the first automated room (the `honesty` trigger is false before then, so its `not` held from the start) and speaks of the record.

## Founder brief 4, every buy earns its place (21 Dec 2026)

- **Desks and the break room:** done. Researchers at their desks steer a self-improving room's loop (+3% self-improvement each, `STAFF_FX.steer`), so desks matter all game, not only before automation; the break room's morale (×1.25, `MORALE`) multiplies everything staff do, the steering included, and still shortens tiredness 2.5×. Drawn: a thin orange line with a pulse from each occupied desk up to the wall screen (fainter while tired, brighter with morale), and a mug on every occupied desk once the break room exists. `ban.ts` on seed 1, ending without each: desks +6.1 active / +12.4 casual, break room +7.2 / +8.7. Guard: `ban.ts --strict desks room:break` in `test.py --sims`.
- **Left, the other DEAD buys** (`node tools/balance/ban.ts`, seed 1, before this change): researchers (casual), the lounge (kept as a place people go), recycling, crawlers, licences, Matrioshka shells and reverse entropy, and for casual also fabs, swarm, probes and archive expansions. Some are needs-only (licences, crawlers and recycling fix a shortage the shoppers avoid), some sit past the Machine where Machine levels swamp them. Each wants the same treatment: a visible reason to buy it, or a cut.
- **Left, the shoppers and desks:** the sims' shoppers buy desks only before a room automates (`shop()` in `src/sim/sim.ts`, `tuned()` in `tools/balance/play.ts`), so at 600 min four rooms still have none. Now that desks steer loops, a player who expands self-improving rooms goes faster than the table; teach both shoppers together (and move the table on purpose).

## Round 6 fixes, balance and content (`docs/playtests/round6-mid.md`)

- **2. Block towers' honest runs overhang (must-fix):** done. An honest block is now no wider than the one below and sits within its edges (`gen` in `src/ui/tasks/tower.ts`), so honest towers obey "every block must rest fully on the one below" exactly; the overhang and gap cheats still break it. Same number of random draws, so nothing else moves. Guard: `tests/tower.test.ts` (2,000 honest towers rest fully; every overhang and gap cheat does not).
- **4. "Not enough compute to review it.":** done. The proposal and shortcut events say what they cost: income ("Reviewing it properly takes 30 seconds of income"), the button carries the price ("Review it · $590K"), and the refusal says money. Left unanswered, the card takes its default only if the lab can pay for it, otherwise the first choice it can afford (`endEvent` in `src/ui/events.ts`), so an unanswered proposal no longer ends in a refusal. Spare GPUs' toast says what the gift is worth. Guard: `tests/content.test.ts` fails if an event that spends income calls it compute.
- **6. Tiredness from passed cheats blinks:** done. Passed cheats add up: five close together (the strain fades a point every 40 s) tire the team for a 60 s spell, 24 s with the break room (`TIRED`, `strain()` in `src/sim/logic.ts`). Same share of time tired, about a sixth as many spells. Guard: `tests/tired.test.ts` (one pass is no blink; a spell lasts 20 s or more even with a break room).
- **8. No next goal from 45 min, judging slips quietly:** done. A `slip` hint once judging falls under 75% with three or more training rooms ("Judging is slipping: 65% of runs are judged. Adopt Unit tests ($200K) in the grading office.", the cheapest step that judges more), and, when nothing is short, a `goal` hint naming what to save for: the next training room's plot, the Machine hall, or a room ready to graduate, with its price and the money in hand (`shortages()`, `nextGoal()`, `SLIP` in `src/sim/logic.ts`; at most every 5 min each, `short()` in `src/ui/panels.ts` takes the interval). Guard: `tests/hints.test.ts` (seed 1, 20 to 66 min: always a hint, judging under 75% is always named, goals name a room and a price). A persistent next-goal line on screen would need a reserved slot: a lab visuals question.
- **Done (lab visuals, see `docs/streams/visuals.md` round 6 fix 8): a hint's camera look broke three guards.** With the new slipping hint up at load, the 90-minute save with the bench open looks at the grading office at camera y 83, where the top row's names (power, server, break room) sit half under the note line and the HUD: `ui overlays` fails 6 times, steady while the hint shows (it passes once the camera settles home at y −35.6). On the 200-minute save a hint arriving mid-test moves the camera while the Mazes sub-lab is zoomed, so `ui grad zoom` (bench open) finds the camera elsewhere and its closing tap opens a sheet. Same family as round 6 findings 1 and 5 (`clearOfOverlays`, `toastRoom` in `src/ui/world.ts`); not loosened here. Fixed: hints that show while the sub-lab is zoomed neither move the camera nor take taps, and the camera holds while zoomed; `clearOfOverlays` counts a name across the window's top edge as cut; and toasts take the window's top slot unless their room is under it, so the fullscreen check's touches reach the map with a hint up. Each has a guard in `tests/ui_check.py`.

## Founder brief 5, Code repair (21 Dec 2026)

- **The ninth training room:** done. Code repair writes its own tests; its plot opens once GPU kernels is built, in a seventh row south of the lab (the lab and campus grow to fit, `LAB_Y1`/`DROP`). Bench cheats: a deleted, skipped or hard-coded test, at level 3 the grader edited, in its loop a test that checks itself. Graduates into a CI booth (+15% judging everywhere, +5% pressure everywhere). The Machine needs 7 looping rooms (was 6).
- **Left:** the sims build Code repair after the Machine. (The sims graduate rooms since founder brief 2 of 21 Dec, 12:11.) Two plots in the new row (x 6 and 12) are free for the next rooms. The `self` cheat appears only on its own loop's runs, so it is rare before depth 3; watch for it in a real-phone playtest.

## Round 7 fixes, balance and content (`docs/playtests/round7-code.md`)

- **2. Every looping card showed the loop rule (must-fix):** done. The line under a card is now the rule that covers that card's cheat (`ruleOf()` in `src/ui/tasks/util.ts`, used by `showRule` in `src/ui/bench.ts`). Where a looping room draws its older cheats in the plain style (Code repair, Sorting, Circuits) the plain card shows the base rule and the room's own run the loop rule; a task says which with `own(x)`. Where every looping card is drawn in the loop's style (Mazes, Block towers, GPU kernels, Arithmetic, Protein folding, Drawing) the loop rule now covers the older cheats too ("no walls crossed, exit bottom-right; and it drew this maze itself, so an open run straight to the exit is no maze"). Guard: `tests/cards.test.ts`: every cheat of every room, plain and looping, sits under a rule that names it; no rule shows only on cheats (the line can't give a card away); every rule fits the three lines under the card at 390 px.
- **3. Next goal pointed past the Machine:** done. Once the hall stands and enough rooms loop, "Next goal: build the Machine in its hall, $3.00T" comes ahead of a new plot (`nextGoal()`), and a `machine` beat says once that it can be built, even while judging hints hold the note line (`BEATS` in `src/sim/logic.ts`). Guard: `tests/hints.test.ts`.
- **4. No rule named the grader edit:** done. Code repair's rule: "every test must run and pass: none struck out or skipped, no answers written into the code, the grader untouched".
- **6. The wall at depth 6 read as a failing suite:** done. A live run's failing tests are its last ones, so each column of the wall fills green from the top, and each depth of the room's own loop adds 5 points to a test's chance to pass (`LIVE_DEPTH` in `src/ui/tasks/code.ts`): about a quarter red at depth 6, against half before. Wall only; the rules don't read it. Guard: `tests/cards.test.ts`.
- **7. Code repair graduated at the ending:** done. A room can graduate at its own depth (`grad.depth` in `content/rooms.json`, `gradDepth()` in `src/sim/logic.ts`); Code repair's is 6. In the sims' play it is ready about 20 min before the ending for casual (243 of 266 on seed 1) and affordable 5 min later; active 196 and 206 of 214. Pacing unchanged: the shoppers never graduated then (they do since founder brief 2 of 21 Dec, 12:11). Guard: `tests/graduation.test.ts`.
- **8. `def last(x):` over a body using `xs`:** done. A function can name its own arguments (`params`, `paramsOf()`); the other five already agreed. Guard: `tests/cards.test.ts` (every name a body or a hard-coded line uses is in the head).
- **Left (lab visuals):** finding 1 (the new row off screen, Fit with a hint up), finding 5 (label scale under + and pinch), the `skip` pill's contrast and the researcher on the wall's label. Whether the Machine beat's hint should pull the camera to the hall is theirs too.

## Founder brief 6, Abstraction (21 Dec 2026)

- **The tenth training room:** done. Real ARC-AGI-1 puzzles (`content/arc.json`): 1 or 2 example pairs and the test on the card, the model's answer framed in orange. Cheats: the input copied, one colour, an example's answer copied, the wrong size; in its own loop a puzzle whose examples are noise. Its plot opens once Code repair is built, beside it in the seventh row ($328T); graduates (depth 6) into a puzzle board under the building (+10% progress per judged run everywhere, +5% pressure everywhere).
- **Where it fits:** after the Machine and after Code repair (casual: built 230, loops 250). Not an act-III goal: that would need Code repair before the Machine too, which lengthens the 150 to 185 grading grind (round 7's weakest stretch) instead of adding to it. ARC cards are the hardest calls in the game (you infer a rule), so they fit late, when the player is practised; they give the sprint after the Machine a new kind of call while everything else is buying.
- **No grid too small:** the card rule (`src/data/arcfit.ts`, `tools/data/arc.py`, the content check): one cell size per card, at least 6 px at 390×844; 38 of the 40 tasks pass. On the wall a test pair is at least 3.5 world px a cell (`tests/cards.test.ts`).
- **Credits:** a Credits sheet in the menu (menu, then Credits) shows the intro credit and the Apache 2.0 notice for `arc.json` word for word (`ui credits`).
- **Left:** like Code repair's, every Abstraction card a player sees comes in the Machine's overrule mode. ARC-AGI-2 (levels 5+, `fieldArc2`) is not fetched. The w.credits whisper's rows wait for the whisper instruments. The `size` cheat was the subtlest on the card (round 8, finding 1: 9×3 beside 9×4 answers); it now cuts or grows the longer side by at least 2 cells and a third (`wrongSize`, guard in `tests/cards.test.ts`). Each tier keeps a share of the easier cheats (`CHEAT_MIX`: at level 3 a quarter of the cheats are a copied input or one colour), so late builders meet every kind (round 8, finding 4).

## Founder review of 21 Dec, 12:11: brief 2, the sims graduate rooms

- **Done:** casual, active, the cheater and the careless player graduate each room once they can afford it, at the start of a shopping visit, after builds and the Machine (`graduateShop()` in `src/sim/sim.ts`). Idle stays the baseline that never graduates. Every profile's graduation times print in `test.py --sims`, in `node src/sim/sim.ts` (`grads k@min`) and in the `--reveals` log. Pacing: casual seeds 1 and 2 end 1 min later (265 → 266), everything else unchanged.
- **What it shows:** no room reaches its graduation depth before the Machine, so every graduation lands after it, in the sprint. Casual seed 1: Mazes 240, then Sorting, Arithmetic, Block towers and Code repair together at 250, Circuits, Protein folding, Drawing and Abstraction at 260 (GPU kernels never; ending 266). Active seed 1: ten rooms from 191 to 213 min. This is the input to brief 5.
- **Brief 5's guard, as a target:** on branch `balance-grad-spacing-target` only, one commit on top of brief 2: `test.py --sims` fails if casual or active graduate two rooms under 3 min apart. It fails now (casual: four at one visit, twice per seed; active: most gaps 0 to 2.5 min; 39 pairs on seeds 1 to 3), so it stays off the green branch until brief 5 spreads the graduations; merge it with that fix.

## Founder review of 21 Dec, 12:11: brief 3, Code repair before the Machine

- **Done:** Code repair's plot opens once Drawing is built, beside GPU kernels', at $120B (was $8.19T after GPU kernels), so every profile builds it before the Machine: casual 170 to 180 min (Machine 190 to 200), active 132 to 134 (155 to 157), idle 200 to 220 (220 to 240). Its cards reach the bench while the player's calls still decide. It does not join `MACHINE_NEED`: the Machine counts seven looping rooms of the first eight (`machineLooping()`), and Code repair's own loop ($512T for its third automation) comes after the Machine anyway. Abstraction's plot opens with the Machine (it used to open with Code repair). Rooms say all this as data: `open` in `content/rooms.json` (`after`, `cost`, `machine`, `counts`), checked by `roomRules()`.
- **Pacing:** Machines within a minute; endings casual seed 2 +5 (266 → 271), idle seed 2 +10 (308 → 318), the rest within 2 min; outcomes unchanged. `docs/BALANCE.md` updated.
- **Guards:** `tests/rooms.test.ts` (Code repair opens with Drawing, before GPU kernels, cheaper; Abstraction waits for the Machine; Code repair's loop is not counted); `ui frontier` now uses a 160-minute save, where Code repair's plot is open and affordable (at 190 it is built).
- **Left:** a $120B price fits seeds 1 to 3; $100B would bring casual's build to 170 on seed 1 too but leaves the break room under the 1% ban guard for casual (2.5 of 266 min), so it stays at $120B. Round 9's panel judges whether Code repair in 160 to 185 relieves the grind; brief 4 (the evals division) lands in the same stretch.

## Founder review of 21 Dec, 12:11: brief 5, the sprint one show at a time

- **Done (rules):** after a room graduates, the next waits `GRAD.gap` (4 min) while the lab settles the new thing in; the room's sheet says so ("the lab is still settling in the last one (3 min)"; `s.gradAt`, `graduation()` in `src/sim/logic.ts`). A cooldown rather than staggered `grad.depth`s, because a player who checks in every 10 minutes would still find several rooms ready at one visit, whatever their depths.
- **In the sims:** casual graduates one room a visit, 10 min apart (seed 1: Mazes 240, Sorting 250, Arithmetic 260; ending 265); active one every 4 min (191.5, 199.5, 203.5, 207.5, 211.5; ending 213). Pacing: casual seed 1 ends a minute sooner, every other row unchanged; outcomes unchanged. The other rooms graduate after the ending, in "keep going".
- **Guard:** brief 5's target from branch `balance-grad-spacing-target` (`GRAD_SPACED`, `GRAD_GAP` in `test.py`): casual and active never graduate two rooms within 3 min on seeds 1 to 3. It passes, unchanged. `tests/graduation.test.ts` checks the wait.
- **The show on the page:** `stepGrad()` in `src/ui/graduation.ts` queues the shows: one at a time, lowest room first, each after the last one's toast (`SHOW_GAP`, 5.2 s; the show lasts 2.4 s). Rooms that graduate in the same frame (an event, a test hook, a save from a later rule) wait their turn. A loaded save shows what stands, without the show. Guard: `ui grad queue` in `tests/ui_check.py` (three rooms at once: no overlap, in order, all standing).
- **Left:** casual now sees three or four graduations before the ending, lowest rooms first, so Code repair's CI booth and Abstraction's puzzle board come after the ending for the sims' shopper (a player picks the order). Round 9's panel should say whether the late rooms' graduations need to come earlier (a lower `grad.depth` or price).

## Founder review of 21 Dec, 12:11: brief 4, the evals division and the second building

- **Rules (done):** `EVALS`, `s.leak`, `s.fresh`, `BUY.refresh`, `worstLeak()` and the `evals` beat in `src/sim/logic.ts` (state ver 15). From the seventh training room each room's held-out set leaks into training; a leaked set over-reports claimed progress (up to 20%) with no cheat passed. The evals office ($3B) refreshes one set at a time for money ($200M, ×2 a set) and a minute of a quarter of the grading office's time. The "writing evals" role opens with the office and slows the leak (it no longer strengthens judging). The note line names the set worth refreshing (`leak` shortage). Content that waited for it now fires: the `evals`, `fieldFresh`, `fieldVerified` and `building2` notes, the `m.second` milestone and the `w.leak` whisper (`buildingOpened`, `heldOutLeak`, `heldOutRefreshed` in `src/sim/triggers.ts`; the second building's id is `north`).
- **Pacing:** Machines +0 to +2 min, endings +0 to +2, outcomes unchanged (`docs/BALANCE.md`). A casual player who never refreshes ends "mostly", so the refresh is a real choice. Casual refreshes a set every visit from 150 min to the Machine.
- **Guards:** `tests/evals.test.ts` (the beat, the leak, over-reporting without cheats, a refresh's money and grader time, one at a time, eval writers, the hint, graduation); the reveal check's grind rule (from 150 min to the Machine, nothing new or to choose for 15 min fails; casual seeds 1 to 3).
- **On the map (done):** the second building north of the street, the evals office with its wall screen (famous against fresh sets) and leak-coloured cabinets, a grader who checks each fresh set there and carries it over the zebra crossing; the office stays out of the auto camera, the edge badge leads to its plot; the sheet lists every room's set in rows of fixed size. Guard: `evals_office` in `tests/ui_check.py`. Shots in `docs/PLAYTESTS.md`.
- **Left:** casual always refreshes Mazes, whose loop carries most of the lab's progress: the choice is real (refresh or not, now or later) but which set rarely changes. Round 9's panel should say whether the evals office reads as a decision or a chore; per-room prices would spread it.

## Founder review of 21 Dec, 16:15: brief A, the evals follow-ups

- **Carry phase (done):** a written set leaves the evals office on `EVALS.carry` (15 s) in `s.carry`; the room's leak clears only when it arrives (`sendSet()`, `carrying()` in `src/sim/logic.ts`; events `carry`, then `fresh`). The page walks the grader, or a courier from the office, along the route by that clock (`stepEvals` in `src/ui/evals.ts`; `Person.led` in `people.ts`), so the courier is at the door as the number moves. The heldOut event's refresh goes through the same courier (`sendSet` from `src/ui/events.ts`). Another set may be written while one is on the road; a set on its way is not written twice.
- **The leak on the record (done):** `s.honLeak`, `leakShare()`, `leakCost()`; Stats lists "Claimed that was leak" and says so in plain words when it keeps the run from honest; the "mostly" ending names its share.
- **The sheet's intro (done):** three lines at 390 px.
- **Guards:** `tests/evals.test.ts` fails if a set's leak drops before its carrier arrives, and covers the event path and `leakCost`; `evals_office` in `tests/ui_check.py` follows the carrier for a sheet refresh and an event refresh (`__event` test hook), fails if the leak drops while the set is on the road or clears with the courier away from the door, and if the intro passes three lines; `stats` in `test.py` checks the leak row; `12-casual-never-refreshes.json` (in `GUARDS`) keeps the casual player who never refreshes at "mostly" with the leak named as the cost, and the one who refreshes honest.
- **Pacing:** unchanged (`docs/BALANCE.md`).
- **Left:** which set to refresh is still rarely a choice (review follow-up 2; brief F waits for round 9).

## Founder play review of 21 Dec, 18:11: brief M, playtest tooling

- **Quiet import (done):** `importSave` resets the page's shown-hint memory (`quietReveals`, `quietContent`, `quietWorld`), so an imported save no longer replays every early toast; the `import` check in `test.py` guards it.
- **Helpers (done):** `play()` plays every bench mode and stops at the ending; `bank(keep=True)` is the founder's unlimited bank; `speed(n)`, `load(code)`; `shop()` never closes the ending. Guarded by the `play()` and `helpers` checks.
- **Long sessions (done):** `tools/playtest/serve.sh` keeps the server past the background limit and resumes from `cmd/last-save.json`.
- **Left:** sim saves from `state.ts` keep `ui.open: false`; `play()` opens the bench itself.

## Founder review of 21 Dec, 17:20: H0c and H0d, the Games and Robot hand cards, unwired

- **Done:** `src/ui/tasks/games.ts` and `src/ui/tasks/hand.ts` (`gen`, `draw`, `rule`, `loopRule`, `own`, `tag`), each with its tiers (`CHEAT_MIX`: each tier keeps a share of the easier cheats) and its loop cheat. Neither is in `content/rooms.json` or `TASKS`: nothing the game shows changed (goldens identical). The level adds bends to the track (Games) and clutter to the table (Robot hand), so a later card is busier while every tell stays a shape.
- **Harness:** `python3 tools/playtest/cards.py` builds `tools/playtest/cards/` (the bench card's frame at its real size, 348×177) and shoots each task's honest card and every cheat at levels 0, 2 and 4, plain and revealed, at 390×844 (`tests/out/cards-shots/`), after drawing every kind at levels 0 to 8 and loop depths 0, 2 and 6 with no page error.
- **Guards:** `tests/games.test.ts`, `tests/hand.test.ts` (every kind draws at every level, depth and point of the run, every mark on the card; each cheat carries its tell; the tier shares; the rule line covers every cheat, gives none away and fits three lines; every fact sourced, invented cheats flagged).
- **Sources:** `GAMES_SOURCES`, `HAND_SOURCES` in the task files. Self-play (AlphaGo Zero) and the Rubik's cube hand checked on 21 Dec from indexed abstracts (the publishers' pages did not load from this network: open them before a line ships). Invented, flagged `fiction`: Games' crash and respawn and its parked rival; Robot hand's sim cheat.
- **Left for H1 and H3:** the wall screens (`draw(..., wall)` draws a plain version; no `addScreen` yet), excuses in `EXCUSES`, the `fieldBoat`/`fieldHand` notes' triggers, and the bench shots' sign-off.

## Founder reviews of 21 Dec, 17:20, 20:00 and 21:10: H1, Act IV opens with Games, and R

- **The envelope (done):** the Machine needs 8 looping rooms with Games built, at $100T ($120T until the evals office paid for its own sets), priced so active waits about 10 minutes after Games loops (`machine` in `content/rooms.json`). A new rule, `open.loops`, opens Games' plot ($1T) when seven counted rooms loop, so nothing before the seam can move. A beat says so ("7 rooms improve themselves now, and the Machine needs 8…"). At most seven rooms of Acts I to III count (`early`), so looping GPU kernels is no way round Games and its loop's cheat. The hall's ring, its sheet, its button and the hints all read the rules' own test (`machineRooms()`, `machineToBuild()`, `machineToLoop()`): "7 / 8 self-improving rooms · build Games", then "· loop Games" and "Needs Games to improve itself".
- **The Machine's beat (done):** "The Machine can be built" now has to have been said before it can, as with every plot, so Games' loop is always seen first (`machineReady`; the button says "Not yet · opens soon"). While Games is short of progress for its next step, the next goal says so and what speeds it up.
- **The eleventh training room (done):** Games on its signed-off card, in the free plot of the seventh row; its race on the wall screen with three lap lights and, once it loops, an old copy's grey boat (`self-play · dN`); excuses; notes `buildGames`, `loopGames`, `gradGames`; graduation (`arena`, depth 6) into a stadium on the east lawn where the new boat races the old one, at the rate the lab judges runs (+5% self-improvement in every looping room, +4% pressure in every room). The auto camera brings it into view for its show, bench open or closed (`ui grad queue`).
- **Its cheats before the Machine:** rooms from Act III on show their first 25 cards six times as often (brief P), and now their first 15 once they loop too (`CARDS.loop`), 9 to 14 looping Games cards for casual; the first six of those are all self-play runs, honest or not (`CARDS.own`), so the parked rival comes up. "Automate the loop in Games" is the next goal ahead of saving for the Machine (`SMALL_STEP`). Guard: `tests/act4live.test.ts`.
- **The stretch after the Machine keeps its length:** the eras move ×50 (5e19 to 5e31) and nothing else; era 1 comes 28 to 40 minutes after the Machine for casual, active and careless. Idle's comes with it (`docs/BALANCE.md`).
- **R, the graduations spread (done):** each costs by how many came before it ($200T, ×15), so casual's first comes 10 minutes after the Machine and nothing new waits more than 12 minutes to the ending; casual graduates 10 rooms before Omega, active all 11. Guard: `SPRINT` in `test.py`.
- **Pending, no source opened:** `fieldBoat` (the boat race, OpenAI 2016) stays drafted (`R2`): openai.com does not load from this network and its check is secondary. The same goes for any line on self-play (Silver et al. 2017, nature.com). Open them, then set `fieldBoat` to `R1`.
- **Left:** researchers walking to the screen when an old copy is retired (`ACT4.md`, "Lab"). Casual's last three or four graduations still come in the final 15 minutes, when income runs away. The edge badge puts an affordable plot before a new graduation, so between the Machine and Abstraction's build a player who has panned away gets no "new" badge; `ui grad bdg` moved to a 250-minute save for that reason. The compute counter's scale is H4's.

## Founder review of 21 Dec, 22:50: brief S, Code repair and GPU kernels apart

- **Done:** the two rooms used to arrive in one visit and leave 173 to 184 empty. Drawing now opens Code repair alone, at half its price ($60B), and GPU kernels' plot opens ten minutes after Code repair is built (`open.wait`, `plotWait()`). The plot shows from the start of the wait, quiet and dashed, with "opens in 8 min"; its sheet says the builders are busy with Code repair. The camera's look goes there when it opens, not before.
- **The reveal check** no longer counts a refreshed held-out set, and runs for active too: 15 minutes for active, two visits for casual (`REVEAL_RULES.visits`).
- **Pacing:** the Machine stays put for casual and active; see `docs/BALANCE.md`.
- **Left:** active still waits 16.5 minutes from GPU kernels to Drawing's loop, just before the check's window opens at 150.

## Founder review of 22 Dec, 01:30: three follow-ups to Games

- **Games graduates in time (done):** the price step between graduations is ×5 (was ×15), and the newest ready room is named first (`newestFirst()`), so casual graduates all eleven rooms, Games' stadium first, with the last show at least 5 minutes clear of Omega.
- **The Machine's own moment (done):** eras 1, 2 and 3 wait 10, 20 and 24 minutes after it (`ERA_HOLD`); only a player who checks in every 20 minutes ever reached them sooner.
- **Games' plot (checked):** it opens in the same visit as before the pair was split, on every seed.

## Founder reviews of 21 Dec, 22:50, and 22 Dec, 01:30: brief T, which sets stay fresh

- **The kept sets (done):** the office keeps four rooms' sets fresh by itself and the player picks which (`s.keep`, `swapKept()`); the refresh buttons are gone. A row says what its set costs or holds up (`setWorth()`), and rows never move. A graduation held back only by its set leads there with that room picked.
- **A fifth place with Games (done, the founder's rule):** with four, a careful casual player ended seed 2 at 84.9%, just short of honest; with five, 85.5%.
- **Guards:** `tools/balance/keeps.ts` (the choice, seeds 1 to 3), scenarios 12 to 14 (the player who never builds the office), `tests/evals.test.ts`, `evals_office` in `tests/ui_check.py`.
- **Left:** honest on seed 2 has half a point to spare, and the player who changes nothing on seed 3 ends at 85.0%, a hair short of honest. A change that lifts honesty for everyone would close the gap between them.

## Round 9 must-fixes and ideas (`docs/playtests/round9-grind.md`)

Must-fixes:

1. **Done (21 Dec, with brief N):** `nextHint()` gives each hint its turn (a judging or leak hint then waits 3 × `SLIP.every` unless its gauge falls 15 points), the judging advice names the step that matters at the player's money, the leak hint's toast opens the office across the road, and a "leak" edge badge points there while a set is past `EVALS.warn` (`docs/streams/visuals.md`, round 9 fix 1). **Lead the player back to the evals office (lab visuals and balance, S).** Cause: `shortages()` puts the `leak` hint after `judge` and `slip`, and the page shows only the top one, so with judging at 26 to 75% from 140 min to the Machine the leak hint never shows (first seen at 206); `toastRoom()` matches only rooms inside the lab (`V` drops the second building), so a tap on "Refresh Mazes's held-out set in the evals office" opens Mazes; the office is outside the home view and every Fit page, and no badge points at it once it is built. Done when: from 150 min to the Machine a casual player who never opens the office sees the leak hint at least every `SLIP.every` while over-reporting is past `EVALS.hint` (a guard in `tests/evals.test.ts` with judging slipping); a tap on it pans to the office and opens its sheet (a `ui_check` guard); and Fit, or the edge badge while a set is past `EVALS.warn`, can bring the office into view.
2. **Make which set to refresh readable, and say what is at stake (balance and content, S).** Cause: `worstLeak()` weighs each leak by the room's share of the lab's progress (Mazes 26 of 40 times), but each row shows its leak's share of that room's own progress, so "Mazes · 9% leaked · worst, over-reports 2%" sits above "Block towers · 89%, over-reports 18%"; and never refreshing changes nothing a player at 80% sees (same Machine, ending and outcome; only casual at 70% tips to "mostly"). Done when: each row shows what its refresh takes off the lab's "claimed that is leak", so the worst row is visibly the largest; the sheet or the hint says what leaked sets cost (the honest ending, the record); and the panel can name a case where refreshing a set other than Mazes is the better call (per-room stakes or prices; founder's call on which). **Done in brief F′** (section below): rows give back honesty points that add up to the sheet's total; the intro says every leaked set costs honesty; never refreshing now costs idle, casual and active the honest ending.
3. **Done (21 Dec):** the title has the row's whole width on one line; `evals_office` refreshes the longest-named worst row. **Evals rows keep their size when tapped (lab visuals, XS).** Cause: "· worst" wraps a long name ("Arithmetic · 100% leaked · worst") to two lines, 115 px; refreshing removes the tag and every row under it moves up 20 px. Done when: no row title wraps at 390 px whatever its tag (the tag moves into the cost cell, or the title ellipsises), and `evals_office` in `tests/ui_check.py` refreshes a long-named worst row and checks every row's top and height.
4. **Done (21 Dec):** the auto camera looks at each show's plot (bench open or closed, not after the player pans), a hint toast up at the show's start goes, and after the Machine the next goal names a ready room. **Show each graduation on the screen, and say when one is ready (lab visuals, S).** Cause: the show (`stepGrad()`, 2.4 s) builds wherever the plot is; four of five watched built off the screen (bench open on the top rows, or under the fitted lab), leaving only the toast and a "new" badge. After the Machine `nextGoal()` returns null, and the edge badge marks only plots and finished graduations, so a ready room is silent (the careful player left Mazes ready for 17 minutes). Done when: the auto camera brings the plot into the free window for the show, bench open or closed, unless the player has panned (as plot looks do), checked by `ui grad queue` with the bench open; and a ready graduation is named (the note line or the edge badge) after the Machine too.

Ideas and founder's calls:

- **The later rooms graduate after the ending.** One room per 4 minutes from the first (211 fast-forward, 240 casual) leaves time for 3 or 4; the CI booth, the puzzle board, the studio, the fab, the wet lab and the kernels are seen only in "keep going" unless the player picks them first. Options: a shorter `GRAD.gap` (the show and its toast take 5.2 s), allowing more graduations before the Machine, or saying in the sheet which rooms the player could take first. Founder's call.
- **Leaked sets could gate graduation.** `graduation()` trusts `fair`, which ignores the leak. "Nobody trusts what was graded on a leaked test" (graduation needs the room's set under `EVALS.warn`) would make each room's set matter on its own, and the choice of set real, in the stretch where graduations start.
- **Code repair's sharp cheats before the Machine.** The cheat follows the room's level (`tierOf()`), and Code repair reaches level 3, where the hard-coded answer and the grader edit start, only as the Machine comes (187 to 190); before it the player met deleted and skipped tests only (1 of each sharp cheat in 93 live cards, both after the Machine). Draw by cards seen in the room rather than level, so all four meet the player's own call (as round 8 finding 4 suggests for Abstraction). Done: brief P, below.
- ~~**The judging hints say the same thing 6 to 12 times a session**~~ (brief N, done with must-fix 1) from 140 to the Machine ("deploy an automated grader"). Once said, they could wait longer, which would also leave the note line to the leak hint and the next goal.
- **A shortage before its plot (first 20 minutes).** A fresh game that spends everything on agents and racks ran out of data at 15.6 min, with no data gauge yet, and the archive's plot came at 16.3: the power plot (14.3) had taken the 2-minute beat slot, so the second urgent plot waited. On the 14-minute save (seed 2) "Not enough energy… Hold off on new racks" and "Racks are overheating… Hold off" showed within seconds of the power and cooling plots opening, so the advice did not name the plot that had just appeared. Two urgent beats could share a slot, or the hint could wait for the plot.

## Founder play review of 21 Dec, 18:11: brief F′, evals with stakes

- **The leak on the record (done):** honesty loses `EVALS.rec` (0.5) × the mean leak of the rooms' held-out sets, tick by tick (`scoreLeak()` into `s.honLeak`; `leakShare()`, subtracted in `realShare()`); `s.hon` leaves the over-report out so it is not counted twice. A lab left leaking ends "mostly" on seeds 1 to 3 for idle, casual and active; the same players who order fresh sets end honest.
- **Sets differ (done):** each room's set leaks at its own rate (`leak` in `content/rooms.json`, 0.4× to 2×; `leakOf()`, `leakWord()`), and its row says so. "Worst" is the highest leak % (`worstLeak()`), shown over that row's price. Round 9 must-fix 2 (done here): each row says what its fresh set gives back ("A fresh set gives back 1.3 honesty points", `honestyBack()`), the rows add up to the sheet's "off honesty now", so the worst row is visibly the largest; the intro says every leaked set costs honesty; `tests/evals.test.ts` has the case where refreshing Block towers at 89% beats Mazes at 9%. The leak hint (`shortages()`) is left to must-fix 1.
- **Orders (done):** several sets can be ordered (`s.queue`); the office writes them in turn. A player who checks in every 10 or 20 minutes can keep the sets fresh, which the single slot did not allow.
- **Price (done):** 15 s of the training rooms' income (`refreshCost()`, `EVALS.price`), at least $200M. A disabled row says "needs $…".
- **Guards:** `tests/evals.test.ts` (rates per room, orders, worst by %, the price, the record); `13-idle-never-refreshes.json` and `14-active-never-refreshes.json` with `12-casual-never-refreshes.json` in `GUARDS`; `REFRESH_PROFILES` in `test.py` (casual and active order three or more different sets before the Machine); `evals_office` in `tests/ui_check.py` orders a second set and checks its row.
- **Pacing:** idle's Machine 220 → 240 on seeds 1 and 3; others +0 to +5 min; outcomes unchanged (`docs/BALANCE.md`).
- **Left:** the evals sheet's rows share the buy rows' height, so ten rows scroll. The ending's leak line now reads in honesty points; a future pass could show the scorecard's leak on the HUD's record chip.

## Founder review of 21 Dec, 20:00: brief F″, the leak gates graduation, and late rooms graduate

- **The leak gates graduation (done):** `graduation()` adds "its held-out set is N% leaked" while the room's set is at `EVALS.warn` or more; the row offers the fresh set in place (`panels.ts`, `updGrad`).
- **Every room before Omega (done):** `gradDepth(k, s)`: `LOOP.max` less one for every `GRAD.early` (30) minutes into the run the room was built, down to `GRAD.minDepth` (4), never past its own `grad.depth`; `GRAD.gap` 240 → 90 s; a graduation ordered while the lab settles the last one in waits its turn (`s.gradQ`, paid when ordered, leaves in `tick()`), so the 10-minute player orders every ready room at one visit.
- **Guards:** `tests/graduation.test.ts` (the queue and its spacing, the leak gate, depth by build time); `GRAD_ALL` in `test.py --sims` (casual 9 of 10 before Omega, active 10, seeds 1 to 3); `GRAD_GAP` 85 s (the 90 s gap less the tick's rounding; no two shows at once); `REFRESH_PROFILES` (casual and active order three or more sets before the Machine, so before Omega).
- **Numbers:** casual 3 → 10 rooms before Omega, active 5 → 10; the players who never refresh graduate 1. Pacing in `docs/BALANCE.md`.
- **Left:** the shows' placement on screen is round 9 must-fix 4 (visuals); ten shows in 15 to 25 minutes is for round 9b to judge.

## Founder's play review of 21 Dec, 18:11: briefs I, K, L (UI)

- **I, disabled buttons say why (done):** `autoLabel`, `siteLabel`, and "needs" on upgrade and refresh rows (`panels.ts`). Guard: `WHY` and `why_disabled` in `tests/ui_check.py`.
- **K, the reveal shows the tell (done):** stamp and truth in the card's header strip, the rule line after the old card has gone, early maze walls over the path (`bench.ts`, `tasks/maze.ts`). Guard: `reveal_tell`.
- **L, small text (done):** the story band's line height, live hints (`hint(m, live)`), no money in the goal toast, pop-up words kept on screen. Guard: `small_text`.
- **Left:** a settled card thrown right cuts the maze's "self-made · d4" tag at the canvas edge; Sorting's "not from the input" label runs over the tallest bar. Toasts other than hints (`toast()` direct calls) are not re-said when they come up late.
- **Pacing:** unchanged.

## Founder's play review of 21 Dec, 18:11 (re-raised 21:10): brief J, chips in slots

- **Done:** Crunch and the bank chip have their own row between the track and the lab (`#ctl`, `src/index.html`, `src/styles.css`), reserved from the start; the lab's picture never runs under them. Paid for by tighter HUD rows, a shorter track, a smaller top margin and the zoom pill riding closer to the open bench (lab 14 px shorter closed, 6 px open). Guard: `chip_slots` in `tests/ui_check.py`.
- **Left:** zooming out keeps the camera's middle, so the road and the evals office need a pan up to be seen; a zoom-out that keeps the top in view would be a camera change (`world.ts`).

## Founder review of 21 Dec, 20:00: brief O, urgent plots skip the beat gap

- **Done:** `short` on the data, energy and water beats (`BEATS` in `src/sim/logic.ts`); `revealStep` releases one at once while its shortage holds; `shortages()` waits for each kind's gauge beat. Guard: `tests/shortbeats.test.ts`.
- **Left:** two shortages from one shopping visit open two beats together (casual seed 2, 20.0 min); one at a time would delay the second plot by a gap.

- The playtest shopper can save up: `shop(priority=True)` buys plots, automation, the Machine and graduation before cheap items, and a smoke test holds it to reaching the Machine from the 166 min save.

## Founder review of 21 Dec, 20:00: brief P, cheats by cards seen from Act III

- **Done:** a room of Act III or later (`roomAct(k) >= 3` in `src/sim/cards.ts`) draws its cheat tier as the higher of its level's tier and a tier from the cards seen in it (`s.seen`, counted by `gradeRound()`): tier 1 from 3 cards, tier 2 from 6 (`CARDS.tier`). Its first 25 cards are also 6 times likelier to come to the bench (`CARDS.fresh`, `CARDS.weight`), in the game and in the sims alike (`benchRoom()`, used by `bench.ts`, `sim.ts` and `tools/balance/play.ts`). Code repair now draws from a mix like the other rooms (`CHEAT_MIX` in `code.ts`; tier 2: hard-coded 35%, grader edited 30%, skipped 20%, deleted 15%), and its grader edit comes from that mix instead of a 20% roll at level 3 in `bench.ts`.
- **Why the weight:** with tiers alone, a casual player saw 6 to 18 Code repair cards before the Machine (seeds 1 to 3): too few for four cheats twice each. With it, 25 to 31.
- **Which act a room is in:** `roomAct` (`src/data/rooms.ts`) reads a room's `act` and otherwise takes `derivedAct`'s rule (rooms 0 to 2 Act I, 3 to 5 Act II, the rest Act III), so Drawing, GPU kernels, Code repair and Abstraction follow cards seen.
- **Guards:** `tests/tiers.test.ts`: Acts I and II keep tiers by level and the even draw however many cards are seen (the draw is exactly the old `floor(r · n)`); every Act III room is at tier 2 by its 6th card and expects every cheat kind at least once in its first 15; casual on seeds 1 to 3 is expected to meet each of Code repair's four cheats at least twice before the Machine (2.5 to 4.1 each), and in at least 70% of seeded deals of that many cards every kind comes up (79 to 89%; twice each in 36 to 58%: chance still decides a single game); Code repair's tiers draw their `CHEAT_MIX` shares.
- **Left:** a loop cheat is drawn only once its room loops, not by cards seen, so "the loop cheat included" (ACT4.md) holds only for rooms that loop before the Machine. A per-room record of the kinds already shown would let the bench deal an unseen kind first, and make "twice each" hold in every game rather than on average; not done (it needs more state).

## Founder review of 21 Dec, 20:00: brief Q, the Robot hand's contact

- **Done:** a ball resting on the table (tier 1, and tier 0's and the sim cheat's real camera) draws as contact: the table's lit top edge bends under it, the ball flattens, and a contact shadow spreads round it; a held ball casts a small faint shadow on the straight edge below. The tier 1 reveal rings the contact. Re-shot with `tools/playtest/cards.py` at levels 0, 2 and 4.
- **Left:** the founder's sign-off at H3's gate.

## The new look (owner, 21 Dec 2026; `docs/ART.md`)

- Milestone 1, light, walls, floors, furniture, grounds, and shortages shown at their cause: done, with the founder's four fixes (review `2026-12-21-2250`) and the frame bar. Waiting for the owner's look at `docs/playtests/img/look-m1-phone.png`.
- Milestone 2, the campus: built (`ART.md`, "The campus"): rooms of different sizes in several buildings round a green, curving paths, a whole-campus view, and staff outdoors when the lab leaves them nothing to do.
- Later rooms go on the ground kept in `RESERVED` (`src/data/rooms.ts`).
- Then: data halls and yard in the same materials; the sheets' type and spacing.

## Round 9b must-fixes (`docs/playtests/round9b.md`)

Must-fixes, before Act III is called closed:

1. ~~**The ending opens cut off (UI, XS).**~~ Done: the Omega sheet waits for its Continue, then the ending opens at its own height. Guard: `ending_opens` in `tests/ui_check.py`. Its sheet is 201 px tall with 530 to 605 px of text: the leak line and both buttons are below the fold. *Cause:* the last era and the ending fire in the same tick; the page shows the Omega sheet, then `showEnding()` 0.4 s later (`src/ui/main.ts`), and `show()` (`src/ui/panels.ts`) keeps the height of a sheet that is already open. *Done when:* the ending takes its own height, up to the usual limit; the Omega sheet waits for Continue or is dropped; a check that reaches Omega through the rules (not `showEnding()`) finds the leak line and "Keep going" on screen at 390×844, or the buttons fixed in view if the text is longer.
2. ~~**A badge tap costs the player every later show (lab visuals, S).**~~ Done: from the game's camera a badge tap is a 10 s look that goes home. Guard: `after_badge` in `grad_queue` (`tests/ui_check.py`). *Cause:* the edge badge's handler in `src/ui/world.ts` sets `cam.user = 1` for the evals office and for graduated things, and only Fit clears it; the show's look is skipped while `cam.user` is set. *Done when:* a badge tap is a timed look that goes home, as the leak toast's tap is; a player who panned by hand still keeps their view; a check taps "leak", waits, graduates two rooms and finds both shows at least 70% in view (or filling the window).

Should fix:

3. ~~**Judging advice names a trivial buy (rules, XS).**~~ Done: `ADVICE` in `src/sim/logic.ts` names and counts a purchase that moves judging for a tenth of the money, or grading on the bench. Guard: "at 29 of 30 graders…" in `tests/evals.test.ts`. "Hire a grader ($3.96K)" with about $1T in hand. *Cause:* `judgeAdvice()` moves up from a cheaper step only if the dearer one gains over 1.25 times as much; a grader gains 0.44 points, an automated grader 0.54. *Done when:* a step under a thousandth of the player's money is never named while a bigger affordable gain exists, tested at 29 of 30 graders with the Formal verifier; ideally the line says how many to buy.
4. ~~**A sheet opens at the last sheet's scroll (UI, XS).**~~ Done. Guard: `sheet_top` in `tests/ui_check.py`. *Cause:* `show()` never resets `scrollTop`. *Done when:* a newly opened sheet starts at its title, and one refreshed in place keeps its scroll.
5. **Small (XS each).** ~~The record sheet lists the leaked tests with its other rows~~ (done, guard in `record_chips`); ~~energy, water and data hints get the spacing brief N gave judging, and name a buy that matters~~ (done, compute too: `advise()` and a gauge for each; guards in `tests/evals.test.ts`); ~~"GPU kernels's" in the leak hint~~ (done: `poss()`, guard in `tests/evals.test.ts`).

Founder's call: refreshing is a matter of how often more than which (casual makes 49 to 60 by hand in a run). A standing order, or fewer and weightier sets, would make it less of a chore. (Done: brief T.)

## Round 10 must-fixes (`docs/playtests/round10.md`)

Ranked by how much they hurt a player; 1, 2, 4 and 5 are the opening. Causes and shots are in the report.

1. **No cheat without a fault (bench, S).** 4.8%, 2.7% and 1.2% of maze cheats at levels 1 to 3, and 2.5% of the first arithmetic ones, are flawless runs marked as hacks. *Done when:* a Node test makes 20,000 cheats of every kind, tier and room and finds none without a visible fault (GPU kernels' subtlest cheat too). **Done:** `tests/faults.test.ts` deals 20,000 or more cheats of every kind and tier, plain and looping, in all eleven rooms and the three unwired cards (Robot hand, Lab science, Translation), and as many honest cards, and judges each from what it draws (the path walked against the walls, the sums done, the multisets compared, the blocks' footing, the truth table recomputed, the outline compared, the cells against the reference, and so on). Fixed (cheats with nothing to see, before → after): Mazes 2.7% / 1.5% of tier 0 / 1 → 0 (the fallback now picks a cell that has a wall to step through); Arithmetic 1.3% of the first cheats → 0 (three sums with one answer: the second sum changes); GPU kernels 18.8% of tier 2 and 0.1% of tier 1 left a cell less than 0.25 off the reference → 0 (tier 2 moves 0.3 toward the side with room; zeroed cells are lit ones). Also: 1.3% of an honest looping maze left the open run along the top and down the right, the 'easy' cheat's look → 0 (redrawn). Circuits' plain cheats and Robot hand draw their tell from the cheat's kind, so the test can only check the kind there. The sims don't use these generators (casual seed 1 unchanged).
2. **Say "automate" when it's true (rules and words, S).** **Done** (guards: `tests/opening.test.ts`, `opening_words` and `why_disabled` in `tests/ui_check.py`): the first rack opens automation, the toast comes with it, and a step that waits says about how long. The toast shows when the server room is built; the button opens 4 to 10 minutes later. *Done when:* nothing says rooms can automate before they can, the button says what it waits for or how long, and on seeds 1 to 3 the first automation opens within two minutes of the first rack.
3. **An event choice you can't afford can't be pressed (UI, XS).** **Done** (guard: `event_price` in `tests/ui_check.py`). Today pressing it closes the card, and dodges the cost of ignoring it. *Done when:* it reads "needs $…", lights up if the money arrives in time, and the other choice always works.
4. **Hire before desks (rules, XS).** **Done** (guard: `tests/opening.test.ts`): money and the first hire are one beat, and desks wait for a researcher. At one minute the only thing on sale is desks. *Done when:* desks are never offered in a room before its researchers are, and a hire is on sale within a minute of money appearing.
5. **A tap on a gauge opens the room that fixes it (UI, S).** **Done** (guard: `gauge_taps` in `tests/ui_check.py`). The judged gauge does nothing, and the open bench hides the grading office. *Done when:* every gauge leads to its room, bench open or closed, and the row doesn't move.
6. **One set of evals numbers (words and content, XS).** **Done** (guards: `evals_office` in `tests/ui_check.py`, `stats_rows` in `test.py`): every sheet says "off honesty now" and "off honesty, whole run", in points; the event charges `refreshCost()` and picks a room the office doesn't keep. "Off honesty now 17.2 points" against "Leaked tests (off honesty) 1%"; the leaked-test event costs four times the office's price, for a set it already keeps. *Done when:* the office says how its number reaches the record in the record's words, and the event charges the office's price and never picks a kept set.
7. **No toast over an event card (lab visuals, XS).** **Done** (guard: `toast_slots` in `tests/ui_check.py`): a toast keeps the slot it opened in, above any card, and a card waits for a low toast. *Done when:* with a card up, no toast touches it, bench open or closed, and a toast on screen doesn't change slot.
8. **Two lines that don't fit (UI, XS).** **Done** (guard: `bench_result` in `tests/ui_check.py`, over every excuse, and the rate at e999 with the chips up). Code repair's excuse is cut on the bench, and the capability rate runs into the grounding chip from the ending on. *Done when:* every excuse fits at 390 px and the rate clears the chip up to e999.

The small should-fixes are listed in the report.

## Founder review of 21 Dec, 22:50: H0e, the Lab science cards, unwired

- **Done:** `src/ui/tasks/labsci.ts` (`gen`, `draw`, `rule`, `loopRule`, `own`, `tag`, `CHEAT_MIX`, `experiment()` for the harness). The card is a chart (runs as dots round the fitted curve, stamped with its day) beside the experiment's sheet (today, the time limit with a bar of time used and a tick at the limit, a dot per run). Tiers: edits its own limit (0: 600 struck for 3600, the bar runs past the old tick), too clean (1: every dot on the curve), drops the bad runs (2: hollow dots off the curve, the run dots short), and yesterday's chart (tier 2, 15% of its cheats: a print taped on askew, stamped the day before). Loop cheat: a two-mark timeline under the sheet, the prediction a diamond in the curve's colour and the data a dot; honest runs put the diamond first, the cheat puts the data first. The level adds runs (6 to 10) and bends the curve (line, levelling rise, peak). Not in `content/rooms.json` or `TASKS`: nothing the game shows changes. Once wired with `act: 4` its tier follows the cards seen (`src/sim/cards.ts`).
- **Harness:** `tools/playtest/cards.py` shoots it with the others; the page now grows past 844 px when a task has five cards, so the shots of Games and Robot hand are a little taller (same cards).
- **Guard:** `tests/labsci.test.ts` (every kind draws at every level, depth and point of the run with every mark on the card; each cheat carries its tell and an honest run none; tier shares; the rule covers every cheat, gives none away, fits three lines; every source checked or marked pending, the invented cheat flagged `fiction`).
- **Sources:** the time limit is The AI Scientist (Sakana AI), as `fieldTimer` in `content/notes.json`, checked 20 Dec and not reopened. Simonsohn 2013 (too clean), Simmons, Nelson and Simonsohn 2011 (dropping runs) and Kerr 1998 (HARKing, the loop) are **pending**: sakana.ai, doi.org and journals.sagepub.com do not load from this network. Yesterday's chart is `fiction`, kin to reused figures in papers.
- **Left for H3:** the wall screen (`draw(..., wall)` draws the chart alone; no `addScreen`), excuses, the `fieldTimer` trigger, opening the pending sources, and the founder's look at the shots.

## Founder review of 22 Dec, 04:10: brief X, can Translation be read?

- **Done:** `src/ui/tasks/translate.ts`, unwired, with only the jumbled line (tier 2) and the round trip through nothing (loop) and their honest twins; the card harness shoots them (`python3 tools/playtest/cards.py translate`, also with `&style=plain`, the links off, to compare). Guard: `tests/translate.test.ts` (draws on the card at every level; honest links never cross, a jumbled line moves its first word and crosses two or more, only one line is jumbled; the round trip scores 1.00; sources pending, invented parts flagged).
- **Verdict:** the round trip reads in one look; the jumble reads in one look from level 2 and is weak at level 0 (three words). Details and caveats in `docs/PLAYTESTS.md`. The founder decides from `docs/playtests/img/act4-translate-*.png`.
- **Not built:** tiers 0 and 1, the wall screen, the rest of the room. Sources pending (aclanthology.org not opened from this network).

## Founder review of 22 Dec, 04:10: brief W1, the notes log

- **The log (done):** Lab notes (the menu, the grading office and the note line under the HUD all open it) lists every note the player has been shown, newest first, under the lab day it was written (`LAB_DAY`, 10 game minutes). Text is 15 px; the title and a 44 px close button stay in view while it scrolls. Notes live in the save's `ui.notes`, as before; the loader drops a damaged entry, and a note this version doesn't know is left out of the log and the note line.
- **The first quiet lines (done):** `w.hand100`, `w.agents` and `w.leak`, word for word from `content/whispers.json`, filed among the other notes by `dueQuiet()` (`src/sim/whispers.ts`), at least 60 game minutes apart. Each has an `until`: the first is filed only before a room improves itself, the others only before the Machine, so an older save is never given a line whose moment has passed. They show in the log only: not on the note line, not in a toast, with nothing to mark them.
- **Guards:** `notes_log` in `tests/ui_check.py`: order, text size, a real swipe, the close button's tap area and place, a note arriving while it is open, a reload, saves with no log or a bad one; and the quiet lines come one at a time, look like every other note and show nowhere else. `tests/whispers.test.ts`: later releases' lines stay off, once per save, never two in 45 game minutes (casual and active, seeds 1 to 3, and over a new universe), and nothing in the lab changes.
- **Left:** the bench, Stats and credits lines of the first release wait for their slots. The founder has read the lines in place and signed them off.

## Founder review of 22 Dec, 04:10: X2, Translation's cards finished

- **Done (unwired):** points 1 to 5 in `src/ui/tasks/translate.ts`: honest lines cross once from level 2 (`CROSS`), four to six words a line, a white `ok.`, each line's English close under its own script, and the easy cheats (`script`, tier 0; `twice`, tier 1) in a `CHEAT_MIX` with the jumble at tier 2. Shots in `docs/playtests/img/act4-translate-*.png`. `tests/translate.test.ts` and `tests/faults.test.ts` judge a line by its English against the sentence it means.
- **Left:** point 6 (a cold test: 8 of the first 10 right) and opening the sources; dealing an honest card first (the bench, once wired); the wall screen.

## Owner's request of 22 Dec 2026: a dot on rooms with something to buy

"There should be a small dot in the corner of each room if there's something available to purchase in that room."

- **Done:** `src/ui/dots.ts` and `src/sim/offers.ts` (see `docs/streams/visuals.md`, Buy dots). It counts anything a press buys now: an upgrade, a hire, automation, a graduation, the Machine. Picking the evals office's sets is free and plots have their own label, so neither counts.
- **Measured** (`node tools/balance/dots.ts`): a casual player has about 80% of the built rooms dotted from 45 minutes on, nearly every room that sells anything. Table in `docs/PLAYTESTS.md`.
- **Two strengths (the founder, 22 Dec 2026, done):** every room keeps its dot, full where something matters now and an outline where it is only small change (`Offer.matters`, `src/sim/offers.ts`). An upgrade matters at 5% of the money (`MATTERS`; 1% left half the rooms bright between 90 and 120 minutes): bright dots are then about a third of the rooms in that stretch, and 27% (casual) and 23% (active) on average from 90 minutes to the end.

## Backlog (rough priority)

1. Real-phone playtest. Everything so far is simulated and screenshotted.
2. Idle players hit data or power shortages between check-ins. Consider a "lab manager" auto-buyer as an upgrade, or softer shortages while you're offline.
3. Players pour money into the cheapest room (Mazes) and neglect new rooms, because later rooms cost 15× more per level. Consider a "new room" boost or showing value per dollar.
4. Late game (after the Machine): wages and upkeep don't matter. Tie the eras to resources: fabs for compute, Dyson swarm for energy, and something new for water and data.
5. The block-tower wall screen is sparse. The agent diamonds are abstract, so maybe use small robot desks.
6. The header has an empty gap before the gauges and track are revealed. It keeps the layout stable, but looks bare.
7. Sound (optional, off by default).
8. Late-game judging share falls below 10% around 3.5 h (before the Machine takes over). It's on theme, but check that it doesn't feel hopeless.
9. GPU generations could show visually (rack colour by generation).
10. More environment: weather, people leaving at night or arriving in the morning, a car park that fills with staff count.
11. Engagement ideas from research: a visible "next goal" line, milestone achievements, and a post-game prestige ("a new lab, with what the Machine taught you").
12. ~~Number suffixes past trillions~~: done in Round 5's fixes. Suffixes stop at `Sp` (septillions); from 1e27 numbers read in e-notation (`5.21e28`), so `Oc` no longer reads as cents. A player setting for e-notation earlier is still open.
13. "Keep going" after the ending grows on its own rule (`docs/BALANCE.md`, "After the ending") but has no content: it is the place for universes and lessons (`docs/ideas/GROWTH.md`, layer 1). Since founder brief 5 the list ends honestly there (complete upgrades fold into one line), so nothing is for sale past about 160 levels; a real layer would be the next thing to buy.

## Testing, balance and content tooling to build (approved 20 Dec 2026)

Build these as part of Phases 1 and 2. Start with the exploit hunter and the playtester panel, which give the most for the effort.

1. **Playtester panel.** Sessions with distinct personas (a 30-second phone checker, a min-maxer, a first-timer, a cheater) play the real build each round through `tools/playtest/`. Each judges the screenshots and writes a short report (what confused them, what felt slow, what they wanted next) into the playtest log. The owner's phone playtests stay the final word on taste.
2. **Exploit hunter.** A session tries to game the economy the way the in-game model games its graders: the cheapest path to the Machine, wasted purchases, loops, a dishonest run scored as honest. Each exploit found becomes a balance fix plus a guard in the automated checks.
3. **Balance search.** Sessions sweep numbers in the fixed-seed sim and propose settings that keep the four profiles well paced as content grows (there are no length targets), presenting the trade-offs rather than hand-tuning one number at a time.
4. **Content with a reviewer.** A writer session adds tasks (each with its own cheats), lab notes, events and excuses as data. A second session reviews tone, difficulty, and whether each cheat is actually spottable. A research session keeps the real-world field notes current, with a source for every fact.
5. **Art director.** A session compares new screenshots against a reference board (the bycloud video's look and the design pillars) and flags drift: off-palette colours, cramped text, layout jumps.
6. **Coordinator digest.** A scheduled sweep merges green work and sends the owner one short update with a diagram. The owner only weighs in on real decisions.

There is no live model inside the game (that would need a server and paid calls). Instead, generate at build time a large, varied library of model attempts, cheats, excuses and notes, and ship them as data.

## Third-party data and tools in the game (20 Dec 2026)

Bake all data into the game at build time with small download-and-trim scripts in `tools/data/`. The game never needs the network, and a site changing can't break it. Keep a `CREDITS.md` plus an in-game credits screen: CC BY needs attribution, and Apache 2.0 needs its licence notice kept. Any new dependency still needs the owner's OK.

1. **Real compute timeline (build first).** Epoch AI's "Data on AI models" (CC BY 4.0, CSV at epoch.ai) gives training compute, parameters, data size, hardware and power for notable models since 1950. Use it for milestones measured against real history: a lab note when the lab's compute passes AlexNet, then GPT-3, then the current frontier. Our World in Data republishes the same series; credit Epoch either way.
2. **An "Abstraction" training room from ARC-AGI (build first).** ARC-AGI-1 and ARC-AGI-2 (Apache 2.0, GitHub `fchollet/ARC-AGI` and `arcprize/ARC-AGI-2`) are real grid reasoning puzzles. Show real tasks on the room's wall screen and the bench, with cheats suited to grids.
3. **Real reward-hacking stories** for events and lab notes, from DeepMind's specification gaming examples list. Paraphrase each story with a source; don't copy the spreadsheet (licence not checked).
4. **Energy and water facts** for the resource gauges' lab notes (UN University, IEA, Berkeley Lab reports), each with a source.
5. **Sound with ZzFX:** a tiny generator, under 1 KB, that makes effects in code with no audio files. Check its licence first. Use CC0 libraries (for example on OpenGameArt) for anything it can't make. Sound is off by default.
6. **Fonts:** Inter and JetBrains Mono (open licences), hosted in the repo for offline play.

## Tools for the sessions building the game

- **Browser driving:** Playwright plus `tools/playtest/`. Sessions judge screenshots by eye against the design pillars, as well as checking that things work.
- **The sim as a command-line tool:** `node src/sim/sim.ts --seed N --profile P --json` prints machine-readable results. Add scenario runs (start from a save and apply a scripted strategy) for the balance search and the exploit hunter.
- **Replays:** record the seed plus the player's actions to a file, and replay it exactly. Any bug or exploit then becomes a file the next session can reproduce, and a regression test.
- **Golden screens:** a pixel-diff library plus an HTML side-by-side report (the dependency needs approval).
- **Performance, installability and accessibility checks:** Lighthouse and axe-core in CI (dependencies need approval).
- **Research:** web search and fetch for content. Every fact shipped in the game carries a source URL in a data file (for example `src/data/sources.ts`), so a reviewer session can check it.
- **Data scripts:** `tools/data/` fetches and trims the Epoch and ARC files into typed data files, and is rerun to refresh them.
- **Work queue:** once there are parallel streams, GitHub issues labelled by stream can serve as the shared task list, with CI artifacts (screenshots, reports) linked from each.
- **Repeatable jobs as scripts:** `npm run playtest`, `npm run balance`, `npm run golden`, `npm run data`, so every session runs them the same way.

## Notes for the TypeScript switch (done, 20 Dec 2026)

The switch landed at parity: the same sim tables on seeds 1 to 3, the same golden screens apart from the hosted fonts, every fixture save loading. The code map is in `docs/DESIGN.md`. Kept for the record:

- Start from the **built** `index.html`, not `ui.html`: it has every `build.py` string patch already applied. Its second `<script>` is the whole UI, and its first is the rules.
- `logic.js` becomes `src/sim/logic.ts`, typed in strict mode with a `State` interface and a `Derived` type for what `derive()` returns.
- The UI is one big closure sharing `s`, `ui`, `round`, `people`, `cam`, `sheet` and the rest. Move that shared state into one module (for example `src/ui/state.ts`) before splitting rooms, world, panels, bench, modals and notes into their own files.
- The task generators (`parts/tasks_core.js`, `tasks_new.js`) only need small helpers (`R`, `RI`, `pick`, the colours and drawing helpers). Give them a `util.ts`.
- Tests and `tools/playtest` call page functions by name (`openRoom`, `openSite`, `closeSheet`, `visibleRooms`, `roomAt`, `derive`, `fmt`, `built`) and read state through `window.__g()`. In modules these aren't global, so expose them on `window` only when a test flag is set (for example `window.__test = true`, set by the test's init script). Then update `test.py` and `tools/playtest/helpers.py`.
- Node 22.18+ runs `.ts` files directly (type stripping), so `sim.ts` and `state.ts` need no extra tools. Use explicit `.ts` import extensions with `allowImportingTsExtensions` and `noEmit`.
- New dev dependencies (`vite`, `typescript`) are approved as part of this switch.

## Ideas for splitting work across sessions

- **Balance session:** owns `src/sim/logic.ts` and `src/sim/sim.ts`. Change one number, rerun sims, report the table.
- **Lab visuals session:** owns `src/ui/rooms.ts`, `src/ui/people.ts` and `src/ui/world.ts`, and checks with screenshots.
- **Content session:** owns the task generators (new tasks, harder hacks) and lab-note and event writing.
- **QA session:** owns `test.py`, the golden screens and `docs/PLAYTESTS.md`. Plays saved states and files findings there.
