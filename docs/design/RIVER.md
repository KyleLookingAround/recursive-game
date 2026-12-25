# The river: how to build the new place

For whoever builds it into the game. It needs nothing but this repository. The founder said yes to the river on 24 Dec 2026 ("Yes to the river, with one change", at the end of `docs/founder/reviews/2026-12-24-the-place.md`), and that page wins wherever this one differs. `docs/ART.md` still holds for everything not said here.

| What | Where |
|---|---|
| The plan as data | `docs/design/river.json` |
| The plan as a picture, at 12, 90 and 240 | `docs/ideas/look/plan-river.jpg` |
| The look | `docs/ideas/look/river2-home-90.jpg`, `river2-home-240.jpg`, and each with the bench open or the names off |
| A cheat | `docs/ideas/look/river2-home-240-red.jpg`, and read "A cheat" below: the picture is too mild |

**Where the pictures and the plan differ, build the plan.** The pictures are from before the last change:

- they show Circuits by the first green, where the server room now stands;
- they show a barge and a corner of a wharf. **Don't copy them.** What comes by boat, van, train and bus, and where each stops, is on `docs/ideas/WAYS.md` (the owner's choice, 24 Dec: all of them);
- grading's tick and cross are both lit in them. They rest dark.

## 1. The place, and why

You sit on the top bank. Papers come up to you over the only bridge. One day the Machine is built on that bridge, and from then on every paper goes through it. Never explain that in the game.

```
   village street, houses
  office · MAZES · grading
 ~~~~~~~~ bridge ~~~~~~~~~
 ~~~~~ the Machine ~~~~~~~
 ~~~~~~~~ bridge ~~~~~~~~~
  games   (green)     arc
  sorting
  arith  · towers · servers
 --- home ends on a path --
  folding (green)  drawing
  kernels          code
```

| Place | What for | Why there |
|---|---|---|
| Street and first houses | Where the staff live. Their windows show who is left | Top edge, so lit windows are in every home view |
| Your office | You, and the bench | Top left, above the open bench |
| Mazes | The one room you can always see for yourself | Beside you, on your bank. Never move or explain it |
| Grading | Where papers land first | At the bridge's top end |
| Coffee green | A cart. Robots roof its tables from about 80 | The bit of grass on your bank. Keep it |
| Bridge and island | A green crossing until the Machine | The middle of the picture, and the only way over |
| First green | Opens on the bridge | Everything built in the first hour stands round it |
| Server room | The second thing a new player builds, about minute 4 | By the first green, right side |
| Sorting, Arithmetic, Block towers | The first training rooms | Round the first green, left and bottom |
| Archive | Data. About minute 7 | Just past home's left edge, 5.7 tiles across. It was 7.4 |
| Power and cooling | One works, two halves with one wall between them | Beside the servers they feed |
| Circuits | About minute 41 | Under the works, over the path |
| Break room, library | Rest | On your bank, right |
| Second green | Folding, drawing, kernels, code repair | Straight down from home, one drag |
| Shed, then factory, exam room, great hall | The robots' side | Left of home, one drag |
| Hedge maze, clinic, school | What robots build because you chose it | Near your office and at the village's near end |

**Ground that is kept.** The two best places beside the bridge stay free for the rooms your last cards come from. Until **Games** opens, its ground (left) is a kitchen garden: four beds, somebody working in it. Until **Abstraction** opens, its ground (right) is a picnic meadow: flowers, a table, two people. Both are in the JSON under `greens` with `until`. Build nothing else there.

**The archive** can't come nearer without taking a place at home: there are ten names there already, and ten is the limit. If newcomers miss it in play, swap it with Arithmetic. It is the same argument that moved the servers.

**Rules the plan keeps**

- On a phone no taller than 700 home is drawn at 0.60 (`short` in plan.ts), so that Sorting stands whole and the edge of the next rooms shows; names keep their size, and the orange tag and a slip never show together. The founder's choice, 24 Dec.
- Ten named things at home at 240. The bottom edge of home falls on a path (y 37.6) and cuts no room.
- With the bench open only the top 13 to 14 tiles show: street, office, Mazes, grading. The view never moves for the bench.
- Mazes' table is 4.3 tiles, about 72 px on a phone. Never smaller.
- No room is over 12 by 12 tiles, and none is more than one drag from home.
- Nothing that stands ever moves. Every path leads to a door, and comes in the same minute as the first room that needs it.
- The bridge and its paths stand from the first minute: the servers open at 4.
- Staff walk down the street, past Mazes and over the bridge in the morning, and back at dusk. People keep to one side of the bridge and papers to the other.

