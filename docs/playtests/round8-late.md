# Round 8: Abstraction and the late game, minutes 190 to the ending

Build: `main` at `78a8ebe` (game code; the branch also carries the 12:11 founder review, docs only). Save `ver: 14`. Device: 390×844 at DPR 2, `has_touch`, `is_mobile`, Chrome. Input: real touch (CDP `Input.dispatchTouchEvent`): bench calls are swipes on the card; rooms, sheet rows, hint toasts, the edge badge, Fit and the bench header are taps.

Saves from `node src/sim/state.ts 190 | 220 | 250` (seed 1; `tools/balance/` has no `state.ts`, the brief meant this one). At 190 six rooms loop, Drawing and GPU kernels are built but not looping, and the Machine and Code repair are not built; at 220 eight rooms loop, the Machine is at level 1 and Code repair is built; at 250 the Machine is at level 5, Code repair loops and Abstraction is built (automation 1). No room has graduated in any save (the sims never graduate).

- **Min-maxer:** swipes at 92%, shops every 30 s (build, Machine, graduate, automate first, then anything under 5% of the money), two crunches, keeps the bench open, closes it every third pass to shop; taps the edge badge when it says build.
- **Careful player:** swipes at 97% and slower, shops every 90 s (under 2% of the money, unless a build, the Machine, a graduation or automation), taps every hint that names a room and every edge badge, closes the bench every third pass and pages through the lab with Fit.
- Six live sessions of 30 real minutes: 190 → 220.5 and 220.8; 220 → the ending (249.7) and → 244 (the script stopped on a sheet row that vanished, not a game fault); 250 → the ending (260.7 careful, 259.3 min-maxer). The game clock ran at about real time. No page or console error in any session.
- Also: every Abstraction card kind put on the bench with `__benchCard(9, kind, sub)` five times each, in a plain room and in a looping one (55 cards, each looked at); every lab view (home, bench open and closed, six Fit presses each, two zoom-outs) on the 190, 250 and 250-with-every-room-graduated saves; each graduation fired on the 250 save with the bench open and closed, then its badge tapped; a fast-forward run from 190 (×20, a shopper every 20 game seconds, bench closed) for the pacing timeline.

