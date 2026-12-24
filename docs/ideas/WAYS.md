# How things come and go

By the founder, 24 Dec 2026, for the river. The owner: **"boat and train and bus and whatever else".** So all of them, and this page says who carries what. Tiles are `docs/design/river.json`'s.

## The rule a player can read

```
 things       come by BOAT
 data         comes by VAN
 people who
   live here  walk
   live out   take the BUS
   move here,
   or leave   take the TRAIN
```

One kind of cargo each, so seeing it come tells you what you bought or who you hired. **What comes, comes from the right. What leaves for good, leaves to the left.** Nobody says so.

| | Carries | First seen when | Where it stops |
|---|---|---|---|
| **On foot** | whoever lives in the village: down the street in the morning, home at dusk, and to their first day | the first hire, in the first minute | – |
| **Boat** | racks, generators, chillers | the first rack, about minute 5 | a small jetty on the far bank, at home's right edge: about x 23 to 24.4, y 26. The boat lies in front of the meadow, so it is in the home view |
| **Van** | licensed data, in crates | the first licence | the street, by the lane down past Mazes. A cart takes the crates on, over the bridge |
| **Train** | a hire who moves here, with a case; later, somebody who leaves, with a box | the first hire after the front row's eight houses are full | a halt behind the houses at about x -8.4, one short drag left of home; the village grows past it. Not in the home view |
| **Bus** | staff who found no house: in the morning, back at dusk, by the lab's clock | the first hire after every house is taken | the street, right end |

The order is what the game makes it. If hiring brings the train before the first licence brings the van, good.

**Later, with step 12 of the plan.** Robots nobody has woken leave as things: by boat, from the shed's own bank, to the left. Robots that woke leave as people: they stand at the halt with everybody else and take the train. That is all we ever say about it.

**Houses, settled with the village's builder (24 Dec):** two to a house, the same two for good, and a house goes up when its first person moves in. In a usual game the first train comes at about 16 minutes and the first bus at about 97. **At night a window is lit while anybody lives there, at work or not. Dark means one thing: everybody in it has left.** The bus has a driver from its first day (`WAKING.md`).

## Rules

- **Nothing sets out empty-handed or without a cause.** It may go home empty.
- **They limit nothing.** What you buy works when the rules say so, as with today's truck; a late boat never costs a second.
- **One of each at a time.** What you buy while the boat is out waits for the next one. More at once is a bigger boat (three sizes), never more boats.
- **Goods don't touch your bridge.** It is for people and papers, and the data's cart. Nothing goes under it either: boats from the right turn back at the jetty, robots' boats go left from the shed.
- **At ×5 and over,** one trip stands for many. If it couldn't be followed by eye, it isn't drawn.
- **No track, no road, no quay inside the lab.** The one path from the jetty to the servers and the works is a path.
- **Tap one and it says one line:** "Four racks for the server room." More than one kind: "Two racks and a generator, just off the river." On its way back: "Empty now. It'll be back when you buy something heavy."
- **The van's lines (24 Dec, watched on `9c85244`):** "A licensed dataset for the archive.", "Two licensed datasets for the archive." and, unloaded, "Empty now. The data is on its way to the archive." *Dataset* is one word, as on the button that buys it.
- **The van mustn't look like a small bus.** The bus and the van share a pale roof and a long lit window, and on a phone they are 50 to 60 points wide on the same street. The van's side is closed and painted, with a window only for the driver.
- **At night each carries its own light.** The boat has one warm lamp on its cabin.

**How much moves at once, at minute 60, in the home view:** two vehicles at most, and no more on foot and on the bridge than today. A third waits outside the view until one has gone. On the whole campus, three.

## In what order to build

1. **The boat and its jetty,** with the river's step 4. It is in the home view, in the first hour, and it is the one people will remember. It takes over the truck's arrivals: only the picture is new.
2. **The van on the street,** in the same step if it is only today's truck with crates in it.
3. **With the village (step 7): the halt and the train, then the bus.** The bus and the commuter train are drawn already; they get new stops and new causes.
4. **Later:** robots leaving, somebody leaving, the day nobody is steering.

**Stop and ask** if the boat costs a phone more than the river's frame budget allows. Then it is the van that waits, not the boat.

**Dropped on the river:** the car park and the cars, the freight train for racks, the truck. Each did what one of the five does now.

## Words

The shed stands by the water here, not by the railway. On the river only:

- the announcement: "A plot for a workshop opened by the river."
- the log: "We put up a shed by the river. Two engineers went down with a box of legs."
- the sheet's small line: "by the river"

New lines for the log, once each:

- the first boat: "The first rack came up the river this morning. It took four of us to get it off the boat."
- the first train: "The new one isn't from the village. Came by train, with one suitcase."
- the first bus: "There is a bus now. There weren't enough houses."
