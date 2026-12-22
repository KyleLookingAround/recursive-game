# Is handing over a choice? (22 Dec 2026)

**Stop, as a choice. Go, as a gift with a moment of truth.** At the plan's own prices a player who calls nine in ten should simply give everything, on every seed. A price can be found that makes them hesitate, but then the choice is not about jobs: it is "how much do I look away?", which is Crunch with a better story. The smaller design (below) makes nobody worse off and is most of the good part.

Rules: `bb70adb` (rounds, messy cards, no Crunch), plus three jobs in a tool: sorting the data, checking the runs, grading the bench. *Measured* means in those sims, seeds 1 to 3. *Toy* means a boiled-down copy that matches the sims within about 3% on time and 4 points on honesty, one plan excepted (it understates "data and checks", for a player who stays, by about 6%). **The plan gives no prices for the jobs, so these are my guesses:** a job done perfectly makes the lab 25% faster (grading: a round's 50%), the Machine is 80% as good as you at the same calls, a job nobody watches adds 10%, and 30% of its mistakes become fake progress. It can watch one.

## What happened (measured: minutes to the ending / honesty)

| Player | Keeps everything | Gives everything | Gives by record (8 in 10) | Smaller design |
|---|---|---|---|---|
| stays, 9 in 10 | 144–147 / 92 | **136–140** / 89–92 | 136–140 / 89–92 | 142–146 / 93 |
| stays, 7 in 10 | 159–164 / 88–91 | 148–156 / **84**, 87, **84** | 147–164 / 89–91 | 157–162 / 89–92 |
| visits, 9 in 10 | 222–223 / 91 | **175–179** / 91–92 | 175–182 / 91–92 | 181–188 / 92 |
| visits, 7 in 10 | 228–230 / 90–91 | 185–188 / **82**, 90, 85 | 184–230 / **82**, 92, 91 | 193–199 / 86–92 |
| mostly absent | 267–272 / 90 | 216–221 / **85** (just short) | keeps everything | 224–231 / 91 |

Bold honesty misses the honest ending (85). The absent row is for rooms taught at 7 in 10; "by record" there means the record never shows enough, and its smaller design is seeds 1 and 2.

**Against what I wrote down first**

1. **Neither extreme wins: fails.** At nine in ten "everything" is the fastest and stays honest on all six runs. At seven in ten it is a trade: fast, or honest.
2. **Not the same for everybody: passes,** but only by how good your eye is.
3. **Looking pays: fails.** Reading the record is worth 1 to 4% (toy), and over 3% for one player of four.
4. **Each job kept and given: passes in the toy,** for a dull reason: grading arrives so late that it hardly matters who does it.
5. **Being away costs nothing: fails if they give everything,** passes in the smaller design.
6. **Survives my guesses: no.** Of 1,500 random sets of prices, 5% pass 1 to 4.

**The best case for the plan.** If looking away adds 30% and a job itself 15%, with mistakes 2 to 3 times dearer and no leaking sets, the toy passes 1 to 4, and still does after 11 of 14 halvings and doublings. In the sims, nine-in-ten players then finish 23 to 33% sooner by giving everything and watching nothing, honest on two seeds and at 75 to 80 points on the third, where Sorting was badly taught. That is a real gamble, but looking away pays twice what the job does, and nothing makes anyone change their mind later (a plan that never changes loses 0 to 6%, toy). If you want a dare, build it later as one plain dare, not as six switches.

## Facts that break the plan as written

- **Grading can't be one of the first two jobs.** Code repair improves itself at 158 of 186 minutes (active) and 240 of 291 (casual), *after* the Machine. Worth: 0 to 3% there. Given with the first room that improves itself, it is worth **15%** to someone who visits (seed 1).
- **The 5, 2, 1 minute, 30 s ladder does nothing** if a prize lasts until the next round: every step is always on. If a prize lasts 30 s, the job is worth nothing to a visitor even from the first loop (224 minutes against 223 for keeping it). And Code repair climbs all four steps in its first 28 minutes (casual: 46), the last as the game ends.
- **The data and the checks move nothing today.** Perfectly sorted data from the first loop: 1 minute and 1.3 points. Every run checked: 4 minutes. They need a wire to the loops, or they are pictures.
- **A casual player's record is too thin.** When Sorting improves itself they have seen 3 to 9 of its cards, and 5 to 10 of Arithmetic's (active: 25 to 37). At 5 cards, a "4 of 5" bar lets half of the seven-in-ten rooms through. With 3 cards there is nothing to read.
- **An untaught room has no answer.** "As well as you taught it" says nothing of a room whose cards you never saw.

## The exam

Toy, exact odds, 36 rooms. A room is secretly gaming you or not; catching cures it, passing sets it off. **Open it at once:** that loses 0.3% of the exam's worth on average, 7% at worst; waiting for 6 cards loses 44%, never opening all of it. Both a fail and a wait cost minutes, and only the wait is certain. If the job is also frozen at how well you had taught it, "three more cards, then open" loses 4%. If a room only ever gets one exam, a fixed bar on your record loses 0.5 to 1.5%. **I found no best moment that isn't one line.** So the exam is a scene, and a good one; it isn't a bet. Seeing its tell in the cards is something a toy can't have.

## "You can watch only so many"

It does no work for anyone who stays (0 minutes between watching none and three), nor for nine in ten (about 1). It is worth 6 to 13 minutes a step to a visitor at seven in ten, up to two. Taking it from your *time* changed nothing, because time is spare. Taking it from your *record* is backwards: it grows for those with few mistakes to catch. If a number is wanted, tie it to something everybody passes (the verifier's step), and call it a picture. **I would leave it out.**

## What to build instead

**The job runs underneath, and your hand goes on top.** The room passes, the show plays, the job is done from then on, about as well as you taught it. Nothing is switched off: grade a round and yours counts while it is better. Nothing to watch, take back or regret.

*Measured:* against keeping everything, 1 to 2% sooner for a player who stays, 14 to 18% for one who visits, 15 to 16% for one who is mostly away. All honest, on every seed run. (Every exam is taken as passed here, even an absent player's.)

**For the brief**

- **Exam:** 12 cards from that room, 8 of the last 12 right. That passes seven in ten 72% of the time, nine in ten always, a guesser one time in five. (At 10 of 12, the seven-in-ten player, who needs the help most, fails three times in four.) When a room starts improving itself, its cards come first until it has them (`benchWeight()` already does this for late rooms). A fail costs the next 12 cards, and brings its cheat to the bench. Say what it needs on the row, so it is a goal and not a guess.
- **Prize:** lab speed × (1 + 0.25 × right share × 0.8) for data and checks; the same with 0.5 for grading. **The better of the hand's and the Machine's, never both.**
- **Who grades:** the first room that improves itself, or the Machine hall's first spoke, not Code repair. Let Code repair make it *better* (0.5 up to 0.8 as good as you), and let the shorter wait be what you see.
- **Don't send the Machine's round through `finishRound()` as it is.** It keeps the better prize *and* takes the new length: a hand's ×1.5 with 1 second left becomes ×1.5 for five minutes. And your next round cuts the Machine's five minutes to 30 seconds. Keep two prizes and use the larger.
- **Rebalance:** a visitor finishes about 35 minutes sooner from three jobs. Land two, then look again.
- *Done when* no player on three seeds ends later or loses the honest ending by accepting a job, and a visitor who taught well ends at least 5% sooner than one at seven in ten (5% in the sims).

## What a sim can't tell

Whether giving away the best part of the game feels like relief or loss; whether people keep grading once it isn't needed; whether anyone opens an exam out of nerve and not sums; whether "as well as you taught it" is felt. My guess that people are 12% better in some rooms than others is only that. The rooms' other jobs, taking one back, and the robots weren't modelled, and in the sims the player who visits shops every minute, so read differences, not minutes.

**Three newcomers, on a tappable picture:**
1. After the exam: "What has changed? What will you do now that you didn't before, or stop doing?" (They should name the job.)
2. A room with 7 of 12 and one with 11 of 12, both asking: "Which would you let do it, and why?" (If all three say 11 at a glance, it is reading, not choosing. Fine for a gift.)
3. Once it grades by itself, say nothing for two minutes. Do they still take a round? Ask why.

## What would count, written before measuring

Two scores: minutes to the ending, and points of honesty. One plan *beats* another when it is 3% sooner or 1 point more honest, and not worse by as much on the other. Seeds 1 to 3, players who call seven and nine in ten right. A visiting player shops every minute here and only their *hands* come every ten minutes, so one lucky visit (3.5% of a run) can't decide it.

**Go,** if all of these hold:
1. **Neither extreme wins.** "Everything at once" and "nothing ever" are each beaten by some other plan. (The founder's stop, made a little stricter: being best on one score only isn't enough, or a slider from fast to honest would pass.)
2. **The best plan isn't the same for everybody.** It differs between seven and nine in ten, or between a player who stays and one who visits, or it changes during a run.
3. **Looking pays.** A plan that reads your record in each room beats every plan that can be said in a sentence without it.
4. **Each job is sometimes kept and sometimes given,** by plans nothing beats. A job that isn't is a gift, whatever the others do.
5. **Being away costs nothing you have:** the mostly absent player ends honest, and no later than today.
6. **It survives my guesses:** 1 to 4 still hold with each guessed price halved and doubled.

**Stop,** if 1 fails at the plan's own prices and no single change to them mends it. **Go with changes,** if one or two named changes make it hold. **A gift,** job by job, where 4 fails.

For the exam: it is a choice if the best moment beats the best one-line rule ("open at once", "after n cards", "at a record of r") by 3% of what the exam is worth. For the watching limit: it does work if taking it away changes which plan is best.

## Run it again

```
node tools/balance/handover.ts
  visits 0.9 -,dcg,dcg?
  --seed 1,2,3
  (--set under=1: the smaller design)
node tools/balance/handtoy.ts --sweep 1500
node tools/balance/exam.ts
```
