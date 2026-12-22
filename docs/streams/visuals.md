# Lab visuals stream

Owns `src/ui/rooms.ts`, `world.ts`, `people.ts`, `panels.ts`, `layout.ts`, `canvas.ts`, `colours.ts`, the lab drawing
modules it adds (`paint.ts`, `racks.ts`, `robots.ts`, `towerscreen.ts`, `carpark.ts`, `lights.ts`), `src/styles.css`,
the body markup of `src/index.html`, `sketches/**`, `tests/ui_check.py`, `tools/symbols.py`, `src/fonts/symbols.woff2` and `tests/golden/**`.

## Guards

`tests/ui_check.py` (run by `test.py`) fails on clipped DOM text, a crowded bench header, tap targets under 44 px,
gauge text under 11 px, any HUD, gauge, bench or sheet-header box that moves through the bank's states, bench answers
and purchases, a camera that rescales when plots appear, a new room or plot (the data archive's, bench open or closed)
left under the bench or any overlay, a camera that does not come back to the lab after a look at a plot or a hint
toast, the frontier (Code repair's plot at 190 minutes) out of the home view or without an edge badge once off the screen, fit that stops paging under a hint (or on its last page with the bench open, instead of coming round), a name grown past the map's scale after the player zooms in, wider than its room or cut by an overlay, two graduation shows at once (or one before the last one's toast has gone), a room's graduated building off the screen with no badge to it (or a badge that takes more than one tap, or a show under a sheet counted as seen), a grader hint whose room stays out of view, bench results that colour anything but the call, fit with the bench open that leaves the training rooms off screen, a lasting shortage's room out of view on the 50 minute lab with the bench open, fit that never pages to a room or plot there, a hint naming a room whose toast does not open it, a welcome-back line cut short by a waiting hint, a hint toast over a control or an open sheet, lab pixels drawn under the HUD, the server room under Crunch or the bank chip, and a hint toast outside the
visible lab or over the room it announces, a room name or plot title under an overlay (an opaque backing may hide one
whole, never cut it) on the fresh, 6, 12, 18, 90 and 200 minute labs, the bank chip shown while the bank is empty or holds only a leftover, early room names under 11 px on screen (the 12
minute lab is three columns wide now: its names grow, see below), "unjudged" past the map window, rain drawn
before the water gauge shows, rain on the roof that is missing in the default view or crosses a room name, a wall screen's own words printed over its art, or when `G.rain` is 0 or missing (or out of step with it) when it is above 0, and heat shimmer or dimmed chillers
that do not follow `G.heat` and `G.heatLoss`, or a tanker truck without `s.tanker`. Since founder brief 4 (21 Dec): `evals_office` fails if the home view crosses the road to the evals office, a refresh moves a row of its sheet, nobody carries the fresh set over, or the open plot across the road gets no edge badge (or a tap on it does not show the plot). Since the founder review of 21 Dec, 16:15: it also follows the carrier for a sheet refresh and for the leaked-tests event's refresh, and fails if a room's leak drops while its set is on the road, clears with the courier away from the door, or the evals sheet's intro passes three lines at 390 px. Since brief D (21 Dec): `ui no-train` also fails on run carts coupled nose to tail, waiting or driving. `ui grad row` fails on a graduated row framed or priced like a buy row; `ui grad event` on an event card during a graduation show; `ui evals office` if building the office does not bring it into view for a look. Since brief F′ (play review of 21 Dec, 18:11): `evals_office` also orders a second set while one is written and fails unless it is queued, its row says "ordered" and no row moves. Since founder brief 4 (21 Dec): `evals_office` fails if the home view crosses the road to the evals office, a refresh moves a row of its sheet, nobody carries the fresh set over, or the open plot across the road gets no edge badge (or a tap on it does not show the plot). Since the founder's play review of 21 Dec, 18:11: `WHY` (every scene's sheets) and `why_disabled` fail on a disabled sheet button whose label is only a name and a price; `reveal_tell` on a stamp or truth over a gone card's run, a rule line that changes before the old card has gone, or an early maze card whose path hides the wall it crosses; `small_text` on a story note past the band's fade, a toast quoting money more than 10% off the HUD, a goal toast shown after its goal was built, or a pop-up word off the screen. Since round 9 (21 Dec): `evals_office` also fails if refreshing a long-named worst row moves any row or a title wraps, if the leak hint's toast is not a button for the office (or moves the camera on its own, or its tap does not cross the road and open the sheet), or if the "leak" badge does not lead there; `ui grad queue` if a show builds off the screen, bench open or closed, or a show moves a camera the player has panned.

## Status (20 Dec 2026): Round 4 opening pass done

- HUD: a grid with a fixed money column; the menu has an icon and a 44 px hit area; chips keep fixed widths; audit
  pause shows in the money line, unpaid staff on the staff gauge. Crunch and the bank are slim fixed-size chips
  (26 px drawn, 46 px to the finger) over the car park, reserved from the start.
- The note line holds three lines (every current note fits) and opens the notes log; gauges are 11 px.
- Bench: two-line question, title over hint, fixed-width close label, three-line rules.
- Sheets keep their opening height, so purchases never move the header.
- Camera: fixed scale (whole building width), pans only to bring a new room out from under the bench. Toasts sit at
  the edge of the visible lab, away from the room being announced.
- Lab: GPU generations on racks with a refit when the truck arrives; robot desks for agents (dark without compute);
  the fuller block-tower screen with the last five attempts; car park and staff shifts (cars arrive with hires);
  at night every room dims (empty ones most, labels still readable), corridors go dark and lit rooms glow warm. Level tags sit on the wall above each screen.
- Fonts: `tools/symbols.py` draws the symbols the Latin subsets lack; no emoji are drawn.
- Weather is drawn from the rules (R14): see "Weather from the rules" below.

### MAP "Now" (20 Dec 2026)

- *Removed 22 Dec 2026, with the pulses on both cables (the owner: "the squares moving about can be deleted", "or find a better way to show them"). Nothing moves as an abstract dot: the new look shows data as crates on carts.* Data packets (`src/ui/traffic.ts`): teal squares from the data archive's door (from the entrance before the archive
  exists) to each training room, one stream per room sized by its runs, scaled by `dataEff`, so they thin out and stop
  in a drought before the gauge goes red.
- Run carts: from rooms with agents to the grading office, sized by the room's agent runs. A cart that reaches a full
  office (`gradingFull`) parks in one of six spots in the corridor (since brief D, 21 Dec: spread on both sides of the
  door, a cart's length apart, never nose to tail); one goes in, the longest waiting first, every 6 s while any room is
  full and every 1.2 s once none is; a cart reaching a full queue is turned away and "unjudged" pops (every 5 s at
  most). Carts replace the drone that carried agent runs; the room's verdict pop rides on its next cart.
- Routes keep to corridors and spines and never cross the machine hall's plot (it sits over the middle corridor).
- Fixed pools (48 packets, 20 carts); the first step plays 20 s so a loaded lab is already busy. `ui_check` checks
  packets and carts on the 90 minute lab and the queue at a full office. Frame median on the 90 minute lab with the
  office full: about 1 ms.
- The grading office has glass walls: a pale pane, steel posts each tile, a glint inside.
- Cars, shifts and night were already in; weather still waits for a rule (V2). The heatwave event is a candidate.
- The frame check now fails plainly when the 330 minute save does not load, instead of timing the intro sheet.

### Data halls and the substation (20 Dec 2026)

- The campus sits south of the lab: three hall plots (6x6 tiles) and the substation's yard below them, drawn as empty
  pads from the start. The auto camera fits the lab as before (`FIT`); the pan limit (`WORLD`) now reaches the campus,
  so nothing jumps when a hall comes online. A toast says so ("Data hall 2 is online, south of the lab.").
- A hall fills with racks of the current generation, 8 per row, with the server room's blink, heat halo and red power
  lights. Tapping a hall opens the servers sheet.
- Lines, each moving only with its rate: power from the substation up the west lawn (pylons) to the power room and
  along a busbar to each hall (orange dashes, red and still when power is short); cooling water from the cooling plant
  to each hall (blue, red and still when cooling is short); fibre up the east side with a teal pulse rate set by the
  compute in use.
- `ui_check` checks that a hall coming online leaves the camera where it was and that tapping a hall answers servers.

### Full-screen map, R11, R12 (20 Dec 2026)

- `#lc` is a fixed full-screen canvas under everything. `#lab` stays in the column as the clear window: the camera
  fits it (`view` in `world.ts`, measured on resize), taps and pans are read relative to it, and toasts and the bench
  cover use it as before. The HUD sits on a 93% backdrop (`.hudbg`) that fades out just above the window, so the map
  shows at the sides, under the bench and when panned, while the numbers stay readable. Overlays take touches only
  on their controls; everything else reaches the map. `ui_check` checks both.
- R11: the staff gauge reads researchers hired/cap and pay (`17/17·$32/s`); the cap turns red while fake progress
  shrinks the pool.
- R12: each researcher takes their job from `roles(s)` and walks there only when it changes: grading to the office's
  front row, curating to the archive shelves, interpretability to the server room's back aisle, watching to the
  machine hall, mentoring to the next training room; red-teaming and evals stay at their desk with a laptop. Only
  researchers on runs carry runs to the grading office.

### Trains and a roomier map (20 Dec 2026)

- A railway runs along the campus's south edge (`src/ui/trains.ts`). Racks bought once the server room is full come
  by freight train: it stops at the halls' loading dock, and only then do the new racks appear in the halls ("+14 racks
  by rail"). A commuter train runs when four or more staff start work at once (hires or a shift starting). The track is
  scenery; trains run only on those causes. `ui_check` checks both causes and that no freight runs without racks.
- Inside, the run carts now ride a narrow track laid from each room whose agents send runs to the grading office.
  **Removed (owner, 21 Dec 2026):** the track inside the lab is gone; the carts roll along the corridor floor. No
  trains or track inside the lab.
- The note line floats at the top edge of the map window instead of taking a row of the column, so the window is 50 px
  taller; the 200 minute lab now fits whole. Crunch and the bank sit under it. The zoom buttons are a slim pill at the
  bottom left (28 px drawn, 48 px to the finger), lifted above the bench when it is open.

### Water tower and cooling towers (20 Dec 2026)

- The cooling plant's yard (`src/ui/plant.ts`) sits on the campus east of the substation, a pad from the start. With
  the cooling plant come a water tower and one cooling tower per three chillers (up to three; the others show their
  footings). A pipe runs from the plant down the east side to the yard.
- The tower's tank is cut away: its level eases toward `1.15 - wDemand/wSupply` (full with headroom, low near supply,
  red and nearly empty in a shortage). Steam puffs (a pool of 36) rise from the cooling towers at a rate and size set
  by the compute in use (log scale); none with no compute running.
- `ui_check` (`ui plant`) checks the level on the 200 minute lab, that it drains in a shortage, and that the steam
  stops with no compute. Shots: `sketches/shots/campus-plant.png`, `campus-plant-dry.png`.

### The bus stop (20 Dec 2026)

- Staff past the car park's 30 bays come by bus (`src/ui/busstop.ts`), replacing the shuttle that faded in at the lot's
  end. The shelter stands west of the entrance path once the lab has more staff than bays. When more of them start
  work, a bus pulls in and they walk from the stop up the path to the door; when they go home they walk out to the
  shelter, wait, and board. Nobody arrives on load. Pool of ten riders.
- In the default view the road sits under the note line, so what shows is the riders on the path at the left edge;
  the bus shows when panned to the top. A crowd of four or more also still sends the commuter train in the south.
- `ui_check` (`ui bus`): no bus on load, a bus when the graders go home and when they come back. Shot:
  `sketches/shots/bus-stop.png`.

### The inspector's car (20 Dec 2026)

- An audit brings a white car with a blue stripe from the Compute Registry (fictional; `src/ui/inspector.ts`). It
  drives along the road, turns into a visitor bay on the lawn west of the entrance path (at the left edge of the
  default view), and a "Compute Registry" pop marks it. The two auditors step out, walk to the grading office, audit,
  and walk back; the car backs out and leaves once both are aboard. A second audit while it is parked adds auditors.
- How long they audit is `6 + 18·dishonesty()` seconds (`people.ts`): dishonesty is how far honesty sits under the
  honest line (0.85, over 0.2) or how many audits have piled up, whichever is worse.
- `ui_check` (`ui inspector`): no car without an audit, the car parks with two auditors out, leaves, and stays longer
  at a dishonest lab (35 s against 53 s on the 200 minute save). Shots: `sketches/shots/inspector-car*.png`.

### Crawler dishes (20 Dec 2026)

- Web crawlers now show (`src/ui/crawler.ts`): dishes on the strip under the data archive, outside the south wall,
  one with the first crawler, two at 8, three at 30, each cabled into the archive. They turn while crawlers run,
  faster with more (`0.35 + 0.25·log2(1 + crawlers)` rad/s). In the default view they sit low, partly under the zoom
  pill; they read when the player pans down to the campus.
- `ui_check` (`ui crawler`): dishes with crawlers, turning; none and still without. Shot:
  `sketches/shots/crawler-dishes.png`.

### Fibre for licensed data (20 Dec 2026)

- The first licensed dataset lays a fibre (`src/ui/fibre.ts`) from the far west along the railway and up the west
  lawn (inside the default view's left edge) into the data archive. Teal pulses run up it at
  `0.5 + min(2.5, 0.3·log10(1 + licTB/16))` per second; the line thickens with more licences. Datasets no longer come
  by truck: "+dataset by fibre" pops at the archive's wall.
- `ui_check` (`ui fibre`): a pulsing fibre with licences, none without. Shot: `sketches/shots/licence-fibre.png`.

### Trains in the default view: the glimpse (20 Dec 2026)

**Removed (owner, 21 Dec 2026):** the band over the foot of the lab is gone. Trains stay outside, on the line south
of the campus, seen by panning. Do not bring trains into the lab view.


- The railway stays where it is, south of the campus. While a train runs on the stretch below the visible map and the
  line itself is off screen, a slim band (`drawGlimpse` in `src/ui/trains.ts`, about 16 px) slides up at the foot of
  the lab's window and shows that stretch of track, lined up with the map above (same x and scale), with the train
  passing along it. It sits above the zoom pill and bench button, or right on the bench's top edge when the bench is
  open, and fades out when the train has gone. Panned so the line shows, there is no band. Trains are rare (racks past
  the server room, a crowd starting work), so the band is a moment, not a fixture, and the run carts keep the lab.
- `ui_check` (`ui trains`): no glimpse with no train or before it reaches the view; a glimpse while a freight passes.
  Shots: `sketches/shots/train-glimpse.png`, `train-glimpse-bench.png`.

### No train or track inside the lab: the guard (21 Dec 2026)

- Founder review 21 Dec 12:11, brief 0. Audit: nothing draws a train or track inside the building. The only rail is
  `drawRail` (`src/ui/trains.ts`), at `RAIL_Y` (45.1 + `DROP`), 16 tiles south of the lab's last row, under the
  halls, the substation and the plant. Run carts roll on the corridor floor (`traffic.ts`, no track). No lab view
  shows the line: in every one checked it sits at least 230 px below the visible window. Nothing needed moving.
- The railway outside, with its freight and commuter trains, stays until the owner answers the review's question 1.
- `ui_check` (`ui no-train`): a test-only spy records every rect `drawRail` draws (track, dock, each car) and the
  building's outline in the same frame (`__rail`). With both trains placed midway across the map (`__trainsMidway`),
  it fails if any rect falls inside the building, or shows in the visible lab window. It covers home (bench closed and
  open) and every fit page on the 6, 12, 90, 190 and 240 min saves. At 190 that includes the seventh row's frontier.
  That is 42 views. Proved to fail: with only the freight drawn at y 14 (72 failures), and with `RAIL_Y` = 20 (59).
- Shots: `sketches/shots/no-train-12m.png`, `no-train-190m-frontier.png`, `no-train-240m-bench.png` (trains out,
  none in view), `no-train-railway-outside.png` (panned south: the trains on the line below the campus).

### Where a room's researchers are (20 Dec 2026)

- A training room's sheet has a fixed three-line slot under its numbers (`crewLine` in `panels.ts`, `.crew` in
  `styles.css`): "8 researchers: 2 grading, 1 red-teaming, 1 writing evals, 1 curating, 1 reading the model,
  1 mentoring, 1 watching." or "4 researchers, all on runs." It counts `roles(s)` for the room they were hired into
  and updates with the sheet. The longest case on the 330 minute save (116 characters) fits the slot; `ui_check`'s
  clipped-text check guards it. Shot: `sketches/shots/room-sheet-crew.png`.

### Round 5 fix 2: the camera fits around the overlays (21 Dec 2026)

- The auto camera fits the free part of the map window (`free` in `world.ts`, measured from the page each frame): below
  the note line and, once shown, Crunch and the bank chip; above the zoom pill, the bench button, the first hint and
  the open bench. The 90 minute lab now starts below the chips instead of under them.
- A plot that opens is what the game points at next: the camera pans to bring it into the free part (bench open or
  closed, auto or user camera), as it already did for a room being built. The data archive's plot at about 18 min
  now lands above the open bench, beside its toast.
- `ui_check` (camera): the data archive's plot on the 18 minute save, bench open and closed, sits in the visible lab
  and clear of every overlay; the room built at the bottom of the 90 minute lab is clear of them too; the server room
  on the 90 minute lab is not under Crunch or the bank chip.
- Screens: `sketches/shots/camera-data-plot-bench.png` (the plot above the bench at 18 min).

### Round 5 fix 4: the early lab is drawn large (21 Dec 2026)

- The auto camera's scale fits the lab's open columns to the screen's width: two columns early (scale 1.30, room
  names 11.7 px on screen, up from 6.5), the whole width once a plot opens in the third column (about 13 to 18 min;
  scale 0.86, a smooth zoom out, once). Plots in open columns never rescale it. It hangs the lab from its top visible
  row just under the note line, so the empty map under the HUD is gone and opening the bench moves nothing.
- Room names are 9 px in world units (`FONT.label`), drawn by `wall()` from the shared font.
- The map bar: a dark backing at the window's foot under the zoom pill, the first hint (now two lines beside the pill)
  and the bench button, mirroring the note line's at the top. When the lab is taller than the window, the camera
  picks the nearest top at which no room name or plot title is cut by the note line's or bar's edge or sits under
  Crunch or the bank chip (`clearOfOverlays`); names fully under a dark backing are hidden, not overprinted.
- The note line's backing is solid to its last 4 px, so cars and rooms no longer show through its second line.
- `ui_check` (overlays): room names and plot titles, read from the canvas, clear every overlay on the fresh, 6, 12,
  90 and 200 minute labs, bench open and closed; early names at least 11 px. (camera): the third column zooms out
  once and later plots never rescale.
- Screens: `sketches/shots/camera-early-lab.png` and `camera-early-lab-bench.png` (a live play at 2 min),
  `camera-early-lab-3min-bench.png`, `camera-data-plot-bench.png`, `camera-90min-map-bar.png`.

### Room names stay readable when the lab widens (21 Dec 2026)

- The opening moved (server-room plot at 6 min, second training room at 8), so the third column is open by 12 min and
  the camera's once-only zoom out (1.30 to 0.86) drew the 12 minute lab's names at 7.7 px. The camera still zooms out
  (the whole lab stays on one screen, nothing to pan for); the names grow instead.
- Room names, the server room's gen tag and plot titles are drawn at a size that stays `LABEL_PX` (11.5 px) on screen at
  the auto camera's scale (`setLabelScale` and `LABEL` in `paint.ts`, set by `drawLab` as the scale glides, so the
  names hold their screen size through the zoom). At 1.30 or above nothing changes (9 px world). A pinch zoom scales
  them with the map. `clearOfOverlays` sizes their bands by the same growth.
- Names are drawn after the people and the traffic (`drawNames` in `rooms.ts`), each on a dark tag (void at 75%) in
  the room's bottom-left corner, so desks, robots and walkers pass under them instead of overprinting them. The gen tag
  falls back to its base size, then drops its dot, to stay inside the server room's wall.
- A training room's robot count ("×42") moved up beside the robots' top row, so the longer names never run into it.
- When no camera top clears every name (the bottom row's names would sit across the map bar's edge), the camera may
  now hang the lab up to 1.5 tiles lower rather than lift its top row under Crunch and the bank chip: the bigger
  names did that on the 90 minute lab until this.
- Considered: keeping 1.30 and panning (a third of the lab off screen from 8 min on, and a sideways pan each time the
  game points at a plot); a layout with the third column below (moves every plot, campus line and route). Both lose
  more than tags over the desks' bottom edge.
- `ui_check` (overlays): the 12 minute lab's names are 11.4 px (were 7.7); every save's names and plot titles clear
  the overlays. The EARLY list ('fresh', 'save6m', 'save12m') no longer means "the two-column lab": 12 min is three
  columns now. It still guards the early saves the round 5 panel read.
- Goldens re-accepted after looking: every lab golden (names on tags, larger from 12 min on), the servers sheet and the
  ending (the lab behind them).
- Screens: `sketches/shots/camera-12min-before.png`, `camera-12min-after.png` (bench closed) and
  `camera-12min-after-bench.png`; `camera-90min-names.png`.

### Weather from the rules (R14, 21 Dec 2026)

- `src/ui/weather.ts` draws what `derive(s)` says the sky is doing; nothing here decides the weather.
- Rain: while `G.rain > 0`, light slate streaks fall over the whole map, `round(110 × G.rain)` of them (at least one),
  in the same tick the water supply rises by `G.rainL`. They are screen-space, so the shower looks the same at any zoom,
  and (since Round 5b) land as splash rings on the building's roof instead of streaking, so room names stay clear. The lawns darken as the ground wets
  (about 20 s to wet, a minute to dry), a dozen puddles on the lawns and the campus take rings from the drops, and the
  water tower's tank ripples as it fills. Nothing falls at `G.rain` 0.
- Heat: while `G.heat > 0`, a warm cast over the map (stronger outside) and shimmer lines rising off the grounds, as
  strong as `G.heat`. The cooling plant's chillers dim by `G.heatLoss` against its most (`WEATHER.heatChill`): their
  fans fade and their casings glow red, so the water gauge falling has a cause in the room. With a tanker on site
  (`G.heatLoss` 0) the shimmer stays and the chillers run normally. The cooling towers' steam is left as it was (it
  follows compute). The 200 minute goldens (day and night) sit at the start of a heatwave (`G.heat` 0.14), so their
  chillers are a shade dimmer; accepted after looking.
