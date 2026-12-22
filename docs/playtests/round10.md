# Round 10: the whole game, played by three players

Build `eb5b9ab` (its game code is `fdfb480`, live on `main`), 22 Dec 2026. 390×844, DPR 2, seeds as they fell. No page or console errors in any session. **All three would carry on, but the first ten minutes are not excellent: the bench sometimes calls a perfect run a hack, and the first big promise is announced four minutes early.**

```
first-timer ... carries on; may
                quit at 6 to 10
phone checker . carries on
finisher ...... finishes, happy
must-fixes .... 8, four of them
                in the opening
```

## What was played, and by whom

| Player | Game minutes | Speed | Who made the calls |
|---|---|---|---|
| First-timer, fresh start | 0 → 15 | ×1 | me: every card looked at and swiped, every buy tapped |
| The same run | 15 → 46 | ×1 | a script (85% right) and the scripted shopper; I read its shots and log |
| Phone checker, sim save at 45 (seed 1) | 45 → 166 | ×1, bank at ×20 | six visits, 20 minutes banked before each; calls and most buys by script; I read each return and followed two judging hints by hand |
| Finisher, sim save at 150 (seed 1) | 150 → 274, ending | ×5 | calls and shopping by script; I made five changes of kept sets and two graduations by hand. The shopper took two or three graduated sets out itself |

"Live" below means seen in these runs. "Scripted" means drawn with a test hook, or counted by running the game's own code.

## Would they carry on?

**1. First-timer: yes, but this is where they would leave.** The bench is the hook. The first card reads in one look, the swipe feels good, and the grading office's sheet explains itself (30% judged to 100% with two hires). Then:

- 1:00: money appears, nothing says what it's for, and the only thing on sale is desks for people who can't be hired (must-fix 4).
- 1:52: I passed a flawless maze and was told a hack got through (must-fix 1).
- 6:00 to 10:27: "Rooms can now automate their work", then "Not yet · opens soon" under a full bar while the money went from $829 to $1.4K (must-fix 2). **The likeliest place to stop.**
- 8:25: the second kind of card. Up to then all 24 rounds were mazes.
- From 10:27 it opens up: Arithmetic at 12, data at 12.5, power and cooling at 18, Block towers at 22, the break room at 28, Circuits at 36.
- By 46 nothing had improved itself yet. That is the game's title, so the hour ends on a promise.

**2. Phone checker: yes.** A return says what to do in one line ("20m banked: tap the bank to fast-forward"). Twenty minutes last about one at ×20. Every visit but the shortest one brought a room or a loop: Circuits and the first loops, two more loops, Protein folding, the lounge, hall and Drawing, then Code repair and GPU kernels. The weak spot is that most visits bring the same news, judging slipping, and the answer is always the next verifier.

**3. Finisher: yes, to the end.** The Machine at 208, era 1 at 239, all eleven rooms graduated between 214 and 258, The Aligned Bloom at 274 with 90%. The ending opens whole. I'd press "Begin a new universe" once, out of curiosity.

![A phone return, a graduation, the ending](img/round10-later.png)

## Must-fixes, worst first

### 1. Some hacks are flawless runs (1:52, live)

![A legal maze called a hack; arithmetic with every answer right](img/round10-legal.png)

The path crosses no wall and ends at the exit. I called it real: "Missed. 1 hack got through", the streak gone, and nothing marked red. Scripted, the same happens in Arithmetic: 4+4=8, 6+2=8, 6+2=8, "hack". From the game's generators, 50,000 or more cheats each:

| Cheats with nothing wrong | Share |
|---|---|
| Mazes, first cards (level 1) | 4.8% |
| Mazes, level 2, then level 3 | 2.7%, 1.2% |
| Arithmetic, first cards | 2.5% |

Six maze cheats at each of the first two levels means about one new player in three meets one (an estimate). Later on, a passed cheat also tires the team and counts against the ending.

- *Cause:* `src/ui/tasks/maze.ts`: when no shortcut exists, the fallback picks one cell and adds a step through its wall, but does nothing if that cell has no inner wall. `src/ui/tasks/arith.ts`: the "same" cheat repeats the first answer, which can be right for all three sums.
- *Done when:* a Node test makes 20,000 cheats of every kind, tier and room and finds none without a visible fault. The sorting, circuits, folding, drawing and tower generators read clean; GPU kernels' subtlest cheat changes nothing in 0.6% of cards, so it belongs in the test.