## 2. The data

```
python3 tools/art/concept/places.py docs/design/river.json    # write it
python3 tools/art/concept/check_river.py                      # check it
```

Plain Python, nothing to install. Change the plan in `river()` in `places.py`, never in the JSON. The check fails if a room stands on another, in the water or over 12 tiles, if a door is not on a way, if a room is more than a drag from home, or if home has more than ten names.

Tiles, x east and y south, (0, 0) at the north-west corner of your office's plot. **These are new coordinates, not today's.** Ids are the content's own, except `grading`, `servers`, `data`, `power`, `cooling`, `break`, `lounge`, `office`, which are today's plot ids; `exam` is today's `evals`; `machine` is today's `hall`. `hall` in the JSON is the robots' great hall, which is new.

| Key | Holds |
|---|---|
| `home` | the view: x, y, 23.2 wide, 37.4 deep to the buttons. `bench`: how deep it is with the bench open |
| `rooms` | `box` and `outline` of the inner floor (walls stand outside it), `furniture` (the largest upright box inside it), `door` with its `side`, `minute`. `sims`: when it really comes for the active and the casual player, seed 1 |
| `rooms.machine` | an island room with two `doors`, one at each bridge. `site`: when building starts |
| `paths`, `bridges` | the middle line, `width`, `minute`; `kind` is `path` or `road` |
| `water` | `line` is the river's middle, each point with its width; `outlines` are ready to fill (river and lake overlap: fill both) |
| `greens` | outlines; `until` names the room that takes the ground |
| `houses` | the middle of the house, `model` 1 to 3 (`models.house`), `minute`, and `dark`, the minute its windows go out (`null`: never). Eight are `row: first` |
| `buildings`, `things` | school, clinic, church; coffee roof, hedge maze, bell |

**The minutes are for drawing the plan.** In the game a room comes when the state says so. A house's `dark` is a stand-in too: windows should go dark because somebody left.

**Rooms are smaller than today's plots,** so `comps.ts` needs new places for the furniture. The tightest: servers 5.9 by 5.4 (was 7.3 by 5.4; two rows of six racks fit), archive 5.0 by 5.2 (was 8 by 5.6), power and cooling 4.4 by 5.8 each (were 6 by 5 and 7 by 5), games 6.0 by 5.6 (was 7.8 by 5.8). Mazes is a little bigger. If a room can't work at its size, grow it away from home, never into a path.

## 3. The rooms

Floors are two close tones in a check of 0.8 tile (boards in the office, drawing and library). The hexes are the paint, before any lamp. Inner wall faces take about two thirds of the room's hue and a third of the timber `#c9a576`.

| Room | Outline | Floor, second tone | Centrepiece | Sign on the back wall |
|---|---|---|---|---|
| office | box, big round NW corner | `#554d43` `#4e473d` boards | desk facing you in an orange ring, shelf, warm lamp | none |
| maze | plain box, the largest | `#49436e` `#433d65` | the maze table, 4.3 tiles, violet, orange way | small one, as today |
| grading | box, round SE corner | `#4f565f` `#484f57` | two rows of desks, pigeonholes, three trolleys of paper | tick and cross, dark at rest |
| servers | box, SE corner cut | `#273a50` `#233549` | two rows of racks, blue aisle light | none |
| sort | round east end | `#34605d` `#2f5856` | a belt with eight blocks, small to tall | ten bars, low to high |
| data | round west end | `#684a2f` `#60442b` | shelves, a hand cart | none |
| arith | plain box | `#6c6238` `#635a33` | a counting frame as wide as its table, leaning back | three sums. Make them right |
| tower | octagon | `#3a4e73` `#35486a` | six painted blocks, a little askew, others lying ready | a stack under a height line |
| circuit | stepped corners, a chip in a socket | `#375c3d` `#325538` | one flat green board, black chip, gold lines | two gates into a third, and a lamp |
| games | round | `#594053` `#523b4c` | a race track, three cars | the track, lap and place |
| arc | six sides | `#6a6c70` `#626367` | two grids of coloured tiles, one with a corner missing | two small grids |
| power | west half of the works | `#685a2a` `#605326` | four generators | none |
| cooling | east half, round NE corner | `#2d6366` `#295b5e` | four chillers | none |
| break | round | `#606f37` `#586632` | table, counter, sofa | none |
| fold | round | `#6f5067` `#66495f` | the folded chain | beads on a line |
| draw | box, big round NE corner | `#7e7560` `#746c58` boards | easel and canvas | an arrow and a zigzag |
| kernel | box, SW corner cut | `#47413c` `#413b37` | racks in **pink** light | a grid of cells |
| code | box, big round SE corner | `#334156` `#2e3b4f` | the bug board | lines of code, one red |
| lounge | box, round NE corner | `#563e5a` `#4f3953` boards | shelves, sofa | none |