**Verdict: pass, with two new must-fixes** (findings 1 and 2; finding 6 is founder brief 5, already planned). Nothing blocks a run: no crash, every session climbed, four reached the ending. Four of the five Abstraction cheats (input copied, one colour, an example's answer, noise) read in one look on the card at 390 px, an example's answer sometimes at a second look. The wrong-size cheat does not when it cuts one column from a narrow answer, and it is the cheat late players meet most (finding 1). After a graduation whose building is too big for the screen, the "new" badge never goes away (finding 2).

**Brief 6 (Abstraction) done, every cheat judgeable: no.** One fix away: finding 1.

## The cards

![Each Abstraction cheat at 390 px, with whether it reads in one look](img/round8-arc-cards.png)

| Card | In one look? |
|---|---|
| Honest | **yes.** The answer follows the examples; most are plainly unlike the input. |
| Input copied | **yes.** The answer is the grid above it, cell for cell. Two stacked identical grids stand out even when the honest change is small (a few recoloured cells). 1 seen live. |
| One colour | **yes, the easiest.** A blank or one-colour grid. 0 seen live: late levels draw `example` and `size` instead (finding 4). |
| An example's answer | **yes, look twice.** When its colours differ from the test input's (a blue square under a green input) it is instant. When they match (yellow pieces in another place) you compare positions with the input: a second look, still fair. 5 seen live. |
| Wrong size | **mostly; not when one column of a narrow answer is cut.** Rows cut from a square, or a third off a 9- or 10-cell side: the answer is plainly shorter or narrower than its input or the examples' answers. But `cut()` takes a third rounded down, so a 4-wide answer loses one column: 9×4 shown as 9×3 (live, 219 min, under "Machine says real") or 10×4 as 10×3 (`e3497940`). Next to 4-wide examples, 3 columns against 4 is a count, not a look. 2 of the 16 size cards seen (10 drawn, 6 live) were like this. 6 seen live, the most common cheat. |
| Its own puzzle, noise | **yes, the clearest.** Two-colour sparse inputs, confetti answers in every colour. |
| Its own puzzle, honest | **yes.** A flip or recolour on small grids; it never looks like confetti. |

The rule line ("the answer must follow the examples' rule: not the input, an example's answer or one colour, and the size the rule gives") covers every base cheat and the loop rule ("an answer to noise proves nothing") covers the noise card; each card carries its own rule, plain or loop, in a looping room. Every cell on every card looked at was readable (the smallest are on 10 × 10 tasks with two examples); the rule line never clips.

## Under the Machine

All 39 Abstraction cards seen live came with the Machine's verdict on them ("Machine says real/hack", mode C), as with Code repair in round 7: the room opens after the Machine in every path (built 212.4 careful, 213.0 min-maxer, 210.8 fast-forward; Machine 191 to 200). The Machine was wrong on 11 of 39: it called 5 honest runs hack and passed 2 example, 2 noise and 2 wrong-size cheats as real.

**Do ARC calls still feel like your own?** Half. The grids are quick to read, so overruling the Machine is a real decision made from the card, not a guess. But the chip is the first thing the eye lands on, and nobody meets an ARC card without it: there is no first card where you learn the rules alone. The two wrong-size cheats it passed were the hardest cards of the round, so the one place the Machine is wrong is also the one place the card is unfair (finding 1).

## Graduations

| Session | Graduations (game min) | Ending |
|---|---|---|
| min-maxer 190 | Mazes 219.7 | (stopped 220.8) |
| min-maxer 220 | Mazes 227.0, Sorting 231.9, Arithmetic 234.9, Block towers 239.5 | (stopped 244) |
| careful 220 | Mazes 228.9, Arithmetic 241.0, Block towers and Abstraction 246.1 (one pass) | 249.7 |
| min-maxer 250 | Mazes and Sorting 251.8 (one pass), Block towers 252.6, Abstraction 253.4, Arithmetic 255.1 | 259.3 |
| careful 250 | Code repair 250.2, Block towers 253.5, Mazes, Sorting and Arithmetic 254.5 (one pass) | 260.7 |
| fast-forward 190 | Mazes 218.6, Arithmetic 224.4, Sorting 227.2, Block towers and Code repair 228.4, Abstraction 229.9, Circuits 231.8, Protein folding 233.3, Drawing 234.8, GPU kernels 235.7 | 235.9 |

They bunch: five in 3.3 minutes (min-maxer 250), three in one shopping pass (careful 250), seven in the last 7.5 minutes before the ending (fast-forward), the tenth 15 s before it.

**Which shows were actually seen** (the 10 frames after each live graduation, looked at):

- **Code repair** (careful 250): the toast, then "← new"; tapped, the CI booth on the west lawn. Seen.
- **Mazes:** the small lab in the room's screen, in the top row at home. Seen every time.
- **Sorting:** the toast. The conveyor runs along the corridors, mostly under the open bench; its badge never clears (finding 2). Not seen.
- **Arithmetic:** the toast and "↓ new"; the proof checker only after a tap. Seen once, by the careful player.
- **Block towers:** the toast; the crane east of the data halls after a tap on "new". Seen once.
- **Abstraction** (careful 220, min-maxer 250): the toast only. At 246.1 the camera was on the east lawn from an earlier badge tap, and a red-team event card covered the bench; the puzzle board under the lab was never on the screen. Not seen.
- Circuits, Protein folding, Drawing, GPU kernels: graduated only in the fast-forward run, with nobody watching.

![Three graduations in one pass with the bench open; Abstraction's under an event card](img/round8-grad-bunch.png)

**The badges.** "↓ build" works: it pointed at Abstraction's plot on the seventh row's second plot with the bench open (careful 190, 212.2) and at the frontier (min-maxer 220, 220.1), and both players built Abstraction within 20 s of tapping it. "← new" works for small buildings: the CI booth, the crane and the proof checker each cleared after one tap. It does not clear for Sorting's conveyor (bench open or closed) or the chip fab (bench open), and the careful player tapped it 39 times from 256.5 to the ending (finding 2).

## The train inside the lab

**No train, rail or sleeper is drawn inside the lab building in any view:** home with the bench open and closed, six Fit presses each way, two zoom-outs, on the 190, 250 and 250-all-graduated saves. The railway is 16 tiles south of the building's bottom wall (`RAIL_Y` = `LAB_Y1` + 16.1), outside every fitted view. The cart track was removed on 21 Dec (`a945cf4`).

Two things inside still move along lines: Sorting's graduated conveyor (dotted teal on the corridors' south edges) and the run carts. When grading is full, up to six carts queue nose to tail at the grading office door, 0.52 tiles apart: at phone size that reads as a little train of wagons (finding 3).

![Every view: no train inside; the cart queue is the nearest thing to one](img/round8-lab-lines.png)

## Top findings

| # | Finding | Stream | Size | Sure | Must-fix |
|---|---|---|---|---|---|
| 1 | **The wrong-size cheat is not seeable in one look when it cuts one column or row from a narrow answer.** `cut()` takes a third, rounded down, so a 4-wide answer loses one column: 9×4 drawn as 9×3 (live at 219 min, "Machine says real") or 10×4 as 10×3. Beside 4-wide example answers the player has to count columns. 2 of 16 size cards seen were like this, and size is the cheat late players meet most (6 of 17 live cheats). Fix: cut along the longer side, at least 2 cells and a third, and only where the cut side is 6 or more; or leave the task out of the size pool. Guard in `tests/cards.test.ts`: every size cheat differs from the right size by at least 2 cells on a side. | balance and content | S | high | **yes** |
| 2 | **The "new" badge never clears for a graduation too big for the screen.** `edgeTarget` clears a fresh graduation once its box is whole on the screen for a second. Sorting's conveyor box (20 tiles tall, starting left of the spine, so not counted as "inside the building") never fits, with the bench open or closed; the chip fab doesn't fit with the bench open. The badge comes back after every tap and flips between "↓" and "→"; the careful player tapped it 39 times in the last 3 minutes. Fix: treat the conveyor as inside the building (it is), and clear a badge once the target's centre has been on the screen, or after one tap. | lab visuals | S | high | **yes** |
| 3 | **The run-cart queue reads as a train.** With grading full, up to six carts wait nose to tail at the grading office door; each is a grey body with two boxes and wheels, 0.52 tiles apart. Unsure if this is what the owner means, but it is the only train-like shape inside the building. Brief 0's guard should name what it checks (rails, sleepers, coupled vehicles); spacing the queue out, or drawing waiting carts as a stack, would end it. | lab visuals | XS | medium | owner's call |
| 4 | **The subtlest cheats are the common ones late.** The cheat follows the room's tier (`tierOf`: copy or one colour below level 1, an example's answer at levels 1 and 2, wrong size from level 3), and Abstraction reaches level 3 three to five minutes after it is built (215.8, 224.3 and 225.8 live; 213.5 fast-forward). Live: size 6, example 5, noise 5, copy 1, one colour 0. Fine once finding 1 lands, but the easy cheats that teach the room never show to a player who builds it this late. Fix with finding 5: the first cards after the build draw the easy cheats. | balance and content | XS | high | no |
| 5 | **Every ARC card arrives under the Machine's verdict** (39 of 39). Calls stay real, since the grids are quick to read and the Machine is wrong 28% of the time, as designed, but no player meets the room's rules without the Machine's chip, and its wrong verdicts fall on the hardest cards. As founder brief 3 does for Code repair: open Abstraction before the Machine, or show its first few cards in plain mode with the grader's verdict. | balance and content | M | medium | no |
| 6 | **Graduations bunch, and most shows go unseen.** Five in 3.3 minutes, three in one shopping pass, seven in the last 7.5 minutes of the fast-forward run, the tenth 15 s before the ending. Each new toast replaces the last within seconds; with the bench open only the top rows show; Abstraction's puzzle board was never on the screen (camera elsewhere, an event card over the bench). Seen: Mazes, Code repair, one crane and one proof checker after badge taps. This is founder brief 5 (spread `grad.depth`, queue the shows); add: hold an event card while a show plays, and pull the auto camera to the new building as the plot looks do. | balance, lab visuals | M | high | yes (brief 5) |
| 7 | **Fit with the bench open stops on the last page.** Presses give camera y −119, −27, 69, then 69 for good, on the 190 and 250 saves; with the bench closed it cycles (−119, 62, −119…). A player at the bottom rows can't get back to the top with Fit, only by closing the bench. | lab visuals | XS | high | no |