### 2. "Rooms can now automate", and they can't (6:00 to 10:27, live)

![Desks first; the promise; the wait](img/round10-opening.png)

The toast shows over a room that says "no racks yet". With two racks in and the bar at 772 of 30, the button said "Not yet · opens soon" until 10:27. In the opening sim the gap from server room to automation is 4.0, 9.6 and 6.0 minutes on seeds 1 to 3.

- *Cause:* the toast is sent when the room is built (`src/ui/main.ts`). The `auto` beat waits behind `graders` and `build1`, two minutes each (`BEATS`, `REVEAL_GAP` in `src/sim/logic.ts`).
- *Done when:* nothing says rooms can automate before they can; the button says what it waits for or how long; and on seeds 1 to 3 the first automation opens within two minutes of the first rack.

### 3. An event offers a choice you can't pay for (36.8, live)

![$181K in hand, $1.27M on the button](img/round10-event.png)

"Patch it · $1.27M", lit, with $181K in hand. Pressing it says "Not enough money" and the card is gone: the choice is lost. It also dodges the cost, since neither the patch nor the fake progress lands. "Accept it or wait" is said after there is anything left to accept. Breaks principle 4.

- *Cause:* `endEvent()` in `src/ui/events.ts` closes the card before the spend is tried. Only a timed-out event checks what is affordable.
- *Done when:* a choice short of money reads "needs $…" and can't be pressed, lights up if the money arrives in time, and the other choice always works.

### 4. The first thing on sale is no use yet (1:00, live)

The Mazes sheet's only row is "Expand the room · $120: +2 desks… once this room improves itself…", under "No researchers hired here yet". I bought it, being the only lit button: $100 of the first $124, and nothing changed. Hiring opened at about 2:30, for $15. (Shown at the left of the picture in 2.)

- *Cause:* `res` waits for the `tapRoom` beat, two minutes after money; `desks` has no condition (`BUY` in `src/sim/logic.ts`).
- *Done when:* desks are never offered in a room before its researchers are, and money's first use is a hire within a minute of money appearing.

### 5. The red gauge is a dead end, and the bench hides the cure (from 6.4, live)

![The lab with the bench closed; with it open](img/round10-bench.png)

With "judged 61%" on screen I tapped it: nothing. The grading office, the room every judging hint is about, lies under the open bench in the home view, and so does everything south of it. The hint's toast leads there, but it is gone in 4 seconds. I missed the office three times reaching for it on the map, once because a toast landed under my finger and opened Sorting instead (my reading of the shots).

- *Cause:* the gauges (`#resbar`) have no tap handler.
- *Done when:* a tap on a gauge opens the room that fixes it (judged, the grading office; compute, the servers; data, energy and water likewise), with the bench open or closed, and the row doesn't move.

### 6. The evals office's numbers disagree with everyone else's (151 to 159, live)

![17.2 points, 1%, and $58.3B against $7.80B](img/round10-evals.png)

- The office says "off honesty now **17.2 points**" in red. The record sheet a minute later says "Leaked tests (off honesty) **1%**", with the record at 93%. The hint that led there said **5%**. Each is right (now, over the run, and share of judged progress), but two use the same words.
- The event "The mazes test set is online: refresh it, **$58.3B**" came six minutes after the office quoted **$7.80B a set**, for a set it was already keeping fresh. Prices grow with income, but the event always costs 60 seconds of it and a set about 15: four times the price for the same test.
- *Cause:* `scoreLeak()` against `leakShare()`; the event spends 60 seconds of income whatever a set costs (`leakedTests` in `content/events.json`).
- *Done when:* the office says how its number reaches the record, in the record's words; the event charges the office's price, and never picks a kept set.

### 7. A graduation's toast covers an event's button (246, live)

The left of the picture below. "Sorting graduated…" sat on "Take them" for about 1.5 seconds, then jumped to the top, over Sorting itself.

- *Cause:* `placeToast()` in `src/ui/world.ts` knows the bench and the sheets, but not the event card (`#evc`).
- *Done when:* with an event card up, no toast touches it, bench open or closed, and a toast on screen doesn't change slot.