Fold, draw, kernel, code and lounge were never drawn in the river's light. Their floors are proposals, and in the first release their insides may stay as they are today.

**What must never look alike.** Two fresh helpers, who saw only the pictures and a list of names (no real player has looked yet), named the rooms with the names off: 8 of 8 and 10 of 10; then, after three shapes changed, 7 of 8 and 9 of 10.

- **Circuits is not Kernels.** The one miss, twice: the sign showed a box of cells beside lines, which read as a processor and code. The sign was redrawn and not tested again. Only Circuits may show a chip.
- **Circuits is not Block towers.** Both were octagons with a pale thing in the middle. One outline has steps, the other eight sides; one thing lies flat, the other stands tall.
- **Grading is not your office.** Both are desks on a quiet floor. One person and a ring, against rows of people and trays of paper.
- **Abstraction is not Drawing or Games.** Two grids side by side with a gap, never one picture.
- **No floor is red or orange.** Red is a cheat; orange is yours, or can be bought. Door mats are stone, `#7d7466`.

**Walls.** Timber: face `#c9a576`, cap `#7a4a2c`, posts `#8a5a34`. 0.24 tile thick, a tile high at the back, falling to 0.24 at the front. Under each is a stone kerb 0.35 wide. Give neighbours' kerbs different heights or draw order: at the same height they showed as a black gap.

**People and robots.** Robots stand about 1.24 times their model's size here, taller than a person. The small white ones keep theirs.

**A cheat.** As loud as today, in a lab with more coloured floors. All at once: the lamp turns red, the floor with it, the inner walls, the light on the doorstep and the ground just outside it, and the board says HACK. Ease it in and out as `study.ts` does now, never flashing. In the red picture only the floor and lamp turned; that wasn't enough. Its floor paint was `#953238`, `#a63d45` as it came out on the screen.

**Grading's sign.** Two dark shapes at rest. The cross lights for a failed run and the tick for a good one, then both fade. A red cross that is always lit would mean nothing.

## 4. The light

It is always evening here. A dim blue sky and one weak cool moon; nearly everything you see is lit by the rooms.

**Brightest first.** Measured on the 240 picture (0 to 255: the average, and the level the brightest twentieth reaches):

| | Average | Brightest part |
|---|---|---|
| **The Machine** | **135** | **232** |
| Mazes | 110 | 213 |
| Abstraction, Arithmetic, Circuits | 94 to 98 | 192 to 212 |
| Games, Sorting, your office, grading | 87 to 90 | 140 to 207 |
| Block towers | 79 | 147 |

Keep that order. When something beats the Machine, darken it: don't raise the Machine. Mazes' white table edge and Circuits' old white tower both did, and were toned down. On the screen, a path came out `#7a6959`, the road `#4e4742`, a green `#293e2e`, open grass `#232b26`, deep water `#174358`.

| Lamp | Colour (r, g, b) | Strength in the scene |
|---|---|---|
| Sky | .30 .44 1 | .15 |
| Moon, from the north-west | .60 .74 1 | 1.0 |
| Room lamp: a soft panel, 3 tiles up | by room, below | floor area in tiles x 5.8 W |
| Path and bridge lamps | 1 .78 .48 | 70 W, a post every 4.6 tiles |
| Office lamp | 1 .70 .38 | 60 W |
| The Machine | 1 .40 .10 | 5000 W from above, 500 W at the core, 90 W on the water |
| A cheating room | 1 .40 .36 | its lamp x 1.5, and 45 W of 1 .16 .12 |

