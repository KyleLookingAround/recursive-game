# Round 4 review summary

Sources: `round4-panel.md` (four personas, real touch, 390×844 at DPR 2) and `round4-art.md` (stages from 0 min to 200 min, plus the night golden). Build `main` at `f60147d` (v5.4).

**Verdict: pass.** The build has no crash, no page error and no stuck clock in any session, and no finding is certain to make most players quit. One finding is a likely quit point (data runs out at ~11 min, fix 1). The TypeScript port should match this build and fix 1 to 3 before the next gate.

## Top 10 fixes, by player impact

Streams: **lab visuals**, **balance and content**, **Phase 1 code**. Size: S (an hour or two), M (a day), L (more).

| # | Fix | Who hits it | Sure | Quit | Stream | Size |
|---|---|---|---|---|---|---|
| 1 | **Data runs out before the data archive exists.** At ~11 min data goes red and the hint says "hire curators in the data archive", a room the player hasn't built. Either open the archive plot (and point the hint at it) before the stockpile can empty, or slow the early data draw. One warning at a time, the most urgent first. | every first-timer | high | yes | balance and content | M |
| 2 | **Coming back gives money but no direction.** After 3 h away: $183K, a stale note ("a little money now") and unmarked $150 and $300 plots. Add a single "next step" pointer (pulse the cheapest useful plot or button). The away windfall also dwarfs early prices; banked time (architecture decision 8) replaces it, so size the bank so a return lands at sensible prices. | every returning player | high | maybe | Phase 1 code | M |
| 3 | **Cut-off text.** The Machine-audit bench loses its instruction ("Tap any verdict it got w…"), subtitle and rules line; the "Real world:" notes line is always cut off; `staff 3 · $1.1` loses its unit; the bench header runs into `close ✕`. Wrap to two reserved lines or shorten the copy. | everyone, worst after the Machine | high | maybe | lab visuals | S |
| 4 | **Minute 4 reveals six gauges at once**, including `compute 0.00/0.00` right after building the server room (reads as broken). Reveal each gauge when it first matters; show `compute: buy a rack` instead of 0/0. | every first-timer | high | maybe | balance and content | S |
| 5 | **The HUD jumps while crunching.** The Crunch label changes width every second, moving the fake chip by 53 px and cutting the title to `4 training ro…`. Give Crunch a fixed width from the start, with tabular-figure countdowns. | everyone after 14 min | high | no | lab visuals | S |
| 6 | **Cheating has no felt cost.** Three minutes of crunching and blind bench calls doubled money and took fake from 22% to 35% with no audit (audits start above 40%). The ending's crunch limit (under 4 for "honest") is never shown. Show the record as it builds (a small honesty line near the fake chip, or a note when a limit is crossed), and give the first crunch a one-line cost warning. This is the honesty theme the whisper builds on. | cheaters, curious players | high | no | balance and content | M |
| 7 | **Toasts cover the rooms they announce.** Move hint toasts to a one or two line strip at the bottom of the lab frame, above the bench. | everyone, first 20 min | high | no | lab visuals | S |
| 8 | **Tap targets and tiny text.** Menu (`#brand`, 16 px tall, no icon), notes line (16 px), Crunch (22 px), zoom buttons (34 px), reopen bench (38 px) are under 44 px; gauge and track text is 9.5 to 10 px. Add a menu icon, pad hit areas to 44 px without changing the look, raise gauge text to 11 px. Build it into the new UI. | everyone on a phone | high | no | Phase 1 code | M |
| 9 | **The lab view jumps and hides new rooms.** The auto-fit camera rescales by about 20% whenever a plot appears, and rooms built in the bottom rows appear under the open bench. Ease camera changes, and pan to a newly built room (or fit it above the bench) for its build moment. | everyone | high | no | lab visuals | M |
| 10 | **Night doesn't read as night.** Only the grass darkens; the building interior is the same colour at 1 am as at noon. Dim corridors and empty rooms, keep occupied rooms and wall screens lit, warm desk lamps, fewer walkers. Also the base for the whisper's room-lights thread. | everyone who plays at night | high | no | lab visuals | M |

## Also worth doing (smaller impact)

- Wall-screen labels collide: `lv6`/`lv7` over arithmetic equations, "one swapped out" over `HACK`, "No data" and "built" over drawings (lab visuals, S).
- Bench verdict borders draw over card titles; "Machine: real" pills cover drawings (lab visuals, S).
- "Missed." and "All correct." stay under the next item, so it looks judged already (lab visuals, S).
- Arithmetic cheats are visible at a glance ("5 + 8 = 58"); make some wrong answers off by one so the second bench task isn't easier than the first (balance and content, S).
- Grading-office sheet: say the payoff is capability, and split "runs waiting 595/s" into a queue and a rate. Machine sheet: explain how ×19.19 and "5.1 / 2.47K" relate to the HUD grounding chip; drop the second decimal (balance and content, S).
- Saves from `state.js` hold 30× to 70× the price of every purchase at 90 and 200 min. Partly the sim's shopper; consider a quiet "money is piling up" nudge for real players who stop checking (balance and content, S).
- Between GPU kernels ($204B) and the next Machine upgrade ($27T) at 200 min there is little to do but the audit bench (balance and content, M; the growth plan's content covers this).

## Environment note for the other streams

From a git worktree nested inside the main checkout, Node finds the main checkout's `package.json` (now `"type": "module"`) and `tests/saves.test.js` fails with `require is not defined`, so `python3 test.py` fails at "node tests". This round ran from a copy outside the repo. Once the port lands, the old `.js` test files need `.cjs` names or their own `package.json`.

```mermaid
flowchart LR
  A["0-2 min<br/>clear, fun"] --> B["4 min<br/>six gauges at once<br/>compute 0/0 (fix 4)"]
  B --> C["11 min<br/>data empty, archive unbuilt<br/>likely quit (fix 1)"]
  C --> D["14 min<br/>Crunch: HUD jumps (5)<br/>no felt cost (6)"]
  D --> E["90 min<br/>money piles up"]
  E --> F["200 min<br/>Machine audit text cut off (3)<br/>night = day (10)"]
```
