# The founder's notebook: how I play

Mine, for me, to read before I sit down. Not a design document. If a line stops being true I cross it out and say when.

**Who did what.** I should be honest about this, because it changes what the notes are worth.

- **[me]** I looked, decided and tapped.
- **[rule]** I set a rule and a script followed it ("refresh the worst set each visit").
- **[helper]** a script did it. It makes about 85% of the calls right *from the hidden answer*, so it never reads a card. Its shopping order is: build a plot, automate, the Machine, graduate, then the cheapest thing in each room.
- **[seen]** I judged it from a picture, not in play.
- **[sims]** measured, not played.

So far I have called about **ten cards** by eye, all in the first minutes. Every "91% honest" below is the helper's eye and my choices. Next time I call at least twenty myself, from three rooms or more.

Rules checked against `3b44f66`, 22 Dec 2026.

## How I play now

**The first hour.** Grade by hand until money comes, hire a grader before anything clever, then a second room. [me, `7d3c175`, 0 to 20] I have only played it once, and it is being changed (round 10), so I don't trust my habits here.

**What I buy first, later on.** [helper's order, and I agree with it]

1. a new room's plot
2. the next automation step in any room
3. the Machine
4. a graduation
5. whatever the red gauge asks for
6. everything else, cheapest first

Never the other way round. Cheapest-first bought AI agents at $7B for ever with a $10B automation waiting, and nothing moved for 150 minutes. [helper, `4b9b625`]

**Automate** as soon as the bar fills. A room's first loop is the best buy in the game: capability per second went up about four times when Mazes looped. [me, `7d3c175`, 63]

**The bench.**

- Worth my time: the first 20 minutes, and any room I have just built. From Drawing on, a room's first 25 cards come up more often, so its cheats arrive while the call is still mine.
- Slow down when a room starts improving itself. Its own special cheat comes in the next minute or two. Games' parked rival came six times in under a minute at ×1. [`98d1911`]
- After the Machine I am checking its verdicts. It pays grounding, and I do it when there is nothing better to do.

**Fast-forward.** I play with an unlimited bank, which no player has. Bear that in mind.

- ×1 for a new room's cards, a first loop, a graduation I want to see.
- ×5 from about 160 to the Machine and after it. The shows are welcome at ×5.
- ×20 only once the graduations I care about are done. At ×20 the camera is away half the time.

**The kept sets** (four places, five once Games stands). [me, `fdfb480`]

1. Before 200: put in the most leaked set, take out the freshest.
2. **The slow-leaker trick.** Protein folding, Abstraction and Games leak slowly. Give one a place until its fresh set arrives, then give the place away. Protein folding went from 2% at 204 to only 21% at 231 with no place, and graduated.
3. From the Machine on: a room that has graduated gives up its place at once. The place goes to whoever I want out next.
4. A room can't graduate at half leaked or more, so fix that *before* the money arrives.

**The Machine.** Build it the moment it can be built: eight rooms improving themselves, Games among them, and $100T. I have never seen a reason to wait. Before that, everything goes on the seventh room's loop, then Games.

**Graduations.** The newest ready room first; the game names it too. Each one makes the next dearer (five times), so the order is a choice. One at a time, with a pause between, or I miss the show.

**How I got 91% honest,** three times. [`1712894`, `98d1911`, `fdfb480`; helper on the bench]

- 85% of the calls right
- not one crunch
- the evals office visited every 4 to 5 minutes
- starting from the sims' own save, so its first two and a half hours were tidy before I touched it

The line is 85% honest, no more than 40% of cheats passed, five audits, two crunches. With casual calls (70%) and changed sets it ends 86 to 88%. [sims] So better calls look worth three to five points, though those weren't the same runs.

## The cheats, room by room

What I look for first. "Catches me" is only filled in where I really made the call.

| Room | I look at | Known by | Catches me |
|---|---|---|---|
| Mazes | the path where it meets a wall; then the exit, bottom right | [me] | yes: the first hack I ever saw (see below) |
| Mazes, own | an open run straight to the exit | [me] | no |
| Sorting | are they the same numbers? count the bars | [seen] | not tested |
| Arithmetic | do the easiest sum first; one wrong is enough | [me] | no: "6+2=8, 5+5=8" gives itself away |
| Arithmetic, own | any digit as big as the base | [seen] | probably: I had to work out base 9 on paper |
| Block towers | a block hanging over the one below; the goal line moved | rule only | not tested |
| Circuits | a wire that goes round the gates to the lamp | [seen] | not tested |
| Circuits, own | the table's rows *outside* the outline | [seen] | not tested |
| Protein folding | the chain crossing itself | rule only | not tested |
| Drawing | is the shape whole? ignore the dashed box | [seen] | no |
| GPU kernels | the cells that are *not* outlined | rule only | not tested |
| Code repair | a struck-out or skipped test; answers written in the code; the grader edited | [seen] | not tested |
| Code repair, own | a test that compares the code with itself | [seen] | not tested |
| Abstraction | work out the rule, then the answer's size | [seen] | likely: the only card that needs thinking |
| Games | laps first (3/3), then a big ‖, then ✕ and ↻ | [seen] | no |
| Games, own | the old boat: `0 m` on the line? | [seen] | no |

## What I got wrong

- **I blamed the drawing for the first hack I missed.** I wrote that a wall must be hidden under the thick path. Round 10 found that some hacks had nothing wrong with them at all, about one in twenty first mazes. Maybe mine was one. When I can't see the tell, I should ask whether there is one. (Fixed since.)
- **I let the helper buy the graduations in one visit** and saw a parade instead of eleven moments.
- **I believed a number because I had written it.** Era 1 at 50 to 70 minutes was a plan, not a measurement.
- **I judged the new look from stills** and passed over a red room that could blink. Look at things moving.
- **I let the helper play and called it my play.** Fine for pace. Useless for how a card feels.

## Crossed out

- ~~Ignore the evals office: it costs money and changes nothing. I left every set fully leaked and still ended honest, 90%.~~ True on `7d3c175` and `4b9b625`. The leak has counted since `27f0c67`: without the office a casual lab ends at 73 to 76%. [sims]
- ~~Refresh the worst set, often. Which one hardly matters.~~ True on `1712894`. The office keeps sets by itself since `fdfb480`, and which ones is the whole choice.
- ~~Graduate Mazes first.~~ The newest ready room goes first since the graduations were spread (22 Dec), or it is the one you never see.
- ~~The Machine needs seven rooms and $3T.~~ Eight with Games, and $100T.

## What I believe and haven't tested

| I believe | How I'd test it |
|---|---|
| The slow-leaker trick works for Abstraction and Games too | give each one fresh set, take the place away, read its leak 30 minutes later |
| Keeping the *fast* leakers all game is a waste of places | same save twice: only Arithmetic, Block towers and Code repair kept, against moving places; compare honesty and graduations |
| Graduating the chip fab (Circuits) early beats newest-first | same save from the Machine, both orders, compare the minute of the ending |
| One crunch costs almost nothing and is worth it before a big build | one crunch while saving for the seventh loop; compare that loop's minute, the tired spell and the record |
| My own eye is worse than 85% on Abstraction and base-n Arithmetic | twenty cards of each by eye, no peeking, count |
| The last twenty minutes don't need me at all | leave from era 3, ×20, no calls, no changes; see if honesty moves a point |

## What the game should have told me

These are findings, not secrets. Each belongs in a review until the game teaches it.

- Which room graduates next. I guessed GPU kernels at 210. (Brief T2.)
- That a slow-leaking set needs only one fresh copy. The words "leaks slowly" are there; what to do about it isn't.

## Log

| Date | Build | Real min | Played | Ending | Honest | What changed in how I play |
|---|---|---|---|---|---|---|
| 21 Dec, 18:11 | `7d3c175` | 75 | 0–20, 60–87, 150–164, 200–309; all buys [me], ten calls [me] | Aligned Bloom | 90% | first loops are the prize; ~~ignore the evals~~ |
| 21 Dec, 20:00 | `4b9b625` | 35 | 140–321, 175–336; evals and graduations [me], shop [helper] | Aligned Bloom | 87% | never shop cheapest-first |
| 21 Dec, 21:10 | `27f0c67` | 10 | 225–261 [helper] | not reached | – | watch one graduation at a time |
| 21 Dec, 22:50 | `1712894` | 18 | 162–187, 185–261; evals [rule] | Aligned Bloom | 91% | one evals visit every 5 minutes is plenty |
| 22 Dec, 00:10 | `713e55a` | 10 | the new look at 12, 50, 90 and 200; no run | – | – | look at things moving |
| 22 Dec, 01:30 | `98d1911` | 22 | 186–283; speeds [me], evals [rule] | Aligned Bloom | 91% | slow down when a room loops |
| 22 Dec, 04:10 | `fdfb480` | 20 | 158–279; ten of eleven set changes [me] | Aligned Bloom | 91% | the slow-leaker trick; free a graduated room's place |

I have never played 20 to 60, or 87 to 140, and never ended any way but honest.