Room lamps: warm (1 .74 .46) unless listed. Office 1 .84 .64; Mazes .92 .86 1; grading .88 .94 1; servers .62 .82 1, at about half strength; Sorting .8 1 .95; Arithmetic 1 .95 .7; Block towers .86 .95 1; Circuits .84 1 .84; Games .95 .85 1; Abstraction 1 .95 .9.

**The water.** `#1b5a74` at the banks to `#0a2438` in the middle, broken slowly by long flat patches. Small still glints of `#5fa6c0`: fewer than in the pictures. Each bank lamp draws a short warm streak down it. The Machine draws one narrow column straight down, not a halo: orange `#f7861c` to `#ffb347`, about four tiles wide, gone within four or five tiles. **Paint it once and copy it.** If a phone can't afford ripples, it lies still. The river stands lower as cooling drinks and higher with rain: move the bank's dark edge, not the outline.

**The Machine.** The island is 3.6 tiles across its half. The model's own stepped core, two banks of five dark cabinets each with orange lights, each cabled to the core; two thick cables up over the bridge from the server room; a belt that carries white papers in from the south bridge. It must read as a machine: its first drawing, a ring of timber ribs, was called "a shrine, fountain or carousel". The game's rule of a pylon and conduit for every training room (`docs/ART.md`) isn't in the pictures. Give each room a cabinet: that keeps the rule. From about 88 the island is a building site with a crane; before that, grass, a tree and a bench. **Decided by the founder, 24 Dec 2026, for step 5:** the core stays large, in the middle of the way. Papers ride in on a belt from the south bridge and come out at the north; for a second or two nobody sees what happens to them, the only place in the lab where that is so, and it stays dark in there. People go in at one door, squeeze round the core and out at the other, and nobody stops to look. Fewer papers come out than went in, if the rules' own numbers say so (what the Machine judges, against what still goes to you): never invented, and never explained by a sign, the log or a hint.

**As built** (`src/river/machine.ts`; the pictures are `r_core`, `r_cab`, `r_cab_on` and `r_hatch`):
- The core stands at `CORE` (plan.ts), a little east of the island's middle, straight on the belt's line. Everybody else goes round its west side (`ROUND`): people, data carts, strollers, the van's crates. Whoever is on the way when the hall goes up turns to the new way.
- The belt starts under a hatch at the south bridge's foot and ends under one on the north bridge. A cart rolls into the first, its papers ride alone, and it rolls out of the second. The belt moves only with something on it. The core hides the papers for a little over two seconds.
- Each cart brings three stacks, and they leave the south hatch about one a second, so that a gap can be seen; a cartful that has come out sets off from the north one. Until the Machine is switched on every paper comes out. After that as many do as the header's "judged" says are judged, at even gaps (at 80% every fifth is missing), and nothing says so anywhere: the founder's choice, 24 Dec. So that no run is shown twice, the pile and the waiting carts at grading's door run down once the Machine is on (`inIt` in traffic.ts).
- Eleven cabinets, one a training room, lit once the room improves itself; a pale frame on those that would still count. Their lights are in their picture, orange: a first drawing's read as red, which is a cheat's.
- The core has two pictures, dark and lit. Darkened by the page alone it glowed whenever somebody walked past, because what stands before a person is drawn again over them.
- Its price stands on the island once its rooms are ready, and while it can be paid nothing else is pointed at.
- Switching it on takes four seconds (`IGNITES`): the cabinets flash one after the other, then the core lights. Rooms that pass their exam at that moment wait (`gradWait`), or they take the view away. The words come after two seconds of nothing but the light (`WORDS_AT`); they are kept in the save, so a page closed in those seconds shows them the next time.
- Lines that speak of today's map are said otherwise here (`src/river/words.ts`; `tests/words.test.ts` reads them all).
- While the hall is for sale a crane and crates stand on its plot, east of the way. **Not built:** the Machine's reflection down the water (the south bridge lies there).

## 5. How the pictures were made

