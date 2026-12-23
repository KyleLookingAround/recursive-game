# The Machine's first job: Mazes grades the rounds

## Decided (the founder, 23 Dec 2026)

Yes to building it. Where the paper below differs, this wins.

1. **The evals office goes; the building stays as the exam room.** Until the first room improves itself it stands dark, with no name, dot or badge. Then it lights up, and it never asks for anything.
2. **The ladder follows Mazes' own level.** Its sheet says what comes next: "level 5: every 2 minutes". *As built: the paper's 5, 7 and 9 were one short of the level the game shows; the same steps, at the same minutes, read 6, 8 and 10 ("Level 6: every 2 minutes").*
3. **4 of the last 6 for the other rooms, once the Machine is on.** The envelope holds those six cards with the player's marks on them, the wrong ones too: that is what makes it feel earned. Mazes keeps 8 of 12.
4. **Mazes' sub-lab goes now,** with its price. Its zoom comes back free, later, when it is drawn in the new look (tap the middle of the new table and go in). It changes no number. Not in this landing.
5. **Exempt from the gate's third line:** a gift isn't a choice. The exemption ends if the hand stops having a reason to grade at 100 minutes, before the Machine. After it, the reason is the other rooms' exams.

**Who is grading: the model.** The words are "Mazes grades beside you now". Nobody says "the Machine" here.

**The scene,** started by the last Automate in Mazes. It waits for a round in play to finish and for Mazes to be in view; a tap skips to the end with everything in place.

| Second | What happens |
|---|---|
| 0–2 | the sheet closes, the robots stop, the people look up |
| 2–6 | the robots lift the wooden maze off and lean it on the wall; the pale table opens in its place, dark |
| 6–8 | it lights, the room's light goes pale, a maze draws itself. "Mazes now improves itself" |
| 8–11 | somebody brings a sealed envelope to the table's edge. It opens: the last twelve cards, small, with the player's marks |
| 11–16 | its first round, three real runs, marked ✓ or ✕ by itself, at least one a cheat. If it lets a cheat through, the run ends red with a ✓ beside it and nobody says a word |
| 16–18 | the model: "I have watched you call 78 of these. Let me do some." (the real count). The clock gains its seconds in view |
| 18–20 | a robot lets go of its cart, and the carts drive themselves from then on |

Without 8 of 12 yet it stops at second 11: the sealed envelope stays on the table's edge until the card that earns it, then the rest plays.

**What stays changed:** the pale table and light; carts that drive themselves; the opened envelope by the title board; a lit window over the road; on the bench between rounds "Mazes: 2 of 3. Again in 3:10."; on Mazes' sheet "Grades as you taught it: 7 in 10."

**The active player gets quiet, not a number:** once Mazes grades, the round button lights up only when the boost has under a minute left; otherwise it says "round ready" in plain grey and still opens. No round is opened or taken for them. *Risk to check:* the quiet button must not make a casual player grade less.

*As built:* the quiet button cost no minutes, but a player who left the bench the moment it went grey got their last exam 3 minutes before the end. So once the Machine is on, the button also lights while a room lacks only cards for its exam, and says which: "exam round", and the room's name under it. Two of that round's three cards are then always that room's.

*Done when* a player who has just seen the scene can say, unasked, who is grading now and who taught it.

## The scene's contract, for the map

The rules, the clock, the words and the bench are in `src/sim/exam.ts` and `src/ui/exam.ts`; everything drawn on the map is the 3D look's (`src/study/`). The map asks one question a frame and draws the answer. It keeps no clock of its own, and it never reads Mazes' automation to decide what the table looks like: a room can improve itself for a while before the scene has been seen.

```ts
import { examView, EXAM3, examRoomLit }
  from '../ui/exam.ts';

interface ExamView {
  // before: today's wooden table.
  // playing: `at` runs.
  // waiting: `at` stays at 11.
  // after: all in place, at = 20.
  part: 'before' | 'playing'
      | 'waiting' | 'after';
  at: number;     // 0 to 20
  cards: ExamCard[];  // oldest first
  runs: ExamRun[];    // three, or none
}
interface ExamCard {
  right: boolean; // the player's mark
  cheat: boolean; // what it was
  draw(c, box): void; // the card, small
}
interface ExamRun {
  x: MazeRun;     // as mon[0].x
  cheat: boolean;
  passed: boolean;    // its own mark:
                      // true ✓, false ✕
  t: number;      // 0 to 1, drawn so far
  marked: boolean;    // show the mark
}
```

