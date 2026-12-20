# Recursive: dev notes

An idle game about recursive self-improvement (RSI): train an AI in a lab until it can train itself. It was inspired by bycloud's video "The Fundamental Bottleneck of Recursive Self-Improvement". It runs in the browser, phone first. It does not need to be a single self-contained file: split it into separate files, modules or a proper build (for example Vite) whenever that helps.

These notes are for whoever works on it next, a person or a session. Read them before you change anything.

## Start here (next session)

The user's instruction to the next session is "go". That means **continue the playtest-and-improve loop**:

1. **Set up** (once): `pip install playwright && python3 -m playwright install chromium` (skip if Chrome is at `/usr/bin/google-chrome`, or set `CHROME=/path/to/chrome`). Node 18+ is needed for `sim.js`. Switch on the commit-message hook with `git config core.hooksPath .githooks`: `.githooks/commit-msg` rejects messages that mention AI tools or carry `Co-authored-by` or "Generated with" lines.
2. **Baseline:** run `python3 test.py --sims`. Everything should pass, and the sims must match `docs/BALANCE.md` within its tolerance.
3. **Play a round.** Use `tools/playtest/` (see "Playtest tools") to play a fresh game for 5 to 10 minutes and a couple of saved states (`node state.js <minutes>`). Look at the screenshots yourself: judge how it looks and feels as well as whether it works.
4. **Write findings** under a new "Round N" heading in the playtest log below, then pick the most valuable fixes and improvements. Prefer the user's backlog priorities.
5. **Build, test, sim, commit.** Make small commits with clear messages on a branch, then merge to `main` when a round is green. Update `docs/BALANCE.md` if numbers move.
6. **Report each round to the user** with a short plain-language summary and a **visual progress diagram** (they like diagrams). Then start the next round.

### Owner's decisions (20 Dec 2026)

- **Switch to TypeScript with Vite, strict settings.** This is the first job, done together with the playbook's Phase 1 and the split of `ui.html` into modules. It does **not** need to be a single self-contained file.
- **GitHub Pages is on**, currently deploying from `main` at the repo root (it serves the committed `index.html`). The Vite switch breaks that: add a GitHub Actions workflow that builds and deploys to Pages, then **ask the owner to switch Pages' Source to "GitHub Actions"** (it's a repo setting, so it's the owner's job). Only then remove the built output from git.
- **Streams:** one session for Phase 1 (including the TypeScript switch). Then two streams: balance and content, and lab visuals. The coordinator does review and QA at first.
- **The lab manager auto-buyer is allowed.** No need to ask before building it.

### Architecture decisions (20 Dec 2026)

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

### Testing, balance and content tooling to build (approved 20 Dec 2026)

Build these as part of Phases 1 and 2. Start with the exploit hunter and the playtester panel, which give the most for the effort.