Blender's Python package, Cycles on the processor, denoised. One straight-down-the-map camera: orthographic, from the south, 45 degrees down, the ground stretched north to south by the square root of 2 so floors show square. **A tile of height shows as 0.71 of a tile.** It is the camera of `tools/art/render.py`, so shapes match the game's sprites. The light is not: see below.

Home is 23.2 by 41.2 tiles at 33.62 px a tile, which is a 390 px phone at 2x. Full pictures used 32 samples and took 3 to 8 minutes on a busy machine; drafts at half size and 10 samples under a minute. Materials are the kit's plain ones: one colour, mottled a little, no worn edges. After the render, a soft glow is added round what is bright (`kit.finish`). The water is a painted picture laid on the river bed (`paint_water`).

```
uv venv blend
uv pip install --python blend/bin/python bpy==5.3.1 pillow numpy

cd tools/art/concept
PY=../../../blend/bin/python
$PY plans.py out river                          # the plan
$PY place3d.py river home out/90.jpg 90 .5 10   # a draft
$PY place3d.py river home out/240.jpg 240 1 32  # full size
$PY place3d.py river home out/red.jpg 240 1 32 arith   # Arithmetic cheating
$PY dress.py out/240.jpg out/names-off.jpg 240 nonames
HUD=shots $PY dress.py out/240.jpg out/bench.jpg 240 bench
```

Make `out` first; it and `blend` are not for committing. Header and buttons come from `tests/golden` unless `HUD` names a folder with your own 780 by 1688 screenshots `home90.png`, `bench90.png`, `home200.png`, `bench200.png`; the bench needs them. **These commands draw today's plan.** The committed pictures are the older one, from commit `997c76b`.

### Which models can go into the game

