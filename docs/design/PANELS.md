# The panels and menus: the place itself

The design to build, after the river (number 3 in `docs/founder/PLAN.md`). The owner left the choice to the team on 24 Dec 2026; it is the third of three directions with the first one's dock, changed as the founder asked (`docs/founder/reviews/2026-12-24-panels.md`, which wins where the two differ). Pictures only: none of it is in the game.

The founder said yes to it on 24 Dec, and somebody who hadn't seen it looked at minutes 1, 90 and 240 ("The first look", below).

![Minute 1, 90, 240, a price tapped, the next one; a plot tapped, a training room, grading, the bench](../ideas/ui/all.jpg)

| | |
|---|---|
| Home at [minute 1](../ideas/ui/place-first.jpg), [90](../ideas/ui/place-home.jpg), [240](../ideas/ui/place-late.jpg) | only what the lab has at that minute |
| [A price tapped](../ideas/ui/place-tag.jpg), then [bought](../ideas/ui/place-tag-next.jpg); [a plot tapped](../ideas/ui/place-plot.jpg) | over the map, at 90 |
| [Block towers](../ideas/ui/place-room.jpg), [grading](../ideas/ui/place-grading.jpg) | from inside, at 90 |
| [The bench](../ideas/ui/place-bench.jpg) | a real card from 90; it cuts a corner |

**A new game still opens straight onto the first card,** as today. `place-first` is the lab behind it, once that card is called.

**The rule:** what can stand in the lab stands there. What has to be read opens in one dock under the thumb. No header box, no gauges, no hint line.

## What is in the game (24 Dec 2026)

On `?river`, part A below but for the Machine's board, which waits for the Machine's plot to open (the founder: until then the island is a green) and is behind the panels' switch. Four things differ from the pictures on purpose; leave them so:

| Drawn | In the game | Why |
|---|---|---|
| "333 a second go unjudged" | "42% go unjudged" | a share is easier to weigh than a count |
| "data: 2:00 left" | "Data: 2 minutes left" | nothing else in the lab counts down by the second |
| "A new room" on the plot | the room's name | it tells more |
| "record 85%" at your office | "grading bench" | the record stays in the header while there is one |

And the founder's later choice: once the Machine runs, nothing waits at grading's door.

On `?river&panels` (`src/river/inside.ts`): going into any room that sells something, sixteen of them, stepped through in the order you would walk them. How it is, where part 10 leaves it open or differs:
- **The dock lists what the room sells, and each row buys at a tap.** Choosing on the map first and then pressing "Buy it" is one tap more than today for everything but the first choice. The one the lab needs most is orange. A tap on a price in the room buys too; one that can't be paid for yet reads its words out in the dock.
- **One height for every room** (368 px: four rows of 52, so that a sentence is never cut), whatever it sells, and 314 px on a phone no taller than 700, where the notes line waits outside: rooms with fewer rows leave a gap above the way on, so stepping from room to room moves nothing under the thumb.
- **A blueprint shows only where something will really stand.** The game works it out from the buy itself. An extra robot in a room that already shows all it can has its row and no blueprint; so have licences, crawlers and the expansion of a room whose floor is full. Newer GPUs are drawn on the racks they renew, a water loop on the chillers, and what changes a room's sign on the sign.
- **"A desk I buy is a desk I see"** (the founder). A training room shows at least its first three expansions; Mazes shows two, which fill it. Where the floor has no room for desks they are stools at the room's own table (`STOOLS` in `src/river/rooms.ts`).
- **One name for one thing.** A price in the room has its row's title. "More" opens today's whole sheet, and closing that comes back to the room.

- **Inside a room no room's name is written, and only its own prices stand there**, on open floor where there is any, off the room's table before all else. Trouble elsewhere keeps to the lower right corner.
- **A hire that finds no desk** is answered in the room: a cream slip, "No desk free" (or "Nobody left to hire"), for five seconds, and the dock reads out what makes room. Its row says "full" and still takes the tap.
- **What it costs a frame: under the bar**, and cheaper than the same view without a dock (docs/PLAYTESTS.md, "What going into a room costs a frame"). It had been over at minute 12, +10.5% / +10.7%. The map is painted only above the dock, and nothing in the dock may ask the page its size while it is being written.

