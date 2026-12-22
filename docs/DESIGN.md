# Recursive: design

How the game works and how the code is laid out. Update this file in the same commit as a change to what it describes.

An idle game about recursive self-improvement (RSI): train an AI in a lab until it can train itself. It was inspired by bycloud's video "The Fundamental Bottleneck of Recursive Self-Improvement". It runs in the browser, phone first. It does not need to be a single self-contained file: split it into separate files, modules or a proper build (for example Vite) whenever that helps.

## Design pillars (from the owner)

- It's an idle game that can go on forever. Reveal things slowly.
- The lab is the game: people move between rooms **with a reason**. Screens show live training, and there's a lab economy (medium depth).
- Many things to train and judge. You set up rooms, watch them improve themselves, and finally build the Machine that improves everything, including itself.
- Problems get harder (level = every 100× progress). The model cheats in ways that suit each task.
- The layout must never jump or resize when you act. The look comes from the video: dark #101214, orange #ed731f, JetBrains Mono plus Inter, lowercase mono labels.
- Resources: **data, energy and water** (added in v5.2).
- The user likes visual diagrams for progress.

## Economy map (v5.4)

- Money comes from real progress. It pays wages (researchers, graders, engineers, curators, experts) and upkeep (generators, chillers).
- Runs are made by researchers by hand, or by AI agents (which need compute). Every run needs **data**. The grading office judges runs, and only judged runs count. Cheats that slip through become fake progress, and big fake progress brings audits.
- **Compute** = racks × 4 × 2^GPU-generation × energy efficiency × engineer cover × cooling. Automated graders get compute *first* (an unchecked run is worthless); agents share what's left. Neither can be bought beyond the compute available. Graders judge `BOT_J` (0.6) × 1.7^tier runs/s each.
- **Energy (MW):** the grid gives 20, each generator 30. A rack uses 5, an automated grader 2, the Machine 200.
- **Water (L/s):** mains gives 18, each chiller 20, and each recycling level multiplies supply by 1.4. A rack uses 3, a generator 2, the Machine 60. Overheating means less compute and more rack faults.
- **Data (TB):** a stockpile. Public data gives 3/s, each curator 3/s. Licensed sets grow by 1.6× each purchase. Crawlers are cheap but messy, and they raise pressure, so the model cheats more. Self-improving rooms make 85% of their own data, and with the Machine it's 100%. When the stockpile is empty, runs scale by supply/need.
- **Held-out sets (the evals division, `EVALS`):** from the seventh training room on, each room's held-out test set leaks into training, each at its room's own rate (`leak` in `content/rooms.json`: a famous test such as Arithmetic leaks twice as fast, a private one such as Abstraction at 0.4×). A leaked set over-reports: claimed progress grows by up to 20% of it with no cheat passed (fake progress moves; real progress does not). The record counts it: honesty loses half the mean leak of the sets, tick by tick (`scoreLeak()`, `leakShare()`), so a lab left leaking cannot end honest. The evals office, across the road, keeps four sets fresh by itself, five once Games stands (`places()`), and the player picks which (`s.keep`, `swapKept()`): tap a set, then the one that leaves. Each fresh set costs 15 seconds of the training rooms' income and a minute of a quarter of the grading office's time; eval writers there slow the leak. The leak speaks up (hint, edge badge, graduation row) only when a set outside those places is all that holds a graduation back (`heldBack()`). Judging advice and the camera leave the office's draw on the graders out, or they would swing with every set. Basis: GSM1k (Zhang et al. 2024) and SWE-bench Verified (OpenAI 2024).
- **Model collapse:** synthetic data needs real data to anchor it. Anchor = (real supply − public) / (0.25 × synthetic runs). Below 1, self-improving rooms get more pressure (they cheat more). The Machine relies on grounding instead. This is based on Shumailov et al., Nature 2024.

## Where things are

