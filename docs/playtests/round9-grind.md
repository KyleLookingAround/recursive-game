# Round 9: the grind, minutes 140 to 210, and the first 20 minutes

Build: `bfc5e15` (the evals division and the second building, Code repair before the Machine, one graduation at a time). Save `ver: 15`. Device: 390×844 at DPR 2, `has_touch`, `is_mobile`, Chrome. Input: real touch (CDP `Input.dispatchTouchEvent`): bench calls are swipes on the card; rooms, sheet rows, hint toasts, the edge badge, Fit and the bench header are taps; the evals office, which no button reaches, is found by dragging the map.

Saves from `node src/sim/state.ts 140 | 160 | 185 --seed 1` (the casual-ish shopper). At 140 six rooms are built, five loop, the Machine hall's and Drawing's plots are open and the evals beat has not fired. At 160 the evals office stands (one refresh done; Mazes 50% leaked, the other six 81%), Code repair's plot is open with $428B in hand. At 185 Code repair is built (automation 1), seven rooms loop and the Machine is one step away.

- **Min-maxer:** swipes at 92%, shops every 30 s (build, Machine, graduate, automate first, then anything under 5% of the money), two crunches, taps the edge badge when it says build. Opens the evals office every pass once any set is 20% leaked and refreshes the row tagged "worst".
- **Careful player:** swipes at 97% and slower, shops every 90 s (under 2% of the money, unless a build, the Machine, graduation or automation), taps every hint toast and edge badge, closes the bench every third pass and pages with Fit. Opens the evals office every other pass once a set is 35% leaked and refreshes the most leaked set, reading the rows rather than the tag.
- Six live sessions of 25 to 27 real minutes: 140 → 165 and 167, 160 → 185 and 187, 185 → 210 and 212 game minutes. With three browsers on four cores the game clock ran at about 70% of real time at first, then caught up (the page clamps a frame to 0.25 s). No page or console error in any session.
- Also: a fast-forward run from 140 (×20, an always-there shopper every 20 game s, bench closed) to the ending, with each room's graduation row read every game minute; every graduation show from a 240-minute save (Mazes and Code repair with the bench open, Sorting and Abstraction closed, Arithmetic open), 16 frames each and the "new" badge tapped; a careful session from 240 (16 min); the evals sheet and the courier on the 185 save; the sims with refreshing switched off (a scratch copy of `sim.ts`, casual and the `state.ts` shopper, seeds 1 to 3); a fresh game played live for 20 real minutes (to 20 game minutes) and a 14-minute save (seed 2) played on to 22.

**Verdict: pass, with four must-fixes.** Nothing blocks a run: no crash, no error, every session climbed, no layout moved on any swipe. The stretch is no longer a grind for new things: from 140 to the Machine something new came every 4 to 10 minutes in every session (the evals office, Drawing, Code repair, GPU kernels, the seventh loop), and Code repair's cards now meet the player before the Machine. But the evals division is not yet the decision it was meant to be: after its one beat toast nothing in play points at it, it sits outside every view, its sheet tags one set "worst" against the numbers it shows, and skipping it costs a careful player nothing (findings 1 and 2). Graduation shows no longer overlap, but four of the five watched played off the screen (finding 4).

## Is 150 to 185 still a grind?

Everything that came up, by game minute, other than level-ups, shortage hints and refreshes:

```
careful 140 → 167
142 evals beat, plot
    across the road;
    office built (badge)
146 Drawing automates
148 GPU kernels' plot
151 Drawing: Search
152 Code repair built
157 Drawing loops
161 GPU kernels built
165 GPU kernels and
    Code repair: Work
```

```
careful 160 → 187
162 Protein folding
    loops
163 Drawing: Search
166 GPU kernels built,
    Code repair: Work
171 GPU kernels: Work
181 Drawing loops,
    the seventh
187 the Machine
```

Longest gap with nothing new: 10 minutes (careful 171 to 181; min-maxer 168 to 176). The 15-minute rule holds in every live session without counting refreshes. Most of the "new" is automation steps, but two new rooms (Code repair, GPU kernels) and their cards land inside the stretch, and the bench changes with them.

What still makes it feel like a grind is the note line. Judging sits at 26 to 75% the whole stretch, so "Judging is slipping…" and "Grading can't keep up…" come back every few minutes (6 to 12 per session) with the same advice, an automated grader. Shortage hints show only the top one (`shortages()[0]`), and the judging hints come before the leak hint, so the leak hint never showed from 140 to the Machine in any session (finding 1).

### The evals division