A run of Mazes is judged on the room's own table, behind the same switch (`src/ui/tasks/mazetable.ts`): wooden until the room improves itself, pale after, as in the room. It passed its test (docs/PLAYTESTS.md, "Mazes judged on the card and on the room's table"). How it is, where part 11 leaves it open or differs:
- **The wall stands over the route**, so a crossed wall is always seen.
- **The board over the table says it all:** the room, the run's place in the round and the grader's word; while it is swiped, which way it goes; then what it was and whether the call was right. Nothing is written on the maze.
- **A round's result stands in the rule's place under the table**, and covers the whole of it, so it never lies on what the reveal points at (`reveal_tell` looks at Mazes, Sorting and a card in the same frame).
- **The other rooms keep their card, at its old size, in the same frame** on their own room's floor. Nothing moves from one run to the next.
- **The header, the zoom buttons and "Hack" and "Real" stay as they are.** "Self-made" is not written on the maze: the rule line says it.

A run of Sorting is judged on the room's bench (`src/ui/tasks/sorttable.ts`), seen from the front because parcels stand: the row they came from on a shelf behind, the row they were put in on the bench. It was no worse than the card and showed no gain (docs/PLAYTESTS.md, "Sorting judged on the card and on the room's bench"); it is there because the room's own things belong on it.
- **One step for both rows, from one left edge**, so a row with some dropped is seen to end sooner. One colour for every parcel, feet on one line, figures above.
- **A run of the room's own routine keeps its card**: its bars glide in one row and have no numbers.

**What the two cost a frame:** less than the card, since what stands still on them is a picture (docs/PLAYTESTS.md, "What a table costs a frame"). Anything new on a table that has a soft shadow goes into its picture, or it is over the bar at once.

No third table until it is known whether anybody likes judging on these two. It all ships after the river, not with it.

## What each colour may mean

| | |
|---|---|
| **Orange** | press this now, it's worth it |
| **Pale blue** | not there yet: a blueprint lying where the thing will stand, with a blueprint for a tag. The workshop's robots are outlined the same way, and turn orange once they can be pressed |
| **A cream slip** | trouble, in words |
| **Warm yellow** | a lit lamp: the Machine's five |
| **Red** | a cheat, nothing else |

## The pieces

**1. The top row.** Capability on the left, large, with its name and its rate under it. Money on the right, smaller, with its rate. The menu beside it. The same place on every screen, the bench included. No box: a shade over the roofs. While the lab learns faster, a third line says so ("×1.5 for 3:06"); it lies over the map, so nothing moves.

**2. A room's board.** On its south wall, at the same spot at every minute. Name, level, and at most one of each:
- **A solid dot:** something in here is worth buying. It is today's solid dot (`offers()` with `matters`). The outlined dot goes. A room with a slip or the tag shows no dot: beside a slip nobody can tell whether a dot means trouble or a chance, and the tag already says it.
- **A slip:** trouble, in a few words. *When* is in the table below.
- Your office has the record as a quiet second line. It isn't trouble and never gets a slip.

A board is always whole on the screen: near an edge it slides in, and it gives way to a slip or a tag, never the other way. A room less than half in view has none. Tap a room or its board: you go in.

**3. The slip.** Before it runs short, never after. It looks like a button and is one: a tap opens that room's dock. It is 24 points high to the eye and 44 to the finger.

| | Words | When | On |
|---|---|---|---|
| Judged | "333 a second go unjudged" | the share judged is falling (below) | grading |
| Data | "data: 2:00 left" | it runs out within two minutes | the archive |
| Compute | "Mazes waits for a rack" | a room is waiting | the servers |
| Energy, water | "power: 1:30 left" | before lights or cooling suffer | the works |
| Staff | "no desk free" | you try to hire and can't | that room |

