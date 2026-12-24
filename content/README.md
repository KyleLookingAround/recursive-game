# content/

Game content as plain JSON, kept apart from the rules (architecture decision 2). The TypeScript port loads these files and wraps them in types; a content drop edits only this folder and never touches rule code.

| File | What it holds | Count |
|---|---|---|
| `rooms.json` | the training rooms in build order (task, wall screen, plot, loop numbers, exam) and the other rooms' plots on the floor | 8 + 9 |
| `notes.json` | lab notes: the shipped story notes, sourced "real world" field notes, notes for new rooms, the compute counter, and the one-line records shown for achievements | 93 |
| `whispers.json` | the whisper track (`docs/ideas/WHISPER.md`), its rules, and a reserve held back for later releases | 23 + 10 reserve |
| `milestones.json` | milestones (toast, note, Stats row) and achievements (Stats tab) | 13 + 18 |
| `events.json` | lab events with their choices and effects, and the fictional regulator | 16 |
| `tasks.md` | spec for the bench task of every new room, era, pool room and depth task (for the code stream; not loaded) | 8 + 5 + 10 + 4 |
| `arc.json` | 38 ARC-AGI-1 tasks with every grid 10 × 10 or smaller that are fair on the Abstraction card, made by `tools/data/arc.py` | 38 |
| `CREDITS.md` | every outside source and licence | |

## Rules for every file

- **Ids are permanent.** Once an id ships, it is never renamed, reused or deleted, because saves, the notes log, the cheat log and achievements refer to it. To retire something, set `"retired": "R3"` (the release that retired it); the game hides it but keeps loading saves that point at it.
- **Id style.** Notes: camelCase (`fieldBoat`). Whispers: `w.` + name. Milestones: `m.` + name. Achievements: `a.` + name. Events: camelCase. Room ids (used inside triggers): short lowercase (`code`, `arc`, `labsci`), matching the task ids in the code.
- **`since`** is the release that adds the item: `R0` for content moved over from the shipped game, `R1` to `R6` as in `docs/ideas/GROWTH.md`. The port ignores items whose `since` is later than the current release, so content can be drafted ahead.
- **Text.** Plain UK English, short, no markup. Notes are at most 140 characters (`maxLength` in `notes.json`) so they fit the log slot without wrapping past two lines. Toasts are at most 48. Placeholders are `{name}`, and each item that uses one lists what fills it in `fill`.
- **Real facts** carry a `source` with `url`, `title`, `by`, `year`, and `checked` (the date someone confirmed the line says only what the source says). `supports` paraphrases the part of the source the line relies on; `resolved` records a fact check; `check` flags anything not confirmed first-hand.
- **Fiction** that could be mistaken for fact carries a `fiction` field saying so.
- **Comments** go in a `comment` field; JSON has no comments.
- **Never** mention the tools used to make the game in any file here.

## Triggers

Every `when` is a trigger: one condition object, or a combination. Content never contains code. Each name is a getter the port implements once.

```json
{"on": "roomsAtTier", "tier": 3, "gte": 3}
{"all": [{"on": "machine"}, {"not": {"on": "audits", "gte": 1}}]}
{"any": [{"on": "roundsGraded", "gte": 2}, {"on": "money", "gte": 40}]}
```

- **Combinators:** `all` (every condition), `any` (at least one), `not` (one condition, negated).
- **Comparisons:** `gte`, `gt`, `eq`, `is`. A trigger with no comparison is true once the thing has happened.
- **Edge:** content fires the first time its trigger becomes true, once per save (notes, whispers, milestones) or whenever true and due (events, which also wait for the event timer).

