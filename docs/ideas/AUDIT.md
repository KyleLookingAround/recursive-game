# Audit of the systems (22 Dec 2026)

The game before the robot plan. *Felt*: in play, on the morning's build (`c44d03f`). *Measured*: in the sims, casual / active, after the new player's fixes; seed 1, or **bold: seeds 1 to 3**. *Think*: opinion. "Off" is the same run with one system switched off: minutes later to the ending, then points of honesty. A minute or two is noise, and casual plays in ten-minute visits, so there one lucky visit can be worth up to ten.

**The headline (measured): once rooms improve themselves, the lab stops listening.** That growth is 84% of a casual lab's progress at 100 minutes and 99% at 130 (active: 95% at 80), and it never asks whether runs are judged or whether there is compute, power, water or data.

- **Never buying another rack, GPU, generator, chiller, curator or dataset after minute 100 costs half a minute to 4 minutes.** The sims make about 500 such buys after that.
- **A casual player who calls seven in ten right ends 3 to 4 points less honest than one who stops grading at minute 4,** and no sooner. Eight in ten breaks even; nine gains a point and one visit. And it only pays early: a perfect round is worth 16 seconds of the lab's work at minute 2, 9 at 20, 1 at 60 and 0.01 at 130. At 160 the note line still said "every call you make counts".
- The cards never notice the lab: 45% of them cheat, always, whatever the mess, pressure, verifier or red team.

## Every system

*Decision*: I weighed two things. *Habit*: I knew the answer and did it again. *Press*: it was lit.

| System | Verb | What it is | Fed by → feeds | Matters (min) | Feels like | Off | Verdict |
|---|---|---|---|---|---|---|---|
| Bench cards | see | **decision** | nothing → early progress, record | 0–45 | itself | casual **−7, +3–4**; active **+13, −1** | **keep**, wire to the loops |
| Streaks | keep going | habit | cards → bench pay | 0–20 | the bench | not run | fold into the room's record |
| Plots | save | decision to 60, then press | money → cards, talent | all | automation | – | **keep** |
| Automation | save | decision to 60, then press | progress → loops | to the Machine | plots | – | **keep**: the real engine |
| Verifiers | save | press | money → judging | 5–60 | GPUs | – | keep |
| Hiring by kind | fill | press | money → a little of everything | 0–10, while people are few | expansions | staff effects: +32 / +26 | one pool |
| Desks, expansions | unlock | press | money → more presses | never by itself | a second price tag | – | cut |
| Seven roles | – | asks nothing | automation → small bonuses | – | each other | 0, −1 / +1, −1 | fold to one |
| Agents, automated graders | top up | habit | compute → runs, judging | to 100 | racks | – | one "fill the room" |
| Compute, power, water | top up | habit | money → agents | 5–45 | **each other** | power, water: 0 / 0 | fold to one |
| Data | top up | habit | money → runs | 10–30 | power | 0 / 0 | rework (below) |
| Model collapse | – | asks nothing | data → pressure | never came | a leak | 0 / 0 | cut |
| Pressure, cheats | – | a number to read | lots → the real share | to 45 | the record | **−10, +3 / −3, +2** | **keep**, show it on cards |
| Judged gauge | watch | habit | graders → runs | to 100 | compute | – | keep, once loops need it |
| Kept sets | swap | habit | leaks → record, graduations | 160 on | clearing a queue | below | rework |
| Graduations | press | press | kept sets → bonuses, buildings | after the Machine | era rows | **0–1, −1** | keep the show, add a stake |
| Events | tap | press | the clock → seconds of income | never | a toast | `MEMO-TEST.md` | mend or cut |
| Crunch, tiredness | dare | a trap | – → half-real progress | two minutes a run at best | the dial, badly | tiredness: 0 / −2 | cut |
| Break room | build | press, once | – → staff ×1.25 | all | a verifier | +5 / +6 | keep |
| Experts, grounding | stock up | press | money, bench → the Machine's graders | never | data | **no grounding, ever: 0** | cut |
| The Machine's verdicts | overrule | decision on the card, nothing after it | – → grounding | 220 on | the bench | as above | keep, pay in something real |
| Eras, Machine levels | press | press | money → bigger numbers | the end | GPUs | – | robots fix this |
| Banked time | skip | habit, welcome | time away → speed | all | itself | – | **keep** |
| Weather | look | asks nothing | – → water | never | scenery | 0 / 0 | keep as scenery |

