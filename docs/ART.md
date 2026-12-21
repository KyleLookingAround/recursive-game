# Recursive: the look

How the game is drawn, so every room, prop and panel looks made by one hand. Read this before drawing anything. The values live in code: colours in `src/ui/colours.ts`, light and floors in `src/ui/theme.ts`. Change them there, and this file in the same commit.

## The direction: a cutaway at night

The lab is a model building with its roof off, seen from the south, lit from inside. Outside is dark; every room that works glows.

1. **Light says life.** A built room is lit and a bare plot is not. Lamp light spills out of doors. A training room short of compute or data goes dim, so the starved room is the dark one.
2. **Everything has a top and a front.** Walls, desks, racks and shelves show a light top edge and a darker face under it, with a short shadow below.
3. **You know a room before you read its name.** Each has its own floor and furniture. A training room's floor is inlaid with what it teaches.
4. **Still things stay quiet.** Furniture is low in contrast and never moves. What moves, or reads as a number, is live and brighter.
5. **Size means something** (milestone 2, below).

## Palette by role

| Role | Tokens |
|---|---|
| Yours, or active: the model, its progress, what you can do now | `or`, `or2` |
| A cheat, a shortage | `bad` |
| Real, healthy | `good`, `real` |
| Data | `data` |
| Water, cooling | `water` |
| Grading, checking | `slate` |
| Grounding, experts | `gold` |
| Text, loud to quiet | `tx`, `soft`, `mu`, `dim` |
| Walls: top, inner face, outer foot | `wallCap`, `wallFace`, `wallFoot` |
| Floors: base and second tone | `floor*`, `coal`, and the same name with `2` |
| Wood, cloth, plants | `deskTop`, `deskEdge`, `walnut`, `cloth`, `cloth2`, `plant`, `leafLight`, `pot` |

On furniture and floors orange stays at or below 0.13 opacity (the inlays, your rug), so it keeps its meaning. The machine hall is the exception, because it is the model's room.

`tests/art.test.ts` checks text contrast (4.5 to 1; 4.3 for `dim`), that every floor is lighter than the corridor yet dark enough for the theme, that every shirt stands out from every floor (3 to 1), and that no page text is under 9.5 px.

## Light

One set of numbers, `LIGHT` in `theme.ts`: wall heights, shadow strength, the lamp pool, how far corners fall off, the doorway's spill. Light falls from above; shadows fall below things, never to the side. At night the corridors and empty rooms dim, wall screens keep their own light, and the lamps outside come on.

## Materials

| Floor | Rooms |
|---|---|
| Boards, warm brown | your office |
| Lab floor, warm charcoal, with an inlay | training rooms |
| Slate, cool grey | grading office (behind glass), evals office |
| Raised panels, blue, lit cold aisles | server room |
| Concrete, with a yellow line | power room |
| Checker, terracotta or teal | break room, cooling plant |
| Carpet, plum or teal | expert lounge, data archive |
| Rings round a plinth | machine hall |
| Worn dark tiles | corridors |

## Set dressing

`setdress.ts`, painted once into a still layer per room (`still.ts`). Use `block` for anything solid. No text and no state in a still layer; keep the desks' and robots' floor clear; leave the bottom left to the room's name; one or two things that say what the room is, not a full shelf of props. A new room works with no drawing: it gets the lab floor and a plain inlay. To finish it, add its task to `INLAY`.

| Room | What stands in it |
|---|---|
| Your office | the desk on its rug, books, the whiteboard, a visitor's chair, a plant |
| Grading office | pigeonholes of papers, rows of desks, the automated graders' lights, the pile |
| Break room | counter, fridge, coffee machine, sofa, round table |
| Expert lounge | bookshelves each side of the door, armchairs on a rug |
| Server room | racks over lit cold aisles, a cable tray |
| Power room | generators on plinths behind a yellow line |
| Cooling plant | chillers, pipes on the wall, drains |
| Data archive | stacks, a runner, a sorting cabinet |
| Machine hall | the plinth in its rings, a node per room |

## Type and spacing

JetBrains Mono for the lab's voice (names, numbers, notes), lowercase; Inter for sentences and buttons.

