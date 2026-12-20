# Ranked backlog

Status: proposal from the Ideas stream, 20 Dec 2026. It folds in the backlog and the Round 4 plan from `NOTES.md`, the playbook's Phase 1, and the plans in `GROWTH.md`, `CONTENT.md` and `WHISPER.md`.

## How to read it

- **Size:** S = under half a day, M = one to three days, L = a week or more (split it before starting).
- **Stream:** *Phase 1 code*, *balance and content*, *lab visuals*, *review and QA* (the playbook's streams).
- **Kind:** **F** = foundation. It makes years of growth cheap; do it early, because it gets dearer every release it waits. **C** = content or tuning. It can land at any time once its foundations exist.
- **Owner:** ⚑ marks an item that needs an owner decision or action (new dependency, money, publishing, repo settings, the real phone, or a design call the owner asked to make).
- **Release:** the release in `GROWTH.md` ("Development horizon") it belongs to.

## The order at a glance

```mermaid
flowchart LR
  F["R0 Foundations<br/>items 1-14<br/>mostly F"] --> R1["R1 Acts I-III<br/>items 15-28"]
  R1 --> R2["R2 Acts IV-V<br/>items 29-35"]
  R2 --> R3["R3 Eras<br/>items 36-40"]
  R3 --> R4["R4 Universes<br/>items 41-45"]
  R4 --> R5["R5 Depth 2<br/>items 46-47"]
  Q["Any time<br/>items 48-60"] -.-> R1
  Q -.-> R3
```

## R0: foundations

| # | Item | Size | Stream | Kind | Owner | Why it is worth doing |
|---|---|---|---|---|---|---|
| 1 | **TypeScript (strict) with Vite, fixed-step seeded sim, one door into the state** | L | Phase 1 code | F | approved | Owner's first job. Every later item is cheaper on typed, seeded, testable rules. |
| 2 | **Phase 1 guards**: `rand(s)` everywhere, rules check, `docs/BALANCE.md` with tolerance, CI, commit-msg hook | M | Phase 1 code | F | | A rule a machine checks holds. Without CI, every content drop risks pacing. |
| 3 | **Deploy Pages from GitHub Actions**, then stop committing `index.html` | S | Phase 1 code | F | ⚑ owner switches Pages' Source to "GitHub Actions" | Keeps `main` playable on the owner's phone once the build moves to Vite. |
| 4 | **Content as data with permanent ids**: rooms, cheats, notes, events, tasks in `src/data/*.ts`; retired ids hidden, never deleted | M | Phase 1 code | F | | Content drops stop touching rule code; saves never point at nothing. |
| 5 | **Save shape that can grow**: `run`, `meta`, `deep`, `layers`, `flags`, `seen`; `upgrade()` chain from v8; unknown keys kept; export and import as text | M | Phase 1 code | F | | Every release's saves must keep loading. Shaping it now avoids a painful migration at R4. |
| 6 | **Save fixtures per release** in `tests/saves/`, all loaded by CI | S | review and QA | F | | Turns "saves keep loading" from a hope into a check, for years. |
| 7 | **Big numbers** (`break_infinity.js`) and `fmt()` for them | M | Phase 1 code | F | approved | Depths and later universes pass 1e308. Retrofitting big numbers later touches every formula. |
| 8 | **Rooms as a list, not `NS = 8`**; map plots (`LAY`) as data with reserved plots for the second building and era sites | M | Phase 1 code | F | | R1 to R2 add 8 rooms and a building. Without this, each room is a code change in several places. |
| 9 | **Banked time** replacing `away.js`: bank, 8 h cap, ×2/×5/×20 speeds, fixed HUD slot, auto-pause on events and bench rounds; rework the `idle` sim profile | M | Phase 1 code | F | adopted (owner decision 5) | Architecture decision 8. Also fixes backlog 2 (idle shortages between check-ins). |
| 10 | **Sim profiles `daily` and `twice-daily`**, a multi-run sim, and a calendar report | M | balance and content | F | | "Weeks" can only be planned if the sim measures calendar days, not only game minutes. |
| 11 | **Segment budgets in `BALANCE.md`** (per act, era, universe, depth), checked by CI on seeds 1 to 3, plus a reveal-gap check (no gap over 45 casual minutes) | M | review and QA | F | settled: guards from measured pacing, not targets (owner decisions 1 and 6) | The rule that lets new layers append without rebalancing old ones. |
| 12 | **Extension points**: `layers.ts`, condition vocabulary for content, task interface, data-driven menu tabs, reserved HUD slots (bank, next goal, one spare) | M | Phase 1 code | F | | Room for ideas not yet had, without layout jumps or rule rewrites. |
| 13 | **Exploit hunter and playtester panel** sessions | M | review and QA | F | approved | Highest value for effort among the approved tools; each exploit leaves a guard. |
| 14 | **Real-phone playtest** of the current build | S | review and QA | C | ⚑ only the owner has the iPhone | Everything so far is simulated. Taste is the owner's call. |

## The opening pass (founder, 20 Dec 2026)

Before R1's new content. The first hour is the front door (`docs/founder/DIRECTION.md`), and a play-through of the current build found these. Numbered from 61 so earlier ids stay put.

| # | Item | Size | Stream | Kind | Owner | Why it is worth doing |
|---|---|---|---|---|---|---|
| 61 | **Slow the opening reveals.** By minute 3 of a fresh game all six gauges, the five-step track and automation are on screen. Spread them so one new thing arrives every few minutes over the first half hour | M | balance and content | C | | "Reveal things slowly" is a pillar, and the opening is where it is broken. It also grows the game before the Machine, as the owner wants. |
| 62 | **No clipped text at 390×844.** The bench header cuts off "close" and the share label; late-game gauges cut off "water … L/s" and squash "energy". Add a check that fails when a label's text overflows its box | S | review and QA | F | | A clipped close button is a phone bug; the check keeps it from coming back. |
| 63 | **Readable notes.** The note line under the track is cut off with "…" after one line. Tapping it opens the full note, and the notes log is easy to reach and read | S | lab visuals | F | | Real-world notes and the whisper both live in the notes; today the player cannot read them. |
| 64 | **Endings in the game's voice.** "The Aligned Bloom" states its meaning in grand terms ("Every green checkmark means what it says"). Rewrite the endings short, dry and calm, leaving room for the ending's small print | S | balance and content | C | | The whisper needs a quiet ending to sit under. |

## The swipe bench and the map (founder, 20 Dec 2026, evening)

From the owner's swipe bench and map ideas. The map's full order is in `MAP.md`.

| # | Item | Size | Stream | Kind | Owner | Why it is worth doing |
|---|---|---|---|---|---|---|
| 65 | **Pay for catches before the swipe** (exploits E2): a right call on a hack pays more than a right call on an honest run, a passed hack costs the station's labels and streak | S | balance and content | C | | A swipe is faster than a tap, so without this the swipe makes blind spam the best way to play |
| 66 | **Frame-time check**: the busiest fixture save, at 390×844 with the CPU slowed 4×, keeps a median frame under 16 ms; a count of live moving things stays under a fixed cap | S | lab visuals | F | | Traffic and outside scenery add motion every release; this is the only thing that will notice a phone getting hot |
| 67 | **Swipe bench**: right passes, left catches, the card tilts with the finger and snaps back if let go early; two tap buttons stay under the card for one-handed play and for the tests; the card fits one look at 390×844 in a slot that never moves | M | balance and content, lab visuals reviews the look | C | owner's idea | The bench is the game; the swipe makes the call feel like a choice. Later the pairwise card ("which is better?") shows two answers side by side and you swipe toward the better one, the same gesture with a new meaning |
| 68 | **Traffic between rooms**: data packets and run carts (`MAP.md`, "Now") | M | lab visuals | C | | Shows the minute-11 data drought and the full grading office before a gauge says so |
| 69 | **Canvas text check**: wall-screen labels, room labels and pills drawn on the canvas do not overlap each other or the drawings (Round 4's `lv6` over equations, "Machine: real" over drawings) | S | lab visuals | F | | The clipped-text check reads the page, not the canvas; new room shapes make canvas labels the next place text gets cut |

## R1: garage to scale-up (Acts I to III)

| # | Item | Size | Stream | Kind | Owner | Why it is worth doing |
|---|---|---|---|---|---|---|
| 15 | **Next-goal line** in a fixed-height slot (Round 4) | S | lab visuals | C | | The cheapest engagement gain the research found; tells the player what to aim for. |
| 16 | **Milestones and achievements framework**, Stats tab, toasts for milestones (Round 4) | M | balance and content | F | | Collections carry across every reset; the framework is reused by every release. |
| 17 | **Whisper track and scheduler**: data track, rarity and gap rules, reserved slots (Stats row, ending "Author:", note ticks), denylist check, rate check in the sim | M | balance and content | F | approved (owner decision 2) | The owner's top direction. Building the scheduler early means every release can add lines as data. |
| 18 | **First whispers** (Acts I to III, about 6 lines) | S | balance and content | C | | Starts the thread from minute one, as the owner asked. |
| 19 | **Credits screen and `CREDITS.md`** | S | balance and content | F | | Needed for CC BY (Epoch) and Apache 2.0 (ARC); also carries a whisper. |
| 20 | **Epoch data script and the training-compute counter**, with milestone notes | M | balance and content | C | | Real history as milestones; planned and approved in `NOTES.md`. |
| 21 | **ARC data script and the Abstraction room** | M | balance and content | C | | Real puzzles on the bench; approved in `NOTES.md`. |
| 22 | **Code repair room** | M | balance and content | C | | The cheats (deleted tests, skips, hard-coding) are the most recognisable real reward hacks. |
| 23 | **Fix new-room neglect** (backlog 3): a "new room" boost or value-per-money hint | S | balance and content | C | | Players pour money into Mazes; more rooms make this worse. |
| 24 | **Evals division**: held-out sets that leak; refresh costs | M | balance and content | C | | Deepens "the model games its graders" without a new resource. |
| 25 | **Second building** across the road, opened in Act III; smooth camera re-fit | M | lab visuals | C | | Twelve rooms need space; the lab growing is a reward in itself. |
| 26 | **Lab manager auto-buyer** (backlog 2) | M | balance and content | C | approved | Idle players stop drowning in small buys; it is also a whisper moment. |
| 27 | **Act I to III pacing pass** against the new budgets | M | balance and content | C | | Locks the R1 segment budgets before R2 builds on them. |
| 28 | **Fix the energy fact** (448 TWh vs IEA 485 TWh for 2025) | S | balance and content | C | | A sourced game must be right; see `CONTENT.md`. |

## R2: frontier lab (Acts IV to V)

| # | Item | Size | Stream | Kind | Owner | Why it is worth doing |
|---|---|---|---|---|---|---|
| 29 | **Six rooms**: Games, Robot hand, Translation, Lab science, Theorem proving, Forecasting (one drop each) | L | balance and content | C | | Grows the first run to 16 rooms; each brings real cheats. |
| 30 | **Interpretability lab**: bench highlights for studied rooms, costing compute | M | balance and content | C | | A lever for the late-grading worry (Round 4) and a pillar fit. |
| 31 | **Red team room** | M | balance and content | C | | Turns shortcut events into a managed system. |
| 32 | **Compute threshold and inspector visits** | M | balance and content | C | fictional regulator (owner decision) | Ties the Epoch counter to a regulatory line; gives honesty a payoff before the ending. |
| 33 | **Machine needs 10 looping rooms**; Act IV to V pacing pass | M | balance and content | C | | Makes the new rooms matter; locks R2 budgets. |
| 34 | **Late-game grading check** (Round 4): with items 30 to 31 in, re-measure judged share from 3.5 h | S | review and QA | C | | Round 4 asked whether it feels hopeless; the levers should answer it. |
| 35 | **Wall screens for the six rooms** | M | lab visuals | C | | Screens show live training: a pillar. |

## R3: the eras

| # | Item | Size | Stream | Kind | Owner | Why it is worth doing |
|---|---|---|---|---|---|---|
| 36 | **Eras tied to resources** (backlog 4): fabs, launch site, probe uplinks, radiators; water gauge becomes heat in era 4 | L | balance and content | C | | After the Machine, wages and upkeep stop mattering; this makes the lab the game again. |
| 37 | **Era bench tasks** (chip layout, orbits, probe returns, heat budget) | M | balance and content | C | | Each era gets something new to judge. |
| 38 | **Pairwise "which is better?" bench items** | M | balance and content | F | | A real grading method, reused by every later layer, and the whisper's "taste" thread. |
| 39 | **Staff leave in era 1**, lights per room, only the grading office lit at Omega | M | lab visuals | C | | People move for a reason, including leaving; a key whisper beat shown, not told. |
| 40 | **Ending small print and post-Machine whispers** | S | balance and content | C | | Lands the first run's whisper arc. |

## R4: universes

| # | Item | Size | Stream | Kind | Owner | Why it is worth doing |
|---|---|---|---|---|---|---|
| 41 | **Lessons currency and tree** (about 30 nodes), bank cap upgrades | L | balance and content | F | | The reset becomes a choice, not a repeat. The tree is where later releases add nodes. |
| 42 | **Universe traits**, pick 1 of 3 | M | balance and content | C | | Each universe plays differently; traits are cheap data. |
| 43 | **Evals (challenges)** | M | balance and content | C | | Long-term goals with permanent rewards; on theme. |
| 44 | **Room pool**: swap rooms in at reset; first 10 pool rooms | L | balance and content | C | ⚑ OK that runs differ in rooms? | Where new rooms land for years without lengthening shipped acts. |
| 45 | **Universe pacing table** (2 to 7) in the multi-run sim | M | review and QA | C | | Keeps runs from shrinking under 6 hours as lessons stack. |

## R5: depth 2

| # | Item | Size | Stream | Kind | Owner | Why it is worth doing |
|---|---|---|---|---|---|---|
| 46 | **The zoom-out and depth reset** (the lab becomes a room; HUD fixed) | L | lab visuals | F | ⚑ light re-skin first, or later? | The day-10 layer and the title made literal; the frame for every later depth. |
| 47 | **Depth 2 content**: lab-scale tasks, inspectors, names and art | L | balance and content | C | | Weeks of new play; the whisper turns towards the player. |

## Any time (once foundations exist)

| # | Item | Size | Stream | Kind | Owner | Why it is worth doing |
|---|---|---|---|---|---|---|
| 48 | **Weather and time of day**: rain or snow, staff going home at night, a car park matching staff (Round 4, backlog 10) | M | lab visuals | C | | Makes the lab feel alive; the car park also carries era 1's whisper. |
| 49 | **GPU generations on the racks** (Round 4, backlog 9) | S | lab visuals | C | | Upgrades seen in the world, as the owner prefers. |
| 50 | **Block-tower wall screen**; agents as small robot desks (backlog 5) | S | lab visuals | C | | The sparsest screen in the lab. |
| 51 | **Header gap** before gauges appear (backlog 6) | S | lab visuals | C | | Looks bare; fill without moving anything. |
| 52 | **Installable offline app**, fonts in the repo (decision 7) | M | Phase 1 code | F | | Playing offline on a phone suits banked time. |
| 53 | **Replays**: seed plus actions to a file | M | review and QA | F | | Every bug and exploit becomes a repeatable test. |
| 54 | **Golden screens** | M | review and QA | F | done: `tools/golden.py` with Pillow (test-only, owner approved) | Catches look drift across years of changes. Next: make it a failing check once CI fonts match. |
| 55 | **Lighthouse and axe in CI** | S | review and QA | F | ⚑ new dependencies | Performance and accessibility on a phone. |
| 56 | **Sound with ZzFX**, off by default (backlog 7) | S | lab visuals | C | ⚑ new dependency; licence check | Optional polish. |
| 57 | **More events** from the `CONTENT.md` slate | S each | balance and content | C | | Steady drops between releases. |
| 58 | **More real-world notes** with sources | S each | balance and content | C | | Cheap, sourced, and a reason to read the log. |
| 59 | **Coordinator digest** on a schedule | S | review and QA | F | | The owner hears only what matters, with a diagram. |
| 60 | **Licence for the repo** (decision 10) | S | Phase 1 code | F | ⚑ owner's choice | Needed before any outside contributor or public release. |

## Parking lot (ideas not yet placed)

Kept so ideas wait without blocking. Promote one into the table when it has a release and a reason.

- Seasonal drops (a winter lab, a conference week event).
- A cheat "field guide" screen that pairs each caught cheat with its real-world case.
- Rival labs at depth 2 that poach staff.
- A photo mode for the lab.
- Landscape and tablet layouts (owner's default after phone).
- Layer 3 and beyond: whatever depth 2 teaches us.