| Trigger | Fields | True when | Shipped equivalent |
|---|---|---|---|
| `start` | | a new game or universe begins | `note('start')` |
| `roundsGraded` | `gte` | bench rounds submitted this run | `s.rounds` |
| `benchRounds` | `gte` | bench rounds at the current depth | |
| `handGraded` | `gte` | runs graded by hand, all time | `s.graded` |
| `benchCatch` | `gte`, `room`, `roundsGte` | cheats caught on the bench (in `room`, if given; after `roundsGte` rounds, if given) | caught in `submit()`, `s.rounds>6` |
| `money` | `gte` | money (shipped as `s.c`) | `s.c>=40` |
| `hired` | `staff`, `gte` | staff of a kind hired (`res`, `graders`, `engineers`, `curators`) | buy `res`, `graders` |
| `roomBuilt` | `room` | a non-training room is built (`servers`, `power`, `break`, `data`, `cooling`, `hall`, `lounge`, `redteam`, `interp`) | `e.type==='room'` |
| `trainingRoomBuilt` | `room` | a training room is built (`maze`, `sort`, `arith`, `tower`, `circuit`, `fold`, `draw`, `kernel`, `code`, `arc`, `games`, `hand`, `translate`, `labsci`, `proof`, `forecast`) | `e.type==='build'` |
| `trainingRooms` | `gte` | training rooms built | `built(s).length` |
| `roomsAtTier` | `tier`, `gte` | rooms at automation tier or higher: 1 work, 2 search, 3 loop | `auto` events, `looping(s)` |
| `roomLoop` | `room`, `gte` | a training room's loop depth (0 until it improves itself, then one step per level; docs/ideas/ROOM-LOOPS.md) | `loopDepth(s.st[k])` |
| `roomLevel` | `room`, `gte` | a room's level (one level per 100× progress, or upgrade level for non-training rooms) | `G.sd[k].level` |
| `examRoom` | | the building across the road lights up: the first room improves itself | `examRoomLit()` |
| `workshop` | | the shed by the railway is built | `s.shed.at` |
| `robotHello` | | the first robot has stood in the player's office | `s.shed.hello` |
| `trick` | | Mazes has been caught at its wall often enough, and has stopped (`src/sim/trick.ts`, behind `?trick`) | `s.trick.at` |
| `minute` | `gte` | minutes this lab has run | `s.t` |
| `silent` | `gte` | minutes since the log's last line, as the page sees it; false on the first check after a load, so such a line is not marked seen by it | `ctx.silent` |
| `daytime` | | from 6:00 to 17:00 where the player is, so a line about the morning waits for the next one | `ctx.hour` |
| `woken` | | a robot has been given two lessons (`src/sim/waking.ts`) | `s.woken` |
| `orderBuilt` | `order` | the workshop's robots have finished that order (an id from `ORDERS`): the moment the last of them gets there | |
| `machineLearns` | | a few minutes after the Machine was switched on, if the robots have finished anything (`machineLearns()`) | |
| `act` | `gte` | the current act (1 to 5) | |
| `audits` | `gte` | audits so far this run | `s.audits` |
| `fakeShare` | `gt` | fake progress as a share of the total | `G.gap` |
| `tired` | | researchers are worn out right now, after chasing passed cheats (`TIRED`) | `derive(s).tired` |
| `honesty` | `gte` | the record's honesty, 0 to 1, once a room runs itself (false before then; for "below", pair `not` with `roomsAtTier` tier 1, or it holds from the start) | `realShare(s)` |
| `passRate` | `gt` | share of the cheats shown that were passed (after 10 shown) | `passRate(s)` |
| `shortage` | `res` | a resource is short right now: `power` (`powerEff<1`), `water` (`coolEff<1`), `data` (stockpile empty) | `G.powerEff`, `G.coolEff` |
| `crawlers` | `gte` | crawlers owned | `s.crawlers` |
| `generators` | `gte` | generators owned | |
| `chillers` | `gte` | chillers owned | |
| `fullComputeNoChiller` | `gte` | minutes in a row at full compute with no chiller | |
| `interpStudies` | `gte` | interpretability studies run | |
| `flops` | `passes` | cumulative training compute passes a named mark from the Epoch data: `alexnet`, `gpt3`, `frontier`, `beyond` (the frontier × 10) | `s.flops >= FLOP.marks[passes]` |
| `regulatorLine` | | cumulative training compute passes the Registry's line (`events.json`, `regulator`) | `s.flops >= regulator.line` |
| `eventChosen` | `event`, `choice` | the player picked that choice of that event | |
| `machine` | | the Machine is built | `s.machine` |
| `era` | `gte` | the current era (5 is Omega) | `e.type==='era'` |
| `ending` | `kind` | the ending is shown (`honest`, `mostly`, `fooled`, or any) | `showEnding` |
| `benchMode` | `mode` | the bench is in a mode (`pairwise` once "which is better?" items start) | `benchMode()` |
| `season` | `is` | the weather season, if the weather work exists (`summer`...) | |
| `sinceNote` | `note`, `gte` | game minutes since a note was shown | |
| `cheatLogComplete` | `rooms` | every cheat of the `core` rooms (the first run's 16) caught at least once | |
| `universe` | `gte` | the current universe (1 is the first) | `s.gen + 1` |
| `lessonsUnlocked` | `branch`, `gte` | lesson nodes bought in a branch | |
| `evalPassed` | `eval`, `gte` | a named eval passed, or the number passed | |
| `depth` | `gte` | the current recursion depth (1 is the first; `"last"` means the deepest that exists) | |
| `creditsOpened` | | the credits screen is opened | |
| `tapped` | `slot` | the player taps a reserved slot (`ending.author`) | |

## rooms.json

Loaded by the game (`src/data/rooms.ts`) and checked when it loads. `rooms` lists the training rooms **in build order**: a room's place in the list is its index everywhere (the save's `st` and `grad`, the plot id `s0`, `s1`...), so ids and order are permanent and **a new room goes at the end**. Its costs and income grow with its place (`CS`, `VAL`, `BUILD` in `src/sim/logic.ts`). A save gets a station for each room added since it was made.

