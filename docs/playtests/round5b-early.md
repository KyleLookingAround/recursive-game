# Round 5b: the first 20 minutes

Build: `main` at `1298aa8`. Device: 390×844 at DPR 2, `has_touch`, `is_mobile`, Chrome. Input: real touch (CDP `Input.dispatchTouchEvent`): bench calls are swipes on the card at 80% accuracy, rooms are opened by tapping a visible point of them on the map, sheet rows by tapping. One shopping pass a minute, following the hints first (plots, Hire, Automate), otherwise the cheapest row.

- **First-timer:** a fresh game, 20 min live, bench open throughout.
- **Returner:** that run's saves at 3, 8 and 14 min, reopened as if last seen 1 h, 3 h and 2 h earlier, then played 2 to 4 min more.

No page or console error in any session. I looked at every screenshot.

**Verdict: pass, with one must-fix.** Every round 5 early fix holds, except that new plots now come into view by panning the camera away from the rest of the lab. From 14 min the open bench shows only the data archive, and the lab sits under the HUD (finding 1). The player keeps earning, and closing the bench shows everything, so I don't block on it. It should land before the next panel.

## Round 5 early fixes

| Fix | Now |
|---|---|
| Early return: welcome line and bank | **pass.** 3 min + 1 h: "Welcome back. 1h 00m banked: about 3m at ×20 once a room runs itself." and "bank 1h 00m · locked". Tapping the chip explains the lock. 14 min + 2 h: the chip runs ×1 → ×2. |
| No dead stretch, 6 to 10 min | **pass.** All 19 shopping passes found something useful to buy. Server-room plot at 6.1 min, built 7.1, Sorting 8.1, Arithmetic 9.1, first Automate 11.0. |
| Mazes sheet points at something doable | **pass.** At 3 min, Hire is the first row, in view, with a dim "Next: automate…" line. At 8 min the Work box says "Needs a rack in the server room", which can be built. |
| Early lab large and readable | **mostly.** At 3 min the rooms are about 170 px wide, with names about 11 px. But from 10 min the note line and the bank chip sit on rooms (finding 2). |
| New plots open in view | **pass, but see finding 1.** The server-room and data-archive plots open in view, but the rest of the lab leaves the screen. |
| Honesty chip and tired researchers, first seen | **not yet clear** (findings 3 and 4). |

## Top 5 findings

| # | Finding | Stream | Size | Sure |
|---|---|---|---|---|
| 1 | **The camera leaves the lab when a plot opens.** At 14 min the data-archive plot opens and the camera pans to it. Until 20 min (the end of the run), with the bench open, the archive is the only room on screen, and every other room is drawn faintly under the HUD. In the returner's 14 min session it happened again. From 7 to 12 min the camera holds the server room, and the grading office is under the bench (or a sliver above it) while the toast "Grading can't keep up… Hire a grader ($20)" repeats. The fit button with the bench open shows only the server room and the top of the first row, with the grading office, Arithmetic and the archive under the bench. A reload fits from the top of the lab instead. Fit everything built above the bench, plus the new plot, or pan to the plot and back. | lab visuals | M | high |
| 2 | **Overlays still sit on rooms.** From 10 min the note line is printed over the server room, and from 12 min over the top row (your office, Mazes, Sorting). From the first automation, the "bank · empty" chip (164 × 26 px) covers the middle of Mazes and Sorting for the rest of the session. Hide the chip while it is empty, and keep the fit below the note line. | lab visuals | S | high |
| 3 | **The honesty chip doesn't explain itself.** At 18 min "fake 16%" and "honest 68%" appear together, with only the honest chip in red. They don't add up to 100, tapping either does nothing, and the toast ("Some cheats fooled your graders. That's fake progress.") explains only fake. A first-timer reads two numbers for the same thing that disagree. Name what honest counts ("real share of all progress"), say why it is red (under 85%), and make the chip open the record. | balance and content | S | high |
| 4 | **Tired researchers can't be seen in the first 20 minutes.** Each passed cheat adds 8 s of tiredness (researchers work at 0.6×), so a careless player is tired on and off from the first passes. But there is no break room yet, no toast, nothing on the map (at this zoom people are a few pixels), and only Stats says "tired". Crunch never appeared in 20 min, so this is the only way to get tired early. Say it once when it first happens ("Passed cheats tire the team: they work slower"), or hold fatigue from passed cheats until the break-room plot exists. | balance and content | S | medium |
| 5 | **The bench result chips use two colour codes at once.** After a two-card round, each chip has a text colour for the truth (green ✓, red HACK) and a border colour for whether the call was right. So a run you got wrong shows a green ✓ in a red box, and one you got right shows a red HACK in a green box. Show the call as well ("you: hack ✗"), or keep only one colour code. | lab visuals | S | medium |

Also seen: by 20 min rain is drawn across the whole map, over rooms as well as outside, before any water gauge exists, and it reads like scratches on the screen (lab visuals, S). The welcome toast covers an open sheet's text and, on the 8 min return, the server room (known). A cut-off "unjudg…" label sits at the left edge beside the grading office. The Work box at 8 min reads "1.23K / 30 · needs 30 here" over a full bar, while its button says it needs a rack (balance and content, S).

Caveat: my shopper took Hire researcher before Hire a grader and so hired its first grader only at 14 min, which kept judged low (30 to 53%). A real first-timer follows the grader toast, if they can find the grading office (finding 1).

![20 min, bench open: the data archive is the only room in view, and the lab is under the HUD](img/round5b-lab-lost-20min.png)

![The fit button with the bench open shows the top of the lab only](img/round5b-fit-bench-open.png)

![12 min: the note line and the empty bank chip over the top row](img/round5b-overlays-12min.png)

![18 min on: fake 16% and honest 68% in red, no explanation](img/round5b-honest-chip.png)

![Bench result chips: truth colour and call colour disagree](img/round5b-bench-result.png)

![Back after 3 h at 8 min: the welcome line and the locked bank (pass)](img/round5b-return-3h-8min.png)

![The Mazes sheet at 3 min: Hire is the first row (pass)](img/round5b-mazes-sheet-3min.png)

```
0-3 swipe, hire: good
  ↓
6-11 plots, automate:
  no dead stretch
  ↓
7-12 grading office
  under the bench (1)
  ↓
10+ note, bank chip
  on rooms (2)
  ↓
14+ camera on the
  archive, lab gone (1)
  ↓
18 fake/honest
  chips unexplained (3)
```
