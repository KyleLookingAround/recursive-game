# The panels and menus: the place itself

The design to build, after the river (number 3 in `docs/founder/PLAN.md`). The owner left the choice to the team on 24 Dec 2026; it is the third of three directions with the first one's dock, changed as the founder asked (`docs/founder/reviews/2026-12-24-panels.md`, which wins where the two differ). Pictures only: none of it is in the game.

![Minute 1, minute 90, minute 240, a price tapped; a plot tapped, a training room, grading, the bench](../ideas/ui/all.jpg)

| | |
|---|---|
| Home at [minute 1](../ideas/ui/place-first.jpg), [90](../ideas/ui/place-home.jpg), [240](../ideas/ui/place-late.jpg) | only what the lab has at that minute |
| [A price tapped](../ideas/ui/place-tag.jpg), [a plot tapped](../ideas/ui/place-plot.jpg) | over the map, at 90 |
| [Block towers](../ideas/ui/place-room.jpg), [grading](../ideas/ui/place-grading.jpg) | from inside, at 90 |
| [The bench](../ideas/ui/place-bench.jpg) | a real card from 90; it cuts a corner |

**The rule:** what can stand in the lab stands there. What has to be read opens in one dock under the thumb. No header box, no gauges, no hint line.

## What each colour may mean

| | |
|---|---|
| **Orange** | you can press this now, and it's worth it |
| **Pale blue lines** | not built yet: a blueprint lying where the thing will stand |
| **A cream slip** | trouble, in words |
| **Warm yellow** | a lit lamp: the Machine's five |
| **Red** | a cheat, nothing else |

## The pieces

**1. The top row.** Capability on the left, large, with its name and its rate under it. Money on the right, smaller, with its rate. The menu beside it. The same place on every screen, the bench included. No box: a shade over the roofs. While the lab learns faster, a third line says so ("×1.5 for 3:06"); it lies over the map, so nothing moves.

**2. A room's board.** On its south wall, at the same spot at every minute. Name, level, and at most one of each:
- **A solid dot:** something in here is worth buying. It is today's solid dot (`offers()` with `matters`). The outlined dot goes. The room with the tag keeps its dot too: the tag is what teaches a new player what a dot is.
- **A slip:** trouble, in a few words. *When* is in the table below.
- Your office has the record as a quiet second line. It isn't trouble and never gets a slip.

A board is always whole on the screen: near an edge it slides in, and it gives way to a slip or a tag, never the other way. A room less than half in view has none. Tap a room or its board: you go in.

**3. The slip.** Before it runs short, never after.

| | Words | When | On |
|---|---|---|---|
| Judged | "333 a second go unjudged" | the pile is growing | grading |
| Data | "data: 2:00 left" | it runs out within two minutes | the archive |
| Compute | "Mazes waits for a rack" | a room is waiting | the servers |
| Energy, water | "power: 1:30 left" | before lights or cooling suffer | the works |
| Staff | "no desk free" | you try to hire and can't | that room |

If the room is off the screen, the same words stand under the top row or at the side it lies on, with an arrow. A tap goes there. One at a time, the most urgent (`shortages()` already sorts them).

**4. The pile, the shelves, the racks, the river.** The full state, without a word: papers at grading's door, as many as wait; the archive's shelves emptying; racks dark or lit; the river falling. The numbers are inside the room.

**5. The tag.** One on the map, tied to where the thing will stand.
- **Filled orange:** the buy the lab needs most, and there is money for it. First a shortage's own advice (`buy` in `shortages()`), else what the "next:" line names today.
- **Dark with a thin bar and a time** ("$120 in 23 s"): the same buy, still being saved for. It fills when the money is there, in the same place.
- **None** when nothing is worth buying. Never on the Machine.
- When the cure is a round and not a buy ("grade a round on the bench", much of 156 to 230), the button under the thumb is the filled one instead.

A tap opens the dock with its words and "Buy it", at once.

**6. The plot.** The next room as a blueprint on the ground, its true outline and door, with its price on a dark tag edged in orange (grey until there is money). A tap opens the dock **as the blueprint itself**: the plan, two lines, "Build it". This is the one thing kept from the desk: its charm, on dark paper.

**7. The Machine's board.** On the walk at the island's south end, from minute 1: "the machine" and five lamps, the road's five steps. No number. A tap lays the road out in the dock, as today.

**8. The button.** Bottom right, 58 points high: "Check a run", "3 runs to check". Between rounds it is plain, without the orange edge, and says when the next comes.

**9. The dock.** Always at the bottom, always these parts from the top: the name and a cross; two or three lines; the buttons on the bottom row. "Buy it" is always at the right. For one buy it is 208 points and the map stays put. It holds whatever has to be read: buys, events, the record's reasons, notes, saves, settings.

**10. A room from inside.** The camera goes in until the room fills the width. The dock is 334 points, the same for every room, so stepping never makes it jump.
- What you can buy waits as a blueprint where it will stand, each with its price. A tap puts its words and "Buy it" in the dock. **Above four, a list in the dock.**
- A training room has its three steps, Work, Search, Loop: done with a tick, the next with its bar.
- The bottom row: the room before, "The lab", the room after. You can buy your way round without going home.
- What the lab needs most comes chosen already, as in grading's picture.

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

- **Grading's slip may never leave.** By today's rules "judging is slipping" holds in 60 of 70 looks between minutes 21 and 228 (a casual sim, seed 1). A slip that hangs for three hours is a wall, not a warning. It should show only while the share judged is falling and for a minute or two after; settle that before step 1.
- **240 is quiet.** By today's rule everything on sale there is small change: no tag, no dot, no slip. That is honest, and may feel like nothing to do. The rule for a dot might need to change late in the game; the drawing doesn't.
- **At 240 ten boards and two halves fill the lower map.** They don't touch, but there is no room for longer names or a second line there.
- **"Capability" is still a word to learn.** It has its place and its name back; whether a newcomer takes it for "how clever the model is" is the first question.
- **Late rooms have more buys than places.** Hence the list above four, not drawn.

**The test, before step 7.** Show somebody new minutes 1, 90 and 240 and ask: how clever is the model? What is going wrong? What would you buy? How far is the Machine? What is the dot? If they can't answer the first two, the header stays.

## Not drawn

The menu, an event, the ending, a round's result, a room's list of buys, a table for any task but Mazes, the button between rounds. Left off the map on purpose: the zoom buttons (pinch, and a double tap to go home) and the lab's notes (in the menu).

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

`tools/art/ui/`: one page, `place.html`, over pictures of the river. `CHROME=$(tools/chrome.sh | tail -1) python3 tools/art/ui/shoot.py` photographs every view at 390 by 844 and complains about cut words, small type, and taps under 44 points or over each other. `walls.html` sets the twenty mazes side by side. Numbers are today's game at minutes 1, 90 and 240 (seed 1).

The ground is made from today's plan by `ground.py` (`tools/art/concept/place3d.py` with another window): no barge, grading's sign dark, the unjudged piled at its door, the server room by the first green, plots in blue. Minute 1 stands closer in, as today's first minute does. The server room's floor is close to Block towers' blue, as `RIVER.md` feared, but the racks and the ice-blue aisle keep the two apart.