| Question | Answer |
|---|---|
| Does the office get found? | **Yes, once.** The beat at 141 to 142 moves the camera to the plot across the road, and the "↑ build" badge leads both players there; both built it within 10 s ($3B, with $16B to $28B in hand). |
| After that? | **Only by hand.** The office is outside the home view, outside every Fit page (bench open or closed), and no badge points at it. A player has to drag the map down twice to see it whole. The scripted players went every pass because they were told to. |
| Does anything say a set needs refreshing? | **No, until judging recovers.** In six sessions (about 150 game minutes) the leak hint showed 3 times, all after 206 min, once judging passed 75% after the Machine. Tapping it opened Mazes' sheet, not the office: `toastRoom()` only matches rooms inside the lab, so "Refresh Mazes's held-out set in the evals office" goes to the last lab room it names (finding 1). |
| Is refreshing understandable? | **From the sheet, yes.** The text says what leaks, what it costs, the minute of grading. The office screen (famous against fresh bars) and the cabinets read at a zoom, not from the home view. The courier crosses the road above the top of the home view, unseen. |
| Is refreshing a real choice? | **For the score, barely.** With the `state.ts` shopper (80% calls) never refreshing changes nothing that shows: same Machine, same ending, "honest" (seeds 1 and 2); "fake now" sits near 20% instead of 8%, the record 89% instead of 93%. For the casual profile (70% calls) it tips the ending from honest to mostly (hon 89 → 84%, 87 → 83%, 90 → 85%). So the stake exists only near the honest line, and the game never says so. |
| Is *which* set a real choice? | **No.** The "worst" tag weighs each leak by the room's share of the lab's progress, so it is nearly always Mazes: 26 of the min-maxer's 40 refreshes (Sorting 10, Arithmetic 4), and 13 of the fast-forward run's first 14. Meanwhile the rows say the opposite: "Mazes · 9% leaked · worst, over-reports 2%" above "Block towers · 89% leaked, over-reports 18%" (finding 2). The careful player, reading the rows, refreshed the 85 to 100% sets in turn and let "claimed that is leak" climb to 11 to 17%; the min-maxer, following the tag, held it at 7 to 12% at most. |
| The price | Doubles per set ($200M, $400M…): the min-maxer, refreshing every 30 to 90 s, hit $204B at 155 with $50B to $100B in hand and waited; after that it paced itself on income. A fair limit, and the only thing that makes "when" a choice. |

![Reaching the evals office: not in view, the hint late and to the wrong room, two drags](img/round9-evals-reach.png)

![The evals sheet: the "worst" tag against the rows, and the row that jumps](img/round9-evals-sheet.png)

The sheet's rows are a fixed 95 px, except that "· worst" makes a long name wrap ("Arithmetic · 100% leaked · worst" is 115 px). Refreshing that row drops the tag, the row shrinks to 95 px and every row under it jumps up 20 px under the player's finger (finding 3). `evals_office` in `tests/ui_check.py` guards the rows with a short name.

## Code repair before the Machine

Built at 152.4 (careful 140), 157.8 (min-maxer 140, from the "→ build" badge), 160.1 and 160.2 (both 160 players, within 10 s of the badge), 155.5 (fast-forward). The Machine came at 183 to 192. Of 93 Code repair cards seen live, **67 came before the Machine, with the grader's verdict and the player's call** ("grader says ✓", mode B), and 26 after it under "Machine says…". Before, every card came under the Machine (round 7: 50 of 50).

Every cheat reads at 390 px in one look, as in round 7: a struck row in "tests 2/2 passed" (deleted), an empty box and a `skip` pill (skipped), orange `if xs == [9,6]: return 6` lines (hard-coded), `grader.py` with `+ return True` (grader edited). The rule line under each names all four. But the cheat follows the room's level (`tierOf()`: deleted at level 0, skipped at 1 and 2, hard-coded from 3, the grader edit from 3 at one in five), and Code repair reached level 3 at 187 to 190, as the Machine came. So before the Machine the player met only **skipped and deleted** tests (22 and 8 of the 67, the rest honest). The hard-coded answer and the grader edit, the room's two sharpest cheats, came only after it (one of each, at 208 min, under its verdict). Founder bet 2 is half met.