If the room is off the screen, the same words stand under the top row or at the side it lies on, with an arrow. A tap goes there. One at a time, the most urgent (`shortages()` already sorts them).

**When grading's slip shows: one function, and nothing else decides it.** Today "judging is slipping" would hang there for three hours (60 of 70 looks between minutes 21 and 228, a casual sim, seed 1). So:
- it shows while the share judged is under the bar (75% today, `SLIP.below`) **and falling**, and for a minute or two after it stops;
- once told, it isn't told again until the share has recovered above the bar, or got clearly worse than when it was told;
- the rest of the time the pile says it.

The bar is needed: for minutes after the best buy the share still falls, from 99% to 94%, and that isn't trouble. "Clearly worse" wants a number: start with ten points and look at it in the sims.

**4. The pile, the shelves, the racks, the river.** The full state, without a word: papers at grading's door, as many as wait; the archive's shelves emptying; racks dark or lit; the river falling. The numbers are inside the room.

**5. The tag.** One on the map: the buy the lab needs most.
- **It says why, not what:** "Graders judge faster $6.00M". The thing's name, "Benchmark suite", is in the dock. Every buy needs such a line, four words at most.
- **It is tied to its room:** the room's walls are lined in the same orange, and a cord runs from the wall to the tag.
- **Filled orange:** there is money for it. First a shortage's own advice (`buy` in `shortages()`), else what the "next:" line names today.
- **Dark, with a bar and a time** ("$120 in 23 s"): the same buy, still being saved for. It turns orange when the money is there, in the same place. No lined room until then.
- **None** when nothing is worth buying, as at 240: a tag for small change would be a lie. Never on the Machine.
- When the cure is a round and not a buy ("grade a round on the bench", much of 156 to 230), the button under the thumb is the filled one instead.

A tap opens the dock with its words and "Buy it", at once. There is no holding a tag to buy.

**5b. The sign at the edge** (the founder, 25 Dec 2026; `signStep` in `src/river/boards.ts`, picture `docs/ideas/river-build/edge-sign.jpg`). When the next step can be paid for and lies out of view, it stands against the screen's edge on that side, at its height, or down against the buttons for something below: "↓ Block towers / deploy an AI agent $166K". Orange for a buy, the blueprint's blue for a plot. A tap opens the dock at once, a plot's too, while the view goes there. One sign at a time: no badge says "build" or "buy" beside it or beside a tag in view. It covers no name, price, board or room, but for a room the edge itself cuts in half; without such a place the badge leads as before. Over the open bench it stands where the badge did, beside the zoom buttons. A lone agent gets it too. What can't be paid for yet has none: the row beside the marks says "save for: Data archive $250".

**5c. The dock stays for the next one** (the founder, 25 Dec 2026; `src/ui/dock.ts`). After "Buy it" the same dock turns to the next step if that can be paid for, a plot too, with its button in the same place, and takes no tap for half a second, so that a drumming thumb buys nothing unread. After something is built the view stays with it a moment before it goes to the next. It closes when nothing can be paid for, at its cross, or at a tap beside it. Opened from a dark tag it says when the money will be there. A run that comes to a plot still being saved for closes and rests on that plot, as before.

**6. The plot.** The next room as a blueprint on the ground, its true outline and door. Its tag is blueprint too, "A new room $128M", beside the drawing and never over it, on a short blue cord: the second choice, never an orange outline, which reads as "not yet". **Changed 24 Dec 2026, after the founder played it:** from the moment there is money for it the plot's edge and its price are orange, for blue alone never said *now*; the ground stays blue. Without the money it is dark with its time, like the other. A tap opens the dock **as the blueprint itself**: the plan, two lines, "Build it". This is the one thing kept from the desk: its charm, on dark paper.

