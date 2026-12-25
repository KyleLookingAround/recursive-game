# Recursive: the look

How the game is drawn, so every room, prop and panel looks made by one hand. Read this before drawing anything. The values live in code: colours in `src/ui/colours.ts`, light and floors in `src/ui/theme.ts`. Change them there, and this file in the same commit.

## The direction: a cutaway at night

The lab is a model building with its roof off, seen from the south, lit from inside. Outside is dark; every room that works glows.

1. **Light says life.** A built room is lit and a bare plot is not. Lamp light spills out of doors. Dark means empty or night, never short of something.
2. **Everything has a top and a front.** Walls, desks, racks and shelves show a light top edge and a darker face under it, with a short shadow below.
3. **You know a room before you read its name.** Each has its own floor and furniture. A training room's floor is inlaid with what it teaches.
4. **Still things stay quiet.** Furniture is low in contrast and never moves. What moves, or reads as a number, is live and brighter.
5. **A shortage is red, at its cause and at the rooms it costs.** See below.
6. **Size means something** (the campus, below).

## The 3D look: the standard

**This is the game's look** (the default since 23 Dec 2026). `?flat` in the address shows the old flat look for one release; `?study&near` is still the showpiece page the look was approved on. It replaces nothing above: the same cutaway, lit from inside, with solid things in it. The values live in `src/study/study.ts` (`wall`, `FLOOR`, `GROUND`), `src/ui/comps.ts` (each room's furniture and places) and `tools/art/` (the models, the lamp, the grade). Still drawn the flat way in both looks: the south grounds (data halls, substation, water and cooling towers, railway), the court's lines, the door mat and crates, faults, weather, the building and graduation shows, the vacuum.

**What a frame may cost.** What stands still is painted once and copied: each room, each building, the ground, the night's light, a room's soft shadows, the maze table's board. While the scale moves, pictures are stretched, never made; when it rests they are made a few a frame (`still.ts`, `folk.ts`). The bar for any change of looks is +10% on the median and the slowest 5% (`tools/frames.py`, also `--night`, `--dpr 3`); the phone's own word is `tools/phone_test.py`.

**The order of light.** Brightest first; nothing lower may be lighter than anything above it, by day or at night.

1. Live screens, lamps and the Machine. They give light: each throws a pool on the floor, and at night they are the picture.
2. People. Their jackets are the map's only saturated colours besides orange.
3. Furniture: rendered, then set down darker and warmer (red 0.80, green 0.76, blue 0.70).
4. Floors.
5. Walls and the ground. Walls are thin and dark: a room is known by its floor and what stands on it, never by its rim.

**Palette.** Warm darks; the interface's greys sit beside them. Orange (`or`, `or2`) is the only loud colour and keeps its jobs.

| What | Base | Second tone | Light tone |
|---|---|---|---|
| Grass | `#1d3323` | `#25402b` | blades `#345637` |
| Paths, paving | `#39332e` | `#443d37` | kerb `#211e1b`, edge `#4d463f` |
| A building's plinth, its hallway | `#1b191c` | `#242127` | `#2a272e` |
| Walls: cap, inner face (top to foot), outer face | `#4b4751` | `#2f2c33` to `#211f25` | outer `#19181c` |
| Boards (your office, Drawing) | `#4a3323` | `#3d2a1d` | `#59402c` |
| Lab floor (training rooms) | `#302d2e` | `#292627` | `#383435` |
| Slate (grading, exam room) | `#2c333b` | `#252b32` | `#353d46` |
| Checker (break room) | `#4a3528` | `#33241b` | `#553e2f` |
| Raised panels (servers) | `#222e3b` | `#1b2530` | `#2b394a` |
| Carpet (library, lounge) | `#3a2c38` | `#32252f` | `#443441` |
| Concrete (power) | `#353331` | `#2d2b29` | `#3d3b38` |
| The Machine hall | `#211f29` | `#1a1821` | `#2b2835` |
| Lamp light, screen light, cold aisles | `lamp` `#ffd27a` | `or` | `water` |
| Night | everything times `#4a4f86`, then the lights added | | |

**One camera, one lamp.** The view is from the south, 45 degrees down, square to the grid. One soft lamp high in the north-west, a weak warm glow from the south, a dim blue sky: tops are light, fronts are in shade, shadows are short and soft and fall to the south-east. Every sprite comes out of `tools/art/render.py` with this rig, so nothing is lit from anywhere else.

**The workshop's pictures** (`tools/art/works.py`: the builder robot, the shed, and what robots build) are a late sheet of their own, `src/study/atlas-works`, made by `tools/art/pack_works.py` and drawn by `src/study/works.ts`. Robots are at 40 px a tile and the rest at 32, for size: 35 pictures in 20 KB. A builder is as tall as a person, steel with orange shoulders, its face one dark pane that wraps the sides of its head, so that a lit one will show from the side too. Half built is the finished picture, cut: a tower up to a height, a glasshouse bay by bay (frame, then glass), a jetty by its sections, a maze hedge by hedge. Steps 5 to 8 of a walk are steps 1 to 4 mirrored (to the east, the same).

**Materials.** No solid has one flat colour: each is mottled, each part takes a shade of its own, wood has grain, edges are rounded and rubbed paler, corners gather shade, cloth is matt, leaves and skin let light through (`mat` in `tools/art/models.py`).

**Walls.** A wall stands a tile high at the back of its room and falls to a fifth of a tile at the front, so the room shows. Its cap is 0.13 of a tile. Shapes come from the outline (`outline` in `study.ts`): rounded ends for rooms for people, one cut corner for the first training rooms and two for the later ones and the server room, the octagon. The north-east corner stays square.

**The Machine** is the largest and brightest thing on the map. It has a pylon for every training room the game has, however many there come to be: the page stands them round the dais and draws each one's conduit to the core. A pylon and its conduit light once its room improves itself; an unlit one that would bring the Machine nearer has a pale ring and a dashed conduit (two rings if the Machine can't do without it). The light must tell the truth: it comes from the game's state, never from a count.