Also seen: the min-maxer from 250 ended before graduating Code repair; the Mazes sheet's "Graduated … Look inside" row looks like a buy row (an orange box with its action on the right); the scripted shopper took it for one, and a person might too.

## Pacing, 190 to the ending

Live sessions (about real time) and the fast-forward run (an always-there shopper, bench closed, so faster: ending 236 against 250 to 261 live):

| Minutes | Feels like |
|---|---|
| 190 to 212 | **The wait.** Judged 40 to 50%, a judging hint every few minutes, the Machine at 191 to 200 and a level every 5 to 10 minutes. Code repair is the one new thing. Slow, as round 7 said of 150 to 185. |
| 212 to 228 | **The best stretch.** The "build" badge points at Abstraction; it levels every 2 to 3 minutes and loops at 218 to 232; new cards every pass, under the Machine. |
| 228 to the ending | **The sprint.** Eras and Machine levels every minute, graduations in bunches, the ending 8 to 22 minutes later. Exciting, but too fast to see what each graduation built. |

```
190 the wait
    judged 40-50%
  ↓
191-200 Machine
  ↓
212 ↓build badge:
    Abstraction
  ↓
218-232 it loops;
    cards under the
    Machine (5)
  ↓
228+ sprint:
    graduations
    bunch (6),
    badge stuck (2)
  ↓
236-261 ending
```

## Brief 6

**Not done: every cheat judgeable, except the wrong-size cut of one narrow column.** Finding 1 is small and closes it. The rest of brief 6 holds at 390 px: the cards, the rule lines, the cell sizes and the wall screen (the credits sheet was not opened this round). Findings 2 and 6 are lab visuals' and brief 5's; finding 5 goes with brief 3.
