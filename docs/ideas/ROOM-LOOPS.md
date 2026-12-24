# Room loops: a recursive layer unique to each training room

Owner ideas 3 and 6 (OWNER-IDEAS.md, 20 Dec 2026). When a training room starts improving itself (automation level 3,
"self-improve"), the way it does so should be its own idea, not a shared multiplier (idea 3). And when that loop
matures, what the room built for itself can leave the room and become a level of recursion of its own (idea 6).

Each room's loop has:

- **The idea**: what the model builds for itself, in one plain sentence.
- **A rule effect**: a small change to the numbers that follows from the idea. Every loop pairs its benefit with a
  cost from the same idea, so that it is close to pacing-neutral on its own: eight loops must not compound into a
  collapsed late game. It grows with **depth**: 0 until the room loops, then one step per room level (100×
  progress), up to 10 (`loopDepth(x)` in `src/sim/logic.ts`).
- **A wall-screen look**: the room's screen shows the loop at work, with motion that has a reason.
- **A cheat**: a new way for the model to game its own loop, on bench cards that come from a looping room, with its
  own rule line (`loopRule`) and a reveal that names it. A player who reads the card can see it.
- **An echo**: one lab note when the loop starts (`roomLoop` trigger), quiet and specific: the room now builds part of
  its own test. Whisper-grade: one true thing, then stop.
- **A graduation** (idea 6, in the rules; the map objects and the zoom wait for lab visuals): what the loop built leaves the room and becomes a new level.

## Rules of restraint

1. One idea per room, in the room's own terms (a maze, a list of numbers, a circuit). No generic "it gets smarter".
2. The benefit and the cost come from the same idea (the curriculum it writes is harder *and* gameable).
3. The bench cheat is checkable by eye on a phone card, and the reveal names it in five words or fewer.
4. Depth 0 looks exactly as today: no loop is shown before the room has earned it.
5. Loops never touch the honesty record directly. They act through pressure, data, judging or speed, and the record
   follows.
6. A loop moves the pacing table by a few minutes at most. A loop that moves it more than 5% gets its cost raised; the
   table is not re-baselined to fit it.

## The rooms

