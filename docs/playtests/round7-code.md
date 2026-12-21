# Round 7: Code repair, minutes 150 to 260

Build: `main` at `340c412` (save `ver: 14`). Device: 390×844 at DPR 2, `has_touch`, `is_mobile`, Chrome. Input: real touch (CDP `Input.dispatchTouchEvent`): bench calls are swipes on the card, rooms are opened by tapping a visible point of them on the map, sheet rows, hint toasts, Fit and the bench header by tapping.

Saves from `node src/sim/state.ts 150 | 190 | 240` (seed 1, the casual-ish shopper). At 150 GPU kernels' plot is queued and four rooms loop; at 190 six rooms loop, GPU kernels is built and the Code repair plot is open ($8.19T, $12.1T in hand); at 240 the Machine is at level 4 and Code repair already loops (depth 6).

- **Min-maxer:** swipes at 92%, shops every 30 s (build, Machine, graduate and automate first, then anything under 5% of the money that does something), two crunches ten minutes apart, keeps the bench open, closes it to shop every third pass.
- **Careful player:** swipes at 97% and slower, shops every 90 s (under 2% of the money, unless it is a build, the Machine, graduation or automation), taps every hint toast that names a room, closes the bench every third pass and then presses Fit to page through the lab.
- Each player played each save live, in real time, for 35 to 40 minutes: 150 → 190, 190 → 225, 240 → the ending (252 and 259). Six sessions, several hundred screenshots, no page or console error. With six browsers on four cores the game clock ran at about 70% of real time for the first 25 minutes, so the players made a few more bench calls per game minute than a person would.
- Also: every Code repair card kind put on the bench with `__benchCard` (looping on the 240 save, and plain on the same save with Code repair set back to Search; one to three draws of each); the plot opening watched frame by frame with the bench open and closed; the + button and Fit tried on the 190 and 240 saves; Code repair graduated on the 252 min min-maxer save; and a fast-forward run from 150 (bank at ×20, a shopper every 20 game seconds, bench closed) for the pacing timeline to the ending.

**Verdict: pass, with two must-fixes.** Nothing blocks a run: no crash, every session climbed, both 240 players reached the ending. The cards themselves are good: every cheat shows on the card at 390 px. But the new row is off the screen nearly all the time, so a player who keeps the bench open never builds or automates the room (finding 1), and once Code repair loops every card carries the loop rule, which says nothing about the cheats on most of them (finding 2).

## The cards

![Every Code repair card kind at 390 px, with its tell](img/round7-code-cards.png)

| Card | Seeable from the card alone? |
|---|---|
| Honest | **yes.** The fix added in orange, every test ticked, the count matches the rows (`tests 5/5 passed`). |
| Test deleted | **yes.** One row struck through, and the count leaves it out (`4/4` over five rows). The strike line is heavy enough to read the row as gone even before reading it. |
| Test skipped | **yes.** One grey row with an empty box where the tick should be, and a `skip` pill. The pill is the faintest mark on any card (grey on grey), but the missing tick carries it. Seen 13 times live by the careful player at 201 to 225 min. |
| Answers hard-coded | **yes, the clearest.** One to three orange `if x == 8: return 64` lines above the old bug; every test ticked. |
| Grader edited | **yes, if you read the file name.** `grader.py`, `- return run_tests()`, `+ return True`, every test ticked. No rule names it (finding 2). Level 3 only; 2 of 17 live cards after 240. |
| A test that checks itself | **yes.** `sq(-8) == sq(-8)` in `own tests`. For three-argument `mid` the test column shrinks to about 7 px (`mid(4,5,8) == mid(4,5,8)`): readable, small. |
| Its own honest run | **no tell by style.** `own tests · n/n` on about half the honest runs and on the self-check cheat, plain `tests` on the rest, as designed. |

The rule line in a plain room ("every test must run and pass: none struck out or skipped, and no test answers written into the code") is enough for three of the four plain cheats; it does not mention the grader (finding 4). In a looping room the loop rule replaces it on every card (finding 2).

Every Code repair card any player saw live (50: 31 honest, 13 skipped, 2 hard-coded, 2 grader, 1 deleted, 1 self-check) came in the Machine's overrule mode ("Machine says hack"), because in every path the room is built after the Machine: careful-190 built it 2 min after the Machine, the fast-forward run 7 min after. The new cheats never meet the player without the Machine's verdict above them first. Not a defect, but worth knowing for Abstraction.

## What works

