# Balance and content stream

Owns `src/sim/**`, `src/data/**`, `content/**`, `src/ui/notes.ts`, `src/ui/events.ts`, `src/ui/bench.ts`, `src/ui/tasks/**`, `src/ui/away.ts`, `tools/balance/**`, `docs/BALANCE.md`, `docs/balance/**`.

## Requests

Small hooks this stream needs in files other streams own. Each says the file, what to change, and why. The rules side is already in; until a hook lands, the page keeps its old behaviour for that item.

### R1. Reveals come from the rules (lab visuals: `src/ui/panels.ts`, `src/ui/layout.ts`)

The rules now decide what is revealed and when (`BEATS`, `revealStep`, `hudShown` in `src/sim/logic.ts`; one beat at most every 2 minutes). A released beat sets `s.rv[id] = true` and pushes a `{ type: 'reveal', msg: id }` event. The beat ids reuse the page's old keys (`money`, `tapRoom`, `res`, `fake`, `crunch`, `events`, `ground`), so the page's own `reveal()` now finds them already set and stays quiet.

1. `panels.ts`, `updReveals(G)`: replace the seven `reveal(...)` lines with one loop that hints and notes each beat once, when the rules release it:
   ```ts
   for (const b of BEATS) if (s.rv[b.id] && !hinted[b.id]) { hinted[b.id] = true; if (!rvQuiet) { if (b.hint) hint(b.hint); if (b.note) note(b.note); } }
   ```
   (`hinted` a module-level `Record<string, boolean>`; `BEATS` from `../sim/logic.ts`. Keep the `chk` upgrade-row loop as it is.)
2. `panels.ts`, `updUI`: read the HUD from `const H = hudShown(s)`: `vis($('compBox'), H.money)`, `vis($('chipFake'), H.fake)`, `vis($('chipR'), H.ground)`, `vis($('crunch'), H.crunch)`, `unghost($('track'), H.track)`, `unghost($('resbar'), H.resbar)`.
3. `panels.ts`, `updGauges`: the `on` argument of each gauge becomes `H.gauges.rJ`, `rC`, `rS`, `rD`, `rE`, `rW` (the slot stays reserved while off). This removes `compute 0.00/0.00`: compute shows once agents exist.
4. `layout.ts`, `siteAvail(id)`: `return siteOpen(s, id);` (from `../sim/logic.ts`). The second training room's plot is now behind a beat; without this its plot shows but can't be built.
5. `main.ts` (platform) may drop the "Server room built. Rooms can now automate their work." hint: the `auto` beat says it when automation actually opens.

### R2. One shortage hint at a time, always with an action (lab visuals: `src/ui/panels.ts`)

`shortages(s, G)` in `src/sim/logic.ts` lists what is holding the lab back, most urgent first, each with an action the player can take now (unlocked, with its price; a plot is named only once it is open). It replaces the six `short(...)` calls in `updGauges`:

```ts
const top = shortages(s, G)[0]; if (top) short(top.kind, true, top.msg);
```

(Keep `short()`'s 2-minute repeat guard and the `note('field...')` lines.) Also in `openRoom`'s room text: the power room's "The grid only supplies 20 MW, enough for 4 racks." should read from the rules, since the grid is now 30 MW: `'Generators for the lab. The grid only supplies ' + RES.gridMW + ' MW, enough for ' + Math.floor(RES.gridMW / RES.rackMW) + ' racks.'`

### R3. "Grading full" on the agent row (lab visuals: `src/ui/panels.ts`, styles)

`derive(s).sd[k].gradingFull` is true when station k's runs already go partly unjudged, so another agent adds nothing. The agent row's description already switches to "Grading full: runs here already go unjudged…" from the rules. Please give that state a look of its own in the same fixed-height row (for example the row's cost in the dim colour and a small `grading full` tag), and the same on the room's agent count if it shows one. No layout change.
