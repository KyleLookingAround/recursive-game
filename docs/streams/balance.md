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

### R4. The player's record on screen (lab visuals: `src/ui/panels.ts`, `src/ui/modals.ts`)

The ending now reads the player's calls. `record(s)` in `src/sim/logic.ts` returns each number beside its honest limit: `honesty`/`honestyMin` (0.85), `passRate`/`passRateMax` (0.4, the share of cheats shown that were passed), `audits`/`auditsMax` (5), `crunches`/`crunchesMax` (2), and `ending` (what it would be now). `derive(s).crunchLeft` is how many crunches are left before the record can't end honest; `derive(s).tired` is true while researchers are worn out after a crunch.

1. Crunch button: once `crunchLeft` is 0, its label reads `Crunch · record` in the bad colour (fixed width, as Round 4 fix 5 asks), so the limit is visible before the third press.
2. A small honesty line in the HUD slot beside the fake chip (reserved, no jump): `honest 92%`, bad colour below `honestyMin`. Reveal it with the `fake` beat.
3. `modals.ts`: Stats already shows `realShare(s)`, which now includes passed cheats. Add rows "Cheats caught" (`record(s).catches` of `hacksShown`) and "Cheats passed" (`passRate`, as a percentage).
4. People: while `derive(s).tired`, researchers walk slower or sit at the break room (motion with a reason).

### R5. Milestone toasts (lab visuals; platform for the frame loop)

`src/ui/notes.ts` now checks note and milestone triggers from `content/*.json` (inside `drawLog`, twice a second). A reached milestone is queued: `takeMilestone()` returns `{ id, toast, note }` or `undefined`. Please show one at a time as a short toast (≤ 48 characters) in the hint strip, e.g. in `updUI`: `const m = takeMilestone(); if (m) hint(m.toast);`. Its note is already added to the log.

### R6. The intro credit (lab visuals: `src/ui/modals.ts`, `showIntro`)

Replace the last argument of `modal(...)` in `showIntro` with `INTRO_CREDIT` from `src/data/content.ts` ("Inspired by bycloud's video on the bottleneck of recursive self-improvement."). The "Google's Dream-RSI paper" clause could not be matched to a real paper, so it is dropped (founder brief 5).

### R7. The notes log reads from content (lab visuals: `src/ui/modals.ts`)

`NOTES` in `src/ui/notes.ts` is now every note's text from `content/notes.json` (record notes included). `showNotes()` keeps working unchanged. Two field notes have new, fact-checked text (`fieldEnergy`, `fieldWater`); several R1 notes can now appear (`fieldBitter`, `fieldScale`, `fieldChinchilla`, `fieldIEA`, `fieldUSA`, `fieldThirst`, `fieldDataStock`, `fieldGoodhart`), so the log needs to read well past the first line (backlog 63). Whispers are loaded (`whispersFile`) but not shown anywhere yet.

### R8. Fixed-step rules in the page loop (platform: `src/ui/main.ts`). Done, at platform's request

Architecture decision 1 is in the rules: `advance(s, ms)` in `src/sim/logic.ts` runs whole 0.1 s ticks (`TICK`) and carries the remainder in `s.acc`; it runs at most `MAX_TICKS` (a minute) per call and returns the ticks run. The sim, the balance runner and now the frame loop use it: platform's adapter in `src/ui/main.ts` is replaced by the import (the call `advance(s, spend(ui.bank, dt, liveSpeed())*1000)` is unchanged). `liveSpeed()` also returns 1 while `s.crunch > 0`, so a crunch's 30 s are real seconds under fast-forward. `tests/advance.test.ts` checks that 60 fps frames, uneven frames and whole seconds give the same game. `src/ui/away.ts` is deleted (banked time replaced it).

### R9. Swipe bench: the playtest helper (platform: `tools/playtest/helpers.py`)