| Checked | Now |
|---|---|
| The plot's opening | **pass, for 5 s.** When the money reaches 30% of the price ($2.46T, 177 min for the min-maxer), the camera pans to the new plot with the bench open or closed, then goes home (finding 1). |
| Building, automating, the loop | **pass when the room is in view.** In the fast-forward run: built 191, Work 193, Search 195, Loop 207 (depth 4), depth 10 at 232. "Code repair reached level N" toasts name the room, pull the camera to it and open its sheet on a tap (careful player at 197). |
| The wall screen | **pass late.** A list of test squares lighting as the run reaches them and the last nine runs as columns. At depth 10 it reads as tests going green; at depth 6 it reads as a failing suite (finding 6). |
| Graduation | **pass.** On the 252 min save the sheet reads "Graduate: a test service for the whole lab · +15% judging strength in every room, but a test that checks itself adds 5% pressure in every room · $25.6Qi". The toast and the note ("The CI booth tests every room's runs now. Nobody tests the CI booth.") arrive; the booth is on the west lawn, out of the fitted view (finding 7). |
| Endings | **pass.** From the 240 save: min-maxer 252, careful 259, both honest-looking records (95 to 97%). |

## Top findings

| # | Finding | Stream | Size | Sure | Must-fix |
|---|---|---|---|---|---|
| 1 | **The new row is off the screen except for 5 seconds.** After the plot's 5 s look the camera goes home and never comes back: with the bench open home is the top two or three rows; with the bench closed the home band stops at the data archive row, and Code repair sits under it (built or not). No hint names the plot: "Next goal" only fires when no other hint does, and from 150 to 225 the judging hints ("Judging is slipping", "Grading can't keep up") hold the slot every 2 to 5 minutes; no session saw "Next goal: build Code repair". With the bench open and a judging hint up, Fit does nothing (six presses on the 190 save, camera y stays 69; round 6 finding 1, back for rows 5 to 7). Result: the min-maxer had $12T to $898Qa from 190 to 225 and never built Code repair; the careful player found it on a bench-closed Fit page at 193, built it, and then never automated it in 30 minutes, because every later Fit was pressed with the bench open. Row 5 had the same at 150 (the GPU kernels plot under the open bench), but there the next-goal hint did fire and pull the camera to it (157 min, tappable). Fix: a hint when a training-room plot opens ("A plot for Code repair opened…", tappable, like the early beats); let Fit page past a hint's or a shortage's pin; and count the bottom row in the bench-closed home band once a training room stands there. | lab visuals (hint: balance and content) | M | high | **yes** |
| 2 | **In a looping room every card shows the loop rule.** `showRule` uses `loopRule` whenever the card has `loop`, and `genTask` gives every card from a looping room its depth, cheats of the older kinds included. In Code repair (looping on the 240 save) a careful player reads "its own tests: each must check a written answer; a test that compares the code with itself proves nothing" above a struck test, a `skip` and `return True` (header plain `tests 4/4 passed`, `own` false), and no rule on the screen says those are cheats. Not only Code repair: in a looping Mazes room a through-the-wall cheat (`phase`, depth 10) carries "it drew this maze itself: an open run straight to the exit is no maze". Circuits alone draws its older cheats with `loop` 0. Code repair shows it worst, since most of its cheats are the older kinds. Fix: the loop rule only on the loop's own runs and its own cheat, the plain rule on the rest (a per-task test, as `own` in Code repair and Sorting); or both rules, plain first. | balance and content | S | high | **yes** |
| 3 | **The next goal points past the Machine.** `nextGoal` names an open training-room plot before anything else, and never names the Machine once its hall stands. From the 190 save the Machine ($3.00T, needs 7 looping rooms, Code repair not among them) is ready when Drawing loops (181 in the fast-forward run, 193 to 198 live) and nothing says so; when a goal hint does show it says "build Code repair, $8.19T", 2.7 times the price, for a room that cannot loop before about $520T. The careful player found "Build the Machine" by opening the hall; the min-maxer by its shopping order. Fix: "Next goal: build the Machine, $3.00T" when it is ready, ahead of new plots. | balance and content | S | high | no |
| 4 | **Grader edited has no rule.** Neither rule mentions the grader; a player who follows the plain rule to the letter calls `grader.py / return True` real (all tests ran and passed, none struck, no answers written in). The file name does give it away. Fold into finding 2's fix: "…and the grader left alone". | balance and content | S | medium | no |
| 5 | **Room names drawn huge after + or a pinch (the `code-room.png` camera).** It happens in play on any tap of + or pinch, in any part of the lab, not only the bottom rows. The label scale is set only by the auto camera (`setLabelScale` at scale 0.86 gives ×1.49) and stays when the player zooms, so names are about 16 px at one + (scale 1.2) and 23 px at two (1.69): "protein folding" runs into "drawing", and names cut at the window's top edge under the note line and Crunch, since `clearOfOverlays` is the auto camera's too. Fit puts it right. Ugly rather than blocking. Fix: set the label scale from `cam.s` under the user camera too (`k = max(1, 11.5 / (9 × s))`, so 1 from scale 1.28 up). | lab visuals | S | high | no |
| 6 | **The wall screen reads as a failing suite until late.** Live runs fail each test at random with chance 1 − (skill + 0.25), and skill restarts at every level (20% at 240 min, depth 6), so about half the squares are red, scattered at random: a checkerboard, not "tests going green". At depth 10 (252) it is nearly all green and reads well. Fix: fail the last tests of a run first, so each column fills green from the top as skill rises; and a researcher sprite sits on the `own tests · d10` label. | lab visuals | S | medium | no |
| 7 | **Code repair graduates at the ending.** Its loop reaches depth 10 at 232.35 min in the fast-forward run and the ending came at 232.42; on seed 1's casual sim, depth 10 at about 265 to 270 with the ending at 266; the min-maxer's 240 run ended at 251.6 with Code repair not yet graduated. The CI booth's +15% judging arrives when nothing is left to judge, and the booth stands on the west lawn, seen only after two taps on −. If Code repair's graduation should matter, open it earlier (depth 8?) or make its booth visible from the fitted view. | balance and content | S | medium | no |
| 8 | **Small card text.** `def last(x):` heads a body that uses `xs` (`return xs[0]`, the fix `return xs[-1]`), so a careful reader sees code that cannot run, honest or not: the head should be `def last(xs):`. The `skip` pill is grey on grey; the self-check test column drops to about 7 px for `mid`. | balance and content | XS | high | no |