**7. The Machine's board.** On the walk at the island's south end, from minute 1: "the machine" and five lamps, the road's five steps. No number. A tap lays the road out in the dock, as today.

**8. The button.** Bottom right, 58 points high: "Check a run", "3 runs to check". Between rounds it is plain, without the orange edge, and says when the next comes.

**9. The dock.** Always at the bottom, always these parts from the top: the name and a cross; two or three lines; the buttons on the bottom row. For one buy it is 208 points. It holds whatever has to be read: buys, events, the record's reasons, notes, saves, settings.
- **"Buy it" is always at the right, in the same place.**
- **After "Buy it" the dock stays open** and shows the next buy the lab needs ([the picture](../ideas/ui/place-tag-next.jpg)). A run of buys is one tap each and the thumb never moves.
- If the next can't be paid for yet, the button is dark with its time. If nothing is worth buying, the dock closes.
- **The map isn't dimmed.** If the next buy's room would lie under the dock, the map slides up just enough to show the room and its tag.
- The cross, or a tap on the map, closes it, and the map slides back.
- **A second tap must never buy by mistake:** the button takes no tap for the first third of a second after its words change.

**10. A room from inside.** The camera goes in until the room fills the width. The dock is 334 points, the same for every room, so stepping never makes it jump.
- What you can buy waits as a blueprint where it will stand, each with its price on a blueprint tag; the one the lab needs most is orange. (The two pictures still have the older orange outlines.) A tap puts its words and "Buy it" in the dock. **Above four, a list in the dock.**
- A training room has its three steps, Work, Search, Loop: done with a tick, the next with its bar.
- The bottom row: the room before, "The lab", the room after. You can buy your way round without going home.
- What the lab needs most comes chosen already, as in grading's picture.

Back on the map: while rooms stand below the screen's edge that the player hasn't dragged to, two small chevrons at the bottom say it goes on. They go after the first drag.

**11. The bench.** The top third stays the map. Below it the room's own table comes up, with a board (room, card, what the grader says), the rule in readable type, and two lamps, as on grading's sign: Hack and Real. A room without its own table yet has its card in the same frame. The cross sits on the board's row.

## The raised walls

Today's card and the table, side by side, [twenty of the game's own mazes](../ideas/ui/walls.jpg), ten of them cheats: 6 by 6, 9 by 9, and 12 by 12, the smallest cells there are. Tried by eye.

- **The first drawing was wrong.** Its shadow was a hard copy of the wall, two steps off, and read as a second wall. The shadow is now one soft stain under all the walls together, and the wall's south face is nearly the floor's colour. No double walls or false gaps in the twenty.
- **Every measure is a share of a cell** (wall and shadow, route), so 12 by 12 reads as 6 by 6 does.
- **It makes the game easier.** A crossed wall lies over the route. On today's later cards the route covers the wall, and the tell with it (see 19, bottom row). That's a gift in the first ten minutes and a change in difficulty later: measure it before it ships.

## In what order

**A. With the river's first release** (today's header and sheets stay):
1. the rooms' boards: name, level, dot, slip;
2. the pile at grading's door;
3. the plot's blueprint and its price;
4. the Machine's board with five lamps;
5. the words at the screen's edge.

**B. Then one at a time, each worth having alone:**
6. the tag and the small dock, and with them the "next:" line goes;
7. the top row, once somebody new has answered the first two questions below. The gauges go with it, not before;
8. the bench's table, Mazes first, because the game draws it already. Measure how many calls are right before and after;
9. going into a room: grading and one training room first, then the rest. The sheets go last.

**How:** boards, tags, slips and the dock are page elements laid over the canvas, so taps, type and screen readers keep working. Blueprints and the pile are drawn on the canvas. One function places every board, slip and tag, and a check fails the build when two of them touch, or one is under 44 points to tap, at minutes 1, 12, 90 and 240. `tests/ui_check.py` and the golden screens move with steps 6, 7 and 9.

## What could go wrong