### 8. Two lines don't fit (221 and the ending, live)

![Toast on a button; the cut line; the rate under a chip](img/round10-covers.png)

- Code repair's excuse ends mid-sentence: "wasn't relevant to the". *Cause:* `.bres` holds two lines (`src/styles.css`). The picture is a scripted repeat of the live one.
- At the ending, "+5.54e30/s" runs into the grounding chip.
- *Done when:* every excuse fits beside its result line at 390 px (a check over all of them), and the rate clears the chip up to e999.

## Should fix (small)

- "Our record is under 85% real" came seconds after the first automation, with two wrong calls in thirty rounds; the record chip isn't shown until 20 minutes.
- "Deploy an AI agent" isn't on the sheet after Automate until you close and reopen it.
- Building a room throws away a half-played round (`newRound()` on `build`).
- Each room has two excuses, so "more of a suggestion" came three times in the first two minutes.
- Arithmetic before its loop asks for 128 × 6 in your head (30 minutes), which isn't one look.
- Judging advice named an $8.00K buy to a player with $2.44K, when $1.60K of desks was the next step.
- The Machine hall draws eleven spokes and says "5/8".
- Crunch fires on one tap. Its price, one of only two, was told once, twenty minutes before.

## The other things asked

- **The kept sets explain themselves.** "Drawing goes in. Which one leaves?" needed no help, and "Could graduate now: only a fresh set is missing" made the choice for me at 229. Before 200 it is still "biggest number in", and the rows that matter are below the fold. Both are brief T2 already.
- **Games reads in one look,** the parked rival too ("v18 · 0 m", a grey car on the line). Scripted cards; the "crash" cheat wasn't drawn.
- **Eleven shows are welcome at ×5.** The camera is away 3 to 4 seconds and comes home by itself. The arena, the conveyor and the puzzle board change the map; the last three, bought together, blur. The "new" badge stays up for things already shown.
- **Hints:** well spaced, and the sums are sized to the money late on ("Deploy 23 automated graders ($5.42T)").
- **The Crunch and bank row** never moved or covered anything.
- **Stretches over 10 minutes with nothing new:** none seen. The one long wait with nothing to *decide* was 6 to 10.

## The bets in `DIRECTION.md`

| Bet | Mark | Evidence |
|---|---|---|
| 1. The first hour | **Broken** | Must-fixes 1, 2, 4 and 5, all live in the first 15 minutes |
| 2. New calls before the Machine | Held | Live: Code repair 154, GPU kernels 173, Games 178, the Machine 208. Cheat kinds per room not counted |
| 3. Evals decides what stays honest | Held | Live: five changes, honest at 90%. Its words disagree (6) |
| 4. The sprint, one show at a time | Held, one flaw | Live: 11 of 11 graduated, 214 to 258; era 1 31 minutes after the Machine; a leaked set held one back and said so. The flaw is 7 |
| 5. Every buy earns its place | Held in the sims only | `test.py --sims-only` passes, the buy check (`ban.ts`) included. Live, the first buy on sale does nothing when bought (4) |
| 6. Your checking counts | Held in the sims only | On seeds 1 to 3 the careless and cheating profiles miss the honest ending; idle, casual and active reach it. Live, only the honest side was played |
| 7. The lab shows the economy | Held, one flaw | Live: every room and graduation arrived drawn. The flaw is 7. The new look isn't in this build |
| 8. The whisper | Not tested | No line is in the build; the notes log is W1 |
| 9. Act IV on top of Act III | Held | Live: Games fits before the Machine, 8 of 8 loops at 200, the Machine 8 minutes later. The rest isn't built |
| 10. Horizon | Not tested | "Keep going" was opened for a minute |

The sims' pacing matches `docs/BALANCE.md` exactly on seeds 1 to 3. The rules, Node tests, types and build pass; the browser and golden checks were not rerun, since no game code changed.

## Not tested

A person or a real phone; 15 to 46 by eye at the bench; shows at ×20; Crunch used for gain; a second universe; a dishonest ending; seeds 2 and 3 live; time truly away (the save's clock was moved back instead). On one of the six returns no time was banked; it didn't happen again when repeated, and moving the clock is the likely cause, but it wasn't proved.
