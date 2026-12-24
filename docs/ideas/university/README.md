# The lab as a university: pictures of an idea

The owner, 24 Dec 2026: "go do some illustrations of how it could look with a campus that contains university style buildings with the rooms for training and the machine and then also a factory that produces robots and then somewhere that turns them into ai robots, then anything else that makes sense in this narrative".

**These are illustrations to react to. Nothing here is in the game, and nothing in `src/` changed.** Each picture is one real render with the game's own models, camera and palette (`tools/art/concept/`), at dusk, so it looks like the game a few months on. A picture rendered whole flatters: see "What the pictures cheat on" before believing any of them.

## The idea

The model learns here the way a student does. Rooms are its faculties, the building over the road sets its exams, the Machine is what everybody is teaching. Then the university starts to teach bodies. The story follows the founder's plan of 24 Dec 2026 (`docs/founder/PLAN.md`, on its own branch).

```
the factory: robots off a
line, steel and orange,
faces dark
          ↓
they build outdoors, and
they walk up to be woken
          ↓
two rooms' lessons go in:
the exam building for one,
the great hall for ninety
          ↓
AI robots: eyes lit
      ↓           ↓
  down to      back up, in
  the train    a gown: AI
               researchers
      ↓
they teach the next model,
and build the next factory
```

And the people: one at a rail above the line, Ines at the back of the hall watching ninety, four cleared desks in a training room, one walking down to the station with a box.

## The pictures

Second version. The first is in the branch's history (`2670458`, `b750b09`).

| File | What it shows |
|---|---|
| `1a-old-college.jpg` | The whole place as an old college. Stone ranges under slate roofs round two courts with cloister arches and one big tree, a gatehouse over the walk at the road, half a dome cut open over the Machine, the bell tower, the hedge maze, the great hall, the factory and its chimney by the freight line, the station, the town, the city. What robots built is there: the jetty, the roof at the coffee cart, the glasshouse |
| `1b-modern-campus.jpg` | The same plan as a modern campus: long roof slabs with gardens and skylights behind each row of rooms, open stone squares with steps and a grid of small trees for courts, a glass bridge over each, a planted roof you walk up from the green, a glass atrium on a timber frame over the Machine, a mast with a slot of light |
| `2-factory.jpg` | The whole factory. Each station has its own outline on the floor and its own light: parts from the wagons (white), legs welded on a jig (blue), the body lowered on from a gantry (yellow), arms fitted (orange), then up on to a rail for the head (violet) and the booth, the test ring (green), and out at the door on their own feet. One person at the gallery's rail |
| `3-waking-hall.jpg` | The great hall. Ninety robots at long desks, facing the door. At the front table stands the one the player woke and sent. The round window has eleven panes, one for each training room; two are lit, and those lessons run down the aisle and along each row. Five rows are awake, the sixth is waking from the aisle outwards, the rest are dark. Two leave by the side door. Ines stands at the back |
| `4-ai-researchers.jpg` | A training room with AI researchers in it. The small white AI agents stand in a row at the table, as now. AI researchers, robots in short dark gowns, stand round the big table and at the board, talking a run over. No robot takes a chair: the four desks stand cleared, screens off and chairs in. That is how the player sees who went |
| `5-the-walk.jpg` | The walk at dusk, between the training rooms and the station. AI researchers come up it; AI robots go down it to the train; the great hall is on the right. One person walks down to the station with a box, against the others |
| `6-grows.jpg` | How it grows, old-college style: a house and three trees by a track; the first range and its court; the university, with the factory still a shed of four places by the railway; the whole, where the great hall and the full factory arrive last |

## Telling them apart

| Kind | Body | Light | Where it is |
|---|---|---|---|
| AI agent (in the game now) | short, white, on wheels, an orange band | orange eyes | in a row at a room's own thing, pushing carts |
| Robot | the game's new model (`tools/art/works.py`): as tall as a person, steel, orange shoulders, the face one black pane | none | on the line, carrying stone, on the path, in the hall's back rows |
| AI robot | the same body | two warm eyes in the pane; here the fin on its head is lit too, so it reads from behind | the hall's front rows, the walk, the platform |
| AI researcher | an AI robot in a short dark gown | the same | at the board, at their own table, on the walk going up |

The gown and the lit fin are this folder's inventions, not the game's. The gown is the university's own joke and does real work: a dark body under a lit head is known from a bare steel one at 20 pixels.

One thing changed from the first brief. It asked for eyes coming on "from the front". The camera looks from the south, so robots facing a front at the back wall would show us the backs of their heads. Here they sit facing the door and the viewer, and the light comes from behind them, from the Machine's window: the rows nearest it wake first.

## What would have to change in the game

Honest, by cost. Page size is the tightest: 760 KB of 800 today (`docs/design/CAMPUS.md`).