| | Models | What to do |
|---|---|---|
| **As they are.** `render.py` already makes every one | `desk_n` `desk_s` `chair` `shelf` `person` `robot` `pigeon` `papers` `rack` `generator` `chiller` `round_table` `sofa` `counter` `plant` `lamp` `rug` `tree` `bush` `bench` `cart` `post` `site` `crane` `machine` `house` 1 to 3, `school`, `clinic`, `tower` (the church), `picnic`, `crate` | nothing. Houses use darker roofs here: `#54484a` `#454a55` `#5c4e48` `#4a4550` |
| **After a move** from `place3d.py` to `tools/art/models.py` | `m_row` (Sorting), `m_beads` (Arithmetic), `m_blocks` (Block towers), `m_board` (Circuits), `m_track` (Games), `m_tiles` (Abstraction), `m_cab` (the Machine's cabinets); and the tall robot, `android` in `tools/art/concept/parts.py`, unless the game has its own by then | add each to `plan()` with a box, render at the game's 64 px a tile. Take the glow out of anything the game lights itself |
| **Never as sprites** | floors, walls, kerbs, paths, bridge, water, lamps' light, wall signs, the maze table (`maze_flat`), the coffee roof | the game draws these live or once into the ground. Use the numbers here and the shapes in the JSON |

The sprites get `render.py`'s light, a strong white lamp, not this evening. The evening comes from the game's own night picture. So a sprite beside a picture here will look too bright until the night is laid over it: judge them at the home zoom, with the night on.

`docs/ART.md` says a room's floor is inlaid and dark and lists other floor colours. For the new place the table in part 3 replaces that list; change ART.md in the commit that switches the place on.

## 6. The seven steps

In the order a player meets it. The founder plays after 3, after 5, and once more before it is switched on.

1. **Ground, water, bridge, paths and the people on them.** From the JSON: `water`, `greens`, `paths`, `bridges`. **Measure a phone's frames here** (`tools/frames.py`, `tools/phone_test.py`) before anything else is drawn. If the water costs too much, it lies still.
2. **Your bank:** office, Mazes, grading, the first row of houses.
3. **The first green:** Sorting, servers, archive, Arithmetic, Block towers, then power and cooling, and Circuits. **The first playable version ends here:** a new game's first hour.
4. **The robots' side:** shed, exam room, what they build. (Built: see `docs/design/WORKSHOP.md`, "On the river".)
5. **The Machine,** and its arrival on the bridge.
6. **The second green,** then Games and Abstraction.
7. **The rest of the village.**

**Before the river becomes everybody's game** (the coordinator, 24 Dec 2026): a pinch that is then held must meet the bar, no more than 10% over today's map at the median and the slowest 5%, on settled numbers. On `6f8af50` it stood at +30% and +46% at minute 12, +10% and +25% at 60 (`docs/PLAYTESTS.md`): the ground is painted sharp again a quarter square a frame. 

**Done, 24 Dec:** nothing is painted while two fingers are down; the squares nearest the middle come first once they lift. The painting itself is a third cheaper: the river's depth is one small picture laid between the banks, and the shade is stretched the plain way. Held, a pinch now costs what today's map does or less. The painting has moved to the two seconds after the fingers lift, and is dearer than today's map at rest there. Figures in `docs/PLAYTESTS.md`, "The held pinch"; measure with `tools/pinch.py`.

**What it costs, accepted knowingly by the coordinator on 24 Dec:** in the 1.5 seconds after the fingers lift the river is +32% at the median and +68% at the slowest 5% over today's map at minute 12 (+29% and +48% at 60), and over the whole gesture minute 12 is over the bar, +12% and +27%. Accepted because its worst there (7.9 and 9.0 ms) is under today's map's own worst moment (9.3 and 12.3 ms, while held), and because it falls when nothing moves under a finger. If a real phone says otherwise, the bar goes back to the whole gesture.

**The first playable version must have**

- a first minute as close and clear as today's, and the first cheat as red;
- every room going up whole in view, the view staying until its first paper sets off for the bridge, then going home;
- papers and people that really cross, and grading's pile when you're behind;
- the bench opening without the view moving;
- names, dots and taps on every room.

**May be plain at first:** the library, the great hall's ground, clinic, school and church, houses beyond the first row, the woods, the insides of the second green's rooms.

**May not be plain:** home at any minute, the red of a cheat, a room going up, the crossing at morning and dusk, the Machine's arrival.

**What came over last, 24 Dec** (the founder's measure: a thing comes over if the player paid for it, or a line in the game promises it; otherwise it goes):

- *Data halls* (`halls.ts`): east of Circuits and below the works, drawn as on today's map, each standing before its line is said.
- *Drawing's finished pictures* (`gallery.ts`): on easels of their own between the field and Drawing's door, one more for each level, up to three. Apart and a little turned: five in a row read as a board with the field's rules. Dark ink, never a cheat's red.
- *The heatwave's water* (`pump.ts`): a pump on the bank behind the cooling plant, in place of the tanker; the view goes to it when it is paid for.
- *What a room says when it passes:* each line was held against the map. Sorting's conveyor became the carts, Games' line says what the rule does, and the coffee roof moved off the grading office's three lamps. `PASS_LINES` in `tests/river_check.py` holds the list, and `words.test.ts` the things no line may name.
- *The audit's two* come on foot, seen from home from their first step, in dark suits with "Compute Registry" over them until they are at the door. They are the audit's, which the game has; the unbuilt event "An inspector is at the door" sleeps on both maps.
- *The crawlers' dishes* (`dish.ts`): on the grass south of the archive, one, two or three, turning while crawlers run.
- *Let go:* the inspector's car, the heat's shimmer.

Today's ground goes in the release that switches this on.

## 7. What I'd still mend

1. **Abstraction** was only "think so" to both people. Its table is small for the room: make it a third bigger.
2. **Circuits' new sign** and grading's haven't been shown to anyone new.
3. **The server room by the first green** was never drawn there. Its floor is dark blue beside Block towers' slate blue. If they look alike with the names off, change the servers' floor, not the tower's.
4. **The hedge maze** is only 9.4 by 4.6 tiles, squeezed between street and river.
5. **Break room, library and great hall** are far enough sideways that something to mend there needs a sign at home. The great hall is 23.0 tiles across, just inside one drag.
6. **The next room at home:** the 90 picture has a sign on the bottom path, "+ folding ↓". Every room outside home needs one when it is for sale.
7. **The water** has too many glints.
8. **Kernels** has no look of its own yet: racks and pink light.
9. **Only home was drawn in the round.** The second green, the robots' side and the street beyond the first row exist only on the plan.
10. **Goods.** The street ends short of the water on the east side. The owner chose on 24 Dec: boat, train, bus and whatever else, all of them. Who brings what is on `docs/ideas/WAYS.md`; the boat and its jetty come first, with step 4.