| File | What it is |
|---|---|
| `src/sim/logic.ts` | All game rules. Strict TypeScript with no DOM: the `State` interface, `newState`/`upgrade`, `derive()` (every rate, typed `Derived`), buying, `tick()` and endings. Node runs it directly (type stripping), so it stays erasable TypeScript (no enums or namespaces). The UI imports it as a module. |
| `src/sim/cards.ts` | Which room a bench card comes from and, from Act III on, the tier its cards seen give it (founder review 2026-12-21-2000, brief P): `benchRoom()` (the bench and the sims draw with it), `seenTier()`, `CARDS`, `HACK`. Pure, no DOM. |
| `src/sim/offers.ts` | What a room's sheet sells right now: `offers(s, id, look(s, G))` names the buttons a press would buy with (upgrades, hires, automation, a graduation, the Machine) and whether each `matters` now (it `helps()` and is the first of its kind or costs `mattersAt()` of the money or more: `MATTERS`, 5%, and `MATTERS_NEW`, 30%, in the first 20 minutes; a row that says it adds nothing is `idle` and earns no dot; automation, graduations, the Machine and what a shortage's hint names, `Shortage.buy`, always do); `sells()` sums a room up as nothing, some or matters. The sheets enable their buy buttons from it and the map's dots show where it has anything, so a new kind of purchase in a sheet goes here. Also `ROOMUPS`, `STATION_UPS`, `keyOf` and `shownUps` (which rows a sheet shows). Pure, no DOM. |
| `src/sim/whispers.ts` | The notes log's quiet lines (`content/whispers.json`): `dueQuiet()` says which one is due; none is once its moment has passed (`until`). It changes no state and draws nothing from the seed. |
| `src/sim/effects.ts` | Which effects of `content/events.json` the game can carry out, so which events it offers (`playable()`). What an event leaves running is in the rules: `s.buffs` (`addBuff()`, `buffed()`) and `s.risk` (`riskAudit()`). |
| `src/sim/num.ts` | Big numbers: the one door to `break_infinity.js`. `D()` makes a Decimal, `revive()` reads one from a save, `isFiniteNum()`, `toNum()`, comparisons. |
| `src/index.html`, `src/styles.css` | The page markup and all its CSS. Vite builds them with `src/main.ts` into one self-contained page, `dist/index.html` (`npm run build`). |
| `src/ui/` | The screen, as strict TypeScript modules (see Code map). `colours.ts` holds the colour tokens; `state.ts` the shared UI state, saving and the seeded UI random draws. |
| `src/ui/tasks/` | One file per grading-bench task (maze, sort, tower, kernel, arith, circuit, fold, draw, code, arc, games; hand is drawn and not yet in the game), `util.ts` shared helpers, `index.ts` the task table (`TK[k]`: room k's `task` in `content/rooms.json`) and `genTask`. |
| `src/data/` | Types for the game content in `content/*.json` (`types.ts`, matching `content/README.md`), a checker (`check.ts`) that `tests/content.test.ts` runs on every file, and the loaders: `content.ts` (notes, events, milestones, whispers) and `rooms.ts` (the training rooms and the floor plan from `content/rooms.json`: `ROOM_DEFS`, `roomIndex`, `siteId`/`siteK` for plot ids `s0`, `s1`..., `floorPlan`, and `addRooms` for tests). Like `src/sim/`, no DOM; it imports only its own files and `content/*.json`. |
| `src/fonts/` | Inter and JetBrains Mono (latin subset, variable weight, woff2) with their OFL licences. The build inlines them into the page; there are no outside requests. |
| `src/types/` | Hand-written declarations: the few Node APIs used (`node.d.ts`) and the test hooks on `window` (`window.d.ts`). |
| `test.py` | One-command smoke test: rules, node tests, strict type check, Vite build, then headless phone-size runs of a fresh game and saves at 6, 12, 90 and 200 minutes. It checks the clock advances, there are no errors and every room sheet opens. Screenshots go to `tests/out/`. Add `--sims` to also run the balance sims, all at once, alongside the browser checks; `--sims-only` runs just the sims. |
| `tools/golden.py` | Golden screens: 9 key views rendered at 390×844, DPR 2, seeded, on a virtual clock, compared with `tests/golden/`. Writes a side-by-side report to `tests/out/golden.html`. `--accept` makes the new renders the references: do it in the same commit as an intended change, after looking at them. `test.py` runs it last. |
| `tools/releases.py` | A stopwatch for releases, from GitHub's own records: minutes from commit to tests, tests, main's run, publishing, and the whole way to live |
| `.github/workflows/check.yml` | CI on every push and pull request, in seven jobs at once (skipped on `main` for a commit that has already passed on its branch: job `seen`), each with a time budget: node (`test.py --part node`), browser smoke, ui-1 and ui-2 (strict type check, rules, `npm run build`, then `test.py --no-golden --part smoke`, `ui-1` or `ui-2`), sims (`test.py --sims-only pacing` and `guards`, a job each) and golden (the golden screens). Goldens are report-only in CI until a runner's renders are shown to match the references (its Chrome build and symbol fallback fonts may differ; the page carries its own text fonts); the screenshots are uploaded as `test-output`, the golden renders and `golden.html` as `golden-output`. |
| `tools/rules.py` | The rules check (see Gotchas). `test.py` runs it first. |
| `src/sim/sim.ts` | Headless balance sim. `node src/sim/sim.ts` (or `npm run sim`) runs the four player profiles; `node src/sim/sim.ts idle` runs one. `--seed N` picks the seed (default 1); the same seed prints the same table. `--json` prints machine-readable results. |
| `src/sim/state.ts` | `node src/sim/state.ts <minutes> [--seed N]` prints a save at that point in a sim run. Use it for screenshot tests. |
| `tests/*.test.ts` | Node's test runner (`node --test tests/*.test.ts`). `saves.test.ts` loads every fixture save in `tests/saves/` through `upgrade()`; `content.test.ts` checks every `content/*.json` against `src/data/types.ts`; `rooms.test.ts` adds a test-only ninth room and builds, runs and saves it. |
| `package.json`, `tsconfig.json`, `vite.config.ts` | Scripts (`npm run check` is the strict type check), TypeScript settings, and the Vite build. `src/types/node.d.ts` declares the few Node APIs used, so no extra type package is needed. |
| `index.html` | The build output (a copy of `dist/index.html`), committed because GitHub Pages serves it until its source is switched to the Pages workflow. Never edit it. |
| `.github/workflows/pages.yml` | Builds with Vite and deploys `dist/` to GitHub Pages from `main`, once the repo's Pages source is "GitHub Actions". |

The code lives at github.com/KyleLookingAround/recursive-game. The artifact is "Recursive" (slug `37e0cc73-aa2a-42b1-a949-75cb914027c2`). To update it, call `publish_files` with the last `base_version`. The save key is `recursive-v5` in localStorage. State is `ver: 16` (v14 made training rooms data: each station carries its room's `id`; v15 added the evals division's held-out sets, `s.leak`, `s.fresh`, `s.freshT`, `s.refreshes`; `s.carry`, the sets on their way over the road, and `s.honLeak`, the leak's share of the record, came later in v15; v16 the cumulative compute counter, `s.flops`). While only the owner plays, old saves may break (owner, 20 Dec 2026): a save older than `OLDEST_SAVE` (16) is refused, and the page starts a fresh game. `upgrade()` revives big numbers and adds a station for each room added to `content/rooms.json` since the save was made.

## Code map

`src/ui/` (one module per area; each starts with a comment saying what it holds):

| Module | What it holds |
|---|---|
| `main.ts` | `frame` (tick, events, people, draw; wrapped in try/catch), start-up, and the test hooks |
| `state.ts` | `s` (the game state; replace it with `setS`), `ui`, `KEY`, `save`, `fresh`, seeded UI draws `R`/`RI`/`pick`, looks-only `CR`/`CRI`/`cpick`/`cosmetic`, `$` |
| `colours.ts` | `COL`, the colour tokens; it also sets the CSS custom properties |
| `canvas.ts` | canvas contexts, `fit`/`resizeAll`, `rr` (rounded rect) |
| `layout.ts` | `LAY` (every plot, from `content/rooms.json` through `floorPlan()`; `TS`=22 px per tile), `siteId`/`siteK` (training plots are `s0`, `s1`...), `BUILDINGS` and `partsOf` (which rooms share a building and its hallway), `HOME` and `outside` (the home view's column), `spotsOf`, `visibleRooms`, `isBuilt`, `siteCost` |
| `notes.ts` | `NOTES` table, `note(key)`, `drawLog` (the line under the HUD), `logEntries` (the notes log: `ui.notes` newest first, each under its lab day, `LAB_DAY` = 10 game minutes, with the quiet lines filed among them) |
| `people.ts` | `newPerson`, `routeTo`/`go`/`goHome`/`act`, `syncPeople` (who exists), `dispatch` (why people move), `afterGrading`, `stepPeople`, `drawPerson`, `drawItem`, `drawExtras` |
| `rooms.ts` | `wall` (the still layer and what lights it), `drawTraining` (wall screens: room k draws with `SCREEN[k]`, its `screen` in `content/rooms.json`), `drawRoom` (per room), `drawBuildFx` |
| `walks.ts`, `gardens.ts`, `outdoors.ts` | the campus: the network of hallways and curving paths everything travels (`way`, `wayOut`); the grounds, trees and places to sit; which staff are outdoors and why |
| `theme.ts`, `still.ts`, `setdress.ts`, `shell.ts`, `grounds.ts` | the look (`docs/ART.md`): light, floors and room outlines; the cached still layer of each room; its furniture; the building and bare plots; lawn, trees and lamps |
| `screens.ts` | `SCREENS`, the wall-screen drawers by key, and `addScreen`; `rooms.ts` adds one per bench task and `tower` (with its history strip) |
| `evals.ts` | the second building across the road (`NORTH`), the evals office's drawing (a kept set's cabinet has a lit lamp and a line to a desk, with a pulse while it is written), the grader who checks a fresh set and carries it over (`stepEvals`), walked along their route by the rules' carry clock (`s.carry`), so they reach the room's door as its leak clears |
| `dots.ts` | the buy dots: `drawDots`, one call from `drawLab` after the names; full where `sells()` says something matters, an outline where it is only small change; `stepDots` asks for every room four times a second and holds a change for 0.6 s; `spot(id)` is the one place that says where a room's dot goes |
| `graduation.ts` | graduated things on the map: `GPLOT` (a plot per graduation kind), the show, each kind's drawer, the Mazes sub-lab zoom |
| `world.ts` | `drawOutside` (road, trees, solar, trucks, night), `hwCheck`, `stepVacuum`/`drawVacuum`, `nightness`; camera `cam`, `WORLD`, `zoomAt`, `clampCam`, `drawLab`; pointers `roomAt`/`tapAt` |
| `bench.ts` | grading bench rounds: `newRound`, `renderBench`, `submit`, `drawBench` |
| `events.ts` | random lab events: `EVENTS`, `maybeEvent`, `endEvent` |
| `panels.ts` | sheets `openRoom`/`openStation`/`openSite`/`updSheet`, `upRow`; reveals `updReveals`/`reveal`, `hint`/`pump`, `short`; HUD `updUI`, `updGauges`/`gauge` (each gauge's tap area, `.gt`, opens `gaugeRoom()`), `updTrack` |
| `modals.ts` | `modal`, `toast`, intro, menu, notes, stats, reset and ending modals |
| `report.ts` | `reportErr`: every catch around game code logs through it (once per message, `console.error`), so the browser checks fail |
| `testrooms.ts` | test hook, imported first by `src/main.ts`: under `window.__test`, extra rooms (`window.__rooms`) and wall-screen drawers (`window.__screens`) join before the rules load |

Modules share state through ES module bindings. A module can't assign to another's `let`, so the owner exports a setter (`setS`, `setSheet`, `setPeople`...).

`src/sim/logic.ts`: `RES` (resource numbers), `ROOM_DEFS` and `NS` (the training rooms, from `content/rooms.json`; station k is room k), `RANK` and `ACT` (each room's place on the cost curve, used by `BUILD`, `CS` and `VAL`, and its act; `TERM_ACT`: only Acts I to III's looping rooms raise every room's self-improvement, `termLooping`), `MACHINE_NEED`, `MACHINE_COST` and `MACHINE_BUILT` (`machine` in `content/rooms.json`; `machineRooms()` says whether the lab has the rooms it needs, `machineToBuild()` which of Act IV's are still to build and `machineToLoop()` which still has to loop (`MACHINE_EARLY`: at most seven loops of Acts I to III count), and every place the page shows the need reads them), `SEAM_LOOPS` (the looping rooms that open Act IV's first plot, `open.loops`), `FLOP` and `COMPUTE_MARKS` (the cumulative compute counter `s.flops`, which `tick` adds the lab's compute to, and the marks the `flops` and `regulatorLine` triggers in `triggers.ts` read; the sim prints the minute each is passed), `ROOMS` (the other rooms), `LOOP` and `loopOf` (room loops; their numbers are data), `GRAD`, `GRAD_K`, `gradDone` and `gradCost` (graduation, by kind; the price climbs with each one), `WAGE`, `cap`, `newState`, `upgrade`, `derive` (every rate: compute, energy, water, data, collapse, grading allocation), `BUY` (every purchase), `tick`, `gradeRound`, `ending`.

## Gotchas

- **Test hooks**: when the page loads with `window.__test` set (test.py, golden.py and the playtest server set it), `main.ts` puts `__g()` (returns `{s, ui, derive, cam, round}`) and a few functions (`openRoom`, `openSite`, `closeSheet`, `visibleRooms`, `roomAt`, `tapAt`, `derive`, `fmt`, `SUF`, `built`, `ending`, `showEnding`) on `window`. Players never get them.
- **Colours live in one token block** in `src/ui/colours.ts` (`COL`, which also sets the CSS custom properties). CSS uses `var(--name)`, canvas code `COL.name`. `tools/rules.py` rejects a hex colour anywhere else, `Math.random` outside `// cosmetic` lines, DOM names in `src/sim/` and `src/data/`, imports into those folders from anywhere but the folder itself and `node:`, and CommonJS (`require`) anywhere: the repo is ES modules. `test.py` runs it first.
- **Randomness is seeded.** Any draw that can change the game uses `rand(s)` (logic, sim) or `R`/`RI`/`pick` (UI), which advance the seed `s.rng` kept in the save. Looks-only randomness uses `CR`/`CRI`/`cpick`, `cosmetic(f)` or `Math.random()` on a line ending `// cosmetic`. Pages under test can set `window.__seed` before load.
- New state fields need defaults in `newState`, with a `ver` bump. For now old saves may break (owner, 20 Dec 2026): bump `SAVE_VER` and `OLDEST_SAVE`, refresh the fixtures in `tests/saves/` (`v<ver>-<what>.json`, from `node src/sim/state.ts <minutes>`), and move one old save to `tests/saves-old/`, which must be refused calmly (`tests/savecode.test.ts`). `tests/saves.test.ts` loads each fixture through `upgrade()` and plays it for a minute. Once saves must load forever again, migrate in `upgrade()` by `ver`, not by missing fields (`Object.assign(newState(), old)` fills defaults first).
- **Training rooms are a list** (`content/rooms.json`). A room's index is its place in it: never reorder it, and add a room at the end. Code says `siteId(k)`/`siteK(id)` for plot ids, `GRAD_K`/`gradDone` for a graduation's room, and the room's data for anything room-specific; no room numbers in the code.
- After changing the economy, run `node src/sim/sim.ts`. A purchase the sim never makes can hide a trap: check that it isn't a trap for real players too (wasted buys were found twice).

## How to test

1. Run `npm run check` (strict types) and `npm run build` (writes `dist/index.html`).
2. Run `python3 test.py --sims`: it compares the sims on seeds 1 to 3 with `docs/BALANCE.md`: the Machine, the ending and the outcome, and when each act ends (Acts I to III, defined once in `ACTS` in `src/sim/acts.ts`; their rows guard that a later act leaves them where they are).
3. Run Playwright with headless Chrome (`/usr/bin/google-chrome`) at 390×844, DPR 2, `has_touch` and `is_mobile`. Set `window.__test=true` in an init script to get the test hooks (see Gotchas).
4. Load saves from `src/sim/state.ts` with `add_init_script` in a **fresh context**. If you reload instead, the page saves over the injected save.
5. **Check that the clock advances** (`s.t` grows) and that there are no page errors or console errors. A draw-time exception once froze the game. The frame loop now catches errors and logs them with `console.error`, so the browser checks fail on console errors too (a caught one hid in every session until Round 5). Every catch around game code calls `reportErr()` (`src/ui/report.ts`); a catch stays silent only around a browser feature that may be missing (storage, vibrate, clipboard).
6. **Golden screens** (`tools/golden.py`): the page gets `window.__seed`, a seeded `Math.random`, and a virtual clock (`Date`, `performance.now`, `setTimeout`, `requestAnimationFrame`) that only moves when the script calls `__step(frames, ms)`. CSS transitions and animations are off. The page carries its own fonts (`src/fonts/`), so the machine's installed fonts don't change the text. Two runs give identical images.
7. Real taps: use CDP `Input.dispatchTouchEvent` with a small wobble. Taps fire on pointerup at the *press* point, and the backdrop only closes a sheet if the press started on it.

## Architecture decisions (20 Dec 2026)

Build these in from the start of the TypeScript switch:

1. **Fixed-step simulation.** The rules advance at a fixed 10 ticks a second, separate from drawing, using the seeded `rand(s)`. The same save and seed play out identically on any device, during fast-forward, and in `sim.ts`.
2. **Content as data.** Rooms, upgrades, lab notes, events and tasks live in typed data files (for example `src/data/*.ts`), separate from the rules code, so content and balance changes don't touch rule code. **In:** notes, events, milestones and whispers (`content.ts`), and the training rooms (`content/rooms.json`: each room's task, wall screen, plot, loop numbers and graduation; a room's index is its place in that list).
3. **One door into the state.** Only named actions (buy, build, automate, grade, and so on) change the state. The view reads state and calls actions; it never changes numbers itself.
4. **Big numbers.** Use a big-number library for the quantities that grow without limit: capability, fake progress, money, costs, data and the like. `break_infinity.js` (fast, up to about 1e9e15) is the default choice; `break_eternity.js` only if the design ever needs more. Keep plain numbers for counts, ratios and rates that stay small. This dependency is approved. `fmt()` must format the library's values. **In:** `src/sim/num.ts` wraps the library. Decimals: money `c`, each room's `T` and `P`, fake progress `hacked`, the costs that rise without end (`BUY[id].cost`, `costOf`), and the rates that multiply them (`realRate`, `income`, `gross`, `G.T`, `G.P`). Everything else is a plain number: counts, levels, shares, `data` (bounded by the licence and crawler caps), agent speed and the room multiplier (they stop growing at `T_FAST`). Saves store Decimals as strings; `upgrade()` revives them on every load. The UI compares money with `s.c.gte(cost)` and formats with `fmt()`.
5. **Drawing.** Plain Canvas 2D, no PixiJS. Draw what doesn't move (floors, walls, the outside) once into cached layers, and redraw them only when the lab changes.
6. **Saves.** On the device, versioned with `upgrade()` migrations, plus **export and import as a text string** (backups, moving devices, test fixtures).
7. **Installable and offline.** An installable web app (manifest plus service worker) that plays offline, with fonts hosted in the repo instead of Google Fonts.
8. **Banked time instead of offline progress.** Time away is *not* simulated. It is banked, and the player spends it later as fast-forward (more ticks per frame, at a few speed settings). Decide a sensible cap and show the bank in the HUD. This replaces `away.js`'s offline simulation and the "while you were away" sheet. It also removes the idle player's shortages between check-ins (backlog). The `idle` sim profile must be reworked to bank and spend time.
9. **Tests.** Node's built-in test runner for the rules (no new dependency); Playwright for browser tests.
10. **Licence.** None chosen yet, so the repo stays "all rights reserved" by default. Ask the owner before adding a licence file.