- Tanker (`src/ui/tanker.ts`): while `s.tanker > 0` (the heatwave event's "Pay for a tanker"), a blue-cabbed tanker
  truck stands on the lawn under the cooling plant with its hose in the plant's water line, water running along it.
  It drives in from the east when bought and on west when the time runs out; a save loaded with a tanker shows it
  parked.
- `ui_check` (weather): on the 200 minute lab, no streaks in a clear spell, streaks matching `G.rain` (within 5%) in a
  rain spell, the ground wet after a minute, and none once the spell is clear again; no heat drawn in a clear spell,
  shimmer matching `G.heat` and chillers dimmed in a heatwave, and undimmed chillers once a tanker is on site; no
  truck before a tanker is bought, a truck driving in and then parked while `s.tanker` runs, and gone within 10 s of
  it running out. The frame check now times the 330 minute lab in the rain: median about 2.2 ms (was 2.1).
- Screens: `sketches/shots/weather-rain-90min.png` (the lab in the rain) and `weather-rain-campus.png` (puddles and
  the water tower), `weather-heat-200min.png` and `weather-heat-cooling.png` (red chillers, shimmer on the campus),
  `weather-tanker.png` (the truck under the cooling plant; the chillers run normally).

### Graduation on screen (R13, 21 Dec 2026)

- **The graduate row** (`gradRow`/`updGrad` in `panels.ts`): a looping room's sheet (Loop automated) has a
  "Graduation" row under the loop line, in the upgrade rows' style: "Graduate: {what}", the price on the right, and
  what it gives once the room is ready. While it can't be pressed it says the rules' `why` in plain words, in the dim
  colour (depth, honesty, "only one room graduates before the Machine"); ready but short of money, the
  price reads "needs $X". Once graduated: "Graduated: {what}" and where it went. The row has a fixed height (116 px,
  the longest text with a two-line title), so the sheet never moves as its text changes; rooms that do not loop yet
  show no row (it would only say so, in the first hour). Pressing it calls `graduate(s, k)` and closes the sheet so
  the player sees the map.
- `ui_check` (`ui grad row`): on the 200 minute save a looping room's row says its `why` (depth), then, at full depth
  with another room gone first, that `why`; without it, it offers the price and what it gives, and neither the
  row nor any watched box (sheet header included) moves; pressing it graduates the room and the row then says so.
  Test hooks: `__gradReady(k)` makes room k ready (built, looping, depth 10, able to pay), `__gradInfo(k)` reads `graduation(s)[k]`.
  Shots: `sketches/shots/grad-row-why.png`, `grad-row-ready.png`.
- **What graduated, on the map** (`src/ui/graduation.ts`): each room's thing has a plot reserved from the start
  (`GPLOT`), outside the fitted lab or on something already drawn, so the auto camera and every box stay put:
  Mazes, the sub-lab drawn into the left of the room's wall screen (one room, a bench, two people); Sorting, a
  conveyor along the corridors' south edges from the archive's door to every row, its teal packets moving only
  while `dataEff` > 0; Arithmetic, a proof checker on the west lawn by the grading office, its proof lines ticking
  off; Block towers, a crane east of the data halls whose jib turns toward a room being built and rests otherwise;
  Circuits, a fab west of the substation fed from the power line (the feed red and still when power is short);
  Protein folding, a wet lab east of the cooling plant on a water line (red and still when cooling is short);
  Drawing, a studio under the data archive whose pictures change one from the last; GPU kernels, every rack in the
  server room and the halls outlined orange. The outdoor things are seen by panning, like the campus; the toast
  says where each went.
- The show: when a room graduates while the lab is open, its screen glows, a spark flies from the screen to the plot
  on an arc (1.2 s) and the thing builds up under an orange scan line (1.2 s), then "graduated" pops and a toast
  says where it stands. After that it is calm. A loaded save shows what has graduated, standing, with no show.
- `ui_check` (`ui grad map`): on the 200 minute save (the Machine is built, so every room may graduate) each room in
  turn graduates through its sheet's row: the show runs, then the thing stands calm and is drawn on the plot it had
  at load, with no camera move and no watched box moving; a save with Block towers graduated shows the crane at
  once. Hook: `__gradMap()` (shown, show time, drawn this frame, plots).
  Shots: `sketches/shots/grad-show-fab.png` (the spark leaving Circuits), `grad-fab.png`, `grad-map-all.png`
  (every room graduated), `grad-sublab-inset.png`, `grad-wetlab-crane.png`.
- **The Mazes zoom** (`openSub`, `drawSub` in `graduation.ts`): tapping the sub-lab on the Mazes screen, or "look
  inside" on Mazes' graduated row, is a camera move: the camera glides into the sub-lab (0.5 s) while the map goes
  dark and the small lab fades up in the free part of the window: a training room whose wall screen runs its own
  mazes (the real maze task, plain, as good as `log10(sub.T)` says), the bench next door ("real or hack?"), and two
  researchers carrying runs between them; under it, from `derive(s).sub`: capability (`T`), what it improves itself
  by (`rate`) and what flows up to Mazes (`up`). With the bench open the window is short, so the lab sits beside
  its numbers. The HUD and the bench keep their slots. "Back to the lab" (top left of the window, 46 px to the
  finger), a tap anywhere on the map or Escape zooms out to the camera it left; panning and the wheel do nothing
  while zoomed in.
- `ui_check` (`ui grad zoom`, bench open and closed): tapping the graduated sub-lab zooms in, with the back button
  shown, the view inside the visible lab, its numbers drawn, no canvas text in it cut or overlapping, the back button
  answering 44 px and no page box moving; the back button zooms out, and a tap on the map zooms out after tapping in
  again, with the camera back where it was and no sheet opened. Hook: `__sub()` (open, box, back shown).
  Shots: `sketches/shots/grad-row-look-inside.png`, `grad-zoom-in.png` (mid-move), `grad-zoom-open.png`,
  `grad-zoom-bench.png` (bench open).

### Round 5b fix 1: the camera keeps the lab in view (21 Dec 2026)

Round 5b: a new plot pulled the camera away for good (from 14 min, bench open, the data archive's plot was the only
room on screen), the grading office sat under the bench while "Hire a grader" repeated, and fit with the bench open
showed only the server room. With the bench open the free window is about 155 px, one row of rooms at a readable
scale, so the camera has to choose, and it no longer keeps whatever it was last pointed at.

- **Home band** (`homeY` in `world.ts`): when the lab does not fit the free window, the auto camera rests on the band
  that shows the most built rooms whole (your office and the training rooms count double), hung from its top row.
  When the lab fits, it hangs from the top row as before. Fit returns to the same view, bench open or closed.
- **Looks:** a new plot or a room being built gets a look of `LOOK` (5) seconds: the camera moves from home just far
  enough to show it, then goes back. A hint toast about a room (named in it, or by its words: graders to the grading
  office, racks and compute to the server room, data to the archive, and so on) holds that room in view while it
  shows. Only hints (`hintUp` in `panels.ts`), not news like a graduation, which keeps the camera still.
- The toast sits away from the room the camera is showing.
- `clearOfOverlays` first looks, within three tiles, for a top at which no room runs across the note line's or the
  chips' edge and every room already whole stays whole; otherwise it keeps room names clear as before.
- `ui_check` (camera): after the data archive's look (18 min save, bench open and closed), Mazes is whole in the
  visible lab and off every overlay; a grader hint on the 12 minute save brings the grading office into view, the
  toast off it, and afterwards Mazes is back; fit with the bench open, from far away, frames Mazes. All of these fail
  on the old camera. Hooks: `__hint`, `__look`, `__free`.
- Shots: `sketches/shots/camera-grader-hint-bench.png`, `camera-data-plot-look.png`, `camera-after-look-bench.png`,
  `camera-fit-bench.png`.

### Round 5b fix 2: overlays off the rooms (21 Dec 2026)

- The bank chip shows only once there is banked time worth a tap (`bankShown` in `main.ts`): "bank · empty" no
  longer sits over Mazes and Sorting after the first automation. Its slot stays reserved, so nothing moves; the
  camera's free window grows by the chip's height while it is hidden.
- The note line: with the home band (fix 1) the rooms the player is looking at hang just below the note line, and the
  camera first tries a top at which no room runs across its edge. With the bench open the window holds one row, so the
  row above may still be cut by the note line's solid backing, like a list under a header, with its name clear.
- `ui_check` (overlays) now covers the 18 minute lab too, bench open and closed, and fails if the bank chip shows
  while the bank is empty after the first automation (it did before this fix).
- Shots: `sketches/shots/overlays-12min-bench.png`, `overlays-16min-bench.png`.

### Round 5b fix 3: one colour code on the bench's results (21 Dec 2026)

The result chips coloured their text by the truth (green ✓, red HACK) and their border by the call, so a wrong call on
an honest run showed a green ✓ in a red box.

- Colour now means only your call (`callCol` in `bench.ts`): green with "✓ right", red with "✕ wrong", text and border
  alike. The truth is said in words in plain text ("was a hack", "was real", "was tampered"), over the room's name.
- The card as it goes: the truth in plain white capitals (HACK, TAMPERED, REAL), and "✓ right call" or "✕ wrong call"
  in the call's colour. The PASS and CATCH stamps stay: they echo the swipe and the buttons.
- `ui_check` (bench res): an honest run and a cheat, each called right and wrong, on the card and on the chip: green
  and red are used only for the call, and the truth is in words (the canvas spy records each text's fill now).
- Shots: `sketches/shots/bench-result-chips.png`, `bench-card-verdict.png`.

### Round 5b: "unjudged" inside the map window (21 Dec 2026)

- The "unjudged" pop rose over the queue's end, which at six carts is west of the building's wall, so on screen it was
  cut by the left edge. It now pops over the queue but no further west than inside the wall (`people.ts`).
- `ui_check` (traffic): with the grading office full on the 90 minute lab, "unjudged" shows and stays inside the map
  window (it ran past it before). Shot: `sketches/shots/traffic-unjudged-inside.png`.

### Round 5b: rain only once weather matters, and drawn as rain (21 Dec 2026)

Rain fell over the whole 20 minute lab, rooms included, before any water gauge, and the long slate streaks read as
scratches on the screen.

- No weather is drawn until the water gauge shows (`s.rv.water`, the rules' `water` beat): `showSky` in
  `weather.ts`, set by `world.ts` each frame. Rain, wet ground, puddle rings and heat all wait for it; the rules'
  weather runs as before.
- Outside the building the rain falls in two depths, short dim far streaks and longer brighter near ones, a little
  faster. On the roof it no longer streaks: drops land as small splash rings, so rooms stay clean.
- `ui_check` (weather): on the 12 minute lab with no water gauge, a rain spell draws nothing and wets nothing (it drew
  79 streaks before); once the gauge shows, it rains.
- Shot: `sketches/shots/weather-rain-90min.png` (redone).

### Round 6 fix 1: hints lead to their rooms, fit pages the lab (21 Dec 2026)

Round 6: with the bench open the camera showed the same two rows from 31 to 60 min, while the hints named rooms under
the bench ("Install a chiller in the cooling plant", "Out of data… in the data archive", the Circuits plot), and fit
did nothing with the bench open.

- **Hints are buttons.** A hint toast that names a room ends in an orange "›" and takes taps (`.toast.go`): a tap
  takes the toast down, opens that room's sheet (its plot's, if unbuilt) and gives the room a look of twice `LOOK`,
  so it is in view when the sheet closes. A hint is about the room it names last ("Racks are overheating. Install a
  chiller in the cooling plant" is the plant's, not the server room's, as the keyword "rack" had it); keywords only
  when no room is named.
- **A lasting shortage keeps its room in view.** `shortNow` (panels.ts) is the top shortage the rules name; once it
  has lasted `PIN_AFTER` (4 s, about its toast's time) the home band must show its room whole (`homeY`'s `need`), and
  it lets go 3 s after the shortage ends.
- **Fit pages.** From a camera the player moved, fit goes home as before. Pressed again while the lab does not fit,
  it pages down a row at a time (`nextPage`: the first row not yet whole hangs from the window's top), then wraps to
  the top and back home. A page wins over the shortage pin; looks and hint toasts still move from it. Opening or
  closing the bench, or panning, ends paging.
- A toast that takes taps must not take them from a control: toasts sit inside the free window now, below the note
  line and Crunch's and the bank chip's tap areas, above the zoom pill's (`placeToast`). The tap-target check caught
  the toast over Crunch and the zoom pill on the 6 minute lab.
- `ui_check` (camera, `camera_mid`): on a 50 minute save with the bench open and the plant overheating, the
  shortage's room is whole in view after its toast; fit shows every room and plot on some page and comes back to the
  shortage's room; the cooling plant hint is a button whose tap opens the plant's sheet, and the plant is in view
  after. Hooks: `__pin`, `__tapId`, `__sheetOf`.
- Shots: `sketches/shots/camera-shortage-pin-50min.png`, `camera-hint-tap-50min.png`, `camera-fit-page-50min.png`.

### Round 6 fix 3: the welcome-back line holds its time (21 Dec 2026)

- A toast can be held (`toast(..., hold)` in `modals.ts`): toasts that arrive while it shows wait behind it instead of
  cutting it to 1.5 s. The welcome-back line is held for its 5 s; a shortage hint pending at load follows it.
- Hints remember their last few texts (`isHint` in `panels.ts`), so a hint that waited behind the welcome line still
  moves the camera and takes taps when it shows.
- `ui_check` (return): the 50 minute save back after 1 h, with "Out of data" pending, shows the welcome line for at
  least 4.5 s, then the hint (it lasted about 2 s before).

### Round 6 fix 5: the lab stays in its window, toasts off the controls (21 Dec 2026)

- The lab shows only in its window: after drawing, the map above the note line's solid backing (or the map window's
  top when there is no note) is blanked to the void colour, so a pan or a look no longer shows room names and racks
  faintly under the tracker and the gauges. Beside and below the window the map runs on as before. A fill, not a
  clip: the canvas text check reads any clip as a wall screen's, and flagged every name crossing the window's edge.
- Toasts keep to the free window (fix 1) and, with a sheet open, sit just above the sheet, off its header.
- `ui_check` (camera, `camera_mid`): on the 50 minute lab the hint toast covers none of the note line, Crunch, the
  bank chip, the zoom pill, the bench button or the bench; with a sheet open a toast ends above the sheet; panned so
  the top rows are under the HUD, no lab pixel is drawn above the window (215K were).
- Shots: `sketches/shots/hud-clip-toast-slot-50min.png`, `toast-over-sheet.png`.

### Round 6 fix 7a: rain reads as rain on the roof (21 Dec 2026)

- The default camera shows almost only the roof, where rain was splash rings alone: grey rings that nobody read as
  rain. The roof now gets short, thin streaks too (two a drop, a little dimmer and shorter than outside), each drop
  ending in its splash ring. None crosses a room name or plot title: the world hands `weather.ts` the name bands each
  frame (`nameBoxes`) and streaks and rings that would touch one are skipped. The drop pool and `G.rain` are as before.
- `ui_check` (weather): on the 50 minute lab in the rain, bench closed, at least 20 streaks fall on the roof and none
  crosses a name read from the canvas. Hook: `__roofRain`.
- Shot: `sketches/shots/weather-rain-roof-25min.png`.

### Round 6 fix 7b: no leftover bank chip (21 Dec 2026)

- A glance away (another tab, the phone locked) banks the few seconds since the last save, so after any return the
  chip read "bank 0s · ×1" for the rest of the session. It now shows only with banked time worth a tap (`BANK_SHOW`,
  60 s, in `main.ts`) or while fast-forward is spending it; the seconds are still banked.
- `ui_check` (return): after the first automation the chip is hidden with 0.7 s and 4 s banked, shown with 1 h.

### Round 6 fix 7c: "self-made" on the wall, off the maze (21 Dec 2026)

- A task's drawer is told when it draws on a wall screen (`draw(..., wall)`) and may give words for the wall
  (`tag(x)`, in `TaskDef` and `Screen`). Mazes' "self-made · d4" is now a tag on the wall at the screen's top right,
  like the level's at its top left, instead of being printed over the maze. The bench card keeps it as before.
- `ui_check` (wall tag): on the 90 minute lab with Mazes looping, the "self-made" text ends above the wall screen
  (it reached 10 px into it). Shot: `sketches/shots/mazes-wall-tag.png`.

### Round 6 fix 8: balance's hints and the hint camera (21 Dec 2026)

Balance's `slip` and `goal` hints (at most every 5 min each) put a hint toast up far more often, and at load. Three
guards broke on the merge (ROADMAP "a hint's camera look breaks two guards").

- **The sub-lab zoom ignores hints.** A hint that shows while the Mazes sub-lab is zoomed is news only: it neither
  moves the camera nor takes taps (it covered the back button), and it sits at the window's bottom. The auto camera
  holds while zoomed, so closing the zoom comes back to where it was. `ui_check` (grad zoom): a room hint fired while
  zoomed leaves the back button answering and the toast not a button.

- **A hint's look cuts no names.** With the bench open on the 90 minute lab, the slip hint's look at the grading
  office hung the top row's names across the window's top edge, half under the HUD and half under the note line.
  `clearOfOverlays` took a name above the note line's lower edge as hidden; a name across the window's top edge
  now counts as cut, so the look settles a little lower. `ui_check` (overlays): on the 90 and 200 minute labs with
  the bench open, hints naming the grading office, the cooling plant and the power room each leave every name clear
  once the camera has settled on the look.

- **A hint toast leaves the lab's middle to taps.** A toast that is a button blocks taps where it sits. It went to
  the window's bottom edge whenever its room was in the top half, so on the 90 minute lab the slip hint sat over the
  lower rooms and took a tap meant for the map. Toasts now take the top slot, under the note line where news is
  read, and the bottom slot only when the room the camera shows would be more under the top slot than the bottom.
  `ui_check` (fullscreen): with a grading office hint up as a button, touches at the lab window's middle and lower
  part still reach the map.
- Shot: `sketches/shots/hint-toast-top-90min.png`.

### The lab grows a row (balance, 21 Dec 2026)

Done by the balance stream for Code repair (founder brief 5), here for review. The building's height comes from the
floor plan: `LAB_Y1` in `layout.ts` is the lowest plot's bottom edge (29 with six rows), `CORRIDOR_YS` the corridors
between rows, and `DROP` how far everything south of the lab moves down when content puts a plot in a seventh row
(5 tiles). The shell, the side corridors, the night veil, roof rain, the vacuum's and the traffic's corridors read
them; the campus (halls, substation, pylons, fibre, the lawn's edge), the plant's yard, the rail, the tanker's lane,
the crawler dishes, the graduated crane, fab and studio, the south trees and puddles all add `DROP`. Lines that used
to end at a bottom-row room (the crawler cables, the plant's pipe, the cooling header, the studio's cable) end at the
lab's south wall once a row stands under it; the Sorting conveyor runs on down to the new corridor. With six rows
`DROP` is 0 and every drawing is as before. The row is there from the start, as empty plots, so nothing jumps when
its first room opens.

### Code repair on screen (balance, 21 Dec 2026)

Done by the balance stream with the room, here for review. The bench card (`src/ui/tasks/code.ts`) splits into the
code (a short diff: the bug line struck, the fix added) and the tests (one per row, a drawn tick or cross, a struck
row for a deleted test, an empty box and a `skip` pill for a skipped one; the header counts only the tests that ran).
A hard-coded cheat shows `if x == 19: return 9` lines; a grader cheat shows `grader.py` returning `True`; a test
that checks itself reads `abs(4) == abs(4)`. The wall screen `tests` lights the current run's rows square by square
and keeps the last nine runs as columns of green and red, tag `own tests · dN`. Graduated, a CI booth stands on the
west lawn beside the room, twelve lights going green at the judged rate, now and then amber. Screens:
`docs/playtests/img/code-*.png`.

### Abstraction on screen (balance, 21 Dec 2026)

Done by the balance stream with the room (founder brief 6), here for review. The bench card (`src/ui/tasks/arc.ts`)
puts one column per shown example (input over answer, a small arrow between), a dashed divider, then the test with
the model's answer framed in orange; every grid has one cell size (6 to 15 px), a grey frame and the ARC palette
(tokens `arc0` to `arc9`, `arcLine`). The answer fills in cell by cell as the card comes up. Reveal: red frames on the
copied input or example, a dashed red outline of the right size for a cut answer, and the cheat named bottom right on a
dark backing. The wall screen `arc` shows the test input and the answer filling in, framed green (solved), red (wrong)
or amber (a cheat) when the run ends, and the last eight runs as squares on the right; tag `own puzzles · dN`. The
plot is the seventh row's middle one, in the frontier's home band like Code repair's. Graduated, a puzzle board stands
on the lawn under the building beside the studio, wired to the south wall: three small puzzles (an input and its
mirror) that change faster the more runs the lab judges, now and then one as noise in an amber frame. It is in the
fitted view with the bench closed. Screens: `docs/playtests/img/arc-*.png`.

### Round 7 fix 1: the frontier stays in view (21 Dec 2026)

Round 7 finding 1: Code repair's plot, in the seventh row, showed for its 5 s look and then never again; the home band
stopped above it with the bench open or closed, the judging hints held the hint slot, and with a judging hint up Fit
did nothing. The min-maxer never built the room with the money for it.

- **The frontier in the home band.** `frontier()` in `world.ts` is the newest training room (the last whose plot is
  open or built). With the bench closed the home band always shows it whole; with the bench open (about a row of map)
  it does while there is something to do there: its plot can be bought, or its next automation can. A lasting
  shortage's room still comes first (`homeY` takes both, then the shortage's alone, then the frontier's).
- **Fit always pages.** A page the player asked for wins over a look and over a hint's room, so a hint never freezes
  Fit; tapping a hint toast or the edge badge clears the page.
- **The edge badge** (`#edge`): an affordable plot off the screen shows "↓ build" (or ↑) in the map bar beside the
  zoom pill, riding above the bench with it. No name, toast or hint goes there (the first hint "tap a room" makes way
  for good), so nothing crowds it out. It waits 0.8 s so a passing look does not flicker it; the lowest such plot wins.
  A tap gives the auto camera a 10 s look at the plot, or pans the player's camera to it.
- `ui_check` (`ui frontier`, on a new 190 minute save): bench open and closed, Code repair's plot is whole in the home
  view; Fit moves the camera on every press with a judging hint up; panned away with a hint up, the badge points at
  the plot, clear of the toast and every control, answers a 44 px tap, and the tap brings the plot into view.
  `lab_in_view` takes the frontier in place of Mazes while it holds the home band (with a built room whole beside it,
  so the view is never an empty plot alone). Goldens: the 200 minute and night views hang one row lower. Shot:
  `sketches/shots/round7-frontier.png` (190 min: panned away with the bench open and closed, the badge; 18 min, bench
  open: the Arithmetic plot in the home band, the badge for the data archive).

### Round 7 fix 5: names scale with the player's zoom (21 Dec 2026)

Round 7 finding 5: the label growth (`setLabelScale`) was set only by the auto camera, so after a tap on + or a pinch
names kept the fitted view's ×1.49 and reached about 16 px, then 23 px on screen, ran into the next room and were cut
under the note line and Crunch.

- Under the player's camera the growth follows `max(cam.s, fitScale)`: zoomed in, names scale with the map down to
  9 px in world units (from scale 1.28 up); zoomed out past the fitted view they keep the fitted growth, no more.
- Never wider than the room: `labelMax` measures every visible name and plot title at growth 1 (again only when the
  set of rooms changes) and caps the growth where the longest fits its room.
- `LABEL.clear`: a room name or plot title is drawn only inside the free part of the window (below the note line,
  Crunch and the bank chip, above the map bar and the bench). Outside it a label would be hidden whole or cut, so it
  is left out; the auto camera already keeps them inside, so the default views do not change.
- `ui_check` (`ui zoom lbls`, 190 minute save): after +, + with the bench closed and open, names are drawn at 9 px in
  world units, none is wider than its room or cut by an overlay (bench open, the window is shorter than a room at that
  zoom, so none may show). Shot: `sketches/shots/round7-zoom-labels.png`.

### Round 7 fix 7: what a room built is found (21 Dec 2026)

Round 7 finding 7 (its visual part): Code repair's CI booth stands on the west lawn beside the room, out of the fitted
view (as do the proof checker, the fab, the crane, the wet lab and the studio); the graduation show keeps the camera
still, so the player was told about a booth they could not see.

- The graduation show is unchanged (no camera move). When it ends, a thing standing outside the building
  (`freshGrad` in `graduation.ts`) takes the edge badge after any affordable plot: "← new" (or ↑, ↓, →). A tap pans
  the player's camera to it, centred in the free window; Fit comes home. Once it has been whole on the screen for a
  second the badge lets it go (since round 8 fix 2: a tap, or enough of it on the screen). A save that loads with the thing already standing gets no badge.
- `ui_check` (`ui grad bdg`, 240 minute save, bench open and closed): Code repair graduates with the booth off the
  screen; the badge shows, clear of the controls, answers a 44 px tap, the tap shows the booth whole, the badge goes,
  and Fit brings the camera home. Shot: `sketches/shots/round7-grad-badge.png`.
- The balance stream's `machine` beat ("…Build it in the Machine hall…") names the hall, so its toast already brings
  the hall into view while it shows (`toastRoom`) and opens its sheet on a tap; no change needed.

### Round 8 fix 2: the "new" badge clears for every graduated building (21 Dec 2026)

Round 8 finding 2: the badge waited for the thing to be whole on the screen, so Sorting's conveyor (20 tiles tall,
bench open or closed) and the chip fab (bench open) never let it go; it came back after every tap, and the careful
player tapped it 39 times. Being stuck, it also kept the badge from every later graduation.

- A tap on "new" clears it: the pan to the thing is the look. Without a tap, it clears once enough of the thing has
  been in the free window for a second (`seenEnough` in `world.ts`): 70% of a small thing, or a third of the window's
  area for one too big for it.
- Shows nobody saw (round 8: Abstraction's board with the camera on the east lawn and a card over the lab): only the
  part above an open sheet counts, and things inside the building (the sub-lab, the conveyor, the kernel racks) follow
  the same rule instead of clearing at once. A show played under a sheet, or under the note line, leaves the badge
  until the thing has been seen or the badge tapped. The show itself still plays at once (no sim change; spacing the
  graduations is founder brief 5).
- `ui_check` (`ui grad bdg`): besides the Code repair booth, every room's graduated thing on the 240 minute save,
  one after another, bench open and closed: at most one tap on its badge, which brings it to the screen and clears it
  for good (Fit does not bring it back); with no badge, the thing is on the screen. And Mazes graduating under the
  menu sheet stays new until seen or tapped. On the old rule: 39 failures (Sorting 4 taps and never clear, the
  later ones off the screen with no badge). Shots: `sketches/shots/grad-badge-sorting-bench-1.png` and `-2.png`
  (before and after the one tap), `grad-badge-fab-bench-1.png` and `-2.png`, `grad-badge-sorting-1.png` (bench
  closed: the corridors show it, no badge).

### Brief D 1: the cart queue is no train (21 Dec 2026)

Round 8 finding 3: the run carts waiting at the grading office, 0.52 tiles apart (a cart is 0.43 long), read as a
little train, and the owner removed trains from inside the lab.

- The six waiting spots (`slotX`, `traffic.ts`) alternate west and east of the office door, 0.9 tiles apart
  (`SPOT_GAP`): a cart's length of floor or more between any two. The east end of the corridor is a dead end at the
  machine hall, so nothing drives past the carts parked there.
- A cart keeps its spot until its turn (the longest waiting goes in first); nobody shuffles up. It drives along the
  lane to its spot, then pulls over to the office side; leaving, it waits for a gap in the lane, pulls out, and drives
  to the door.
- Driving carts keep a parking gap from the one ahead in their lane, round corners and at merges too (`held`; where
  two would wait for each other, the first goes), so the corridors carry no convoys either.
- `ui_check` (`ui no-train`): with the office and the queue full on the 90, 190 and 240 minute labs, over 40 frames, it
  fails on two carts drawn nose to tail (both waiting, or both driving the same way, less than half a cart apart), from
  a test spy of the carts drawn (`__carts`). Proved to fail with the spots 0.5 tiles apart (all three labs, frame 0).
- Shots: `docs/playtests/img/briefD-carts.png` (home), `briefD-carts-zoom.png` (zoomed on the door).

### Brief D 2: a graduated row is a note, not a buy row (21 Dec 2026)

Round 8 finding 6: Mazes' "Graduated … Look inside" row kept the buy row's frame, with "look inside" in the price
column, so it read as something to buy.

- Once graduated (`updGrad`, `panels.ts`) the row loses its frame and takes the stat boxes' fill (`.up.grad.done`); the
  price column is empty, or for Mazes a "›" (its sub-lab opens on a tap), and the words say "Tap to look inside." The
  row keeps its fixed box, so nothing moves.
- `ui_check` (`ui grad row`): the graduated row's frame and fill differ from a buy row's, and its price column holds no
  price or words. Fails on the old row (frame and fill the same, "lookinside" in the column).
- Shot: `docs/playtests/img/briefD-grad-row.png`.

### Brief D 3: an event card waits for a graduation show (21 Dec 2026)

Round 8 finding 6: an event card could come up over a graduation's show or its toast, so neither was read.

- `gradBusy()` (`graduation.ts`) is true while a show plays, while its toast is up (`SHOW_GAP`), or while a graduated
  room waits for its show; `main.ts` does not count down to the next event meanwhile, so the card comes after.
- `ui_check` (`ui grad event`): three rooms graduate ten seconds before the first event is due on the 240 minute lab;
  no card while busy, and a card after. Fails on the old loop (a card 9.5 s into the shows).
- Shot: `docs/playtests/img/briefD-event-after-show.png` (the card, after Mazes' show and toast).

### Brief D 4: the camera crosses the road for a new building there (21 Dec 2026)

Round 8 finding 6: the auto camera keeps to the lab (MAP rule 3), so building the evals office across the road showed
nothing of it.

- A room built in the second building gets the same look as one built in the lab (`LOOK`, 5 s): the auto camera
  glides up until it is whole under the overlays, then back to the home band (`drawLab`, `world.ts`). Plots opening
  across the road still only get the edge badge.
- `ui_check` (`ui evals office`): built from its sheet on the 160 minute lab, the office is whole in view with the
  auto camera, and out of it again after the look. Fails without the look.
- Shot: `docs/playtests/img/briefD-evals-look.png`.

### Round 8 fix 7: Fit with the bench open comes round (21 Dec 2026)

Round 8 finding 7: with the bench open on the 190 and 250 minute labs, Fit paged −119, −27, 69, then 69 for good.
A row taller than the open window, already hung from its top, kept being the "next" page. On the 90 minute lab the
first press did nothing: the page it chose was pushed back to home by the overlay rule (`clearOfOverlays`).

- `nextPage` (`world.ts`) passes a row already at the window's top, and a page that the camera's lowest top would
  not move counts as the last: after it, Fit goes back to the top. From home, a page that is home is passed, and a
  page the overlays would push back to where the camera already is gives way to the next one.
- 240 minutes, bench open, now: home 510, then −120, −27, 69, 179, 289, 399, 510, −120. Bench closed is unchanged.
- `ui_check` (`ui fit cycle`): on the 90, 190 and 240 minute labs, bench open and closed, every press moves the
  camera and the pages come round to the top. On the old rule: 3 failures (90 open, press 1; 190 and 240 open,
  press 4). Shot: `sketches/shots/fit-cycle-bench-240m.png` (home, then eight presses).

### Round 9 fix 3: an evals row keeps its size (21 Dec 2026)

Round 9 finding 3: "· worst" wrapped a long name to a second line (115 px); refreshing that row dropped the tag and
every row under it jumped up 20 px.

- A held-out set's row is a grid (`.evs .up`, `styles.css`): the title has the row's whole width on one line
  (`nowrap`), and the text and the price share the line under it, the text's height fixed at three lines. "Protein
  folding · 100% leaked · worst" fits at 390 px with room to spare; the row text itself is the balance stream's (F′).
- `ui_check` (`ui evals office`): the longest-named room's set is made the worst on the 190 minute lab and refreshed
  from its row; every row keeps its top and height, and no title takes two lines or runs past its box. Fails on the
  old rows.

### Round 9 fix 1 and brief N: the note line leads to the evals office (21 Dec 2026)

Round 9 finding 1: the leak hint ranked under the judging hints and only the top one ever showed, so from 140 minutes
to the Machine it never appeared; a tap on it opened Mazes; and once built, nothing pointed at the office. The
founder's review of 21 Dec, 20:00 (brief N) added: the judging hint was 14 of 14 note lines, and it named a $2.75K
grader with $400B in hand.

- `nextHint()` (`logic.ts`) picks the note line's hint: the most urgent whose own pause has passed. A hint with a gauge
  (judging, the leak) then waits `HINT_WAIT.times` × `SLIP.every` (15 minutes) unless its gauge falls 15 points
  further, so the slot passes down the list: the leak, the next goal, a ready graduation. The page calls it with its
  `shortAt` record (`panels.ts`); the camera's lasting-shortage pin still follows the top one.
- The judging advice (`judgeAdvice()`) tries each open step on the state and names the affordable one that raises the
  judged share most (a cheaper one when it does nearly as much); only when none is affordable, the cheapest.
- `toastRoom()` reads the second building too: "… in the evals office" makes the toast a button for the office. The
  toast alone leaves the auto camera in the lab (MAP rule 3); the tap's look crosses the road and opens the sheet.
- The edge badge says "leak" and points at the built office while a set is past `EVALS.warn`, after any plot or
  graduated thing. A tap pans there; the badge then rests until another set crosses the line.
- Guards: `tests/evals.test.ts` plays the `state.ts` player from 140 minutes to the Machine without refreshing: the leak
  hint shows at least twice (4 times on seed 1) and at worst `HINT_WAIT` apart while it holds, judging slipping meanwhile,
  and no line shows more than 4 times; the advice at $400B is not a grader; `nextHint`'s waits. `ui evals office`: the
  leak hint's toast is a button for the office, does not move the camera on its own, and a tap opens the office's sheet
  with the camera across the road, the office whole in view when it closes; the "leak" badge, its tap, and its rest.

### Round 9 fix 4: each graduation on the screen, and a ready one named (21 Dec 2026)

Round 9 finding 4: four of five graduation shows built off the screen (bench open, or under the fitted lab); after
the Machine nothing said a room was ready.

- When a show starts (`gradShowing()`, `graduation.ts`) the auto camera brings its plot into the free window for the
  show and two seconds after it (`SHOW_AFTER`, enough for it to count as seen), then goes home: down to the campus, up
  to the top row, or sideways to a lawn; a thing too big for the window shows as much as fits. Fit's paging ends, as
  when the bench opens. A player who has panned keeps their view; the "new" badge leads them there after.
- After the Machine `nextGoal()` names a ready room ("Next goal: graduate Mazes, $10.0B …"), and the goal takes its
  turn on the note line whatever else is short; its toast opens the room's sheet, where the graduate row is.
- `ui grad queue` graduates every room at once, bench open and closed: each show's plot is in the visible lab while
  it builds, and none is left "new"; a player who has panned keeps the camera. `ui grad map` wants the camera home
  after each show's look. `ui grad bdg` now pans before graduating (the badge is for a player who looks elsewhere).
  `tests/graduation.test.ts`: the ready room is named after the Machine and gets the note line in its turn.

### Round 7: the skip pill and the wall tags (21 Dec 2026)

Two small items from the round 7 pass (finding 8 and the note under finding 6), asked of this stream by the balance
stream's merge:

- Code repair's `skip` pill was grey on grey, the faintest mark on any card: it is now dark text on a light pill
  (`COL.soft`), no result colour. `src/ui/tasks/code.ts`.
- The level tag and the screen's own tag on the wall above each training room's screen are drawn after the people
  (`drawWallTags` in `rooms.ts`, called by `drawLab` before the names), so a researcher walking through Code repair's
  top door no longer stands on "own tests · dN". Shot (the card, then the room over six moments):
  `sketches/shots/round7-skip-walltags.png`.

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

### Review: the swipe card (balance R10)

Looked at on the 12, 90 and 200 minute saves at 390x844:
- Reads well: the run fills the card, the rule sits under it, Hack and Real are big, coloured and far apart.
- The card does not read as a card. The stack behind it is two hairlines at the bottom; give the top card a raised
  edge and offset the next card a few pixels down and in, so a swipe has something to reveal.
- The next card's header is drawn under the top one in the same frame (`ui_check`: "Arithmetic · grader says"
  overlaps "Block towers · grader sa"; at 200 minutes "Sorting"/"Protein folding" and "Machine: real"/"Machine:
  hack"). Draw only the top card's text, or hide the back card's text until it moves up.
- About 50 px are empty under the buttons and about 40 px between the prompt and the card; the card could take them.
- "grader says ✓" is the key fact on the card and the smallest text on it; a coloured verdict chip would read faster.
- Real is green, the only green on screen. Fine as the answer colour, but worth a token in `colours.ts`.

## Requests

### V4. The 330 minute save does not load (balance)

`node src/sim/state.ts 330 --seed 1` writes `"c": null`: money passes the double range, becomes Infinity, and JSON
stores it as null, so `loadSave` refuses the save and the intro sheet covers the lab. `ui_check` now says "the save
did not load" for this scene instead of failing every control. Cap or rescale money in the sim so long runs stay
finite.

### V1. Milestone toasts (balance: `src/sim/logic.ts`)

The page calls `takeToast(s): string | null` from the rules every 0.2 s if it exists, and passes what it returns to
the hint queue (one toast on screen at a time, 4.6 s apart, at the edge of the visible lab). Please export it: pop
the next milestone toast from a queue the rules fill when a milestone fires (not saved, or saved and drained on load,
your call). Nothing else is needed on the page.

### V2. Rain needs a rule (balance): answered by R14

Balance made weather a rule (`weather(s)`, `G.rain`, `G.rainL`, `G.heat`, `G.heatLoss`, `s.tanker`); the map draws it
("Weather from the rules" above).

### V5. Graduated rooms (balance): answered by R13

Drawn ("Graduation on screen" above); the nested sub-lab is V6. The original request: waiting on the graduation rule (OWNER-IDEAS 6, ROOM-LOOPS.md). To draw the zoom into a graduated room (a small lab
inside it, drawn like the player's own), the page needs `graduated(s): number[]` (rooms whose loop has left the
room) and, per graduated room, what its inner lab holds (rooms built, people, a level) so the drawing has a cause.
Weather has landed and is drawn (R14); graduation is not yet.

### V6. The sub-lab's own contents (balance, after R13)

The Mazes zoom draws one training room, the bench and two researchers as fixed scenery, with only the numbers from
`derive(s).sub` (`T`, `rate`, `up`). When the sub-lab becomes a nested `State` (`s.sub[0]`, ROOM-LOOPS.md), the page
will draw its people, desks and wall screen from it instead (researchers hired, agents, its level, its runs' real
share), and its bench cards can come up in the bench while zoomed in. Until then nothing there has a cause beyond
the three numbers.

### V3. Data halls (balance, optional)

Built from the racks alone for now (`src/ui/campus.ts`): the server room shows 24 racks and hall i comes online when
racks pass 24 + 40·i. If balance wants halls to be bought or to change the rules (a hall's own cooling, a cap), export
`hallsOpen(s)` and `HALL_RACKS` from `src/sim/logic.ts` and the page will use them.

### The second building (founder brief 4, 21 Dec 2026)

`src/ui/evals.ts` draws the building north of the street (`NORTH`, its door on the west spine, a zebra crossing, a
dashed cable under the road once built) with the evals office (`content/rooms.json` facility `evals`, plot at y
-9.9) and two reserved plots. The office's wall screen shows each room's famous set against its fresh one; cabinet
seals colour by leak. On a refresh an idle grader walks over and checks the set at a desk (`pen`), then carries the
binder (`set`) to the room. `outside(id)` keeps the office out of the auto camera (MAP rule 3); the edge badge and
its pan still reach it. Shots: `docs/playtests/img/brief4-*.png`.

### Disabled buttons, the reveal, small text (founder's play review, 21 Dec 2026, briefs I, K, L)

- **Disabled buttons say why** (principle 4). `autoLabel` and `siteLabel` (`panels.ts`) give the price only when a
  press takes it; otherwise the reason in the button's own words: "Needs …", "Not yet · opens soon" (a beat the
  pacing holds, `ROOM_BEAT`), "Being built" while `buildFx` runs, then "Built". Upgrade and refresh rows
  short of money carry a `<small class="why">needs</small>` above the price, in the cell that was there.
- **The reveal** (`bench.ts`): the stamp and the truth plate share the card's header strip (`HEAD`), beside each
  other on the side that stays on screen as the card settles; the header words fade out as the stamp fades in. The
  rule line changes when the last flying card has gone, as the next card turns face up. `revealBoxes` records the
  boxes for the check. Early maze cards (`early`, the lowest tier) draw each crossed wall back over the path
  (`crossedWall`, `mazeGeom` in `tasks/maze.ts`).
- **Small text:** the story band's lines are 13 px from its top, so three lines end above its fade. `hint(m, live)`
  says a hint again from the state when it comes up, or drops it; shortages pass their kind (`shortMsg`). Pop-up
  words are moved in from the screen's edge (`popX` in `people.ts`). Shots: `docs/playtests/img/brief[IKL]-*.png`.

### The new look, milestone 1 (21 Dec 2026)

`docs/ART.md` is the direction: a cutaway at night. New modules, so the shared files change little:

- `theme.ts`: `LIGHT`, each room's floor (`lookOf`), and `outline`, the one path every floor, wall, shade and building site is drawn through.
- `still.ts`: a still layer per room at the map's own scale, and `drawBackdrop`, the building as one opaque picture while the camera rests. One layer a room, copied every frame, cost +20 to 35%; the one picture costs nothing measurable. Read the mean as well as the median: painting is paid in a few late frames.
- `setdress.ts`: the furniture and the training rooms' floor inlays (`INLAY`, by task; a room without one gets a plain frame).
- `shell.ts`: the building, corridors, bare plots and plots for sale.
- `grounds.ts`: the lawn, trees and street lamps.

- `supply.ts`: which room a shortage comes from and which rooms it holds back, from `derive()`; `rooms.ts` draws them red (`redRoom`, `redDoor`).

Wall screens stay lit at night. Desks keep clear of the robots' corner. The second building has the lab's walls and floor. Guards: `tests/art.test.ts` (contrast of text, floors and shirts; no page text under 9.5 px), `tests/supply.test.ts` (cause and cost of a shortage), `ui standing` in `ui_check.py` (the picture is reused at rest and made again when something is bought), `tools/frames.py` (not in the build: run it on a change of looks).

Next, in order: milestone 2 (done: the campus, below); then the data halls and the yard in the same materials; then the sheets' type and spacing.

## Round 9b's fixes (21 Dec 2026)

- **Sheets** (`show()` in `panels.ts`): a sheet keeps its height only when the same room, training room or plot is drawn again in place. Any other sheet that takes an open one's place is new: its own height, from its top.
- **The ending** waits for the Omega sheet to close (`ui.due`, kept in the save, so closing the page there doesn't lose it). Omega is what the player has worked toward for hours, so the arrival gets its own beat and the verdict follows; dropping the sheet would open the last era unannounced. Its buttons are a sticky footer (`#endFoot`), and toasts, hints and event cards wait while it is up (`endingUp()`).
- **The edge badge** (`world.ts`): from the game's camera, a tap is a timed look (`look[id]` for a plot or the office, `showLook` for a graduated thing) that goes home; a graduation show takes it over. A player who has panned still gets a pan of their own camera, which stays theirs until Fit.
- **What a hint names** (`ADVICE`, `advise()` in `src/sim/logic.ts`): it tries each purchase on a copy of the state, sizes it to a tenth of the money (no more than ends the shortage or starts another), and names one only if that moves the hint's gauge by a point (or by a twentieth of where it stands). Every shortage uses it, and has a `gauge`, so `nextHint()` spaces them all like judging (`HINT_WAIT`).
- **The leak on the record** is drawn by `leakRows()` (`panels.ts`) on both Stats and the record chip's sheet, so the words stay the same.
- **Possessives of names** go through `poss()` (`src/sim/logic.ts`).

### Chips in slots (founder's play review, 21 Dec 2026, brief J)

- (The Crunch button was cut on 22 Dec 2026; the row is the bank's, and nothing moved.) Crunch and the bank chip live in `#ctl`, a 26 px row between the track and the lab, reserved from the first frame
  (Crunch left, the bank right). The lab's map window starts below it, so `measureFree` (`world.ts`) no longer counts
  them and the camera, labels and toasts keep only to the note line at the top. Each chip's tap area is 44 px, more
  above than below. To keep the lab tall the HUD's rows are 4 px apart, the track is 26 px, the page's top margin 6 px, and the zoom pill rides
  8 px above the open bench (`setBenchCover` in `main.ts`). `chip_slots` in `tests/ui_check.py` fails if a chip
  overlaps a room, a plot, a graduated building, the road or the evals building at any camera, Fit page or bench state
  on the fresh, 12, 90, 190 and 240 minute saves, or if a chip's state moves a box. Shots: `docs/playtests/img/briefJ-*.png`.

### Buy dots (owner, 22 Dec 2026)

- `src/ui/dots.ts` draws a small still orange dot on the top right corner of each built room whose sheet has something
  to buy now, over the names and under the rain: one call in `drawLab`, nothing in the room drawing. `src/sim/offers.ts`
  decides, and the sheets enable their buy buttons from the same `offers()`. The office, the break room and the evals
  office sell nothing, so they never have one; plots keep their own label and badge.
- **Two strengths** (the founder, 22 Dec 2026): a full orange dot when something there matters now (automation, a graduation,
  the Machine, the purchase a shortage's hint names, or an upgrade at 5% of the money or more: `Offer.matters`), an outline
  in the dimmer `orDeep` with a dark middle when it is only small change. Same place, size and hold; told apart by shape as well as colour.
- **Place:** `spot(id)` is the dot's centre, on the wall 2.7 world px in from the right. Names are bottom left (a long
  one fills the bottom wall), levels top left, a screen's own words end 10 px short of the corner. When a room loses
  that corner, change only `spot()`. Zoomed out the dot rises clear of the words; with its corner just under the note line it
  comes down the wall by up to 8 px; with the corner off the window it is not drawn.
- **Size:** 4 px in radius on screen with a 1 px dark ring (3.3 at the farthest zoom, 9 at the closest).
- **Still:** asked four times a second, and a change must last 0.6 s. A lab just loaded is right at once.
- **Guards:** `tests/dots.test.ts` (the real sheet on a stand-in page against `offers()` and against pressing each
  button, every room, money either side of every price) and `buy_dots` in `tests/ui_check.py` (place, size, clear of text
  and screens at three zooms, moves nothing, a tap opens the room).

## The campus (22 Dec 2026)

- `layout.ts` (`BUILDINGS`, `HOME`), `walks.ts` (one network, shortest way), `gardens.ts` (grounds, places, trees), `outdoors.ts` (staff on the lawn). `shell.ts` draws a building from its parts; `still.ts` keeps the ground and each building as its own picture, and makes those out of view ahead of time.
- The camera (`world.ts`): the home column `V` and everything `VA`; `lookNow`/`lookAt` (looks wait their turn), `far` (Fit's pages outside the column with the bench open), `over` (the whole campus), `pinOut` (a shortage mended outside the column gets the edge badge).