**Every room has one object that says what it is for** (Mazes: the table; grading: the pigeonholes and the trolleys of runs), and keeps its live screen readable: the night shade leaves screens out.

**Marks on the map** are drawn from the game's state over the picture, in screen pixels, so they stay sharp at any zoom: a room's name hangs on the edge of its front wall, below the floor, where it covers no furniture (the hall's lies on its own floor), with an orange bar once the room improves itself; the level and the screen's words sit on the wall screen's top corners; the buy dot sits at the top-right corner of the back wall; your office keeps an orange ring round the desk, with "grading bench" under it.

**The people set the plan.** The plan (`content/rooms.json`, the halls in `layout.ts`, the ways in `walks.ts`, the places in `gardens.ts`) is drawn for people and furniture of the 3D look's size, and both looks stand on it: a hallway a little over two tiles between a building's rows, rooms about 8% bigger than the flat look needed, desks a desk's width apart (`DESK`, 1.45 tiles) in one row a training room and two in the grading office. A room shows the desks that fit; staff past those share them. The home view is 23.2 tiles wide, 16.8 px a tile on a 390 px phone, and that number is the size of the people: a plan that needs more room gets it by going deeper, never by shrinking the scale. If a later change cannot keep it above 16, show both before choosing.

**What moves has a reason.** Nothing on the map moves as an abstract dot or square: what moves is a person, a robot or a vehicle doing something. Data reaches a room as crates with a teal band on a hand cart, pushed from the archive's door down the paths to the room's door and pushed back empty: by a curator until some room has robots, by a robot after; one cart a room, never nose to tail, slower as data runs short and none when it is out (`deliveries` in `study.ts`).

**What stands still is drawn once.** Walls, furniture and trees are set into the ground's pictures (`still.ts`). A frame copies those pictures and then draws only what is alive: screens, lights, people, carts; and, clipped to each person, whatever stands in front of them. A new thing that stands still must go into the picture, never into the frame: that is why the look costs less than today's (`docs/PLAYTESTS.md`, "The 3D look").

**A room's composition** (`src/ui/comps.ts`) is its own furniture and the places in it: where its staff sit or stand (few desks; the rest stand at the room's own thing), where people who come to do a job stand, where its robots work, where something carried in is put down. The furniture follows what is bought ("Rooms that fill", below; that rule replaced "the furniture never changes" on 23 Dec 2026): a room shows the staff it has places for, and says how many there are when there are more ("staff ×51", high on the back wall; robots on the screen's title bar). No place is on a table, in a wall or in a doorway. A new room gets a composition, and one thing nobody else has.

**Hallways.** Each has one walking line, the middle of the floor that shows between the rooms above it and the back walls of the rooms below (`walkOf`). People, carts and lines keep to it and go in at doors; `keeps_to_ways` fails the build when one does not. A hallway has light from each door and a row of lamps, and a few things at its north edge between doors (`HALL_PROPS`): a runner at a door, a plant, a water cooler, a notice board. Names hang there too, under each room's front wall; a top-door room's name hangs under its own front wall, outside.

**Nothing lit that is not on.** A model with light baked into it (the Machine's core) is darkened until the game says it is on. **What can be bought or pressed keeps its full strength at night.** **Nothing that stands still stands on a room's name**: fewer, bigger carts wait, and a pile or a count says the rest.

**Night** is one picture: everything times the night's blue, less where there is light (the 3D look's `NIGHT3` in `study.ts`): lit rooms by how lit the game says they are, lamps, desks at work, screens (left out whole), the hallways' lamps, the posts outside, the Machine.

**A shadow begins where the thing stands.** On the river a tree's, a bench's and a picnic table's shadow is drawn in about its foot (`SHADOW` in `src/study/folk.ts`, picture `docs/ideas/river-build/shadows.jpg`): the pictures' own fall far to the south-east, and cold viewers saw the things float.

**Small first.** A sprite is judged at the home zoom, 17.4 px a tile, before it is judged close up.

## Palette by role

| Role | Tokens |
|---|---|
| Yours, or active: the model, its progress, what you can do now | `or`, `or2` |
| A cheat, a shortage | `bad` |
| Real, healthy | `good`, `real` |
| Data | `data` |
| Water, cooling | `water` |
| Grading, checking | `slate` |
| Generators, brass, the yellow line | `gold` |
| Text, loud to quiet | `tx`, `soft`, `mu`, `dim` |
| Walls: top, inner face, outer foot | `wallCap`, `wallFace`, `wallFoot` |
| Floors: base and second tone | `floor*`, `coal`, and the same name with `2` |
| Wood, cloth, plants | `deskTop`, `deskEdge`, `walnut`, `cloth`, `cloth2`, `plant`, `leafLight`, `pot` |

Orange on the map has four jobs in a training room, and no others: the wall screen, the progress bar under it, working robots, and a tick by the name of a room that improves itself. People's desk screens are pale blue (`slate`), so they never join the bar. The hall's empty sockets are bright (`soft` outlines, dashed spokes) for the rooms that would bring the Machine nearer and dim for the rest, so "6/8" reads as "some of these"; the room the Machine can't do without is framed twice. `sockets.ts` asks the rules which those are; it holds no list.

On furniture and floors orange stays at or below 0.13 opacity (the inlays, your rug), so it keeps its meaning. The machine hall is the exception, because it is the model's room.

`tests/art.test.ts` checks text contrast (4.5 to 1; 4.3 for `dim`), that every floor is lighter than the corridor yet dark enough for the theme, that every shirt stands out from every floor (3 to 1), and that no page text is under 9.5 px.

## Light

One set of numbers, `LIGHT` in `theme.ts`: wall heights, shadow strength, the lamp pool, how far corners fall off, the doorway's spill. Light falls from above; shadows fall below things, never to the side. At night the corridors and empty rooms dim, wall screens keep their own light, and the lamps outside come on.

## A shortage

`src/ui/supply.ts` reads it from the rules' own rates and changes none of them.

- A plot that opens later is drawn in grey (`steel`), never orange: there is nothing to buy yet.
- **Its cause** gets red walls and a red floor, by day and at night, deeper the more is short (plain at 8%, the smallest shown): the archive for data; for compute the server room, or the power room or cooling plant if that is what keeps the racks from giving it.
- **The rooms it holds back** get a red doorway, as deep as the share of their progress they lose. Compute and data are shared evenly, but the cost is not: a room that mostly improves itself loses little, and one whose extra runs would go unjudged loses nothing.
- A mark holds at least 5 seconds, and goes only after 5 seconds with nothing short, so a supply that flutters never blinks.
- In a short room the robots and desk screens go dark in proportion.
- Grading that can't keep up is not marked here: the carts waiting at its door already say so.

## Materials

| Floor | Rooms |
|---|---|
| Boards, warm brown | your office |
| Lab floor, warm charcoal, with an inlay | training rooms |
| Slate, cool grey | grading office (behind glass), exam room |
| Raised panels, blue, lit cold aisles | server room |
| Concrete, with a yellow line | power room |
| Checker, terracotta or teal | break room, cooling plant |
| Carpet, plum or teal | lounge, data archive |
| Rings round a plinth | machine hall |
| Worn dark tiles | corridors |

## Set dressing

`setdress.ts`, painted once into a still layer per room (`still.ts`). Use `block` for anything solid. No text and no state in a still layer; keep the desks' and robots' floor clear; leave the bottom left to the room's name, and the top right (the last 9 px of the back wall) to a mark that floats there, such as the "something to buy" dot; one or two things that say what the room is, not a full shelf of props. A new room works with no drawing: it gets the lab floor and a plain inlay. To finish it, add its task to `INLAY`.

| Room | What stands in it |
|---|---|
| Your office | the desk on its rug, books, the whiteboard, a visitor's chair, a plant |
| Grading office | pigeonholes of papers, rows of desks, the automated graders' lights, the pile |
| Break room | counter, fridge, coffee machine, sofa, round table |
| Lounge | bookshelves each side of the door, armchairs on a rug, for anyone on a break |
| Server room | racks over lit cold aisles, a cable tray |
| Power room | generators on plinths behind a yellow line |
| Cooling plant | chillers, pipes on the wall, drains |
| Data archive | stacks, a runner, a sorting cabinet |
| Exam room | dark until a room improves itself; then lit, an envelope on its wall for every room, opened once that room has passed |
| Machine hall | the plinth in its rings, a node per room |

## Type and spacing

JetBrains Mono for the lab's voice (names, numbers, notes), lowercase; Inter for sentences and buttons, hints included.

- Page: one scale, as tokens in `src/styles.css` (`--f1` to `--f4`): 22 (the two numbers, a sheet's title), 15 (buttons, a row's title, story text), 13 (sentences), 11 (the mono voice: labels, chips, gauges). Nothing a player is asked to read is under 11. The bench's own sizes join the scale when its rounds have landed.
- Map: names at 9 world px, held to 11.5 px on screen by the camera's fit; tags at 6 to 7 world px.
- Space in steps of 4 (`--s1` to `--s4`: 4, 8, 12, 16); corners 8 on controls (`--r1`), 14 on surfaces (`--r2`). A tap area is 44 px whatever is drawn in it.

## The interface

What is on the page around the map, and why (the interface's four passes, 22 Dec 2026). Guards: `tests/art.test.ts` (the scale), `tests/ui_check.py`.

**What a player needs, in order:** the lab; the one thing to do next (a hint, a dot, the bench button); money; capability; what is short; where the road leads. Everything else is one tap away.

| Part | What it is |
|---|---|
| Row 1 | menu, capability with its rate, money with its income. A bench round's boost and its time left stand as two small lines after the big number, in that number's own line, so nothing moves when they come and go |
| Row 2, the road | five marks and the step ahead. Until the first room improves itself the step is a buy in plain words ("next: hire a researcher, $15"), and a tap on the words goes where it is made; a shortage's advice takes the words in place of its hint (one whose advice names no room shows as a hint, as usual). After that the words name the road's next stage, or the era once the Machine stands. A tap on the marks lays the road out. Then the bank's slot and the record chip: red and "!" only when the record is falling or too many cheats were passed, an up arrow when it is climbing; its sheet says why and carries "fake now" |
| Row 3, the gauges | a name over a bar. Only "judged" shows a figure, because the player steers by it. A short gauge is red and says "!" (so it reads without colour); a tap opens the room that mends it, where its figures are. The staff gauge's figures and the wage bill are the first line of a training room's sheet |
| The note line | two lines under the gauges, bright while new, then dim. A hint takes this slot while it is up and the note comes back after it, so a hint never covers a room |
| The bottom | zoom and fit on the left, the edge badge, and the bench button, lit orange when a round is ready and showing the time to the next one otherwise |
| A sheet | title, then what can be pressed (the automate block, the rows), then the room's figures, then what the room is for. A row says what it does for you in one sentence; "details" beside "Upgrades" shows the rest of every row's words and stays as the player left it |
| The bench | the card is the biggest thing on it (more than half its height). One line above the card: the news when there is some, the instruction otherwise. The rule under it, the two calls, and nothing below. A result lies over the card's foot for four seconds, and through the wait between rounds |

**A room's sheet opens on what the player came for.** A training room: its three steps and the next one to automate. The grading office: how many runs are judged, the header's figure, red when runs slip by. Servers, power, cooling: what is in use of what there is, and what is spare. The archive: how much of the data is clean. The Machine: one large figure, its graders' strength. Each reading is a figure in words, a small picture of the room's own thing (28 px high in every room, drawn from the same number, still until it changes: papers on the desk and slipping off it, rack units lit or dark, a meter's needle before its red end, a thermometer lying down, crates whole or knocked askew; the Machine has its hall as the map shows it: the many-sided floor, a pillar for each training room, solid for those that improve themselves, a conduit from each, and the core in orange). A picture fills with the number its words say first and one line of what follows, in a fixed box; the rows come next, and the number cards wait under "details".

**A row that can't be bought yet** keeps full contrast: grey title, no orange edge or price, the word "needs", and a 2 px line along its foot for how near the money is. **A count that just changed** is orange for 0.7 s.

**Components.** One of each: button (filled orange for the one thing a sheet is for, outlined for the rest, grey outline when quiet), chip, gauge, row (title, what it does, price; when it can't be pressed the price column says why), card (bench, event), sheet, toast. Orange is the only loud colour, and it means one thing off the map: this is yours to press next. So: the hint, a round that is ready, the edge badge, the next step's block in a sheet, a price you can pay, a sheet's main button. Not orange: rates, the road's marks, the gauges (the judged one is white, a short one red with "!"), a step already taken, a price out of reach, labels. On the map orange is the model's work. If a second thing on a screen wants to be orange, one of them is wrong.

**Rules.** Nothing moves or resizes when the player acts: every part has its slot from the start, empty until it shows. A tap area is 44 px; where rows are closer than that, the areas reach over text that takes no taps. Reduced motion switches every transition off.

## Do and don't

- Do look at 390×844 before and after, at the same moment: `python3 tools/looks.py`.
- Do take the glance test on the 12, 90 and 200 minute looks: in 3 seconds, which room is busy, which is starved, who is walking?
- Do put a new colour or number in the tokens with a role.
- Don't draw a flat box with one outline, or a floor lighter than its walls.
- Don't move anything without a cause in the game's state.
- Don't touch the bench cards, their frame or their tells. The HUD's layout and words belong to the interface (above).
- Don't copy another game's look. No trains or tracks inside the lab.

## The campus

The lab is a campus of small buildings round a green (the owner, 22 Dec 2026). `content/rooms.json` holds each room's plot in tiles; `BUILDINGS` in `layout.ts` says which rooms share a building and where its hallway runs. The rules never read any of it.

| Building | Rooms |
|---|---|
| First house | your office, Mazes, grading, break room |
| East house | Sorting, server room |
| Machine hall | on its own, an octagon, on the west half of the green |
| Training block | Arithmetic, Block towers, Circuits, Protein folding, Drawing, GPU kernels |
| West wing | Code repair, Abstraction; ground kept for the red team and interpretability |
| Games wing | Games; ground kept for Translation and Lab science |
| Robot factory | ground kept: wide, by the freight line, on one path with Robot hand; a goods yard between it and the railway |
| Station | ground kept: a platform and a small square on the railway, with a straight way north to the training block's east door, where the paths to the first house begin |
| Beyond the railway | kept free: a town will light up there |
| Hedge maze, glasshouse | ground kept: over the west path from the training block; west of the cooling plant (`GROUNDS` has to reach further west when it is built) |
| Their own function | power, cooling, library (data), lounge, exam room (over the road) |

**Rules.**

- **A room never moves or changes size.** Ground for rooms to come is in `RESERVED` (`src/data/rooms.ts`); nothing is drawn there until a room opens. Only the next room is pegged out.
- **Size means something.** A room is as big as what stands in it: Mazes and Protein folding are the largest training rooms, the ones whose task is written on a board the smallest, and the Machine hall is the grandest.
- **The green stays green.** Nothing is ever built on the lawn beside the Machine hall. The picnic table, the pond, the coffee cart and the kickabout court are on it. It is one lawn: the path to the library runs along the foot of the east house, not across it.
- **The home view is one column** (`HOME` in `layout.ts`), as wide as a phone shows with names readable. A room is whole in it, walls and all, or wholly outside. It starts on the first house and widens once, when something opens beside it. The column is taller than the phone from about 160 minutes. With the bench closed it hangs from its top row for as long as every room below still shows its wall screen (`topHome` in `world.ts`): the office, the first two rows and the Machine hall are whole, and the lowest training row is a short drag down. A hint, a look or a room's badge still brings the camera to that row.
- **Paths curve** (`walks.ts`): one network of hallways and paths, which people, carts and data all walk. Don't draw a route of your own.
- **Corners by act:** act I square, act II one cut, act III two, act IV rounded. Rooms for people are rounded. The north-east corner is always square, for the mark that floats there.
- Buildings step in and out with their rooms and stand off each other's lines. Don't line them up in a grid, and don't tilt one: wall screens must read.

**Staff outdoors** (`outdoors.ts`). People go to a seat on the grounds (`PLACES` in `gardens.ts`) only for a reason the game already has: nothing left to judge, a room held up by a shortage, racks that need nobody, a full archive, tiredness, or lunch by the lab's clock. They come in for work and for rain. At most twenty-four are out. Lunch comes however busy the lab is, once each from twelve, most of them early, so the lawn fills at noon. An idle lab looks relaxed and a busy one has an empty lawn; keep it that way.

**Getting about.** With the bench closed, Fit from home shows the whole campus, each building's name on a plate on clear ground beside it, off every building, place to sit, car, sign and dot; a tap flies there. The forecourt between the gate and the car park is kept clear for the first house's plate. A building with one room built goes by that room's name, and a plate stands nearer its own building than any other, or on its floor. With the bench open the view stays put: a new plot, a shortage, a hint or a room just built only light the badge, the gauge and the toast, and the view moves for a tap or a graduation's show. Fit pages down the home column, then to each room outside it. The edge badge leads to whatever is waiting off the screen, or to where a shortage is mended.

Guards: `tests/art.test.ts` (home column, lawn, reserved ground, sizes), `campus_views` and `outdoors` in `ui_check.py`.

**A room going up.** Builders in hi-vis come in at its door; the slab goes down as they cross; the back wall rises where they work; the floor is finished; the furniture is set down piece by piece off a trolley; they leave and the wall screen comes on. 4.5 seconds, inside the camera's look at the room. A data hall goes up likewise when its first racks arrive, with a crane beside it. Everything that moves is a builder or what a builder puts down (`BUILD3` in `rooms.ts`, drawn in `study.ts`).

**The south grounds** (what feeds the lab; 23 Dec 2026). Each building says what it does and shows its real state, and none has its neighbour's outline:

| Building | Outline | What it shows |
|---|---|---|
| Data hall 1 | rounded west end | every rack it holds, in rows of ten with lit aisles; its plate says `k/40 racks` |
| Data hall 2 | square, set a step south, a loading bay towards the dock | the same |
| Data hall 3 | two cut corners, a lawn with seats below it | the same |
| Substation | three transformers in a fence, masts up the line | a lamp on each, green or red; under its name the header's `energy` and the same bar |
| Cooling yard | a water tower and up to three cooling towers; a dashed footing waits for each tower to come | steam from each tower that runs; under its name the header's `water` and the same bar. The tank is plain: one number, one gauge |
| Railway | two lines: the halls' siding with a loading dock, and the through line a tile south | freight stops at the dock, the commuter train runs through on its own line; no train meets another |

Short of power, the halls go dark and the lamps and the word turn red; short of water, the racks, the water lines and the word turn red. A hall's name and the two gauges are written as room names are, the same size at every zoom; from the whole campus each building goes by one plate (data halls, substation, cooling yard). The halls are staggered, and with the yard they stand west of the way kept for the station (`RESERVED.stationPath`); `keeps_to_ways` fails if a building of the south grounds stands on kept ground. In the yard the cooling towers stand west of the water tower: they are the shorter, clear of the name under the second hall. A path comes off the one down the training block's east side, runs along the halls' north side and turns down the lane between the first two halls to the dock; a bench and a table stand on the lawn by the lane, north of the second hall, away from the towers' steam. Kept clear: the ground beside the line east of the dock (the station) and everything south of the through line (the town).

**Rooms that fill** (`FILL`, `BENCHES`, `GATES` in `src/ui/comps.ts`; `stand` in `src/study/study.ts`). A room at 240 minutes is not the room it was at 60, and each difference has a cause the player paid for or watched:

| What changes | Its cause | How it shows |
|---|---|---|
| Desks | every desk bought | up to four have a place in a training room, on the side walls or, where the door is in the north wall, along the south one. Where nobody types the desk is the room's own kind, with the same states and no chair (`DESK_KIND`): an easel each in Drawing, a small bench with a stand in Protein folding, a low building table in Block towers, a waist-high rail with five slots in Sorting (the rail is one bare picture and what stands on it another laid over it, `DESK_OVER`: three whole rails cost three times the bytes), a small table for two in Games. Games is the only room where people sit facing each other: the first desk bought is the table with its west stool (`duel`), the second the stool across it (`seat`), so every desk bought is still one thing that stands there, and a place says where its desk is when it is not north of it (`at`). Four states: at work; away (screen on, chair out: on a break or about the lab); not hired yet (`desk_new`: still wrapped, a box on it, chair in); gone for good (`desk_off`: bare, screen dark, chair in; `GONE` in study.ts, which nothing sets yet). Robots never take a desk or stand in front of one, and nothing is piled against one |
| Robots | the room's automation and its count | in rows at the room's own thing, facing it, never parked; a few until the room improves itself, more after; the screen's count says the rest |
| Things the room made | its level | one more at each level and it stays: leant on the back wall first, then piles on the floor as high as a desk. Only what that room makes: Mazes solved mazes, Sorting runs of parcels stood small to large (on a low shelf under the screen first, then on pallets along the front wall: the low ones towards the door, the ones as high as a desk in the corners), Arithmetic slates of sums, Games finished boards kept as they ended on racks under the screen (black and white squares, so they are boards and not another screen or ARC-AGI's coloured tiles) and then the boxes of years of games by the door, Block towers finished towers, Circuits boards in trays, Protein folding folds on stands and a shelf of them, Drawing sheets on boards, Kernels cards in crates |
| The robots' own thing | the room improves itself | once, and seen from the home view with the title board covered: a new outline and a new material, never a trim. Mazes' wooden table goes and theirs stands in its place (`maze_own`: pale metal lit from inside, wider, its corners cut, walls thinner than a hand could make; the path stays orange and a cheat red). Arithmetic's abacus becomes a tall pale frame of lit beads (`frame_own`). Sorting's long table, parcels tipped out at one end and in order at the other, becomes one long pale oval track with the room's orange parcels going round it in order under a comb with a lit tooth down to each (`sort_own`); its middle is plain metal, because lit it read from the home view as a ring like the Machine's. Games' two round tables become one pale six-sided table with a board on every side and a tall clock with two faces, tipped back so both are seen from above (`game_own`). The training block: Block towers' piles become four masts round a tower of pale blocks stood on their points (`tower_own`); Circuits' bench a column holding one wafer under a ring (`chip_own`); Protein folding's table a ring on the floor with a chain as tall as a person over it (`fold_own`); Drawing's three easels one slab with a bridge that carries the pen (`draw_own`); Kernels' test bench a tank with its cards under a still liquid (`kernel_own`). One of theirs stands for however many of the room's own there were. The pale metal and the violet light are the robots' hand and the same everywhere; what each thing holds keeps its room's colour (a brick-orange block, coloured beads, orange lines, a green wafer, orange-edged cards), so the five read apart at the home scale. No two rooms share the change |
| Grading's benches | desks bought past the first six | the six desks stand at the north for good; one person to one seat, nobody standing in rows. The first six desks are one grader each; every bench seat stands for four of the rest (`SHARE`), so 15, 30 and 51 graders seat 3, 6 and 12. The first bench arrives at the 7th desk bought, the second at the 27th, the third at the 47th; stacked chairs wait where one will come |
| Grading's moving-in day | the same desks | the benches still to come lie flat against the south wall under a dust sheet (`bench_packed1` to `3`), moving boxes beside them, tape on the floor at the corners of where each will stand. The pile is one lower for each bench set up, the boxes go with the second, and with the third nothing is left. Nothing of it stands in front of a desk or looks like something to press |
| Grading's gates | automated graders bought | one at 1, 3, 10, 30, 60, 100, 150 and 200, along the east wall |

**The scene in Mazes** (`sceneTable`, `sceneCast` in `src/study/study.ts`; the contract is in `docs/ideas/FIRST-JOB.md`) is twenty seconds, drawn from the scene's clock alone, so a tap that jumps to the end leaves the same room as watching it. The rules it was built by:

- **The table is the stage.** Everything the player should read happens on it, as large as it: the wooden top folds like a game board, maze side out, and two robots stand it against the back wall; the frame sinks as the pale table rises whole and dark and settles; it lights with the maze it will draw first. The last twelve cards are dealt on it four by three, drawn at the bench's size and scaled whole, lines included, so each is the card the player called (its words are left out). The three runs follow one at a time, each mark stamped over its run and then small on the front rail. Nothing is written over the desks.
- **The room is still while the envelope crosses it** (seconds 8 to 11): the robots stand, the people have turned to the table and stay where they are until the scene is over (`HOLD` in `people.ts`).
- **The envelope says how things stand.** Sealed on the table's south-east corner: the exam waits. Opened and pinned on the back wall right of the sign: passed. The courier is one of the map's people in Ines's colours; she carries it in, waits by the table while the cards are out, pins it up and watches the runs from the wall, so nobody crosses in front of the marks.
- **Other rooms get three seconds:** the envelope in the room, six cards rising to just under the wall screen, never over the level or the bar. Then the opened envelope goes to the wall beside the screen, on the side away from the door, and stays: the mark is the same in every room.
- **The carts drive themselves once Mazes has passed** (`CART3.self`, keyed on the state, so a loaded lab is right too). Each robot lets go when its own cart next sets out, and is seen going back in.

**The building over the road** stands from the first day, shut: the lit building's outline, a flat roof, dark skylights, a lamp over the door at night, no name and no path (`shut` in `gardens.ts`). It is in the grounds' picture, so it costs nothing a frame, and it is the same shape lit, so nothing moves when the light comes on.

**The robots' light** is pale violet (`made` in colours.ts, `MADE` in tools/art/models.py) on pale metal, and it means "made by the robots" and nothing else, by day and by night. It is a third dimmer than it was first drawn, metal and board with it (`PALE`, `mazeOwn`): the Machine is the brightest thing on the map, and a bigger Mazes made its board outshine it. Teal stays data, orange stays yours to press, blue water, red a fault.

Rules that came out of building it: keep the way from the door to the desks clear (rows of robots are split at the door); a room with a wall screen shows no floor north of about 1.7 tiles, so nothing stands there; a thing a room made never takes a desk's place (`taken` skips to the next free spot).

**Your office's keepsakes** (`KEEPS` in `src/ui/comps.ts`; the founder's table is in docs/founder/reviews/2026-12-23-look3d-live.md). The lab empties and this room fills: one thing arrives at each step, stays for good and never moves, and nothing needs reading. Each is read from what the save already holds; nothing new is stored. The first four are in:

| When | What | Where |
|---|---|---|
| Day 1 | the desk, the lamp, the stool; three books on the shelf; a blank whiteboard; no plant | as before |
| The first hire | the plant | where it stood |
| The first cheat caught | that maze on paper, a red line through its wall, pinned | the whiteboard |
| A room improves itself | a wooden maze the size of a hand | the desk's corner |
| The Machine | a brass model with a small light for each room that improves itself; a thick orange cable in under the door | the shelf's middle row; the floor |

Still to draw, from the same table: the robot's spare head, the whiteboard's orange writing, the sun in a glass ball, the star chart, the nesting dolls, the mugs of those who left.

**The bigger plan** (23 Dec 2026). The owner asked for bigger rooms, more spread out, with the people the size they are. At 16.8 px a tile three rooms across leave little width to give, so the plan grew in depth: a deeper room also shows more of what stands in it, because its back wall and screen take a fixed strip. About a third more floor, not every room by the same factor:

| Row | Rooms (tiles, wide by deep) |
|---|---|
| First house, north | your office 4.8 by 4 (as it was), Mazes 8.2 by 6.4, Sorting 6.9 by 5.4 |
| First house, south | Grading 7.8 by 6.2, break room 5 by 4.8, server room 7.3 by 5.4 |
| Machine hall | 9.2 by 7.8 (as it was); the green beside it is 1.3 deeper |
| Training block, north | Arithmetic 6.6 by 5.2, Block towers 6.4 by 5.6, Circuits 6.4 by 5 |
| Training block, south | Protein folding 8 by 5.2, Drawing 5.8 by 5, Kernels 6.5 by 5.4 |

What it cost and what gave way: the passage between the two houses stays 1.3 wide, so Sorting is a tile narrower than first drawn; the rows are 0.6 tiles tighter than the first sketch so that the lowest row shows its screens under the hall; the block ends at 20.9 so the path down its east side to the station stays on the screen. The wings, the kept ground and the south grounds (`DROP`, 11.4) moved out with it. Grading, which could not grow on the old plan, has its depth and its third bench.

**Rain** keeps off every floor: the rooms are open to the eye, not to the sky. It falls on the grass and the paths, and a door that opens on the grounds has a wet step where drops land.

**At night** a hall with power is the brightest thing on the south grounds: its racks' cold light on its floor and out at its door. Short of power it is dark, and that is how the shortage shows at night. Lamps stand at the dock and the substation, the commuter train's windows are lit, the freight engine has a headlight, and every hall's plate reads.

**No line over words.** The dashed lines (power, water, fibre) go into each hall east of its plate and name, and the busbar runs south of the names; `keeps_to_ways` fails if a line crosses a plate, a name or a gauge on the south grounds. They still lie on the ground; power is to hang from the masts.

The plot kept for a data hall or the substation is mown lawn with a dashed edge. The halls, the substation and the plant's yard stand on paving in the paths' stone, rounded into the lawn (`pad` in `campus.ts`).

After it, in order: the data halls in the same walls and floors, then the sheets' type and spacing.

## The river (behind `?river`)

The lab's next place (docs/founder/reviews/2026-12-24-the-place.md; the plan, floors and light in `docs/design/RIVER.md`, pictures in `docs/ideas/look/river2-*.jpg`). Built in the founder's steps; so far the ground, the water, the bridge, the ways and the people on them. The rooms stand plain on their new plots, as today's painter draws them, until steps 2 and 3.

- **The ground is squares of 11 tiles,** painted at the map's own scale, one a frame, for the screen and five tiles round it. While the scale holds they are joined into one picture 160 px wider than the screen on each side, so a frame copies one picture: twenty copies cost a quarter of an early frame. While the scale moves the old squares are stretched, and where there is none a small picture of the whole place shows.
- **Still water is in the picture:** the shallows and the deep, the ripples, and the lamps' light broken by them. All that moves is about a dozen thin strokes of light, carried downstream by the current; none with reduced motion. `?river&still` lays it still.
- **What stands still is in the picture,** the lamp posts too; the night lights them.
- **Colours** are `LOOK.river` in `colours.ts`. The water is dark blue and never brighter than a lit room.
- **On the bridge** people keep to the west side and papers to the east.
- **Rooms** have the outlines in the plan (`SHAPES`), doors in side walls and curved ones too, timber walls (0.2 of a tile, a tile high at the back) on a stone kerb, and a floor each of their own in two close tones (`LOOK.river.floor`), never red and never our orange. The walls' inner faces take most of their floor's hue. The maze table is 4.3 tiles.
- **Furniture** is today's, moved to fit (`furnish` in `src/river/rooms.ts`): a few rooms are set out afresh there, and whatever falls outside an outline is moved in. Wall screens are signs 3.5 by 1.3 tiles, and a name lies across its room's front wall, so neither covers the room next to it.
- **A room going up** stays in view until its first paper has set off for the bridge, or 12 seconds with nobody hired (`firsts` in `world.ts`), and then the view goes home.
- **A cheat** turns the room's walls red, their faces and tops, with the doorstep and the ground before it (`redRoom` in `study.ts`), eased in and out; the floor and what stands on it are only tinted. Its board takes a red bar and frame and says HACK and how it cheated, in words that fit the bar (`redBoard`; the tasks hand the words over, `CHEATED` in `tasks/util.ts`). It was the whole room at first: then nothing in it said where to look.
- **Home is one view** for the whole game once it has grown to its full size: nothing that opens moves it, a room just built and a tap do. **Red is a cheat's alone:** a room short of something goes dim, and a failed rack or a short gauge is cream (`WRONG` in `state.ts`).
- **Boards stay clear:** no name, dot, slip or price tag lies on another room's board (`BOARDS3`; checked at 12, 60, 90 and 240). A name whose room has a neighbour close to the south rides up on to its own front wall, built or not, so it never moves when the neighbour goes up.
- **The boat** (`src/river/boat.ts`; its rules in `cargo.ts`, who may be out in `vehicles.ts`): racks, generators and chillers come by it from the right, small copies of themselves on its deck, to the jetty at home's right edge, and go on by cart between the servers and the works. Three sizes, one at a time. It backs out as it came. A tap on it says what it carries.
- **The van** (`src/river/van.ts`, drawn in `moving.ts`): licensed data comes by it along the street from the right, all that was licensed since the last at once. It stops at the lane between Mazes and grading, somebody of the archive's takes the crates down it on a cart, over the bridge on the papers' side, and the van drives on through the village. The street has one lane, so it and the bus are never on it together (`vehicles.ts`). Carts on foot are `hands.ts`, for the boat too.
- **Centrepieces:** Sorting has a belt of blocks from small to tall, Arithmetic a counting frame as wide as its table, Block towers a stack of painted blocks with more lying ready, Circuits one flat green board. They are models of their own (`r_` in `tools/art/models.py`, from `docs/design/RIVER.md`) on a late sheet of their own, `atlas-river.webp`, asked for only with the switch on and left out of the offline copy until the river is the game. Once a room improves itself the robots' own thing takes the place, as today. Pack it with `python3 tools/art/pack.py out src/study/atlas --only river`.
- **The island at night** has two lamps of its own, by the bench and under the tree.
- **Grading's sign** rests dark. Its tick lights for a run that passed, its cross for one that was caught, and both fade (`VERDICT` in `people.ts`).
- **The first houses** stand along the top of home, their roofs dyed dark: red is a cheat's.
- **Home** is 23.75 tiles wide, 16.4 px a tile on a 390 px phone: half a tile wider than the plan's, so that the dots on the right-hand rooms show whole. It always hangs from its top row, so the view stays when the bench opens. While there is only you and Mazes it is 16.45 tiles (23.7 px a tile) and hangs from their back walls.
- **Boards** (docs/design/PANELS.md, part A): a training room's level in grey beside its name; at the window's right edge the board slides in by as much as the level made it longer, and a name always ends short of the next room's on the same line. A small solid dot after the name when something in it matters now, none for small change; a cream slip when trouble is coming, and then no dot. The next room is a blueprint in pale blue with a tag beside it: its name, its price, and the time until there is money for it. Once there is, its edge and its tag are orange. No slip comes before the gauge it speaks of has been shown, and grading's, once told, waits until things are clearly worse or have been well again (`src/river/slips.ts`). A dot never shows without its name. One function places every slip, tag and price (`lay` in `src/river/boards.ts`), slips first, then the orange tag, then prices: none lies on a name, a board or another, and no two share a thumb's room. Names stand still and the rest finds a place round them. The orange tag's words and its tap come from outside (`TAG`), and its room's walls are lined in the same orange. The badge at the window's edge leads only to a room that is mostly out of sight. Red stays a cheat's. The pile at grading's door is a stack for every two of `PILE`'s sheets.
- **From afar** the ground, the woods and the river run well past the farthest view on every side (`BOUNDS`; a player drags within `REACH`), and the plates name the parts of the place (`AREAS`), not its rooms. The small picture of the whole is brought up to date a square a frame: painted at once it was a tenth of a second each time a room opened. At night the houses' fronts are lit.
- **Kept ground:** the kitchen garden (Games) and the meadow (Abstraction) stand by the bridge until their rooms come.

## Tools

`tools/art/pack.py`, `SMALL`: pictures kept at half size in the atlas, a quarter of the bytes; the page reads the size from a seventh number (`src/study/folk.ts`). Only for things made of plain boxes that look no worse close up: Sorting's runs, pallets and rails; Games' racks, boxes and stools. Its table was tried and looked soft, so it and the track are full size. A room's pictures are weighed by the page's gzipped size before and after, and the same pictures packed twice differ by half a kilobyte.

`tools/looks.py`: `shoot <tag>` renders fixed looks from seeded saves, with a lab short of compute and out of data, by day and at night; `sheet <before> <after>` puts two builds side by side; `strip` and `stack` make phone-width sheets; `pair` writes one pair as a small PNG for the log.

`tools/frames.py`: frame time against an old build in alternating pairs. It opens the base twice, and the first line of every cell is the base against its own copy: that line is the noise. A cell counts only if the base's copy is within 5% of the base, on the median and on the slowest 5%; otherwise the tool marks it "not settled" and it is run longer (`--turns`), never read as a pass or a miss. **The bar is judged like for like:** both builds drawing the same lab. When the save's version changed between them, the base needs a save made by its own rules (`--old-tree`), and the two labs differ wherever the rules do, in racks, robots and levels as well as in rooms passed; `--same-lab` gives the base the new save's counts and levels and stops the round's boost in both, `--set` then changes both saves (every built room passed, say: `--set 's.grad=s.st.map(x=>x.built?1:0)'`), and that table is the one the bar is read from. Both are done to the save before the page loads it, so the lab simply stands as set, with no show played and no camera sent. What the new rules bring to players sooner (a costly thing reached at 240 minutes that used to come later) is measured and reported beside it, and mended if it is dear: that is how Sorting's belt was found (docs/PLAYTESTS.md, "What a passed room costs a frame"). A change of looks may cost 10% at most, on the median and the mean, on the 90 and 240 minute saves. What keeps it there: everything that only buying changes (`drawFittings`, with its counts in `fitKey`) is part of one standing picture of the building, made again when a count or the scale changes (`drawBackdrop` in `still.ts`). A pan only moves the picture and a pinch stretches it. `--move pan,zoom` times both: `side` drags across the campus. Put new furniture there, not in `drawRoom`.

`tools/uistills.py`: the interface's stills. `shoot <tag>` renders the home view, a sheet and the open bench at 3, 45 and 240 minutes from the built page; `pair <before> <after> out.jpg` sets two builds side by side.

## Pictures that come after the page

The page may weigh 800 KB gzipped, and the pictures were most of it. So the page carries only the people and what a new game shows in its first minutes (`EARLY` in `tools/art/pack.py`: your office, Mazes, grading, Sorting, the servers, the break room, the ground and its carts), and the grounds' small `site` sheet. Every other picture is on a late sheet, `src/study/atlas-late.webp`, which the build writes beside the page as `atlas-late-<hash>.webp`, named from its contents, so a page can only ask for the sheet it was built with.

- Each sheet has a table of its own that says where its pictures lie. The tables are in the page, so nothing is measured from a sheet and nothing moves when it comes.
- A sheet is asked for when one of its pictures is first wanted (`here` in `src/study/folk.ts`), so a new game fetches none. The browser remembers which sheets a lab has wanted (`recursive-sheets` in its storage), and the next visit asks for those as the page starts.
- Until a sheet has come its pictures are not drawn; floors, walls, screens, names, desks and people are. When it comes, the standing pictures that lacked something are made again, one a frame, nearest the middle of the screen first; each shows as it was until its turn (`refreshPics` in `still.ts`). A room's own layer (floor and walls, `still.ts`) must therefore hold no picture.
- The ground never holds a late picture: it takes 140 to 210 ms to paint where any other standing picture takes 10 or less, so it would stop the lab when the sheet came. The Machine's building ground and its crane are a picture of their own on top of it (`HALL_GROUND` in `gardens.ts`). `tests/late_check.py` looks at 30, 60, 90, 120 and 240 minutes.
- Somebody coming back (a lab over a minute old) waits for those sheets before the first paint, half a second of the page's life at most. A new game never waits.
- No answer: asked for again after 5 s, then twice as long each time, and at once when the browser is back online. Not found (an old page after a release): not asked for again; the next load brings a page and its own sheets.
- Offline, a page and all its sheets are kept together or not at all (`src/sw.js`; "Offline" in `docs/DESIGN.md`). The worker fetches them after the first visit, wanted or not, so a room's pictures are usually on the phone before it is built.
- A new picture goes on the late sheet unless its name is in `EARLY`. Put a name there only if a new game draws it in its first minutes.
- `test.py` fails when the page is over 800 KB gzipped, as the build prints it, or a late sheet is over 250 KB (`weigh`). `tests/late_check.py` plays without the sheets, and `golden.ready()` asks for all of them, so that no other check depends on when one comes.

**To add a late sheet** (`robots`, say):

1. Put its picture and table in `src/study/`: `atlas-robots.webp`, and `atlas-robots.json` with `px` (its pixels a tile, which may differ from the page's 64) and `at` (a name to `[anchor x, anchor y, w, h, x, y]`). `tools/art/pack.py` writes both for a sheet of its own (`OWN`).
2. In `src/study/folk.ts`, import both beside the `late` ones, the picture with `?no-inline` (that is what keeps it out of the page), and add `place('robots', robotsTable, robotsUrl);` under the line for `late`.
3. That is all: `pic('name', ...)` draws from it, and the build, the offline copy, the weight and the checks take every late sheet there is. Names are shared by all sheets, so a new one must not repeat a name.
