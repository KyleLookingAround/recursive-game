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

- The shed is the only thing with a price. The first four robots stay on the line. Orders come in pairs of one size, and the gains are 1, 2 and 3%.
- What stands is as far built as robots have *reached* it, not as many as were sent.
- The first robot never goes behind the player's desk: that place is kept for the end of the story.
- Nothing here moves the camera unless the player tapped. `lookAtPlace(box, secs)` in `src/ui/world.ts` goes to a place once and comes home by itself; pass it a box with room for the words under it (`FACTORY_VIEW`), or the bottom bar covers them.
- The Machine costs $260T and the last automation step 550K because of the workshop (it lengthened the wait before the Machine). Both are provisional until buying in tens lands.

## Open

- **On the river** (`?river`, `src/river/`) the workshop has no ground yet. Its rules run, and nothing of it is drawn, walked or tapped, so on that map the shed can't be bought (the `RIVER` lines in `src/ui/workshop.ts`, `src/study/works.ts` and `src/ui/world.ts`). The announcement still shows, and speaks of a railway that isn't there. To give it a place: the shed's ground, the waiting rows, the four sites and the ways between them (`SHED`, `waitAt`, `SITES`, `FAC`, `HELLO`), then take those lines out.
- **The bell tower** is drawn and switched off. To open it add `tower` to `WORKS.open`, and give it a log line. Its pay isn't settled: with 3% a casual player's first era comes 27.3 minutes after the Machine on one seed, and the guard is 28. If the guard still breaks after the tens, lower the pay and keep the sizes. Measure twice: the tower alone, and everything open.
- **The station, the clinic, the school and the great hall** have rules and no pictures. The great hall's ground is kept clear on the plan.
- **Two balance checks are red with the workshop and agents sold in tens, and hold the release** (24 Dec 2026; the balance agent has them, so don't tune round them here): all four of Code repair's cheats are met by the Machine on 65 of 80 casual runs, where 68 are asked; and E5 (`05-machine-power.json`) is short of power for 18% of the run from today's 200-minute save, where under 5 is asked, though 0% from an older one. The finished orders' gain is the workshop's only boost (`builtGain()`).
- **The tightest that hold:** `tools/balance/red.ts`, seed 7, 80.7% where 80 is asked.
- **It runs dry:** in the founder's sitting all four jobs were done at 117 minutes. And the four jobs feel alike (`docs/ROADMAP.md`, the founder's plan, 1).
- **Not tried:** a real phone; rain with robots out; the bell swinging.
