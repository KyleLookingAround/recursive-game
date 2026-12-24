# Platform stream

Owns: `src/main.ts`, `src/ui/main.ts`, `src/ui/state.ts`, `src/ui/modals.ts`, `src/ui/savecode.ts`, `src/ui/bank.ts` (new), `src/ui/report.ts` (new), the head of `src/index.html`, `public/`, `vite.config.ts`, `package.json`, `tsconfig.json`, `.github/`, `test.py`, `tools/golden.py`, `tools/rules.py`, `tools/playtest/`, `tools/icons.py`, `tools/chrome.sh`, `tools/chrome-version`, `src/types/`, and the tests `tests/savecode.test.ts` and `tests/bank.test.ts`.

## Fast CI, same checks (founder brief 1, 21 Dec 2026)

### Sims at once

- `balance()` in `test.py` builds every sim as its own process (`sim_jobs()`) and runs them all at once, at most one per CPU, slowest first (`run_all()`); the report is printed in the same order as before, line for line. The jobs: pacing for each profile on each seed (15), seed 1 once more (5), reveal gaps (3), the opening (3), each seed of each exploit guard (24, `tools/balance/run.ts --seed N`), the dead-purchase guard (21 games of `tools/balance/ban.ts`, one process each, judged together; it was 1 until 23 Dec) and keep going for each profile on each seed (15).
- **Seed 1 twice, not three times.** Before, pacing ran `sim.ts --seed 1 --json`, then the same-seed check ran `sim.ts --seed 1` twice more. Now `tools/balance/pacing.ts <profile> --seed N` plays the same `run()` once and prints the pacing row, every number of the table line and a SHA-256 of the whole final state; the same-seed check compares the pacing run of seed 1 with one more run. It compares more than the table did, with one repeat instead of two.
- `python3 test.py --sims` starts the sims on a thread right after the rules check, so they run alongside the node tests, the build and the browser checks, and prints their report before the goldens. `python3 test.py --sims-only` runs only the sims (CI's sims job).
- Results identical: the sims report (pacing rows, reveals, opening, guards, keep going, same seed) is byte-for-byte the same as before the change, and every other check line matches.

### CI in three jobs

`check.yml` was one job, everything in series: about 12 minutes on `main` (4:45 run: 11 min in "Tests and sims"), 15 with queueing. Now three jobs run at once, each with a time budget (`timeout-minutes`):

```
browser  10 min budget
 type check, rules, build
 test.py --no-golden
sims      8 min budget
 test.py --sims-only
golden    6 min budget
 golden.py (report-only)
```

The checks, before and after (the same set and count; only where they run changed):

| Check | Before (one job) | After |
|---|---|---|
| Type check, rules, build (CI steps) | 3 | 3, browser |
| test.py: rules, node tests, type check, build, icons | 5 | 5, browser |
| Smoke: fresh game and saves at 6, 12, 90, 200 and 600 (keep going) min | 6 | 6, browser |
| Save code, bank, caught, stats, prices ×2, honest end, offline | 8 | 8, browser |
| `ui_check` (`ui fresh` to `ui frames`) | 27 | 27, browser |
| Pacing rows (5 profiles × seeds 1 to 3) | 15 | 15, sims |
| Reveal gaps, opening (seeds 1 to 3 each) | 6 | 6, sims |
| Exploit guards (8 scenarios × 3 seeds) | 24 | 24, sims |
| Keep going (5 profiles × 3 seeds) | 15 | 15, sims |
| Same seed, same table | 1 | 1, sims |
| Golden screens (report-only in CI) | 9 | 9, golden |
| **Total** | **119** | **119** |

The counts are on the commit before this work. Merged since, from other work (122 checks now): `ui rooms` (rooms as data) and `ui wall tag` (visuals) in `ui_check`, which also makes a 50-minute save and checks the mid-game camera (`camera_mid`, inside `ui camera`) and hint taps; `tests/variant.test.ts` among the node tests (the balance knobs); all in the browser job. `dead purchases` (`tools/balance/ban.ts --strict desks room:break`, founder brief 4) is one more sims process, in the sims job.

`PYTHONUNBUFFERED=1` makes each check line appear as it finishes, so the log's timestamps show where the time goes. The golden job uploads `golden-output`; the browser job still uploads `test-output`.

**Measured here** (4 CPUs, shared with other sessions, load 3 to 12, so these are upper bounds): the sims alone took 281 to 344 s under load 11 to 13 (7.5 CPU-minutes, about 2 minutes on four idle CPUs); the browser checks alone 450 s (7.5 min) under load 3, three quarters of it `ui_check`. Before the change the whole `test.py --sims` took 1075 s under load 8 to 14.

**To confirm on the first real run:** the three jobs' times against their budgets (estimates from the old run's 11 minutes and the timings below: browser about 4 to 5, sims about 3, golden about 2), and that the whole run is under 12 minutes. If a job runs close to its budget, raise the budget a little and note it here; if one outgrows it, split it.

