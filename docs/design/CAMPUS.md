# The campus and the town: review, and two plans

The owner, 23 Dec 2026, with a phone screenshot of the path beside your office: "make the campus and town look good as a whole. currently it's a bit disjointed, paths look weird, areas don't look right. the whole thing needs a full review and then a design".

This page is the review and two quick plans to choose between. Nothing here is built. After the choice comes the design picture (the whole place at 240, the same at 12 and 90, the owner's close-up, the home view), and only then the build.

**Status:** plan A is chosen (below, "The choice made"). A prototype on the branch `campus-design` paints it through the game's own drawing code; it is for pictures, not for landing.

## What was looked at

Build `28f52d2`, the 3D look, seed 1. Minutes 1, 12, 60, 160 and 240, by day and at night, from three distances: the whole grounds (18 px a tile, wider than the phone shows), the home view at 390×844, and fourteen close views (22 to 44 px a tile) of every area. The stills and the two scripts that drew the plans are in the session's scratch folder; the small pictures here are cut from them.

Not looked at: the old flat look, rain and heat, the building and graduation shows, a real phone, frame times, the sheets, minute 90 (the plans below are drawn at 90, the review was not), and the showpiece page's own town (its code was read, not its picture).

## What is good and must stay

- **The rooms.** Every one is known at a glance and is the brightest thing near it. Nothing in this review touches a room.
- **Night.** The lab lit from inside against a dark ground is the game's best picture. The Machine is the brightest thing on the map and should stay so.
- **The home column:** three rooms across, the first house, the hall and the block one under another.
- **Life with a cause:** people at the pond at lunch, carts on the paths, steam off the cooling towers, the freight at the dock.
- **The things themselves:** the trees, the pond, the coffee cart, the lamp posts, the cooling towers and the water tower are good models. They are badly placed, not badly made.
- **The stone's colour.** Warm, dark, quieter than any floor. Its pattern and its outline are the fault, not its tone.
- **Buildings that step in and out.** The first house reads as a house because its rooms are different sizes.

## The faults, by how much they hurt the whole

![The whole grounds at 240 minutes](img/review-whole-240.jpg)

*The whole grounds at 240. Numbers are used below as "W1" to "W16".*

![Minute 1 and minute 12](img/review-whole-1-12.jpg)

*Minute 1 (left) and 12 (right): "M1" to "M7" on each.*

![Paths, close](img/review-paths.jpg)

![Areas, close](img/review-areas.jpg)

*Close views A to L; "A1" is mark 1 in view A.*

![The home view at 1, 12, 60, 160, 240 and 240 at night](img/review-home.jpg)

*The home view on the phone at 1, 12, 60 (top) and 160, 240, 240 at night (bottom).*

### 1. The site has no structure

There is no line you arrive on, nothing you see first, and nothing that the buildings share. They were set down and the paths threaded between them afterwards.

- You arrive beside the office's side wall and walk along it (A2). The gate has no gate: a sign a tile long, a mast and a pylon (D2, W1).
- The first buildings a visitor passes are the chillers and the generators, which stand beside the gate (W6, G3).
- The Machine hall, the heart, is pressed against the grading office's front wall and entered through its own back wall, out of sight (E2, W3). Nothing leads to it or faces it.
- The road gate is at tile −1, the lane to the dock at 5.5, the way kept for the station at 20. Three north-to-south lines, none of them carried through.
- From far off, the lab is a dense column in a lawn three times its width, with six boxes standing round it at different distances (W5, W6, W7, W8, W16). That is the "disjointed".

### 2. The paths

One kind of path does every job, and it has no geometry.

- **One width, 1.4 tiles,** for the main way in, the track to the lounge and the lane round the Machine. Nothing says which way is the main one.
- **They wobble for no reason.** Each is a smooth line through hand-set points, so it bends where nothing is in the way (A2, G1, D1, the west side in W2).
- **They graze walls instead of meeting doors.** The entrance runs a tile off the office wall and slides into the corner of the dark slab (A3). Under the Machine hall the path is squeezed between two buildings like a gutter (F2).
- **They start and end nowhere.** At minute 12 a path begins with a round end on the grass south of the house (C1), the entrance stops in a round stub a tile short of the road (A1), and the west path kinks out to the door of a wing that is 150 minutes away (B1, M2 at 12).
- **Where two meet there is no junction,** only two sausages overlapping (E1).
- **The pattern reads as planks or sleepers,** laid across at even steps. Next to a railway that is the wrong signal.
- **The lane to the dock is another kind of path altogether:** dead straight, planked, starting at the back wall of the block (K1).
- **Lamps stand off the paths,** out on the lawn (B2), so they do not show where the ways are.

### 3. Buildings have no ground of their own

- Each stands on a slab darker than the grass, with a dark glow round it. Darker than the ground reads as *below* the ground: a pit, not a plinth.
- Where a hallway is longer than the rooms that stand on it, the bare slab is a black hole: south of the west wing (H1), south of Games (J1), under Arithmetic at 12 and under the block at 60 (M6 at minute 12).
- A door cannot be seen from outside. There is no step, no porch, no paving in front, no lamp. So a path has nothing to arrive at.
- The lounge is entered through its tall back wall by a stub of path (I1).

### 4. The world ends in a cut

- A thin dark frame runs round the grounds and the trees stop on it in a straight line (L1, W11). Outside it the same lawn goes on, empty.
- The road and the railway run past the frame and stop (L2).
- South of the railway there are two tiles of lawn and then the edge. The town is missing, and so is any reason for the station.

### 5. Services run across the front

- A row of pylons and two dashed lines (power, orange; water, blue) run the whole length of the main walk, in front of your office, the grading office and the Machine, the busiest strip on the map (F1, F3, W2).
- The water line draws a dashed rectangle on the lawn south of the plant (G2), and a thin teal line (fibre) draws another, 40 tiles long, across the east lawn and the green (I4, K3, W13).
- Solar panels and the dishes are flat symbols lying on the grass among solid things (I2, I3, W14).

### 6. The green is what was left over

- It is the gap between the Machine hall, the server room and the block. It has no edge of its own.
- A path crosses it on a slant, and the bench, the cart, the pond and the court are strung along that path (E3, E4). The court is flat white lines.
- The Machine hall turns its side to it. Nobody sitting on the green looks at the Machine.

### 7. Trees and lamps are sprinkled

- Trees fall evenly over the whole map, like noise (W12). None forms a row, a wood, a clearing or a frame, and none marks an edge or a way. Some stand against walls.
- At night at minute 1, seven lamps light empty grass (night picture, left). Light that says nothing breaks the game's own rule: nothing lit that is not on.
- The road is lit for four posts and dark for the rest.

![Night at minute 1 and at 240](img/review-night.jpg)

### 8. It does not grow well

- **Minute 1:** a pond and a bench 12 tiles from the only building (M3), lamps in a field, a loading dock on a railway with no way to it (M5), a car park for thirty with three cars (M6), a frame round nothing.
- **Minute 12:** the building site of the Machine hall, and paths that curl round things that are not there (M2, M3, M4).
- The grounds are the same mown lawn from the first minute to the last. A hut in a field and a finished campus have the same grass.

### 9. The outlying areas

- **The plant** (W6) faces nothing, and its path wriggles to it.
- **The west wing** (W5) is on the main path only by its corner, under a pylon (H2).
- **Games, the archive, the lounge** (W7, W8) are three boxes on three stubs. The archive and the lounge face each other by accident and make nothing of it.
- **The evals office** (W16) is reached by an S-bend over a crossing that does not line up with it (D1).
- **The car park** (W15) is a strip of bays hard against the back walls of Mazes and Sorting, with no way in for a car.

### 10. The south grounds and the railway

- The halls, the substation and the yard are good singly (K4). They are tied to the lab by one plank lane and a pylon line, and stand on their own kind of paving.
- The plot kept for the third hall is a striped box with a dashed edge (K2).
- The railway is two lines from edge to edge with a dock in the middle. No station, no crossing, nothing on the far side.

### A second list

The coordinator made a list separately. Both lists have: the paths' single width, stub ends, planks, kinks and walls grazed; buildings with no ground and the hallway slab as a hole; the trees cut off on a straight line and the road that ends; the masts and lines in front of the lab; the wing and the plant adrift and the trees evenly sprinkled; the green as a leftover; no town. Only in this one: there is no line of arrival at all (fault 1), the plant at the gate, the Machine's hidden door, the growth states at minutes 1 and 12, the lamps that light nothing, the fibre's rectangle, the lounge's back door, the car park, and the dock lane as a second kind of path.

## What both plans share

Whichever is chosen, these hold. They answer faults 2, 3, 5, 7 and 8 and cost the same either way.

- **Ground in three kinds, by rule.** *Wild meadow* where nothing is built: darker, unmown, with the trees. *Mown lawn* only round what stands, growing as the lab does. *Stone* only where people walk or wait. At minute 1 the site is a hut in a meadow, not a lawn waiting for buildings.
- **A building stands on stone, not in a hole.** An apron of the paths' stone half a tile wide, lighter than the grass, with a kerb. It widens to a forecourt at each outside door: a step, a mat, a lamp. A hallway's floor is only as long as the rooms that stand on it.
- **Paths in five kinds:** the road (asphalt, for cars), the main walk (2.2 tiles, stone with a kerb each side, lamps and trees), side paths (1.2 tiles, the same stone, no kerb), a service way (1.5 tiles, asphalt, for vans and freight), and a worn track (bare earth, where people cut across grass). No planks. Every path runs from a door or a junction to another, and is laid when both ends exist. A junction is a small square, wider than either path.
- **Trees by rule:** rows along the main walk, a wood at every edge of the world so the picture ends in dark trees and never in a line, a few single trees on the green. None against a wall.
- **Lamps only on paths and at doors.** At night they trace the structure.
- **Services out of sight of the front.** No pylon or dashed line passes your office or the Machine.
- **The fixed things stay fixed:** the home column and its rooms, the green unbuilt, one network that everything walks.

## Plan A: the long walk

![Plan A at 240](img/plan-a.jpg)

**The idea.** The lab is strung on one straight walk from the road to the railway and over it into the town. It grows down that walk: your office at the top, the Machine in the middle, the station and the town at the foot.

**The structure.**
- The walk runs down the west flank of the home column, where the entrance path is today: the path in the owner's screenshot becomes the main walk. The first house's front door, the block's front door and the west wing's door all open on it.
- North, across the road, the exam building stands on the walk's line and closes the view. South, the walk crosses the square in front of the station, goes over the line on a footbridge and becomes the town's high street, which ends at the town square and its clock tower.
- Three cross walks at the gaps between the rows: along the foot of the first house past the Machine's door to the green; under the hall along the green's south edge; and south of the block. A second, lesser walk down the east side closes the ladder and takes the archive and the lounge as a small court on the green's line.
- The green gets edges (three walks and the Machine hall) and a paved terrace in front of the Machine, so that people on the green face it.
- The road wraps the site: it turns south at the west edge and runs to a level crossing and the town. Cars come from the town to a car park beside the gate. Woods close the east side.

**What moves, and why.**
- *The plant* (power room, cooling plant) goes from beside the gate to a works quarter in the south-west, with the substation and the cooling yard. The lines between them are then five tiles long, and nothing crosses the front. The pylons leave the picture westward.
- *The station* moves from tile 20 to the foot of the walk. *The data halls* stand east of the walk, on a service road that runs from the town road to the factory.
- *The west wing* moves 0.9 tiles west, so its door meets the walk's kerb. *The exam building* moves 6.5 tiles west, onto the walk's line. *The car park* moves west of the gate, off the back walls of Mazes and Sorting. *The glasshouse's ground* moves beside the gate, where the plant was; until it is built it is an orchard.
- Kept, and still kept: the factory and its goods yard on the freight line (reached by the east walk), the hedge maze (facing the block's front door across the walk), the glasshouse, the third hall, the red team, interpretability, Translation, Lab science.

**The town.** South of the railway, as decided, centred on the walk. A halt and two or three cottages from minute 1; a street along the line by minute 12; the station, its square and the high street by 90; three streets, a clinic, a school and the square by 240. A window that is dark is somebody let go.

**How it grows.**

(The sketch of how plan A grows gave way to the real sheet under "The design" below.)

At minute 1 the whole walk is already there as a worn track across the meadow, from the road past the hut to the halt: it is the way the first hire comes. It is paved from the top down as the lab reaches each stretch, then lit, then planted.

**Night.** One line of lamps from the road to the town square, the lab's rooms along it, the Machine half-way, the town's windows at the foot.

**What it costs.**
- *Speed:* nothing at the home view (the same pictures, drawn once). On the whole-campus view about 3 to 5% more, for the town's people and vehicles; shorter power lines give a little back. The world is 22 tiles deeper, so the ground's pictures need about 30% more memory when the whole of it is on screen: to be measured on the phone before building.
- *Page size:* the houses, shop, school, clinic, tower, fountain, cars and train are already in the page. New: a station, a footbridge, gate piers, a hedge, a bus and its shelter, a crossing gate, a planter. About +25 to 30 KB: 741 to about 770 of 800.
- *Work:* large. Five things change place (plant, station, halls, wing, exam building), so `rooms.json`, `walks.ts`, `campus.ts`, `trains.ts` and the kept ground all change, with the checks that guard them and every golden screen outside the home view.
- *Rules that change:* "paths curve" becomes "the main walks are straight; small paths may bend". The station's way no longer runs to the block's east door.
- *The risk:* the town is far from where the player lives, a screen and a half below the home view. It needs the edge badge, and the view should go there when somebody leaves.

## Plan B: the park between the village and the line

![Plan B at 240](img/plan-b.jpg)

**The idea.** The lab is a house in a park. People come in from a village on the road to the north; machines go out by the railway to the south. One curving drive hangs from the road and loops round the lab, and everything outside it stands in its own clearing in the woods.

**The structure.**
- The road is the village's high street. Its houses face the lab, so their windows face the player. The exam building and the square with the clock tower stand among them.
- Two gates: the west one, today's, for people; an east one that opens when the east house is built. The drive runs down the west side, round the foot of the block and up the east side.
- Inside the drive: the home column and the green, mown, with single trees. Outside it: woods, with a clearing for the plant, the west wing, the archive and lounge, Games, and the south grounds. Each is reached by one short spur.
- South of the drive a lane runs to the dock and a path to a halt on the line. The railway is the works' edge: freight in, robots out, a wooded bank behind.
- The power line leaves the plant westward and runs down a ride cut through the west wood to the substation.

**What moves, and why.**
- *The town* goes from south of the railway to north of the road. *The exam building* joins its street. *The car park* moves west of the gate. *The power line* moves to the west wood. *The west wing* moves half a tile.
- Everything else stays where it is, the plant included: a small wood screens it from the gate.

**The town.** Three cottages across the road from minute 1; a row and the square by 12; a second street by 90; three streets, clinic and school by 240. It is a short pull down from the home view, so the player sees it often, and somebody who leaves walks up the drive and across the road.

**How it grows.**

(The sketch of how plan B grows was taken out to make room; plan B was not chosen.)

At minute 1 the hut has a curved track to a road with three cottages on it. The drive is laid a side at a time and closes when the block and the works stand.

**Night.** The village's windows in a band across the top, the lab below it, the cold light of the halls at the foot. Lamps follow the drive as a loop.

**What it costs.**
- *Speed:* nothing at the home view while the village is off the screen. With it on screen (a short drag up, so often) about 2 to 4% for its people and cars. The world is 17 tiles deeper, about 24% more ground.
- *Page size:* new are gate piers, a hedge, a bus and its shelter, a shelter for the halt. About +18 to 22 KB: 741 to about 762 of 800.
- *Work:* medium. Few plots move. `walks.ts` and the ground's painting change, as in A.
- *Decisions that change:* the town was to light up beyond the railway, with the station as its front door, and somebody let go was to carry a box to the station. Here they walk to the road, and the station is a halt for the works. Board items 10 and 12 and the town's page in `docs/ideas/ROBOTS.md` would be rewritten.
- *The risk:* a loop is a weaker figure than a line once you are close: on the phone you see one side of it. And the home view hangs from its top row, with the header over it, so a rule is needed for how the village is reached.

## The choice

| | A, the long walk | B, the park |
|---|---|---|
| Reads as one place from far off | strongly: one line | well: a loop and a band |
| Mends the owner's screenshot | the path becomes the main walk | the path becomes the drive |
| Minute 1 | hut, track, halt, cottages far south | hut, track, cottages across the road |
| Town from the home view | a screen and a half down | a short pull up |
| Keeps what is decided | yes | no: town, station and the leaving scene change |
| Plots that move | many | few |
| Page, of 800 KB | about 770 | about 762 |

**The designer's choice is A.** It is one idea that a player can say back, it gives the lab the direction the game already has (it starts at your office and ends past the Machine), and it makes a walk for the scene where somebody leaves: from the first house to the station is about twenty seconds on foot, the length the founder asked that scene to be. It keeps every decision already made about the town.

B's best thought can be had in A at little cost: the road in the north should not be bare. The exam building, the bus shelter and a cottage or two stand on it from early on, so the top of the home view has neighbours.

The two halves are separable. The path form (a line or a loop) and the town's place (south or north) can be chosen apart.

## Next

On a choice: the design picture, made from the game's own renders in its own light. The whole place at 240, at 12 and at 90, the owner's close-up, and the home view on the phone, by day and at night. Then the remaining questions in full: widths and joints of each path, the ground round each building, each area's character, what is tapped in the town.

## The choice made (23 Dec 2026)

The founder and the coordinator chose **A, the long walk**, with neighbours on the north road from B (the exam building, a bus shelter, a cottage or two). The plant moves to the south-west. The owner, on seeing the plans: "maybe it's part of a larger city/town?"

Rules that came with the choice:

- **The walk is seen from the home view.** It lies hard against the first house: its east kerb is the house's west wall, it is 1.4 tiles wide, and its middle is at tile -1.2. The home view moves left to take it in. With the walls of the server room whole on the right, that needs 24.4 tiles across: **16.0 px a tile instead of 16.8**, the floor that was set. At 16.3 the walk fits with no verge, its kerb on the screen's edge; at 16.0 there is half a tile of verge, where the walk's trees show. The prototype is at 16.0.
- **Only the walk is straight.** The town's street bends once it is over the railway and its square sits to one side. The east walk is a small path wandering under trees. The green has soft edges, paths that bend round it and none across it, and the Machine's terrace faces it. Woods come close on both sides and stand in every gap not yet built.
- **The town is the near edge of a bigger place.** Its streets and roofs carry on past the south edge, taller and closer the further they go, and end in dark roofs with lit windows, not in a wood. About twenty houses with character stand in the near streets; six windows belong to people the player knows, three of them from minute 1, one Ines's. The city behind is a few roof shapes repeated by rule in the ground's picture, with nothing moving but lights. It grows towards the lab: far lights and three houses by the track at minute 1, up to the railway by 240. Fields and woods stay on the other three sides.
- **Day as well as night.** Chimney smoke means lived in; closed shutters mean gone.
- **Growth.** The track is older than the lab: worn earth from the road to the railway at minute 1, paved from the top as the lab reaches each stretch.
- **How the town comes to the player** (designed for, not built): staff come up the walk in the morning and go down it in the evening, past the office; behind the start card the view drifts from the town's windows up the track to the office; a tap on Ines, Otto or Bisi offers to show where they live.
- **People take the walk** (the founder, on the design picture: "The grandest path is the emptiest"). Everyone who arrives, goes home or crosses to the town uses the walk; carts and robots keep to the east path wherever a route exists. The bar: at the home view, at most about ten seconds without a person on the walk while staff are at work, each going somewhere for a reason. At minute 1, right after the first hire, Ines comes up the track. At dusk they go down in ones and twos.
- **A dark window in the town means somebody gone.** In the near town every house where somebody lives is lit in the evening, and is dark only when a person has left; by day the same house has no smoke and closed shutters. The city behind may twinkle and never means anything.
- **The six windows** are Ines, Otto, Bisi, Priya (the data archive), Wen (Code repair) and Halim (the builder, who put up every room).

## The design (23 Dec 2026)

One picture of the place, made by the game's own drawing code on the prototype branch `campus-design-2`, and how it grows.

![The whole place at 240, evening](img/design-240-evening.jpg)

![Minute 1 (evening), 12, 90 and 240 by day, 240 in the evening](img/design-grows.jpg)

The founder, on seeing it: "It's one place now. The bend after the footbridge is just right: we end and they begin."

**What is where** (tiles; the first house's north-west corner is 0, 0).

- *The north road* (y -3.6). The exam building stands on the walk's line across the road. West of the gate are the car park, the bus shelter (line 12, once the town has five houses) and a fingerpost; a cottage stands each side on the far verge. An old orchard fills the ground where the plant used to be.
- *The walk* (x -1.9 to -0.5) runs straight from the road to the station's square at y 52, a worn track at minute 1, paved from the top. Lamps stand on it every four tiles and carry on over the footbridge and along the high street to the town's square: one string of lights from the gate to the square.
- *The lab* is as before; the west wing keeps its place and the woods close round it.
- *The works* (south-west, one quarter west of the walk; as built in step 3): the works' path leaves the walk at y 42.2 and runs west along the doors of the power room (x -12.6) and the cooling plant (x -20.4), both at y 36.7 to 41.7. (A fab stood west of them until 24 Dec 2026; what a pass gives is shown in the room now.) South of the path stand the three data halls in a staggered row (the first nearest the walk, at x -8.9), a lane between the first two down to the freight dock on the railway (x -12.9 to -2.9), the substation under the first hall and the cooling yard under the other two. The tanker comes in from the west along the yard's north side. Mains run underground: a lid with an orange or a blue marker shows where one comes up.
- *The bell tower's ground* (the founder, 24 Dec 2026; robots build it): west of the walk below the Machine, x -4.2 to -1.9, y 27.5 to 30.5 (`RESERVED.bellTower` in `src/data/rooms.ts`, so the layout check keeps every plot off it). A tall model rises northwards in this look, so here it clears the west wing's door path (which ends at y 24.1) and Arithmetic's doorstep at y 31. The home view's west edge is x -2.33, so home shows only the tower's east 0.4 tile; no ground beside the walk is free inside the home view. One tree of the walk's row (y 28.4) is felled for it. Until it is built the ground is meadow, never a box.
- *The great hall's ground* (the founder's plan, docs/founder/PLAN.md): east of the walk at x 0.4 to 12.4, y 42.6 to 50.6 (`RESERVED.greatHall`), below the training block, between the factory and the station. It is kept for the hall where robots wake, late in the game: about 8 by 12 tiles, its door to the south and a side door to the walk. Until the hall stands the ground is lawn and trees, never a box or a dashed plot.
- *The station*: a square (x -3.4 to 7.4, y 52.3 to 57.2) with the station hall on it, a platform, and the footbridge on the walk's line. The freight dock is further east (x 17.5) and dimmer. Before the town has twelve houses there is only a halt: a short platform at the end of the track.
- *The railway* is at y 58.5 and 59.5, two tiles further south than it was. The town road crosses it on the level at x -23.4.
- *The town* (y 61 to 73): the street along the line, the high street that bends south-east from the bridge's foot, the square off to the east with the clock tower and the fountain, a back lane, a lane that ends at a gate. Twenty-three houses from ten pictures (five of them the same houses turned gable-end to the street), a shop, a clinic, a school; hedges and garden trees between them.
- *The city* (south of y 74, and up the west side to y 64 so that the town road runs into it): terraces that share walls along their streets with yards behind, taller blocks further south, cross streets that do not line up, a church in its yard, a water tower. It is drawn by rule into the ground's picture and gets darker in colour going south. At night some of its windows and a point for each street lamp are laid over the dark. East of it the woods stay.
- *The edges*: before each side of the picture the ground, the road and the railway go over into plain meadow, which goes on for ever (one flat colour, `edgeDay` and `edgeNight`); nothing is drawn cut in half. Until 24 Dec 2026 they went down into the dark, and from afar the lab lay in a black frame.

**How it grows.** The town's size is read from the staff on the books (three houses by the track on the first day, one more for every few hires, more slowly as it fills), so nothing is saved. Five houses bring the street along the line and the bus shelter, twelve the station with its square and bridge, fourteen the town's square, seventeen the back lanes, nineteen the city's arm up the west side. The city's edge starts at the very bottom, with fields between, and reaches the town's back gardens when the town is whole.

**What is real in the pictures.** Every picture is the built page, shot through a browser from a save at that minute. The walk, the stone floor, the terrace, the lamps, the works' move, the station, the town, the city, the edges and the growth are code on the branch (`src/ui/site.ts`, `gardens.ts`, `walks.ts`, `campus.ts`, `plant.ts`, `trains.ts`, `shell.ts`, `src/study/study.ts`, `content/rooms.json`). The houses, the station, the shelter, the fingerpost and the footbridge are rendered models (`tools/art/models.py`) in the atlas at half size.

**Stopgaps.**

- The people on the walk in the stills are staff sent in from the gate by a test hook; the game does not yet send anybody down to the town or up from it.
- The church is drawn by canvas, not rendered. Shutters for a house whose people have left are designed and not drawn: nobody has left in any picture.
- Smoke is painted into the ground's picture and does not drift.
- The tanker still drives to the cooling yard's old place, the bus stops a few tiles from the new shelter, and the graduation's lines still start from the old pylon line.
- Tapping a known window does nothing yet.
- The prototype does not pass `python3 test.py`: plots moved, so the golden screens, the layout checks and the saves' fixtures are all stale.

**Not measured.** The world is 71.5 by 110 tiles (it was 65.5 by 72), so the ground's picture is about two thirds larger and the night's map a third. The city adds about fifteen hundred window rectangles in two fills to a night frame when it is in view. Before building: `tools/frames.py` old against new at the home view and the whole view, by day and with `--night`, with `--move pan,zoom`; the memory of the ground's and the night's pictures; `tools/phone_test.py` on the phone. The page is 760 KB gzipped against a limit of 800 (it was 741 before the new pictures).

## The build, in steps

Each step is small enough to release by itself and leaves the game whole. The order puts first what makes the live game look better soonest. Every step ends with `python3 test.py`, golden screens refreshed on purpose and looked at, and `tools/frames.py` before and after at the home view; no frame more than 10% dearer.

1. **The walk, its ground, and people on it.** The walk at x -1.2 joined to the path network; ground in three kinds; one stone floor (aprons, hall floors, doorsteps, the Machine's terrace); side paths without sleepers; lamps at doors, on the walk and round the green; the home view at 16.0 px a tile; the kerb's cart pile. Staff arrive and leave by the walk, carts and robots prefer the east path, and Ines comes up the track after the first hire.
   - Touches: `src/ui/walks.ts`, `gardens.ts`, `shell.ts`, `layout.ts`, `people.ts`, `traffic.ts`, `src/study/study.ts`.
   - Keeps: every room's plot and door; save format; no layout jump when a room is built.
   - Guards: a new check that at the home view no ten seconds pass without a person on the walk while staff are at work (stepped clock, seeds 1 to 3); a check that no cart route uses the walk where an east route exists; golden home views at 1, 12 and 240, day and night.
2. **Service lines off the front.** In the 3D look, mains underground: no pylons, dashed lines or fibre rectangle in front of the lab. Nothing moves yet.
   - Touches: `campus.ts`, `fibre.ts`, `world.ts`. Guards: golden whole view at 240; the south spy's line list empty outside the works.
3. **The plant goes south-west; the halls go west of the walk into the works; the exam building onto the walk's line.** (The works are built, 24 Dec 2026: see below. The service road, the orchard and the car park are not.) The halls' old ground east of the walk is kept for the great hall and stays lawn and trees. Plots in `content/rooms.json`, the halls, substation and yard in `campus.ts` and `plant.ts`, the service road, the orchard, the car park west of the gate. The tanker, the bus and the graduation's lines are re-aimed here.
   - Keeps: what each room does and costs; `python3 test.py --sims` unchanged (looks only).
   - Guards: the layout checks (no plot overlaps a path, a kept plot or another plot); golden whole views at 90 and 240. Saves are untouched (plots are not saved).
4. **The world grows south: the railway, the halt, the station.** The railway two tiles south, the dock east, the square, platform and footbridge once the town has twelve houses (the founder, 24 Dec 2026: twelve houses *offer* the station and robots build it; it does not appear, and until it is built the halt stands), the level crossing, the faded edges, the taller ground and night pictures.
   - Touches: `trains.ts`, `site.ts`, `gardens.ts` (`GROUNDS`), `study.ts` (night map), `world.ts`. Needs the speed and memory measurements above first, on the phone.
   - Guards: frames at the whole view; a memory figure for the ground's picture in the frame report; golden whole view at 1 and 240.
5. **The near town.** Streets, the square, houses that come with hires, hedges and trees, lamps; every lived-in house lit in the evening, smoke by day; six known windows.
   - Touches: `site.ts`, the atlas (`tools/art`). Guards: a check that at any minute every standing house whose person has not left is lit at night and that a dark one always has a person gone; a check that the town's size only grows with staff on the books; page size.
6. **The city.** Drawn by rule into the ground's picture, its lights over the night, growing towards the railway. Guards: frames at the whole view at night; golden whole view at night.
7. **The town comes to the player** (designed, not built): staff walk down to the station and the town at dusk and up in the morning; the start card's drift from the town's windows up the track; a tap on a known person shows where they live; shutters when somebody leaves.
8. **Halim** (an idea for later): the builder stands at every new building from minute 1, and his window is one of the six.

Not in these steps: the neighbours on the north road and the orchard can ride with step 3; the east side's paths under trees were looked at only in the whole view and want their own close review.

## What is built (24 Dec 2026)

Step 1's look and step 2 are in the game. The people on the walk (the rest of step 1) are the next landing.

- **The walk and the network.** `src/ui/walks.ts` holds the walk (`WALK_X`, five stretches from the road to the halls' path) and names two ways: `walk` and `east` (from the first house's east door, round the green and down the training block's east side). `way(from, to, prefer)` counts the other named way four times its length, so a route can prefer one; nothing uses `prefer` yet. The archive's path meets the east path at a bend instead of running beside it.
- **A path is laid as far as its next door or junction, or it is not laid yet** (`laid()` in `walks.ts`). A door is a built room's or a building with a built room; a plot for sale has none. The walk obeys the same rule: it is a track from the first day, paved to the office door once a second building stands, and paved on as buildings stand along it. Lamps stand only by a laid path or a door, and keep clear from the start of every door the walk will ever pass.
- **Ground.** Three kinds (mown, meadow, woods), one stone floor, doorsteps, the Machine's terrace: `src/ui/gardens.ts`. The woods thin and shrink towards the green, the first house, the road and the walk, with a clearing in about one stand in five; a tree's size is measured from ground that is open on the first day, so no tree changes when a room goes up. The grounds fade into the dark before every side (`drawEdges`), with the road and the railway: this came forward from step 4.
- **Mains underground** (the 3D look only; the flat look is as it was). No masts, no trunk up the lawn, no fibre line. A main shows as a lid where it comes up: across the works' path from each plant, so a lid stands by each. The halls keep their busbar and water header among themselves: the header runs behind their back walls, off the path.
- **Sorting's belt** runs on the hallways' floors only, each stretch once, with a hatch where it goes under the ground between buildings (`beltWays` in `src/ui/graduation.ts`).
- **The works (step 3).** The power room, the cooling plant, the three halls, the substation, the cooling yard and the freight dock stand west of the walk as one quarter (`content/rooms.json`, `HALLS` and `SUB` in `src/ui/campus.ts`, `YARD` in `plant.ts`, `STOP_X` in `trains.ts`). The works' path leaves the walk at `SOUTH_Y` and passes the plant's doors; the lane to the dock is the south picture's own. The walk's track now runs straight to the railway and ends at a halt, a short platform (`HALT_Y` in `walks.ts`). The halls' old ground east of the walk is woods and meadow, kept for the great hall. The grounds are seven tiles wider to the west (`GROUNDS.x0` is -31); the woods' new columns are sown apart, so no tree that stood has moved. Only the works' ground that is in use is clear of trees (`worksOpen` in `campus.ts`). A tap near a hall goes to a room when the room is nearer: the plant now stands beside the halls.
- **Fittings are models.** The mains' lids (orange marker for power, blue for water) and the belt's hatches are rendered (`lid`, `hatch` in `tools/art/models.py`) and packed into a small sheet of their own, `src/study/atlas-site.webp` with `atlas-site.json` (`python3 tools/art/pack.py out src/study/atlas --only site`), so adding a fitting does not pack every other picture again.
- **Carts.** In the 3D look at most three paper carts are out and four wait; the full office takes waiting carts in more slowly, so they are seen waiting. The pile by the grading office follows the share of runs unjudged (the header's "judged"): nothing at 100%, twelve sheets from 60% down (`pileFor` in `src/ui/traffic.ts`).
- **A pass is shown in the room that passed** (the founder, docs/founder/CUTS.md, 5). Nothing stands on the lawn for one. The opened envelope goes from under the room's screen to the wall beside it and stays there, as Mazes' always has (`src/ui/graduation.ts`; the 3D look's own in `PASS3.envelope`, `src/study/study.ts`). Arithmetic, Code repair and Protein folding also light a lamp each on one panel on the grading office's back wall, east of its door (`PANEL` in `src/ui/comps.ts`; dark lamps until then; it hangs where a filing cabinet stood). Drawing's finished pictures hang on a stand in its hallway: one when it passes, one more at each level after that, five at most (`GALLERY`, `pictures()`). Sorting's belt and the glow on the racks are as they were. Panel, stand and pictures are models in the small sheet. `tests/names.test.ts` fails on a line that names something that is gone; `grad_map` in `tests/ui_check.py` reads which envelopes, lamps and pictures were really drawn.
- **Checks.** `grounds_hold` in `tests/ui_check.py`: no path ends nowhere; no lamp more than 2.2 tiles from a laid path or a door; no service line inside the front; and from one save to the next no room moves, no laid path moves or goes, no tree moves, grows or appears, and no lamp shifts by less than a tile.

### Stopgaps and what is weak

- **The small flat things look like stickers on this ground:** the archive's dishes and the solar panels are flat drawings from the old look. They stay as they are for now, because the whole look is being thought through again.
- People still walk to a plot for sale over grass where its path is not laid yet.
- The halls' water header crosses the lane once, drawn over it; the busbar runs through the cooling yard's north edge.
- The cooling yard's west end and the tanker stand where the grounds begin to fade.
- The halt is the freight dock's picture at half size; it has no model of its own. Nobody walks to it yet.
- The power room and the cooling plant are bought early (about minute 40) and now stand far south of anything else built then, with the works' path laid to them from the walk.
- The edges fade to dark and nothing stands beyond them until the town (step 5).