1. **Playtester panel.** Sessions with distinct personas (a 30-second phone checker, a min-maxer, a first-timer, a cheater) play the real build each round through `tools/playtest/`. Each judges the screenshots and writes a short report (what confused them, what felt slow, what they wanted next) into the playtest log. The owner's phone playtests stay the final word on taste.
2. **Exploit hunter.** A session tries to game the economy the way the in-game model games its graders: the cheapest path to the Machine, wasted purchases, loops, a dishonest run scored as honest. Each exploit found becomes a balance fix plus a guard in the automated checks.
3. **Balance search.** Sessions sweep numbers in the fixed-seed sim and propose settings that hit the targets for all four profiles, presenting the trade-offs rather than hand-tuning one number at a time.
4. **Content with a reviewer.** A writer session adds tasks (each with its own cheats), lab notes, events and excuses as data. A second session reviews tone, difficulty, and whether each cheat is actually spottable. A research session keeps the real-world field notes current, with a source for every fact.
5. **Art director.** A session compares new screenshots against a reference board (the bycloud video's look and the design pillars) and flags drift: off-palette colours, cramped text, layout jumps.
6. **Coordinator digest.** A scheduled sweep merges green work and sends the owner one short update with a diagram. The owner only weighs in on real decisions.

There is no live model inside the game (that would need a server and paid calls). Instead, generate at build time a large, varied library of model attempts, cheats, excuses and notes, and ship them as data.

### Third-party data and tools in the game (20 Dec 2026)

Bake all data into the game at build time with small download-and-trim scripts in `tools/data/`. The game never needs the network, and a site changing can't break it. Keep a `CREDITS.md` plus an in-game credits screen: CC BY needs attribution, and Apache 2.0 needs its licence notice kept. Any new dependency still needs the owner's OK.

1. **Real compute timeline (build first).** Epoch AI's "Data on AI models" (CC BY 4.0, CSV at epoch.ai) gives training compute, parameters, data size, hardware and power for notable models since 1950. Use it for milestones measured against real history: a lab note when the lab's compute passes AlexNet, then GPT-3, then the current frontier. Our World in Data republishes the same series; credit Epoch either way.
2. **An "Abstraction" training room from ARC-AGI (build first).** ARC-AGI-1 and ARC-AGI-2 (Apache 2.0, GitHub `fchollet/ARC-AGI` and `arcprize/ARC-AGI-2`) are real grid reasoning puzzles. Show real tasks on the room's wall screen and the bench, with cheats suited to grids.
3. **Real reward-hacking stories** for events and lab notes, from DeepMind's specification gaming examples list. Paraphrase each story with a source; don't copy the spreadsheet (licence not checked).
4. **Energy and water facts** for the resource gauges' lab notes (UN University, IEA, Berkeley Lab reports), each with a source.
5. **Sound with ZzFX:** a tiny generator, under 1 KB, that makes effects in code with no audio files. Check its licence first. Use CC0 libraries (for example on OpenGameArt) for anything it can't make. Sound is off by default.
6. **Fonts:** Inter and JetBrains Mono (open licences), hosted in the repo for offline play.

### Tools for the sessions building the game

- **Browser driving:** Playwright plus `tools/playtest/`. Sessions judge screenshots by eye against the design pillars, as well as checking that things work.
- **The sim as a command-line tool:** `node src/sim/sim.ts --seed N --profile P --json` prints machine-readable results. Add scenario runs (start from a save and apply a scripted strategy) for the balance search and the exploit hunter.
- **Replays:** record the seed plus the player's actions to a file, and replay it exactly. Any bug or exploit then becomes a file the next session can reproduce, and a regression test.
- **Golden screens:** a pixel-diff library plus an HTML side-by-side report (the dependency needs approval).
- **Performance, installability and accessibility checks:** Lighthouse and axe-core in CI (dependencies need approval).
- **Research:** web search and fetch for content. Every fact shipped in the game carries a source URL in a data file (for example `src/data/sources.ts`), so a reviewer session can check it.
- **Data scripts:** `tools/data/` fetches and trims the Epoch and ARC files into typed data files, and is rerun to refresh them.
- **Work queue:** once there are parallel streams, GitHub issues labelled by stream can serve as the shared task list, with CI artifacts (screenshots, reports) linked from each.
- **Repeatable jobs as scripts:** `npm run playtest`, `npm run balance`, `npm run golden`, `npm run data`, so every session runs them the same way.

### Notes for the TypeScript switch

- Start from the **built** `index.html`, not `ui.html`: it has every `build.py` string patch already applied. Its second `<script>` is the whole UI, and its first is the rules.
- `logic.js` becomes `src/sim/logic.ts`, typed in strict mode with a `State` interface and a `Derived` type for what `derive()` returns.
- The UI is one big closure sharing `s`, `ui`, `round`, `people`, `cam`, `sheet` and the rest. Move that shared state into one module (for example `src/ui/state.ts`) before splitting rooms, world, panels, bench, modals and notes into their own files.
- The task generators (`parts/tasks_core.js`, `tasks_new.js`) only need small helpers (`R`, `RI`, `pick`, the colours and drawing helpers). Give them a `util.ts`.
- Tests and `tools/playtest` call page functions by name (`openRoom`, `openSite`, `closeSheet`, `visibleRooms`, `roomAt`, `derive`, `fmt`, `built`) and read state through `window.__g()`. In modules these aren't global, so expose them on `window` only when a test flag is set (for example `window.__test = true`, set by the test's init script). Then update `test.py` and `tools/playtest/helpers.py`.
- Node 22.18+ runs `.ts` files directly (type stripping), so `sim.ts` and `state.ts` need no extra tools. Use explicit `.ts` import extensions with `allowImportingTsExtensions` and `noEmit`.
- New dev dependencies (`vite`, `typescript`) are approved as part of this switch.

### Round 4 plan (not started)