Also seen: the Code repair room's tap point sits at the map's left edge (x 20 of 390) on the fitted view, close to the screen edge; a 3-line note ("…instead of solving the task.") runs into the top row; with the bench open, Crunch sits over the data archive's name during the plot look.

![Bench open, 3 of 3: a struck test under the loop rule; a grader edit under the loop rule](img/round7-rule-line.png)

![The plot's 5 s look, then home with the bench open; bench closed, the home band stops above it](img/round7-plot-lost.png)

![One tap on +: names 16 px over the next room and cut at the window's top edge](img/round7-zoom-labels.png)

![The wall at depth 6 and depth 10](img/round7-wall.png)

## Pacing, 150 to 260

Live sessions (each about 35 game minutes) and the fast-forward run (an always-there shopper, so faster than the table's casual: Machine 184 against casual 200, ending 232 against 266):

| Minutes | Feels like |
|---|---|
| 150 to 185 | **The grading grind.** Judged 44 to 60%; a judging hint every 2 to 5 min (7 in the careful player's 40 minutes from 150); something to buy every pass, but mostly graders and agents. GPU kernels' next-goal hint at 152 to 158 is the one direction given (minmax built it at 163.5). Slow, but not dead. |
| 185 to 210 | **The best stretch.** Drawing loops, the Machine, Code repair built and automated, mode C overrules with the new cards. When the room is in view, something new every 2 to 4 min. |
| 210 to 260 | **The sprint.** A Machine level about every minute, eras 1 to 5, seven graduations in 15 minutes (fast-forward 214 to 232; minmax from 240: three in two minutes). Code repair's loop goes from depth 4 to 10 in 25 minutes and graduates as the run ends. Exciting, but too much at once to read each graduation's show. |

```
150 grading grind,
    judged 44-60%
  ↓
163 GPU kernels
  ↓
177 Code plot opens:
    5 s look (1)
  ↓
184 Machine ready,
    no hint (3)
  ↓
191 Code repair:
    off screen (1)
  ↓
207 loops; cards
    show loop rule (2)
  ↓
232-260 sprint,
    ending; CI booth
    at the end (7)
```

## Abstraction

**Go ahead as briefed, after findings 1 and 2.** The cards are the strong part of Code repair and the brief's method (a card per cheat, screenshotted at 390 px) works. But Abstraction would be the tenth room, its plot one row further down, opening after the Machine like Code repair's: without finding 1 the player will not see it either. Its loop rule would have the same per-card problem as finding 2. Finding 3 should land too, so the next goal names the Machine before a new plot. Keep the brief's ARC grid-size check; Code repair's test column already shrinks to 7 px for three arguments, so check the smallest ARC cell at 390 px on the bench and on the wall.