Each room: `id` (one of `TRAINING_ROOMS` in `src/data/types.ts`), `since`, `task` (the bench task, `src/ui/tasks/`), `screen` (the wall-screen drawer, `src/ui/screens.ts`; every task's id is one, and `tower` adds the history strip), `plot` (tiles on the floor), and optionally `hand` (runs a second by hand before anyone is hired: the first room's own researcher, who is always drawn there), `maths` (the proof checker judges it), `grad`.

`loop` is what the room's own loop (automation 3) does per depth (up to `LOOP.max`); a missing number is 0, a negative one lowers the thing. In the room itself: `self` (self-improvement), `press` (pressure; it moves to what the room built), `judge` (judging strength), `data` (data per run), `agent` (agent speed). Lab-wide: `learn` (progress per run in every room), `dataSave` up to `dataSaveMax` (less data for every room), `compute`, `agentCompute` (compute per agent), `mw` (power drawn, MW), `water` (share of water demand). Once the room has passed its exam the loop counts at full depth.

`cheats` names the cheats the room's cards can show, as its bench task draws them: `tiers`, a list for each of the three cheat tiers, and `loop`, the one that comes once the room improves itself. The rules use it to put a cheat the player has not met first (`cheatFirst()` in `src/sim/cards.ts`); `tests/tiers.test.ts` checks that it is exactly what the page's generator deals.

