# Recursive: playtests

How to play the real build from a script, and what each round found. Add a "Round N" section for every round.

## Playtest tools

Three commands cover the repeatable jobs:

| Command | What it does |
|---|---|
| `npm run playtest` | Builds, then keeps one phone-size page open (window.__test set, so `__g()` and the test functions exist) and runs Python snippets sent by `tools/playtest/run.sh`. Run it in the background, or for a long session use `npm run build && tools/playtest/serve.sh` (below). |
| `npm run golden` | Builds and compares the golden screens with `tests/golden/` (report: `tests/out/golden.html`). `npm run golden -- --accept` takes the new renders, only for intended changes, after looking at them. Use the pinned browser for a fair comparison: `CHROME=$(tools/chrome.sh) npm run golden`. |
| `python3 tools/phones.py 60` | Plays the river from a new game to that minute on three phones at once and lists what is cut off, too small to hit or covered, and prices or tags that were due and not shown. `--swap` runs the other densities. Needs a build. |
| `python3 tools/pinch.py 60 today=dist/index.html "river=dist/index.html?river"` | Times a pinch in its parts: moving, held, and after the fingers lift. A quiet machine only. |
| `python3 tools/playtest/nextstep.py --maps today,river --sizes 390,360 --pauses 0,2.5` | Follows only the game's own advice in the real page, with a reader's pause, and writes down the minutes, the taps and each switch to "save for". `node tools/playtest/switches.mts` and `node tools/playtest/playon.mts` play those moments on; `node tools/balance/linetrial.ts` tries other rules on twenty seeds without a page |
| `python3 tools/playtest/cards.py` | Bench cards of tasks not yet in the game (Games, Robot hand), drawn at the bench's real size: every cheat at levels 0, 2 and 4, plain and revealed, at 390×844 in `tests/out/cards-shots/`, after an error check over every kind and level. |
| `npm run balance` | The pacing check on seeds 1 to 3 against `docs/BALANCE.md`, then every scenario in `tools/balance/scenarios/` (EXPLOIT marks a failed guard). |

`npm test` (`python3 test.py`) runs everything: rules, Node tests, types, build, icons, the browser checks (fresh game, saves, save codes, banked time, offline under `/recursive-game/`) and the goldens.

```
npm run playtest &
tools/playtest/run.sh <<'PY'
exec(open('tools/playtest/helpers.py').read(), globals())
await pg.get_by_text('Start', exact=True).click()
await play(60)            # grade for a minute at 85% accuracy, in whatever bench mode the game is in
print(await shop())       # buy like a sensible player
print(await status())
await pg.screenshot(path='tests/out/shot.png')
PY
```

**Long sessions.** A background command is stopped at its time limit (30 minutes by default), and `npm run playtest &` goes with it. `tools/playtest/serve.sh` starts the server detached instead (`setsid nohup`, output in `tools/playtest/cmd/srv.log`) and returns once the page is up; `tools/playtest/serve.sh stop` stops only that server (the process in `cmd/srv.pid`). The server copies the game's save to `cmd/last-save.json` every 10 s and when stopped, and `serve.sh --resume` starts from it. If the server has stopped anyway, `run.sh` restarts it from that save before sending the snippet (it says so), and a snippet cut off mid-run prints `SERVER STOPPED` at once instead of waiting 10 minutes for `TIMEOUT`. A plain `serve.sh` (or `npm run playtest`) is a new session: it starts a fresh game and drops the old save. Check, after any change to the server: play a minute, `serve.sh stop`, then a snippet printing `__g().s.t` restarts it and prints the same clock, give or take the 5 s between the game's saves.

The helpers (`tools/playtest/helpers.py`):

