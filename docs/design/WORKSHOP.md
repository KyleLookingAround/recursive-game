# The robot workshop: where it stands

For whoever takes it over. What it is for: `docs/founder/PLAN.md`, part 3. The rules in one paragraph: `docs/DESIGN.md`. What was tried and seen: `docs/PLAYTESTS.md`, "The workshop on the map". This page is the rest.

![The first robot's visit](img/workshop-visit.jpg)

## The files

- `src/sim/workshop.ts`: every number (`WORKS`, `ORDERS`) and the state, `s.shed`. No screen in it.
- `src/ui/workshop.ts`: where things stand (`SITES`), who walks where (`stepWorkshop()`), the visit, taps, the sheet, the outlines.
- `src/study/works.ts`: paints it. Something half built is the finished picture, cut.
- `tools/art/works.py`, `tools/art/pack_works.py`: the pictures, and their own late sheet `src/study/atlas-works.webp` (names start with `w_`; docs/ART.md, "To add a late sheet"). It is asked for when the plot opens; until it comes the shed, the robots and what they build are not drawn, and everything else works.
- `content/notes.json`: its log lines. A finished order's line has the trigger `orderBuilt`.
- `tests/workshop.test.ts` holds the rules, `workshop` in `tests/ui_check.py` the page, and three golden screens the pictures.

## Decided, and why

- The shed is the only thing with a price. The first four robots stay on the line. Orders come in pairs of one size, and the gains are 1, 2 and 3% (`builtGain()`, the workshop's only boost). Until the Machine stands a finished order gives half of its gain (`WORKS.early`); the moment it stands, everything built counts double. Why: `docs/BALANCE.md`, "Half the workshop's pay until the Machine".
- What stands is as far built as robots have *reached* it, not as many as were sent.
- The first robot never goes behind the player's desk: that place is kept for the end of the story.
- Nothing here moves the camera unless the player tapped. `lookAtPlace(box, secs)` in `src/ui/world.ts` goes to a place once and comes home by itself; pass it a box with room for the words under it (`FACTORY_VIEW`), or the bottom bar covers them.
- The Machine costs $260T because of the workshop: it lengthened the wait before the Machine.

## Open

- **On the river** (`?river`, `src/river/`) all of it has ground of its own; each place and way in `src/ui/workshop.ts` is given twice. The shed stands on the robots' side by the river, left of home, its waiting rows south of it (`SHED`, `F`); its path joins the archive's (`yard` in plan.ts). The jetty is on the far bank opposite the office, in the home view; the roof stands beside the coffee cart; the hedge maze, nine cells by four, between the street and the river; the glasshouse south of the break room. The bell tower has a place (by the break room) and is switched off as on today's map; `river.json` has it a tile further east, where a house stands. Robots cross on the people's side and go round the Machine. The lines that name the railway or the pond are changed in `src/river/words.ts`. `shed` in `tests/river_check.py` walks all of it. The great hall and the robots' boat are still to come.
- **The bell tower** is drawn and switched off. To open it add `tower` to `WORKS.open`, and give it a log line. Its pay isn't settled: with 3% a casual player's first era comes 27.3 minutes after the Machine on one seed, and the guard is 28. If the guard still breaks after the tens, lower the pay and keep the sizes. Measure twice: the tower alone, and everything open.
- **The station, the clinic, the school and the great hall** have rules and no pictures. The great hall's ground is kept clear on the plan.
- **The tightest that hold:** `tools/balance/red.ts`, seed 7, 80.7% where 80 is asked.
- **It runs dry:** in the founder's sitting all four jobs were done at 117 minutes. And the four jobs feel alike (`docs/ROADMAP.md`, the founder's plan, 1).
- **Not tried:** a real phone; rain with robots out; the bell swinging.