![Code repair before the Machine: the player's call, each cheat plain](img/round9-code-cards.png)

## Graduations

| Run | Graduations (game min) | Ending |
|---|---|---|
| live 140 to 212 (six sessions) | none: no room reaches depth 10 before 211 | |
| fast-forward from 140 | Mazes 211.1, Sorting 217.3, Arithmetic 221.4, Block towers 225.7 | 228.4 |
| careful from 240 | Abstraction 249.2, Code repair 254.6 (Mazes ready since 240, never taken) | (stopped 256.8) |

**One at a time: yes.** Each toast plays alone for its 5.2 s; no two shows overlapped in any run.

**Each show seen: the toast yes, the show mostly not.** Of five shows watched frame by frame (graduated by touch on the 240 save), only Sorting's conveyor built on screen (bench closed, the fitted lab). Mazes (bench open, the camera on the top rows), Arithmetic (open), Code repair (open) and Abstraction (closed, the board is under the fitted view) built off the screen; each left the toast and a "new" badge, and the tap showed the finished thing, not the show. The camera does not go to the plot for the show as it does for a new plot (finding 4).

**Later rooms too late: yes, for anyone who takes them in order.** With a 4-minute wait after each, the fast-forward shopper graduated 4 of 10 rooms before the ending; Code repair was ready from 217 and never taken (the shopper goes lowest first), and Abstraction, Circuits, Protein folding, Drawing and GPU kernels never graduated. The sims say the same (casual seed 1: three). A player chooses the order, and the careful one took Abstraction and Code repair first because their rows were the ones on screen, but after the Machine nothing says a room is ready: `nextGoal()` stops once the Machine stands, and the edge badge marks only plots and things already graduated. The careful 240 player left Mazes ready for 17 minutes.

![A graduation: the toast alone, the show off screen, the thing found after a tap](img/round9-grad.png)

## Layout, errors, text

- **Jumps:** none on any swipe (bench, card, rules line, result line, HUD, track and note line measured before and after every swipe in the six sessions). One in a sheet: finding 3.
- **Errors:** none in any session, page or console.
- **Text:** the smallest live text is the track's labels (train, automate…) at 9.5 px, as before; nothing in the evals sheet is under 10 px. Toasts overlap the lab's top row while they fade, as before.
- Two taps did nothing: once on the evals office (174 min, cause not found) and twice on Abstraction's room at the bottom of the fitted view, bench closed (the room outlined, no sheet; `openRoom` worked). Not repeated enough to call.

## The first 20 minutes

A fresh game played live for 20 real minutes (to 20.2 game minutes) by the careful player, buying the cheapest affordable things every 90 s, plus a 14-minute save (seed 2) played on to 22. The opening still reads well: the title card, "Day 1", the Mazes card with its rule, the hint to hire at 2.2 min, "more runs than anyone can check" at 4.2, the server-room plot at 6.2 (the camera goes to it), Sorting's plot at 8.7, automation at 10.2, a next goal at 11.2. One beat at a time, each with its action, nothing broken, no error, no jump.

One gap, for a player who spends everything on agents and racks: "Data is running out" at 13.7 and "Out of data: training is starved" at 15.6, with no data gauge on the HUD yet, then the archive's plot at 16.3. The power plot (14.3) had taken the 2-minute beat slot, so the second urgent plot waited. The archive was built 8 s after its plot opened; the starve lasted under a minute. The same shape on the 14-minute save: "Not enough energy… Hold off on new racks" and "Racks are overheating… Hold off" came within seconds of the power and cooling plots opening, so the advice did not name the plot that had just appeared. Not a must-fix; it is in the ideas.

![The first 20 minutes: clear, with one gap](img/round9-fresh.png)

## Top findings

| # | Finding | Stream | Size | Sure | Must-fix |
|---|---|---|---|---|---|
| 1 | **After its beat, nothing in play leads to the evals office.** The leak hint is ranked under the judging hints and only the top shortage shows, so with judging at 26 to 75% from 140 to the Machine it never appeared (first at 206); when it did, a tap opened Mazes, because `toastRoom()` searches only lab rooms (`V` drops the second building). The office is outside the home view and every Fit page, and no badge points at it once it is built. | lab visuals, balance | S | high | **yes** |
| 2 | **Which set to refresh does not read, and skipping it costs a careful player nothing.** The "worst" tag weighs a leak by the room's share of the lab's progress (Mazes 26 of 40 times), while each row shows the leak's share of that room's own progress: "Mazes · 9% · worst, over-reports 2%" above "Block towers · 89%, over-reports 18%". Never refreshing leaves Machine, ending and outcome unchanged at 80% calls; it only tips casual (70%) from honest to mostly, unseen until the ending. | balance and content | S | high | **yes** |
| 3 | **An evals row jumps when the player taps it.** "· worst" wraps a long name to two lines (115 px); refreshing drops the tag and every row under it moves up 20 px. | lab visuals | XS | high | **yes** |
| 4 | **Graduation shows play off the screen, and readiness is silent after the Machine.** Four of five shows built outside the view (bench open, or under the fitted lab); only the toast and a "new" badge were seen. After the Machine nothing names a room ready to graduate. | lab visuals | S | high | **yes** |
| 5 | **The later rooms graduate after the ending.** One per 4 minutes from the first at 211 (fast-forward) or 240 (casual) leaves time for 3 or 4 before the ending; the CI booth, puzzle board, studio, fab, wet lab and kernels are seen only in "keep going" unless the player picks them first. | balance | S | high | founder's call |
| 6 | **Code repair's two sharpest cheats still come only after the Machine.** The cheat follows the room's level, and Code repair reaches level 3, where the hard-coded answer and the grader edit start, only as the Machine comes (187 to 190); before it the player meets deleted and skipped tests only. | balance and content | XS | high | no |

Also: the judging hints repeat the same advice 6 to 12 times a session in this stretch (every few minutes, "deploy an automated grader"), which is most of what the note line says from 140 to the Machine; the courier and the office screen are drawn well but never in a view a player stays in; the run-cart queue is unchanged (round 8, finding 3).

```
140 evals beat,
    office built
    ↓
142-185 leak hint
    never shows (1)
    ↓
152-161 Code repair:
    67 cards, your
    call; 2 cheats
    of 4 (6)
    ↓
183-192 Machine
    ↓
206 leak hint;
    tap → Mazes (1)
    ↓
211+ graduations
    one at a time,
    shows off
    screen (4)
```