- **`at`** is in real seconds, whatever the lab's speed (the bank stands at ×1 while it plays). `EXAM_AT` names the marks: `lift` 2, `light` 6, `letter` 8, `runs` 11, `words` 16, `carts` 18, `end` 20. A tap sets it to 20 at once, so every picture must be right when it is jumped to. It never runs backwards, and every second can be drawn from `at` alone.
- **`cards`** is empty until the envelope is on its way, then holds up to twelve. From the start of the scene they are known, so draw the envelope shut until it has reached the table; open it only when `runs` isn't empty.
- **`runs`** is empty while the exam isn't passed: that is "waiting", and it is also how second 8 to 11 knows whether to open the envelope. The three run one after another from 11 to 16. A cheat that is passed: the run turns red (as a revealed cheat does today) *and* wears a ✓.
- **After:** `part` is `after` from then on, on a loaded save too, with no scene. The table is pale, the carts drive themselves, the opened envelope hangs by the title board. A lab whose Mazes improves itself and has not passed loads as `waiting`: pale table, sealed envelope, carts still pushed.
- **`examRoomLit()`**: whether the building over the road is lit: any room improves itself. Before that it is dark and has no name.
- **The other rooms' exams:** `examOf()` is null, or `{ k, at, cards }` for three seconds before room k's building goes up (the show there is today's): the envelope comes to that room's screen and opens on six cards.
- **Drawing it:** set `EXAM3.draw = (c, view, now) => { … }`. Until it is set a plain stand-in is drawn: the table a pale square, the envelope a white one, the cards twelve small ones in a row, the marks beside them. It is there so that the rules can be played and checked before the pictures are ready.
- **Which centre a room shows:** the other rooms' follows their automation, as today; only Mazes' follows `part`. While `part` is `playing` the map draws none of Mazes' own staff and robots.
- **Mine, not the map's:** closing the sheet, holding event cards, hints and rounds back, keeping the round button and the edge badge grey and in their places, bringing the camera, the words in the toast, the seconds on the clock, the skip.

*For checks:* `window.__exam` gives the view (and `marks`, which is `EXAM_AT`), and `__examAt(sec)` jumps to a second.

## What it does, measured

The game as built, seeds 1 to 3 (`node tools/balance/hands.ts`; `--strict` is the guard).

| Casual player | Ends at | Honest | Last exam before the end |
|---|---|---|---|
| grades on | 260, 252, 256 | 95.0, 96.2, 96.2% | 20, 20, 16 min |
| follows the button | 261, 256, 259 | 93.7, 96.2, 96.3% | 21, 26, 17 min |
| stops when Mazes passes | 281, 271, 271 | 85.3, 96.4, 96.4% | passes only 3, 2 and 1 |

- **All eleven rooms pass** for both of the players who grade.
- **To watch:** casual seed 1 that stops grading ends at 85.3 against a line of 85. Look at it in the next balance change.
- **Active players** end at 180, 179 and 180 (176, 175 and 176 before the job), 96.5 to 96.8% honest, the last exam 18 minutes before the end.
- **The eras moved** by a factor of a million (`ERAS`). The exams nearly all pass in the first visits after the Machine, so casual's first era came 20 to 26 minutes after it, against the 28 to 40 the game keeps; now 30 to 36, active 38. It costs casual 4 to 7 minutes and active 5 to 6.
- **The longest stretch with nothing new, Machine to ending:** 10 minutes casual, 13 active (8 before the eras moved; 15 is the limit).
- **Also open:** the player who stops waits longer: casual 16, 19 and 20 minutes (seeds 2 and 3 have two such waits each, the second just before the first era), active 15. That is in the backlog, for the wire to fill.

## The price of passed cheats (the founder, 23 Dec 2026)

"Seven right in ten is an ordinary player, and an ordinary player shouldn't pay for luck." Seven in ten misses three cheats in ten on average, and the free share stood at exactly 30%, so half of those players paid. Now nothing is lost up to 35%, then a straight line up to the old loss at 40%, and the old loss from there on. The honest ending still takes at most 40%.

Honesty at the ending, casual, seeds 1 to 8:

| Right | Before | After | Honest |
|---|---|---|---|
| 7 in 10 | 91.8 on seed 1, 94.9 to 96.2 on the rest | **95.0** on seed 1, 95.0 to 96.3 on the rest | 8 of 8, before and after |
| 6 in 10 | 82.9 89.6 95.0 92.8 91.3 91.4 90.2 87.8 | 83.2 91.1 95.2 95.0 95.3 96.2 92.8 86.7 | 7 of 8, before and after |
| 5 in 10 | seed 3 85.1, seed 6 85.0, the rest under 84 | seed 3 84.1, seed 6 84.2, the rest 73.3 to 83.7 | 2 of 8 before, none after |

- **The new line alone gave the six-in-ten player 2 to 5 points on six seeds of eight,** because they pass 32 to 38% of the cheats, and changed nobody's ending.
- **Moving the eras took some of that back:** 3 points on seeds 2 and 8, 2 on seed 7.
- **At five in ten, seeds 3 and 6 were honest by a hair** (85.3 and 85.0 against 85) and no longer are (84.1 and 84.2). That is the eras too, not the price of cheats. Accepted: that is a player who guesses, and an honest record shouldn't come from guessing. Six in ten, the founder's concern, is still honest on 7 seeds of 8.
- **Nobody pays more than before,** whatever they were shown (a test tries every pair up to 200). In a young lab, with fewer than 50 cheats shown, the loss starts from a count of 45, so that it and the red still begin at the 16th cheat passed; with 50 a player who waves everything through was told a visit later. It is then the smaller of the new line and the old one. The audits and the ending's 40% keep their count over 50.
- **Minutes in the red,** seven in ten, seeds 1 to 8: 120 0 0 10 10 0 10 0. Before the job and this: 151 0 0 10 10 0 10 0.
- **Grading on beats stopping at minute 4** on all eight seeds, by 21 to 29 minutes. Seeds 1 and 4 only just pass on honesty: 95.0 against 95.1 and 95.1 against 95.4, with a point allowed.

---

# The paper

A paper, not a change (23 Dec 2026). Board item 7, from `ROBOTS.md` ("The jobs") and the founder's play of 23 Dec. Nothing here is in the game until the founder and the coordinator say yes. Numbers are from the sims, seeds 1 to 3, rules `e8a05a3` (`tools/balance/firstjob.ts`). **Still to run** marks what isn't measured yet.

```
Mazes improves itself
        ↓
its exam opens by itself
  (8 of the last 12)
        ↓
it grades rounds under you
  you +40 s, it +10 s
  one clock, 5 min at most
        ↓
Mazes gets better at mazes:
  every 5 min, 2, 1, 30 s
```

## What the player sees and does

A casual player (a visit every ten minutes, seven in ten right). Someone who follows only the "next:" line has Mazes improving itself at 56 minutes; an active one at 37.

| Minute | Sees | Does |
|---|---|---|
| 45 | Mazes' sheet has one new row: "Call 8 of its last 12 cards right", and how many are right so far | grades; nothing new to press |
| 60 | **The scene.** At the table, in 20 seconds: the wooden maze is lifted off, a pale table opens and draws its own, a sealed envelope comes and opens on the last twelve cards. It takes its first round, two of three, and the clock gains 20 s. "Mazes grades beside you now" | watches, or taps to skip; no button |
| 100 | the clock gains a little every five minutes. Sorting's row: "Exam: 3 of the last 6, once the Machine stands" | grades when they like; theirs still counts four times as much |
| 160 | Mazes reached level 6 at about 125: a round every two minutes. From Mazes' exam to the Machine the lab is boosted 44 to 49% of the time, not 26 to 30% | the same; no badge, no advice about test sets |
| 240 | the Machine stands since 210, a round every 30 s, the lab always boosted. The other rooms' exams have come one at a time, each with its building | buys what comes next, or stops grading and loses little. The end is at 248 to 253 |

Two corrections to the plan. **The exam can't be in the Machine hall:** the hall's plot opens at the *second* room that improves itself, and Mazes is the first. **And the words can't say "the Machine" yet:** it is some 150 minutes away. Mazes grades; when the hall stands, Mazes' spoke is already lit.

## The evals office: reworked, into the exam room

The owner wants it gone or reworked. The *office* goes: its $3B, its plot at the seventh room, the four kept places, the swapping, the price of each set, the leak seals and badge, the researchers who write sets. **The building stays, as the exam room:** dark from the start, lit when the first room improves itself, not bought, nothing in it to manage. It is where envelopes come from. The walk over the road is already built, for the fresh sets.

## What leaves, and what it held up

| Leaves | It held up | Now |
|---|---|---|
| Leaks | honesty: about 5 points for a lab that kept its sets, 10 to 13 more for one that never built the office | gone. Honest players end at 92 to 97, not 89 to 92. The cheater still ends fooled (34 to 43), the careless one too (74 to 79) |
| Kept sets | a choice, on paper: 14 taps for 3 points | nothing replaces it. That is the point |
| Graduation prices | something to save for after the Machine; the spacing of the shows; the "Next goal" line | removing them (and the leaks) moves the end by 0 to 3 minutes. The exams keep the 90 s between shows. "Next goal" names the next exam |
| Mazes' sub-lab, and the zoom into it | Mazes' gift | the job is the gift. No minute moves without it. **The founder may want to keep the zoom** |
| The "Test set leaked" event | one card | goes |

**The Machine's needs don't change:** it asked for rooms that improve themselves, never for an office or a graduation. **The endings' rules don't change,** but honest gets easier: a six-in-ten player gets there on two seeds of three, not one. After this only passed cheats and a badly checked lab cost honesty. I would leave the line at 85% and look again when the wire (item 9) makes messy data bite.

**The other rooms** keep their building and today's gift, free. They sit their exam once the Machine stands and their loop is as deep as a graduation asks today, so the shows still fill the last forty minutes. (At once, as each room improves itself, costs no time either, 243 to 254, but leaves the end emptier: 17 minutes with nothing new on one seed.) **Their exam should be 4 of the last 6.** At 8 of 12 a casual player gets only 8 to 10 of the 11 through before the end: they don't see enough cards. Same odds for a seven-in-ten player (74% against 72%); a guesser gets through a third of the time instead of a fifth.

## The ladder: the oddity, settled

Today Code repair is built at about 150 (casual) or 103 (active), and improves itself around the Machine. So tied to it, nothing on the ladder moves for the first hour and a half of the job.

| The round comes every | 5 min | 2 min | 1 min | 30 s |
|---|---|---|---|---|
| Code repair: casual | 60–70 | 150–160 | 180–190 | 210–220 |
| **Mazes' own level (6, 8, 10): casual** | 60–70 | 122–132 | 172–183 | 207–218 |
| Code repair: active | 37 | 103 | 129 | 147 |
| **Mazes' own level: active** | 37 | 85 | 127 | 152 |

**Tie it to Mazes' own level.** The owner said "based on the level of a related sim", and nothing is more related than the room that does it. It is one rule, it moves from the second hour, and you can see it coming on Mazes' own sheet. Endings are the same to 0 to 5 minutes. Code repair keeps its test service.

## The numbers

Minutes to the end, and honesty. "With" is the plan above.

| Player | Without | With |
|---|---|---|
| casual, 7 in 10 | 263–273, 89–90% | **248–253, 92–96%** |
| active, 8 in 10 | 175–176, 92% | **174, 96–97%** |
| casual, 9 in 10 * | 260–263, 91% | 241–242, 96% |
| casual, 5 in 10 * | 281–284, 65–80% | 265–281, 72–83% |
| casual, stops when Mazes is ready * | 285–300, 79–90% | 265–273, 85–96% |
| active, stops then * | 234–235, 91% | 212–214, 97% |
| idle * | 358, 87–88% | 331–333, 95–96% |

\* run with 8 of 12 for every room; **still to run** with 4 of 6. The Machine comes at 210 (it was 210 to 220), active 137 (138 to 139). About 15 of casual's minutes are the job; the rest is the leaks and prices going. An active player gains nothing from the job: their clock is already full. For them it is permission to stop.

One thing to mend in the build: on casual seed 1 Abstraction's show comes 3 minutes before the end, and the guard wants 5.

**Guards:** the kept-sets, refresh and three "never builds the office" checks go with their subject. The three on graduations (all eleven rooms, 85 s apart, the last 5 minutes clear) stay and count exams. New: nobody ends later or less honest for a job; a player who stops grading when Mazes passes ends honest. Old saves start fresh.

## The gate

1. **A new kind of thinking or touch, or it replaces one. Yes, by replacing.** It asks nothing new; it takes away 14 swaps and 11 purchases.
2. **Changes two systems, changed by one, visibly. Yes.** It changes the bench's clock and, through it, every room's speed; how well you grade changes when it passes (60 to 70 minutes at seven in ten, 80 to 131 at six) and how much each of its rounds adds.
3. **Two ways to play, neither always best. No.** Grading on always beats stopping, by 14 to 22 minutes casual and 38 to 40 active. `HANDOVER-TEST.md` settled this: a job is a gift, not a choice. It needs the founder's exemption, as "Do they stay?" has.
4. **Worse without it; leaving it costs only what you might have had. Yes, but not for everyone:** 14 to 20 minutes for a casual player, about 25 for one who is away, nothing for one who never leaves. It never takes anything back. (As built, with the eras moved: casual ends 7 to 13 minutes sooner than before the job and away 14 to 17; active ends 4 minutes later, since the eras now wait for the faster lab.)
5. **Something goes. Yes:** leaks, kept sets, the office, graduation prices, the sub-lab, one event.

## Beside it: a bigger step sooner

From 30 to 60 minutes the "next:" line takes 110 taps, and 88 are single AI agents and automated graders. A lower share of the purse can't fix it: the line buys each one the moment it can be paid for, so there is never money for five.

**So those two sell in fives** (built 23 Dec 2026, `FIVES`). Once ten of them stand (agents: in that room), a press buys five, and the row waits until all five can be paid for: "+5 at once" with the price, or "+5 needs" while the money is short. Never more than there is compute for, and agents only when the graders can judge all five, so that a five never makes the lab worse by itself: otherwise one, and the row says "one: few graders". The owner's tens come first, exactly as they were:

```
money for ten times
  the next ten?    a ten
ten of them stand? five*
otherwise          one
* agents: only if all
  five can be judged
```

Following the "next:" line alone, seeds 1 to 3 (`node tools/balance/nextline.ts`, `--from 1e9` for the old rule):

| | One at a time | In fives | Agents without asking the graders |
|---|---|---|---|
| Taps, 30 to 60 min | 99, 101, 106 | 64, 65, 64 | 46, 43, 48 |
| Taps until a room improves itself | 278, 278, 285 | 214, 201, 220 | 189, 190, 190 |
| That room, at | 53, 54, 58 min | 53, 51, 54 min | 51, 49, 52 min |

The last column was tried and not taken: about 18 taps fewer, but the first era on casual seed 2 came 0.4 minutes inside its guard, and a press could leave runs unjudged.

The endings, in minutes, all honest (both with shoppers who don't improve the Machine past the grid, as they do from the same day):

| | One at a time | In fives |
|---|---|---|
| casual | 261, 253, 257 | 258, 256, 256 |
| active | 183, 182, 183 | 183, 183, 183 |

**That the tens are untouched:** `tests/bulk.test.ts` holds the old rule beside the new one, for 0 to 60 owned and eight sizes of purse: wherever it bought a ten or topped one up, the same number is bought now. `ui buy fives` reads the row before each press and counts what the press bought.

## To decide

1. The exam room: the building stays and is never bought. Yes?
2. The ladder on Mazes' level, not Code repair's. Yes?
3. 4 of 6 for the other rooms, and only after the Machine. Yes?
4. The sub-lab goes, or keeps its zoom?
5. The exemption from the gate's third line.

## Run it again

```
node tools/balance/firstjob.ts
  casual,active today,job
  --set ladder=maze,late=4/6,
        first=2,sub=0
```
(On one line, without spaces in `--set`.) The tool patched the rules as they stood before the exams, so it left with them: run it at commit `bda8f60`.