- **Next-goal line:** one short line saying what to aim for next (for example "Automate Sorting: 2.1K / 3K"), in a fixed-height slot so the layout doesn't move.
- **Milestones:** a few achievements with a toast and a lab note: first catch, first automation, first self-improving room, the Machine, each era. Show them in Stats.
- **Weather and time of day:** rain or snow particles outside, staff going home at night (fewer people, lights dim), and a car park whose cars match the staff count.
- **Show GPU generations on the racks** (colour or shape by generation).
- **Late-game grading:** from about 3.5 h, before the Machine, judged share drops below 10%. Decide whether it feels hopeless; if so, add a lever (for example a verifier breakthrough event, or experts boosting bots).
- **Backlog items 2 and 3:** auto-buyer for idle players, and new-room neglect.

## Working with the user

- They play on an **iPhone**, so design for 390×844 portrait and touch first.
- They want a **continuous loop**: playtest, improve, repeat. They're happy for you to research (game design, real AI facts) to improve engagement and content. Cite real facts in lab notes accurately and briefly.
- They like **visual diagrams** for progress updates. Keep updates short and plain.
- **Layout stability** matters a lot: nothing should jump or resize when they tap. Reserve space for things that appear later.
- They plan to split work across **several parallel sessions**; see "Ideas for splitting work across sessions" at the end.
- An older chat-hosted copy of the game exists but can't be updated from here. **GitHub Pages** is the playable version: keep `main` deployable.

## Where things are

| File | What it is |
|---|---|
| `logic.js` | All game rules. Pure JS with no DOM. Holds state, `derive()` (every rate), buying, `tick()` and endings. Node can load it via `module.exports`. |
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
| `sim.js` | Headless balance sim. `node sim.js` runs the four player profiles; `node sim.js idle` runs one. `--seed N` picks the seed (default 1); the same seed prints the same table. `--json` prints machine-readable results. |
| `state.js` | `node state.js <minutes> [--seed N]` prints a save at that point in a sim run. Use it for screenshot tests. |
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

`logic.js`: `RES` (resource numbers), `ROOMS`, `WAGE`, `cap`, `newState`, `upgrade`, `derive` (every rate: compute, energy, water, data, collapse, grading allocation), `BUY` (every purchase), `tick`, `gradeRound`, `ending`.

## Gotchas

- Everything in `ui.html`'s main script sits inside a `{ ... }` block. `let` and `const` names (`s`, `ui`, `cam`, `LAY`...) are **not global**, so tests reach them through the injected `window.__g()`. Function declarations *are* reachable (sloppy-mode hoisting), so `openRoom()`, `roomAt()`, `derive()` and `closeSheet()` work from tests.
- **Colours live in one token block** at the top of `ui.html` (`COL`, which also sets the CSS custom properties). CSS uses `var(--name)`, canvas code `COL.name`. `tools/rules.py` rejects a hex colour anywhere else, `Math.random` outside `// cosmetic` lines, DOM names in `logic.js`, and a `build.py` patch that matches more than once. `test.py` runs it first.
- `build.py` patches text in `parts/*.js` and `parts/tasks_core.js` with asserts. If you edit text a patch matches, the build stops: update the patch too.
- When patching by string, check the match is unique. One bug came from `else if(id==='break')` existing in both `spotsOf` and `drawRoom`.
- **Randomness is seeded.** Any draw that can change the game uses `rand(s)` (logic, sim) or `R`/`RI`/`pick` (UI), which advance the seed `s.rng` kept in the save. Looks-only randomness uses `CR`/`CRI`/`cpick`, `cosmetic(f)` or `Math.random()` on a line ending `// cosmetic`. Pages under test can set `window.__seed` before load.
- New state fields need defaults in `newState` **and** migration in `upgrade()`, with a `ver` bump. Saves from every release must load forever: add a fixture from the old version to `tests/saves/` (`v<ver>-<what>.json`); `tests/saves.test.js` loads each through `upgrade()` and plays it for a minute. `upgrade` checks `ver`, not missing fields, because `Object.assign(newState(), old)` fills defaults first.
- After changing the economy, run `node sim.js`. A purchase the sim never makes can hide a trap: check that it isn't a trap for real players too (wasted buys were found twice).

## How to test

