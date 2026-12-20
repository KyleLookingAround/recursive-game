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
- **Model collapse:** synthetic data needs real data to anchor it. Anchor = (real supply − public) / (0.25 × synthetic runs). Below 1, self-improving rooms get more pressure (they cheat more). The Machine relies on grounding instead. This is based on Shumailov et al., Nature 2024.

## Where things are

| File | What it is |
|---|---|
| `src/sim/logic.ts` | All game rules. Strict TypeScript with no DOM: the `State` interface, `newState`/`upgrade`, `derive()` (every rate, typed `Derived`), buying, `tick()` and endings. Node runs it directly (type stripping), so it stays erasable TypeScript (no enums or namespaces). `build.py` strips its types and inlines it into the page. |
| `ui.html` | Layout, CSS, the lab canvas, people, sheets and the HUD. It has placeholders that `build.py` fills. |
| `parts/bench_events.js` | Grading bench rounds and random lab events. |
| `parts/modals.js` | Intro, notes, stats, menu, ending and reset modals. |
| `parts/away.js` | Offline progress (capped at 8 h). The "while you were away" sheet only shows after 5+ minutes. |
| `tasks_new.js` | Arithmetic, circuit, protein-folding and drawing task generators and drawers. |
| `parts/tasks_core.js` | Maze, sorting, block-tower and GPU-kernel task generators and drawers. `build.py` patches a few lines of it. |
| `build.py` | Builds `index.html` from all of the above. |
| `test.py` | One-command smoke test: build, syntax check, then headless phone-size runs of a fresh game and saves at 6, 12, 90 and 200 minutes. It checks the clock advances, there are no errors and every room sheet opens. Screenshots go to `tests/out/`. Add `--sims` to also run the balance sims. |
| `tools/golden.py` | Golden screens: 9 key views rendered at 390×844, DPR 2, seeded, on a virtual clock, compared with `tests/golden/`. Writes a side-by-side report to `tests/out/golden.html`. `--accept` makes the new renders the references: do it in the same commit as an intended change, after looking at them. `test.py` runs it last. |
| `.github/workflows/check.yml` | CI on every push and pull request: rules, build (fails if the committed `index.html` is stale), `test.py --sims` and the golden screens. Goldens are report-only in CI, because the runner's fonts differ; the screenshots and `golden.html` are uploaded as the `test-output` artifact. |
| `tools/rules.py` | The rules check (see Gotchas). `test.py` runs it first. |
| `src/sim/sim.ts` | Headless balance sim. `node src/sim/sim.ts` (or `npm run sim`) runs the four player profiles; `node src/sim/sim.ts idle` runs one. `--seed N` picks the seed (default 1); the same seed prints the same table. `--json` prints machine-readable results. |
| `src/sim/state.ts` | `node src/sim/state.ts <minutes> [--seed N]` prints a save at that point in a sim run. Use it for screenshot tests. |
| `tests/*.test.ts` | Node's test runner (`node --test tests/*.test.ts`). `saves.test.ts` loads every fixture save in `tests/saves/` through `upgrade()`. |
| `package.json`, `tsconfig.json`, `vite.config.ts` | Scripts (`npm run check` is the strict type check), TypeScript settings, and the Vite build. `src/types/node.d.ts` declares the few Node APIs used, so no extra type package is needed. |
| `index.html` | The build output. This is what gets published. |

The code lives at github.com/KyleLookingAround/recursive-game. The artifact is "Recursive" (slug `37e0cc73-aa2a-42b1-a949-75cb914027c2`). To update it, call `publish_files` with the last `base_version`. The save key is `recursive-v5` in localStorage. State is `ver: 9` (v9 added the random seed `rng`), and `upgrade()` migrates v7 and v8 saves.

## Code map

`ui.html` (one big file; search for these names):

| Area | Functions |
|---|---|
| Save and load | `save`, `upgrade()` (in logic) is applied on load |
| Lab notes (text) | `NOTES` table, `note(key)`, `drawLog` |
| Layout and rooms | `LAY` (tile grid, `TS`=22 px per tile), `SPINE` (corridor x), `spotsOf`, `visibleRooms` |
| People | `newPerson`, `routeTo`/`go`/`goHome`/`act`, `syncPeople` (who exists), `dispatch` (why people move: runs, results, flags, faults, disks, gold, coffee), `afterGrading`, `stepPeople`, `drawPerson`, `drawItem` |
| Room drawing | `wall` (floors), `drawTraining` (wall screens), `drawRoom` (per room), `drawBuildFx`, `drawExtras` |
| Outside world | `TREES`, `drawOutside` (road, trees, solar, trucks, night), `hwCheck` (trucks), `stepVacuum`/`drawVacuum`, `nightness` |
| Camera | `cam`, `WORLD`, `zoomAt`, `clampCam`, `drawLab` (auto-fit unless `cam.user`), pointer handlers after `roomAt`/`tapAt` |
| Sheets (menus) | `openRoom`, `openStation`, `openSite`, `updSheet`, `ROOMUPS` (which upgrades a room shows), `upRow` |
| Reveal and hints | `updReveals`/`reveal`, `hint`/`pump` (toast queue), `short(kind, cond, msg)` (shortage hints, at most every 2 min) |
| HUD | `updUI`, `updGauges`/`gauge` (6 resource gauges), `updTrack` |
| Main loop | `frame` (tick, events, people, draw; wrapped in try/catch) |