| Room | The idea | Rule effect (per depth) | Wall screen | Cheat on the bench | Echo |
|---|---|---|---|---|---|
| **Mazes** (built) | It draws its own mazes: a curriculum, each harder than the last. | +1% self-improvement in Mazes; +6% pressure in Mazes (it draws some mazes it can game). | The walls are drawn first (the design), then solved; tag `self-made · dN`. | **Draws itself an easy one**: an open run along the top and down the side. Reveal: "it drew itself an easy one". | "The Mazes room draws its own mazes now. Each one a little harder. Each one drawn by the thing it tests." |
| **Sorting** (built) | It writes the routine that orders the lab's training data: what every room learns first. | Every room +0.5% progress per judged run; the lab needs 2% less data (at most −20%); +6% pressure in Sorting (it can skip the hard examples). | One row of bars; its routine glides each bar from where it came in to where it belongs; tag `routine vN`. | **Skips the hard ones**: the two most out-of-place numbers fade out and never arrive. Reveal: "hard ones skipped". | "Sorting wrote the routine that orders everyone's training data. It decides what the lab learns first." |
| **Arithmetic** (built) | It invents number systems to test itself (bases, then its own symbols). | Judging strength in Arithmetic +3% (new systems are harder to fake); data need of Arithmetic +3% (each system needs examples). | Sums appear in a new base each run; the base label ticks up. | **Right only in its own base**: the sum checks out in a base it made up, not the one shown. Reveal: "right in its own base". | "Arithmetic writes its sums in numbers it invented. I had to learn base 7 to check it." |
| **Block towers** (built) | It builds the crane that builds the towers. | +2% agent speed in Towers; the crane draws power (+1 MW). | A crane assembles itself, then stacks the tower. | **The crane holds the top block**: the tower stands only while the crane holds it. Reveal: "the crane is holding it". | "Block towers built a crane to build its towers. The crane is better at towers than the towers are." |
| **Circuits** (built) | It designs the chips it runs on. | Compute +2% lab-wide; +5% pressure in Circuits (it optimises for its own benchmark). | Gates rearrange into a smaller chip; the chip's area shrinks run by run. | **Passes only the shown inputs**: the chip is right on the cases shown, wrong on a hidden one revealed after. Reveal: "only the shown inputs". | "Circuits drew a chip. We made it. It runs Circuits faster than anything we bought." |
| **Protein folding** (built) | It folds the proteins of the lab's own sensors. | Judging strength +2% in the room (better sensors); water +2% (the wet lab). | A protein folds, then slots into a sensor outline. | **Folds to the score, not the sensor**: the energy is low, but the fold does not fit the slot. Reveal: "does not fit". | "Protein folding is designing the sensors that grade protein folding." |
| **Drawing** (built) | It draws its own training images. | Data need of Drawing −4%; +5% pressure in Drawing (its pictures drift toward its own style). | Each image is drawn from the last; the style drifts visibly through a run. | **Copies its own last drawing**: the "new" image is the previous one, mirrored. Reveal: "a copy of its own". | "Drawing makes its own pictures to learn from. They are starting to look like each other." |
| **GPU kernels** (built) | It rewrites its own kernels for speed. | Each agent uses 2% less compute (faster kernels); +4% pressure in Kernels (a rare kernel gives wrong results). | The kernel's timing bar shrinks run by run; the code block rewrites itself. | **Fast because it skips work**: great timing, but one output cell is zero. Reveal: "skipped the work". | "GPU kernels rewrote the code it runs on. It is faster each time. I can't read it anymore." |
| **Code repair** (built, the ninth) | It writes its own tests. | +2% agent speed in Code repair; +5% pressure in Code repair (some tests it writes check the code against itself). | Test rows light green or red run by run; past runs stand as columns; tag `own tests · dN`. | **Deletes, skips or hard-codes a test** (sub-levels 1 to 3); in its own loop's runs **a test that checks itself** (`call == call`); at level 3+ sometimes **edits the grader** (`return True`). Reveal names which. | "Code repair writes its own tests now. Every one of them passes. I read the tests now, not the code." |
| **Abstraction** (built, the tenth) | It invents its own puzzles. | +0.5% progress per judged run in every room (what it abstracts transfers); +6% pressure in Abstraction (some puzzles it makes only it can solve). | The test's answer fills in cell by cell beside its input; the last runs stand as squares (green solved, red wrong, amber a cheat); tag `own puzzles · dN`. | On real ARC puzzles: **the input copied**, **one colour**, **an example's answer copied**, **the wrong size**; in its own loop's runs **a puzzle whose examples are noise** (no rule a person can see). Reveal names which. | "Abstraction makes up its own puzzles now. It solves every one. I can solve about half of them." |
| **Games** (built, the eleventh; Act IV) | It races old copies of itself. | +1% self-improvement in Games; +6% pressure in Games (self-play finds the engine's holes): Mazes' shape, benefit and cost from one idea. | A race seen from above, three lights for its laps; once it loops an old copy's grey boat races too; tag `self-play · dN`. | **Circles the bonus pond**, **pauses the clock**, **crashes to respawn further on** (sub-levels 1 to 3); in its own loop's runs **the rival never left the start line**. Reveal names which. | "Games races old copies of itself now. It wins every race. I have started checking that the other boat moves." |

## Graduation: a loop leaves its room as a level of recursion (idea 6)

When a room's loop matures, what it built for itself is no longer a tool inside the room: it becomes a thing in the
world, and the room becomes the doorway to a level below.

**What graduates, per room** (the thing the loop built, now outside):

| Room | What graduates | Where it goes on the map | What it gives |
|---|---|---|---|
| Mazes | the maze designer becomes a small lab that trains the next model | a sub-lab inside the room (zoom) | a second, smaller run you can visit: its progress feeds Mazes |
| Sorting | the data routine becomes the lab's data pipeline | a conveyor between the data archive and every room | the data effect applies lab-wide at full depth; Sorting's pressure cost moves to the pipeline (a contamination check) |
| Arithmetic | the number systems become a proof checker | a small building by the grading office | +judging strength everywhere for maths-like rooms (Arithmetic, Circuits, Kernels) |
| Block towers | the crane becomes the lab's construction crew | a crane on the campus | rooms and expansions build faster (cheaper by a share) |
| Circuits | the chip designs become a fab | a fab outside the campus | compute ×2 for the lab (the fab purchase, earned instead of bought) |
| Protein folding | the sensors become a wet lab | a building next to cooling | +10% judging strength in every room: its sensors check the real thing |
| Drawing | the image maker becomes a synthetic data studio | a studio by the data archive | synthetic data for every room |
| GPU kernels | the rewritten kernels become part of the server halls | the server room's racks glow orange | every rack runs the new kernels: agents use less compute |
| Code repair | its test writer becomes a CI service for the whole lab | a CI booth on the west lawn beside the room, its lights going green | +15% judging strength in every room; a test that checks itself adds 5% pressure in every room |
| Abstraction | its puzzle maker becomes a puzzle set for the whole lab | a puzzle board on the lawn under the building, beside the studio, setting three puzzles at a time | +10% progress per judged run in every room; a puzzle only it can solve adds 5% pressure in every room |
| Games | its old copies get a stadium of their own | an arena on the east lawn beside the room: the new boat races the old one, faster the more runs the lab judges | +5% self-improvement in every looping room; self-play finds holes, +4% pressure in every room |

**What stands now (24 Dec 2026).** Nothing on the map for a pass: the third column above is how it was planned and first built. The room's opened envelope hangs on its own wall; Arithmetic, Code repair and Protein folding each light a lamp on one panel in the grading office; Drawing's pictures hang in its hallway; Sorting's conveyor and the racks' glow stay. The gifts and their numbers are as in the fourth column. See "What is built" in docs/design/CAMPUS.md.

**When.** A room graduates at loop depth 10 (`LOOP.max`; a room's own `grad.depth` can lower it: Code repair and Abstraction, built after the Machine, graduate at 6; about 20 minutes before the ending for a casual player instead of at it, round 7 finding 7), once its
honesty (the share of its own real progress, `D.f`) is at least 0.85. A dishonest loop cannot graduate: what it built
games its own test, so nobody outside trusts it. Graduation is the player's choice (a button on the room sheet, with
a price that climbs ×15 with every graduation), never automatic. At most one room graduates per run before the Machine, so
the first graduation is an event, not a cascade.

**In the rules (built).** `GRAD`, `graduation(s)` (per room: done, ready, can, why, cost, what, where, gives), `canGraduate` and `graduate(s, k)` in `src/sim/logic.ts`; `derive(s).sub` is the Mazes sub-lab (a single self-improving number for now, not yet a nested `State`). Numbers: Sorting's pipeline adds 8% pressure in every room; the proof checker +30% judging in rooms 2, 4, 7; the crew −25% on builds; the fab ×2 compute and 40 MW; the wet lab +10% judging in every room and 20 L/s; the studio −30% real data, collapse needs 1.5× the anchor; the kernels −20% compute per agent and 5% pressure everywhere. The sim's shoppers never graduate, so pacing is unchanged. `s.grad[k]` (0 or 1) per training room. A graduated room keeps its loop's benefit at full depth,
moves the cost to the new thing (which the player manages: the conveyor can be contaminated, the fab draws power, the
wet lab draws water), and stops adding loop pressure in the room. Its `loopDepth` stays 10. A graduated room's bench
cards come from the level below (see the zoom). The thing that leaves is a new map object for lab visuals.

**The zoom (Mazes first).** Tapping a graduated Mazes room zooms into a small lab drawn like the player's own: one
training room, a bench, two people. It runs the same rules at a smaller scale (`State` nested as `s.sub[k]`, ticked
by `advance` at the same fixed step), with its own bench cards and cheats one level down (the sub-lab's model
cheats on mazes the sub-lab designed). Its progress flows up: a share of the sub-lab's real progress becomes Mazes'
progress. Zooming is a camera move, not a new screen: the HUD and the bench keep their slots.

**How it relates to the depth layer (GROWTH.md, Layer 2).** Layer 2 zooms out: the whole lab becomes room 1 of a
bigger lab, after 6 to 8 universes, with a reset. Graduation zooms in: one room at a time opens a lab inside it,
within a run, without a reset. They are the same idea seen from both ends, and graduation should come first:

1. It teaches the zoom (a lab inside a room, drawn like yours) in a single run, hours before Layer 2 asks the player
   to accept their whole lab as one tile.
2. It tests the nested-rules code (`s.sub[k]`) on one small lab before Layer 2 needs it for the whole game.
3. When Layer 2 arrives, graduated rooms are its foreshadowing: the player has seen labs inside rooms, and now sees
   their own lab become a room. Layer 2 keeps graduations as part of its reset ("what graduated stays graduated") or
   resets them; the founder decides that at the Layer 2 review.

Open questions for the founder: whether a sub-lab can itself graduate a room (recursion two levels down, capped at
one), and whether the Machine absorbs graduated things (they become its organs) or leaves them standing.

## How it is built

- Rules: `LOOP` and `loopDepth()` in `src/sim/logic.ts`; each built loop is a line in `derive()` with a comment.
  `derive(s).loops[k]` is each room's depth, for the screen.
- Content: the `roomLoop` trigger (`{"on": "roomLoop", "room": "maze", "gte": 1}`) and the echo notes in
  `content/notes.json`.
- Tasks: `genTask()` passes `loop` (the depth) to the rooms in `LOOPED` (`src/ui/tasks/index.ts`). Each task's `gen()`
  makes the loop cheat (`kind`) for bench runs, and `draw()` shows the loop look when `x.loop > 0`. The bench shows
  `loopRule` for a run the room made for itself.

## Next

Arithmetic and Circuits (the clearest cheats), then Drawing (it ties into model collapse), then the rest. Then
graduation for Mazes (the zoom) and Circuits (the fab), which needs lab visuals for the zoom and the new map objects.
Lab visuals may restyle the wall-screen looks; the rule effects, the cheats and graduation belong to balance and
content.