### Browser checks at once

The browser checks were the long pole once the sims ran apart (7.5 minutes alone here, three quarters of it `ui_check`, one page after another). Every check already opened its own page, and `ui_check` drives the virtual clock, so they now run at once:

- `ui_check.at_once()` runs the checks UI_JOBS (default 4) pages at a time. While they run, `sys.stdout` is a stand-in that sends each check's lines to its own buffer (a context variable, so each asyncio task has its own), and `run()` prints them in the listed order: the log reads exactly as before. A check that raises fails with its error; the others still report.
- `test.py`'s smoke tests (fresh, the saves, save code, bank, caught, stats, prices, honest end, offline) join the same pool through `ui_check.run(browser, first=...)` and report first. The saves they load are made at once beforehand (`node src/sim/state.ts`, five runs, one thread each), as are `ui_check`'s six.
- The frame-time check runs last, alone in the browser, so the other pages don't eat into its budget (it read 2.4 to 2.6 ms median throughout, as before).

**Timings here** (4 CPUs; the machine is shared with other sessions, so the load is given):

```
test.py --sims, before
 11m48  load 14 to 3
 11m12  load 5 to 2.5
test.py --sims, after
  5m23  load 0 to 7
test.py --no-golden, after
  3m12  load 1 to 3
test.py --sims-only
  2m23  load 3 to 7
```

The output of the before and after runs has the same lines (pacing rows, reveals, opening, guards, keep going, same seed, smoke, `ui_check`, goldens 0.000% on all nine); only `ui frames`' measured milliseconds differ, and the sims report now prints after the browser checks instead of before them.

### Pages waits for green

`pages.yml` no longer runs on push. It runs when the `check` workflow completes on a push to `main` (`workflow_run`), and builds and deploys that exact commit (`head_sha`) only if check succeeded, the run came from this repository, and the commit is still the head of `main`. If `main` has moved on, the newer commit's own check run deploys it, so an older commit that finishes later never overwrites a newer one. `workflow_dispatch` is gone, since it could ship a commit check never passed; to deploy again, re-run the pages run for that commit from the Actions tab.

**To confirm on the first real run:** GitHub reads a `workflow_run` trigger from the default branch's copy of the file, so it starts working once this is merged to `main`; the first push to `main` after that should show check, then pages. The `github-pages` environment's branch rule (if any) sees `main`, because `workflow_run` jobs run on the default branch. Both files pass `actionlint` 1.7.12 here.

### Balance knobs after rooms as data

`tools/balance/variant.ts` copies `logic.ts` to a temp folder to patch knobs; since rooms became data, the copy also points its `../data/` imports at the real `src/data/`. Three knobs had already drifted from the rules and matched nothing (`botCostG`, `graderJ`, `anchorK`); their patterns match again. Guard: `tests/variant.test.ts` turns every knob 5% off its default at once, loads the patched rules and fails unless an hour of play runs and differs from the real rules.

## Status (20 Dec 2026)

### Golden screens in CI

**What we know.** CI with the pinned Chrome 158.0.8127.88 and the apt fonts still differed 0.9–2.4% on all nine views, so the browser build isn't the cause. Experiments here:

| Change here | Goldens |
|---|---|
| The downloaded Chrome for Testing build instead of the local one | 0.000% |
| `--disable-gpu`, `--disable-gpu-rasterization`, SwiftShader ANGLE | 0.000% (headless already rasterises on the CPU) |
| Only the six font packages, the stock rules and this machine's `conf.d` | 0.000% |
| Only DejaVu, or no system rules | 2–4% on every view, like CI |
| No system Inter and JetBrains Mono | 0.22% on `sheet-servers` |

So what CI sees is **fontconfig**: which fonts exist and the order they're tried in. The page's own fonts cover Latin only, and anything else (`→ ✕ ∞ ⤢`, emoji, the `system-ui` part of the font stacks) is matched against the system. This machine also has a local "prefer Inter" rule. The runner image has many more fonts and different rules.