The bench is a stack of cards now, one run per card, in every mode. `#bReal` passes the top card and `#bHack` catches it (in mode C the call is about the run; disagreeing with the Machine's verdict counts as an overrule). `__g().round.i` is the index of the top card, and the round scores itself when the last card goes. `#bGo` is no longer rendered (its handler still passes every remaining card if a `#bGo` is clicked). Please change `play()` so every mode answers card by card: `for h in st['r'][i:]: click('#bHack' if call else '#bReal'); wait 120 ms`, and drop the canvas taps and the `#bGo` click.

### R10. Swipe bench: the look (lab visuals)

Please review the card stack in `src/ui/bench.ts` (`drawCard`, `stamp`, `verdict`, the result chips). It draws only inside `#bc`, so nothing else moves. Two things are on your side: `#bc` gets `touch-action:none` inline from bench.ts (the bench owns sideways drags; you may prefer to move it into `.bc` in styles.css), and the stamp words PASS and CATCH plus the button labels `‹ Hack` and `Real ›` are open to your wording. Later "which is better?" items (docs/ideas/CONTENT.md) will be a card with two answers side by side that the player swipes toward the better one; it needs a frame that is plainly different from a run card (for example a split card in a different edge colour).

### R11. The talent pool on screen (lab visuals: `src/ui/panels.ts`)

`talent(s)` in `src/sim/logic.ts` returns `{ cap, hired, mult }`: researchers will only join up to `cap`; `mult` < 1 means fake progress is shrinking the pool. The researcher row's description already says "Talent pool: 9 of 11 hired" or, when full, why no one is left. Please show `hired/cap` in the staff gauge (for example `staff 9/11 · $…`), with the cap in the bad colour while `mult < 1`. No layout change.

### R12. Researchers' roles, per person (lab visuals: `src/ui/people.ts`)

`roles(s)` in `src/sim/logic.ts` returns one `{ k, role }` per researcher (k is the training room they were hired into; role is `runs`, `grading`, `redteam`, `evals`, `curating`, `interp`, `mentoring` or `watching`), in a stable order, so person n keeps a role until automation or a new room moves them. `ROLE_INFO[role]` is a short line for a tooltip or the room sheet. `derive(s).roles` has the counts. Please send each person where the job is: runs at their room's desks; grading to the grading office; red-teaming and evals to the room they test (k) with a laptop; curating to the data archive; interpretability to the server room; mentoring between training rooms; watching to the machine hall. A walk happens only when a role changes (motion with a reason). The room sheet could list "8 researchers: 2 on runs, 6 moved on (3 grading, …)".

## Next: big numbers (architecture decision 4)

Findings (seed 1, casual shopper kept playing after the ending): capability is 1e33 at the ending (270 min), 1e258 at 300 min, and money overflows to Infinity at 301 min. The growth after the ending is super-exponential: the shopper keeps buying Machines (15 → 28, each ×1.8 to every room and +50% self-improvement) and Omega (0 → 9, each ×3 money). A Decimal type alone keeps it finite but the numbers would reach e1000 within minutes, so the switch comes with a pacing decision for "keep going".

Plan, one commit each:
1. Add `break_infinity.js` (approved) and a thin `src/sim/num.ts` (Decimal helpers: add, mul, pow, log10, cmp, fromJSON) so the rules never import the library directly.
2. Move the quantities that can grow without bound to Decimal: `c`, each station's `T` and `P`, `data`, `hacked`, costs (`costOf`, `BUILD`, `machineCost`, era prices) and the derived rates that multiply them (`realRate`, `income`, `gross`, `T`, `P`, `gap`). Keep counts, levels, shares, effs and times as numbers. Saves store Decimals as strings; with saves allowed to break, bump `SAVE_VER` and refresh the fixtures.
3. `fmt()` accepts a Decimal (suffixes up to No, then `1.2e345`); the UI keeps calling `fmt()`.
4. Guard (test.py): a sim run to 600+ min that keeps going past the ending, then a save at that point that loads through `loadSave()`, ticks for a minute, and has every quantity finite (`num.ts` exposes `isFinite`).
5. Then the pacing decision for after the ending: Machines past the Omega beat stop compounding self-improvement (or cost ×10 each), so "keep going" grows like an idle game (a steady exponent), not a wall.
