# Lab sketches

New lab visuals, built outside the game while the UI is being ported to TypeScript. Each file is a self-contained drawing module the port can adopt as is: pure draw functions that take `(ctx, coords, a small typed state slice, t)`, draw in **world px** (the lab's own coordinates, `TS` = 22 px per tile, `LAY` from `ui.html`) and use only the colour tokens in `palette.ts`.

```mermaid
flowchart LR
  P["palette.ts<br/>COL copy, alpha(), fonts"] --> G["geom.ts<br/>TS, LAY, SPINE, rr, hash"]
  G --> B["base.ts<br/>today's lab, ported<br/>(context and w.plan)"]
  G --> M["racks · weather · lights · carpark<br/>robots · tower · plan<br/>rooms/evals · abstraction · interp"]
  B --> M
  M --> V["preview/ + index.html<br/>sliders, presets"]
  V --> S["shoot.py → shots/*.png"]
```

## Look at them

```
python3 sketches/shoot.py          # builds (tsc -p sketches), then screenshots every preset into sketches/shots/
python3 sketches/shoot.py weather  # one demo
```

For the live page with sliders: `tsc -p sketches`, serve the repo root (`python3 -m http.server`) and open `/sketches/`. Every card is 390 css px wide at DPR 2. Most show the sketch at the game's camera scale (0.85, what the golden screens show on a phone) beside a zoom (players can zoom to 4.5×). `dist/` is the build output and is not committed.

## Rules the modules keep

- **Colours:** only `COL.*` or `alpha(token, a)`; no hex anywhere but `palette.ts`, whose table is a copy of `ui.html`'s `COL` block. Keep the two in step. The only new colour use is ARC's ten colours mapped onto existing tokens (`ARC_TOKENS`).
- **No per-frame allocation:** particles and car states live in typed arrays made once; translucent colours come from `alpha()`'s cache; dash arrays and labels are module constants; no closures, `forEach` or string building in per-frame paths. Things built once per change (a cheat answer, the "· gen 4" label) are marked as such.
- **Static and live split** (architecture decision 5): where something never moves between purchases (rack bodies, row links, the car-park lot), it has its own function so the port can draw it into the cached room or outside layer.
- **Randomness:** none from `Math.random`. Looks-only variety comes from `hash(i)` (stable per rack, bay or person) or a seeded generator, so screenshots repeat.

## How to wire each one in

The names on the left are what the port has today in `ui.html`; `src/ui/rooms.ts` and `world.ts` will hold their replacements.

### 1. GPU generations (`racks.ts`)

| Replace | With |
|---|---|
| the `servers` branch of `drawRoom` | `drawServerRoomStatic(c, st)` into the cached room layer, `drawServerRoomLive(c, st, now)` each frame |
| the room label | `drawGenTag(c, gen)` after `wall()` (static layer) |

`RackState`: `racks = s.racks`, `gen = (s.gpu || 0) + 1`, `coolEff = G.coolEff`, `powerEff = G.powerEff`, and `refit`. On buying `gpu`, animate `refit` from 0 to 1 over about 4 s (start it when the delivery truck stops, `hwCheck`) and redraw the static layer as it crosses each rack; old racks show the previous generation and the one being swapped gets a pulsing outline. `rackX(i)`, `rackY(i)` replace the maths in `rackPt` and keep fault boxes lined up. Engineers still stand at the same spots.

Generations: 1 is today's rack; 2 lighter cap and two columns of lights; 3 slate with a steel stripe; 4 liquid cooled with a water line along each row; 5 dense blades with gold trim; 6+ the pod (orange core bar, joined along the bottom, a pip per generation past 6, up to four). See `shots/racks-*.png`.

### 2. Weather, night, staff, car park (`weather.ts`, `lights.ts`, `carpark.ts`)

Order inside `drawOutside`, then the building:

```
drawGround (today's grass, road, sign, trees, solar, trucks)
drawGroundCover(c, sky, now)        // settled snow or wet road
CarPark.drawLot(c)                   // static: outside layer
park.draw(c, night, snowCover, now)  // cars and the shuttle
night veil                           // today's
precip.draw(c, sky, night)           // after the veil, so rain and snow stay visible at night
… building, rooms …
drawRoomShade(c, id, roomLight(id, occupied, night, omega), night, omega)  // per room, after its contents, before people
… people …
```

- **Sky:** keep one `Sky` object. `hour` is the device clock (as `nightness()` uses today). Pick weather on a slow cosmetic timer (say a 20 to 60 minute spell, more often clear), call `stepCover(sky, dt)` each frame. `nightness(hour)` replaces the clock-reading one so it can be tested. One `Precip(700)` for the whole world; `step(sky, dt)` then `draw`.
- **Staff:** `isIn(i, total, hour, fewer)` says whether person `i` is at work; `staffIn(...)` counts them. Shifts come from the index alone (most arrive 7:30 to 10:00 and leave 16:30 to 20:00; about one in eight work nights; person 0, "you", is always in). In `syncPeople`, people whose shift ends walk out through the front door to the car park (`goHome` already routes to the door), and arrivals walk in from it (`newPerson(..., arrive = true)`). Rates use the real staff count, not who is in: this is looks only.
- **w.fewer (era 1):** raise `fewer` slowly from 0 to about 0.6 over era 1. It sends the highest indexes home for good, so desks empty from the back of each room and the car park thins on its own. No toast.
- **w.light (Omega):** pass `omega = true`: every room goes dark except the grading office.
- **Car park:** one `CarPark`; `set(staffIn)` on load, `step(staffIn, dt)` each frame. One car per person at work; past the last of the 30 bays a shuttle waits at the kerb. Cars drive in and out along the near lane. `LOT` gives its rect (between the pavement and the front wall, right of the sign).

See `shots/weather-*.png` (day, evening rain, night snow, era 1 fewer, busy, Omega light).

### 3. Robot desks and the block-tower screen (`robots.ts`, `tower.ts`)

- In `drawTraining`, replace the diamond loop (`if(x.auto>=1){…}`) with `drawRobots(c, 's'+k, st, now)`. `AgentState`: `agents = x.agents`, `working` = how many have compute (from `derive`'s agent allocation for this room; the same as `agents` when compute is enough), `more` = a label such as `'×' + fmt(x.agents)` when over eight, made when the count changes. A robot without compute sits with its screen and eye off.
- Replace the tower entry's `draw` in `parts/tasks_core.js` (or its port) with `drawTowerScreen`: same task object, same `(x, c, b, t, rev)` arguments, plus an optional `TowerHistory`. Keep one history per tower room; when a task finishes, call `pushHistory(h, res, blocksStanding)` with `res` 1 reached the goal, 2 fell short, 3 a cheat caught on the bench.

See `shots/tower-*.png` (each shows today beside the sketch).

### 4. New rooms (`rooms/*.ts`)

Each draws a whole 6×4 room interior at `(X, Y, W, H)`; the port's `wall()` draws the floor and walls first (or `drawRoomBox` for a room not in `LAY`).

- **Evals division** (`drawEvalsRoom`): screen of famous-test score (orange) against a fresh copy (grey) per room, a red tick where the gap is big; one cabinet per training room whose seal turns green, orange, red as its held-out set leaks, with pages drifting out; a dashed outline and bar while a set is refreshed; four desks for test writers at `DESK_Y`. Feed `leak` and `score` from the contamination rules (`GROWTH.md`, Act III).
- **Abstraction room** (`drawArcScreen`): the training-room screen for an ARC task. It reads the task shape of `content/arc.json` (`{id, train, test}`, colours 0 to 9). That file is not on this branch, so the preview uses `PLACEHOLDER_TASK`, which is made up and must not ship. Build the answer once per task with `cheatAnswer(task, cheat)` (`''`, `copy`, `size`, `flood`); `rev` outlines a cheat in red. Show the task id in the bench small print, as `CONTENT.md` asks.
- **Interpretability lab** (`drawInterpRoom`): a network with activity sweeping through, an orange circuit traced per studied room, a microscope bench and desks. Whisper w.inside: one unit lights only while `grading` is true (pass "the grading office judged a run this second"), with a thin ring. Nothing labels it.

See `shots/evals-*.png`, `shots/arc-*.png`, `shots/interp-*.png`.

### 5. The Machine hall screen and w.plan (`plan.ts`)

- Replace the `hall` branch of `drawRoom` with `drawHallMachine(c, st, now)` and `drawHallScreen(c, frame, plan, ps, now)`. The hall gets a wall screen along its bottom wall (`hallScreenRect`), so the Machine's spokes move up (centre 4 tiles down, vertical reach 56 px instead of 70). `loopMask` has bit `k` set when room `k` is on Loop.
- The screen cycles four task thumbnails, one step every `FRAME_MS` (`frame = Math.floor(now / FRAME_MS)`).
- **w.plan:** when the whisper scheduler says it is due (after the Machine, once per save), wait for the next frame boundary, pass `plan = true` for exactly that one frame, then record it in `deep.whispers`. The plan is drawn by `drawFloorPlan` with the lab's own wall, shell and desk functions under a scale, from `PlanState.built` (the player's layout), with the bench ring in the office. In the port, point it at the real room renderer instead of `base.ts`, so it stays exactly like the player's screen as the lab changes.

See `shots/plan-*.png`.

## Files

| File | What it is |
|---|---|
| `palette.ts` | `COL` copy, `alpha()` cache, canvas fonts |
| `geom.ts` | `TS`, `LAY`, `SPINE`, `WORLD`, `SHELL`, `rr`, `hash`, `mulberry32` |
| `base.ts` | today's ground, shell, `wall()`, desk, person and training-screen frame, ported for context and for w.plan |
| `racks.ts`, `weather.ts`, `lights.ts`, `carpark.ts`, `robots.ts`, `tower.ts`, `plan.ts`, `rooms/*.ts` | the sketches |
| `preview/harness.ts`, `preview/demos.ts`, `preview/main.ts`, `index.html` | the preview page (allocations allowed here) |
| `shoot.py` | builds and screenshots every preset (Playwright, `/usr/bin/google-chrome` or `CHROME`) |
| `shots/` | the screenshots |