**Only paint** (tokens, the ground's picture, things that stand still; no rule changes):

- Stone or concrete for wall caps and faces; slate or planted strips behind a row's back walls; battlements, chimneys, dormers; a tree in a court; lamps.
- The words: "faculty", "exams", "matriculation" for what is there already. The words are the founder's.
- The round window's petals, one for each training room, lit as the Machine hall's pylons are: the same state, drawn again.

**Paint that fights a rule already made:**

- **Height hides.** In this camera a thing a tile high covers 0.7 of a tile north of it. The dome (6 tiles), the bell tower (9), the chimney (8), the hall's gable (5) and even a roof strip (3) stand only where lawn or woods lie behind them; I chose those places. The buy dot floats at the back wall's top right, and a room's name hangs under its front wall: a roof behind the back wall sits exactly under that dot.
- **Courts cost depth.** A hallway is 2.4 tiles between rows; these courts are 5. Each house grows about 3 tiles deeper, and the home column is already taller than the phone from minute 160. People, carts and data walk the hallway's one line today (`walkOf`); a court needs its own ways.
- **Back walls here are 1.75 tiles** (the game's are 1), so a college's wall reads as a wall. That hides more of whatever is north.
- **"Walls are thin and dark: a room is known by its floor"** (`docs/ART.md`). Pale stone rims are louder than that. At the home view the old college's rims may fight the furniture; nobody has looked at that size yet.

**New buildings** (new models, new ground, new places for people to stand):

- The great hall. It stands at the foot of the training block east of the walk, which is where the approved design puts the data halls; here the halls moved west to the works. The founder has accepted that place; it is still a plan change, not paint.
- The factory as drawn: about 13 by 14 tiles close up. The kept ground for it is 11 by 5.
- The dome or the atrium over the Machine hall, the bell tower, the chimney. Each is one large still picture.
- The robot is being drawn for the game already, in three headings and four frames. These pictures also use it sitting, leaning, typing and talking, in eight headings, with eyes and a gown: each of those is more sheet. The founder's plan leaves about 30 KB for the workshop and the waking together.

**Costs speed, or might:**

- The hall holds 90 seated robots. Standing still they are one picture, drawn once. Eyes coming on is a few lit rectangles a frame. Cheap, if nobody fidgets.
- The line: about fifteen bodies moving, two welding lights, the paint booth's glow. Like the freight train today.
- Columns of bodies on the east path and AI robots on the walk are people to the frame: each one walking costs what a person costs. Today at most twenty-four staff are outdoors.
- The world: the hall and the factory fit inside the approved design's ground. Nothing here makes the map bigger than `docs/design/CAMPUS.md` already does.

**What the pictures cheat on:**

- Light. These are path-traced: the orange wash down the hall, the dome lit from inside, the pools under lamps all come from real bounces. The game multiplies a night colour and adds drawn lights. It can get near this, by hand, picture by picture.
- Everything is rendered at once from one scene, so nothing is cut into sprites and nothing had to fit the atlas.
- In the two whole views the rooms' furniture is the look study's plan (`src/study/near.json`), not today's rooms; walls and floors are redrawn in batches, not the game's own.
- The whole views use cheaper materials than the close ones (no worn edges, no shade in corners).
- No names, plates, gauges or HUD. A phone shows a third of the width of the whole views.
- The modern campus got less care than the old college. Its steps are pale bands, and its roof you walk up is one green wedge.
- The factory's stations read by painted outlines and coloured lamps, which is a diagram's trick more than a factory's. Violet here is only a station's colour; in the game it means "made by the robots". Nothing is painted in the booth any more, since robots stay steel; it wants another job or to go.
- On the growth sheet each stage is 445 pixels wide. The first is a lit hut in a clearing by a track; its three trees are there and too small to count.
- In the walk picture the data hall, the station's roof and the train take half the frame; the person with the box is small.

## How they were made

```
uv venv blend
uv pip install --python blend/bin/python \
  bpy==5.3.1 pillow numpy
P=tools/art/concept
blend/bin/python $P/campus.py 1a.jpg old
blend/bin/python $P/campus.py 1b.jpg new
blend/bin/python $P/factory.py 2.jpg
blend/bin/python $P/hall.py 3.jpg
blend/bin/python $P/room.py 4.jpg
blend/bin/python $P/campus.py 5.jpg old \
  4 57.1 64 -8.7,40.5,6.3,68.5
```

`campus.py` takes a stage (1 to 4) for the growth sheet, and `sheet.py` puts four on one page. `kit.py` is the camera, the dusk, the glow; `parts.py` holds the new models (the robot's eyes and gown, the round window, the factory's stations); the robot itself, the shed, the jetty, the glasshouse and the bell tower are the game's own, copied unchanged from the workshop's branch as `tools/art/works.py`. About one to four minutes a picture on four cores.