**The same thing twice**
- **Power and water**, exactly: switch either off and the run is the same to a tenth of a minute. Compute and data play alike: a gauge, a unit, slots, a bigger room. At 160 a casual lab has 2 times the power it needs, 7 the water, 28 the compute and 99 the data.
- **Agents and automated graders.** I pressed "automated grader" about once a minute from 100 to 122 while judged fell from 100% to 31%. Neither mattered.
- **Leaks and cheats:** two ways to say "some of this isn't real".
- **Graduations and era rows:** at 254 I pressed six and two of them without reading.
- **Not the bench.** Its cards (number bases, the crane, the race that respawns further on) were all I looked forward to. The best part of the game is its least connected.

## Synergies

**Real:** automation and plots (loops lift each other: +11 / +8 without); break room and steering; curators' cleaning (+3 / +6); fresh sets and graduations. **Only look it:** data and collapse; experts and the Machine (9,680 grounding stored, 11 used a cycle); supplies and loops; mess or red-teamers and your cards.

**Three missing links, most for the least work:**
1. **Your calls teach the loop.** Its speed follows your record in that room. Tried, with nothing rebalanced: **the bench goes from 13 minutes of an active run to 29 to 38.** It doesn't yet help the casual eye (from 8 minutes better to 18 worse), so the rebalance must make seven right in ten worth more than not looking.
2. **The cards show the lab.** The share that cheats follows the room's pressure. Mess, curators and red-teamers become things you see. Built (22 Dec 2026).
3. **Your record opens the graduation** (the exam, below). Not tried.

*Tried and dropped:* loops that slow down when runs go unjudged. It adds 30 to 40 minutes and still makes neither supplies (2 to 6 minutes) nor plots matter.

## Balance

- **One order wins:** automate first is **11 to 17 minutes sooner on every seed, for both,** at under half a point. With `MEMO-TEST.md`: the shop has a right answer. Never scraping also wins: **2 points, and never later.**
- **Careful (active):** 225 minutes, 91%. A fine first hour; after about 80, care changes nothing the lab can feel.
- **Greedy (spams Crunch, never grades):** about 30 minutes before casual, "fooled". Fair, but one button.
- **Mostly absent (every 20 minutes, never grades past minute 4):** 346 minutes, honest, 86%. The best served: every visit has big things to press. Casual, after 495 rounds of grading at seven in ten, gets the same 86%, an hour sooner; by stopping, 90%.

**Nothing to decide.** *Casual:* at 19 of 28 visits every big buy waiting can be paid for at once, so there's no order to choose. *Active:* waits of 8 minutes or more at 28–38, 56–64, 89–99, 105–115, 141–153 and 162–171. *Felt:* at 5 to 10 I decided a lot (rack, desk, second room, who gets the last two researchers); at 45 only an order; at 100 nothing; at 160 which sets to keep, by guessing; at 210 nothing; at 250 who gives up a place.

## Data, and starting messy

Today it asks to be topped up. Casual runs short at 15 to 20 minutes, which costs about a minute, and never after 45. **Mess isn't felt:** at 100 minutes 75% of the data is messy and 98% of runs count as real, because verifiers grow about fourfold a step. It costs 2 points and hardly any time.

**Starting messy is worth it, as a state and not as a new job.** Judging is weakest in the first minutes, so it's the only hour mess can bite: "counted as real" would open near 50%, not 65%, and the ending stays put. But it isn't a decision by itself: hiring curators is simply right, and with mess four times stronger, never paying for clean data is **6 to 12 minutes and 2 to 6 points** worse. A cleaning mini-game would be the bench again. Show it on the first cards (link 2). *It becomes a choice when* scraping is 2 minutes sooner and licensing a point cleaner on three seeds, which needs spare data to teach faster.

## The evals office

**Asks today:** at 160, keep 4 of 7, with no reason to prefer one; at 210, the rooms left out take most of 14 points off, and there is one place too few whatever you do; at 250, "Mazes goes in, which leaves?", always a graduated room. A neat rhythm with one right answer.

**Off: honesty +6 on every seed, time within 3 minutes, every room still graduates.** Never swapping is **3 points** worse, no slower, and lets out 6 rooms of 11. It is a toll on the record, paid in 14 taps. **Leaning on it:** the 85% honest line (it would need to be about 91%), graduation's gate, one event, a role, a draw on the graders, the seventh room's reveal, two whispers, and the second building with its courier.

