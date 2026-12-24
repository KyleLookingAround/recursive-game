# The panels and menus: three directions

For the owner to choose from; built after the river (number 3 in `docs/founder/PLAN.md`). Pictures only: nothing here is in the game. All nine show the same lab at 90 minutes, with the numbers of today's game (seed 1).

![The three directions, a row each: home, a room, the bench](../ideas/ui/all.jpg)

| | Home | A room | The bench |
|---|---|---|---|
| **1. Under the thumb** | [picture](../ideas/ui/thumb-home.jpg) | [picture](../ideas/ui/thumb-sheet.jpg) | [picture](../ideas/ui/thumb-bench.jpg) |
| **2. Papers on your desk** | [picture](../ideas/ui/desk-home.jpg) | [picture](../ideas/ui/desk-sheet.jpg) | [picture](../ideas/ui/desk-bench.jpg) |
| **3. The place itself** | [picture](../ideas/ui/place-home.jpg) | [picture](../ideas/ui/place-sheet.jpg) | [picture](../ideas/ui/place-bench.jpg) |

## Today's screens

Looked at fresh at 12, 90 and 240 minutes ([six of them](../ideas/ui/today.jpg)).

**What fights the picture**
- The header takes the top 152 of 844 points, the buttons another 60 at the bottom. All of it is flat black over a lit evening.
- A sheet darkens the map until the room you tapped is gone, at the moment you decide about it.
- Every room opens the same grey box. Mazes at 90 and at 240 are hard to tell apart.

**What is said twice**
- "Judging is slipping" is on the 90 minute screen as a gauge and as a hint. Open grading and it's there four times: gauge, hint, "452 of 785", "333 go unjudged".
- "Grading bench ›" stands under your office while "round ready" stands under your thumb.
- The bench has three lines of heading above the card.

**What nobody needs at that minute**
- Five of the six gauges at 90: nothing is short. At 240 compute is an empty bar for good.
- "Deploy an AI agent", edged in orange, whose own words say not to buy it yet.
- Four paragraphs of "how it works" in the menu, the same at 12 and at 240.

**What a new player can't tell apart**
- Capability and money: two white numbers of one size.
- Gauges where full is good (judged, data) and gauges where full is bad (energy, water, staff).
- A solid dot and an outlined one, which is why a hint has to explain them.
- "Record 85%", "counted as real 92%", "fake now 8%".

**The wrong size.** The rule under a card, the one thing you need for judging it, is the smallest and greyest text on the bench. A room passing its exam, one of the big moments, is told by a line in the hint's place.

**Three things to mend whatever is chosen:** "Your lab has been 85% real" runs into the close button; a hint of three lines hangs over the map (240); "self-made · d4" lies across the maze's wall.

## 1. Under the thumb

One dark dock at the bottom holds everything, and the picture has the rest of the screen, right up to the phone's clock. A room and the bench are the same dock, grown taller. The room you opened stays lit and the others go dim. Only what's short is ever told, on that room's own name; the other gauges go. Close, and the rooms next door, are at the bottom.

- **To build:** the cheapest. The page's layout and styles, and `panels.ts` for the order of things. The map gets a new window, so the camera's home fit, the golden screens and most of `tests/ui_check.py` move once.
- **What could go wrong:** it's tidy and could belong to any good app. The dock covers the bottom of the lab at home, so nothing can be seen south of the first rooms without a drag. Three orange things sit close together.

## 2. Papers on your desk

Everything you read is a paper somebody carried over the bridge to you. The bottom of the screen is your desk: a slip that says what's slipping, a blueprint for the next room, three runs waiting. A room is a folder. The bench is the run itself, on paper, with two trays. You can tell things apart by their shape before you read a word.

- **To build:** the most drawing. Every sheet, event, note and the ending needs a paper form, and every bench card needs dark ink on a light ground, in all the tasks and all their cheats. Text sits on light paper, so each colour is needed twice.
- **What could go wrong:** the paper is the brightest thing on the screen, brighter than the Machine, which `RIVER.md` forbids; on a phone at night it glares. Late rooms with long numbers and many buys overflow a sheet of paper. The charm wears off sooner than a plain list would. It is the furthest from "dark ground".

## 3. The place itself (the bold one)

No header, no gauges, no sheet. What can stand in the lab stands there.

| Today | Here |
|---|---|
| "judged" gauge and its hint | the pile outside grading, and one price tag tied to it |
| capability and the road | a board on the Machine's building site, with five lamps |
| the plot's sheet | the outline on the ground, with its price |
| level, record | on the room's name; on your office |
| energy, water, compute | nothing while they're fine. Short, and that room's name turns red. The river already falls as cooling drinks |
| a room's list of buys | you go in, and each buy waits as an outline where it will stand |
| the bench's card | the room's own table comes up to you; you light the cross or the tick, as grading's sign does |

**What still needs glass:** money, because you need it wherever you've dragged to. One button under the thumb for the runs. A line or two on what a buy does, and the button that buys it. An event's choice, the record's reasons, the notes, saves and settings: those are for reading, and take direction 1's dock.

- **To build:** the most new rules. Names, tags and boards that keep to 44 points and off each other at any zoom. A camera that goes into a room and comes back. A place in every room for each thing you can buy there. A table for each task: Mazes' is the easy one, because the game draws it already; until a room has one, its card stands in the same frame. Tags should be page elements laid over the map, so taps and screen readers keep working. Can be built in pieces, each worth having alone: the pile and its tag; the site's board; the bench's table; then going in.
- **What could go wrong:**
  - Too many tags. One filled tag at a time, for what the lab needs most; everything else shows its price only when you go in.
  - A room dragged off the screen can't tell you anything, so an arrow at the edge has to.
  - Late rooms have more buys than places. Above four, use a list.
  - On the table the walls stand over the route, so a crossed wall is easier to see than on today's card. That is kinder to read but makes the game easier: measure it before it ships.
  - A newcomer may not read the site's 39.4M as "how clever the model is".

## Which I'd take

**The third,** with the first one's dock for whatever has to be read. It's the only one that couldn't belong to another game, it removes the most, and it answers "nothing is too samey" where that bites hardest: each room is itself when you open it and each round is played on that room's own table. The first is the safe choice and no waste: its dock is needed either way. The second I'd leave, except for the three papers under your thumb, which I've kept.

Before building, show the third's home to somebody new and ask three things: what is going wrong here, what would you buy, how far is the Machine.

## Not tested, not drawn

- Nobody new has seen any of these. Only 90 minutes is drawn, not 12 and not 240, where the Machine's light and more rooms will crowd the tags.
- Only grading and Mazes are drawn as rooms. A training room's steps, the menu, an event and the ending are described or left out.
- Taken off every home picture on purpose: the zoom buttons (pinch, and a double tap to go home) and the lab's notes (in the menu).

## How the pictures were made

`tools/art/ui/`: one HTML page a direction, over two pictures of the river. `CHROME=$(tools/chrome.sh) python3 tools/art/ui/shoot.py` photographs them at 390 by 844 and complains about cut words, small type, and taps under 44 points or over each other.

The ground is new, made from today's plan with `ground.py` (`tools/art/concept/place3d.py` with another window): no barge, grading's sign dark, unjudged runs piled at its door, and **the server room by the first green, drawn there for the first time.** Its floor is close to Block towers' blue, as `RIVER.md` feared, but the racks and the ice-blue aisle keep the two apart.