1. Run `python3 build.py`, then syntax-check every `<script>` with `new Function`.
2. Run `python3 test.py --sims`: it compares the sims on seeds 1 to 3 with `docs/BALANCE.md`.
3. Run Playwright with headless Chrome (`/usr/bin/google-chrome`) at 390×844, DPR 2, `has_touch` and `is_mobile`. To expose state for tests, inject `window.__g=()=>({s,ui,derive,cam,round})` into a copy of the page.
4. Load saves from `state.js` with `add_init_script` in a **fresh context**. If you reload instead, the page saves over the injected save.
5. **Check that the clock advances** (`s.t` grows) and that there are no page errors. A draw-time exception once froze the game. The frame loop now catches errors, but the test still matters.
6. **Golden screens** (`tools/golden.py`): the page gets `window.__seed`, a seeded `Math.random`, and a virtual clock (`Date`, `performance.now`, `setTimeout`, `requestAnimationFrame`) that only moves when the script calls `__step(frames, ms)`. CSS transitions and animations are off, and Google Fonts are blocked, so the installed Inter and JetBrains Mono are used. Two runs give identical images.
7. Real taps: use CDP `Input.dispatchTouchEvent` with a small wobble. Taps fire on pointerup at the *press* point, and the backdrop only closes a sheet if the press started on it.

## Playtest tools

`tools/playtest/` keeps one phone-size page open so you can play across many steps:

```
python3 test.py                                   # builds tests/out/game.html (with the __g test hook)
python3 tools/playtest/srv.py tests/out/game.html &
tools/playtest/run.sh <<'PY'
exec(open('tools/playtest/helpers.py').read(), globals())
await pg.get_by_text('Start', exact=True).click()
await play(60)            # grade for a minute at 85% accuracy
print(await shop())       # buy like a sensible player
print(await status())
await pg.screenshot(path='tests/out/shot.png')
PY
```

To play a saved state, open a new context with `add_init_script` that writes the save to `localStorage` (see `test.py`). Don't reload the page, or it saves over the injected save.

## Balance targets

The targets, tolerance and profiles are in `docs/BALANCE.md`. `python3 test.py --sims` checks seeds 1 to 3 against them.

## Design pillars (from the user)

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

## Playtest log

### Round 1 (v5.1, played by hand plus with a scripted shopper)

Fixed in v5.2:
- The camera parked rooms under the bench. It now fits the area the bench leaves visible.
- The lab was a black void early on. The whole building shell and empty plots are now drawn.
- The empty Mazes room is now staffed by a starter researcher.
- The away sheet appeared after a 1-minute gap.
- You could buy agents with no compute.
- Nothing said what the bottleneck was. Shortage hints now fire at most every 2 min per kind.
- Level labels were hidden by desks.
- The bench showed a stale "Missed." and a cut-off subtitle. Sorting bars now have numbers.
- Building now has a moment (a scan-line reveal and a "built" pop).
- Sheets are shorter (72vh).
- A crash: archive drawing code had been pasted into `spotsOf`. The frame loop is now guarded.
- The v7 upgrade check looked for a missing field. It now checks the version.

### Round 2 (v5.3, mid and late game from saves)

Fixed in v5.3:
- Bought automated graders sat idle (71 bought, 7 running) because agents took all the compute. Graders now get compute first, and the button shows how many are running.
- New training rooms were stuck with one agent for hours, because compute was capped by 8×-cost server expansions. Added **Newer GPUs** (×2 compute per generation).
- The sim never saved up for the Machine. It now does, as a real player would.

### Round 3 (v5.4: research, environment, camera)

- Research: idle-game design writing (narrative wrapped around numbers, moving players from playing to planning, keeping velocity up, prestige only post-game) plus real AI material.
- Added real-world field notes to the lab notes, triggered at matching moments: the Tetris pause, the program that deleted a list to "sort" it, DeepMind's spec-gaming list, model collapse, data-centre energy and water.
- Added the model collapse mechanic, with anchor and drift readouts on the data archive sheet.
- Camera: pinch, scroll wheel, drag, and + / − / fit buttons. Taps still open rooms when zoomed in.
- Environment: floors per room type, an outside world (road, sign, entrance, swaying trees), delivery trucks for new hardware, a solar field that grows with generators, a robot vacuum in the corridors, coffee steam, whiteboards and plants. Night falls outside following the player's clock.
- Vendored the old tasks into `parts/tasks_core.js` and added `test.py`.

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

## Ideas for splitting work across sessions

- **Balance session:** owns `logic.js` and `sim.js`. Change one number, rerun sims, report the table.
- **Lab visuals session:** owns the `drawRoom`, `drawPerson` and `drawExtras` parts of `ui.html`, and checks with screenshots.
- **Content session:** owns the task generators (new tasks, harder hacks) and lab-note and event writing.
- **QA session:** owns `test.py` and the playtest log. Plays saved states and files findings here.
