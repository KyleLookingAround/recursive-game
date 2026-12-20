# Recursive: dev notes

An idle game about recursive self-improvement (RSI): train an AI in a lab until it can train itself. It was inspired by bycloud's video "The Fundamental Bottleneck of Recursive Self-Improvement". It runs as one self-contained HTML page and is published as a claude.ai artifact.

These notes are for whoever works on it next, a person or an agent. Read them before you change anything.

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
| `sim.js` | Headless balance sim. `node sim.js` runs the four player profiles; `node sim.js idle` runs one. |
| `state.js` | `node state.js <minutes>` prints a save at that point in a sim run. Use it for screenshot tests. |
| `index.html` | The build output. This is what gets published. |

The code lives at github.com/KyleLookingAround/recursive-game. The artifact is "Recursive" (slug `37e0cc73-aa2a-42b1-a949-75cb914027c2`). To update it, call `publish_files` with the last `base_version`. The save key is `recursive-v5` in localStorage. State is `ver: 8`, and `upgrade()` migrates v7 saves.

## How to test

1. Run `python3 build.py`, then syntax-check every `<script>` with `new Function`.
2. Run `node sim.js` and compare Machine and ending times against the table below.
3. Run Playwright with headless Chrome (`/usr/bin/google-chrome`) at 390×844, DPR 2, `has_touch` and `is_mobile`. To expose state for tests, inject `window.__g=()=>({s,ui,derive,cam,round})` into a copy of the page.
4. Load saves from `state.js` with `add_init_script` in a **fresh context**. If you reload instead, the page saves over the injected save.
5. **Check that the clock advances** (`s.t` grows) and that there are no page errors. A draw-time exception once froze the game. The frame loop now catches errors, but the test still matters.
6. Real taps: use CDP `Input.dispatchTouchEvent` with a small wobble. Taps fire on pointerup at the *press* point, and the backdrop only closes a sheet if the press started on it.

## Balance targets (latest, v5.4)

Minutes to reach each point:

| Profile | Machine | Ending | Notes |
|---|---|---|---|
| idle (checks in every 20 min) | 220 | 347 | |
| casual | 200 | 296 | |
| active | 155 | 233 | |
| cheater (spams Crunch) | 210 | 318 | Should end "fooled". |

The first era should come about 50 minutes after the Machine. If it comes at the same moment, pre-Machine progress has got too fast.

## Design pillars (from the user)

- It's an idle game that can go on forever. Reveal things slowly.
- The lab is the game: people move between rooms **with a reason**. Screens show live training, and there's a lab economy (medium depth).
- Many things to train and judge. You set up rooms, watch them improve themselves, and finally build the Machine that improves everything, including itself.
- Problems get harder (level = every 100× progress). The model cheats in ways that suit each task.
- The layout must never jump or resize when you act. The look comes from the video: dark #101214, orange #ed731f, JetBrains Mono plus Inter, lowercase mono labels.
- Resources: **data, energy and water** (added in v5.2).
- The user likes visual diagrams for progress.

## Economy map (v5.2)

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
6. Toasts cover the progress track. Consider a toast lane inside the lab panel.
7. The header has an empty gap before the gauges and track are revealed. It keeps the layout stable, but looks bare.
8. Sound (optional, off by default).
9. Late-game judging share falls below 10% around 3.5 h (before the Machine takes over). It's on theme, but check that it doesn't feel hopeless.
10. GPU generations could show visually (rack colour by generation).
11. More environment: weather, people leaving at night or arriving in the morning, a car park that fills with staff count.
12. Engagement ideas from research: a visible "next goal" line, milestone achievements, and a post-game prestige ("a new lab, with what the Machine taught you").

## Ideas for splitting work across agents

- **Balance agent:** owns `logic.js` and `sim.js`. Change one number, rerun sims, report the table.
- **Lab visuals agent:** owns the `drawRoom`, `drawPerson` and `drawExtras` parts of `ui.html`, and checks with screenshots.
- **Content agent:** owns the task generators (new tasks, harder hacks) and lab-note and event writing.
- **QA agent:** owns `test.py` and the playtest log. Plays saved states and files findings here.
