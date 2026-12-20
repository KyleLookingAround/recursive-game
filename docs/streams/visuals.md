# Lab visuals stream

Owns `src/ui/rooms.ts`, `world.ts`, `people.ts`, `panels.ts`, `layout.ts`, `canvas.ts`, `colours.ts`, the lab drawing
modules it adds (`paint.ts`, `racks.ts`, `robots.ts`, `towerscreen.ts`, `carpark.ts`, `lights.ts`), `src/styles.css`,
the body markup of `src/index.html`, `sketches/**`, `tests/ui_check.py`, `tools/symbols.py`, `src/fonts/symbols.woff2` and `tests/golden/**`.

## Guards

`tests/ui_check.py` (run by `test.py`) fails on clipped DOM text, a crowded bench header, tap targets under 44 px,
gauge text under 11 px, any HUD, gauge, bench or sheet-header box that moves through Crunch states, bench answers
and purchases, a camera that rescales when plots appear, a new room left under the bench, and a hint toast outside
the visible lab or over the room it announces.

## Status (20 Dec 2026): Round 4 opening pass done

- HUD: a grid with a fixed money column; the menu has an icon and a 44 px hit area; chips keep fixed widths; audit
  pause shows in the money line, unpaid staff on the staff gauge. Crunch and the bank are fixed-size buttons in the
  lab's top-left corner, reserved from the start.
- The note line holds three lines (every current note fits) and opens the notes log; gauges are 11 px.
- Bench: two-line question, title over hint, fixed-width close label, three-line rules.
- Sheets keep their opening height, so purchases never move the header.
- Camera: fixed scale (whole building width), pans only to bring a new room out from under the bench. Toasts sit at
  the edge of the visible lab, away from the room being announced.
- Lab: GPU generations on racks with a refit when the truck arrives; robot desks for agents (dark without compute);
  the fuller block-tower screen with the last five attempts; car park and staff shifts (cars arrive with hires);
  night dims corridors and empty rooms. Level tags sit on the wall above each screen.
- Fonts: `tools/symbols.py` draws the symbols the Latin subsets lack; no emoji are drawn.
- Weather is left out until a rule causes it (V2).

### Finding: frame spikes

The median frame on the late-game save is about 1.5 ms, but about one frame in twelve takes 50 to 60 ms in headless
Chrome. The same spikes are on the pre-port baseline (`b774bd0`), at the same 0.2 s period as `updUI`, and JS
profiling shows the time outside script and layout. Not chased yet; the frame check prints the 95th percentile so a
change shows.

## Taken from balance (docs/streams/balance.md)

R1 to R3 are wired defensively in `panels.ts` and `layout.ts`: the page uses `BEATS`, `hudShown`, `shortages`,
`siteOpen` and `sd[k].gradingFull` when `src/sim/logic.ts` exports them and keeps its own behaviour until then.
Checked against the balance branch in a trial merge: `tests/ui_check.py` passes. R1.5 (the server-room hint in
`main.ts`) is platform's.

## Requests

### V1. Milestone toasts (balance: `src/sim/logic.ts`)

The page calls `takeToast(s): string | null` from the rules every 0.2 s if it exists, and passes what it returns to
the hint queue (one toast on screen at a time, 4.6 s apart, at the edge of the visible lab). Please export it: pop
the next milestone toast from a queue the rules fill when a milestone fires (not saved, or saved and drained on load,
your call). Nothing else is needed on the page.

### V2. Rain needs a rule (balance)

The owner's rule is that rain falls only when it tops up the water supply. There is no rain in the rules, so weather
stays out. If a rain mechanic is wanted, expose `G.rain` (0..1, how hard) and the water it adds; the sketch in
`sketches/weather.ts` is ready to draw against it.

### V3. Data halls (balance, later)

The owner wants the servers in their own buildings as racks grow. The page needs, from the rules: how many data
halls exist (`s.halls` or derived from racks), racks per hall, and whether a hall's plot is open. The plots will be
drawn empty from the start so the camera never moves.
