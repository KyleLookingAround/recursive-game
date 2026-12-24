# The waking: what it needs, and what to settle first

24 Dec 2026. For step 4 of `docs/founder/PLAN.md`: a robot walks up to the exam room, you give it two rooms' lessons, its eyes light and it finds a job. No code yet. Numbers are from the headless sim, 24 casual runs unless it says otherwise.

## What is there already

- **Robots to wake.** By the Machine all four jobs outside are built and 20 robots stand on the grass, in every run. The line has stopped for want of room.
- **A wall of lessons.** The exam room already shows one envelope for each training room, opened once it has passed.
- **Room for minds.** At the Machine a casual lab uses about 430 of 110,000 compute.
- **A walk to a door and a stop there,** without moving the view: the first robot's visit to your office.

## Three things the numbers say

**1. Most pairs find no job, and the second job comes late.** The plan names five pairs out of 55. In a usual run (seed 1):

```
min 210  Machine, Games passes
         → 1st job: the bus
   +3    GPU kernels
   +6    Code repair
   +9    Drawing
  +12    Protein folding
  +15    Circuits
  +18    Block towers
         → 2nd job: the line
```

For those 18 minutes a player can make 21 pairs, and one has a job. The third try, the one the step is judged by, waters the plants.

**2. "As good as your record in it" can't be read from the exam.** A room passes the moment four cards are right, so 6 lessons in 10 are "4 of 6", whoever judged. The rules must keep more (below).

**3. The best pairs come at the end.** Minutes left before the ending when each can first be made:

| Pair | Least | Middle | Most |
|---|---|---|---|
| Bus: Mazes, Games | 20 | 44 | 50 |
| Line: Block towers, Circuits | 18 | 28 | 33 |
| Post: Mazes, Sorting | 13 | 20 | 29 |
| Station: Arithmetic, Sorting | never | 20 | 29 |
| Researcher: Code repair, Abstraction | never | 16 | 25 |

## From the rules

- **A lesson:** exists once its room has passed. New to keep, for each room: cards called and cheats let through, from the first card to the pass. Today only the last 6 are kept (12 for Mazes).
- **A woken robot:** its two lessons, its job if any, and when it woke. It comes off the grass, so the line starts again by itself. Robots made = line + orders + grass + woken, after a save and after time away.
- **One at a time.** A new robot sets off for the exam room only when a lesson is there that it could use, and never in the minute after the Machine is switched on.
- **Undo is free:** bring a robot back and give it another pair. So there is no "are you sure".
- **Nothing happens unasked.** Away or idle, nobody wakes, and the robot waits at the door.
- **A new player in the sims,** who wakes robots. Without one no guard sees any of this.

## From the screens

- **The robot at the door,** face dark, and a badge at the screen's edge. The view moves only on a tap. Never during a round.
- **Choosing:** a tap on the robot opens the small dock with the wall's open envelopes. Tap one, tap another, and it wakes. Three taps, over a map that isn't dimmed. It must fit 11 envelopes at 390 wide.
- **The waking:** two envelopes to its chest, the eyes light, it looks up, it walks out to its job. About six seconds, and it can be skipped.
- **What you let through shows,** in one place for each lesson that can show it: badly judged Mazes walks through the hedge, if you built the maze.
- **Pictures:** the robot again with lit eyes, every way it faces; then one thing in the hand for each job. The page is at 649 KB of 800 and the workshop's sheet at 20 of 250, so there is room.
- **Where:** drawn on the river only. There the exam room is one drag left of home, near the shed. Not on today's ground: it would be drawn twice.

## Questions for the founder

The first three stop the work. Each has my answer, to be struck out.

1. **What does a pair without a job do?** Fifty of 55 water plants, and the third try is nearly always one of them. *Mine:* every lesson gives the robot one habit you can see, eleven in all. A pair shows both habits; five pairs are also jobs. Then no try is a blank. Watering is what a robot does between habits.
2. **Does a job change a number?** The step has no right answer only if it doesn't. *Mine:* no. A job is seen, not paid. If one must pay, all pay the same, small and once.
3. **What does each job do before its place exists?** The bus, the post and the station come with the village, and the bus only runs once every house is full. The bus is the first pair anybody can make. *Mine:* the waking comes after the village; or the first pair gets a job at the lab, such as leading people through the hedge maze.
4. **How good is a lesson?** *Mine:* three grades, by the cheats you let through before the pass: none, a few, many. Said in words on the envelope, never as a number.
5. **Does waking cost anything?** The plan ties it to idle racks, but a casual lab has some 250 times the compute it uses, so any fair price is nothing. *Mine:* free until step 10, one supply. One rack's lights go on for each mind.
6. **How many can be awake?** *Mine:* one of each pair, and the grass is the only limit.
7. **Who drove the bus before?** *Mine:* nobody leaves in this step. The robot takes the evening shift, and the leaving stays with step 9.
8. **Is the researcher's pair open from the start?** Its robot goes to the teaching rooms in a gown, but what it does there is step 14. *Mine:* yes, the gown and the walk and not a word, as the plan has it.

## How we would know

- A player who never wakes anybody loses nothing they can measure (`tools/balance/ban.ts`), and no pair is the best.
- The pacing table doesn't move.
- Nobody takes a person's chair, and a robot is never at two places after a load.
- By hand: does the founder try a third pair just to see?