`src/sim/logic.ts`: `RES` (resource numbers), `ROOMS`, `WAGE`, `cap`, `newState`, `upgrade`, `derive` (every rate: compute, energy, water, data, collapse, grading allocation), `BUY` (every purchase), `tick`, `gradeRound`, `ending`.

## Gotchas

- Everything in `ui.html`'s main script sits inside a `{ ... }` block. `let` and `const` names (`s`, `ui`, `cam`, `LAY`...) are **not global**, so tests reach them through the injected `window.__g()`. Function declarations *are* reachable (sloppy-mode hoisting), so `openRoom()`, `roomAt()`, `derive()` and `closeSheet()` work from tests.
- **Colours live in one token block** at the top of `ui.html` (`COL`, which also sets the CSS custom properties). CSS uses `var(--name)`, canvas code `COL.name`. `tools/rules.py` rejects a hex colour anywhere else, `Math.random` outside `// cosmetic` lines, DOM names in `logic.js`, and a `build.py` patch that matches more than once. `test.py` runs it first.
- `build.py` patches text in `parts/*.js` and `parts/tasks_core.js` with asserts. If you edit text a patch matches, the build stops: update the patch too.
- When patching by string, check the match is unique. One bug came from `else if(id==='break')` existing in both `spotsOf` and `drawRoom`.
- **Randomness is seeded.** Any draw that can change the game uses `rand(s)` (logic, sim) or `R`/`RI`/`pick` (UI), which advance the seed `s.rng` kept in the save. Looks-only randomness uses `CR`/`CRI`/`cpick`, `cosmetic(f)` or `Math.random()` on a line ending `// cosmetic`. Pages under test can set `window.__seed` before load.
- New state fields need defaults in `newState` **and** migration in `upgrade()`, with a `ver` bump. Saves from every release must load forever: add a fixture from the old version to `tests/saves/` (`v<ver>-<what>.json`); `tests/saves.test.js` loads each through `upgrade()` and plays it for a minute. `upgrade` checks `ver`, not missing fields, because `Object.assign(newState(), old)` fills defaults first.
- After changing the economy, run `node src/sim/sim.ts`. A purchase the sim never makes can hide a trap: check that it isn't a trap for real players too (wasted buys were found twice).

## How to test

1. Run `python3 build.py`, then syntax-check every `<script>` with `new Function`.
2. Run `python3 test.py --sims`: it compares the sims on seeds 1 to 3 with `docs/BALANCE.md`.
3. Run Playwright with headless Chrome (`/usr/bin/google-chrome`) at 390×844, DPR 2, `has_touch` and `is_mobile`. To expose state for tests, inject `window.__g=()=>({s,ui,derive,cam,round})` into a copy of the page.
4. Load saves from `src/sim/state.ts` with `add_init_script` in a **fresh context**. If you reload instead, the page saves over the injected save.
5. **Check that the clock advances** (`s.t` grows) and that there are no page errors. A draw-time exception once froze the game. The frame loop now catches errors, but the test still matters.
6. **Golden screens** (`tools/golden.py`): the page gets `window.__seed`, a seeded `Math.random`, and a virtual clock (`Date`, `performance.now`, `setTimeout`, `requestAnimationFrame`) that only moves when the script calls `__step(frames, ms)`. CSS transitions and animations are off, and Google Fonts are blocked, so the installed Inter and JetBrains Mono are used. Two runs give identical images.
7. Real taps: use CDP `Input.dispatchTouchEvent` with a small wobble. Taps fire on pointerup at the *press* point, and the backdrop only closes a sheet if the press started on it.

## Architecture decisions (20 Dec 2026)

Build these in from the start of the TypeScript switch:

1. **Fixed-step simulation.** The rules advance at a fixed 10 ticks a second, separate from drawing, using the seeded `rand(s)`. The same save and seed play out identically on any device, during fast-forward, and in `sim.ts`.
2. **Content as data.** Rooms, upgrades, lab notes, events and tasks live in typed data files (for example `src/data/*.ts`), separate from the rules code, so content and balance changes don't touch rule code.
3. **One door into the state.** Only named actions (buy, build, automate, grade, and so on) change the state. The view reads state and calls actions; it never changes numbers itself.
4. **Big numbers.** Use a big-number library for the quantities that grow without limit: capability, fake progress, money, costs, data and the like. `break_infinity.js` (fast, up to about 1e9e15) is the default choice; `break_eternity.js` only if the design ever needs more. Keep plain numbers for counts, ratios and rates that stay small. This dependency is approved. `fmt()` must format the library's values.
5. **Drawing.** Plain Canvas 2D, no PixiJS. Draw what doesn't move (floors, walls, the outside) once into cached layers, and redraw them only when the lab changes.
6. **Saves.** On the device, versioned with `upgrade()` migrations, plus **export and import as a text string** (backups, moving devices, test fixtures).
7. **Installable and offline.** An installable web app (manifest plus service worker) that plays offline, with fonts hosted in the repo instead of Google Fonts.
8. **Banked time instead of offline progress.** Time away is *not* simulated. It is banked, and the player spends it later as fast-forward (more ticks per frame, at a few speed settings). Decide a sensible cap and show the bank in the HUD. This replaces `away.js`'s offline simulation and the "while you were away" sheet. It also removes the idle player's shortages between check-ins (backlog). The `idle` sim profile must be reworked to bank and spend time.
9. **Tests.** Node's built-in test runner for the rules (no new dependency); Playwright for browser tests.
10. **Licence.** None chosen yet, so the repo stays "all rights reserved" by default. Ask the owner before adding a licence file.
