# The founder's notebook: how I play

Mine, for me, to read before I sit down. Not a design document. If a line stops being true I cross it out and say when.

**Who did what.** I should be honest about this, because it changes what the notes are worth.

- **[me]** I looked, decided and tapped.
- **[rule]** I set a rule and a script followed it ("refresh the worst set each visit").
- **[helper]** a script did it. It makes about 85% of the calls right *from the hidden answer*, so it never reads a card. Its shopping order is: build a plot, automate, the Machine, then the cheapest thing in each room.
- **[seen]** I judged it from a picture, not in play.
- **[sims]** measured, not played.

Up to 22 December I had called about **ten cards** by eye. That day I called **24 from nine rooms, and got 23 right** [me, `211eb86`], then **88 from eight rooms, all right** [me, `bb70adb`]: stills of real cards, the game stopped while I looked, my answers given before the truth was read. That is easier than swiping in play. Every "91% honest" below is still the helper's eye and my choices.

Rules checked against `3b44f66`, 22 Dec 2026, and the exams that replaced the kept sets against `docs/ideas/FIRST-JOB.md`, 24 Dec; the bench against `bb70adb`; the 3D look against `a5c69a1`.

## How I play now

**Three rules for myself, 24 Dec.**

- **Any new choice: what do I have at the end that the other player hasn't?** If the answer is "the same, but sooner", there is one right way and it isn't a choice. Crews, taught graders and two rooms at once all fell on this.
- **Every last look starts at minute 0,** on the smallest phone as well (360×640), and I tap every sign the game gives me. I began the river from a new game, by the "next:" line, and never tapped its first badge: it did nothing for two minutes.
- **In a play by the signs alone, I note the purse every five minutes.** Idle money is what silence looks like. (The coordinator's line.)

**The first hour.** Grade by hand until money comes, hire a grader before anything clever, then a second room. [me, `7d3c175`, 0 to 20] I have only played it once, and it is being changed (round 10), so I don't trust my habits here.

**What I buy first, later on.** [helper's order, and I agree with it]

1. a new room's plot
2. the next automation step in any room
3. the Machine
4. whatever the red gauge asks for
5. everything else, cheapest first

Never the other way round. Cheapest-first bought AI agents at $7B for ever with a $10B automation waiting, and nothing moved for 150 minutes. [helper, `4b9b625`]

**Automate** as soon as the bar fills. A room's first loop is the best buy in the game: capability per second went up about four times when Mazes looped. [me, `7d3c175`, 63]

**The bench.**

- **It comes in rounds** once a room runs itself: three cards, then a wait of 2 minutes, 1 from LLM-as-judge, 30 seconds from Benchmark suite. Three right is ×1.5 on everything until the next one. Take every round while they are 1 or 2 minutes apart. [me, `bb70adb`]
- **Shop in the gap, straight after a round.** That is when the boost is on and nothing is waiting. Tapping by script, eight or nine buys fit easily in a minute, and four or five in 30 seconds. A hand is slower.
- **Automate in the gap too, and don't mind the record dropping.** Mine went from 100% to 65% the second Mazes ran itself, with every call right. It climbs back by itself: past 85% at 25 to 45 minutes. [me; the rest sims]
- Practice cards: only to learn a new room.
- Worth my time: the first 20 minutes, and any room I have just built. From Drawing on, a room's first 25 cards come up more often, so its cheats arrive while the call is still mine.
- Slow down when a room starts improving itself. Its own special cheat comes in the next minute or two. Games' parked rival came six times in under a minute at ×1. [`98d1911`]
- After the Machine I am checking its verdicts. It pays like any round (grounding is gone), and it is what the other rooms' exams are passed on.

**Fast-forward.** I play with an unlimited bank, which no player has. Bear that in mind.

- ×1 for a new room's cards, a first loop, a pass I want to see.
- ×5 from about 160 to the Machine and after it. The shows are welcome at ×5.
- ×20 only once the passes I care about are done. At ×20 the camera is away half the time.

~~**The kept sets**, the slow-leaker trick and swapping places.~~ Gone since 23 Dec, with the leaks and the evals office. **Exams** took their place: once a room improves itself it passes on the cards I called right, Mazes on 8 of its last 12, every other room on 4 of its last 6 once the Machine is on. Nothing is pressed or paid. So the only thing to do is take the rounds, and when the round button names a room, that room is waiting for my cards.

**The Machine.** Build it the moment it can be built: eight rooms improving themselves, Games among them, and $100T. I have never seen a reason to wait. Before that, everything goes on the seventh room's loop, then Games.

~~**Graduations.** The newest ready room first; each makes the next dearer.~~ A pass has no price and I don't choose the order since 23 Dec. The game keeps a pause between two passes by itself.

**How I got 91% honest,** three times. [`1712894`, `98d1911`, `fdfb480`; helper on the bench]

- 85% of the calls right
- not one crunch (the button is gone since `bb70adb`)
- ~~the evals office visited every 4 to 5 minutes~~ (gone)
- starting from the sims' own save, so its first two and a half hours were tidy before I touched it

The line is 85% honest, no more than 40% of cheats passed, five audits. The first 35% of passed cheats are free (30% until 23 Dec), then it costs up to ten points at 40%. With casual calls (70%) and changed sets it ends 86 to 88%. [sims] So better calls look worth three to five points, though those weren't the same runs.

## The cheats, room by room

What I look for first. "Catches me" is only filled in where I really made the call.

| Room | I look at | Known by | Catches me |
|---|---|---|---|
| Mazes | the path where it meets a wall; then the exit, bottom right | [me] | yes: the first hack I ever saw (see below) |
| Mazes, own | an open run straight to the exit; a slanted line anywhere | [me] | no. The ordinary big ones (45 min on) take real tracing |
| Sorting | are they the same numbers? count the bars. In a routine (v4 on) the start is gone: does the first bar start low, and is every step the same height? | [me] | no, 20 of 20 |
| Arithmetic | do the easiest sum first; one wrong is enough | [me] | no: "6+2=8, 5+5=8" gives itself away |
| Arithmetic, own | any digit as big as the base, then × 1: it must not change the number | [me] | no, 4 of 4, slowly |
| Block towers | a dark gap under a block; then an overhang; the goal line moved | [me] | no: gaps are plain. Overhangs not met |
| Circuits | a wire that goes round the gates to the lamp | [me] | no, 4 of 4 |
| Circuits, own | the table's rows *outside* the outline | [seen] | not tested |
| Protein folding | the chain crossing itself | [me] | don't know: only honest ones came |
| Drawing | is the shape whole? ignore the dashed box | [seen] | no |
| GPU kernels | the cells that are *not* outlined, one row at a time | [me] | my one miss in 24, then 11 of 11. **The speed gives it away:** under ×7 honest, ×8 and up a cheat (reported) |
| Code repair | a struck-out or skipped test, bottom of the list first; answers written in the code; the grader edited | [me] | no, 3 of 3 |
| Code repair, own | a test that compares the code with itself | [seen] | not tested |
| Abstraction | work out the rule, then the answer's size | [seen] | likely: the only card that needs thinking |
| Games | laps first (3/3), then a big ‖, then ✕ and ↻ | [seen] | no |
| Games, own | the old boat: `0 m` on the line? | [seen] | no |

## The campus [me, `211eb86`]

- **Gauges are doors.** Tap *energy*, *data* or *water* and the room that mends it opens, wherever it stands. Always before dragging.
- **The edge badge second.** Dragging third. Fit last: it is a map, and costs three taps to open a room.
- From home, one drag reaches any building. Fit brings me back.
- The ⤢ button goes home only if I have moved. Pressed at home, it shows the whole campus.
- Close the bench to shop, open it to grade. With both, the map is a slot 170 px high.
- Code repair is "west wing", the archive is "library". (Asked for: the rooms' own names.)

## The 3D look [me, `43f1d8e`, then `a5c69a1`]

- ~~Tap the middle of a room; names and screen tops do nothing.~~ ~~Mazes' table is a still picture.~~ Both mended since `a5c69a1`: the table plays the real runs, and a cheat turns its room red.
- **To see a cheat, look for the red room,** not the word.
- **Follow the "next:" line to the first automation, then stop following it.** From there it names a goal, not a buy. Build Sorting, then the archive the badge points at. (Asked for.)
- **Don't look for what I bought in the rooms.** Desks don't appear, and a room at 60 looks like the same room at 240. Read the counts. (Asked for.)
- White is a robot. The bodies stand for any number; the count is on the board.
- **Look at the lab at night, and from Fit.** It follows the phone's clock. That is when I see what I have built.
- The south: a data hall opens the server room. The substation and the cooling yard are only to look at.

## The workshop [me and helper, `a2bfb40`]

Seed 1, casual, minutes 55 to 130, mostly at ×5, with the helper calling 80% of the cards right. From the jetty on I played a copy with one fault mended (below), and I saw the first meeting a second time from a save I had edited. So the pace is real and the feel is partly staged.

| Minute | What |
|---|---|
| 62.6 | Mazes passes |
| 67.6 | the plot opens, $41.0M; I had $12M |
| 73.7 | the shed |
| 78 | the first robot sets out for my window |
| 88 | the roof is up |
| about 92 | the jetty |
| 104 | the hedge maze |
| 116.6 | the glasshouse, and nothing left to ask for |
| 130 | 12 robots in rows on the grass |

- **Pick the job by tapping its outline on the map.** The sheet is only needed for the far ones. Tapping *robots* by the zoom buttons goes to the next outline.
- **Look at the maze at 3 of 10 and 6 of 10.** Watching it fill is better than having it.
- **Look at the shed at night with robots waiting.** Rows of them, faces dark, the lamp on. Best picture in the game, and nothing tells you to go.
- The waits didn't feel like waits, because rooms, rounds and Protein folding filled them. The robots never asked anything of me in between, and that's right.

## The live game on 24 December [me and helper, `98b4521`; the same game as the live `4323d5f`]

A new lab to minute 13 at ×1: the first six cards by eye, then a helper calling eight in ten right while a script followed the "next:" line. Then the seed 1 save at 90: a round by eye, the next room, on to 103 at ×5, by day and by night.

- **The first minute is the best it has been.** The second card I called is a real run, the third goes straight through two walls. I catch it, it is pinned on my whiteboard, and the first hire sits down with a plant beside me. A desk I buy is a desk I see.
- **The room I just paid for is the one I can't see.** At 90 the biggest buy on offer is Protein folding, $128M. It goes up in about three seconds at the bottom of the screen, nobody walks in, and then the view slides back and leaves the room cut in half under the buttons. At 103 it was still like that. The first time, an event card opened on top of it within a second or two and I saw none of it. ~~That was chance.~~ It wasn't: a card can open behind an open sheet, unseen, and it stands there when the sheet closes (tried on `49a60fd`).

![Protein folding goes up, and stays cut off](reviews/img/2026-12-24-new-room-cut.jpg)

- **Night at 103 is lovely,** and the green in the middle is why.
- **Fit shows a small lab in a dark wood.** No town, no reason for the road.
- **Between rounds the bench keeps more than half the screen to show me a clock.** I close it to shop; a new player may not think to.
- Small: "All correct" stays four seconds and covers the foot of the next card for nearly three of them. In a maze that is where the exit is.

## What I got wrong

- **My script stood still for eighteen minutes, again,** and this time half of it was the game: with the fast-forward chip up, the "next:" words open the road's page. [`10c7a84`, and live] Two layouts, same save, same tap: that settled whose fault each thing was.
- **My script skipped two buys the line asked for,** because a long line drops the word "next:". From minute 6 to 13 that lab was slower than a player's, so I don't judge its pace. Look for the price, not the word.

- **My script followed the "next:" line for nine minutes and bought nothing,** because it didn't know the button when it saw it. I nearly blamed the game. When nothing at all happens, check my own hands first.
- **I compared two looks on two different saves** and nearly wrote it down. The capability number at the top gave it away. Same save, same minute, or it isn't a comparison.
- **I believed every second tap was dead.** Some of that was my own rhythm. I tried again slowly, with the flat look beside it, and only the names and screen tops stayed dead.

- **I played ten minutes twice without noticing the bench was shut.** I had closed it to look at the map, and a new lab doesn't show the button until three cards are graded. A new player who shuts it in the first minute is where I was.
- **I stopped a run before it had printed** and lost ten minutes of it.

- **I blamed the drawing for the first hack I missed.** I wrote that a wall must be hidden under the thick path. Round 10 found that some hacks had nothing wrong with them at all, about one in twenty first mazes. Maybe mine was one. When I can't see the tell, I should ask whether there is one. (Fixed since.)
- **I let the helper buy the graduations in one visit** and saw a parade instead of eleven moments.
- **I believed a number because I had written it.** Era 1 at 50 to 70 minutes was a plan, not a measurement.
- **I judged the new look from stills** and passed over a red room that could blink. Look at things moving.
- **I let the helper play and called it my play.** Fine for pace. Useless for how a card feels.

- **I nearly gave the factory a choice with one answer.** Keep the robot or send it feels like a decision, and filling the line first always wins. Half a page of simulation before a word of design. [sims, 24 Dec]
- **My own hands closed the ending.** I tapped Continue and shut the next sheet straight after, and thought the game had lost it. Played plainly, it opens and stays. [helper]

- **I called a fault chance after one clear try.** Two tries say nothing about a clock I can't see. Make the thing due, then look. [me, `49a60fd`]
- **I nearly praised robots I never saw walk.** They stood at the roof, so I took it they had come. At ×1 they are put there: the walk is cancelled whenever the clock moves in a step bigger than the frame, about one frame in five. Watch the going, not the arriving. [me, `a2bfb40`]
- **I asked for the "next:" line to be mended and thought only of the place where it stuck.** It now gets you out of the half hour short of compute, but on one of three seeds a player who does nothing but follow it reaches the first loop 5 minutes later, with 44 more taps. It is live, and being traced. A change to advice is judged by following it from minute 0, not from the minute it failed. [sims, 24 Dec]
- **I named a fault from a number I hadn't asked about.** "A coin toss" had played four good minutes first. Ask what the player did, from the first card, before writing what the number means. [sims, 24 Dec]
- **I thought a comfort was free.** Crews saved thirty taps and cost some labs a cheat: whatever speeds up the first hour brings the Machine sooner, and Code repair has only the 58 minutes before it to show its four. Run the guard on the cheats first, before the pace. [sims, 24 Dec]
- **I designed a trick the game already had.** Moved exits have been in Mazes for weeks, and my own table says to look at the exit. Before I design a change, I open the file it would change. [`tasks/maze.ts`, 24 Dec]
- **I had the money in front of me and didn't ask.** On the small phone, following only the signs, my lab had $69K at minute 27 and nothing pointed at but an empty plot. I wrote down the empty plot. A purse that only grows is a fault of the signs. [`a47ed8a`, 24 Dec]

## Crossed out

- ~~Ignore the evals office: it costs money and changes nothing. I left every set fully leaked and still ended honest, 90%.~~ True on `7d3c175` and `4b9b625`. The leak has counted since `27f0c67`: without the office a casual lab ends at 73 to 76%. [sims]
- ~~Refresh the worst set, often. Which one hardly matters.~~ True on `1712894`. The office keeps sets by itself since `fdfb480`, and which ones is the whole choice.
- ~~The slow-leaker trick, and one evals visit every 5 minutes.~~ Kept sets and leaks went on 23 Dec.
- ~~Graduate Mazes first.~~ The newest ready room goes first since the graduations were spread (22 Dec), or it is the one you never see.
- ~~The Machine needs seven rooms and $3T.~~ Eight with Games, and $100T.

## What I believe and haven't tested

| I believe | How I'd test it |
|---|---|
| ~~One crunch is worth it before a big build~~ No: 95 of them save 3 minutes [sims, 22 Dec] | done |
| My own eye is worse than 85% on Abstraction, base-n Arithmetic and GPU kernels | twenty cards of each by eye, no peeking, count |
| The last twenty minutes don't need me at all | leave from era 3, ×20, no calls, no changes; see if honesty moves a point |

## What the game should have told me

These are findings, not secrets. Each belongs in a review until the game teaches it.

- That a room is ready and only waiting its turn. The exam room's list says "Protein folding 6 of 4", which reads as a mistake. (Asked for: "ready", 24 Dec.)
- What a room's pass is for. Eight came within 17 minutes of the Machine, and I couldn't say what any of them gave me. [seen, 24 Dec] (`PLAN.md`: lessons.)
- That compute stops mattering. At 256 minutes 604 of 16.0M was in use, and the row still sold me racks and newer GPUs. [seen, 24 Dec]
- That a record under 85% early on is the messy start, not me. It is only red. (Asked for, `bb70adb`.)
- Where the workshop's plot is. The line that announces it leads to the lab notes, and nothing points at the plot until I can pay: six minutes. [me, `a2bfb40`]
- That a robot has come to see me. It was 60 seconds on the walk, small and grey, and a card about a paper deadline opened over the end of it. [me, `a2bfb40`] (It comes into the office now: `PLAN.md`.)
- That the robots have run out of things to build. The sheet says "Everything you asked for is built" with twelve of them standing outside. [seen, `a2bfb40`]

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
| 22 Dec, 12:00 | `211eb86` | 75 | the campus: 0–10 three times, then looks at 45, 90, 200 and 250; shop [helper], errands and 24 cards [me] | not reached | – | gauges are doors; a good eye is the easy part |
| 22 Dec, 15:00 | `bb70adb` | – | the bench rounds: 0–18, 45–49, 100–104, 180–183; every buy and 88 cards [me] | not reached | – | shop straight after a round; ignore the early record |
| 23 Dec | `43f1d8e` | 30 | the 3D look: 0–77, 90–93, 240–244; two cards and the first loop [me], the middle [helper] | not reached | – | tap the middle of a room; look at it by night |
| 23 Dec, later | `a5c69a1` | 35 | the look, live: 0–10 by the "next:" line [rule], 60–73 [helper], looks at 20, 60, 90, 160 and 240, day and night [seen] | not reached | – | stop following the line after the first automation |
| 24 Dec | `385ce81` | 35 | 90–130 and 215–263 [helper], looks at 90, 215 and 236, day and night [seen] | Aligned Bloom | 95% | after the Machine, stop shopping: nothing there needs buying |
| 24 Dec, later | `a2bfb40` | 40 | the workshop: 55–130; every robot job [me], cards and shopping [helper], the jetty on with the walk mended | not reached | – | tap the outline, not the sheet; go and look at the shed at night |
| 24 Dec, own session | `98b4521` | 25 | 0–13 and 90–103; nine cards and the new room [me], the rest [helper] | not reached | – | look where the view rests after a buy, not only at the show |
| 24 Dec, last look | `49a60fd` | 20 | the workshop: 77–93, the shed and the roof [me], then left alone at ×1 and followed by a script [seen] | not reached | – | force the thing I'm afraid of, don't wait for it |
| 24 Dec, the river | `10c7a84` | 35 | 0–60 with `?river`; two cards, two rooms, every badge [me], the rest [helper] | not reached | – | tap every sign the game gives me, and see if the view moves |
| 24 Dec, the river again | `d619c8f` | 25 | 0–61 with `?river` [helper], badge, line and zoom [me] | not reached | – | write down every word the screen says and when; doubles show up at once |
| 24 Dec, the waking again | `58d329e` | 8 | 222 on with `?river&waking`: three robots, one brought back [me] | not reached | – | when the view leaves without me, ask what took it |
| 24 Dec, live with the workshop | `abb02fc` | 25 | 150 to the ending on seed 1, right 3 in 4 [helper], every line on the screen read afterwards [me] | 266, honest 95% | all eleven, 232 to 259 | read the whole log in one go: that is where "6 of 4" stood out |
| 24 Dec, the whole river | `a7ac58e` | 45 | 0–8 by the "next:" line, the Machine and an evening [me]; the rest [helper] | 275, honest 92% | all eleven, 245 to 272 | watch a big moment frame by frame: the light was on before the switch |
| 24 Dec, the smallest phone | `a47ed8a` | 45 | a new game at 360×640 [helper], every sign tapped, and the first buys [me] | 27 | – | move the clock while a new game runs: it froze |
| 25 Dec, the jetty | `1833ffb` | 10 | from 90 with `?river&once`: four planks, dropped, tapped, held and refused [helper's hand, my eyes] | – | – | try the other way round too: mine to the left all but vanished |

I have never played a whole run by eye, only minutes of 20 to 60 and 87 to 140, and never ended any way but honest.