**Done.** `tools/golden-fonts/fonts.conf` (plus `conf.d/`, copied from this machine's Ubuntu 24.04 configuration) is the golden screens' own font configuration. `tools/golden.py` launches the browser with `FONTCONFIG_FILE` pointing at it, so only six font packages are visible: `fonts-inter fonts-jetbrains-mono fonts-dejavu-core fonts-noto-color-emoji fonts-freefont-ttf fonts-liberation`. CI installs those packages. With it, local renders are still 0.000% against the references, so nothing was re-accepted. `golden.py` warns if a package is missing.

**Recommendation.**
1. Push and look at the CI step "Golden screens". It runs on its own, with `continue-on-error: true`. If it shows 0.000% on every view, delete that one line and goldens block in CI.
2. If it still differs, the next suspect is the CPU. Skia picks SIMD code paths by CPU, and this machine is a Xeon with AVX-512. That can't be pinned without a new tool, so keep the CI step non-blocking. `npm run golden` (and `test.py`) stay the blocking check, run by every session before it commits. CI keeps uploading the renders and `golden.html` as artifacts for review.
3. Not recommended for now: rendering goldens inside the `mcr.microsoft.com/playwright` image. This machine has the docker client but no daemon, so sessions couldn't make or check references the same way. The image would become the only place goldens can be accepted, and it's a new outside dependency for the owner to approve.
4. The lasting fix is still request 1 below: once the game's own fonts carry every glyph it draws, the system font set stops mattering for its text.

### Save export and import (decision 6)

- Menu: **Export save** shows a one-line code and a Copy button; **Import save** takes a pasted code. A code is `RCS1.<base64url JSON of {s, ui}>.<8-hex checksum>`. Import also takes a fixture's raw JSON.
- Import and the device loader share `loadSave()` in `src/ui/savecode.ts`: any version from 7 up to `newState().ver`, through `upgrade()`, plus a one-second trial tick. Bad input gets one calm line in a fixed two-line slot (the sheet never moves; `test.py` checks).
- The loader's upper bound is `newState().ver`, not a literal, so a save-version bump needs no change here. **Merge note for balance's `SAVE_VER` edit:** the old `ver<=9` lines in `state.ts` are gone; keep this version (or use `SAVE_VER` inside `loadSave()` if you prefer).

### Installable and offline (decision 7)

- `public/manifest.webmanifest`, `public/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`: drawn by `tools/icons.py` from the colour tokens (pure Python, no new dependency; `npm run icons` redraws; `test.py` fails if they drift from the tokens). `src/sw.js`, written into `dist/` by the build: network first, cache fallback, relative paths (since 24 Dec 2026 a copy a release: "Offline" in `docs/DESIGN.md`). Vite copies `public/` beside `dist/index.html`.
- `src/main.ts` registers the worker except on `file://`, and sets `theme-color` from `COL.bg` (hex colours stay in the token block).
- `tests/late_check.py` serves `dist/` under `/recursive-game/`, waits for the worker, cuts the connection, reloads, and checks the game plays and the manifest parses.

### Banked time (decision 8), app side

- `src/ui/bank.ts` (pure, unit-tested): cap 8 h, speeds ×1/×2/×5/×20 (one tap cycles), 5 s hold at ×1 when a shortage starts (data, power or cooling efficiency drops below 1) or an audit hits; also ×1 while a story sheet or lab event is up, and with an empty bank. Each real second at ×N spends N−1 banked seconds.
- The bank lives in the save's **ui** part (`ui.bank = {bank, lastSeen}`), not in `State`, so the rules and the save version don't change. Older saves start from `recursive-v5-t`. Fixture: `tests/saves/v14-45m-bank.json`.
- **E10, one change from `banked-time.md`:** the doc says "if `now < lastSeen`, bank nothing and set `lastSeen = now`". That still lets a player farm one cap per cycle (clock forward, open, clock back, repeat). Here `lastSeen` never moves backwards, so time handed out early is not banked again; a unit test plays ten farming cycles and checks the total never exceeds real time plus one cap. The cost: someone whose clock ran ahead and was fixed banks nothing until real time catches up (no progress is lost).
- `lastSeen` updates on every save (each 5 s), on hide and on `pagehide`. Showing the page again banks the hidden time.
- The tick goes through `advance(s, ms)` in `src/ui/main.ts`, an **adapter** stepping `tick()` in pieces of at most 0.25 s, until balance's fixed-step `advance` lands in `src/sim/logic.ts`; then import it and delete the adapter.
- Fast-forward unlocks at the first automation (`s.st.some(x => x.auto > 0)`): before it the lab only moves when the player does, so ×20 would buy almost nothing (3 h at ×20 on the 12 min save gives about $1K). Time away is never silent, though (Round 5's blocker): from the first return the welcome-back toast says how much was banked and what it buys ("3h 00m banked: about 9m at ×20 once a room runs itself."), and the chip shows "bank 3h 00m · locked" in its reserved slot (tap: why). `tests/ui_check.py` (`ui return`) opens the 12 min save after 3 h away and fails without both, or if anything else moves.
- The "while you were away" sheet is gone: `src/ui/main.ts` no longer imports `src/ui/away.ts`, so its offline simulation never runs.

### Round 5 fixes

- **Early return** (fix 1): see Banked time above.
- **Number suffixes** (fix 6): `SUF` in `src/sim/logic.ts` ends at `Sp`; from `SUF_END` (1e27) `fmt()` writes e-notation. `tests/fmt.test.ts` guards the table (no trailing lowercase c, no letter that reads as a digit) and checks every power of ten up to 1e40.

- **Console errors fail the build** (fix 10): `frame()` clamps `dt` to [0, 0.25] s. `watch_errors(page, errors)` in `tools/golden.py` records page errors and `console.error` (where the frame guard's `reportErr()` logs caught exceptions); `test.py`, `tests/ui_check.py` and the golden screens all use it.

- **The shopper reads every price** (also worth doing): `PRICE` in `tools/playtest/helpers.py` parses `$<n><suffix>` with `window.SUF` (the game's table, set under `__test`) or e-notation, as log10; unknown suffixes throw. `prices()` in `test.py` guards it.

- **Catch audit** (founder review): `reportErr()` lives in `src/ui/report.ts` (once per message, `console.error`). Game-code catches call it: the frame guards, the room tap in `world.ts` (it keeps its toast), the device save loader in `state.ts`, and import. `loadSave()` returns the exception as `err` when the game's own code throws on a save that passed every other check, and callers report it. Silent catches are only around browser features (storage, vibrate, clipboard, service worker, pointer capture, font loading); the `try` around `new Date()` in `nightness()` and `clockHour()` is gone, and `save()` serialises outside its storage `try`. Guard: `caught()` in `test.py`.

### One-command entry points

`npm run playtest`, `npm run golden`, `npm run balance` (and `npm run icons`); `docs/PLAYTESTS.md` lists them.

### Build output out of git

- Done after the first Actions deploy from `main`: the root `index.html`, its copy step in `npm run build` and CI's staleness check are gone; `/index.html` and `dist/` are git-ignored (the leading slash keeps `src/index.html` tracked).

### Rooms as data (founder brief 3, 21 Dec 2026)

- Training rooms are `content/rooms.json` (typed in `src/data/types.ts`, loaded and checked by `src/data/rooms.ts`): id, bench task, wall-screen drawer key, plot, loop numbers and graduation, plus the other rooms' plots. A room's index is its place in the list, derived in one place (`siteId`/`siteK`, `roomIndex`, `GRAD_K`); `NS` is the list's length. `LAY` comes from the data (`floorPlan()` keeps the old drawing order).
- Save v14 (stations carry their room `id`); older saves are refused calmly and the page starts a fresh game (`OLDEST_SAVE`, used by `loadSave()`). Fixtures refreshed; `tests/saves-old/v13-90m.json` guards the fresh start. A save gets stations for rooms added since.
- A ninth room is a data entry plus a wall-screen drawer: `tests/rooms.test.ts` (rules) and `ui rooms` in `tests/ui_check.py` (the page, through the `src/ui/testrooms.ts` hook) build, run and draw a test-only room.
- Pacing tables, every sim output (seeds 1 to 3, reveals, opening, keep-going, `state.ts` saves) and all nine goldens are identical to before.

## Requests

1. **Visuals: carry every glyph the page draws in its own fonts.** Extend the `unicode-range` and subsets in `src/fonts/` (or add a small symbol font) to cover `→ ✕ ∞ ⤢ −` and whatever else falls back, and avoid emoji in drawn text. Then re-accept the goldens once, and CI no longer depends on the runner's fonts.
2. **Visuals: a reserved HUD slot for the bank**, `<div id="bankSlot">`, present from the start (empty and invisible until revealed), sized for about 18 characters of mono text (e.g. "bank 7h 59m · ×20 (×1)"). `updBank()` in `src/ui/main.ts` puts its button there. Since founder brief J the slot sits beside Crunch in their own row above the lab (`#ctl`), never on the lab's picture. Style `#bankBtn` in `styles.css` as you like; the code only sets its text, its colour (`var(--or)` while fast-forwarding) and visibility.
3. **Balance: delete `src/ui/away.ts`** (nothing imports it now) and its row in `docs/DESIGN.md`'s code map; update `docs/balance/banked-time.md`'s E10 rule to "lastSeen never moves backwards" (approved by the coordinator, 20 Dec 2026).
4. **Balance: fixed-step `advance(s, ms)`** in `src/sim/logic.ts` (decision 1). When it lands I swap the adapter for it.
5. **Balance/visuals: crunch during fast-forward.** `banked-time.md` says crunch should be off while fast-forwarding, or count its 30 s and cooldown in real seconds. Crunch lives in `logic.ts` and `panels.ts`; `liveSpeed()` (exported from `src/ui/main.ts`) tells you the current speed.
6. ~~Toast queue~~: done in `modals.ts` (approved). One toast at a time; up to 3 wait, repeats dropped; a waiting toast shortens the current one to 1.5 s.

## Decision: goldens block locally, report in CI (20 Dec 2026)

With the pinned Chrome and the copied font configuration, CI still differs by exactly the same amounts as before (0.9 to 2.4% on every view), so the cause is the runner's machine (most likely the CPU's drawing code paths), not fonts or the browser. The golden screens stay non-blocking in CI and keep uploading renders and the report as artifacts. Locally, `python3 test.py` (and `npm run golden`) is the blocking golden check that every session runs before committing. Revisit once the game's own fonts cover every character it draws.

## Act IV groundwork (founder review 21 Dec, 17:20, briefs H0a and H0b)

Rule for both: Acts I to III stay byte for byte the same. Every profile on seeds 1 to 3 gives the same `pacing.ts` output, final-state digest included (for H0b, with `s.flops` taken out and `ver` set back), the same `sim.ts` table and the same reveal timelines.

- **H0a, data.** The Machine's need and price are `machine: {need: 7, cost: 3e12, built: 0}` in `content/rooms.json` (`MACHINE_NEED`, `MACHINE_COST`, `MACHINE_BUILT` read it; `machineRooms()` asks for both the loops and the rooms after Act III standing). Rooms may carry `rank` (their place on the cost curve: `BUILD`, `CS` and `VAL` use `RANK[k]`) and `act` (`ACT[k]`; absent, rooms 1 to 3 are Act I, 4 to 6 Act II, the rest Act III, and every room after the tenth must say its act). The `1 + 0.15·looping` term in `selfRate` counts only rooms of Acts I to III (`termLooping`, `TERM_ACT`). `machineRules()` and `roomRules()` refuse a bad `rank`, `act` or `machine`. `tests/act4.test.ts` adds an `act: 4` room: it is priced by its rank and left out of the term.
- **H0b, the compute counter.** `s.flops` (save v16; v15 saves start fresh) adds the lab's compute each tick, `FLOP.perCompute` (1e19) operations per unit per second. The `flops` and `regulatorLine` triggers read it against `FLOP.marks` (AlexNet 4.7e17, GPT-3 3.14e23, frontier about 5e26 until the Epoch script fills it, beyond ×10) and the Registry's line (3e25, `events.json`). Whispers now go through `live()` too (`WHISPERS`; still not shown). `sim.ts` prints a `compute marks:` line under each profile, and `test.py --sims` one under each pacing row. `tests/compute.test.ts` plays a full casual run: under R1 nothing new fires; with R2 forced, every note, event and milestone on the counter fires at its mark, in order.
- **For H1, from the sims (casual seed 1, Machine 200):** AlexNet 10, GPT-3 31, the line 114, the frontier 201, beyond 250 minutes (active: 7, 20, 81, 162, 203; idle: 20, 41, 137, 226, 280). A linear counter squeezes nine decades of real history into the three or four the lab's compute grows through before the Machine, so the early marks come early: GPT-3 lands at the end of Act I, not in Act III, and the line well before Act IV. Moving `perCompute` alone cannot fix both ends; H1 may want the counter to grow faster than compute (a power of it, or each GPU generation weighing more).