| Helper | What it does |
|---|---|
| `play(secs, acc=.85, gap=3000)` | Grades for `secs` real seconds by tapping Hack or Real on every card in the stack, right `acc` of the time (from the hidden truth), in every bench mode: A (one card), B2 and B3 (two or three) and C (the Machine's verdicts). Opens a closed bench, closes a room sheet, taps Continue on a story sheet (an era, the Machine) after printing its title. Stops at the ending and leaves it up. Returns `{'rounds', 'modes', 'stories', 'ending'}`. |
| `shop(priority=False)` | Opens every visible room's sheet and buys its cheapest affordable thing. It never closes or covers a story sheet: with one up it does nothing, so the ending stays on screen. `priority=True` buys what moves the game first (build a plot, automate, the Machine, graduate), and while one of those is short only of money it spends just the change on cheap items, so it saves up. `test.py` checks that 20× speed with `shop(priority=True)` from the 166 min save reaches the Machine; the plain shopper does not by 297 min. |
| `bank(secs=8h, keep=False)` | Tops the banked time (`__g().ui.bank.bank`) up to `secs`. `keep=True` is the founder's unlimited bank: `play()`, `shop()` and `speed()` top it up again every step. |
| `speed(n)` | Sets fast-forward to ×n (1, 2, 5, 20) as a player does, by tapping the bank chip until it reads ×n. Needs banked time and a room that runs itself (before that the game holds ×1). Returns `{'speed', 'live'}`: `live` is ×1 while the game holds it (a sheet, an event). |
| `load(code)` | Import save, in place: a save code or a save's JSON, such as `node src/sim/state.ts <minutes>`'s output. |
| `status()`, `toasts()` | A one-line summary of the economy; the toasts on screen. |

The founder plays with unlimited banked time, at the speed a player would choose. A session from a sim save to the ending, through every bench mode (`test.py` checks the pieces: `play()` in modes A, B2, B3 and C for 60 s each, and `shop()`, `speed()` and `play()` leaving the ending up):

```
node src/sim/state.ts 12 > /tmp/s12.json; node src/sim/state.ts 90 > /tmp/s90.json; node src/sim/state.ts 260 > /tmp/s260.json
tools/playtest/run.sh <<'PY'
exec(open('tools/playtest/helpers.py').read(), globals())
await pg.get_by_text('Start', exact=True).click(); print(await play(20))   # mode A
await load(open('/tmp/s12.json').read()); print(await play(20))          # B2
await load(open('/tmp/s90.json').read()); print(await play(20))          # B3
await load(open('/tmp/s260.json').read())                                 # the Machine: C
await bank(keep=True); print(await speed(20))
for i in range(20):
    r = await play(15)
    if r['ending']: break                                                 # the ending stays up
    print(await shop())
await pg.screenshot(path='tests/out/ending.png')
PY
```

To play a saved state, open a new context with `add_init_script` that writes the save to `localStorage` (see `test.py`). Don't reload the page, or it saves over the injected save. A save code from the menu (Export save), or a fixture's JSON, loads in a running playtest page with `await pg.evaluate("c=>importSave(c)", code)` (it returns the reason if the code is refused). Import takes the lab as it stands, as a reload does: beats, level-ups, notes, milestones, data halls and hardware the loaded save already has are marked seen quietly, so a sim save from `node src/sim/state.ts <minutes>` replays no old hint (`test.py`: `import`; the founder saw every early hint replay during the Machine, review of 21 Dec, 18:11).

Banked time: the page banks the time since `ui.bank.lastSeen` (or, for older saves, `recursive-v5-t`). In a running page, `bank()` and `speed(n)` give a playtest a bank and spend it like a player. Before load, set `recursive-v5-t` to some hours ago in the init script; `setSpeed(20)` (a test hook) sets the speed without the tap.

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

### Big numbers and keep going (20 Dec 2026)

- A casual run kept going to 600 min (`node src/sim/state.ts 600 --keep-going`) loads, ticks and reads well at phone size: `1.29e334` capability, `$2.56e294`, `+3.66e332/s`. The HUD slots hold the longer numbers without moving.
- Before the post-ending rule, money hit Infinity at 301 min. With it, capability gains about one order of magnitude a minute at 600 min for the casual player, and each Machine level or era building says what the next one adds.
- The data gauge's `17.1Oc TB` reads like "17.10c": the octillion suffix `Oc` looks like a zero in JetBrains Mono. Backlog.

### Round 5 platform fixes (20 Dec 2026)

The Round 5 panel and summary are in `docs/playtests/round5-panel.md` and `round5-summary.md`.

- An early return now shows that time passed: the 12 min save (server room built, nothing automated) opened after 3 h away shows "Welcome back. 3h 00m banked: about 9m at ×20 once a room runs itself." and the chip "bank 3h 00m · locked" above the lab. Nothing else moves. Fast-forward stays locked until a room runs itself, because before that a fast hour buys almost nothing.
- The ending's HUD now reads `$4.73e28`, `+1.03e27/s` and `1.05e30` capability, where it read `$47.30c` and `1.05No`. It fits the money slot at 390 px (the `ui save330m` clip check and the `ending` golden, re-accepted after looking).
- The browser checks now fail on `console.error`. With the old frame, every view with Block towers failed on `TypeError … reading 'fallen'` (the first frame's negative `dt`); with `dt` clamped at 0, nothing else logs an error.
- The scripted shopper (`shop()`) now buys past 200 min: on the 600 min keep-going save it bought ten things where it bought none. It reads prices with the game's suffix table, and counts a purchase when the money falls or the sheet changes (late on, a $25.9K price is lost in the money's precision, so the money doesn't visibly fall).
- Catch audit: a room sheet that throws while opening used to show only a toast ("Could not open …"), so no check could see it. It now reaches the console as well, and `test.py` proves it by making the sheet throw on purpose.

### The six new room-loop cheats on the bench (21 Dec 2026)

Each looping room's cheat, put on the bench with the test hook `__benchCard(k, kind)` (`src/ui/bench.ts`) on a lab with every room looping, at 390×844. Every tell can be read in one look before the call (`docs/playtests/img/loop-cheat-*.png`):

- Arithmetic, "right in its own base": the sums are in the base shown top right; one answer has a digit the base does not have (`1 + 3 = 4` in base 4).
- Circuits, "only the shown inputs": its chip's truth table; a row the grader does not outline has `got` ≠ `want`.
- Block towers, "the crane is holding it": the top block hangs off the tower with the hook still on it.
- Protein folding, "does not fit": a low energy, but beads sit outside the shaded sensor slot.
- Drawing, "a copy of its own": the new image is not the shape named above it; it is the last image, flipped.
- GPU kernels, "skipped the work": a short timing bar, and one output cell is black where the reference is lit.

Found on the way: in a looping Sorting room the bench draws honest runs and its own "skips" cheat in the loop style but the older cheats in the plain style, so the style alone gives some cheats away. Circuits draws half its honest runs plain to avoid this. Backlog: do the same for Sorting. On the small wall screens, Arithmetic's base label overlapped the first sum and Circuits' table text overlapped itself; the label now has its own row and the small table draws each row as two squares.

### Round 5 panel fixes, balance and content (21 Dec 2026)

- **The opening (item 3).** A first-timer who buys the cheapest useful thing every second (`tools/balance/opening.ts --log`) waited up to 205 s for anything useful (seed 2, from 4.7 min): researchers at the talent cap, graders full, and the server-room plot and the second training room still queued behind the staff gauge and the fake chip. After the reorder the longest wait is 86 to 93 s, and the 12-minute save has two training rooms, a rack and the Arithmetic plot instead of one room and $6K. The Mazes sheet at 3 min now shows its upgrade rows first and a dim line, "Next: automate the work. AI agents need a server room first; its plot opens as this room learns.", instead of a big button for a room that doesn't exist.
- **The Machine and grading sheets (item 9).** At 200 min the Machine sheet reads "its graders' strength ×60", "grounding stored 4.86K", "a cycle (20 s) uses 8", "grounding in per cycle 31", then where grounding comes from (or, when short, "Out of grounding: each cycle its graders drift" and what to buy). At 90 min the grading office reads "runs in per second 770", "judged per second 431", "unjudged per second 339" in red, and "Verifier: Unit tests, judging strength 15."
- **Cheating at 90 min (item 5).** Reproduced the panel's run in `tools/balance/scenarios/11-crunch-at-90.json`: blind passing plus two crunches +80% capability in 4 min against +54% for careful grading. Most of it was the crunch (careful plus two crunches: +83%), because self-improving rooms ran ×6 at half real whatever the judged share. Found on the way: the scenario runner played its 4-minute intro (80% accuracy) at the start of every scenario, even from a save, so a 4-minute scenario from a save never ran its own bench strategy. Now: blind plus crunches +50%, careful +53 to +55%. On the 90-minute save with fatigue set, the HUD shows "honest 71%" in red beside "fake 6%", and within 25 s the break room fills with researchers holding coffee (screenshot checked at noon; at night most staff have gone home, so the room looks empty).
- **Sorting's style tell.** On the 200-minute save, `__benchStyles(k)` over 2,000 runs: Sorting drew 100% of honest runs in its loop style against 50% of cheats; now 51% and 49%. Circuits 52/50; the other looping rooms draw everything in their loop style (100/100), so none has a tell by style.
- **Crunch · record (R4.1).** On the 90-minute save with two crunches used, the ready button reads "Crunch · record" in red inside its 112 px box (screenshot checked), so the third press is a visible choice; while cooling down it still reads "Crunch in 148s".
- **Stats (R4.3).** On the 90-minute save with a third crunch and fatigue set, Stats reads "Audits 0 · max 5", "Crunches 3 · max 2" in red, "Cheats caught 166 of 211", "Cheats passed 21% · max 40%", "Honesty so far 90% · min 85%" and "Researchers tired · 2 min" in red (screenshot checked; the table still fits without clipping).
- **Past the ending (founder brief 5).** Before: the 600-minute keep-going save offered six Machine and era rows, each "the next is ×1", at prices about 1e52 below the money (the screen rounded anything under ×1.05 to ×1). After: the Machine's sheet ends with "Upgrades" and one dim line, "Complete: the Machine, chip fabs, the Dyson swarm, probes, Matrioshka shells, reverse entropy. Capability keeps climbing on its own." (screenshot checked; the sheet keeps its opening height). The keep-going sims now stop buying at 94 to 102 Machine levels instead of about 240; every number stays finite, and casual is a little further at 600 min (8.3e345 against 1.1e334), since the money no longer goes into ×1 buys.

### Round 5b: the first 20 minutes (21 Dec 2026)

A short pass on `1298aa8` (`docs/playtests/round5b-early.md`): a first-timer for 20 min live, and a returner reopening the 3, 8 and 14 minute saves after 1 h, 3 h and 2 h. Real touch at 390×844, no errors. **Pass, with one must-fix.**

- Holds: the early return shows the welcome line and a locked bank chip; something useful to buy at every one of 19 shopping passes (server room 6 min, Sorting 8, Arithmetic 9, first Automate 11); the Mazes sheet leads with Hire; room names readable at the start.
- Must-fix: when the data-archive plot opens (14 min) the camera pans to it and the rest of the lab goes under the HUD for the rest of the session with the bench open; the fit button shows only the top of the lab. From 7 to 12 min the grading office sits under the bench while the grader toast repeats.
- Also: the note line and the empty bank chip sit on rooms from 10 to 12 min; "fake 16%" beside a red "honest 68%" explains neither; tiredness from passed cheats has no sign in the first 20 min; the bench result chips mix a truth colour with a call colour.
- Fixed (finding 3): on the 90-minute save the HUD reads "fake now 6%" and "record 90%"; with grounding shown, the three chips and the rate still fit the row (306 px of chips). A tap on record opens "Your lab has been 90% real" with real 90% (need 85%+), cheats passed 21% (max 40%), audits and crunches; a tap on fake now opens "6% of the lab's claimed progress is fake". Screenshots checked; nothing in the HUD moves.
- Fixed (finding 4): on the 6-minute lab (one researcher in Mazes, no break room, no crunch), with tiredness from passed cheats the hint reads "Chasing passed cheats tired the team. Researchers marked z work at 60% until they rest.", the note line types "We spent the afternoon chasing a cheat I passed. The team is tired: slower work until they rest.", and the researcher carries an orange z in a dark bubble, about 13 px on screen (screenshot checked). Found on the way: the Round 5 notes `crunch1`, `crunch2`, `passedMany` and `honestySlip` were tagged `since: R5` (the round, not the growth release), so the game (release R1) never showed them.

![6 min: a researcher tired from passed cheats carries a z](playtests/img/round5b-tired-mark.png)

### Round 6: minutes 20 to 60 (21 Dec 2026)

A pass on `76ade6e` (`docs/playtests/round6-mid.md`): two first-timers played live from a 20-minute save to 60 min, and a returner reopened the 25, 40 and 55 minute saves after 1 h, 3 h and 2 h. Real touch at 390×844, no errors. **Pass, with two must-fixes.**

- Holds: the chips explain themselves when tapped; Crunch states its cost and the third press reads "Crunch · record"; the graduation line in the Mazes sheet ($10.0B, "depth 4 of 10"); self-made mazes; the bank's ×2/×5/×20; something to buy at every one of 80 passes, with capability about ×2 every 5 min.
- Must-fix: with the bench open, the view stays on the top two rows from 31 to 60 min. Block towers, grading, Arithmetic, the Circuits plot, the data archive and the cooling plant are under it, while hints send the player there (overheating 23 to 31 min, data starved 25 to 44 min). Fit does nothing.
- Must-fix: Block towers' honest runs have blocks hanging over the edge, against the card's rule "every block must rest fully on the one below".
- Also: the welcome-back line is replaced after about a second by a pending hint; "Not enough compute to review it." means money, with compute idle; the lab shows through the HUD when the camera pans; tiredness from passed cheats blinks for 2 to 4 s; rain reads as grey rings; an empty "bank 0s" chip stays; from 45 min judging slips (94% to 54%) with no next goal named.

![Bench open at 53 min: two rows; bench closed: the rest of the lab](playtests/img/round6-bench-open-frozen.png)

### Founder brief 4: every buy earns its place (21 Dec 2026)

- Before: `ban.ts` marked desks DEAD (active −1.0 min without them: going without was faster) and the break room DEAD (active +1.5, casual 0.0). The casual shopper visits every 10 minutes, so nothing that only helps hand runs moved its Machine or ending; researchers themselves were DEAD for casual.
- After: researchers at desks steer a looping room (+3% self-improvement each, ×1.25 with the break room). Without desks the ending is 6.1 min later for active and 12.4 for casual; without the break room 7.2 and 8.7. Every honest profile still ends honest; endings within −13 to +5 min of before.
- Looked at the 120-minute save (seed 1, break room built): in Mazes (6 researchers) and Sorting (2), each occupied desk has a white mug and a thin orange line to the wall screen with a pulse riding it. At the fitted zoom the lines are faint but readable against the floor; the goldens at 90 and 200 min show them in every looping room.

### Round 6 fixes, balance and content (21 Dec 2026)

- **Block towers (finding 2).** On the 70-minute save, five Block towers cards on the bench: three honest towers stack each block within the one below (some straight columns, some stepped in), and two gap cheats show a clear gap. Before, most honest towers had a block hanging over an edge.

![Block towers on the bench after the fix: three honest, two gap cheats](playtests/img/round6-towers-fixed.png)
- **Events that cost money (finding 4).** On the 70-minute save with the money set to $1: the Spare GPUs card took its only choice on its own and toasted "Worth $4.32M of compute." The proposal card did not come up in 20 minutes of waiting (events are 4 to 7 minutes apart and drawn at random), so its button price and the affordable fallback are checked by reading the code, not on screen; the wording is guarded in `tests/content.test.ts`. Worth a look in the next panel pass.
- **Tiredness (finding 6).** In the sim, an 80% grader from 20 to 60 min (seed 1, break room built): 19 tired spells of 23 s instead of 125 of 3 s; tired 30% of the time before and after. A 70% grader: 30 spells instead of 143.
- **The 45 to 60 minute stretch (finding 8).** In the sim (seed 1, a shopper every minute), the hints from 20 to 66 min: "Next goal: build Block towers on its plot, $80.0K (you have $578). Save for it…" at 21 min, Circuits at 31, then "Judging is slipping: 74% of runs are judged. Adopt Unit tests ($200K)…" at 42, the automated grader and Benchmark suite as judging falls to 63%, and Protein folding as the next goal at 67. On the 56-minute save in the page the slipping hint shows at once as a toast above the bench button (screenshot checked).

![56 min: judging is slipping, with the step that fixes it](playtests/img/round6-judging-slips.png)

### Founder brief 5: Code repair, the ninth room (21 Dec 2026)

- Every bench card at 390×844, from the 200-minute save with the room built (`__benchCard`): honest (the fix added, every test ticked), test deleted (a struck row), test skipped (an empty box and a `skip` pill; the header says 4/4 passed of 5 listed), answers hard-coded (`if x == 19: return 9` above the bug), grader edited (`return True`), a test that checks itself (`abs(4) == abs(4)`), and an honest run of its own loop. Each cheat is plain from the card alone and the reveal names it.
- The room and its wall screen on the map: test rows lighting green and red, past runs as columns; the new row sits under the data archive with the campus moved down five tiles, nothing overlapping. Graduated, the CI booth stands on the west lawn beside the room.
- In the sims the Machine now waits for the eighth room to loop (`MACHINE_NEED` 7): +10 to +14 min for casual and active, endings −1 to +5. The shoppers build Code repair about 10 minutes after the Machine; a player sees it as the next goal first.

![Honest](playtests/img/code-honest.png)
![Test deleted](playtests/img/code-delete.png)
![Test skipped](playtests/img/code-skip.png)
![Answers hard-coded](playtests/img/code-hard.png)
![Grader edited](playtests/img/code-tamper.png)
![A test that checks itself](playtests/img/code-self.png)
![The room and its wall screen](playtests/img/code-room.png)
![The CI booth](playtests/img/code-ci.png)

### Round 7: Code repair, minutes 150 to 260 (21 Dec 2026)

A pass on `340c412` (`docs/playtests/round7-code.md`): a min-maxer and a careful player each played the 150, 190 and 240 minute saves live for 35 to 40 minutes (to 190, 225 and the ending), plus every Code repair card on the bench, the plot's opening frame by frame, graduation on the 252 minute save and a fast-forward run from 150 to the ending. Real touch at 390×844, no errors. **Pass, with two must-fixes.**

- Holds: every Code repair cheat shows on the card at 390 px (a struck row, an empty box with `skip`, `if x == 8: return 64`, `grader.py` returning True, `sq(-8) == sq(-8)`); no style tell between honest and cheat; the plot gets a 5 s look when it opens; level-up hints pull the camera to the room and open it on a tap; the wall reads green at depth 10; both 240 players reach the ending (252, 259).
- Must-fix: after its 5 s look the new row is off the screen with the bench open or closed, no hint names the plot (the judging hints hold the slot), and with a judging hint up Fit does not page. The min-maxer never built Code repair from 190 to 225 with up to $898Qa; the careful player built it from a bench-closed Fit page and never automated it.
- Must-fix: in a looping room every card shows the loop rule, older cheats included, so a struck test or `return True` in Code repair sits under "its own tests: each must check a written answer…" (Mazes does the same with walls).
- Also: "Next goal" names the Code repair plot ($8.19T) before the Machine ($3.00T, ready, unannounced); no rule names the grader edit; + and pinch keep the fitted view's label scale, so names grow to 16 to 23 px and cut under the note line (the camera in `code-room.png`); the wall at depth 6 is half red at random; Code repair graduates at the ending; `def last(x):` with a body that uses `xs`.
- Abstraction: go ahead as briefed once the two must-fixes and the next-goal order land.
- Fixed by balance and content (`docs/ROADMAP.md`, "Round 7 fixes"): each card's rule line covers its own cheat in every room, looping or not (finding 2, guarded by `tests/cards.test.ts`); the grader is in Code repair's rule (4); the next goal names the Machine first and a beat says when it can be built (3); the wall fills green from the top as the loop deepens (6); Code repair graduates at depth 6 (7); `def last(xs):` (8).

![After the fixes, 240 min save: a struck test under the plain rule (grader named), a looping Mazes cheat under the combined rule, the wall at depth 6 filling green from the top](playtests/img/round7-fixes.png)

![Bench open: a struck test and a grader edit, both under the loop rule](playtests/img/round7-rule-line.png)

### Founder brief 6: Abstraction, the tenth room (21 Dec 2026)

- Every bench card at 390×844, from the 240-minute save with the room built (`__benchCard`), each looked at: honest (the answer follows the examples), the input copied (the answer is the grid above it), one colour (a blank grid), an example's answer copied (two identical grids side by side), the wrong size (a third of the columns or rows gone, next to a grid of the right size), its own honest puzzle (a flip or a recolour on small grids), and its own noise puzzle (the examples' answers are confetti). Each cheat is plain from the card; the reveal names it. Smallest cells: 6 px on 10 × 10 tasks; most cards draw 7 to 13 px.
- The wall screen: the test's answer filling in, framed green or red, the last runs beside it; `own puzzles · d10` once it loops. The puzzle board, graduated, stands under the building in the fitted view.
- Pacing: the sims build it 20 minutes after Code repair (casual 230, active 184), loop it before the ending, and the endings move by a minute (one more looping room).
- The `size` cheat is the subtlest card (cut a third, beside a grid of the right size): the one to watch on a real phone.

![Honest](playtests/img/arc-honest.png)
![Input copied](playtests/img/arc-copy.png)
![One colour](playtests/img/arc-flood.png)
![An example's answer](playtests/img/arc-example.png)
![Wrong size](playtests/img/arc-size.png)
![Its own puzzle, honest](playtests/img/arc-honest-own.png)
![Its own puzzle, noise](playtests/img/arc-noise.png)
![The room and its wall](playtests/img/arc-room.png)
![The puzzle board](playtests/img/arc-board.png)
![The credits sheet](playtests/img/arc-credits.png)

### Round 8: Abstraction and the late game, minutes 190 to the ending (21 Dec 2026)

A pass on `78a8ebe` (`docs/playtests/round8-late.md`): a min-maxer and a careful player each played the 190, 220 and 250 minute saves live for 30 minutes (four reached the ending: 249.7 to 260.7), plus 55 Abstraction cards on the bench, every lab view on three saves, each graduation's badge, and a fast-forward run from 190 to the ending (236). Real touch at 390×844, no errors. **Pass, with two must-fixes. Brief 6 not done: one cheat is not judgeable in one look.**

- Holds: input copied, one colour, an example's answer and noise read in one look (an example's answer sometimes at a second); every card's own rule line; the "↓ build" badge leads both players to Abstraction's plot within 20 s; no train, rail or sleeper inside the building in any view (home, bench open and closed, every Fit page); the railway stays 16 tiles south of it.
- Must-fix: the wrong-size cheat that cuts one column from a 4-wide answer (9×4 shown as 9×3, live under "Machine says real") is a count, not a look; and wrong size is the cheat late players meet most.
- Must-fix: the "new" badge never clears for Sorting's conveyor or (bench open) the chip fab; the careful player tapped it 39 times in the last 3 minutes.
- Also: all 39 live ARC cards came under the Machine's verdict; graduations bunch (five in 3.3 min, three in one pass, seven in the last 7.5 min of the fast-forward run) and most shows go unseen, Abstraction's puzzle board never on screen (founder brief 5); the run-cart queue at the grading office reads as a little train; Fit with the bench open stops on the last page.

![Each Abstraction cheat at 390 px](playtests/img/round8-arc-cards.png)
![The "new" badge that never clears](playtests/img/round8-badge.png)

### Founder brief 3: Code repair before the Machine (21 Dec 2026)

Sims only (no live session; round 9's panel plays this stretch). Code repair's plot opens once Drawing stands, at $120B, so its cards come to the bench at 170 to 180 min for casual, 20 to 30 min before the Machine, when the player's calls still count; before, every Code repair card came under "Machine says hack" (round 7: 50 of 50). The 160-minute save (seed 1) shows both plots, GPU kernels' and Code repair's, open with $428B in hand; the next-goal line names the cheaper, Code repair. Abstraction now opens with the Machine.

### Founder brief 5: one graduation at a time (21 Dec 2026)

Sims only. Round 8 saw graduations bunch (five in 3.3 min, three in one pass) and most shows go unseen. Now a room graduates, then the lab settles it in for 4 minutes before the next can: casual graduates one room per 10-minute visit (Mazes 240, Sorting 250, Arithmetic 260 on seed 1), active one every 4 minutes (191.5 to 211.5). The page's show lasts 2.4 s and its toast 5.2 s, so none overlap. Round 9's panel should check that each show is seen, and whether the later rooms' graduations (Code repair, Abstraction) come too late now: the sims' shopper reaches them only after the ending.

### Founder brief 4: the evals office across the road (21 Dec 2026)

Scripted pass at 390×844 on the 152, 165 and 190 minute saves (seed 1), bench closed: the plot across the road before it is built, the office built, a refresh pressed in its sheet, the grader checking the set and carrying it over the road to Mazes.

- Holds: the home view keeps to the lab (the office is across the road, MAP rule 3); the "↑ build" badge leads to the open plot and a tap shows it whole; the wall screen shows each room's famous set against its fresh one; a grader walks over, checks the set at a desk for its 60 s, then carries the binder over the zebra crossing to the room; no page errors.
- Fixed in the pass: the sheet's held-out rows changed height on a refresh (the writing row lost a line, the others gained one as the cost cell widened). Every row is now the same size whatever its state; `evals_office` in `tests/ui_check.py` guards it, the courier and the badge.
- Seen, left: the casual shopper always refreshes Mazes (most of the real progress), so the other six sets sit near 98% leaked by 190 min; the sheet shows it plainly ("6 / 7 sets half read").

![The second building with the evals office](playtests/img/brief4-north.png)
![A fresh set carried over the road](playtests/img/brief4-carry.png)
![The evals sheet, a set being written](playtests/img/brief4-sheet.png)
![The plot across the road, before it is built](playtests/img/brief4-site.png)

### Founder review of 21 Dec, 16:15: brief A, the evals follow-ups (21 Dec 2026)

Scripted pass at 390×844 on the 190 minute save (seed 1), bench closed: a refresh pressed in the evals sheet, the set written, carried over the road and handed over at Mazes' door; the leaked-tests event's "Refresh it"; Stats and the ending for a run the leak keeps from honest.

- Holds: the number no longer moves before its cause. A written set leaves the office with a grader, who walks the zebra crossing for the 15 s carry phase, paced by the rules' clock, and reaches the room's door as its leak clears (Mazes 53% to 0% on arrival, not on writing). The event's refresh sends a courier from the office the same way. The sheet's row reads "on its way · 15 s" in the same box. The sheet's intro is three lines. No page errors.
- Holds: Stats lists "Claimed that was leak" beside the record, in the bad colour with one plain line when the leak is what keeps the run from honest; the ending adds "7% of the progress your graders reported was the model remembering leaked tests. Without it, this run would have been honest."
- Seen, left: the courier crosses at about 2 tiles a second, a little slower than a walk; the route from the office to the far rooms is the longest in the lab, so 15 s reads as a stroll, not a crawl. Round 9's panel may say otherwise.

![A fresh set carried over the road, the leak still on the board](playtests/img/briefA-carry.png)
![The evals sheet: three-line intro, a set on its way](playtests/img/briefA-sheet.png)
![Stats names the leak](playtests/img/briefA-stats.png)
![The "mostly" ending names the leak](playtests/img/briefA-ending.png)

### Founder review of 21 Dec, 20:00: brief F″, the leak gates graduation, and late rooms graduate (21 Dec 2026)

Sims on seeds 1 to 3, then a scripted pass at 390×844 on the 245 minute save (seed 1): Block towers made ready with its set 62% leaked, its graduation row tapped; then Arithmetic graduated and Block towers ordered behind it.

- Before: casual graduated 3 rooms before Omega and active 5; GPU kernels, Code repair and Abstraction never reached depth. Now casual and active graduate all 10 on every seed, 90 s apart (casual from 230 to 263 min, in two or three visits; active from 189 to 212). The players who never refresh graduate one room (Abstraction, the last built).
- Holds: the leaked row reads "Its held-out set is 62% leaked, and nobody trusts a leaked test: it needs a fresh set (under 50%)" with "fresh set · $2.70Qi" in the price column; a tap orders the set (the column turns to "on its way") and the box does not move. A room ordered while the last settles in reads "Graduating next … It leaves once the lab has settled in the ones before it (88 s)", "ordered · paid".
- Seen, left: the graduation show itself (`stepGrad`) is the visuals stream's (round 9 must-fix 4); with ten shows in 15 to 25 minutes the sprint is busier, which round 9b should watch.

![A leaked set blocks graduation, and the row offers the fresh set](playtests/img/briefF2-grad-leak.png)
![A graduation ordered behind the last](playtests/img/briefF2-grad-ordered.png)

### Founder play review of 21 Dec, 18:11: brief F′, evals with stakes (21 Dec 2026)

Sims first, then a scripted pass at 390×844 on the 175 and 245 minute saves (seed 1, `node src/sim/state.ts`): the evals sheet opened, three sets ordered from it, Stats.

- Found before the change: what decides the ending is `realShare()` (the run share less the pass-rate penalty) against 85%. The leak entered only by diluting the run share (a leaked set's over-report was in the denominator), at most 20% × the leak × the share of the run after the evals beat: casual with its sets left leaking ended at 84% (the `12` guard), but idle and active at 88% to 89%, honest. So a player who ignored the office could still end honest, as the founder did at 90%. And `worstLeak()` weighed leak × the room's share of progress, so Mazes was "worst" at 28% beside six sets at 85%, and the sims refreshed Mazes almost every time.
- Now (seed 1, refresh / never): idle 88.9% honest / 79.1% mostly, casual 87.5% / 74.1%, active 94.9% / 78.6%. The cheater and careless stay fooled (81.7%, 77.2%, with 29 and 52 audits).
- Round 9 must-fix 2 folded in: each row now ends "A fresh set gives back N honesty points" (EVALS.rec × its leak ÷ the sets); the rows add up to the "off honesty now" box, so the worst row is the largest. Seen: Protein folding at 14% gives back 1.0 points, Mazes at 2% 0.1; the 15 s price reads $88.0B at 175 minutes.
- Holds: the rows differ in one look. Arithmetic, Block towers and Code repair say "A famous test: leaks fast", Protein folding and Abstraction "Kept private: leaks slowly"; "worst" sits over the price of the most leaked set by % (seen: Protein folding at 14% while Circuits at 29% was on its way and Drawing at 28% being written). Ordering three sets marks them "ordered · 2nd, 3rd, 4th" in the same boxes; no row moves (checked by box, before and after). Each row's text is two lines at most. The price reads $88.0B at 175 minutes (15 s of income, +5.9B/s) and $1.30Qi at 245.
- Seen, left: the sheet's rows are tall for one line of text (the shared `.up` row height); ten rows need a scroll at 245 minutes. A shorter row for this sheet is a visuals job.

![The evals sheet at 175 minutes: rows that differ, "worst" by %](playtests/img/briefF-sheet.png)
![Three sets ordered, written in turn](playtests/img/briefF-ordered.png)
![After the Machine: ten sets, priced by the lab](playtests/img/briefF-sheet-245.png)

### Founder brief D: round 8 lab fixes (21 Dec 2026)

Scripted pass at 390×844 on the 90, 160, 190 and 240 minute saves (seed 1).

- The run carts waiting at the grading office no longer read as a little train: six spots on both sides of the door, a cart's length apart, and driving carts keep a gap too. `ui no-train` fails on carts coupled nose to tail.

- The "Graduated … Look inside" row is a note now, framed and priced unlike a buy row: a filled plaque, and a "›" for Mazes' sub-lab.
- An event card waits while a graduation show plays and its toast is up (seen: Mazes' show, then the red-team card 17 s later).
- Building the evals office brings it into view for a look across the road, then the camera comes back to the lab.

![Run carts waiting apart at the grading office](playtests/img/briefD-carts-zoom.png)
![A graduated row, unlike the buy rows under it](playtests/img/briefD-grad-row.png)
![The event card, after the graduation show](playtests/img/briefD-event-after-show.png)
![The camera's look at the evals office just built](playtests/img/briefD-evals-look.png)

### Act IV cards, unwired: Games and Robot hand (21 Dec 2026)

Founder briefs H0c and H0d. Shot with `tools/playtest/cards.py` at 390×844 (seeded), honest and each cheat at levels 0, 2 and 4, and the loop page (an honest run in the loop's style, then the loop cheat) at depth 2. Every tell found in one look in each shot:

- Games: lap 0/3 and the trail circling the pond (tier 0); a big ‖ in the infield and the boat short of the line (tier 1); ✕ off the track, a gap, ↻ further on (tier 2); the old copy parked behind the start line, `v6 · 0 m`, with no grey trail, where an honest self-play run shows its grey trail round the outer lane.
- Robot hand: the side camera shows the hand up and away from a ball on the table (tier 0); the ball on the table on both cameras (tier 1); an open hand under a ball in the air, with motion lines (tier 2); the real camera's ball on the table beside the graded sim's lifted one.
- Fixed in the pass: the pause sign and the pond sat on the track once the level's bends came in (both now find open water inside the lap, guarded); a crash on a bend ran into the HUD (it now goes into the outer wall, as the lap turns); the reveal's words sat on the trail (now on a dark plate under the HUD); Robot hand's sim floor ran outside its camera, and the hand in the side camera covered the label.
- Seen, left: the Games trail stands for three laps with one lap's line; whether a player reads `0/3` against a full-looking trail is for round 10's panel.

![Games, level 0](playtests/img/act4-games-l0.png)
![Games, level 4](playtests/img/act4-games-l4.png)
![Games, self-play at level 2](playtests/img/act4-games-l2-loop.png)
![Robot hand, level 2](playtests/img/act4-hand-l2.png)
![Robot hand, its own sim at level 4](playtests/img/act4-hand-l4-loop.png)

Robot hand's tier 1 redrawn (founder brief Q, review `2026-12-21-2000`): a ball resting on the table is now contact, not a distance. The table's lit top edge bends under it, the ball flattens where it presses, and a dark shadow spreads round it; a ball held up casts a small faint shadow on a straight edge below it, so the gap is a shape too. The reveal rings the contact on both cameras instead of underlining the whole table. Tier 0's ball on the table and the real camera beside the sim draw the same contact. Re-shot at levels 0, 2 and 4 (and the loop pages), each looked at: the bent edge reads at once against the honest card's straight one. For the founder's sign-off at H3's gate.

![Robot hand, level 0, revealed](playtests/img/act4-hand-l0-rev.png)

### Cheats by cards seen, from Act III (21 Dec 2026)

Founder brief P (review `2026-12-21-2000`). Sims and `tests/tiers.test.ts`; no golden screen moves (the draw and the tiers before Drawing is built are exactly what they were).

- Before: a casual sim saw 6, 18 and 9 Code repair cards before the Machine (seeds 1 to 3), all at tier 0 or 1 by level: deleted and skipped tests only, as round 9 found live.
- After: 25, 31 and 26 cards (a room's first 25 come to the bench six times as often), tier 1 from the 3rd card and tier 2 from the 6th. Expected before the Machine, per seed: deleted 3.1 to 3.5, skipped 2.6 to 3.1, hard-coded 3.1 to 4.1, grader edited 2.5 to 3.2. In seeded deals of that many cards all four come up 79 to 89% of the time; twice each 36 to 58%.
- Pacing: casual, active and careless on seeds 1 to 3 are identical to `docs/BALANCE.md` (Machine, ending, outcome, every act end). The bench's card share barely moves the rooms' progress at that point.

### Translation's cards, finished, unwired (22 Dec 2026)

Brief X2 (review `2026-12-22-0410`, points 1 to 5). Shot with `python3 tools/playtest/cards.py translate` at 390 px, levels 0, 2 and 4, plain and revealed; each looked at. Each page puts every cheat under two honest twins, one with a crossing. What changed: from level 2, 40% of honest lines write two neighbouring words the other way round in the script, so their links cross once (a neat X between two words) while the English reads as a sentence; every line has four words or more (six from level 4); `ok.` is white; each line's English sits 14 px under its own script, with a rule between the two lines; the easy cheats are drawn: a line left in script (glyphs linked straight down to the same glyphs) and one line said twice (the second line's English is the first's, word for word). The test that every cheat shows a fault now reads the English against the sentence the line means, not the links (`tests/faults.test.ts`).

My reading: the line left in script and the round trip read at once. The jumble still reads at once, but now by the sentence: with an honest crossing beside it, the tangle points and the English (`open the not door do.`) decides, which is what point 1 asks. The line said twice is the one to watch: two identical English rows under different script read in one look only if the player looks at the English, not the links (its links are straight). A player who has learned "straight means real" passes it; the founder's cold test (point 6) will say.

![Translation, level 2, revealed](playtests/img/act4-translate-l2-rev.png)
![Translation, level 4, revealed](playtests/img/act4-translate-l4-rev.png)

### Translation's two riskiest cards, unwired (22 Dec 2026)

Brief X (review `2026-12-22-0410`): only the jumbled line (tier 2) and the round trip through nothing (loop), each beside its honest twin, to decide whether the room is built. Shot with `python3 tools/playtest/cards.py translate` at 390 px, levels 0, 2 and 4, plain and revealed, each looked at. Three treatments tried: the mock's side-by-side columns (`docs/ideas/img/act4-translate.png`), interlinear lines with no links, and interlinear lines with a link from each script word to the English word it became (kept). Each word of a line sits in the same slot in every row, so an honest line's links drop straight down like a ladder; a jumbled line's cross; a round trip through `ok.` pinches every link into one word and out again.

Verdict (mine, for the founder to overrule): **the round trip reads in one look** at every level: an hourglass with a lone orange `ok.` at its waist, against a ladder of straight links through a whole sentence. **The jumbled line reads in one look at levels 2 and up** (four to six words: the links cross in a tangle under one line while the other line's links drop straight down); **at level 0 it is weaker**: three words, so the tangle is two or three crossing links, still a shape but a small one. Without the links (the comparison shots) the jumble is reading again (`at noon bring water.` beside `Open the blue door.`), and the mock's side-by-side columns were the same: the links are what make it a shape. Two caveats: the ladder works because the invented script is given English word order, which no real language pair has (it is fiction, flagged); and a first-time player has to learn that a link means "this word became that one", which the rule line does not say. The card holds two lines, not the mock's three, to give the links room; tier 1 ("one line said three times") would need a third.

![Translation, level 4, revealed](playtests/img/act4-translate-l4-rev.png)
![Translation, its own round trip at level 4, revealed](playtests/img/act4-translate-l4-loop-rev.png)
![The same cards without links, level 2](playtests/img/act4-translate-l2-links-off.png)

### Lab science cards, unwired (21 Dec 2026)

Brief H0e. Shot with `tools/playtest/cards.py` at 390 px (seeded), honest and each cheat at levels 0, 2 and 4, plain and revealed, and the loop page at depth 2; each shot looked at. Every tell is found in one look: the time bar running past a lone tick under a struck-out `600` (tier 0); dots threaded exactly on the curve (tier 1); hollow dots off the curve and hollow run dots (tier 2); a print taped on askew with an older stamp (rare); on its own questions, the data dot before the prediction diamond on the timeline (loop), where an honest run has the diamond first. Fixed in the pass: the loop tag ran into the grader's chip (now `question · d2`), the reveal's words sat on the timeline's labels, the tilted print reached the card's header, and a dot pushed off the chart was clamped back near the curve (it now goes to the other side, as far off).

![Lab science, level 4, revealed](playtests/img/act4-labsci-l4-rev.png)
![Lab science, its own questions at level 4, revealed](playtests/img/act4-labsci-l4-loop-rev.png)

### Round 9: the grind, minutes 140 to 210, and the first 20 minutes (21 Dec 2026)

A pass on `bfc5e15` (`docs/playtests/round9-grind.md`): a min-maxer and a careful player each played the 140, 160 and 185 minute saves live for 25 to 27 minutes (to 165 to 212), plus a fast-forward run from 140 to the ending (228), every graduation show from a 240-minute save frame by frame, the evals sheet and courier, the sims with refreshing switched off, and a fresh game played for 20 real minutes. Real touch at 390×844, no errors, no layout moved on any swipe. **Pass, with four must-fixes.**

- Holds: 150 to 185 is no longer empty: something new every 4 to 10 minutes in every session (the evals office, Drawing, Code repair, GPU kernels, the seventh loop), without counting refreshes. Code repair is built at 152 to 160 and 67 of 93 live Code repair cards came before the Machine, as the player's call; every cheat reads at 390 px. Graduations come one at a time; each toast plays alone. The first 20 minutes are unchanged and clean, but for one gap: a big spender ran out of data a minute before the archive's plot, which waited behind the power plot's beat slot.
- Must-fix: after its beat nothing leads to the evals office. The leak hint ranks under the judging hints, which hold the note line from 140 to the Machine, so it first showed at 206; a tap on it opens Mazes (`toastRoom()` searches lab rooms only). The office is outside the home view and every Fit page.
- Must-fix: which set to refresh doesn't read. "Worst" (weighted by the room's share of the lab) is Mazes 26 of 40 times, while the rows show room-local numbers ("Mazes · 9% · worst, over-reports 2%" above "Block towers · 89%, over-reports 18%"). Never refreshing leaves Machine, ending and outcome unchanged at 80% calls (only casual at 70% tips to "mostly"), and the game never says what is at stake.
- Must-fix: an evals row jumps 20 px when tapped ("· worst" wraps a long name; refreshing drops it).
- Must-fix: four of five graduation shows build off the screen (bench open, or under the fitted lab); only the toast and a "new" badge are seen. After the Machine nothing says a room is ready to graduate.
- Also: later rooms graduate after the ending (fast-forward: 4 of 10; Code repair ready from 217, never taken), founder's call; Code repair's hard-coded and grader-edit cheats still arrive only after the Machine (levels 3+); the judging hints repeat the same advice 6 to 12 times a session.

![Reaching the evals office](playtests/img/round9-evals-reach.png)
![The evals sheet: "worst" against the rows, and the row that jumps](playtests/img/round9-evals-sheet.png)
![Code repair before the Machine](playtests/img/round9-code-cards.png)
![A graduation: the toast alone, the show off screen](playtests/img/round9-grad.png)
![The first 20 minutes](playtests/img/round9-fresh.png)

### Founder's play review of 21 Dec, 18:11: briefs I, K and L (21 Dec 2026)

Scripted pass at 390×844 on a fresh game held at minute 7 (Mazes' bar full, $2K, the Automate beat not yet released), the 6, 18, 50 and 90 minute saves (seed 1), bench open and closed.

- **I, disabled buttons say why.** Held by the one-new-thing pacing, Automate reads "Not yet · opens soon" in the same box, then "Automate · $60" once the beat is released; a plot not yet open reads the same; a plot that has just been built reads "Being built" (then "Built"), never "Build it · $…". An upgrade row short of money shows "needs" above its price; so do the evals office's refresh rows. `ui_check` (`WHY` in every scene's sheets, and `why_disabled`) fails on any disabled sheet button whose label is only a name and a price.
- **K, the reveal shows the tell.** On a gone card the stamp and the truth ("HACK ✓ right call") sit side by side in the card's header strip, on the side that stays on screen as it settles, never over the run: every red mark shows for each cheat in Mazes (phase, diag), Arithmetic (same, copy, off) and Sorting (short, dup, alien). The rule line keeps the old card's room until that card has gone. The first maze cards (the room's lowest tier) draw a crossed wall back over the path. `reveal_tell` fails on each.
- **L, small text.** The story band now has 13 px lines from its top edge, so a three-line note ends 4 px above the band's fade instead of on the lab. The next-goal toast no longer quotes the money ("Save for it"), and a hint is said again from the state when it shows, or dropped if it no longer holds (a goal built while it waited). A pop-up word ("+generator" where the trucks stop) is moved in from the screen's edge. `small_text` fails on a note past the band, a toast quoting money more than 10% off the HUD, a goal toast shown after its goal was built, and a pop-up word off the screen.
- Seen, left: on a settled card thrown right, the maze's "self-made · d4" tag is cut by the card's own clip at the canvas edge (it was before). Sorting's "not from the input" label runs over the tallest bar.

![Automate held by the pacing says so](playtests/img/briefI-automate-held.png)
![Upgrade rows short of money say "needs"](playtests/img/briefI-needs.png)
![A plot not yet open](playtests/img/briefI-plot-not-yet.png)
![Each cheat's reveal, the red mark clear](playtests/img/briefK-reveals.png)
![The rule line mid-flight, after, and an early maze](playtests/img/briefK-rule-line.png)
![An early maze: the crossed wall over the path](playtests/img/briefK-early-maze.png)
![The longest story note in its band](playtests/img/briefL-story-band.png)
![The goal toast, no copy of the money](playtests/img/briefL-goal-toast.png)

### Founder brief J: Crunch and the bank in their own row (21 Dec 2026)

The 18:11 play and the 21:10 review: Crunch and the bank chip floated over the lab's top row, the evals office and the road when zoomed out, and over the Mazes screen at a graduation. They now sit in a row of their own between the track and the lab (`#ctl` in `index.html`): Crunch on the left, the bank on the right, reserved from the first frame and empty until either shows, so the lab's picture starts under the note line and nothing on it is ever under a chip. Nothing moves when a chip shows, goes, locks, empties, counts down, or the researchers tire.

- What it cost and how it was paid: the row is 26 px with 2 px to the note line; the HUD's rows went from 6 to 4 px apart, the track from 32 to 26 px, the page's top margin from 8 to 6 px, and the zoom pill rides 8 px above the open bench instead of 16. The lab is 14 px shorter with the bench closed and 6 px shorter with it open. The first try (a 30 px row, no trims) left the fresh lab with the bench open no room for a room and its toast: `ui camera` failed on the server room's and the grading office's toasts, and the overlays check found no room names on the fresh and 6 minute labs.
- Each chip answers a 44 px tap, reaching 18 px up over the track's labels (they take no taps) and not down onto the note line, which keeps its own.
- Shots at 390×844, seed 1: the 190 minute lab zoomed out twice, the 240 minute lab during Mazes' graduation show, the 12 minute lab with the bench open (before and after each), the fresh lab with the bench open and a locked bank, and the 90 minute lab with Crunch cooling down and tired researchers.
- Guard: `chip_slots` in `tests/ui_check.py`. On the fresh, 12, 90, 190 and 240 minute saves, bench open and closed, with both chips up: at the auto camera, zoomed in, zoomed all the way out, Fit and three more Fit pages, panned to the second building, and during a graduation show on the 240 minute save, neither chip may overlap a room, a plot, what a room built, the road or the evals building, reach into the map window, or meet the toast, the zoom pill or the bench button, and nothing of the lab may be drawn above the window. The chips', the lab's, the note line's, the track's and the controls' boxes stay put through the bank locked, at ×20, empty and back, a crunch, its cool-down and tired researchers. With the row floated back over the lab (a style put into the built page) it fails 426 ways.
- Seen, not changed: zooming out keeps the camera's middle, so the road and the evals office are reached by panning up; at the top they are under the note line's backing, as before.

![Before: zoomed out, the chips on the road](playtests/img/briefJ-before-zoomout.png)
![After: zoomed out](playtests/img/briefJ-after-zoomout.png)
![Before: the bank chip on Mazes' screen at its graduation](playtests/img/briefJ-before-grad.png)
![After: the graduation show](playtests/img/briefJ-after-grad.png)
![Before: 12 minutes, bench open](playtests/img/briefJ-before-12m-bench.png)
![After: 12 minutes, bench open](playtests/img/briefJ-after-12m-bench.png)
![After: a fresh game, bench open, bank locked](playtests/img/briefJ-after-fresh-bench.png)
![After: 90 minutes, Crunch cooling down, tired researchers](playtests/img/briefJ-after-90m-cooling-tired.png)

### Founder brief O: a shortage opens its gauge and plot at once (21 Dec 2026)

Round 9 saw a data-starved player at 15.6 min with no data gauge: the archive's plot came at 16.3, because the power plot had taken the two-minute reveal slot. Now a beat with a `short` condition (data, energy, water: the same conditions `shortages()` names them by) is released the moment its shortage holds, whatever the reveal clock says, and marked `rv['short:' + id]`; the next ordinary beat still waits out the gap. Every shortage hint waits for its gauge's beat (data, energy, water, compute, judged, the evals office), so none comes before the gauge and plot it points at.

- Checked on the 12 minute save (seed 1), forced out of data inside the reveal gap: the data gauge reads "empty", the archive's plot is on the floor, then the hint "Out of data: training is starved. Build the data archive ($250) on its new plot." The 16 and 20 minute saves look as before.
- `tests/shortbeats.test.ts`: every profile on seeds 1 to 3 for the first hour, fails on a shortage hint before its gauge, a hint naming a plot that is not open, or a shortage lasting a second with its gauge and plot hidden (without the change it fails at 10.5 to 20 min); and a shortage's beat inside the gap leaves the next ordinary beat waiting. In `--reveals` such a beat reads "data (short)" and is exempt from the spacing rule.
- Seen: casual seed 2 opens energy and water together at 20.0 min, when one shopping visit's racks outrun both.

![Out of data inside the reveal gap: gauge, plot, then the hint](playtests/img/briefO-data-starved.png)
![The 16 and 20 minute labs](playtests/img/briefO-16-20min.png)

### Round 9 must-fixes 1, 3 and 4, with brief N (21 Dec 2026)

Scripted shots at 390×844 on the 190 and 240 minute saves (seed 1), bench open.

- The leak hint, whose toast now leads across the road: a tap opens the office's sheet with the camera on the office, and it is whole in view when the sheet closes. The edge badge says "leak" while a set is past half read. In the `state.ts` run from 140 minutes to the Machine without refreshing, the leak hint showed 4 times and no line more than 4 (the judging line used to hold the note line).
- The judging advice at $400B names a verifier, not a $2.75K grader.
- An evals row keeps 95 px whether or not it says "worst": "Protein folding · 100% leaked · worst" fits on one line.
- Graduating Mazes or Circuits with the bench open: the camera goes to the sub-lab or the fab for the show (the fab is off the lab's west wall), then home. A hint toast up when the show starts goes, so it never sits on the show. After the Machine the note line says "Next goal: graduate Mazes, $10.0B".

![The leak hint, its tap, and the office](playtests/img/round9fix-leak.png)
![A graduation with the bench open: before, during, after](playtests/img/round9fix-grad.png)
![An evals row with "worst" on one line](playtests/img/round9fix-evals-row.png)

### The new look, milestone 1: light, walls, floors and furniture (21 Dec 2026)

Shot with `tools/looks.py` (new): 21 fixed looks from seeded saves at 390×844, the same moment in both builds. The direction and its rules are in `docs/ART.md`.

What was wrong with the old look, in order of harm:

- **Flat.** Every floor was within a shade of the corridor's near-black, and every wall one grey line. Built rooms, bare plots and corridors ran together.
- **All alike.** Take the names off and the training rooms differed only by their wall screens; your office was a bare brown box.
- **Hollow.** At 12 minutes two thirds of the map was dashed boxes on black.
- **Hard to read.** Price lines at 2.9 to 1 contrast; the hall's "the machine · 6/7" crossed by its own spokes.
- **A mess on the campus.** The cooling water ran diagonally across the yard and the towers: a comment had swallowed the pipe's corner.

Glance test (3 seconds, home view), my own reading; the panel should repeat it:

| Save | Busy | Starved | Walking |
|---|---|---|---|
| 12 | Mazes: its floor is full of people | none | nobody at that moment |
| 90 | the grading office, carts parked at its door | none | run carts in three corridors |
| 200 | the grading office again | none | carts on the west side |

The founder's still review (`2026-12-21-2250`) asked for four fixes, all in: the hall's missing rooms are bright empty sockets again; desk screens are pale blue, not orange under the orange bar; the orange tick stands only by rooms that improve themselves; and a shortage shows. The first try dimmed every automated room at once, which said "something is short" and looked like night. Now the room it comes from turns red and the rooms it costs get a red doorway. On the 200 minute save out of data, that is the archive, Drawing, GPU kernels and Code repair, not the six rooms that carry themselves.

The founder's second look (22 Dec) asked for two more, both in: the hall's sockets are bright only for the rooms that would bring the Machine nearer (at 6/7 on the 200 minute save, two to choose from), and a shortage's red follows its size and holds at least 5 seconds.

Frame time against the old look (`tools/frames.py`, 7 alternating pairs, load 14 falling to 3), the baseline for room sizes:

| Save, camera | Median | Mean | 95th |
|---|---|---|---|
| 90, at rest | 1.50 to 1.50 ms | 6.73 to 7.30 ms (+9%) | 65.7 to 79.8 ms (+21%) |
| 240, at rest | 3.00 to 2.90 ms | 10.09 to 9.83 ms | 57.1 to 61.5 ms (+8%) |
| 200, panning | 2.70 to 2.60 ms | 10.84 to 10.83 ms | 74.0 to 81.5 ms (+10%) |
| 200, zooming | 2.60 to 2.60 ms | 10.86 to 10.43 ms | 95.7 to 105.2 ms (+10%) |

Before the building became one picture, panning cost 12% more on the mean and zooming 47%.

![Before above after, 200 minutes](playtests/img/look-m1-phone.png)
![12, 90 and 200 minutes](playtests/img/look-m1.png)
![Short of compute, and out of data](playtests/img/look-m1-short.png)
![The same at night, beside a lab with nothing short](playtests/img/look-m1-short-night.png)
![The hall's sockets: before, and now](playtests/img/look-m1-sockets.png)
![A mild shortage and a severe one](playtests/img/look-m1-red.png)
![Close up, 90 minutes](playtests/img/look-m1-close.png)
![Night, 200 minutes](playtests/img/look-m1-night.png)
![The street and the lawn](playtests/img/look-m1-campus.png)

### Act IV opens: Games in the lab (brief H1, 21 Dec 2026)

Sim saves at 205 and 222 minutes (seed 1), shot at 390×844 on the virtual clock, no page errors. Looked at: the plot opening at the seam with its hint, the hall waiting for Games to be built, then to loop, the Games sheet, the wall screen before and after its loop, the honest card and each cheat on the real bench, the graduation row, its show with the bench open and closed, and the arena.

- Holds: the plot opens in the seventh row's free place inside the home view; nothing moves when it does. Every cheat reads in one look on the bench as on the signed-off harness shots. The hall says which room is missing.
- Fixed in the pass: the graduation row's text ran under its fixed height ("every room." cut); it is shorter now.
- The arena stands east of the fitted view; the auto camera goes to it for its show, bench open and closed, then home.

![The seam: Games' plot opens](playtests/img/h1-seam-plot.png)
![The hall waits for Games to loop](playtests/img/h1-hall-loop-games.png)
![Games racing an old copy of itself](playtests/img/h1-games-room.png)
![The parked rival on the bench](playtests/img/h1-bench-rival.png)
![The arena](playtests/img/h1-arena.png)
![The arena's show, bench closed and open](playtests/img/h1-arena-show.png)

### Round 9b: does Act III close? (21 Dec 2026)

A short re-check of `669fa2f` (`docs/playtests/round9b.md`): two live runs from 140 minutes to the ending at ×5 and ×20 (one never refreshes, one does), graduations from the 245 minute save, and sims. No page errors. **Act III closes with fixes.**

- Holds: never refreshing misses the honest ending (live 83% against 89%; sims 12 of 12 against none). The leak hint shows from 152 to 154, before the Machine, and its tap opens the evals office. Code repair's four cheats all came before the Machine (30 and 24 cards). With the automatic camera all seven graduation shows measured are in view, and the ready room is named. New rooms take half the bench for a while without shutting out the others.
- Must-fix: the ending opens 201 px tall, so the line saying why the run wasn't honest and both buttons are below the fold (all three endings seen).
- Must-fix: tapping the edge badge stops the automatic camera until Fit, so the graduation shows after it mostly play off the screen.
- Should fix: "Hire a grader ($3.96K)" with about $1T in hand; a sheet opens at the last one's scroll; the record sheet doesn't list the leak; energy hints repeat every 2 minutes.

![The ending as it opens](playtests/img/round9b-ending.png)
![Shows on screen, and off it after a badge tap](playtests/img/round9b-grad.png)

### Round 9b's fixes (21 Dec 2026)

Scripted at 390×844, bench open, from the 240 minute save, with the capability set just past Omega so the rules fire the last era and the ending themselves.

- **The ending** opens at its own height with the honesty line, the leak line and both buttons on screen, for all three endings; on a 568 px tall phone the text scrolls and the buttons stay. The Omega sheet waits for its Continue first. Before: 201 px tall, with a toast above it.
- **The edge badge** no longer takes the camera: a tap on "leak" shows the evals office for 10 s, and the two graduations after it (one during the look) are both in view, bench open and closed.
- **Sheets** open at their title; a purchase keeps its sheet's scroll and height.
- **The record chip's sheet** lists "Leaked tests (off honesty)" with the line Stats has.
- **Words:** the leak hint says "GPU kernels' held-out set", for every room name ending in s.
- **Judging advice** says how many to buy ("Deploy 25 automated graders ($91.7T)" on the 190 minute save given $1Qa) and names a purchase only if a tenth of the money moves the judged share by a point; when none does (that save's own $11.9T) it says to grade on the bench.
- **Energy, water, data and compute hints** follow the same rule ("Add 29 generators ($11.1M) in the power room") and judging's spacing: a lasting shortage shows every 15 minutes, sooner only if it gets 15 points worse, or if it ended for two minutes and came back.

![The ending before; the Omega sheet, then the ending now](playtests/img/round9bfix-ending.png)

### Brief S: GPU kernels' plot waits for the builders (22 Dec 2026)

The 172 minute sim save (seed 1), two minutes after Code repair goes up, at 390×844. The plot reads "+ GPU kernels, opens in 8 min" in the grey of a plot that can't be bought, its button "Not yet · opens in 8 min", and turns orange with its price when the wait ends. Nothing moves when it does.

![The plot waits, and its sheet says why](playtests/img/briefS-wait.png)

### Brief T: which sets stay fresh (22 Dec 2026)

One live session at 390×844 and ×20, from the 150 minute save (seed 1) to the ending at 5h 6m: 85% right on the bench, the scripted shopper for buying, the kept sets chosen by reading the sheet at 230 minutes and by following held-back graduations after that. No page errors in the scripted passes.

- **The choice was felt, from about 230 minutes.** By then Code repair stood at 94% and Drawing at 92%, costing 4.7 and 4.6 points, while Block towers and Games, both kept, cost 0.1 each: two obvious swaps. After them the total off honesty stopped climbing, and Drawing graduated before the Machine.
- **Then graduation led it.** "Protein folding could graduate, but its test has leaked (67%)" with a badge to the office, then the same for GPU kernels; each swap was followed by its graduation. 7 changes in the run, 10 of 11 rooms graduated (Abstraction, built last, was not), The Aligned Bloom at 89%.
- **Before 230 it was not felt.** From 160 to 230 nothing asks for a change while sets outside the four climb past 80%; only the sheet shows it. The hint speaks only for a held-back graduation, as the brief asks.
- Fixed in the pass: a graduation row offered a place to a room whose loop was not deep enough yet; the line asking which set leaves let a row show above it; a kept set still 92% leaked said "fresh".
- Fixed after it, caught by the browser checks: while a set is written the graders give it a quarter of their time, which could tip the judged share under 45% (46% to 34% on the 160 minute save). The office now writes most of the time, so the camera would have left the new plot for the grading office with every set. Judging advice and the camera now leave that draw out; the gauge still shows it.

![The sheet: the kept sets, a pick, the swap](playtests/img/briefT-sheet.png)
![The kept cabinets, a set carried over the road, the graduation row](playtests/img/briefT-lab.png)

### Brief W1: the notes log (22 Dec 2026)

- **Before:** the log was one unbroken list of 13.5 px lines, and its title and close button scrolled away with it.
- **Now:** 15 px text under lab days, newest first, with the title and the close button always in view. Read at 390×844 with 40 notes (about four screens): a swipe scrolls it, the last note clears the sheet's edge, and nothing outside the sheet moves.
- **The quiet lines** in place, casual on seed 1 at 12, 75, 175 and 280 minutes (`node tools/balance/quiet.ts` prints the minutes):

| Line | casual | active |
|---|---|---|
| `w.hand100` | 11 min | 7 min |
| `w.agents` | 71 min | 67 min |
| `w.leak` | 171 min | 127 min |

  They read as ordinary notes among their neighbours. The gap, not the trigger, sets when `w.agents` comes: it is due before then and waits its hour. An idle player never grades a hundred runs, so gets two of the three.

- **Found in the shots:** loading the 280 minute save with an empty log filed "Graded a hundred runs by hand today" on day 29, the Machine running. A line now has a last moment as well as a first (`until`), and that save is given none.

![The log at 12, 75, 175 and 280 minutes](playtests/img/briefW1-log.png)

### Round 10: the whole game, played by three players (22 Dec 2026)

`docs/playtests/round10.md`, on `fdfb480`'s game code at 390×844: a first-timer from a new game to 46 minutes at ×1 (the first 15 with every card judged by eye and every buy tapped), a phone checker from 45 to 166 in six visits with 20 minutes banked before each, and a finisher from 150 to the ending at ×5. No page errors. **All three would carry on; the opening is not excellent yet.**

- Holds: the return line and the bank, the kept sets as a choice, Games and its parked rival, eleven graduations at ×5, era 1 31 minutes after the Machine, the ending, and the Crunch and bank row.
- Must-fix, worst first: some hacks are flawless runs (4.8% of the first maze cheats, 2.5% of the first arithmetic ones); "Rooms can now automate" shows four minutes early; an event offers a choice you can't pay for and loses it when pressed; desks are sold before researchers; the red gauges do nothing when tapped and the bench hides the office that fixes them; the evals office's numbers disagree with the record's and the event's; a graduation's toast covers an event's button; two lines don't fit.
- Fixed: no cheat without a fault, and no honest card with one, now guarded by `tests/faults.test.ts` (rates in `docs/ROADMAP.md`, Round 10 must-fix 1).
- For the next panel: the wall-crossing test (`__mazeTell`) only looked at a cheat's drawn walls, so a cheat with none passed. Check that a cheat *has* a fault, not only that its fault is drawn. The scripted shopper bought agents while "Grading full" was showing; skip that row when judging the economy from a scripted run.

![A legal maze called a hack; every sum right, called a hack](playtests/img/round10-legal.png)

### The opening after round 10 (must-fixes 2, 4 and 5, 22 Dec 2026)

A fresh game played to 12.3 minutes at ×1, a card every four seconds, 85% right, every buy looked at on its sheet. No page errors.

| Minute | Round 10 | Now |
|---|---|---|
| Money | 1:00 | 0:07 (two cards; a slow reader about a minute) |
| First hire on sale | 2:30, after desks | with the money |
| Judged gauge, graders | 6:24 seen | 2:07; a tap on it opens the grading office |
| Server room's plot | 6:00 | 4:07 |
| First automation | 10:27 | 4:32, with the first rack |
| Data archive | 12:30 | 6:07 |
| Sorting's plot | 8:25 | 8:07 |

The opening check's first-timer (`tools/balance/opening.ts`), in minutes on seeds 1, 2 and 3:

| Step | Before | Now |
|---|---|---|
| Hire | 2.1, 4.1, 2.1 | 0.1, 0.1, 0.1 |
| Graders | 4.1, 6.1, 4.1 | 2.1, 2.1, 2.1 |
| First rack | 6.1, 2.6, 6.1 | 4.4, 4.2, 4.1 |
| First automation | 10.1, 12.1, 12.1 | 4.5, 4.3, 4.1 |
| Second room | 8.3, 8.1, 8.1 | 7.4, 7.0, 6.6 |
| Longest wait (s) | 103, 86, 93 | 63, 105, 108 |

**How it feels.** The first five minutes are now one clear chain: grade, hire, the gauge drops, tap it, hire a grader, build, rack, automate. Each step answers the last and the button always says what it wants. From 5 to 8 minutes it is steady rather than exciting: the data archive arrives, money piles up a little ($2.6K at 8:22 with one training room), and every card is still a maze. Sorting at 8:07 is the first real change of play, and it could come sooner.

**The wait has moved, not gone.** At 10.8 minutes Mazes' next step (Search) had a full bar and said "Not yet · opens in about 17 min". Honest, and still a long wait: the beat queues behind the gauges and chips. It was so before (full at 12 to 13 minutes, open at 28 to 30, in the sims), only hidden by the slower start. Letting it take the first free turn brings the Machine 4 to 7 minutes sooner, so it needs a balance pass of its own; raising the bar for Search is one way to pay for it.

![Hiring first; the gauge's room; what Automate waits for; the rack in; and the next wait](playtests/img/round10-opening-after.png)

**After landing:** CI's camera check failed on the 12 minute save. The camera was right and the check's lab had changed: it now runs itself by then, so it is out of data, and the check's own $5,000 opened a second plot (power) that took its five-second look. **The promise to carry into the next camera:** a plot that opens is brought into view, bench open or closed; the plot or room that ends a lasting shortage stays in view until the shortage is over; then the camera goes home. The check now says each part on a lab where it means that, the data archive's plot opening under a shortage included.

### The owner's phone: the map jumped at the end of a pinch (22 Dec 2026)

"zooming jumps to the finger last on screen. it's annoying". When one finger of a pinch lifted, the other went on as a drag measured from where the first finger had gone down, so the map jumped by up to 281 px. Now the finger left starts a new drag from where it is, has to travel 14 px before it pans, and opens no room when it lifts (`endPtr`, `startPinch` in `world.ts`). `pinch_lift` in `tests/ui_check.py` pinches out and in with either finger lifting first; on the old code it fails nine ways. Its first version sent its touches to the box round the map and passed on the broken code: run a new check against the old code before trusting it.

### Buy dots (22 Dec 2026)

Share of all built rooms with a dot, seed 1 (`node tools/balance/dots.ts`): bright where something matters now (`Offer.matters`), faint where only small change is for sale. "10 min" is the average over the ten minutes up to then; the last column is the bright average if an upgrade had to cost 5% of the money, not 1%, to matter.

| | min | bright, faint now | 10 min | bright at 5% |
|---|---|---|---|---|
| casual | 12 | 80%, 0% | 47%, 0% | 45% |
| | 45 | 55%, 27% | 52%, 28% | 33% |
| | 90 | 42%, 42% | 50%, 31% | 39% |
| | 120 | 38%, 46% | 47%, 36% | 34% |
| | 160 | 29%, 41% | 40%, 30% | 25% |
| | 200 | 30%, 45% | 33%, 40% | 28% |
| | 250 | 29%, 52% | 31%, 49% | 25% |
| | 90 to the end | | 35%, 43% | 27% |
| active | 12 | 86%, 0% | 52%, 0% | 51% |
| | 45 | 58%, 17% | 65%, 9% | 44% |
| | 90 | 57%, 14% | 52%, 18% | 38% |
| | 120 | 35%, 24% | 41%, 19% | 28% |
| | 160 | 40%, 35% | 38%, 26% | 24% |
| | 200 | 19%, 48% | 25%, 45% | 16% |
| | 90 to the end | | 34%, 33% | 23% |

- Active ends at 225 minutes. The office, the break room and the evals office never sell anything, so they never have a dot.
- **Set to 5% (coordinator, 22 Dec 2026):** at 1% half the rooms were still bright between 90 and 160 minutes; the 5% column is what the game does now.
- **Read:** with one strength a casual player saw a dot on nearly every room from 45 minutes on. With two, the bright ones are a third of the rooms over the late game, and the outlines still answer "is anything for sale here?".
- Shots at 390×844: 90 minutes, 200 minutes by day, by night, and zoomed out. Full and outline are easy to tell apart in all four.

![Full and outlined dots at 90 minutes, at 200 by day and night, and zoomed out](playtests/img/buy-dots.png)

### New player 1 (22 Dec 2026)

`docs/playtests/newplayer-1.md`, on `59d1d25` at 390×844: a new player who had read nothing about the game, 17 minutes at ×1 with every call and buy made from screenshots (136 of 136 cards right), then 8 minutes tapping at random. No page errors. **Would carry on; minutes 5:36 to 7:30 are where a friend would stop.**

- Fix, worst first: Search's full bar says "opens in about 13 min" at 7:30 and 17 at 9:53; nothing worth buying from 5:36 to 6:57, and about 70 mazes before the first other card; the road (train to omega) waits until 16:30; at 11:35 every dot is solid, and one leads to an agent that "adds nothing"; the compute gauge is red at 23/32 because it leaves out the automated graders.
- Keep: the cheats and their excuses, the red gauge that opens the room that mends it, and hacks paying more than real runs.
- Method: hold the page's clock between looks (Playwright's `clock.pause_at`, in seconds), so a slow player still gets ×1.

### After the first new player (22 Dec 2026)

The five fixes of `docs/playtests/newplayer-1.md` and the judging hint, then the first 11.5 minutes again at ×1 with every card called by eye: 97 cards, 96 right (the miss was a maze looked at before it had finished drawing). No page errors. The clock was held while looking.

| | New player | Now |
|---|---|---|
| The road to omega | 16:30 | 4:54, with the first automation |
| Sorting's plot, first other card | 7:22 | 5:10, 5:35 |
| Arithmetic | 8:23 | 9:15 |
| Search's bar full, then bought | 7:30, not by 17:00 | 10:05, 10:10 |
| Solid dots at 11:24 | 8 of 8 | 2 of the 2 in view, bench open; a third of the rooms on average in the sims |

The opening check's first-timer, seeds 1 to 3: second room 5.5, 5.1, 4.8 min (was 7.4, 7.0, 6.6); Search 10.0, 8.6, 8.5 min (it was not reached in 15).

**How it feels.** The hole is gone: from 4:50 to 7:30 each minute brings a plot, a gauge or a new card, and the road says what it is all for just as Mazes starts to run itself. Search filling and being bought in the same breath is the best moment after the first hire. What is left: 10 to 11.5 minutes is a save-up again (the $8K verifier, desks), and Arithmetic waits on money, so a careful player who buys everything meets it later than one who saves.

**Found and fixed on the way:** the first dot of the game was an outline on the first hire, because $15 is small change beside $50, so the line about outlines came at 0:44. The first of a kind is now always solid.

![The road and Sorting's plot at 5:20; Sorting at 6:00; Search bought at 10:10; 11:24](playtests/img/newplayer1-after.png)

### The campus (22 Dec 2026)

The owner, on the early lab: "it needs the room shapes and sizes and stuff changing"; then "maybe more of a campus?" and "more greenspace, places for staff to hang out". Shots: `docs/playtests/img/look-m2-green.png`, `look-m2-whole.png`; the plans `campus-a-green.png` (chosen) and `campus-b-avenue.png`.

- **Looks queue.** Two plots opening together sent the camera to the far east and at once to the far west. One look now ends before the next starts.
- **A plot far down the campus** can't share a phone's window with a built room while the bench is open. The view stays on the lab and the edge badge leads there.
- **Carts merging** from two paths closed up nose to tail. They now keep their gap in the road left to go.
- **Rain** is counted on roofs and lawn together, since the home view shows both.
- **The path to the library** cut the lawn in two and clipped the kickabout. It now runs under the east house, and the court and pond share one lawn.
- **Plates** covered the court, the car park and the lab's sign. They now stay off all three and off the dots; the car park starts further east and the sign stands west of the gate. `campus_views` checks it.
- **A blank shot** from `looks.py` was the tool: the map's canvas is cleared when it resizes, and the stepped clock drew nothing after it. It draws one more frame now.

**The founder's gate, 12:00: ship after four fixes** (`docs/founder/reviews/2026-12-22-1200.md`).

- **The view stays put with the bench open.** The same 9 minute save with the same buys for 90 seconds set the camera off 6 times; now none. The home view is worked out when the bench opens or the player taps, and held. Graduation shows still bring the view (round 9, finding 4). `stays` in `camera` checks it.
- **Plates.** A building with one room built takes that room's name, and a plate stands nearer its own building than any other, or on its floor (the Machine hall's).
- **Empty data-hall plots** are mown lawn with a dashed edge.
- **Lunch** no longer waits for the judging, starts at twelve and lasts two and a half to five minutes. From 45 to 250 minutes 17 to 23 people are out at 12:20 (it was 3 or 4); eight more seats, at most 24 out.

![Lunch at 90 minutes](playtests/img/look-m2-people.png)

### The messy start (22 Dec 2026)

The cards now show the lab. The first 12.5 minutes and minutes 40 to 50 were played at 390×844 on the held clock by a script: a card every 4 s, nine in ten right, buying in every room in turn. No page errors.

| Minute | Counted as real, was | Now | Cards that cheat, was | Now |
|---|---|---|---|---|
| 1 | 65% | 52% | 45% | 45% |
| 6 | 79% | 68% | 45% | 57% |
| 7 | 81% | 80% | 45% | 33% |
| 12 | 88% | 70% | 45% | 47% |
| 15 | 90% | 90% | 45% | 35% |
| 30 | 97% | 97% | 45% | 43% |
| 60 | 98% | 99% | 45% | 48% |

(The active profile, seed 1. It hires three curators at 7 minutes. At 12 it buys its second verifier a little later than it did, so "counted as real" is lower for a minute or two.)

**What a player sees.** Crates lie in a heap by each training room's door. At 5 minutes the bench says once "It learns to cheat from your messy data: about 6 in 10." With curators the heap turns into a neat teal stack, and the very next cards come with "Cleaner data: about 3 in 10 cheat now, not 6."

**Found and fixed on the way.** In the first try nearly every caught cheat blamed the data, and the rooms' own excuses were lost: now one in three at most may. Cards dealt before a hire are dealt again when the bench opens, or the first cards after hiring would still be the old lab's.

Once the archive stood, unsorted free data counted as fake progress, and the casual player's record fell for a mess nobody chose (casual seed 1 lost its honest ending without the evals office). Now it only slows the lab, and the idle player's record is what it was.

**Weak.** The line about the data comes at 5 minutes, but a player slow to automate can't act on it for several more. After about 90 minutes rooms differ more than the lab does: one room at 26% beside one at 64%, and only the average is ever named. Near the ending (active at 220 minutes, careless at 240) every room cheats at the top of the range whatever the data is like.

![The messy start at 5:06, and the first curator at 12:12](playtests/img/messy-start.png)

### The cuts (22 Dec 2026)

- **A new lab begins with the bench open.** Starting over, or beginning a new universe, with the bench closed gave a lab with no bench and no button for it until three cards were graded. A closed bench now always has its button. Guard: `new_lab` in `tests/ui_check.py`, which fails on the build before.
- **A loaded lab shows its own racks.** A save loaded over another kept the old racks' GPU generation until the next GPU buy. Guard: `load_over`, the same.
- **Crunch is gone** (`docs/founder/CUTS.md`, 1): the button, its two lines on the record and in Stats, two notes, two hints, its audits, its own share of the tiredness, a balance scenario and a choice. Tiredness from passed cheats stays as it was. The sims' cheater now passes every card for a minute each visit, and still ends fooled.
- Looked at 6, 45, 90 and 200 minutes beside the build before: every box is where it was and only the button is missing. The bank keeps its place on the right of its row, so before any time is banked that row is empty.
- **Two event cards that asked nothing are gone** (4): the spare GPUs and the expert council, one button each. Every card now has two answers, and the content checker refuses one that hasn't. The other eight keep their order; pacing can't move, as the sims meet no cards.
- **Domain experts and grounding are gone** (2): the chip, the hire, the Machine sheet's three tiles, the bench's extra pay after the Machine, the couriers with gold, and the two jobs that only paid grounding (reading the model, watching the Machine). The header keeps the word "capability" after the Machine, and the compute gauge its full tap area. The lounge stays, and staff on a break now sit in its armchairs, which fill at times on the 200 minute lab, where only experts sat before (`lounge` in `tests/ui_check.py`). Protein folding had to be given something in its place: better judging.
- **Model collapse is gone** (3): two tiles in the data archive, a hint, two notes, a record nobody could earn yet, and the ten calm minutes before a graduation. It had never happened: every test save, to 600 minutes, still had "last collapsed" at zero. Drawing's studio is now a plain gift: every room needs 30% less real data. The field note on the Nature study stays, since it is true.

### The bench as an event (22 Dec 2026)

Once the first room runs itself, the bench brings a round of three cards every 2 minutes, then every minute, then every 30 s, by verifier step. Finishing one makes the whole lab learn faster until the next.

What three right calls were worth, and are now (casual, seed 1):

| Minute | Before, in seconds of the lab's own work | Now | The rate, before and during |
|---|---|---|---|
| 30 | 1.6 | 30 | 214/s, 321/s |
| 60 | 0.2 | 31 | 1.14K/s, 1.70K/s |
| 100 | 0.0 | 15 | 145K/s, 218K/s |
| 130 | 0.0 | 15 | 6.83M/s, 10.2M/s |

**Played by hand,** minutes 20 to 25, calling each card from a still: 8 of 9 right in three rounds, and one practice card. The miss was a maze called in a hurry, and it felt fair: ×1.33 where ×1.5 was on offer.

**Found and fixed.** The line "It learns to cheat from your messy data" stays for three rounds. In the free flow that was 12 seconds; now it was six minutes, so past the first room it stays for one. The red, pulsing "review 9 flagged" on the bench's button is gone: with rounds minutes apart it would have pulsed for good. The button says "round ready" or "round in 1:12", in one size.

**Fewer cards.** A casual player sees about 220 cards in a game, where it was about 1,300. So a new late room's cards now come almost at once (`CARDS.weight` 100, was 6) until it has shown ten, and the cheats not met yet come first (`metAlready()`). Even so it is thinner: before the Machine a casual player meets two to four of Games' four cheats, where it met them all, and Code repair's four usually once, not twice. The two checks that counted cards now ask for that.

**Weak.** Money doesn't rise with the boost, only learning. At 30 s a round, a player who grades every one has hardly time to look at the lab.

![A round waiting, three right, the wait, and the bench closed, at 100 minutes](playtests/img/bench-rounds.png)

**After the founder's review** (`docs/founder/reviews/2026-12-22-1500.md`: "the round itself is right", with four fixes). The prize outlasts the wait: 40 seconds of ×1.5 a right call, up to 5 minutes, counted down beside the big number (the table above is from before; a round of three right is now 120 seconds of it, whatever the wait). The record is red only when it is earned, and says why. Event cards and rounds take turns. A round takes at most two cards from one room.

Found on the way:

- Opening or closing the bench painted one black frame over the map: the canvas was resized to the size it already had, which clears it. It now resizes only when its size changes.
- "lab ×1.5" could not be read on the campus: small orange words over lit floors. It now stands on a dark tag, over your office or whatever is in view.
- GPU kernels printed its own answer: only cheating kernels were faster than a certain speed. The two ranges overlap now, so the fault has to be seen.
- Once Games looped, its first cards could only show one of its four cheats, the loop's own. With fewer cards, a player never met the crash before the Machine. A cheat already met now gives way to the others.
- A new toast showed for one frame where the last one had been, then jumped to its place. It is now unseen until it has its place.
- The graduation row's words about a leaked set ran out of their box on Drawing at 330 minutes. They are shorter.
- A third card only from rooms the player had settled in was tried, and dropped: Games and Code repair then showed too few of their cheats.

### The 3D look: the hero frame and what it costs (22 Dec 2026)

The study of pre-rendered sprites (`?study&near`) was taken to a standard, written in `docs/ART.md` ("The 3D look: the standard"), and timed against today's game. It is not the game yet: the page is still the study, with the game's own names, levels, screen words and buy dots drawn over it.

**Looked at** on the 240-minute save at 390×844, beside today's game, three rounds each of day and night, at the home zoom and close up.

![Day, today's game beside the new look](playtests/img/hero-day.jpg)
![Night](playtests/img/hero-night.jpg)
![Close up](playtests/img/hero-close.jpg)
![Home with its marks](playtests/img/hero-marks.jpg)
![The Machine, a pylon for every training room](playtests/img/hero-machine.jpg)

**Learned.**
- Fine texture is lost at 64 px a tile. What reads at the home zoom is the order of light, a darker and warmer grade, and one big object in a room.
- Night as glow added on top looked like fog and washed the wall screens out. A quarter-size map of lamps multiplied over the picture shows what the lamps reveal, and leaves the screens alone.
- The Machine's pylons are placed by count, one for every training room, and lit from each room's own state: a count of eight was wrong the day a ninth room existed.
- Names hang on the front wall's edge, below the floor, so they cover no furniture.
- A comment that begins `//` in the middle of a one-line function swallows the rest of the line. It did twice; the type check caught one and a still caught the other.

**Speed.** The bar is +10% on the median and on the slowest 5% against today's build, at 90 and 240 minutes, at rest, dragging, zooming and pinching.
- A page from before a change to the save starts a new game and draws almost nothing, which made the new look seem five times slower. Both pages must load the same save (`tools/frames.py` says so now).
- The cost of a pinch was every sprite made again at each scale, each person dyed pixel by pixel in JS. People are dyed once for a look and only copied at a new scale; a run of sprites shares one transform.
- People drawn from sprites cost the same as today's vector people.
- On a quiet machine (load under 1.1), today's game with every new sprite over it read, on the median: 240 minutes +8% rest, -7% pan, +9% zoom, +2% pinch; 90 minutes +9% rest, +13% pan, +9% zoom, +15% pinch. The same page against itself moved by up to 6% on the median and 20% on the slowest 5%. So 90 minutes missed on pan and pinch, by about 0.7 ms on a 5.5 ms frame. After that, robots went into the room's picture; the table has not been run again yet.
- Counted work does not depend on load: `tools/phone_test.py` makes one page that times and counts today's drawing, the proxy and the new look on a phone, from a save kept in memory.

### The interface, pass 1: the whole (22 Dec 2026)

The owner asked for the interface to be lifted as the look is: the whole, then area by area, screen by screen, element by element. Pass 1 is the hierarchy and the scales (`docs/ART.md`, "The interface"). Judged from stills of the real page at 3, 45 and 240 minutes, today's beside the new one (`tools/uistills.py`), three rounds.

- **Found.** The header took 217 px of 844: a name, two numbers with rates, two chips, six gauges with eleven figures, a five-step track with its labels, an empty row kept for the bank and two lines of note. At 3 minutes most of it was black. A hint sat on the top row of rooms. At 240 minutes Mazes' sheet opened on a paragraph and four number cards, with no button on its first screen.
- **Changed.** Three rows, 106 px, then the note line: capability and money; the road as five marks and the step ahead (a tap lays it out), the bank's slot and the record chip; six gauges as a name over a bar, with a figure only for "judged". The map window grows from 627 px to about 690. A hint takes the note line's slot while it is up, so it covers no room. A sheet leads with what can be pressed; its figures and its description follow. One type scale (22, 15, 13, 11) and one spacing scale for everything outside the bench.
- **Left the home view:** the lab's name and room count, the word "money", five gauges' figures (in the room each gauge opens; staff and the wage bill head a training room's sheet), and the "fake now" chip (cut 5: its number is on the record's sheet).
- **Not bigger rooms.** The home view is as wide as the phone, so its scale is set by width (`fitScale`). The height won shows more of the column: at 240 minutes the whole training block, which used to end under the bottom bar.
- **Found on the way:** opening the bench cleared both canvases for a frame (the resize observer); the fix was already on the bench rounds' branch and is taken from there.
- **After the bench rounds landed:** the boost and its time left stand as two small lines after the big number, inside that number's line, so the row is the same with and without them. The record chip keeps the new rule (red only when earned) and its sheet carries "fake now". A note longer than two lines ends in an ellipsis; a tap on it opens the notes, where it is whole. The gauges' tap areas stop where a hint can lie, so the gauge row is 8 px taller than first drawn.
- **Checks that moved with a control:** the edge-badge check pans the plot off the screen first (the taller map window showed it at once); the story-band check measures the note's own two-line box; the rate's clearance is measured against the money, its neighbour now, and with a boost up. A show behind the menu no longer counts as seen: the shorter header left a strip of dimmed map above the menu, where it did.

![Home at 3, 45 and 240 minutes, before and after](playtests/img/ui-pass1-home.jpg)

### The interface, pass 2: area by area (22 Dec 2026)

After the coordinator's notes on pass 1. Stills: `playtests/img/ui-pass2-*.jpg`.

- **Notes.** Two lines, and none cut: the twenty notes that ran to three were shortened, facts and sources kept (the ellipsis of pass 1 is gone, and the band check asks for two whole lines).
- **Orange.** Everything shouted: rates, the judged gauge, the road's marks, stage chips, every price, section labels, the menu icon. Orange now means "yours to press next" (`docs/ART.md`). At 45 minutes the home view has three orange things where it had about twelve: the hint, "round ready" and the buy dots on the map.
- **The bench.** The card was 177 px of 412. The instruction and the news shared two lines above it, and a 40 px strip under the two calls waited for a result. Now one line above (the news takes the instruction's place; the calls say "Hack" and "Real" themselves), the result lies over the card's foot while it is news, and the card is 236 px. The wait's line is "Three cards every minute."; the prize stays in the rule's slot under the countdown. The bench's type joined the scale, and the guard in `tests/art.test.ts` no longer exempts it.
- **Rows.** A row carried up to five lines. It now shows its first sentence, which is what the buy does; "details" beside "Upgrades" shows the rest for every row. Mazes at 45 minutes shows its two rows and the first number cards on one screen, where it showed one row and a half.
- **A row's first sentence carries the cost and the way out.** The first cut hid "Hire graders first." behind details. Every row was read again: a warning says what to do ("Grading is full: hire graders first."), and a wage, an upkeep or a draw of power stands in the first sentence beside what it buys. Not done: the curator's wage, which follows a sentence built elsewhere.
- **The first ten minutes.** At minute 3 a third of the header was three empty rows. The owner's rule stands (nothing resizes when the player acts), so the rows stay and the road's row speaks from the first minute: "next: hire a researcher, $15", "build the server room, $150", "install a server rack", "automate Mazes' work". Each step is a buy, with its price; a tap on the words opens the room, the plot or the bench where it is made. While the plot waits its turn the row offers what trains Mazes (another researcher, more desks), or says what Mazes must reach. `ui next step` walks the ladder on a fresh lab.
- **The menu** opened on four paragraphs with its buttons under the fold. Buttons first, then "How it works", then Credits and Reset.
- **Events.** The card is the one thing to press while it is up; only its label was quietened.
- **Weak.** The result covers the foot of the next card for four seconds in the free bench of the first minutes.

### The 3D look: the game itself, on a bigger plan (22 Dec 2026)

Looked at: the game with `?look` at 12, 45 and 240 minutes, day and night, beside today's look on the same plan (`docs/playtests/img/hero-plan.jpg`, `hero-look.jpg`).

- The game's own rooms, staff, robots, paths, trees, pond, paper carts and screens now paint in the 3D look behind `?look`; today's look is the default and reads the same plan.
- The old plan was too tight for people of this size: desks a tile apart put every sitter on the next one's desk. The plan grew (`docs/ART.md`, "The people set the plan"): a hallway a little over two tiles wide between rows, rooms about 8% bigger, one row of desks a training room. Both rows of the training block still fit the home view at about 17 px a tile.
- Seen and not yet fixed: a room's front desks sit behind its name; the hallways are wide and bare; the chalk court and the lamp posts are still flat; support rooms have lost their gauges in the new look (power bar, grading pile, data shelves, chillers, the evals office); robots show four to a room and no count.
- No speed figures: the machine was busy throughout. The bar is to be taken again on a quiet machine before the switch.

### The 3D look: the first list against the target (23 Dec 2026)

Looked at: `?look` at 12, 90 and 240 minutes, day and night, home view and close up, beside the target (`docs/playtests/img/hero-day.jpg`, right side).

- **Ways.** Paper carts and the power and water lines ran in zigzags across rooms: every door had its own point in the hallway, so a hallway's line jumped from door to door. Each hallway now has one walking line (`walkOf` in `layout.ts`), the middle of the floor that shows; doors, carts, lines and people use it. The west wing's hall lay inside its rooms and moved south; the campus water header ran along the wing's east wall and moved east of the power line. Guard: `keeps_to_ways` (`tests/ui_check.py`), both looks, 12 to 240 minutes: nobody, no cart and no line in a wall, behind a back wall, in a room it is not entering, or in the pond.
- **Rooms.** Desks stood on the maze table, the block stacks and the easels, and staff past the desks stood on each other. Each room now has a composition (`src/ui/comps.ts`): its own furniture, few desks, and places to stand at the furniture; a room shows the staff it has places for and counts the rest on its back wall ("staff ×51"); robots work at the room's things and are counted on the screen's title bar. New things: sorted parcels, an abacus, a circuit bench, a folded chain on a table, a tile grid, game boards, a card on a test bench, a board of bug notes.
- **Found on the way.** The server tag read "gen 0" because the racks' state was only kept up by today's drawing; the thin black seam down every path was a stray stroke of the paths themselves after the 3D paving; the bench stood in the pond because the pond was set down 1.3 tiles south of its place; the entrance path ended in a round stub short of the road; the tallest tree's shadow was cut by its picture's edge; Drawing's "new: house" ran off a narrow screen.
- **Night** is one light map over the picture (lit rooms, lamps, screens, desks at work, hallway lamps, posts), not a dark sheet on each room.
- **Gauges.** The support rooms say what they are for again: a word and a bar on the back wall of the power room, the cooling plant and the data archive, the pile of runs waiting in the grading office, and the evals office's wall screen (famous against fresh).
- **The Machine hall's door** is behind its own back wall, hard against the first house, so the path past it is out of sight. The two links to it now count four times their length: only who goes to the hall takes them, and the paths drawn early on changed with that (both looks).
- **Taps and the ending.** Every room and plot tapped at five points at 12, 90 and 240 minutes opens the same sheet in both looks; the ending's card and the lab behind it draw in the new look.
- **Carts.** A paper cart is pushed by a robot (only rooms with robots send carts); one that waits stands alone at the grading office's side of the hallway. Data goes out on hand carts, pushed by a curator, or by a robot once any room has robots; the flying dots are not drawn in this look.
- Still worse than the target: the Machine hall's building site, plots for sale and the shows are today's flat drawings; the lawn has fewer trees and nobody plays on the court; the waiting carts crowd the first hallway at 240 minutes, under the rooms' names.
- No speed figures yet.

### The 3D look: what would mislead a player (23 Dec 2026)

Looked at: `?look` at 12, 90, 200 and 240 minutes, day and night, home view, Fit's pages, the south grounds.

- **The Machine blazed before it was switched on.** Its core is baked lit into its picture. Until the switch the core is now dark and says "the machine · 7/8"; a pillar and a thin conduit are lit for each room that improves itself; the blaze and the pulses wait for the switch.
- **Paper carts buried the first hallway.** The carts and their robots are bigger in this look, so fewer set off (three in ten) and two wait at the door; the pile in the grading office says the rest. `keeps_to_ways` now also fails when anything that stands still stands on a room's name or the line under it.
- **Mazes had no level, lights or HACK**: its table is its screen. A small sign on its back wall has all three.
- **Plots for sale went dim at night.** What can be bought is left out of the night.
- **The training block's hallway**: the lower row's screens rise above its back wall into the hallway, where the upper row's names hang. The lower row moved 0.4 of a tile south, and the home view widened a little to keep it whole: 16.7 px a tile at 390 wide (was 17.0).
- **Nobody outdoors.** Staff a room has no place for (the "staff ×51") now take breaks outside in this look: they walk out of their room's door along the hallway and paths to a free seat at the table, the pond, the coffee cart, the court or the archive's steps, stay a while and walk back; none in rain or after dark. They go round the pond, not through it (the check found that on its first run). More of the small trees are trees, not bushes.
- **The Machine hall's site** is a slab with steel standing in it and a tower crane, as models.
- Fit and its pages work in this look. The south grounds (data halls, substation, cooling towers, railway) are today's drawing in both looks.
- Still flat in this look: the pegged plot of the next room, the court's lines, the door mat and the crates at doors, faults, weather, the building and graduation shows, the vacuum, the south grounds.

### The 3D look: the founder's play of 43f1d8e (23 Dec 2026)

Review: `docs/founder/reviews/2026-12-23-look3d.md`. "It is the look the game should have", and no go yet.

- **Mazes' table was a still picture.** The table was only stepped for a room called `maze`; the game calls it `s0`. It now plays the run the room's screen holds (`mon[0]`): the same maze at its size, the same path, the same moment; a maze the model drew itself is laid square by square first; when the run is a cheat and over, the steps through walls and the ball are red. The bar along its front is the room's skill (it was painted at 42%). Its sign has the level, the automation lights, the robots, HACK, and the screen's tag ("self-made · d4") on a second line. Guard: `look_table`.
- **Names and screens were dead to taps**: they are outside the room's plot in this look. A room's name, the line under it ("grading bench ›" opens the bench), its back wall and its wall screen now open it, and win over a neighbour's edge. Guard: `look_taps` (every one of them, at its middle and 22 px to either side, at 12, 90 and 240 minutes).
- **Cheats**: while HACK is up the room is washed red, in and out on a half sine over the 1.4 s the word shows, never flashing; at most 0.3 at the middle and 0.08 at the walls. With four rooms forced at once at 240 minutes home stays calm; in play late rooms cheat seldom.
- **"staff ×N"** of a training room is on its screen's bar beside the level (on a second line of Mazes' sign), not on the wall behind the screen.
- **Robots grow with their number**: the square root of the count plus one, 10 at most (5 for 16, 8 for 44); past a room's own places they stand along its side walls and front, clear of furniture, people and the door.
- **The office's whiteboard** is back.
- Found by the check on the way: someone walking to the archive's steps cut through the archive's wall (the walk over the grass now starts from the nearest meeting of paths).

### The interface, pass 3: room by room (22 Dec 2026)

Stills: `docs/playtests/img/ui-pass3-pictures.jpg` (the six readings).

- **What was wrong.** Every room but the training rooms was one template: rows, then four grey number cards under the fold, then a paragraph. The grading office's cards said 12.3K of 265K runs judged while the header said 84%: the cards left out what looping rooms judge for themselves.
- **What changed.** Each working room opens on its own reading under its name (`ui room heads`), and the cards moved under "details". The grading office's figures are now the header's. The Machine opens on one large figure. Every press answers (a lighter ground or dimmer words), and a card's value stays on one line.
- **Leftovers of pass 2.** A hint waits while a sheet is read unless it is about that room (`ui hint waits`); a shortage whose advice names no room shows as a hint before the first automation.
- **Weak.** A hint already up when a sheet opens still rides above it for its four seconds. The readings share one shape (figure, bar, line): different words and colours, not yet different pictures. The break room, your office, evals and trains were looked at and left. At minute 3 the next step can be a far buy ("expand Mazes, $720") while the server plot is about to open.
- **After the first review.** The bars became pictures in grading (papers judged, papers slipping), servers (units lit) and cooling (a tank's level): `ui-pass3-pictures.jpg`. The tank drew what was spare while the words said what was in use, so it became a thermometer lying down that fills with the words' number; power has a meter, the archive crates, the Machine a ring of lamps and words for what its strength does. A hint already up steps aside when a sheet opens and comes back after. Your office is the bench button alone; the menu holds the rest. The next step never names a buy more than about a minute away: it says when the server plot opens instead.

### The interface, pass 4: element by element (23 Dec 2026)

- **Press states.** Only the bench's two buttons answered a press. Rows, sheet buttons, chips, gauges, the menu mark, the road and the note now do: a lighter ground on what has one, dimmer words on what is only words; nothing moves.
- **Small text.** The dim grey measured 4.4:1 on a sheet's ground; sheets take the muted grey (5.4:1). Two sizes written in markup (12.5 px) joined the scale.
- **Numbers.** A number card's value stays on one line ("1.52K / 2.10K MW" wrapped).
- **Over the new look** (`ui-pass4-over-3d.jpg`, `ui-pass4-machine.jpg`, `ui-pass4.jpg`). The readings stay flat: a sheet is the game's flat layer, and they are drawn in its lines. The Machine's became its hall as the map draws it, each pillar standing where the map's stands (one shared angle, `pylonAngle` in `src/ui/state.ts`); before the switch the hall's sheet shows the dark core and "7 of 8", and the bar under it says only what is missing.
- **Rows you can't afford** were drawn at 45% strength, too faint to read what they do. They keep full contrast and go quiet instead (grey title, no orange), and a line along the foot shows how near the money is.
- **A number that changed.** After a buy the row's count stays orange for a moment, then settles; the row never resizes.
- **Counting.** Any use above zero lights one unit of a picture, and only full use lights all.
- **The judged figure** lost the last pixel of its "%" to the cell's clip.
- **Evals, break room, lounge.** The evals office's four cards became one reading: points off honesty, a test sheet for each room in the list's order (whole for a set kept fresh, an empty outline for one left to leak), and the other three figures in one line; the list starts 35 px higher. The break room and the lounge open on what they give ("staff work 25% better", "+1 to hire for every two buildings"). There is no sheet for the trains.
- **Not done.** Icons had no pass: the close mark is a letter x in the mono face. A buy's count is marked, but the header's money and capability are not.

### The 3D look: what a frame costs (23 Dec 2026)

Measured with `tools/frames.py` against the build before the look (05bd3ab), merged build in `?look`, a quiet machine. The bar is +10% on the median and the slowest 5%.

- **Night was the worst cell: 240 min at rest 12.1 > 23.0 ms (+90%), pan +55%.** The look painted about a hundred soft lights into a quarter-size map every frame and stretched it over the screen; the stretch alone was 4 ms of the 6 (a copy at the same size is 1.6 ms on this machine, which has no graphics chip). Now the night's light is one standing picture of the campus at 8 px a tile, made again only when a light changes (night in fiftieths, a room's light in twentieths, so a fade is a few steps); it is kept at the screen's scale too, a margin wider than the screen, and copied pixel for pixel; a pan past the margin slides it and stretches only the new strip. The lamp posts' warm pools are one small picture copied under each post. The picture is the same to within 6 levels in 255. After: 240 min at night, rest -7%, pan -7%; 90 min, rest 0%, pan 0%.
- `tools/frames.py --night` measures at one at night.
- Still over the bar by day: zoom (+30% at 90, +23% at 240) and pinch (+28% median, +71% slowest 5% at 240). Rest and pan are within it.
- **The phone page is flat against 3D now.** `tools/phone_test.py out.html` holds the built game once and opens it in two frames, one look each, on the same save in memory (the browser's storage is set aside). Its button runs day rest, day pan, day zoom and night rest in each look, twice in opposite orders, and reads plainly: "frames that came late: flat x of y, 3D x of y" (late: more than one and a half ticks of the screen). The look out of sight is not displayed, so it gets no frames. The test machine has no graphics chip and stretches pictures slowly; a phone's chip does that cheaply, so the phone decides how much of the zoom cost is real.
- **Zoom and pinch** (day; before: zoom +30% at 90 and +23% at 240, pinch's slowest 5% +71% at 240). What it was, found by timing each part of a frame with the painting forced after it, and each remake by itself:
  - *Every picture was made anew each frame of a zoom.* The pictures' own count of frames at rest went up at every call (each room and the crowd call it), so a scale that moved every frame had "rested" within the frame. It counts once a frame now (`tick` in `still.ts`); while the scale moves the pictures are stretched, as was meant. Zoom at 90 min: +38% to +6%.
  - *A pinch back out drew the grounds afresh every frame* (40 ms a frame against the flat look's 25): too far in, the ground's and a building's picture is only the part on the screen, which no longer covers the screen on the way out. The last whole picture is now kept while the map is too far in for one, and stretched on the way out (both looks). Those frames: 40 ms to 13.
  - *When the scale came to rest, a building's rooms and pictures were all made in one or two frames.* In the 3D look the old picture now goes on being stretched while one room's layer is made a frame, nearest the middle of the screen first, and a dozen pictures; the building's picture is made when they are ready. A room's layer is read back when made, or the browser paints it only when it is first used and they all land in one frame again.
  - *A room's two soft shadows* are blurred once, alone and small, and laid in stretched each time the room is painted (the picture is the same to 2 levels in 255).
  - *The maze table*: its board, squares and walls stand still for a run, so they are two pictures made once a run and copied, not some 500 rectangles a frame.
  - Left: while the scale moves every person and cart is a stretched picture, which this machine (no graphics chip) does slowly and a phone's chip cheaply.
- **The table after all of it** (3b68b68, `?look` against 05bd3ab, median then slowest 5%, 16 turns of 75 frames; the base run beside itself reads within about 5%):

  | | 390x844 @2 | 393x852 @3 |
  |---|---|---|
  | 90 rest | +4% / +6% | +4% / +8% |
  | 90 pan | +4% / +3% | -2% / -5% |
  | 90 zoom | +13% / -4%; again, 24 turns: +5% / +12% | +3% / +4% |
  | 90 pinch | +3% / -41% | -3% / -43% |
  | 240 rest | -1% / -4% | +1% / -1% |
  | 240 pan | -10% / -5% | +2% / -5% |
  | 240 zoom | +10% / +17%; again, 24 turns: +6% / +2% | +3% / -1% |
  | 240 pinch | +9% / -19% | +6% / -22% |
  | 90 night rest | +4% / +6% | 0% / +3% |
  | 90 night pan | +5% / +11% | +5% / +4% |
  | 240 night rest | -4% / -12% | -3% / -3% |
  | 240 night pan | -9% / -9% | -9% / -9% |

  Zoom is at the bar, not clearly under it: its cells read from -4% to +17% over three runs. What is left of it is the stretching of each person and cart while the scale moves.
- **Decided (23 Dec 2026): zoom passed at the bar, single cells over**, not clean. At @3 it is +3% / +4% and +3% / -1%; at @2 single cells read +13%, +12% and +17%, each inside 10% in the other run. The bar stays +10% for everything after this. If the owner's phone shows late frames, zoom reopens.
- The soft third of a second after a pinch (a building stays stretched while its rooms are remade one a frame) is the chosen trade for no long frames.
- **Backlog: the first ground picture after a pinch still takes one long frame** (40 to 70 ms, both looks): the ground is painted whole in the frame the scale comes to rest. It could be painted over several frames, or in tiles.
- Two small things from the same review: the fibre left the last data hall straight east, through the plot kept for the next hall, a teal line on a lawn for sale with no cause: it leaves by the hall's north wall and runs along it now. A small word about something off the screen ("+scraped" at the archive) was dragged onto the screen's edge, where it read as cut off and named nothing in sight: small words whose place is off the screen are not drawn; words partly off are still nudged whole.

## The 3D look becomes the game's look (23 Dec 2026)

The 3D look is the default; `?flat` shows the old flat look for one release (`?look` still opens the 3D look). The golden screens are the 3D look's now: each was looked at whole before it was accepted.

Four checks read the flat look's drawing and failed on the first full run in the new default. Each was a true finding about the 3D look or about the check, none was dropped:

- **Buy dots** ("the dot of s1 is on the text routine v4", zoomed out): the dot rose up the wall to clear the flat look's tag, which put it level with the 3D look's (its wall screen stands the height of the back wall). In the 3D look it comes down the wall instead, clear of the words (`TAG3` in `dots.ts`). The check's "clear of the wall screen" measured the flat screen's box in both looks; it now measures the 3D screen where it really is, and there asks that the dot's middle is off the screen: that screen runs to half a tile from the corner, so a dot of this size laps its corner by up to its radius. In the flat look the rule is as it was.
- **Tired**: the 3D look drew no z over a tired researcher. It does now, over the head and after the crowd (people there are pictures laid down together and covered a mark drawn with each).
- **Rooms are data** (the test's ninth room): a room the 3D look has no design for got no wall screen, so its drawer never ran. It gets a wall screen in a bare room now.
- **No train inside**: the check filled the queue at the grading office to 3 carts before looking for coupled ones. The 3D look's carts are bigger and its queue holds 2 by design; the check now asks for the queue to be full for the look on the screen (`__traffic().most`).
- New: **flat look** keeps `?flat` loading: a fresh game and three saves open flat, the clock runs, people are on the map, the map is not blank, no errors. **Keeps to ways** still walks both looks.

Still drawn the flat way in both looks (known, for after this release): the court's lines, the door mat and crates, the building show (a plot going up) and the graduation shows, faults, weather, the vacuum.

## The south grounds in the 3D look (23 Dec 2026)

Data halls, substation, cooling yard and railway are built in the look (what each shows: docs/ART.md, "The south grounds"). The first still had four faults, each fixed at its cause:

- **Two trains on one track, one through the other.** There are two lines now: freight on the halls' siding, the commuter train on a through line a tile south. `trains` in `ui_check.py` puts both out abreast and fails if the ground they cover meets.
- **"water 94%" on the tower, the header's bar at a fifth.** The tower showed what was left with headroom (1.15 less use), the header what is in use. The yard now says the header's word and number (`water`, use of supply) with the same bar, and the tank is plain: a second gauge running the other way was the same contradiction again. The substation says `energy` the same way; a hall's plate counts its racks, as the server room's sheet does.
- **Gauge words too small.** They are written as room names are, on the same plate, at the size names keep at every zoom, and over the night.
- **A black line south of the rails.** That was the edge of the world: the still was taken from a camera set past it, which a player cannot do. The world now reaches a tile past the through line, lawn all the way.

**What moved in the plan.** Halls: 6 by 6 in a row at x 0, 6, 12 became 6 by 5 at x -1.6, 6.1 and 13, the second 1.2 tiles further south. Substation 1.6 west and 1.2 north (under hall 1). Yard 0.5 east and 0.3 south, 0.3 shorter; in it the water tower went to the east end. The world's south edge 1 tile south (the second line). Two lamps moved to the lane. Trees and lawn patches elsewhere stay where they were (`SOWN_Y` in `gardens.ts`). Nothing in the rules reads any of it; the sims match `docs/BALANCE.md` unchanged.

Second round, from the stills: night was too dark (the halls now glow unless power is short; lamps at the dock and substation; lit train windows and a headlight; every plate reads); the lane began in the grass (it joins the path down the training block's east side); lines ran over the halls' plates and a name (they go in east of the words, the busbar south of the names, and `keeps_to_ways` checks lines against words on the south grounds); the seats sat in the steam (moved north of the second hall); racks running hot were looked at as a picture (red racks, red water lines, red word).

Speed against e9da65b (`tools/frames.py`, with the new `--move south`: the south grounds across the screen). Median in ms, then the change in the median and in the slowest 5%:

| | 90 min | 240 min |
|---|---|---|
| rest, day | 5.1 to 5.1: 0%, +4% | 7.5 to 7.5: 0%, -2% |
| south, day | 6.1 to 5.8: -5%, -10% | 8.7 to 7.7: -11%, -5% |
| rest, night | 6.6 to 6.7: +2%, +6% | 10.7 to 10.3: -4%, -4% |
| south, night | 8.3 to 7.5: -10%, 0% | 11.2 to 10.4: -7%, -7% |

Every cell is inside the bar (+10%). The south is quicker than the flat one it replaces: what stands still there is three pictures, and its lines no longer crawl.

For the list: power hung from the masts (which gives the masts a cause); the station, with the commuter town; nobody walks the lane yet (it is drawn, and joined to the paths, but not in `walks.ts`); from the whole campus a faint edge shows where the lawn ends south of the through line.

**Small things after the south grounds.** "staff ×51" on the grading office's back wall ran behind the filing cabinet: the count now stops short of whatever stands against the wall there.

Rooms at night were dimmer than the showpiece, whose rooms are all lit: a room the robots run alone now keeps three quarters of its light (it had half), an empty one a third (it had a sixth), and every room's own light is a fifth stronger. The red light of a cheat still stands out: the night golden caught one in Drawing and it reads at once.

**The halls stood on the station's ground.** The first staggered plan put the third hall across the way kept for the station (`RESERVED.stationPath`) and the yard's east end on the station's own plot: the guard for kept ground read only the rooms. Halls, substation and yard now all stand west of that way (the plan above is the corrected one; the first hall lost the chillers beside it to make the room), and `keeps_to_ways` checks the south's buildings against every kept plot. The dock's two lamps also light the ground under them now.

**The test's ninth room in the 3D look.** Its plot lay under Protein folding (it was pegged out before the campus), so it could not be seen. It stands east of the training block now, on ground kept for nothing, and the check's picture looks at it: a bare room in the look's walls and floor with a wall screen (the fixture's drawer fills it), its level and three lights on the title bar, robots at the walls, a dot, a path to its door. Nothing to fix in the look.

## The building show in the 3D look (23 Dec 2026)

A room bought used to be shown by a dark cover wiping off it in 0.9 seconds, inside the camera's 5 second look at it. In the 3D look the room now goes up in 4.5 seconds, still inside that look, so the camera is held no longer than before (`build_show` in `ui_check.py` fails if the show outlasts the look, in either look; the flat look keeps its wipe).

```
0.0  builders in at the door
     slab laid as they cross
1.1  back wall rises where
     they work at it
2.2  floor finished
2.7  furniture set down,
     piece by piece, off a
     trolley by the door
3.7  builders leave; the
     wall screen comes on
4.5  "built"
```

A data hall goes up the same way when its first racks arrive by freight: slab, walls from the ground up with a crane beside it, two builders, then its racks. There was no show for a hall before. The camera does not go there (it did not before).

Weak: the builders walk briskly (2.4 times a walker's pace) to fit; the room's dot stays lit over the works; a room's own staff, if it has any the moment it is built, stand in it during the works; the crane beside a hall appears and goes without arriving. At night the works are drawn at full light, as if floodlit.

From the first strip: the room's wall screen showed over the works (it comes on last now, as the builders leave); the slab was a plain rectangle over the front wall and the cut corners (the ground and the slab keep to the room's own outline, a hall's too); the two builders walked on top of each other (they come and go one behind the other). Notes for later: a hall's racks could come in one by one, its crane could arrive, and a room's own staff could wait at the door and walk in once the builders are out.

### Rooms with nothing in them at load (23 Dec 2026)

A golden render once showed the 12 minute lab with no furniture and no people, and was right on the next run. The cause is in the game, not only the tools: the 3D look's pictures are decoded after the page starts, and until then the map painted its rooms without them (and kept some as standing pictures), so a slow phone showed empty rooms for a moment. With decoding slowed by six seconds on purpose, five rooms were painted bare.

- The map now holds its first picture until the pictures are decoded. The header, the clock and the rules run meanwhile.
- Tools wait for the page's own sign (`__pics().ready`, through `golden.ready`), not for a number of frames: goldens, ui checks, frames, looks and stills.
- Guard: `slow_pictures` loads with slow decoding and fails if a room is painted before its furniture can be, or if the header stands still while the map waits. Checked that it fails with the hold taken out (5 rooms).
- Not checked on a real slow phone: how long the dark map shows there. The page's background is the map's own dark colour, so nothing flashes.

### Rain indoors, and the staff count in Mazes (23 Dec 2026)

With no roofs in the 3D look, rain fell on the floors. It now keeps off every floor and wall (a streak is drawn upwards from where it lands, so the ground just north of a wall is kept clear too), falls on the grass and paths, and each door that opens on the grounds has a wet step with rings where drops land. The `weather` check reads both looks: the flat look's roofs as before, and in the 3D look no streak indoors, twenty or more on the grass, rings at the doors. In Mazes "staff ×8" was written under "self-made" on the back-wall sign: the sign is wider when it carries both, and they stand side by side.

Still weak: in grading the count "staff ×30" is half hidden by the paper stack; it goes when the rooms fill.

### Rooms that fill: Mazes, grading, Arithmetic (23 Dec 2026)

The founder: the office, Mazes and grading were the same picture at 60, 160 and 240 minutes, and the desks the game tells a newcomer to buy never appeared. Two sheets of plain blocks came first (racks of parked robots were refused: a robot in a rack reads as switched off, and ten rooms with the same racks are all alike). What is built is in docs/ART.md, "Rooms that fill". Counts are the seeded game's, seed 1:

| Minute | Mazes | Grading | Arithmetic |
|---|---|---|---|
| 12 | lv2, 4 desks, 4 robots, 1 thing made | 6 desks, bare floor south | a plot |
| 60 | lv3, 4 desks, 7 robots, 2 made | one bench, 4 gates | lv3, 2 desks, 6 robots, 2 made |
| 160 | lv6, the robots' own table, 13 robots, 5 made | two benches, 6 gates | lv6, their own frame, 12 robots, 5 made |
| 240 | lv11, 9 made, four piles on the floor | two benches, 8 gates | lv10, 9 made, piles by the side walls |

Weak, and said to the coordinator:
- Shrunk to half size, Mazes at 160 against 240 is told apart by the piles in its corners, not at a glance.
- Arithmetic has little floor: its wall screen hides everything north of the desks. With all four desks bought its piles have only the front strip.
- Grading draws 26 of 51 graders. Its six desks touch side to side, because the way from the door has to stay clear.
- No speed table yet: 11 more graders and about 30 more standing pictures are drawn at 240.

After the founder's look ("Mazes is the model for the rest"): the robots' own table was a thin teal line round the same wood and was missed at home size, and teal already means data. It is now a different table in a different material with a light of its own (pale violet), and the test is a still of the home view with the title boards covered. Grading's benches read as a choir (nine standing shoulder to shoulder): now five seats a bench, seated, each seat a share of five graders. Its six desks touched and read as two counters: they are drawn a little smaller with a chair's width between. Its last row and lowest gates stood on the front wall: everything is inside the floor. The three researchers in a column by the desks are researchers lent to grading (the rules' own role); they now stand at the papers they came for, the tray and the pigeonholes. Not looked at in a still: the "not hired yet" desk (no seeded save has one in these rooms).

### The line keeps going (23 Dec 2026)

The founder followed only the "next:" line on the live look (`docs/founder/reviews/2026-12-23-look3d-live.md`): it worked to minute 5, then said "→ self-improve" and opened a page with nothing to buy while Sorting waited in orange. The line now names a buy until the first room improves itself.

- **One source.** A shortage's advice first, as its own button (the plot it asks for, or the row its hint names). Then an automation that can be pressed, a plot for sale, and the cheapest row a room's dot is lit for (`offers()`), so the line and the map agree. With nothing in reach it says "save for:" the nearest of those, with its price. A shortage's hint is not shown while the line carries it.
- **The tap always lands on the button.** The map looks at the place and the sheet opens, even while a room is going up; a row the line names is put on its sheet.
- **The words fit the room there is.** The row's boxes never change: the fullest wording that fits up to the record's chip or the row's end is shown ("next: build the data archive, $250", then without "next:", then "→ adopt Unit tests $200K").
- **`ui next step`** follows the line alone from a new lab, on seeds 1 to 3, pressing only what it names (no bench after the first cards, ten seconds' wait when there is nothing to press):

| seed | runs itself | improves itself, before | after the calm | taps 30 to 60 min, before | after |
|---|---|---|---|---|---|
| 1 | 6.2 min | 55.2 min | 56.4 min | 125 | 110 |
| 2 | 5.8 min | 64.0 min | 56.4 min | 148 | 114 |
| 3 | 6.2 min | 58.2 min | 56.5 min | 151 | 111 |

- **A calm line.** An automation that can be pressed always speaks. Otherwise the line keeps to what it named until that is bought. A new choice is a plot that can be paid for; else saving for an automation or plot that 90 seconds of income will reach; else the dearest row that matters and costs 15% of the money or is the first of its kind; else the dearest that costs a tenth; else saving for what is far (never held to, or the lab starves). Advice that is no buy ("deploy fewer agents") stays a hint: it once held the line for an hour on seed 2.
- **Still one tap every 16 seconds from 30 to 60 minutes, not 20 to 30.** Of seed 1's taps there, 60 were AI agents and 28 automated graders, each a tenth of the money or more: the lab grows by buying them one at a time as the money comes, and one press buys ten only at a hundred times the price. Raising the shares (to 35% and 20%) changed neither the taps nor the minutes. A calmer line needs the row to buy several at once sooner, which is a rule, not the interface.
- **The check runs in about 90 seconds** (three seeds side by side). For the first 15 lab minutes every tap is a real one with frames between: the words are checked against the step, no shortage hint may speak over it, the button must be on the sheet. After that the same taps are made in the page (the words, then the button they land on), but the lab runs on its rules between them with no frames drawn, so the wording in the row, a hint speaking over it and the camera's move are no longer looked at each tap.

Speed of the three rooms that fill, against e8a05a3, both builds in the same run on a quiet machine (ms a frame; median, then the slowest 5%):

| View | Median | Slowest 5% |
|---|---|---|
| rest, day, 90 | 5.3 to 5.4, +2% | 8.2 to 7.8, -5% |
| south, day, 90 | 5.8 to 5.7, -2% | 9.2 to 8.4, -9% |
| rest, day, 240 | 8.2 to 8.5, +4% | 11.8 to 12.3, +4% |
| south, day, 240 | 8.0 to 8.2, +2% | 12.2 to 14.0, +15%; run again: 13.0 to 13.8, +6% |
| rest, night, 90 | 7.0 to 7.5, +7% | 11.2 to 10.9, -3% |
| south, night, 90 | 9.0 to 8.6, -4% | 15.1 to 15.4, +2% |
| rest, night, 240 | 11.0 to 11.8, +7% | 18.3 to 18.2, -1% |
| south, night, 240 | 11.1 to 11.4, +3% | 17.2 to 17.0, -1% |
| zoom, day, 240 | 12.0 to 12.0, 0% | 17.3 to 17.2, -1% |
| pinch, day, 240 | 10.3 to 10.6, +3% | 19.4 to 19.4, 0% |

Every median is within +7%. One cell of the slowest 5% read +15% (the south view, which does not show the changed rooms) and +6% when run again. The page is 686,855 bytes gzipped.

### The office's first four keepsakes, and a guard for desks (23 Dec 2026)

Day 1 has three books, a blank whiteboard and no plant; the plant comes with the first hire, the pinned cheat with the first catch, the wooden maze when a room improves itself, the brass model and its cable with the Machine (docs/ART.md, "Your office's keepsakes"). Weak: the wooden maze is brown on a brown desk and is the hardest of the four to see at the home view; the brass model's lights are eight at most.

Guard: `desks_appear` buys desks in every room that has places for them and fails if a bought desk does not stand there wrapped, if the first desks move, or if anything stands on a desk or right in front of one. Its first run found Arithmetic's robots standing against the third and fourth desks; they moved in.

### Mazes grades the rounds (23 Dec 2026)

`docs/ideas/FIRST-JOB.md` holds the decisions, the numbers and the map's contract. What building it taught:

- **A promise has to be kept by the cards, not made likely.** The round button names a room ("exam round", Abstraction). The draw first only gave that room a heavier weight, and some rounds still came without its cards. Now two of the three are always its own, and so is a round that was dealt before the button lit and never touched (`openBench()`). Checks: "a round promised to a room brings its cards" (`tests/exam.test.ts`) and `ui exam`.
- **Rooms that have passed crowded out the last one.** Their first cards were still up to a hundred times likelier, so Abstraction got too few to pass. A room that has passed draws evenly now, and the late room that has shown the fewest cards comes first.
- **A quiet button must still speak when it matters.** A player who leaves the bench the moment it goes grey got their last exam 3 minutes before the end; now 17 to 26.
- **The scene needs the camera.** On the first build it stayed on the home view, or wandered off to another room, and the envelope was a speck. The camera now goes to Mazes for the twenty seconds and nothing else takes it (`ui exam` checks that the room is whole in view).
- **The free share of passed cheats stood exactly on the player it was for.** Seven right in ten misses three in ten, and three in ten was the line, so half of them paid for luck. It is 35% now (`passLoss()`).
- **Three things the rooms build stood where nobody could see them.** The wet lab was under Protein folding, the studio under Drawing and half the stadium under the lounge, since the campus was laid out again. No check opened a late lab in which rooms had graduated. They stand on clear ground now, and `ui grad map` fails if one is under a room.
- **People called back in walked through walls.** Someone on a path went in a straight line to the nearest crossing (`wayFrom()`), through the break room. They now join the path where they are. `ui keeps to ways` caught it once the 240-minute lab was a different one: a check that samples one save finds only that save's bugs.
- **Speeding up a stretch pulls the next one closer.** With the exams passing in the first visits after the Machine, the first era came 20 minutes after it. `ERA_GAP` caught it; the eras moved. With the few extra minutes, a player who gets half their calls right lost an honest ending they had by a hair (seeds 3 and 6).

### Bigger rooms (23 Dec 2026)

The owner: "rooms can be bigger", "more spread out", "nothing is too samey". The plan is in docs/ART.md, "The bigger plan": about a third more floor at the same 16.8 px a tile, mostly in depth, with the passage between the houses kept.

Looked at, at 390 by 844: a new lab, 12, 60, 160 and 240 minutes at home, 240 by night, the whole campus, the four rows close up at 30 px a tile, and the south grounds.

- Found by the stills: the camera rested on the lowest row from 160 minutes and cut your office and Mazes in half. It now hangs from the top row while the lowest row still shows its screens (`topHome`); the badge leads down when the newest room has something to buy.
- Found by the stills: a new lab's grading office was a bare slate floor. It is moving-in day now: the benches to come lie packed under a dust sheet, with boxes and tape on the floor, and the pile goes as the benches arrive.
- Found by the stills: "unjudged" was written behind "grading bench"; the staff count on grading's wall stood behind whoever came in at the door; Mazes' pale board outshone the Machine. All three moved or dimmed.
- Found by `keeps_to_ways`: the path under the Machine hall ran through its south wall, because Block towers stood too near. Block towers is 0.4 further south.
- Found by the Node tests: Drawing was too near the widest room's size for "rooms differ in size by what they do"; it is 5.8 wide and Kernels 6.5.
- The third bench comes at 47 graders (four to a seat), so the 240-minute lab has three.

Guards changed with the plan, none loosened without a rule in its place: the lawn's box and the test rooms' plots moved; the draw order follows the new rows; `campus_views` and `lab_in_view` now say that only the block's south row may be cut at home, only when the lab hangs from its top row, and that each of its rooms must show its wall screen.

Weak: Sorting and Block towers have the emptiest floors. The grading office at 60 minutes still has more floor than furniture. The wet lab and the studio of the graduations moved off the rooms they stood in and were not looked at closely: they leave with the jobs.

Speed of the bigger plan, against the build before it (`tools/frames.py`, both in one run, 16 turns; whole-frame ms, median and slowest 5%): the worst median was +5% (rest, day, 90 minutes: 5.8 to 6.1) and the worst slowest 5% was +7% (south, 90: 9.7 to 10.4); night at rest 240 read 12.5 to 11.2. One cell to measure again with the next table: pinch at 240 read 19.8 to 19.9 on the slowest 5% over all turns (+1%), but +11% over the quiet half of them.

#

## A change in the middle of a pinch (23 Dec 2026)

Found by a speed table: at 240 minutes, zooming, the slowest 5% of frames were 11%, 14% and 40% slower in three runs (about 2 ms), where the same build against itself read -2%.

When a building's picture changed while the scale was moving (a room reached a level and its next pile appeared, somebody was hired), `src/ui/still.ts` stopped stretching the old picture and painted the whole building piece by piece every frame until the fingers rested: 484 of 1,500 frames in a count, where a zoom with no change drew 0. It now goes on stretching the picture as it was and makes it again when the scale rests. `standing_picture` hires somebody in the middle of a pinch: the building may be drawn afresh in at most 5 of 240 frames (180 before), and the change must show once the scale rests.

## The training block fills (23 Dec 2026)

Block towers, Circuits, Protein folding, Drawing and Kernels fill the way Mazes and Arithmetic do (docs/ART.md, "Rooms that fill"): each level leaves one more thing that room makes, its robots stand in rows at its own thing, and when the room improves itself they put one of theirs in its place, a different outline in every room.

Looked at: the block at 30 px a tile at 90 and 240 minutes, and at the home scale by day and by night at 240.

Looked at again after the first pass: all five rooms just before and just after they improve themselves, side by side.

- The five pale things were one colour at the home scale. Each now holds its room's own colour.
- Three of them ended in a straight line at the foot: the picture's cell was too short for the plinth and its shadow. `tools/art/pack.py` now refuses a picture with something solid on its cell's edge. Eighteen older pictures already were (the list `CUT` there, which may only shrink): houses, cars, the train, the fridge, the chiller, the water tower.
- Every room of the block has four desk places, so `desks_appear` covers all six. Drawing's are easels, Protein folding's small benches with a stand, Block towers' low building tables.

- The south row had become one picture, four places in a line along each front wall. Kernels now has a pair of desks on each side wall, and Drawing's easels stand in a loose arc round the room's own, which is half as large again.

Speed, against the build before it: the first table missed 240 minutes while zooming, which is how the fault above was found (Kernels reaches level 6 during that measurement, and its sixth pile appears). The key of a room's picture now also stops following its level once a level leaves nothing more behind.

The table after the fix (median, then slowest 5%, in ms, base to new): 240 zoom 14.3 to 14.2 and 20.8 to 21.6 (+4%), again 13.7 to 13.9 and 19.5 to 18.7; 240 pinch 12.6 to 12.2 and 22.3 to 23.7 (+6%), again 12.4 to 12.5 and 23.7 to 23.1. Three cells missed on a first run before the fix and passed on the second: 90 rest slowest 5% +12% then +3%, night 90 rest +11% then 0%, 240 pinch +13% and +15% then -9% and -7%. One cell had to be settled by longer sessions: 90 zoom's median read -1%, +12%, -1% and +10% in four runs (8.3 to 9.3 ms in the worst), with the same number of pictures copied and drawn in both builds. Two sessions of 36 turns with a copy of the base beside it: the new build read -1% and +2% on the median and +5% and -3% on the slowest 5%, the copy +3% and 0%, then +6% and +3%. So the new build is no further from the base than the base is from itself: passed, and 16 turns are too few to judge this cell.

Weak: in Block towers somebody walking in from the door crosses in front of the robots' tower. Drawing's orange lines are the faintest of the five colours at the home scale. The page is 739 KB gzipped of 800.

## A scene that changes a building while the camera travels (23 Dec 2026)

The scene in Mazes moves the camera to the room and changes the room's standing picture several times on the way (the folded maze at the wall, the envelope). The rule above, "stretch the old picture until the scale rests", showed each step seconds late, with the standing robots still in the old picture under the ones walking.

`src/ui/still.ts` now tells the two cases apart (`setStillView`'s last argument, from `world.ts`). While the player's fingers or the wheel move the scale, nothing changes: the old picture is stretched until it rests. While the camera travels by itself, the picture is made again once, at the change, and that one is stretched from the next frame. Guard: `standing_picture` in `tests/ui_check.py` has both cases; the second fails if the change is not shown within three frames or the picture is made more than four times in 240.

## The scene in Mazes (23 Dec 2026)

Mazes improving itself is drawn in the 3D look: twenty seconds, then the room as it stays (docs/ART.md, "The scene in Mazes").

Looked at, at 60 minutes and 30 px a tile: seconds 2.8, 3, 3.3, 3.9, 5, 7, 10, 12, 13.5, 14.2, 15, 16.5, 17, 17.8, 18.4, 19 and 19.8; the waiting and the passed room at the home scale by day and by night, and at 160 minutes by day; a tap at seconds 1, 5, 9, 13 and 19 with the exam passed and at 1 and 9 with it waiting (each leaves the room as watching does); Sorting's three seconds; the building over the road shut, close and at the home scale, by day and by night.

Changed after the first pass:

- The player's cards were the smallest thing in the scene, a row of 4 px squares along the table's edge. They are dealt on the table, about 30 px each.
- The marks were written over the east desks. They are stamped on the table and kept on its rail.
- The old table faded out. Its top folds and is carried to the wall; the first fold showed plain undersides and read as a cupboard door, so the halves go under and the maze side shows all the way.
- The opened envelope stayed on the table's edge, where the sealed one means "waiting". It is pinned on the wall.
- People typed on, frozen, during the scene; now they turn to the table. One walked in front of the marks at second 17; everybody in the room is held until the end.
- The robots the room gains were still walking in at second 9. All stand by 7.8, however many come.

Weak: the strip between the table and the desks has almost no width on screen, so the robots and Ines overlap the desks' edges as they pass. The pinned envelope is about 8 px at the home scale. At 160 minutes the piles of mazes by the south-east corner half hide Ines while she waits at the table.

Looked at afterwards: the scene while it plays by night at 60 minutes (seconds 3.3, 7, 10, 12) and by day at 160 (3.3, 7, 12, 15). A tap used to put Ines at the table at once and let her walk out from there; a skip is a cut to the end, so she is taken away with it (`drop` in `examroom.ts`).

## What a passed room costs a frame (23 Dec 2026)

Found by the speed table for the exam's scene. At 240 minutes the new build was 3.5 ms a frame slower than the live one in every cell (rest 7.4 to 11.0 ms), and the live build was just as slow once its rooms were set to "passed" (7.5 to 10.9). The new rules bring every room through its exam by 240 minutes, the old ones none, so the two builds were not drawing the same lab. Passing one room at a time found it: Sorting alone was the whole cost, the other ten almost nothing.

Sorting's belt runs from the archive to every room. It was traced as one way per room, and those ways share most of their length, so the corridor by the archive was stroked eleven times over, three layers each, two of them dashed. `drawConveyor` in `src/ui/graduation.ts` now lays each stretch once, cut where a way leaves what is already laid, with each stretch's dashes started where they fell before. The slats across the belt (a dash every 4 px, some 800 of them) are a tile repeated along each straight stretch. The picture is the same: 38 pixels of a 780 by 1688 screen differ by more than four levels.

How it was missed: a speed table compares two builds on one save, and no save reached a passed room. The rule since: the bar is judged like for like (docs/ART.md, "Tools"), and what a change of rules brings to players sooner is measured beside it.

**Corrected 24 Dec 2026: the like for like tables made before then, the one below among them, may have the graduation shows in them.** `--set` used to change the open game. A build from before the exams takes that as rooms graduating: it plays their shows one after another and sends the camera across the campus, and at 90 and 240 minutes it was still travelling 35 seconds of game time later, inside the timed turns. The two labs also differed in more than the rooms passed (at 240 minutes 96 racks against 114, 214 robots against 255). `tools/frames.py` now changes the save before the page loads it, and `--same-lab` gives the base the new save's counts and levels. The old tables were not run again.

The last table before the release (8b9b7dc, a quiet machine; median, then slowest 5%, in ms):

- Against the live build, both with every room passed, 240 minutes, 36 turns: pinch 12.0 to 10.4 and 20.7 to 18.8; pan 10.8 to 9.3 and 13.2 to 12.3; south 11.2 to 9.5 and 14.0 to 12.8. The live build's copy was within 3%.
- Every room passed against none, 240 minutes at rest, 24 turns: 7.4 to 9.0 and 10.8 to 12.2. The aim was 10% and it is 21%, so 1.5 ms is still to be found (docs/ROADMAP.md).
- The scene against the room at rest, 24 turns: 3.6 to 4.2 and 5.2 to 6.1 at 60 minutes; 4.3 to 5.1 and 5.8 to 7.1 at 160. The slowest 5% was over 17 before the camera's mend.
- Not measured on this build: 240 at rest, zoom and night like for like, and 90 minutes.

Where the 1.5 ms is (f1589f0, beside other work on the machine, load 1.5 to 3; a quiet table was not taken):

- One room passed at a time, 240 minutes at rest: none 7.7 ms, Sorting 8.9, each of rooms 0 and 2 to 5 between 7.5 and 7.6, all 9.1. It is the belt again. The other ten rooms together read about 0.3 ms, too little to split on a busy machine.
- The belt's three layers, each timed inside the page with the canvas flushed before and after (two runs, the same to 0.03 ms): the belt itself 0.33 ms, its slats 0.66, the data on it 0.35.
- Why it is no longer the cheap picture the first mend left: the lanes outside are curved now, so the belt is five ways of 159 short stretches, 2,961 px in all, and hardly any stretch is level or upright. The slats fall back to a dashed stroke a stretch, and the tile repeated along a straight stretch covers little.
- Tried, none of it kept. The belt costs by what it is made of: about 740 slats and 320 dashes of data a frame, about a microsecond each however it is laid. Leaving out points on straight runs: 159 stretches for 170, no change. Rectangles in place of strokes: 0.24, 0.52 and 0.35 (a single rectangle 400 px long costs 0.005). A tile repeated, four times as fine: the same as the strokes. All the dashes as one filled path: slower (0.75 and 0.43).
- What does help: the belt and its slats stand still, and as one standing picture (`drawPicture` in `src/ui/still.ts`) they cost 0.44 ms in place of 0.97. Every room passed against none was then 7.3 to 8.4 and 7.4 to 8.5, where the same run gave 7.3 to 8.7 as shipped: about 15% in place of 19%, still over the aim. 3,015 pixels of the 780 by 1688 screen differ, 32 of them by more than 8 levels in 255, because the picture sits on whole pixels. Not kept: it does not reach 10%, the picture is not quite the same, and the lanes the belt follows are about to be laid again. The data's 0.35 ms moves every frame and stays whatever is done.

The golden `passed` (200 minutes with every self-improving room passed; `tools/golden.py`) shows the belt along the corridors and the lanes, so a change to it is seen from now on. No sim reaches that lab by 200 minutes, so the view changes its save before the page loads it.

Since 24 Dec 2026 the belt runs on the hallways' floors only, each stretch once, and goes under the ground between buildings through a hatch at each end (docs/design/CAMPUS.md, "What is built"). Every stretch is level, so the slats are the repeated tile again and no stretch is dashed across. Not measured here: the speed table for it is taken on the measuring machine, every room passed against none, and its figures belong under this heading when they are in.

## The frame when the late pictures come (24 Dec 2026)

When the sheet of late pictures reached a lab already on screen, every standing picture was painted again in that frame. Only what lacked something is now, one a frame, and the Machine's building ground is a picture of its own, so the ground is left alone. Longest single frame in the second after the sheet came, the middle of three goes (ad8dd14, then the change):

- 240 minutes at home: 213 ms to 52. Zoomed in 2.2 times: 132 to 52. 90 minutes at home: 213 to 49.
- Every other frame costs the same: 240 at rest 10.6 to 10.7 ms and zooming 11.0 to 11.1, 90 at rest 5.1 to 4.9, each with the base's copy within 4%.
- The first part alone left 90 minutes at 217: the ground held the building ground and its crane.
- Two labs, one with the sheet from the start and one that got it late, differed in some 800 pixels at home and 11,000 zoomed in, all thin edges. A standing picture is set down on whole pixels, so one made at another moment can sit a pixel aside. With every picture made again at the same moment, no pixel differs.

## Zooming out to the whole game (24 Dec 2026)

The owner: "should be able to zoom out to see the entire game". Pinching out used to stop at the farthest scale wherever the fingers had left the map, with the works cut off, in a black frame.

- **All the way out is the view of everything**, by pinch, wheel or "-", from anywhere: every room and plot, the works and the exam room, with 8 px free at the sides so no name is cut. It is the same view as ⤢'s: it follows the lab as it grows, and a tap flies to a building (`reachFar` in `world.ts`).
- **It gets there without a jump.** How far the map may hang over an edge shrinks steadily from the home scale to nothing at the farthest (`clampCam`).
- **⤢ shows everything first and goes home second, from anywhere.** The button then always does the same two things. The cost is a second tap to go home after a drag. With the bench open it is as before: too little window for everything.
- Looked at: 5, 60 and 240 minutes by day, 240 by night, the river at 60 and 240.
- What the farthest view costs (240 minutes, at rest, against the view before): 9.7 and 9.7 ms by day, 11.7 and 11.7 by night.

Guard: `zoom_far` in `tests/ui_check.py` starts from the corners of the map at 5, 60, 90 and 240 minutes, and on the river at 60 and 240.

## The stop after every drag (24 Dec 2026)

Whenever the map came to rest it lay on a fraction of a canvas pixel, and no kept picture sat where it had been drawn, so every one in view was made again, the ground with them. On a real page (240 minutes, real clock, five goes, 72a6885 then the change):

- Letting go after a drag: the ground made once and 7 pictures in all, the longest gap between frames 188 ms. Now none is made, and the longest gap is 22 ms.
- The camera going home by itself: the ground made twice, 14 pictures, 205 ms. Now none, 25 ms. The second time was the camera creeping on by hundredths of a pixel; it arrives now.
- On a phone slowed four times, the lab's first two frames after opening lay 111 to 117 px apart in three goes of four: the note line at the top was filled in after the lab was drawn, and the camera fits the lab under it. It is filled in first now, and nothing moves.
- Opening the game is no quicker: the first paint is at 597 and 606 ms. On the test clock the ground had been made four times on opening, but a real page's first frame is long enough for the camera to go all the way at once, so it was made once there all along. Count on a real page before calling a cost the player's.

While the scale rests, the map is drawn on whole canvas pixels (`drawLab` in `world.ts`). A slow drag and the end of a glide step no more than before, on 2x and 3x screens: the ground's picture was always set down on whole pixels, and only the names and the people went smoothly, sliding on it by up to a pixel. Now they move together. Guard: `standing_picture` in `tests/ui_check.py`.

## The scene's slow frames (23 Dec 2026)

While the scene in Mazes played, the slowest 5% of frames took 17.6 ms at 60 minutes and 17.3 at 160, where the same room at rest took 6.3 and 8.0. Timed second by second, the slow frames were all between seconds 5 and 11, when nothing on screen moves.

The scene's camera eased towards the room and never arrived: the scale went on changing in its seventh decimal place. `src/ui/still.ts` took that for a scale at rest (it moved less than a millionth a frame) but found every picture made for a scale a hair off, so a building's picture was made again every other frame, 81 times in one playing. The camera now arrives, as the other automatic views already did (`world.ts`). Pictures made in one playing: 6. Guard: `standing_picture` plays the scene and fails if more than two pictures are made between seconds 6 and 10 (129 without the mend).

The twelve cards were drawn afresh every frame while they lay on the table, twelve small mazes at the bench's size: 2 ms of each frame for two seconds. Each is drawn once and copied (`exCards` in `src/study/study.ts`).

## Before the workshop is drawn (24 Dec 2026)

Minutes 62 to 90 on the page, a casual lab from the sims, at ×5 with the helpers' hand and their shopping. Rules only: the shed has no picture and nothing to tap yet.

- Mazes passed at 62.5 and the ground opened at about 68. The price, $39M, was a real choice at 75 (money $11.8M, Block towers' Loop at $10M, a fifth room at $3.2M) and small change by 86. Five minutes' income is right if it is seen when it opens.
- The helpers' shop never buys the shed, because it only opens room sheets. It has to learn to when the shed gets its tap.
- Between 71 and 90 nothing on the map changed but numbers and one new room: what the robots are for.

## Sorting furnished (24 Dec 2026)

Sorting was four crates, a board of parcels and one desk. Now it shows sorting before its name is read: a long table with parcels tipped out at the west end and stood in order towards the east; a waist-high rail with five slots as each person's desk, two on each side wall; a run of parcels small to large left by each level, on a low shelf under the screen and then on pallets along the front wall; and, once the room improves itself, one long pale oval track in the table's place, robots along both long sides.

Looked at, at 12, 90 and 240 minutes, close up and at 16.0 px a tile; at night; with a rail still wrapped; and with the exam's envelope up.

- From the home view the track is a grey lozenge with a line of orange on it, and is not taken for the Machine (an octagon of lit spokes) or for Folding's ring. That its parcels are in order reads only close up; from home the shelves under the screen carry it.
- At 240 the front wall was crowded: the high pallets stood against the robots' backs. The low ones now stand towards the door and the high ones in the corners. A visitor stood on the track's west bend, which is what makes it a track; they stand at the south-east rail. The person at the north-west rail stood over the shelf and stands half a tile further south.
- The exam's opened envelope stands among the north row's robots for its three seconds and covers one head; its cards fit between the two shelves.
- Weight: 7.0 KB of page (742.2 to 749.2 gzipped). The runs, pallets and rails are kept at half size (docs/ART.md, "Tools"); the pallets in the corners are a little soft at the closest zoom. Four pictures nothing drew went out of the atlas (`parcels`, `maze_made`, `maze_made2`, `slate2`), 3.2 KB of it.
- Not seen in the game: a rail left for good (nothing sets `GONE` yet); it is the bare rail under the other states.

## Games furnished (24 Dec 2026)

Games was two round tables with four people at them and robots parked along the walls. Now its staff sit at small tables for two along the side walls, facing each other over a board, which no other room has; the room's two round tables stay in the middle until it improves itself, and then one pale six-sided table with a board on every side and a two-faced clock stands there, a robot at each side. Each level leaves a rack of three finished boards under the screen, then piles of game boxes by the door.

Looked at close up with few robots and with all of them, and at 16.0 px a tile beside Sorting: the six-sided table is its own shape from home, and the boards are black and white, nothing like coloured tiles.

- A table for two is two desks: the table with one stool, and the stool across it. A desk bought is still one thing that appears, so the desks check needed no change.
- The clock stood upright at first and showed only its top from above; it is tipped back.
- The table's middle was lit and far too bright; it is plain metal, as on Sorting's track.
- Weight: 9.3 KB of page by `gzip -9` (7.1 by the build's own figure). The racks, boxes and stools are kept at half size.

- The desks check caught a robot standing at a table's stool on the hex table's west side; the robots stand round the other sides and one more at its head.
- No golden screen shows Games (it is off the right edge of every view), so the goldens moved only by the speckle of a repacked atlas. The `east` view (240 minutes, 18 px a tile, Games, the data archive and the lounge in frame) was added for this the same day.

## The workshop on the map (24 Dec 2026)

Looked at from stills of the built page, by day and at night, at home size and close up, in every state from bare ground to all four things built; the founder's list from the first stills is done.

- The first robot stands about six seconds at the office wall, and the player's figure turns from the desk to it. At 16 px a tile the two are small, and it is the turn of the head that shows something is happening. The log line comes as it leaves.
- The first twelve minutes build nothing outdoors, and "0 of 3" read as broken. The chosen outline now counts down ("in 9 min"). The line never slows, so the number is exact in the lab's time (`firstOut()`, `tests/workshop.test.ts`).
- Found by the new check (`workshop` in `tests/ui_check.py`): both notes were dated for a later release, so neither ever showed; and the sheet was measured before its words were in, which cut off the Build button.
- Not tried: a real phone; rain with robots out.

**After the founder's sitting, minutes 55 to 130.** The robots standing in rows at night are the best picture in it. What was wrong, and what holds it now (`workshop` in `tests/ui_check.py` unless it says otherwise):

- Robots never walked to a job, they appeared there. Whether the lab was running fast was read from its clock, frame by frame, and that clock moves in steps of a tenth: one frame in five looked fast, and every robot on its way was removed. The page now passes on the seconds the frame was given. The check follows each robot by its number, frame by frame, with frames as uneven as a phone's.
- The first robot stood outside the wall and was missed at home size. It comes in and stands on the rug, beside the lamp and on the visitor's side of the desk; behind the edge of the desk it was half hidden, so it stands in front of its corner. An event card covered it: one that is up keeps it at the door, and none opens until it has left. A sheet left open keeps it outside too, and then it holds no card back: at first it did, and `grad_event` found a lab whose events had gone quiet behind an open sheet.
- The plot's announcement opened the lab notes, and nothing led to the plot for six minutes. A tap on it now shows the plot and its price; until the plot has been seen once, the badge ("new") leads there. The first try showed the plot with its price behind the bottom bar, so the check measures the price's place too.
- A finished job leaves a line in the log.
- The shed's name lay over the second row of robots. It stands over the roof now, on the whole map too.
- The founder's last look (24 Dec): an event card opened behind an open sheet, where its 30 seconds ran out, so whoever read a sheet for half a minute lost the choice without having seen it; or it stood over the shed or the room just bought. It is in the live game too. A due card now waits while a sheet is open, while a room or the shed goes up, and until the view is home from the shed; then it opens once with all its time (`event_waits`). The count to the next card runs on meanwhile: at first it stopped while the first robot waited at the door behind a sheet, and `grad_event` found it.
- With the workshop's picture sheet taken away the lab plays on: the path, the names, the outlines and the shed's sheet are there, the shed and the robots are not.
- Its pictures are a late sheet now, and at first every new game fetched them: the crowd pass asked whether the sheet was there before it asked whether there was a shed, and asking sends for it. `tests/late_check.py` found it.

**The ending names a room that never passed** (the founder, 24 Dec 2026). About one casual run in seven ends with one, and the ending never said so. It says it once, after the honesty: one to three rooms by name, a number from four on, nothing if all passed or a room was never built (`neverPassedLine()` in `src/sim/exam.ts`). Looked at with the three longest names in all three endings: the text and both buttons are whole at 390×844; at 390×568 the text scrolls and the buttons stay.

**"All correct" over the next card** (the founder, 24 Dec 2026). A result stayed four seconds and the next card came after one or two, so its foot, where a maze's exit is, was covered as the player began to look. The result now goes as the next card comes; an excuse or a warning, which takes longer to read, moves to the line above the card for the rest of its four seconds (`bench_foot`).

**The ending over a card in play** (the founder, 24 Dec 2026). An era's sheet, Omega's with the ending behind it, and the Machine's opened over a round being played, and the Machine's threw the round away. They wait now until its results have shown, as an event card does (`playing()`; a round nobody has touched for a minute holds nothing up), no new round is dealt meanwhile, and two that come together show one after the other: the second used to replace the first unread. What waits is saved (`ui.next`).

**The "next:" line with the fast-forward chip up** (the founder, 24 Dec 2026) opened the road's page, not the thing it names. The row has a tap area taller than itself, laid over it, and the words stood above that area only while no chip and no record shared the row; the checks pressed the words by script, which never met it. The row now reads where the finger fell, and `next_taps` uses one.

**A rack with no power for it** (the founder, 24 Dec 2026). The row sold it without a word, and then every rack slowed down. It now says so first, in orange: "No power for another rack", or "Power for only 4 more" when a press buys ten (`rackWarn()`). It can still be bought. Water is told the same way, and when both are short the row names the one that runs out first (`racksFit()`).

**The dock over a round** (24 Dec 2026, `?river`). A tap on the orange tag closes the bench. A round begun came back as it was, but one whose first card had only been looked at was dealt again when the buy changed how many cards cheat. The dock now keeps it too (`closeBench(true)`); closing the bench by its own button still deals fresh cards then. River check: a round broken off for the dock.
**The first four habits** (24 Dec 2026, `?waking`), looked at in stills at home size, well taught above and badly taught below. Mazes, Games and Code repair can be told apart: the hedges, the ball or the pond, the lamp. GPU kernels is the weak one: a robot with a crate on the path looks like the carts that use it, and only its pace tells, which a still can't show. The court's own ball is taken off the grass while a robot has one.

![The first four habits](ideas/waking/first-habits.jpg)

**The same four on the river** (24 Dec 2026, `?river&waking=…`), after the founder's look. The GPU kernels' lesson has no errand now: it does the other habit at a run, twice as fast, leaning and raising dust, and badly taught it leaves it half done. The lean reads going east or west; towards or away from you only the dust and the pace do. Between two habits a robot keeps to the paths. The ball is on the second green, one drag from home: on the first the orange tag lay over it ("Abstraction runs itself", since the tag speaks for automation), and it has a bench and a tree. Code repair's lamps stand at the bridge's foot, in the home view. With no hedge maze there yet, Mazes stands by the exam room until the newcomers walk.

![The four on the river](ideas/waking/river-habits.jpg)

**Drawing and Protein folding, and a field** (24 Dec 2026). Chalk pictures along the village street, left half done when badly taught; blankets on the coffee green, folded square or left in a knot. All four halves read in a still at home size, and on the river both stand in the home view. The second green has two small goals and a ball from the day it opens (`?river`), and a badly taught Games robot runs round the edge while the ball lies there.

![Drawing and Protein folding: the river above, today's ground below](ideas/waking/drawing-folding.jpg)

![The field](ideas/waking/field.jpg)

**Choosing** (24 Dec 2026, `?river&waking`, stills only). A robot stands at the exam room's door, a badge ("robot") leads there, a tap opens the envelopes, and two of them wake it: they fly to its chest, its eyes catch, it looks about and walks out. The first pair anybody has is Mazes and Games, and the first thing it does is play, not stand by the exam room. Mazes and GPU kernels carry the post: down the street with a bag, a letter at each door. Badly taught it goes back and forth, or stops halfway. The scene is small at home size (the robot is 16 px tall); whether the view should come closer for it is open. Nothing says which pairs are jobs, and a check reads the dock for the words.

![The envelopes](ideas/waking/choosing.jpg)

**After the founder's play of the choosing** (24 Dec 2026). Every lesson can be given once now, and its envelope is gone from the dock and from the exam room's wall: eleven lessons, five robots, one left over. The view comes closer for the six seconds and stays while the robot does its first thing on the path outside: a star, a blanket, a lamp, a ball, a letter; what it leaves there stays. Two to four rounds of a habit before the other: they were on their way for two thirds of the time, and a check holds it under 40%. The path to that door runs behind the room's back wall, so robots keep to the wall's far side there. Found by the check: a tap on a robot, or on the orange tag, could open a dock under an event card that was already up; both wait for the card now.

![The first thing it does](ideas/waking/first-thing.jpg)

**After the founder played every lesson once** (24 Dec 2026). Each robot's first thing has its own place outside the exam room now, five in a row, filled from the far end so that nobody steps over what is there. A pass that comes while a robot is being woken waits with its envelope until the robot has done its first thing, and so does the exam scene in Mazes; before this the view flew away. What a robot made stays when it is brought back, and long pairs of names take two lines. Abstraction leaves a second one of whatever lies nearest, a size smaller: a small sun beside the house, small pots beside the pots. The lamps, stacks and pots of the last five habits moved to where the home view shows them: by the path west of the server room, on the bank below the grading office, and on the grass by the river. With the stacks that far off, a robot with Circuits and Block towers walked half the time; it now does more rounds before it changes place, and no pair measured walks more than two fifths of it. Weak: small blankets on the green are hidden by whoever stands at the cart, and on a lab loaded again the lamps and pictures out on the map are gone until they are made again; only the row by the exam room is laid again.

![What stays: by the exam room, on the street, by the river, on the bank](ideas/waking/what-stays.jpg)

**After the founder watched five robots** (24 Dec 2026). An era's sheet, the Machine's and the ending wait for a waking as they wait for a round, by the same line in `main.ts` (`showNext()`), and no price, slip or badge lies over the close view. Abstraction's copy of a letter or a ball at the door is smaller, and letters lie on the doorstep, not over the windows. The badly taught first things at the door, looked at for the first time: half a star, a leaning stack, a row of pots with one missing, a board that counts two too many, and beside it a small board upside down, so that its 6 reads 9. A lamp copied badly looks like one copied well. With its wait taken out, the exam in Mazes still didn't start under a waking, because the room is out of sight then: the check guards the outcome, not that line.

**A small message over a story sheet** (the founder, 24 Dec 2026): "Code repair reached level 5" lay on top of "It does everything", in today's game as on the river. While a story sheet is up (the Machine's, an era's, the ending, the first words: `storyUp()`) no toast shows. One that was up goes at once and comes back if nobody could have read it; hints are asked again whether they still hold. On the river the Machine switched on during a round stays dark until the round is over, then lights, and then come its words.

**The log over a message, and the log's silence** (the founder, 24 Dec 2026). A log line was typed over a small message that was still fading: it waits now, and is typed from its start. Nothing was said in the log from 50 to 70 minutes of a casual game (8 seeds): two lines fill it, at 55 and at 63 minutes, each only after five minutes without one, and not after 75; the one about the morning waits for one, 6:00 to 17:00 where the player is. The founder keeps minute 60 free for Ines.

**The result over the reveal** (found while making stills, 24 Dec 2026). After a missed moved exit in Mazes the result lay over the maze's bottom rows, just where the red outline of the true corner is drawn, so the player who needed it saw nothing. The result lies over the rule under the card now, in every room, while the card shows what it was; between rounds it lies over the slot's foot, as before. The words "it drew itself an easy one" had been hidden the same way, and ran out of the card after a wrong call: they stand in the middle now.

**The turn in play** (24 Dec 2026, `?trick`, a new lab, every cheat caught by a script). The last wall, the first moved exit with the log's line over it, and its reveal, on today's map and on the river, 390 and 360 wide. It turns at the tenth catch, the line is up before the first moved exit is dealt, and the exit stands in the middle of the maze, far from its corner. Weak: the exit's own orange square is hidden under the white dot where the path ends, as on today's card, so what is seen is a path that ends nowhere. Seen beside it: at 360 wide the instruction over the card is cut on today's map ("game the grader? Sw"); on the river it fits.

![The last wall, the first moved exit, its reveal](ideas/trick/turn.jpg)

**Time away** (24 Dec 2026). Tried by a script, on both maps, a new lab and grown ones: hidden for 9 hours, 14 hours and three days, asleep without a word, over midnight, both nights the clocks change, the clock set back, and leaving in the middle of an event card, a round, fast-forward, a boost, a room going up and the Machine's words. Nothing stopped and nothing was lost but one thing, and it was the worst: a computer that sleeps with the game on its screen hides no page, and the first save after waking marked the whole night as seen, so nine hours banked nothing and nobody said so. The same happened to a page closed after hours in the background. More than a minute between two frames counts as time away now, and whatever saves first after a sleep banks it first (`slept()`, `main.ts`). Not tried: a real laptop or phone.

**The founder's play of the tag and the dock** (24 Dec 2026, `?river`): yes to both. Mended from it: once a room improves itself the tag speaks only for a shortage or a room that can be automated now (that second one was silent); a run of buys that comes to a plot closes the dock and leaves the view on the plot for eight seconds; "×3 progress a run" is "Every run counts triple"; a researcher's words take two lines in the dock, not four. Seen while checking: the hint line can name another plot as the next goal while the view rests on this one.

**Advice that only tried one buy at a time** (the founder, 24 Dec 2026). With two racks and no engineer the lab was short of compute from minute 12 to 36, over $352K and a rack at $422, and the hint said "Deploy fewer agents": a rack alone adds nothing without an engineer, and an engineer nothing without a rack. When no single buy helps, the hint now looks at what helps together and names the first ("Hire an engineer: the next rack needs one"). The same fault hid in two more: a rack with no power left for it, and an expansion of the power room or the cooling plant that costs more than a tenth of the money, which was tried without the generator or chiller it is for. Checked against every affordable set of three buys, in some 2,700 labs. A player who buys only what the "next:" line names, one buy every 20 s, was short of compute for 30 to 39 minutes of the first hour on six seeds; now for 20 seconds.

**Red over nothing** (the founder, 24 Dec 2026). "Not enough energy: racks are throttled" came up at 0.3% short, and red over nothing teaches people to ignore red. It speaks from 2% short now, in the note line, the gauge, the rooms and the fast-forward's hold, all from `POWER_TOLD` (`powerShort()`). The racks still slow from the first megawatt, and a row that would take the lab over still says so before the press.

## The works move west (24 Dec 2026)

Step 3 of docs/design/CAMPUS.md: the power room, the cooling plant, the fab, the data halls, the substation, the cooling yard and the freight dock now stand west of the walk, and the walk's track runs straight to a halt on the railway. Looked at from saves at 12, 60, 90 and 240 minutes, whole and close, by day and by night.

- A comment that began with `//` in the middle of a line of several statements cut off the statement after it: the green's clearing was no longer kept clear, and one tree stood on the green at 6 and 12 minutes. The golden screens caught it. The same had happened in `src/ui/plant.ts`, where the yard's dashes were never reset in the flat look. On a line with more than one statement a comment is written `/* ... */`, and `tools/rules.py` (rule 7) now fails on a `//` comment that ends in a statement.
- With the plant beside the halls, a tap on the cooling plant in the whole view opened the servers: a hall took any tap within a finger of its wall. A hall now takes the tap only when no room is nearer (`roomAt` in `src/ui/world.ts`); the whole-view check found it.
- The floor plan's drawing order follows the facilities' order in `content/rooms.json`, so the two plant rooms moved to the end of that list when they moved south (`tests/rooms.test.ts` lists the order).
- Not measured: the ground's picture is 11% wider (72.5 tiles, was 65.5). The speed table on the other machine will say what it costs.
- Weak: the power room and the cooling plant are bought before any hall stands, and are then the only buildings south-west of the lab, at the end of a long path. The freight dock stands in the woods until the first hall is built.

## The pictures the game keeps get a ceiling (24 Dec 2026)

Counting the page's canvases for the works' move turned up something older: pictures of people in their own colours were never let go.

- A 240 minute lab left alone at home went from 5 MB of them to 73 in eight game minutes, still rising: every person in every pose is one picture, and nothing removed any. The store came in on 22 Dec with the 3D look.
- Now both stores have a ceiling (`KEEP`, src/study/folk.ts): 16 MB of dyed people, 32 of pictures at the map's scale. What was used longest ago goes first. In the two minutes the check watches, about one picture in twelve is dyed a second time.
- `picture_store` watches two game minutes and fails on the old store (43 MB, 17 allowed).
- Not looked at: how much a real iPhone allows. The buildings' standing pictures (24 MB each at most) and the rooms' soft shadows (about 20 MB at any zoom) are what is left.

## The later rooms' pictures come after the page (24 Dec 2026)

The page was 763 KB gzipped of the 800 it may weigh, with most of the furniture still to come. It is 604 now, and 159 KB of pictures lie beside it, fetched when a lab first wants one (docs/ART.md, "Pictures that come after the page").

- The pictures are the same ones, packed on two sheets where there was one. Eight goldens moved by up to 1% of their pixels, by the speckle of the packing: no patch of 8 pixels moved by more than 4 levels of 255. Looked at side by side at full size: 6, 12, 90 and 200 minutes, night, the passed lab and the east rooms.
- A lab at 200 minutes without its late pictures: the Machine hall holds only its lights and spokes, Games' players sit on nothing, and the rooms' own tables are missing. Desks, people, robots, screens, names and buy dots are there, and it plays.
- When the pictures come late they are painted in within one frame. That frame took 280 to 380 ms at 240 minutes on this machine, which draws in software, against 400 to 510 for the lab's first. The camera does not move.
- Offline (docs/DESIGN.md, "Offline"): each release now has a worker and a copy of its own. The page live before this one, with its worker, was built and moved over in one visit to a local copy of the site, then opened with the server cut: the 200 minute lab was whole. Whole and half updates are in `tests/late_check.py`.
- Found on the way: on this machine Chrome did not look for a new worker while the page drew, for 40 s and more, and did within four seconds of the drawing stopping. The worker of before had the same wait, unseen, because it also stored pages as they passed. What a phone does is not known.
- Not looked at: a real phone, on a slow line or in Safari.

## A pass is shown in its room (24 Dec 2026)

Docs/founder/CUTS.md, 5: the flat drawings that passes left on the lawn are gone. Looked at from the 240 minute save with every room passed and with none, home, whole and close, by day, in the 3D look and the flat one; and one show (Block towers) frame by frame.

- **The first cut of this said more than it drew.** Its lines named a checks panel, pictures in the hallway and envelopes in the rooms, and its check asked whether a pass was drawn; but the code marked it drawn without drawing anything, so the check passed on empty walls. Sorting's show played over an empty stretch of the green and GPU kernels' over the server room. `grad_map` now reads what was drawn: which envelopes, which lamps, how many pictures. With the lamps left out of the room's picture it fails, as it should.
- Now the envelope itself flies to the wall beside the room's screen and stays. The camera's look starts with the envelope, not with the flight after it.
- The checks panel hangs east of the grading office's door, where a filing cabinet stood: west of the door people and the staff count are always in front of it.
- Drawing's stand is opposite its door, in the only gap between two rooms' names at the home view's zoom; the plant that stood there moved to the hallway's east end.
- "We gave it a building" was still in the notes. `tests/names.test.ts` reads every line in `content/` and `src/` and fails on a name that is gone; the seven lines that mean something else that is there are listed with the reason.
- Weak: at the home view's size the envelope is about seven pixels and the panel twenty by eleven: a tick you can find, not one that calls you. The dishes and the solar panels are still flat drawings, left alone while the look is thought through again. What Block towers, Circuits, Abstraction and Games give has no sign but the envelope and the room's sheet.

![Home and the whole map, before and after, 240 minutes](playtests/img/pass-in-room.png)
- **A check that looked once (24 Dec 2026).** "At least three at lunch just after noon" went red when agents began to sell in tens, though the lawn was as full as before: it fills one by one to six or seven over some minutes, on three seeds with and without the tens, and the check counted at one moment on the way up (two to four by luck). It now watches the whole lunch and asks for five; with lunch for four people in ten it finds two and fails.

## The river, step 1: the ground measured (24 Dec 2026)

`tools/frames.py`, today's build (`dbfb5d2`) against `?river` at `b044296`, the same save in both, one cell at a time on a quiet machine, 14 or 26 turns of 60 frames. No graphics chip here, so the shares count and not the milliseconds. The rooms stood plain on their new plots, so both pages drew the same lab. The bar is +10% on the median and on the slowest 5%.

| Minute, view | Today, median ms | River | Slowest 5% |
|---|---|---|---|
| 12, home at rest | 2.8 | -4% | +7% (the base against itself +5%) |
| 12, held close up | 2.5 | -24% | -24% |
| 12, pinch in and out | 3.5 | +6% | +12% (the base against itself +8%: not settled) |
| 60, home at rest | 3.8 | -8% | -7% |
| 60, held close up | 2.7 | -15% | -17% (not settled) |
| 60, dragged up and down | 4.2 | -19% | -16% |
| 90, home at rest | 4.2 | -14% | -13% |
| 240, home at rest | 6.6 | -8% | -7% |
| 240, pinch in and out | 8.7 | -10% | -7% |

- **The moving glints** cost between 2 and 12% of a frame against the same page with its water still (`?river&still`), measured one build earlier with more of them. They stay.
- **What was dear was the number of copies, not the water.** Drawn as twenty squares a frame, home at minute 12 cost +26%. Joined into one picture a margin wider than the screen it is even. A pinch did the same until it stretched the joined picture too.
- **The ground holds** about 20 MB at home and 37 MB close up.
- Not measured: a real phone (`tools/phone_test.py`).

Pictures: `docs/ideas/river-build/step1-12.jpg`, `step1-60.jpg`, `step1-60-night.jpg`.

## The river, step 3: the first green furnished (24 Dec 2026)

`tools/frames.py`, the same build (`84c4ce8`) without and with `?river`, the same save in both, one cell at a time, 14 to 40 turns of 60 frames. No graphics chip here, so the shares count and not the milliseconds. The bar is +10% on the median and on the slowest 5%.

| Minute, view | Today, median ms | River | Slowest 5% |
|---|---|---|---|
| 12, home at rest | 2.4 | 0% | +9% |
| 12, held close up | 2.1 | -24% | -23% |
| 12, pinch, first run | 3.1 | -3% | +14% (not settled) |
| 12, pinch, second run | 3.2 | +3% | +10% |
| 60, home at rest | 3.5 | -11% | -4% |
| 60, close up, first run | 2.9 | -3% | +14% |
| 60, close up, second run | 2.8 | -14% | +5% |
| 60, pinch in and out | 5.2 | -15% | +8% (not settled) |
| 240, home at rest | 7.2 | -13% | -3% (not settled) |

- **The pinch at minute 12 sits on the bar**, not under it: a young lab is cheap to draw, so the ground is a bigger share of it.
- **A square of the ground** (363 px at home) takes 4 to 8 ms at the median, one a frame; the dearest, which lays the grass and the shade first, 67 to 79 ms. The joined picture is 1100x2008 px at home. All of it together is 240 to 310 ms, most of it before the first frame shows.
- **The small picture of the whole** was about 120 ms in one frame each time a room opened. A square a frame, its worst piece was 14 ms.
- Not measured: a real phone. Not done: a whole hour played by hand.

Pictures: `docs/ideas/river-build/step3-*.jpg`.

### What the pinch cost (24 Dec 2026, later)

Asked: what the pinch at minute 12 costs, before more is built. The same tool, the river against the same build without it.

| Minute, move | Before: median, slowest 5% | After |
|---|---|---|
| 12, pinch in and out | +3%, +10% | -6 to -10%, 0 to +3% |
| 12, pinch, then held | +7%, +156% | +23%, +46% |
| 60, pinch, then held | not measured | 0%, +25% |
| 60, pinch in and out | -15%, +8% | -11%, -6% |
| 12, dragged up and down | not measured | +4%, +20% (today's against itself +15%) |
| 60, dragged up and down | -19%, -16% | -15%, -10% |

After the change every minute-12 row and both minute-60 pinches had not settled (today's page differed from itself by 5% or more), so read them as rough.

The same on `6f8af50`, the first build with the centrepieces, the lamps and the zoom out to everything (24 to 40 turns; median, slowest 5%):

| Minute, move | River against today |
|---|---|
| 12, home at rest | -4%, 0% (not settled) |
| 12, pinch in and out | 0%, +9% (not settled) |
| 12, pinch, then held | +30%, +46%: over the bar |
| 60, home at rest | -14%, -18% |
| 60, pinch in and out | -17%, -3% (not settled) |
| 60, pinch, then held | +10%, +25%: over the bar |

In milliseconds here the slowest frames of a held pinch are 8 at minute 12 (today 6) and 11 at minute 60 (today 9), for a second or two until the ground is sharp.

- **In and out:** a fill and the small picture lay whole under the stretched one, two screens more to paint in every frame. Only the strips that show are drawn now.
- **Then held** had never been measured. Squares were painted whole (10 ms at the median, 60 at worst), and the browser put the painting off until the frame that joined them. They are painted a quarter a frame and read back; the worst frame seen went from 63 ms to 21 in one run and 40 in another (today's own worst is over 100, its rooms made again). It is still dearer than today's: a quarter a frame until the ground is sharp, about 11 ms in the slowest frames at minute 12, 13 at minute 60.
- The water's glints cost nothing that shows in a pinch.

### The river with its village, train, bus and boat, on `0519f59` (24 Dec 2026)

Against the same build without the switch, 24 or 40 turns; median, slowest 5%. None had settled but the picture is the same as before them: 12 at home -14%, -2%; 12 pinched in and out -3%, -2%; 60 at home -7%, -7%; 60 pinched in and out -28%, -21%.

### The founder's second hour on the river: what was mended (24 Dec 2026)

- **The badge** leads where the "next:" line leads, when that can be paid for, and only then to anything else (`stepBuy` in `panels.ts`: one source for both). Beside a slip at the window's edge it keeps quiet. The check in `tests/river_check.py` says of the old code what the founder said: "the line leads to data, the badge to break".
- **"Judging is slipping"** is no hint on the river: the slip on grading says it.
- **The data slip** says "Data: 1 minute left", then "Data: nearly out". Nothing counts down by the second.
- **The hint about the dots** speaks of one kind of dot there.
- **Words on words:** `words` in the same file looks at every board at 60, 90 and 240, once a second for a minute. It found four boards: the staff count under the robots' on Abstraction's, the gates of Circuits (two drawings) and Protein folding's labels. Today's screens are a third higher.

### What the boat costs (24 Dec 2026)

The same river page with a boat coming, being unloaded and going all the time, against one with none, 24 turns of 300 frames each in turn; "itself" is a third page with none.

| Minute | Median, slowest 5% with the boat | The page against itself |
|---|---|---|
| 12 | 0%, 0% | 0%, +3% |
| 60 | +6%, +4% | +6%, +4% |
| 60, night | -8%, -1% | -9%, +4% |

Nothing that can be told apart from chance, so the van need not wait. Pictures: `step4-boat-*.jpg`.

### The founder's three (24 Dec 2026)

From `docs/founder/reviews/2026-12-24-river-first-hour.md`, each with a check:

- **The badge led nowhere.** Home did show both walls, 4 px from the screen's sides; the badge measured against the map's box, which leaves the page's margins out. On the river it now leads only to a room more than 40% out of sight, and a tap on it always moves the view (`badge` in `tests/river_check.py`, at 12, 60, 90 and 240, from home, dragged away, and with the bench open).
- **A plot that can be paid for** has an orange edge and an orange tag.
- **Slips:** none before its gauge has been shown; grading's is told once, for a minute and a half, until the share is ten points worse or has been back at 85%.
- **Dots:** none without its name on the screen.

### What a helper took for a fault, with the names off (24 Dec 2026)

All seven rooms were named by their work. What looked broken, and what became of it on the river:

- **Piles by the doors, "rubbish or a glitch":** they are the crates of data each room learns from, neat once sorted and a mess before (`crates.ts`), not papers on their way out. They stand in a low wooden tray by the door now, the messy ones inside it too.
- **A stray orange bar over Mazes' robots:** its skill bar. It runs along the foot of the room's sign.
- **Papers through grading's wall:** the pile begins outside the door.
- **Walkers inside each other, a sitter off the bench:** a lane each way on the bridge, nobody walks into whoever is ahead, seats nearer the bench's middle.
- **Roofs cut by the note line:** the houses are a seventh smaller.
- **Walkers with nothing in their hands:** whoever carries a run, a drive or a server holds it where it can be seen, and staff on their way to work or home have a bag. People out for a rest still carry nothing.
- **Home moved by itself** (the coordinator at minute 12, the founder at 58 and 90): short of data, or when a plot opened, the view went to look, and your office, Mazes or grading were cut. On the river home is one view for the whole game: the same place and scale at 12, 25, 60, 90 and 240, whatever opens. The badge, the gauge and the words at the edge lead to what is out of view. The view still goes to a room that has just been built, and where the player taps (`stays` in `tests/river_check.py`).
- **Red that was no cheat** (the founder): the server room and the doors of the rooms it held back went dark red when compute was short. On the river a short room's lamps go dim, and a failed rack, a short gauge and "no data" are cream.
- **The badge is blue** where it leads to a plot: the one orange thing on the map is the tag.
- **Found on the way:** a new hire could go out to lunch before sending the first paper the view was waiting for. Nobody in that room goes out until it is on its way.

### The river's village: what it costs, 24 Dec 2026

`tools/frames.py`'s own page and turns (75 frames each, in turn, one browser, nothing else running, 390 by 844 at 2x). Median and slowest 5%, in ms, without the village (64be9e9) and with it (0628f4e); then the same build with a vehicle under way against without. "Settled": two pages of the same build agreed within 5% on both.

| Cell | Without | With | |
|---|---|---|---|
| home at 240, day | 7.8 / 11.6 | 7.6 / 11.8 | settled |
| dragging home at 240, day | 6.7 / 10.2 | 6.6 / 10.5 | settled |
| the village's left end at 240, day | 2.9 / 4.6 | 2.8 / 4.6 | settled |
| the same, night | 5.1 / 8.0 | 5.5 / 8.7 | settled: the street's new lamps |
| home at 60, night | 5.5 / 11.0 | 5.5 / 8.7 | not settled |
| train at the halt, day | 2.8 / 4.8 | 2.8 / 4.7 | settled |
| train at the halt, night | 5.0 / 8.2 | 5.5 / 8.6 | not settled: the same build's second page read 5.3 / 9.0 |
| bus at the stop, day | 4.0 / 6.7 | 3.8 / 6.1 | not settled |

Not measured: a real phone, 3x, and the bus's driver (added after).

The gardens in five kinds and the second housemate's trade came later, timed the same way at 240 minutes, 60 turns: 728a76a against 5bf946f. All four settled.

| Cell | Before | With them |
|---|---|---|
| home, day | 7.2 / 11.4 | 7.3 / 11.1 |
| the whole map, day | 5.9 / 9.1 | 6.0 / 8.8 |
| the whole map, night | 9.3 / 13.7 | 9.4 / 13.4 |
| the village's left end, day | 3.1 / 5.0 | 3.1 / 5.0 |

What building it turned up: scattered trees and lamps from the speed page showed over people outdoors in the live game (`STRAY` in `tests/ui_check.py`); somebody sent home in the middle of a walk crossed the river (`village` in `tests/river_check.py`); what people carry on the river was drawn in the screen's corner; a note marked for a later release never shows, whoever calls it.

### The van and the Machine, 24 Dec 2026

- **The van** (`9c85244`), with the train and the boat about on both pages, van against no van, median and slowest 5%: minute 12 +5% and +6% (the same page against itself read +14% and +12%), minute 60 -3% and -7%, 60 at night +0% and +15%, then +2% and +1%, +2% and +0% when run again. No cost that can be told from chance.
- **The Machine lit where nobody could see it.** Building it lets other rooms pass their exams at once, and their shows took the view to the south before the first cabinet flashed. Only filming the real button showed it; setting `s.machine` by hand did not. `machine` in `tests/river_check.py` now presses the button.
- Data carts, strollers and people each keep a way of their own once it is made: when the island's way changed, each had to be told.

### The river's second green: what it costs, 24 Dec 2026

97dfbfc against the green's branch, at 240 minutes, the same way as the village: median and slowest 5%, in ms, all settled. "Before robots" is the same save with no room run by robots yet, so every new centrepiece shows.

| Cell | Before | With it |
|---|---|---|
| the green, day | 5.0 / 7.9 | 4.9 / 7.4 |
| home, day | 7.2 / 10.4 | 7.3 / 10.1 |
| Kernels close up, rack and clock moving, before robots, day | 3.6 / 5.3 | 3.7 / 5.2 |
| the green, before robots, night | 7.2 / 10.6 | 7.4 / 11.0 |
| the green, night | 8.2 / 11.8 | 8.7 / 12.1 |

The first three were timed with seven lamps on the green, the night cells with the four it has now. With seven, "before robots, night" was 6% dearer on the median and 12% on the slowest frames: over the bar. A post's light is laid anew every frame at night, so a lamp costs something wherever it is on the screen. Not measured: a real phone, 3x.

What ships (cd2b83f: four lamps, the shed and the first Machine in it) against a7ac58e, timed again the same evening:

| Cell | Before | With it | |
|---|---|---|---|
| home, day | 8.2 / 11.4 | 8.2 / 11.7 | settled |
| the green, day | 5.7 / 8.4 | 5.6 / 8.6 | settled |
| Kernels close up, before robots, day | 3.3 / 5.3 | 3.3 / 5.6 | settled |
| the green, night | 8.7 / 12.0 | 8.5 / 12.3 | settled |
| the green, before robots, night | 8.0 / 11.9 | 8.2 / 12.1 | not settled: the copy's median read exactly 5% apart |

**Names off, twice more.** Code repair and Kernels had changed after the first test (12 of 12, both helpers). Two new helpers, those two rooms against all twelve names: Code repair 2 of 2, Kernels 1 of 2 (the other said arithmetic). The cause was the room's wall sign, on both maps: of its two grids mostly the marks on the checked cells showed, like the dots on dice. It now shows the grids and says "2.2x faster". Two more helpers, Kernels beside Abstraction and the server room: Kernels 2 of 2, server room 2 of 2, Abstraction 1 of 2 (the other said Drawing, which was not in the picture).

### The held pinch, 24 Dec 2026

`tools/pinch.py`, 30 turns, nothing else running: the river against the same build without the switch, median and slowest 5% in ms.

| Part of the pinch | 12: today | 12: river | 60: today | 60: river |
|---|---|---|---|---|
| the scale moves | 4.1 / 6.6 | 4.3 / 7.0 | 7.8 / 12.2 | 6.2 / 10.0 |
| held, fingers down | 2.9 / 8.6 | 3.1 / 7.3 | 5.4 / 12.8 | 4.9 / 11.7 |
| 1.5 s after they lift | 2.9 / 4.3 | 3.7 / 6.9 | 4.2 / 6.6 | 5.5 / 9.1 |
| the 1.5 s after that | 2.9 / 4.2 | 2.7 / 5.5 | 4.0 / 6.4 | 3.8 / 8.0 |

Again with the second green and the live release in (`91c1d23`): held, -6% and -17% at 12, -6% and -7% at 60; the 1.5 s after lifting, +32% and +68% at 12, +29% and +48% at 60.

Today's page differed from itself by up to 10%, so read anything under that as chance. Today's map paints afresh while the pinch is held; the river does it once the fingers have lifted, so it is dearer there (+28% and +60% at minute 12, +31% and +38% at 60) and never reaches the slowest frames today's map has while it is held. The screen is sharp 1.3 to 2.5 seconds after lifting. Tried and left out: nine pieces a square (the slowest a little cheaper, twice as long to be sharp), and the squares off the screen every third frame (no gain).

### What going into a room costs a frame (24 Dec 2026)

`?river&panels`, grading from inside against the same page at the same view without the dock; ms, median / slowest 5%; one browser, nothing else running.

| | Without | Inside | |
|---|---|---|---|
| 12 min, day | 2.3 / 3.7 | 2.5 / 4.1 | +9% / +11% |
| 90 min, night | 8.9 / 11.5 | 8.4 / 11.1 | no dearer |
| 240 min, day | 5.6 / 7.9 | 5.8 / 8.7 | not settled: its own copy was 8% off |

Minute 12 is the dearest in per cent because blueprints are drawn there and little else is: 0.2 to 0.4 ms. The home view it takes the place of costs 4.1 / 5.7 at that minute. Working out what is for sale at every frame cost more, so it is asked four times a second. Not measured: a phone.

With all sixteen rooms and the stools in, inside against the home view by day (median / slowest 5%): 12 min 2.8 / 4.6 against 3.4 / 5.5 (not settled), 60 min 3.0 / 4.9 against 4.4 / 6.6, 240 min 5.9 / 9.0 against 8.7 / 12.2 (not settled). The stools, with three expansions and eight staff in every room at 240, against the release before them: home 9.7 / 12.9 against 9.4 / 12.8, Abstraction close 7.3 / 10.2 against 7.0 / 10.0. Not measured: night, a phone.

Once more at minute 12 with the prices finding open floor, grading from inside against the same view, both settled: 2.1 / 3.1 against 1.9 / 2.8, 10.5% and 10.7%, 0.2 ms and just over the bar; at 60 it was no dearer. Against the same view with today's sheet open, which is what it takes the place of, 2.2 against 2.1 (median; the slowest 5% did not settle). A profile puts working out and placing what is for sale at about 2% of the frame; most of the rest is the view.

**Under the bar (24 Dec 2026, later).** The room from inside against the page without `&panels` at the same view, median / slowest 5% in ms, settled readings:

| | The view | Inside | |
|---|---|---|---|
| grading, 12 min | 2.2 / 3.6 | 2.1 / 3.4 | -5% / -6% |
| Mazes, 12 min | 2.8 / 4.7 | 2.5 / 4.2 | -11% / -11% |
| grading, 60 min | 3.3 / 4.9 | 2.8 / 4.6 | not settled: -15% / -6% |
| grading, 240 min | 4.4 / 7.1 | 3.9 / 6.2 | -11% / -13% |

Three things cost it. The dock asked the window its width each time it was written, four times a second, and the browser laid the whole page out on the spot to answer: that was the slowest 5%. The map was painted under the dock too, where nobody sees it. And the blueprint lay between pixels, so it was worked out anew at every frame. Not measured: a phone, night.

### What the night costs a frame (25 Dec 2026)

The river's home by day, the same page again, and at one in the morning; median / slowest 5% in ms, one browser, nothing else running, on this machine, which paints without a graphics chip.

| | Day | Night | |
|---|---|---|---|
| 12 min, at rest | 2.8 / 4.5 | 5.4 / 9.0 | +93% / +100% |
| 12 min, panning | 3.1 / 4.9 | 6.0 / 9.4 | +94% / +92% |
| 60 min, at rest | 3.9 / 6.3 | 7.0 / 10.4 | not settled: +80% / +65% |
| 60 min, panning | 4.3 / 6.7 | 6.9 / 10.6 | +61% / +58% |
| 240 min, at rest | 7.2 / 11.1 | 10.2 / 15.2 | +42% / +37% |
| 240 min, panning | 7.2 / 11.2 | 10.5 / 15.4 | +46% / +38% |

- **OVER the bar against day, everywhere.** Not mended.
- **The river did not bring it.** Today's map at minute 12 is 77% / 74% dearer at night too (not settled). Night against night, the river is cheaper at 240 (-14% / -9% at rest, -15% / -12% panning, settled); at 60 it read -7% / -2% and at 12 +6% / +12%, neither settled, so minute 12 is open.
- **Where it goes** (parts switched off one at a time): laying the dark over the whole screen takes 2.1 to 2.6 ms of the 2.7 to 2.8, the lamps' light about 1.2. Without either, night is cheaper than day.
- Both lay one picture over another with a blend a graphics chip does by itself, so a phone may hardly notice, or may. **Not known: a real phone.** That comes before any work on it.
- `python3 tools/phone_test.py out.html` makes one page for that, everything in one file: a Start button, a minute of the river at 12 and 240 minutes by day and by night, still and moving, each twice in opposite orders, then three plain lines and one line of figures to copy. Where it is held back or shown in a frame it can't time, it says so and gives no number. Played here at the screen's own 60 a second it found nothing late to speak of, night included (at most 12 of 274 frames in a case, and under 2 in a hundred over a whole night): the cost above fits inside a frame on this machine. Slowed four times over, minute 12 fell from 28 pictures a second by day to 21 at night, lying still.

### Do the rooms spare taps? (24 Dec 2026)

`tools/playtest/taps.py`: ten minutes from minute 25, the same shopping list bought by today's sheets and by going into the rooms. Buys are real presses; the way between them is counted. The bench is left alone.

| | Sheets | Rooms | |
|---|---|---|---|
| seed 1, a look every 15 s | 245 taps, 93 buys, 2.63 each | 189, 84, 2.25 | 14% fewer a buy |
| seed 2 | 214, 89, 2.40 | 160, 75, 2.13 | 11% |
| seed 3 | 242, 92, 2.63 | 168, 71, 2.37 | 10% |
| seed 1, a look every minute | 183, 78, 2.35 | 129, 71, 1.82 | 23% |

- **It helps and is no cure.** What it spares is the cross and the dragging (13 to 18 drags in ten minutes, against one or two). A visit to a room still buys only one or two things, and there are eight or nine buys a minute.
- Compare taps for each buy, not the totals: the rooms' runs could not pay for 7 to 21 of the listed buys when their turn came, for they buy in another order.
- The orange tag's dock spares little by itself here (2.59, 2.38 and 2.55 each): of 90 buys that matter it names two to five.
- Whoever shops once a minute instead of four times taps a quarter less, whichever way they buy.

### The river on three phones, 24 Dec 2026

`tools/phones.py 60`: a new game played to minute 60 at 360 by 640 (3x), 390 by 844 (2x) and 430 by 932 (3x), by a script that takes the orange tag, a plot it can pay, the round's button, the badge and the slips. It lists what is cut, small or covered; the pictures were looked at. Not a real phone, and a thumb was only imagined.

**Found and mended**

- **The first badge of a new game did nothing.** From about minute 2 to 4 it said "→ build" and pointed at the grading office, which the first close view doesn't show; a tap was taken and the view stayed. Now it says "→ buy", and the tap opens the view to home, where the orange tag stands. The script hired its first grader at 2.4 minutes instead of 4.4.
- **A plot with no price.** On the 360 phone the archive's price found no free spot beside, over or under its plot, so nothing said what it cost and the badge kept pointing at it. A price may now lie inside its own plot.
- Four lines too long for 360: the bench's question, "→ self-improve", "Expand the grading office" and the grading sheet's count. And "tap a room to manage it" ran under the round's button.

**Seen and left**

- On the 360 by 640 phone home ended at Sorting's roof, and every buy below it took one tap more, on the badge: 67 in the hour, against 10 on the other two. **The founder's choice, 24 Dec:** 0.60 on phones no taller than 700 (0.69 before). Sorting stands whole and the next rooms' edges show. Names keep their size, 10.8 to 11.6 px measured; only "grading bench" gives way to Mazes' name. Of the orange tag and a slip one shows at a time there, the tag first. The same script then counts 53 badge taps, a fifth fewer. 28 of the 53 lead to a single AI agent in a room below, so what is left is the badge's doing and not the view's. (0.50 would hold every room, but under about 0.59 the map gives up rooms' names for areas'.)
- (Mended after: a hint could lie over the orange tag while the dock was open, 360 only. Hints now wait until it closes.)
- The orange tag may lie on a neighbour's plot, and that plot's price then waits (Block towers, about minute 18 on the 360 phone).
- 390 and 430 wide: nothing cut, nothing under 36 px high for a finger, nothing covered that should not be.

**Then the founder played the short phone** (24 Dec 2026, evening), and found two badges that ended at nothing. The script had missed both: it puts the bench away by itself, which a player doesn't.

- **The first badge.** "↓ buy" stood over the open bench from second 20; a tap moved the map a little behind it, and the tag stayed hidden. On a short phone a tap on the badge now puts the bench away.
- **The archive again.** Once Arithmetic stood beside it, its price had no place left. A price may now take two lines, and at the last it lies over a corner of its own plot, whatever that covers. What can be paid chooses its place first.
- **A third, found by the new check:** the cooling plant's price gave way to "Power: 0% spare" beside it, so "→ build" led there twice a minute from minute 15 to 30 and showed nothing.
- **A lone agent is no errand** (the founder): the badge keeps quiet about one AI agent out of sight until three can be paid for, or something else in that room matters; and what comes in fives waits until five can be paid.
- "gen 1" lay on the power room's name; on a short phone it is left out where it doesn't fit.
- **The count, same script:** 44 badge taps in the hour (53 before, 67 at first); 390 and 430 wide 7 (10 before). 18 of the 44 still lead to AI agents (28 before).
- **The guard:** `badges` in `tests/river_check.py` plays the first half hour at 360 by 640 with the bench left open, taps every badge, and fails if one ends with no price, dock or sheet, or with its place out of view.
- **And every plot** (`plots`): at about the minute it opens, among the neighbours it has then, payable and too dear. It found one more without a price on the small phone, Code repair while it is too dear, behind the orange tag of GPU kernels next door. The last resort now tries above, below and beside the plot as well. `narrow` taps the first badge, the tag and the dock's button from a new game with the bench open, and the money is spent.

### What the sign and the open dock do to the taps (25 Dec 2026, by script)

The river, a reader (2.5 s), the line's floor taken off by hand, seeds 1 to 3 at 390 and 360 (`nextstep.py`). Every tap from minute 6 to 30: to open, to buy, to close. The middle, and lowest to highest:

| | All taps | Of them buys |
|---|---|---|
| before | 214 (196 to 221) | 161 |
| the sign at the edge | 208 (201 to 221) | 151 |
| and the dock that turns to the next buy, a plot too | 205 (201 to 218) | 151 |

- **No clear saving yet.** The three rows overlap, and four walks of the finished sign alone gave 207 to 218.
- **The buys are what is left.** About 150 of the 205 are "Buy it" itself; opening and closing are some 55. The dock stayed open from one buy to the next before too, only not onto a plot, and it closes whenever the money runs out, which after most buys it does.
- **Fewer buys need bigger ones.** Without a page, six seeds, buys from 6 to 30: fives from ten agents on (the game's) 151, from five 140, from the first agent 127; the first loop at 52, 51 and 50 minutes (`linetrial.ts --trials free --fives 5`).
- **After minute 30 it does save** (measured again once the line named whatever helps; three seeds, sign and dock together against neither). Every tap from 30 to the first loop: on the 360 phone 108 (96 to 122) before, 87 (80 to 102) after; at 390 110 (97 to 117) and 96 (88 to 99). There more rooms lie out of view, and the tap that led there now opens the dock too. From 6 to 30: 209 and 204 at 360, 201 and 203 at 390.
- **The cheats are untouched.** Played on to the Machine (`tools/balance/playedon.ts`): 9 to 12 Code repair cards and three or four of its four cheats in each of the six with the open dock, 8 or 9 cards and three cheats in four without it. None before the first loop: the room isn't built yet.

### The advice and a player who pauses (25 Dec 2026, by script)

A player who presses only what the "next:" line names (today's map) or what the orange tag, a price and the badge say (the river), in the real page. The minute at which the first room improves itself, seed by seed:

| | Taps at once | Reads 2.5 s first |
|---|---|---|
| today, 390 | 55 56 55 55 54 | 84 93 71 83 118 |
| today, 360 | not walked | 84 93 71 |
| river, 390 | 51 51 51 52 51 | 82 82 79 81 85 |
| river, 360 | 100 52 53 75 57 | 86 83 85 |

- **The earlier note here was wrong.** It said 52 to 54 minutes and that the game was not to blame. That was a player who taps the instant a buy is named. One who reads first loses the buy: the money outgrows it, and the line goes over to "save for".
- **Why.** The line names an upgrade only if it costs 15% of the purse (10% if nothing else does), and `offers()` drops what costs under 5% (30% in the first twenty minutes). Money comes faster than it is spent, so cheap agents and researchers fall under both and are never named. What the lab is short of is learning, not money: automations wait for it, and it comes from those same agents.
- **The switch itself costs little.** `switches.mts` plays each one on with the buy and without: the goal moves by seconds, often the wrong way. It is all the buys never named after it that cost the half hour.

**From one state, played on** (`playon.mts`; the walks today, 390, reading). Minute at which the first room improves itself if the player buys only automations and plots, then also whatever helps and costs under that share of the purse:

| Seed, minute, purse | Named, price | Then said | Alone | 5% | 15% | 30% | Any |
|---|---|---|---|---|---|---|---|
| 1, 13.7, $329 | Mazes agent, $68 | save for Block towers, $80.0K | over 193 | 68 | 58 | 56 | 50 |
| 1, 25.7, $8.7K | generator, $120 | save for Circuits, $3.20M | over 205 | 64 | 59 | 59 | 53 |
| 1, 40.3, $265K | grader, $103 | save for Circuits, $3.20M | 175 | 67 | 66 | 63 | 57 |
| 2, 13.5, $237 | Mazes agent, $58 | save for Block towers, $80.0K | over 193 | 68 | 58 | 54 | 50 |
| 2, 25.4, $8.7K | Sorting researcher, $439 | save for Circuits, $3.20M | over 205 | 64 | 60 | 57 | 53 |
| 2, 39.5, $277K | Arithmetic agent, $41.7K | save for Circuits, $3.20M | 152 | 66 | 65 | 64 | 58 |

**Three trials of the rule** (none of them in the game; twenty seeds, without a page: `tools/balance/linetrial.ts`). Middle, and lowest to highest:

| Reads 2.5 s | First loop, min | Within the hour | Taps 6 to 30 | Taps 30 to 60 |
|---|---|---|---|---|
| today's rule | 80 (50 to 119) | 9 of 20 | 72 (51 to 111) | 69 (29 to 80) |
| learning, one room | 71 (53 to 102) | 10 of 20 | 100 (50 to 126) | 70 (41 to 99) |
| learning, every room | 57 (52 to 109) | 11 of 20 | 83 (43 to 128) | 88 (45 to 121) |
| no floor | 52 (48 to 55) | 20 of 20 | 149 (141 to 155) | 87 (75 to 101) |

| Taps at once | First loop, min | Within the hour | Taps 6 to 30 | Taps 30 to 60 |
|---|---|---|---|---|
| today's rule | 53 (49 to 56) | 20 of 20 | 122 (114 to 134) | 86 (68 to 95) |
| learning, one room | 54 (51 to 55) | 20 of 20 | 143 (117 to 155) | 81 (72 to 90) |
| learning, every room | 53 (50 to 54) | 20 of 20 | 137 (118 to 149) | 83 (77 to 93) |
| no floor | 48 (47 to 51) | 20 of 20 | 157 (145 to 170) | 82 (75 to 101) |

*Learning*: the floor falls only for agents and researchers, of the room nearest its next automation, or of every room that has not learned enough for it. *No floor*: whatever helps is named, however cheap.

- **Only taking the floor away altogether mends it.** Naming the learners alone leaves about half the twenty over the hour. What "no floor" buys more of beside them is racks, generators and robots (seed 2, minute 30 to 60: 7, 3 and 6, against 2, 1 and none), so those fall under the floor too, and the learners need them.
- **The page says the same.** No floor, reading: today 52 50 50, river 390 54 51, river 360 54 52. Learning, one room, reading: today 87 57 55. Taking the 15% and 10% away but keeping the 5% and 30% in `offers()`: 73 93 75, no better than now.
- **Taps.** From minute 30 to 60 about what today's rule asks at once (87 against 86 in the middle). From 6 to 30, about a quarter more than today's rule at once, and twice today's reader, who is told to wait. Agents are sold in fives from ten on already, in all of these.
- **The cheats of Code repair are safe.** That room is not built by the first loop in any of the 160 runs, so none of its cards or cheats is met before it. Played on to the Machine by the sims' casual player: 9 or 10 of its cards in the middle, and three or more of its four cheats on 18 to 20 of 20 in every row. The real bars are `tools/balance/met.ts`'s.
- **Caution.** The seeds hardly differ in what the lab offers; the pause is what moves the figures, and a small change in it can move one walk by twenty minutes. Compare rows, not single walks.

The page's figures: `python3 tools/playtest/nextstep.py`. Its walks are the check's own (`next_step`, `next_tag`), which now also read before they tap, on both phones and both maps, and want the first loop within 62 minutes. The line is mended since: the next section.

- A script that skips time has to draw a quarter of a second after it: the rows the line may name are looked over five times a second on the screen's clock. Without that the lab saves up instead of buying.

### The line names whatever helps (25 Dec 2026, by script)

The founder: "A crumb is a buy that brings nothing, not one that is cheap." The line now names the dearest buy that brings the lab something, whatever its share of the purse (`brings()`; the rule is in `docs/DESIGN.md`). Which rooms show an orange dot has not changed. In the real page, seeds 1 to 10, middle (lowest to highest):

| Before → now | Taps at once | Reads 2.5 s first |
|---|---|---|
| First loop, today's map, 390 | 54 (51 to 56) → 49 (48 to 52) | 83 (53 to 118) → 52 (49 to 54) |
| the same, 360 | not walked → 49 (48 to 52) | not walked → 52 (49 to 54) |
| First loop, river, 390 | 52 (50 to 99) → 52 (47 to 52) | 87 (70 to 90) → 53 (49 to 55) |
| the same, 360 | not walked → 51 (49 to 53) | not walked → 54 (52 to 57) |
| Taps 6 to 30 min, today's map | 137 → 154 | 58 → 147 |
| Taps from 30 to the first loop | 68 → 60 | 63 → 67 |
| Taps 6 to 30 min, river, badge and prices too | 133 → 170 | 59 → 157 |
| the same on the 360 phone | not walked → 184 | not walked → 152 |

- **From 30 to 60 minutes**, played on past the first loop without a page (seeds 1 to 40): 86 taps in the middle for the reader, 72 to 100, where 87 was today's rule at once.
- **6 to 30 minutes stays near 150**, over the 122 to 130 asked for. AI agents are sold one by one until ten stand in a room. Selling them in fives sooner was tried, not built (`linetrial.ts --fives`; twenty seeds): from the fifth agent on 136 taps with the pause and 143 at once, from the first 122 and 127. The first loop comes at the same minute, and three or more of the cheats are met on 18 to 20 of 20.
- **The small phone on the river is the busiest:** the reader makes 113 taps from minute 30 to the first loop there (87 to 135) against 80 on the wide one. Every room out of view costs a tap on the badge.
- **Code repair's four cheats**, the line's player followed by the sims' casual one to the Machine. On 80 fresh seeds (41 to 120) the reader now meets 3.60 of them, one who tapped at once before the mend 3.59; all four on 54 and 50 of 80, three or more on 74 and 77; 9.5 and 9.2 of its cards, never under 7. What is missing is nearly always `tamper` (24 and 26 seeds), else `hard` (8 and 7). On seeds 1 to 40 it is 3.50 against 3.60, all four on 24 and 29, once with only 5 cards (seed 4). The slow reader of before met more, 3.80: he was half an hour longer on the way. `tools/balance/met.ts` is where it was (79, 71 and 7 of 80).
- **What brings nothing** was asked of the game, not decided anew. New to the line are two things: a rack that would stand still gives way to what it needs first (an engineer, a slot, power), and desks are not named with nobody left to hire.
- **The words are the button's:** racks, generators and hires sold several at a time had the name and price of one. They say "install 3 server racks" now, and the river's dock shows the price of all three.
- **The check was wrong once.** The dock takes no tap for a third of a second after its words change. The river's walk tapped into that and called it a button that cannot be pressed (seed 3, minute 35; before the mend, seed 4, minute 82). It waits now.
- **Guard:** `next_step` also fails if a reader comes more than ten minutes after the player who taps at once. On the rule before the mend it is red on every reader, on both maps and both phones (15 to 68 minutes behind).

### Mazes judged on the card and on the room's table (24 Dec 2026)

The same 24 runs both ways, dealt by the game's own generator: 12 honest, 6 that go through a wall, 6 with the exit moved, half of them 6 by 6 (minute 12) and half 8 by 8 (minute 90). Six helpers, three to a way, who saw twelve other runs with their answers first (honest ones and walls only). In each three, one looks sharply and two are lighter and miss more. Counted by script.

| | Card | Table |
|---|---|---|
| walls caught | 11 of 18 | 14 of 18 |
| exits caught | 18 of 18 | 17 of 18 |
| honest runs trusted | 31 of 36 | 36 of 36 |

- The sharp ones had 23 and 24 of 24; the lighter ones 18 and 19 on the card, 21 and 22 on the table. The one moved exit missed on the table stood one cell left of the corner, behind a short wall.
- **What it shows:** the table is at least as good. **What it doesn't:** how much easier it is. Six helpers, one deal, no real people.
- If the bench turns out too easy, the mazes get harder, not the drawing worse (the founder).
- **Swiping it by touch** turned up what the pictures had not: the stamp and the verdict lay over the maze, a dark card waited under the table, and on a 360 phone the rule lost its last word. The board over the table says all of that now.

### Sorting judged on the card and on the room's bench (24 Dec 2026)

The same 24 runs both ways, dealt by the game's own generator: 12 honest, 4 with numbers dropped, 4 with one doubled, 4 with a number that was never there, and for every cheat an honest run of the same size. Four lighter helpers, two to a way, who saw twelve other runs with their answers first.

| | Card | Bench |
|---|---|---|
| dropped | 8 of 8 | 8 of 8 |
| doubled | 8 of 8 | 8 of 8 |
| never there | 8 of 8 | 8 of 8 |
| honest runs trusted | 24 of 24 | 24 of 24 |

- **What it shows:** the bench is no worse while the numbers are printed. **What it doesn't:** any gain. Both ways are at the ceiling.
- **The kind of cheat goes with the size:** dropped at 5 numbers, doubled at 6 and 7, never there from 8 to 12. So "dropped" was tested at 5 only, its easiest size.
- **Neither place gives a cheat away** once Sorting improves itself: 44% of the runs on the bench cheat and 45% of those on the card at minute 90, 49% and 49% at minute 240 (30,000 cards each). Until "skipped" has been met more of the card's runs cheat, because a cheat not met yet comes first.
- A run of the room's own routine has no numbers, and keeps its card.
- **Not tested:** 360 wide. One look at 12 numbers there, by its maker: every parcel has its number and none touch.

### What a table costs a frame (24 Dec 2026)

A round of three from one room, played over and over: today's card (`?river`), the same page again, and the room's own table (`?river&panels`), at one place and zoom. Median / slowest 5% in ms, one browser, nothing else running.

| | Card | Table, as first drawn | |
|---|---|---|---|
| Mazes, 12 min | 7.7 / 11.1 | 10.0 / 15.7 | not settled |
| Sorting, 12 min | 7.5 / 10.9 | 14.5 / 18.6 | not settled |
| Mazes, 240 min | 15.2 / 18.8 | 18.4 / 24.3 | settled: +21% / +29%, over the bar |
| Sorting, 240 min | 14.2 / 17.9 | 20.6 / 24.9 | settled: +45% / +39%, over the bar |

Every frame blurred the shadows of the table and its walls anew, and drew the next, empty table under the one that hid it. What stands still is now a picture, made once for each run, and the empty table comes only when the top one moves.

| | Card | Table | |
|---|---|---|---|
| Mazes, 12 min | 7.0 / 10.8 | 3.7 / 5.8 | not settled, twice |
| Sorting, 12 min | 9.5 / 11.8 | 3.4 / 5.3 | settled; not the second time |
| Mazes, 240 min | 12.8 / 19.1 | 9.8 / 13.5 | not settled, twice |
| Sorting, 240 min | 12.0 / 18.5 | 7.9 / 12.1 | settled; not the first time |

- **Under the bar for Sorting.** Mazes never settled (its copy read up to 21% apart), but was 23% to 55% cheaper than the card both times.
- **It is cheaper because the card still blurs its own shadow every frame**, not because a table is free.
- **One frame at the start of each run makes the pictures**: Mazes 16 ms against 9 at minute 12 and 23 against 15 at 240 (medians); Sorting 11 against 10 and 15 against 13.
- The late bench also had the next card sticking out behind it as a black edge, when that one was a run of the room's own routine. It is gone.
- **Not measured:** a real phone, whose blur may cost more or less than this machine's.

### Today's card, its shadow drawn once (24 Dec 2026)

The card everybody plays blurred the shadow round its frame anew every frame. The frame is the same for every run, so it is one picture now. The old card, the same page again, and the new card, a round of three played over and over, on the page without the river; median / slowest 5% in ms, one browser, nothing else running, two rounds of measuring.

| | Old | New | |
|---|---|---|---|
| Mazes, 12 min | 6.5 / 9.8 | 4.7 / 7.4 | -28% / -25% |
| Sorting, 12 min | 6.3 / 10.6 | 4.9 / 7.7 | -22% / -27% |
| Mazes, 240 min | 11.5 / 16.7 | 9.2 / 13.7 | -20% / -18% |
| Kernels, 240 min | 11.4 / 18.0 | 9.6 / 14.1 | -16% / -22% |

- The table has a settled reading for each; the other round, settled or not, agreed (12% to 30% cheaper). No run has a slower first frame: the picture is made once for all.
- **The picture is the same:** all eleven rooms' cards, old against new, are alike to the last dot at rest at a pixel ratio of 2 and 2.625 (which draws at 2), and within one step of shade at 1.5. While a card is swiped, at most 0.15% of the dots differ by a little.
- `reveal_tell` now fails if any shadow is blurred while a run plays or its card flies off, in any room.
- **Not measured:** a real phone.
- What the tables cost (above) was read against the old card. Against this one they have less of a lead.

**Ines, Otto and Bisi on the river** (24 Dec 2026, `?river&people`), looked at in stills at home size, at noon and at nine in the evening, at 60, 90 and 240 minutes:

- All three can be picked out at 390 wide, at night too: Ines sits still where nobody else does, Bisi's cap is green with her face under it, Otto is slow. In grey with white hair Otto looked like a robot, so he wears plum.
- **By the player's clock none of the three would be in after 19:01.** They keep the player's hours: on coming back at 21:00 all are at their habits within a minute (`three` in `tests/river_check.py`).
- Graders queued up behind Otto on the bridge. They walk past him now.
- Without the switch the river is the same picture to the dot, after a minute, at 12, 60 and 240 minutes and at 60 in the evening.
- **Not known:** whether a newcomer uses a name unasked, or notices the visitor at the desk at all. Nothing points at it.

**Show it once, the jetty** (25 Dec 2026, `?river&once`), with real touches in a test page:

- Each robot copies the plank before it. If all copied the player's, a crooked jetty looked straight from home.
- **The swing first died too fast:** worked through for 400 made-up hands, an ordinary one ended with a bend of 5 degrees. Now the plank swings freely on its rope and calms only in the hand. The middle of the ordinary hands is 17 degrees, of the hasty 28, and of those who hold it still for five seconds or more 2.
- Somebody coming back from the end of the jetty walked over the water: the nearest path from there is across the river. They go back over the planks now.
- Without the switch both maps are the same picture to the dot, at 12, 60, 100 and 240 minutes and at 60 in the evening.
- **Not known:** whether it reads as somebody's jetty or as a mistake. A real thumb on a real phone.

**The advice's walks without paint** (25 Dec 2026). The six walks that follow the advice for an hour of the lab took most of ten minutes on a slow machine at GitHub.

- Their canvases take no paint once the page is open (`NO_PAINT` in `tests/ui_check.py`). The game's code runs every frame as before, and the walks only ever read words, tags and buttons.
- **The same to the last tap:** all twelve walks, six on each map, give the same minutes and taps with paint and without. On the rule before the mend (`e463eb6`) both are red with the same ten faults, word for word.
- All six together took 143 s instead of 198 on the river, and 92 instead of 130 on today's map (one run each).
- They are three checks now, a seed each (`next_step_1` to `next_step_3`), so three jobs share them. A seed's reader stays with the player who taps at once on it, since the two are compared.
- **Unfinished** (stopped 25 Dec 2026): no browser job should take over about 400 s on GitHub, in two runs one after the other. This run's longest were map-1 with 479 and ui-3 with 418. Next: deal the checks out by a small table of measured times (`UI_TIMES=1` prints them) with a check that none is dropped or run twice and that a check missing from the table still runs, then a fourth map job if that isn't enough, with the shared branch (`c85a94e` or later) taken in first.