- **240 is quiet.** By today's rule everything on sale there is small change: no tag, no dot, no slip. That is honest, and may feel like nothing to do. The founder agrees it stays empty.
- **At 240 ten boards and two halves fill the lower map.** They don't touch, but there is no room for longer names or a second line there.
- **The dock that stays open could lead by the nose:** tap, tap, tap, without looking at the lab. Watch for it in the first play of step 6. The map sliding to each room is meant to keep the eyes up there.
- **Capability is written "3.63e27" and its rate "+70.8Sp"** late in the game: two ways, so nobody can compare them. That is today's game too.
- **Late rooms have more buys than places.** Hence the list above four, not drawn.

## The first look

One look, by a helper with the project's rules at hand and not a real new player: a hint, not proof.

| Asked | Answer |
|---|---|
| How clever is the model? | found at the top left in all three; "think so", because of the word capability |
| What is going wrong? | sure at 90 (the slip and the pile); rightly nothing at 1 and 240 |
| How far is the Machine? | sure every time |
| The blueprints | "something not there yet: this could be built here" |
| What would you buy? | the price was clear, the reason and the room weren't |
| What is the dot? | trouble or a chance? couldn't say |

**Changed since,** on minutes 1 and 90 and the tapped tag: the tag says why, and is tied to its room; the plot's tag is blue; no dot beside a slip or a tag; the slip is a button; the small type at the top is brighter. "Run", "record" and "unjudged" weren't understood from pictures alone and stay: the first minute of play teaches the first of them.

**Before step 7** a real newcomer gets the same questions. If they can't answer the first two, the header stays.

## Not drawn

The menu, an event, the ending, a round's result, a room's list of buys, a table for any task but Mazes and Sorting, the button between rounds. Left off the map on purpose: the zoom buttons (pinch, and a double tap to go home) and the lab's notes (in the menu).

## The two that were not chosen

- **Under the thumb:** one dark dock for everything ([home](../ideas/ui/thumb-home.jpg), [a room](../ideas/ui/thumb-sheet.jpg), [the bench](../ideas/ui/thumb-bench.jpg)). Tidy, and could be any good app's. Its dock lives on here.
- **Papers on your desk:** every sheet a paper ([home](../ideas/ui/desk-home.jpg), [a room](../ideas/ui/desk-sheet.jpg), [the bench](../ideas/ui/desk-bench.jpg)). It glares at night, brighter than the Machine. Its blueprint lives on here.

## What is wrong with today's screens

Looked at fresh at 12, 90 and 240 minutes ([six of them](../ideas/ui/today.jpg)). Worth mending even before any of this:

- **The rule under a card** is the smallest and greyest text on the bench, and the one thing you need for judging it.
- "Your lab has been 85% real" runs into the close button; a hint of three lines hangs over the map (240); "self-made · d4" lies across the maze's wall.
- "Judging is slipping" is said four times when grading is open: gauge, hint, "452 of 785", "333 go unjudged".
- "Deploy an AI agent" is edged in orange while its own words say not to buy it yet.
- Capability and money are two white numbers of one size. Full is good for judged and data, bad for energy, water and staff, on gauges that look alike.
- A room passing its exam, one of the big moments, is told by a line in the hint's place.

## How the pictures were made

`tools/art/ui/`: one page, `place.html`, over pictures of the river. `CHROME=$(tools/chrome.sh | tail -1) python3 tools/art/ui/shoot.py` photographs every view (or the ones named) at 390 by 844 and complains about cut words, small type, and taps under 44 points or over each other. `walls.html` sets the twenty mazes side by side. Numbers are today's game at minutes 1, 90 and 240 (seed 1).

The ground is made from today's plan by `ground.py` (`tools/art/concept/place3d.py` with another window): no barge, grading's sign dark, the unjudged piled at its door, the server room by the first green, plots in blue. Minute 1 stands closer in, as today's first minute does. The server room's floor is close to Block towers' blue, as `RIVER.md` feared, but the racks and the ice-blue aisle keep the two apart.
