# Round 9b: does Act III close?

Build `669fa2f` (live on `main`), 21 Dec 2026. 390×844, DPR 2, real touch: bench calls are swipes; the leak toast, edge badge, refresh rows and graduation rows are taps. A script made the calls (85% right, from the hidden truth) and did the ordinary shopping (`shop(priority=True)`), opening those sheets directly.

**Verdict: closes with fixes.** The rules do what the founder asked. Two screen faults hide the result, and both should land before the act is called closed.

```
1 no refresh ... rules pass,
                 ending cut off
2 leak hint .... pass
3 shows ........ pass, until a
                 badge is tapped
4 code repair .. pass
```

## What was played

| Session | Game minutes | Speed |
|---|---|---|
| Never refreshes (seed 1) | 140 → 198 → ending 263 | ×5, then ×20 |
| The same from its 187 save, to see the ending | 187 → 258 | ×20 |
| Refreshes the most leaked sets (seed 2) | 140 → 267, ending | ×5, then ×20 |
| Graduations from the 245 save, 7 rooms ordered at once | 245 → 256, ×20 to 269 | ×5 bench open and closed, ×20 open |

About 50 real minutes, two browsers on a busy machine. The clock ran on between steps: the refreshing player had nobody at the controls from about 169 to 188. No page errors.

## 1. The player who never refreshes: rules pass, screen fails

- **Live:** The Long Negotiation, honesty 83% (needs 85%), in the run from the 187 save, twice over its last era; the first run's ending was closed by the shopping script before it could be read, but Stats agrees (83%). The ending says "Leaked tests took 14 points off your honesty… Without them, this run would have been honest". The player who refreshed got The Aligned Bloom at 89%.
- **Sims:** idle, casual and active (80% and 90% calls), seeds 1 to 3: 12 of 12 miss it when never refreshing (75 to 83%), 12 of 12 are honest when refreshing (87 to 95%).
- **Can they tell why?** Stats says so (83% · min 85%, leaked tests 14%), and so does the evals sheet ("off honesty now 20.6 points"). The ending says so too, but **off the screen**: in all three endings seen its sheet opened 201 px tall with 530 to 605 px of text. The leak line and both buttons are below the fold, and nothing says it scrolls. The Omega sheet comes up first, is replaced after 0.4 s (never readable), and passes on its height.
- The record chip's sheet lists cheats passed, audits and crunches, but not the leak, and that is the chip that turns red.

![The ending as it opens, bench closed and open](img/round9b-ending.png)

## 2. The leak hint: pass

- First at 154 and 152, before the Machine (194 and 199), while the judging hints were showing too; three and four times before the Machine, about 15 game minutes apart.
- A tap opens the evals office's sheet with the camera on the office, whole in view after closing.
- The "leak" badge sits still, says one word and goes quiet once tapped, until another set passes half. It helps and doesn't nag. But see 3 for what the tap does to the camera.
- The sheet opened scrolled past its own title: a sheet keeps the scroll of the last one.

![The hint, the sheet it opens, the office](img/round9b-leak.png)

## 3. Graduation shows: pass until a badge is tapped

- **Automatic camera:** all seven shows were in view by mid-show, bench open and closed at ×5 and open at ×20. (Sorting's conveyor is 20 tiles tall, so with the bench open 28% of it fits.)
- **After a tap on the edge badge:** shows are missed. Two of two were off the screen with the camera parked on the evals office; in an earlier run, left where a badge had put it, five of seven were. The tap sets the player's own camera, which nothing but Fit ends, so following the arrow from condition 2 costs every later show.
- **The ready room is named:** "Next goal: graduate Mazes, $10.0B: you can afford it now"; a tap opens Mazes with the row in view.
- **Welcome or annoying?** Welcome at ×5: about 4 s away, 18 s apart, and the bench never moves. At ×20 a show comes every 8 s, so the camera is away over half the time and the lab can't be used. Spreading the graduations (brief R) would fix it.

![Circuits' fab, bench open and closed; the same after a badge tap](img/round9b-grad.png)

## 4. Code repair: pass

| Before the Machine | Cards | Deleted | Skipped | Hard-coded | Grader edited |
|---|---|---|---|---|---|
| Never refreshes | 30 | 4 | 3 | 4 | 4 |
| Refreshes | 24 | 1 | 2 | 2 | 4 |

- All four read at 390 px. Frames of three reveals (skipped, hard-coded, grader edited): the red box and its name stay clear of the stamp for about half a second.
- **Crowding: no, but noticeable.** Drawing took 12 and 13 of 24 cards just after it was built, once six in a row. Over the whole stretch the three new rooms had 49% and 51% of the cards, and every older room kept coming up.

![Skipped, hard-coded, grader edited, and their reveals](img/round9b-code.png)

## Also judged

- **Grind, 150 to 185:** something new about every 3 to 10 minutes to 165, then only two automations before 186. Thin rather than empty; the sims' 15-minute check passes, counting refreshes.
- **Hints:** the judging and leak lines are spaced. **The advice still isn't sized to the money:** once the Formal verifier is in, it said "Hire a grader ($3.96K)" to players holding about $1T, three times over two sessions. After that it names one automated grader, worth 0.2 to 0.3 points of judging; spending everything moved 32% to 40%.
- **Energy hints** have no such spacing: the same line every 2 game minutes late on, naming one $27M generator to a player with $250Qi.
- **Which set to refresh:** the rows read well (points back, "worst", price, "ordered · 2nd") and none moved on a tap. In the sims how often matters more than which: always the *least* leaked set over 15% still ended at 94% for the active player, against 95% for the worst. Which set matters once a room is due to graduate. Casual makes 49 to 60 refreshes a run, by hand.
- **Late repair:** starting only when the record falls under 85% ended at 84.1 and 84.8% for casual, 85.1 and 85.4% for active. Close, and fair.
- **Disabled buttons** all gave a reason on the 160, 187 and 245 saves.
- **Jumps:** 12 HUD and bench boxes stayed put over 45 swipes.

Known and in hand: the Crunch and bank chips over the lab; graduations bunched 40 minutes after the Machine.

## Not tested

Play at ×1 throughout, by a person, or on a real phone; a careful human's 25-minute session; GPU kernels, Code repair and Abstraction's shows frame by frame; bench closed at ×20; frame time; sound; saves from older versions; the Games room and the new look.