- **(a) Cut it:** the run loses nothing it can feel, but the game loses its best late truth: a test stops being one once it's been read.
- **(b) The sealed test before an order:** in a toy (`sealed.ts`, made-up numbers; 0 is no tests, 100 is knowing everything) **"always spend one" is right (97) when tests are plentiful or orders alike.** With a test for every third order, orders of very different sizes, and results that go stale, holding back for a big one wins, 60 to 48. So: a real choice only if tests are scarce and the next orders are in view. It doesn't repeat the bench (a quick eye against a bet). **It does repeat the hunt:** both spend a scarce look on who is faking. Build one, this one first.
- **(c) Better, and it needs no robots: the exam.** Each room has one sealed test, and shows the score it *claims* beside your record there. You choose when to open it. Honest: it graduates. Gaming you: it fails in public, its new cheat comes to your bench, and people take a while to write another. It replaces kept sets, leaks and the gate, and joins the bench to graduations. Leaving must be worth something first (never graduating costs about a minute today). **My pick: (c), then (b) on top.**

## The robot plan (`ROBOTS.md`, as settled on 22 December)

A better plan than the notes it came from: smaller, with the hunt waiting and a push that costs your own future.

- **Truly replaces:** era rows, Crunch, the roles, the late judged gauge. All good to lose.
- **Leaves samey:** four top-ups (compute, power, water, data), agents and automated graders, and events. The plan doesn't mention them.
- **Repeats:** the dial is Crunch with a reason, which is right if its test passes. The line with one cause to find is a picture, not a decision: fine, if nobody counts it as one. The hunt, later, repeats the sealed test.
- **The one thing I'd change: say that everything in it pays into the loops.** The notes send robots' experience to the data gauge, which is 8 to 80 times over at 100 minutes, to hold off a collapse that never comes. A push that speeds up runs would touch 1% of progress. Pushes, experience and grading must all move the rooms that improve themselves, or the pull at the plan's heart pulls on nothing.
- **A warning.** All of it stands on "as well as you graded them", and today seven right in ten is less honest than not grading. Fix that first (change 2), or the ordinary player gets the worst robots for trying.
- **What it was waiting for.** *The pool:* yes; staff are worth about 30 minutes together, but I never felt one row from another, so the rows can go. *What makes room for the heart:* power, water, expansions, roles, grounding and collapse. *Messier data:* yes, as above. *Kept sets into safe:* change them first. *The dial's 3% bar:* casual can't show it, because one visit is 3.5% of the run; measure with active and with the money left over.

## Five changes to today's game, best first

1. **The cards show the lab, and it starts messy** (small). *Done when* the share of cheats moves between 25% and 65% with the room's pressure, and two of three newcomers, unasked, link their data or graders to what they swipe.
2. **Your calls teach the loops** (small rules, real rebalance), and the note line stops promising what isn't so. *Done when* stopping the bench at 100 costs an active player 5%, a casual one who keeps grading beats one who stops, in time or honesty, on three seeds, and a good round visibly lifts the big number at 100.
3. **Fold the supplies** (medium, mostly deleting): one "power and cooling", one "fill the racks", no expansion rows, no grounding. *Done when* a casual run has 400 fewer presses after 100, ends within 3 minutes of today, and what is left costs 3% or a point if missed.
4. **The exam for the kept sets** (medium). *Done when* opening at once and always waiting each lose to reading your record, by 3 minutes or a point, on three seeds.
5. **Events with a price** (medium), in `MEMO-TEST.md`'s shape: lab speed against something seen. At 103 I ignored the new-grader card and it chose the careful side for me; ignoring must not be best. *Done when* three are real by that test and the rest are gone.

## What I couldn't judge

I'm not a person and this wasn't a phone: I read cards from stills, so swiping, waiting and delight are guesses. I played about 35 minutes, by hand at 5, 45, 100, 160, 210 and 250, with a script pressing my choices between, at ×5. I didn't reach the ending, and I haven't played the newest fixes, only measured them. Crunch, streaks and events weren't switched off; on events I rely on `MEMO-TEST.md`, written before three of them were mended. The sims buy all they can afford, so people press less. Read the direction of the tried links, not their size.

```
node tools/balance/off.ts casual
  none,data,power,leak --seed 1
node tools/balance/still.ts active
node tools/balance/sealed.ts
```
