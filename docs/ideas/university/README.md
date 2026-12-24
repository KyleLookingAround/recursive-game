# The lab as a university: pictures of an idea

The owner, 24 Dec 2026: "go do some illustrations of how it could look with a campus that contains university style buildings with the rooms for training and the machine and then also a factory that produces robots and then somewhere that turns them into ai robots, then anything else that makes sense in this narrative".

**These are illustrations to react to. Nothing here is in the game, and nothing in `src/` changed.** Each picture is one real render with the game's own models, camera and palette (`tools/art/concept/`), at dusk, so it looks like the game a few months on. A picture rendered whole flatters: see "What the pictures cheat on" before believing any of them.

## The idea

The model learns here the way a student does. Rooms are its faculties, the building over the road sets its exams, the Machine is what everybody is teaching. Then the university starts to teach bodies.

```
the factory: bodies off a
line, nothing in their heads
          ↓
they walk up the east path
          ↓
the hall: rows of them, the
Machine's light in a window,
eyes on row by row
          ↓
out at the west door, awake
      ↓           ↓
  in a gown    no gown
  up the walk  down to
  to a desk    the train
      ↓
they teach the next model,
and build the next factory
```

And the people: one at a rail above the line, one by the hall's door, one empty chair in a training room, one walking down to the station with a box.

## The pictures

| File | What it shows |
|---|---|
| `1a-old-college.jpg` | The whole place as an old college. Stone ranges under slate roofs round two courts (each hallway has become a court with one big tree), half a dome cut open over the Machine, a bell tower by the walk, a hedge maze, a chapel for the hall where robots wake, the factory and its chimney by the freight line, the station, the town, the city |
| `1b-modern-campus.jpg` | The same plan as a modern campus: long roof slabs with gardens and skylights behind each row of rooms, timber fins, steps down into the courts, a glass atrium on a timber frame over the Machine, a mast with a slot of light for the bell tower |
| `2-factory.jpg` | The robot factory. Parts from the wagons (limbs, heads), legs welded on a jig, the body lowered on from a gantry, arms fitted, then up on to a rail for the head and the paint booth, the test ring, and out at the door on their own feet. One person at the gallery's rail |
| `3-waking-hall.jpg` | The hall where robots become AI robots. Bodies walk in at the south door and sit. The Machine's light stands in the round window; its cable runs down the aisle and along each row. Four rows are awake, the fifth is waking from the aisle outwards, the rest are dark. Two leave by the west door. One person stands by the door |
| `4-ai-researchers.jpg` | A training room once AI researchers work in it. The game's robots stand in a row at the table, as now. AI researchers, in gowns, do what only people did: sit at desks (their screens are orange), write on the board, talk a run over. One desk is still a person's: screen on, jacket over the chair, nobody |
| `5-the-walk.jpg` | The walk at dusk, between the training rooms and the station. AI researchers come up it to the rooms; AI robots go down it to the train; bodies wait in the hall on the right. One person walks down to the station with a box, against the others |
| `6-grows.jpg` | How it grows, old-college style: a house and three trees by a track; the first range and its court; the university with a factory chimney by the railway; the whole |

## Telling them apart

Three kinds, meant to read at the home view's size:

| Kind | Body | Light | Where it is |
|---|---|---|---|
| Robot (in the game now) | short, on wheels, an orange band | orange eyes | in a row at a room's own thing, pushing carts |
| Body from the factory | a person's size and shape, grey | none: dark face, head down | on the line, on the east path, in the hall's back rows |
| AI robot | the same body, pale | orange eyes, collar, ears and a lamp on the head, so it reads from behind too | the hall's front rows, the walk, the platform |
| AI researcher | an AI robot in a short dark gown | the same | at a desk, at the board, on the walk going up |

The gown is the university's own joke and does real work: a dark body with a lit head is known from a pale one at 20 pixels.

One thing I changed from the brief. It asked for eyes coming on "from the front". The camera looks from the south, so robots facing a lectern at the back wall would show us the backs of their heads. Here they sit facing the door and the viewer, and the light comes from behind them, from the Machine: the rows nearest the window wake first. That also makes the Machine the source, and keeps it the brightest thing.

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

- The waking hall. It stands at the foot of the training block east of the walk, which is where the approved design puts the data halls; here the halls moved west to the works. That is a plan change, not paint.
- The factory as drawn: about 13 by 14 tiles close up. The kept ground for it is 11 by 5.
- The dome or the atrium over the Machine hall, the bell tower, the chimney. Each is one large still picture.
- The body like a person's. People are drawn from one grey sheet and a mask that says jacket, skin, hair. The same trick would do bodies: one more sheet with a mask for shell, lights and gown, about the size of the people's. I would guess 60 to 90 KB, which the page does not have today. Something leaves, or the limit moves.

**Costs speed, or might:**

- The hall holds 90 seated bodies. Standing still they are one picture, drawn once. Eyes coming on is a few lit rectangles a frame. Cheap, if nobody fidgets.
- The line: about fifteen bodies moving, two welding lights, the paint booth's glow. Like the freight train today.
- Columns of bodies on the east path and AI robots on the walk are people to the frame: each one walking costs what a person costs. Today at most twenty-four staff are outdoors.
- The world: the hall and the factory fit inside the approved design's ground. Nothing here makes the map bigger than `docs/design/CAMPUS.md` already does.

**What the pictures cheat on:**

- Light. These are path-traced: the orange wash down the hall, the dome lit from inside, the pools under lamps all come from real bounces. The game multiplies a night colour and adds drawn lights. It can get near this, by hand, picture by picture.
- Everything is rendered at once from one scene, so nothing is cut into sprites and nothing had to fit the atlas.
- In the two whole views the rooms' furniture is the look study's plan (`src/study/near.json`), not today's rooms; walls and floors are redrawn in batches, not the game's own.
- The whole views use cheaper materials than the close ones (no worn edges, no shade in corners).
- No names, plates, gauges or HUD. A phone shows a third of the width of the whole views.
- The modern campus got less care than the old college, and the two are closer than they should be from far off. Its "wide steps" are three pale bands.
- The factory's stations read when you look for them; at a glance it is a grey hall with a white booth.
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

`campus.py` takes a stage (1 to 4) for the growth sheet, and `sheet.py` puts four on one page. `kit.py` is the camera, the dusk, the glow; `parts.py` holds the new models (the body in its three states, the round window, the factory's stations). About one to four minutes a picture on four cores.