- Page: 30 (capability), 23 (sheet titles), 19 (money), 15 (buttons, body), 14.5 (sheet text), 12.5, 11 (labels), 9.5 (the track, the smallest allowed).
- Map: names at 9 world px, held to 11.5 px on screen by the camera's fit; tags at 6 to 7 world px.
- Spacing on the page in steps of 2 px, from 2 to 12; corners 7 to 9 px on buttons, 14 to 16 on panels. A tap area is 44 px.

## Do and don't

- Do look at 390×844 before and after, at the same moment: `python3 tools/looks.py`.
- Do take the glance test on the 12, 90 and 200 minute looks: in 3 seconds, which room is busy, which is starved, who is walking?
- Do put a new colour or number in the tokens with a role.
- Don't draw a flat box with one outline, or a floor lighter than its walls.
- Don't move anything without a cause in the game's state.
- Don't touch the bench cards, their frame or their tells, the HUD's layout or its words.
- Don't copy another game's look. No trains or tracks inside the lab.

## Milestone 2: room sizes and shapes (planned)

Waits for the graduation camera and the chips leaving the lab (founder review `2026-12-21-2110`). Tried on this pass and it worked at 12, 90 and 200 minutes; what was learned is below.

**What size means.** A room is as wide as what stands in it.

| Row (y) | Plots: x, width in tiles |
|---|---|
| 0 | power 0, 5 · servers 5, 7 · break 12, 5 |
| 5 | office 0, 4.8 · Mazes 4.8, 7.2 · Sorting 12, 6 |
| 10 | grading 0, 6.6 · hall 6.6, 6.3 · Arithmetic 12.9, 5.1 |
| 15 | Block towers 0, 5.5 · (hall) · Circuits 12.9, 5.1 |
| 20 | Protein folding 0, 6.8 · Drawing 6.8, 5.2 · GPU kernels 12, 6 |
| 25 | data 0, 6.8 · lounge 6.8, 5.2 · cooling 12, 6 |
| 30 | Code repair 0, 5.6 · Abstraction 5.6, 6.4 · free 12, 6 (the next room) |

Mazes, the model's first home, is the widest training room. Rooms whose task is written on a board (Arithmetic, Circuits) are the narrowest. The grading office is wider than the training rooms beside it. Your office is small: the work is out there.

**Rules.**

- Rows stay 5 tiles apart: 4 of room, 1 of corridor.
- One wall line at 12 tiles in the first two rows, so the early lab fills a phone and the camera zooms out once. `openSpan` must then test "past 12", not "near the east corridor": the narrower break room ends at 17.
- Smallest widths: 5.1 for a training room (five desks clear of the robots' corner), 6.2 for the server room (eight racks), 4.8 otherwise. At the home view's 0.86 scale 4.8 tiles is 91 px wide and 4 tiles is 76 px tall; the farthest zoom out (0.55) leaves 58 by 48. Every tap target stays over 44 px.
- Plots stay rectangles, so taps, doors, paths and the camera don't change (`docs/ideas/MAP.md`, rule 2). Shapes are drawn inside them, in `outline()` in `theme.ts`, which the floor, walls, night shade, building site and bare plot already share.
- **Shapes:** rooms for people get rounded corners (office, break room, lounge); the machine hall is an octagon; rooms for work stay square. Never cut a corner that a wall screen needs. A name moves in past a cut corner.
- A gap of 0.7 to 2 tiles in a row becomes a nook with a planter and a bench.
- **Every graduation plot fits the free window with the bench open.** The plots that hang on rooms follow them (`SUB_AT`, `CI_AT`, `PUZ_AT`, `kernels`); the server room, the widest, is 7 by 4. Add a check that steps through every kind with the bench open, and re-take round 9's graduation shots.
- Goldens refreshed once, in the same change. The sims must not move: plots are not in the rules.

After it, in order: the second building in the same walls and floors, the data halls and the yard, then the sheets' type and spacing.

## Tools

`tools/looks.py`: `shoot <tag>` renders 21 fixed looks from seeded saves; `sheet <before> <after>` puts two builds side by side; `pair` writes one pair as a small PNG for the log.