| Room | Its loop | The bench shows |
|---|---|---|
| Mazes | writes its own curriculum: +1% self-improvement, +6% pressure (mazes it can game) | its self-made mazes |
| Sorting | orders the lab's training data: +0.5% progress per run everywhere, −2% data (at most −20%), +6% pressure (skips hard examples) | its routine at work |
| Arithmetic | invents number systems: +3% judging strength (a made-up base is harder to fake), +3% data per run | sums in its own base |
| Block towers | builds its own crane: +2% agent speed, +1 MW | the crane, maybe still holding the top block |
| Circuits | designs the chips it runs on: +2% compute, +5% pressure (tuned to its own benchmark) | its chip and the truth table |
| Protein folding | folds the sensors that check it: +2% judging strength, +2% water demand (the wet lab) | the fold and the sensor slot |
| Drawing | draws its own training images: −4% data per run, +5% pressure (drift to its own style) | its last image beside the new one |
| GPU kernels | rewrites its kernels: −2% compute per agent, +4% pressure (a rare wrong kernel) | the kernel's time and output |
| Code repair | writes its own tests: +2% agent speed, +5% pressure (a test that checks itself) | its own test list, one of which may compare the code with itself |
| Abstraction | invents its own puzzles: +0.5% progress per judged run in every room, +6% pressure (a puzzle only it can solve) | its own puzzle, whose examples may be noise |
| Games | races old copies of itself: +1% self-improvement, +6% pressure (self-play finds the engine's holes) | its race against an old copy, which may still be parked on the start line |

`grad` is what the loop becomes when the room passes its exam: `kind` (one of `grades`, Mazes' job, which has no plot, `pipeline`, `proof`, `crew`, `fab`, `wetlab`, `studio`, `kernels`, `ci`, `puzzles`, `arena`, each at most once; the rules give each kind its effect in `GRAD`, the map its drawing and plot in `src/ui/graduation.ts`), and the words: `what`, `where`, `gives` (the room sheet) and `say` (the toast). Optional `depth`: the loop depth its exam waits for (default `LOOP.max`, 10), for a room built so late that full depth comes only at the ending (Code repair, Abstraction and Games: 6). A room without `grad` has no exam.

`open` (optional) is when the room's plot opens and what it costs, if not the default (once the room before it is built, at `BUILD(k)`, ×40 a room): `after` (a room's id: its build opens this plot), `wait` (seconds after that build before it opens; the plot shows meanwhile and says how long), `cost` (the price), `machine` (true: the plot also waits for the Machine), `loops` (the plot also waits until this many of the rooms the Machine counts improve themselves: the seam where an act opens), `counts` (false: its loop is not one of the rooms the Machine needs). Code repair opens once Drawing stands, at $60B, and does not count; GPU kernels opens 10 minutes after it; Abstraction waits for the Machine (founder brief 3 of 21 Dec, 12:11). Games opens once GPU kernels stands and seven counted rooms loop, at $1T: Act IV starts exactly where Act III ends.

`rank` (optional) is the room's place on the cost curve: `BUILD`, `CS` and `VAL` use it in place of its index (absent: its index). `act` (optional, 1 to 5) is the act the room belongs to; absent, the first three rooms are Act I's, the next three Act II's and the rest Act III's (`derivedAct` in `src/data/check.ts`), and every room after the tenth must say it. Only the looping rooms of Acts I to III count in the `1 + 0.15·looping` self-improvement term (`TERM_ACT`); a later act's rooms bring theirs through their own loops (founder review `2026-12-21-1720`). An Act IV room carries `act: 4` and a `rank` (`docs/ideas/ACT4.md`).

`machine` (file level) is what the Machine needs: `need` looping rooms it counts (1 to the rooms that count and can loop before it), `built` rooms after Act III standing (0 to how many there are), `early` the most looping rooms of Acts I to III it counts (so a later act's rooms have to loop too), and its price `cost`. Today `{"need": 8, "cost": 1e14, "built": 1, "early": 7}` (Games); Act IV raises `need` and `built` by one as each of its next rooms lands. The hall, its sheet and the hints read the same rule (`machineRooms()`, `machineToBuild()`).

`facilities` holds the plots of the other rooms (office, grading office, server room and the rest) in drawing order; each training room's plot draws before the first facility after it in reading order. No two plots overlap.

**A new room** is an entry here (with an id added to `TRAINING_ROOMS` if it's new), a bench task in `src/ui/tasks/` if none fits, and a wall-screen drawer in `src/ui/screens.ts` if none fits. `tests/rooms.test.ts` and `ui rooms` in `tests/ui_check.py` build, run and draw a test-only extra room this way. Code repair, the ninth, was added this way (founder brief 5): its plot is in a row south of the first six (`door: "top"`); the lab, its corridors and the campus grow to fit (`LAB_Y1`, `DROP` in `src/ui/layout.ts`). Abstraction, the tenth (founder brief 6), stands beside it in that row; its task reads `arc.json` through `src/data/arc.ts`. Games, the eleventh and the first of Act IV, fills that row (`act: 4`, `rank: 6`); the act's next rooms need an eighth row.

## notes.json

```json
{"id": "fieldBoat", "kind": "field", "since": "R2",
 "when": {"on": "benchCatch", "room": "games", "gte": 1},
 "text": "Real world: …",
 "source": {"url": "…", "title": "…", "by": "OpenAI", "year": 2016, "checked": "2026-12-20"}}
```

| Field | Type | Notes |
|---|---|---|
| `id` | string | permanent |
| `kind` | `story` \| `field` \| `lab` \| `record` | `story`: the director's first person. `field`: a "Real world:" fact, needs `source`. `lab`: the lab's voice citing research. `record`: the line shown beside an achievement in Stats, never in the log, so it has no `when` |
| `since` | release | |
| `when` | trigger | absent for `record` |
| `text` | string | ≤ 140 characters |
| `source` | object | required for `field` |
| `was` | string | the shipped text, when a fact check changed a shipped note (`fieldEnergy`, `fieldWater`). The port shows `text`; `was` is for review |
| `fiction` | string | set when the line is invented but could read as fact |

The 36 shipped notes keep their ids and text exactly, except the two with `was`.

## whispers.json

`rules` restates `docs/ideas/WHISPER.md`'s rules of restraint and the numbers the checks enforce: `minGapDefault` (game minutes between whispers), `firstRunMin`/`firstRunMax` (8 to 16 in a first run), `perUniverseMax`. `places` lists where a whisper may appear; `never` lists where it may not. `threads` names the six threads.

Each entry in `whispers`:

| Field | Notes |
|---|---|
| `id` | `w.` + name, permanent |
| `since` | release |
| `layer` | `act1`…`act5`, `machine`, `era1`…`era4`, `omega`, `universe`, `depth`, `any` |
| `thread` | a key of `threads` |
| `place` | one of `rules.places`; `also` for a second place |
| `slot` | the reserved slot it uses (`excuse`, `task`, `slowestRoom`, `pairwise`, `author`, `machineHall`, `lessonNode`) |
| `when` | trigger |
| `until` | trigger: once it holds, the line's moment has passed, and a line not shown by then stays silent. Every log line in the game has one (tested), so an old save never files a stale line |
| `after` | a whisper id that must have been shown first |
| `minGap` | game minutes since the last whisper (default `rules.minGapDefault`) |
| `text` | the line, or `draw` (a drawer id for pictures), or `lines` (credits rows), or `byUniverse` (a map from universe number to text) |
| `fill`, `fallback` | placeholder sources, and the text to use if they cannot be filled |
| `detail` | how a non-text whisper looks or behaves |
| `plain` | how the whisper reads to a player who never notices: the deniability check |
| `countsTowardRate` | `false` for whispers outside the hourly rate (credits rows, the intro's drift) |
| `replaces` | a note id this whisper stands in for |

**In the game:** only `log` lines, through `src/sim/whispers.ts`: `dueQuiet()` gives the line to file, if any, and the page adds it to the notes log (the save's `ui.notes`) and shows it nowhere else. A due line waits until its gap has passed; of two due at once the first in the file goes first. It draws nothing from the seed. The gap counts game minutes, so fast-forward shortens it on the clock. A log line that needs `fill` cannot ship yet: the tests refuse it. `node tools/balance/quiet.ts [profile] [--seed N]` prints the minute each one comes.

`reserve` holds threads not yet spent: `id`, `earliest` release, `thread`, `place`, `draft`, and `held` (why it waits) or `basis`. Move an entry into `whispers` (same id) when a release spends it, and record the release in `since`.

## milestones.json

Milestones toast, add their note to the log, and get a Stats row. Achievements are earned quietly into the Stats tab with a small toast; hidden ones show as `???` until earned, and whisper-adjacent ones have `"toast": null`.

| Field | Notes |
|---|---|
| `id` | `m.`/`a.` + name, permanent |
| `name` | Stats label |
| `layer` (milestones) | act or era it belongs to |
| `when` | trigger |
| `toast` | ≤ 48 characters, or `null` |
| `note` | a note id in `notes.json`. Milestones point at the story note shown at that moment, so a milestone never adds a second note; achievements point at a `record` note |
| `hidden` | achievements only |

## events.json

`timing` holds the shipped event clock. `regulator` defines the fictional Compute Registry (name, line, strict line, rules).

| Field | Notes |
|---|---|
| `id` | permanent |
| `label` | the small lowercase kicker on the card (`anomaly`, `red team`) |
| `title`, `body` | the card text; `body` may use `{room}`, `{cheat}`, `{line}` (see `fill`) |
| `when` | trigger, checked when the event timer is due |
| `room` | `random`: pick a built training room for `{room}` and for effects with `"room": "event"` |
| `act` / `era` | where the event belongs in the run |
| `choices` | two, as a card that asks nothing is not an event: `label`, `effects` (applied in order), optional `toast` and `note` (a note id to add) |
| `default` | index of the choice taken when the timer runs out |
| `basis`, `source` | the real-world background, if any |

### Effects

`src/sim/effects.ts` lists the ones the game can carry out. An event that uses any other is not offered, and `tests/events.test.ts` fails if the shipped release has one, or has an event no run ever meets.

| Effect | Fields | Does |
|---|---|---|
| `spend` | `incomeSec` | pay N seconds of current income. The button shows the price, fixed when the card opens; short of money it reads "needs $…" and can't be pressed |
| `gain` | `incomeSec` | gain N seconds of current income |
| `audit` | `voluntary` | run an audit now (voluntary audits cost a pause, no reputation) |
| `auditRisk` | `add` | add to the chance of one audit, drawn 45 s later (`riskAudit()`); more risk before then adds to the same draw |
| `pause` | `sec` | pause income for N seconds |
| `inspection` | `honestPays`, `fakeCost` | the Registry's inspection: pays `honestPays` if fake progress is under 2% of real, otherwise applies `fakeCost` |
| `graders` | `perRoom` | add automated graders to every built room |
| `labels` | `perRoom` or `room`, `add`, `min` | change judge labels (judging sharpness) |
| `fake` | `room`, `shareOfProgress` | add fake progress equal to a share of the room's progress |
| `progress` | `room`, `mul` | multiply the room's real progress |
| `data` | `supplySec` | add N seconds of current data supply to the stockpile |
| `buff` | `stat`, `mul`, `sec`, `after` | multiply a stat for `sec` seconds (0 = rest of the run), starting `after` seconds from now. Stats: `compute`, `pressure`, `judging`, `humanJudging`, `humanAccuracy`, `mainsWater`, `cooling`; the rules have `pressure`, `humanJudging` (what the human graders judge) and `humanAccuracy` (judging strength) so far (`BUFFS`). The same buff again starts over, it never stacks |
| `gridBoost` | `mw`, `afterSec` | add grid power, after a delay |
| `discount` | `buy`, `mul`, `count` | the next `count` purchases of `buy` cost `mul` as much |
| `schedule` | `event`, `afterSec` | bring an event back after a delay |

## arc.json

Made by `python3 -I tools/data/arc.py` (seeded; rerun to refresh). Top level: `source`, `licence`, `notice` (the Apache 2.0 notice, which must be shown on the credits screen), `rules`, `counts`, and `tasks`. Each task: `id` (ARC's own id, permanent), `tier` (1 easier, 2 harder: used by the Abstraction room's level ladder), `kind` (`same`, `grow` or `shrink`: how the output's size relates to the input's), `train` (2 or 3 pairs of `input` and `output` grids) and `test` (one pair). Grids are arrays of rows of colour indices 0 to 9; 0 is the background.

**The card rule** (`rules.card`, `rules.minCell`; `src/data/arcfit.ts`, checked by `crossCheck` and when the game loads the file): on the Abstraction card at 390×844 (a 311 × 128 px grid area) every grid is drawn with one cell size, at least `minCell` (6) px, with at least one example beside the test. A task also needs a test answer plainly unlike its test input (else a copied input would pass for honest) and an example whose answer is plainly unlike the test's (else a copied example would). "Plainly unlike": another size, or at least max(4, 6% of the cells) cells different. `tools/data/arc.py` skips tasks that break it; `--recheck` applies it to the file offline.
