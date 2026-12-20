# The lab map: traffic, room shapes, the world outside

Status: founder, 20 Dec 2026. Collects the owner's map ideas (traffic between rooms, less boxy rooms, things outside the lab) and puts them in order. Lab visuals builds from it, top down.

## Rules for anything new on the map

1. **A cause in the game's state.** Every moving or new thing names the gauge, purchase or event that moves it (DIRECTION principle 3). No cause, no motion. If its cause is a purchase that changes nothing today (`docs/balance/exploits.md`, E4: crawlers, curators, era buys), the purchase gets a job first.
2. **Footprints stay rectangles.** A room's plot in `LAY` stays the same rectangle: taps, doors, walking paths and the camera use it as today. A new shape (cut corners, an L, a round hall, glass walls) is drawn inside that rectangle. An L that spans two plots is two plots. So a new shape never moves anything else.
3. **The camera fits the building, not the world.** Things outside sit in a ring around the building that is there, dark and empty, from the start. Something arriving there never rescales the view. The player sees it by panning or zooming out, or because a car or cart drives into view.
4. **Read at 0.85.** Each new thing reads as its shape at the phone's camera scale, with no label. Each lands with a 390×844 screenshot in `sketches/shots/` or a golden screen.
5. **A budget for motion.** Moving things come from fixed pools made once (the sketches' rule: no per-frame allocation). Outside scenery that does not move draws into the cached outside layer. The frame-time check (backlog 66) must stay green on the busiest save.

## Order

### Now: the first hour (with backlog 65 to 67)

| Thing | Its cause |
|---|---|
| Data packets, archive to training rooms | data flow; they thin out and stop when data runs low, which shows Round 4's minute-11 drought before the gauge goes red |
| Run carts, training rooms to the grading office | runs per second; carts queue outside a full office, which shows wasted agent buys (E3) |
| Glass grading office | the player's own room; you see the graders at work |
| Staff cars, weather, night (sketches) | staff at work, device clock (Round 4 fix 10) |

### Next: hours 1 to 3, one at a time

| Thing | Its cause |
|---|---|
| Substation and power lines | power gauge; lines dim when power is short (E5) |
| Water tower, cooling towers | water gauge; steam with load |
| GPU boxes on the delivery truck | a GPU purchase (the truck exists) |
| Bus stop | staff past the car park's 30 bays (the shuttle exists) |
| Inspector's car | an audit; waits for the honesty fix, since audits never happen today (E8) |
| Round Machine hall | the Machine; its build moment is the first run's peak |
| L-shaped rooms | room upgrades, drawn inside the plot |
| Crawler dish | crawlers, once they do something |
| Fibre trench | the data archive's expansions |

### Later: with the release that brings the mechanic

| Thing | Waits for |
|---|---|
| Second building, skybridge | R1 second building |
| Cranes | a room under construction; with the build moment |
| Press at the gate, investors | a milestone or funding mechanic that does not exist yet |
| Food truck | noon by the device clock and staff in; cheap, low priority |
| River | water supply as a choice, if it becomes one |
| Era plants | R3 eras |
| A town | eras or depth: the lab's effect on the world |
| Three whisper details | `WHISPER.md` slots; placed by its rules, never as scenery |

Sound effects (owner, a possible next ask) follow the same rules: off by default, each sound has a cause, and none before the first-hour work is done.

## Owner decision: the servers get their own buildings (20 Dec 2026)

First outside thing: the servers move out of the lab into data-centre buildings of their own. The server room starts inside the lab as today. As racks grow, data halls appear on reserved plots beside the lab, each one filling with racks you can see (GPU generations show on them), joined to the lab by power lines from the substation, water from the cooling plant and fibre to the training rooms, all carrying traffic only when the rates say so. Tapping a hall opens the servers sheet. The halls' plots are part of the campus from the start (drawn empty), so the camera's fit never jumps when one is built. The substation comes with them, since it feeds them.
