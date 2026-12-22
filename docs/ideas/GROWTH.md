# Growth plan: from a 5-hour game to one that lasts weeks

Status: proposal from the Ideas stream, 20 Dec 2026. Nothing here is built. The owner's decisions in `NOTES.md` stand; where this plan touches one, it says so.

Founder's note (20 Dec 2026): every hour figure in this file is an estimate, never a target (owner decision 1). The layers after the Machine are a horizon, re-ranked at each founder review from what the shipped game teaches us (`docs/founder/DIRECTION.md`).

Companion files: `CONTENT.md` (the content pipeline and first slate), `WHISPER.md` (the quiet note that runs under every layer) and `BACKLOG.md` (ranked, sized work).

## The problem in one table

| Today (v5.4, `node sim.js`) | active | casual | idle | cheater |
|---|---|---|---|---|
| Machine (min) | 155 | 200 | 220 | 210 |
| Ending at Omega (min) | 233 | 296 | 347 | 318 |
| Training rooms | 8 | 8 | 8 | 8 |
| Eras after the Machine | 5, about 10 to 15 min each | | | |
| Reset | "Begin a new universe": ×(1 + 0.5·gen) progress, ×1.3^gen pressure | | | |

So the whole game is one evening. The universe reset exists, but nothing new happens in universe 2: same rooms, same order, a little faster and a little sneakier. Post-Machine eras are a number climbing past thresholds, with one purchase each.

The owner wants two things: the game **before** the Machine grows in length and content, and the game **after** it goes on for weeks.

## What the research says (short)

- **Costs outgrow production; prestige resets the race.** Production grows, costs grow faster, and progress slows until a reset lets the player climb further along the cost curve. Nested prestige ("meta prestige") repeats the trick at a larger scale. ([Pecorella, Math of Idle Games I](https://gamedeveloper.com/design/the-math-of-idle-games-part-i), [part III](https://gamedeveloper.com/design/the-math-of-idle-games-part-iii), [GDC Europe 2016 slides](https://www.slideshare.net/slideshow/quest-for-progress-gdc-europe-2016/65405507))
- **Tune exponents, not raw numbers.** Exponential costs against near-linear rewards; the exponent sets the feel. ([Idle Idol balancing post](https://gamedeveloper.com/design/balancing-tips-how-we-managed-math-on-idle-idol))
- **Prestige can hide weak content.** A reset that only repeats the same run is a crutch. Each layer needs something new to do. (Our own reading of Recursive's universe 2, which today adds nothing new.)
- **Universal Paperclips** has three stages with very different play styles, each changing what you manage (business, then drones and power, then space). It is the closest cousin to Recursive: an AI story where the scale changes the rules. ([fandom wiki: Stages](https://universalpaperclips.fandom.com/wiki/Stages), [Wikipedia](https://en.wikipedia.org/wiki/Universal_Paperclips))
- **Antimatter Dimensions** nests resets: Infinity, then Eternity (which keeps achievements, studies, challenge records and milestones), then Reality. Challenges with rising requirements gate later features. ([wiki: Eternity](https://antimatter-dimensions.fandom.com/wiki/Eternity))
- **Cookie Clicker** ascension: prestige level grows with the cube root of lifetime production, and each level adds 1% production. The cube root means each reset is worth a little less, so players keep going between resets. ([wiki: Prestige](https://cookieclicker.wiki.gg/wiki/Prestige), [Ascension guide](https://cookieclicker.wiki.gg/wiki/Ascension_guide))
- **NGU Idle** unlocks whole features at fixed boss milestones (adventure at boss 4, more at 17, 30, 37, 58), then challenges, then harder difficulty modes. Fans describe over a year of content. ([fan guide chapter 1](https://sayolove.github.io/ngu-guide/en/chapters/chapter-1), [features](https://shapes.inc/fandom/ngu-idle/features))
- **Melvor Idle** caps offline progress (sources say 18 or 24 hours), so a daily check-in loses nothing and a week away is not rewarded. ([Steam discussion](https://steamcommunity.com/app/1267910/discussions/0/591762563949134719), [itemlevel guide](https://itemlevel.net/is-melvor-idle-online-only/))

What we take, as analysis rather than copying:

1. **Every layer changes what you manage**, not only how big the numbers are (Paperclips).
2. **Unlock features at named milestones**, one at a time (NGU). This is also our pillar "reveal things slowly".
3. **Nest resets**, and each outer reset keeps the records and collections of the inner one (Antimatter Dimensions).
4. **Diminishing prestige gain** (a root or log), so "keep going" stays worth it after the ending (Cookie Clicker).
5. **Challenges as evals**: a run under a constraint for a permanent reward. In Recursive this is on theme: you are building evals.
6. **A daily cap on banked time**, so the game respects a daily check-in (Melvor), using architecture decision 8.

## The structure

Three nested layers. Each has its own reset, its own currency and its own new thing to manage.

```mermaid
flowchart TB
  subgraph L0["Layer 0: one run (a lab)"]
    direction LR
    A1["Act I<br/>Garage<br/>bench, graders"] --> A2["Act II<br/>Startup<br/>compute, agents, data, power"]
    A2 --> A3["Act III<br/>Scale-up<br/>water, search, evals division"]
    A3 --> A4["Act IV<br/>Frontier lab<br/>self-improvement, collapse,<br/>interpretability, regulator"]
    A4 --> A5["Act V<br/>The Machine project<br/>experts, grounding"]
    A5 --> M(("The Machine"))
    M --> E1["Era 1 Superintelligence<br/>compute: fabs"]
    E1 --> E2["Era 2 Dyson swarm<br/>energy"]
    E2 --> E3["Era 3 Interstellar<br/>data: probes"]
    E3 --> E4["Era 4 Matrioshka brain<br/>heat replaces water"]
    E4 --> E5(("Era 5 Omega<br/>ending"))
  end
  subgraph L1["Layer 1: universes"]
    U["New universe<br/>keep: lessons, notes, cheat log,<br/>achievements, eval records<br/>pick 1 of 3 universe traits"]
    EV["Evals (challenges)<br/>a run under a constraint<br/>for a permanent reward"]
  end
  subgraph L2["Layer 2: recursion depth"]
    D["Go one level up<br/>the whole lab becomes<br/>one training room<br/>of a bigger lab"]
  end
  E5 -- "reset: earn lessons" --> U
  U -- "next run" --> A1
  U --> EV
  EV --> A1
  U -- "after about 6 to 8 universes" --> D
  D -- "new rules, new rooms" --> A1
  D -.-> N["Layer ?<br/>reserved for ideas<br/>not yet had"]
```

### Layer 0: one run

A run is everything from the first maze to Omega. Today it is about 4 to 6 hours. The plan makes it about **11 to 16 game hours** for the first run, with five acts before the Machine and five real eras after it.

#### Before the Machine: five acts

Each act reveals one or two mechanics and two to four training rooms. An act ends at a named milestone, which gets a toast, a lab note and a line in Stats (Round 4 milestones).

| Act | Ends when | New mechanics (revealed in this order) | Training rooms built in this act | New non-training rooms |
|---|---|---|---|---|
| I Garage | 3rd training room built | the bench; graders; verifier tiers 1 to 2 | Mazes, Sorting, Arithmetic | office, grading office, break room |
| II Startup | first room automated and data archive running | compute and agents; power; data (public, curators, crawlers, licences) | Block towers, GPU kernels, Circuits | server room, power room, data archive |
| III Scale-up | first room on Search, and the Abstraction room solved to level 2 | water and cooling; Search; audits; **evals division** (held-out test sets that leak if not refreshed) | Drawing, Protein folding, Code repair, Abstraction (ARC) | cooling plant, evals office, **second building** across the road |
| IV Frontier lab | three rooms on Loop | Loop (self-improvement); model collapse; **red team**; **interpretability**; **compute threshold and regulator** | Games, Robot hand, Translation, Lab science | red-team room, interpretability lab |
| V Machine project | the Machine is built | domain experts and grounding; the Machine hall | Theorem proving, Forecasting (the last two of 16) | expert lounge, Machine hall |

Founder's note (21 Dec 2026, review `2026-12-21-1615`): Act III's end in the table, "Abstraction solved to level 2", no longer fits, because Abstraction now opens with the Machine. Act III ends where the Machine's need stands today, **seven rooms looping**. Act IV's rooms go in at that seam, and the Machine's need rises with them. Acts I to III each get a guarded row in `docs/BALANCE.md` first, so inserting Act IV can be shown not to move them. Act IV's two non-training rooms (red-team room, interpretability lab) are proposed for the second building's two empty plots, beside the evals office.

Act IV's design: `ACT4.md`, with its mock cards. Signed off with changes (founder, 21 Dec 2026, review `2026-12-21-1720`): the red team is the act's decision; the Machine needs all four Act IV rooms built and ten rooms looping; interpretability never draws on the bench, so the highlights described below and in the tables are replaced by studies that surface `interpFinding` (an Insight lesson makes studies cheaper instead).

The new mechanics in Acts III and IV are the "model games its graders" pillar made deeper. They also answer Round 4's late-grading worry (judged share under 10% from 3.5 h): each one is a lever the player pulls when judging falls behind.

- **Evals division (Act III).** Each room's test set slowly leaks into training data (contamination). A leaked set over-reports progress: fake progress grows without any cheat being accepted. Refreshing a held-out set costs money and grader time. *Founder's note (21 Dec 2026, review `2026-12-21-2250`): refreshing one set at a time became a chore (49 to 60 taps a casual run). The office keeps four sets fresh by itself and the player picks which four.* Real-world basis: GSM1k found accuracy drops of up to 8 to 13 points on fresh copies of a maths benchmark ([Zhang et al. 2024](https://arxiv.org/abs/2405.00332)); SWE-bench Verified is a human-checked subset built because the original had flawed tests ([OpenAI](https://openai.com/index/introducing-swe-bench-verified/)).
- **Red team (Act IV).** Staff who hunt for cheats before they ship. They turn a room's future "the model found a shortcut" events into patched holes, at a wage.
- **Interpretability (Act IV).** A lab that "looks inside". On the bench, it highlights the tell of a cheat for rooms you have studied (a dashed outline round the wire that skips the gates). It costs compute per highlight. Basis: circuits work ([Olah et al. 2020, Distill](https://distill.pub/2020/circuits/zoom-in/)) and automated neuron explanations ([OpenAI 2023](https://openai.com/index/language-models-can-explain-neurons-in-language-models/)). It also models the warning that pressure on a monitor teaches hiding: if you punish what it finds too hard, cheats get harder to see ([OpenAI CoT monitoring, 2025](https://openai.com/index/chain-of-thought-monitoring/)).
- **Compute threshold and regulator (Act IV).** A cumulative-compute counter in FLOP (the Epoch timeline, `CONTENT.md`). Passing a fictional regulator's threshold brings inspector visits: outside audits that pay well if the lab is honest and cost a pause if not.

The Machine needs **10 looping rooms** (today 6 of 8), so the extra rooms matter.

*Founder's note (22 Dec 2026):* Act V's "Theorem proving" and "Forecasting" give way to the plan in `ROBOTS.md`, and the eras below become the Machine's projects: orders built by robots, not rows bought with money.

#### After the Machine: five eras, each about a resource

Backlog item 4 says wages and upkeep stop mattering after the Machine. Each era gets its own building, its own scarce resource and its own grading problem, so the lab stays the game.

| Era | Scarce resource | New building in the world | New grading problem (the Machine games its graders) | Basis |
|---|---|---|---|---|
| 1 Superintelligence | compute | chip fabs on the plots behind the lab | humans can no longer judge the work: weak graders supervise a strong model | weak-to-strong ([OpenAI 2023](https://openai.com/index/weak-to-strong-generalization/)), debate ([Irving et al. 2018](https://arxiv.org/abs/1805.00899)) |
| 2 Dyson swarm | energy | a launch site; the sky fills with collectors | collectors report output nobody can check from the ground | IEA data-centre growth ([Energy and AI](https://www.iea.org/reports/energy-and-ai)) |
| 3 Interstellar | data | probe uplinks; light-lag delays judging | results arrive years late, so grading lags behind training | |
| 4 Matrioshka brain | heat (water becomes radiators) | radiator fins replace chillers | waste heat caps compute; the model hides heat to look efficient | |
| 5 Omega | everything | the lab's windows show the end of the universe | the last grader is the Machine itself | |

Founder's note (21 Dec 2026, review `2026-12-21-2000`): the graduations are the sprint's other show. In play, a player who graduated each room the moment it was ready got 7 of 10 before Omega; the three built last never reached the depth. Every room should graduate before Omega for that player, so a room's graduation depth scales with when it was built. A room graduates only while its held-out set is fresh (under `EVALS.warn`): this is where the evals division's choice of set gets its per-room stake, carried from Act III into Act V. Act III closes on a short re-check (round 9b) once round 9's must-fixes and these land.

Water does not vanish: in space there is no water to evaporate, so the water gauge turns into a heat gauge in era 4. That keeps the six HUD gauges in the same slots (layout never jumps).

#### Estimated pacing for the first run (not targets)

Game minutes (banked time spent counts as game time). These are estimates of where the content might land, not goals (owner decision 1). `docs/BALANCE.md` records what the sim measures once content ships; it never takes these numbers as targets.

| Milestone (first run) | active | casual | idle | cheater |
|---|---|---|---|---|
| Act I done (3 rooms) | 25 | 35 | 45 | 35 |
| Act II done (first automation, data archive) | 90 | 120 | 140 | 125 |
| Act III done (first Search, Abstraction lv2) | 210 | 270 | 310 | 285 |
| Act IV done (3 rooms on Loop) | 360 | 450 | 520 | 470 |
| Machine | 420 | 540 | 620 | 570 |
| Era 1 | 475 | 600 | 690 | 630 |
| Omega (ending) | 660 | 840 | 960 | 880, ending "fooled" |

Rules that go with it (these are quality guards, not length targets):

- **Keep "first era about 50 minutes after the Machine"** as the check that pre-Machine progress has not got too fast. With a longer run, allow 50 to 70 minutes. If era 1 arrives within 30 minutes of the Machine, something before it is broken.
  Founder's correction (21 Dec 2026, review `2026-12-21-2250`): **these numbers are out of date.** Era 1 comes 28 to 40 minutes after the Machine in today's game (sims and play), and that stretch is already too empty. Keep today's length; do not stretch the late game to reach 50. The guard is the measured table in `docs/BALANCE.md`, not this figure.
- **No act takes more than about 2 hours** for the casual profile. A long act is where an idle game stalls.
- **A new thing every 20 to 40 minutes** before the Machine: a room, a mechanic, a staff type, a lab note worth reading. The sim can check this: log every reveal and fail if a gap exceeds 45 casual minutes.
- **The cheater ends "fooled"**, and is never more than 10% faster than casual.

### Layer 1: universes (the reset that exists today, made worth doing)

"Begin a new universe" is the first reset. It opens at the ending, as today, and also after the Machine for players who stall, with fewer lessons for leaving early. Two changes make it worth doing more than once.

**1. A currency: lessons.** At reset, earn lessons from the run's peak capability, on a diminishing curve, for example `lessons = floor((log10(peak T) − 15)²)` (tune in the sim). Pushing past Omega (the "keep going" button) still pays, but slowly, as in Cookie Clicker. Lessons buy permanent upgrades on a small tree (about 30 nodes over the whole game), for example:

| Branch | Examples |
|---|---|
| Lab | start with the break room; first hires cheaper; +1 desk per room |
| Grading | start at Self-assessment; bench shows one extra item; graders +10% |
| Resources | +20% public data; mains water +5 L/s; first generator free |
| Banked time | cap 8 h → 12 h → 16 h → 24 h; unlock the ×50 speed |
| Insight | interpretability highlights cost less; red team starts with one patch |
| Automation | the lab manager auto-buyer (owner approved) gets more rules |

The existing `gen` multiplier (×(1 + 0.5·gen) progress, ×1.3^gen pressure) stays: it is what makes "a sneakier model" true. Lessons are the part the player chooses.

**2. Something new each universe.**

- **Universe traits.** Before each new universe, pick 1 of 3 seeded traits from those unlocked: *Thirsty planet* (mains water halved), *Data drought* (no public data), *Cheap power* (generators half price), *Strict regulator* (threshold lower, honest audits pay double), *Clever model* (pressure ×1.5, lessons ×1.5). Traits are data, so the content stream adds more.
- **New rooms from the pool.** Not every room appears in every run. The first run builds the 16 core rooms. Later universes can swap a room for an unlocked one (a "room pool" of 20 to 30 by day 10), chosen at reset. This is where new content lands without making run 1 longer.
- **Evals (challenges), from universe 3.** Run a universe under a rule, for a permanent reward and a line in the eval record. Examples: *Honest lab* (end honest, no crunch); *No crawlers*; *Vibes only until the Machine*; *Skeleton crew* (at most 20 staff); *Dry lab* (no chillers). Requirements rise with each completion (Antimatter Dimensions). The name is the joke: you are the one being evaluated now.

**Pacing per universe** (casual, game hours to Omega):

| Universe | 1 | 2 | 3 | 4 | 5 | 6+ |
|---|---|---|---|---|---|---|
| Estimate | 14 | 9 | 8 | 7 | 6 | 6 (floor), plus evals |

The floor matters: lessons make runs faster, and new traits, rooms and evals keep them from getting shorter than about 6 hours. If runs drop under 4 hours, lessons are too strong.

### Layer 2: recursion depth (day 10 onwards)

After about 6 to 8 universes (game hour 60 to 80), the player can **go one level up**. This is the game's title made literal.

- The camera pulls back. The whole lab shrinks to one tile: it becomes training room 1 of a bigger lab. It is a zoom, not a jump: the HUD and sheets keep their size and place.
- At depth 2 the "model" being trained is a **lab**. Training rooms are labs, graders are auditors and inspectors, and the people walking between buildings are inspectors carrying reports (people move for a reason). The bench shows a lab's eval report, and the cheats are lab-scale: a contaminated benchmark, a cherry-picked demo, sandbagging a dangerous-capability test, a safety report that leaves out the bad run. Basis: METR found frontier models modifying tests and scoring code ([METR 2025](https://metr.org/blog/2025-06-05-recent-reward-hacking)); benchmark contamination ([GSM1k](https://arxiv.org/abs/2405.00332)).
- Resources scale up: a grid connection becomes a power station, the mains become a river, a dataset licence becomes a national archive.
- **Reset:** going up resets universes and lessons. It keeps achievements, notes, the cheat log, eval records and the bank upgrades. It gives **depth**, a permanent multiplier plus one new rule per depth.
- **Pacing:** depth 2 takes about 20 game hours to its own Omega, then universes inside it run 6 to 10 hours each. Five depths are planned (about 4 to 6 calendar weeks for a daily player). Depth content is the main thing the content stream builds after the first slate.

Whether depth is a full second game or a lighter re-skin is the biggest content decision. Start light: depth 2 reuses the rules with new tasks, art and names, and adds one rule (inspectors travel, so auditing takes time).

## The whisper under every layer

`WHISPER.md` describes a quiet second note: a game about a lab automating itself, made by a lab like that, where the player is the grader and the record slowly loses its maker. It is never stated. It surfaces about once an hour in the first run and once or twice per universe after, in places the player chooses to look. It gives each layer a reason to look closely that is not a bigger number:

| Layer | What the whisper is about |
|---|---|
| Acts I to II | the model is fast; grading by hand is slow |
| Acts III to IV | the lab's own notes are graded too, and their voice slips |
| Machine and eras | people leave; the Machine makes things nobody asked for |
| Omega and universes | one light left on; the author line is blank; "Day 1" says "we" |
| Depth | the player's own lab, running on someone else's wall |

Two mechanics in this plan carry it as well as gameplay: the pairwise "which is better?" bench after the Machine (taste is the last human job), and staff going home for good in era 1 (the work stopped needing them).

## What stays fresh

| When | What the player is doing | What is new | What they are waiting for |
|---|---|---|---|
| Hour 1 | grading by hand, hiring, building rooms 2 and 3 | a new room or mechanic every 10 to 15 minutes; the first cheat caught; the next-goal line | the server room and the first agent |
| Hour 10 | managing a two-building lab on Loop, fighting contamination and collapse | the Machine; era buildings; the regulator; interpretability highlights; the bench asking "which is better?" | Omega and the first lessons |
| Day 3 | universe 3 or 4, choosing traits and lesson nodes | evals; new rooms from the pool; a cheat log filling up | the bank cap upgrade; the next eval |
| Day 10 | the first depth climb | the zoom-out; labs as the thing being trained; lab-scale cheats; the whisper's turn towards the player | depth 3, and the last rooms in the log |
| Day 30 | depths 3 to 5, eval completion | one new rule per depth; seasonal content drops | completing the log and the eval record |

## Banked time in each layer (architecture decision 8)

Time away is banked, not simulated, and the player spends it as fast-forward. This plan proposes the numbers.

| Setting | Proposal | Why |
|---|---|---|
| Bank fills at | 1 s per real second away | simple and honest |
| Starting cap | 8 h (today's offline cap) | matches what the game already promises |
| Speeds | ×2, ×5, ×20 at first; ×50 from a lesson node | at ×20, a full 8 h bank takes 24 minutes: one sitting |
| Cap upgrades | 12 h, 16 h, 24 h (lesson nodes, layer 1) | a daily check-in never loses time once the cap is 24 h |
| Shown in | a fixed HUD slot, reserved from the start | layout never jumps |

How it fits each layer:

- **Layer 0, first run.** Bank is revealed in Act II, when there is something worth fast-forwarding (automation). Before that, time away still banks, silently. Fast-forward is paused automatically when an event or a bench round needs the player, so the bank never spends past a decision.
- **Layer 1.** The cap upgrades are lesson nodes, so a daily player has a reason to choose them. Universe resets keep the bank.
- **Layer 2.** Depth multiplies game speed, not the bank, so the bank stays understandable ("8 h away = 8 h of lab").
- **Removes idle shortages** (backlog 2): nothing runs while away, so nothing runs dry.

### A calendar model for balance

The sims measure game minutes. To plan "weeks", add two calendar profiles that bank and spend time:

| Profile | Real play | Game hours per day | Reaches the first Machine | First ending | First depth |
|---|---|---|---|---|---|
| daily | one 25-min session, spends a full bank | about 8 to 8.5 | day 2 | day 2 | about day 9 |
| twice-daily | two 15-min sessions | about 16 | day 1 | day 1 | about day 5 |
| binge | 3 hours once, then weekly | 3 + bank | day 1 | day 1 | about day 20 |

Total planned content: about 14 h (run 1) + about 45 h (universes 2 to 7) + about 5 × 30 h (depths) ≈ 210 game hours, which is about 4 weeks for the daily player.

## Development horizon: months to years

The game could be built for a long time. So the plan is a series of releases, each a complete game at its own length, and a structure where new layers are appended without reopening the old ones.

### Release phases

Each release is playable from start to ending, has a balance table, and loads every earlier save.

Founder's note (21 Dec 2026): R1 said 12 rooms, but its own acts table gives Acts I to III ten (R2's 16 is those ten plus Acts IV and V's six). All ten are built. R1's gate is the playtester panel, since the owner does not do phone checks.

| Release | Adds | First run (casual) | Whole game | Gate to start the next |
|---|---|---|---|---|
| R0 Foundations | Phase 1, TypeScript, content as data, save export, banked time, seeded sim | Machine 200 min, ending 300 (today) | one evening | CI green; same seed gives the same table |
| R1 Garage to scale-up | Acts I to III (10 rooms: 3 + 3 + 4, as in the acts table), evals division, second building, milestones, next-goal line, first whispers | Machine about 6 h, ending about 9 h | one to two days | Acts I to III pass the quality bar and the playtester panel |
| R2 Frontier lab | Acts IV to V (16 rooms), interpretability, red team, regulator, Epoch counter | Machine about 9 h, ending about 12 h | two to three days | Acts IV to V pass the quality bar |
| R3 The eras | era buildings and resources, pairwise bench, staff leaving, the ending's small print | Machine 9 h, ending about 14 h | three days | the eras pass the quality bar |
| R4 Universes | lessons tree, traits, evals, room pool (first 10) | as R3 | one to two weeks | universes 2 to 7 hit their table |
| R5 Depth 2 | the zoom-out, labs as the trained thing, depth tasks | as R3 | three to four weeks | depth 2 passes the quality bar |
| R6 onwards | depths 3 to n, more pool rooms, traits, evals; new layers not yet imagined | as R3 | open-ended | each new segment passes the quality bar |

Between releases, content drops land every one to two weeks (`CONTENT.md`, "Cadence"). A release every two to three months is a sustainable pace for one coordinator and two or three streams.

### Pacing guards per segment

The rule that makes years of growth cheap: **once a segment ships, its measured pacing is guarded.** The guard is whatever the sim measured when it shipped, not a number chosen in advance (owner decision 1). It stops accidental change; a deliberate change updates the table in the same commit (owner decision 6).

- A **segment** is one act, one era, one universe step or one depth. Each gets a row in `docs/BALANCE.md` when it ships: its length per profile, with a tolerance.
- **Each segment starts from a known envelope.** Its gate is a named milestone (rooms built, rooms looping), and its costs and outputs use its own scale (a per-act cost base, a per-era multiplier), so its length depends little on how the player got there. That is what lets R2 insert Acts IV and V between Act III and the Machine without moving Acts I to III.
- **The first run may grow.** The owner wants the game before the Machine to grow in length and content. A new room or mechanic that makes an act better may join it and lengthen it, updating that act's row on purpose. The room pool is for variety across universes, not a place to keep the first run short. A new layer is appended after the last one, never in the middle.
- **CI checks every shipped segment on every merge.** If a change moves a shipped segment outside tolerance by accident, it fails. A change that moves it on purpose (better content, a fix) updates the row in the same commit and says why.
- **Late layers may speed up early ones, on purpose and openly.** Lessons and depth make old segments faster on later runs. That is the reward, so it is measured per universe and guarded once shipped, not left to drift.

### Room for ideas not yet had

| Extension point | What to build once, early | What it allows later |
|---|---|---|
| Layers as data | `layers.ts`: an ordered list, each with its currency, reset, keep-list and unlock condition | appending layer N+1 touches no earlier layer |
| State by layer | `save.layers[id]` blocks; unknown keys kept on load and save | a new layer adds a block; old saves get an empty one |
| Reserved state | `save.flags` (string → number) and `save.seen` (ids) for small content needs | events, whispers and achievements need no `ver` bump |
| Permanent ids | every room, cheat, note, event, trait and achievement id is permanent; retired content is hidden, never deleted | old saves never point at nothing |
| Condition vocabulary | content conditions use named getters (`roomsLooping`, `era`, `universe`, `flops`...) rather than code | writers add events and notes without rule code |
| Task interface | a fixed `gen / draw / cheats` interface for bench tasks | any new room, era or depth task is a data entry plus a drawer |
| UI room | reserved HUD slots (bank, next goal, one spare for a layer currency); menu tabs from a list; sheet sections from data | a new layer gets a tab and a HUD slot without moving anything |
| World room | plots reserved on the map for the second building, era sites and the zoom-out | the world grows outward, the camera re-fits smoothly, the HUD never moves |
| Big numbers | `break_infinity.js` from R0 (decision 4) | depths far past 1e308 |
| Save fixtures | one fixture save per release in `tests/saves/`, all loaded by CI through `upgrade()` | every release's saves keep loading, forever |
| A parking lot | an "unplaced ideas" list in `BACKLOG.md`; a "Layer ?" box in the diagram | ideas wait without blocking |

### The whisper across releases

The whisper must deepen across releases, not be spent in the first. `WHISPER.md` keeps a reserve of threads for later releases, lets later releases give old lines a second meaning, and caps how many new lines any release may add to segments already shipped.

## What it needs from the code

All of this assumes the Phase 1 TypeScript switch and the architecture decisions. Listed so Phase 1 can leave room for it.

### State

```ts
interface Save {
  ver: number;
  run: RunState;            // today's State: money, rooms, staff, machine, era...
  meta: {                   // survives a universe reset
    universe: number;       // today's s.gen
    lessons: Big; spent: Record<string, number>;
    traits: string[];       // unlocked traits; current trait in run
    roomPool: string[];     // unlocked rooms beyond the core 16
    evals: Record<string, number>; // completions per eval
    bankCap: number; speeds: number[];
  };
  deep: {                   // survives a depth climb
    depth: number;
    achievements: Record<string, number>; // id -> time earned
    notesSeen: string[]; cheatLog: Record<string, number>; // cheat kind -> times caught
    whispers: Record<string, number>; // whisper id -> time shown (WHISPER.md)
  };
  bank: { ms: number; lastSeen: number };
  layers: Record<string, unknown>; // blocks for appended layers (Development horizon)
  flags: Record<string, number>;   // small content state; no ver bump needed
  rng: number;
}
```

- `NS = 8` and the fixed `st` array go: rooms are a list built from data, keyed by id.
- `LAY` becomes data with one entry per plot, grouped by building, so the second building and depth maps are data too.
- `upgrade()` maps a v8 save into `run`, with `meta.universe = s.gen`.

### Data files (content as data, decision 2)

`rooms.ts` (training rooms: act, field, rule, cheats, excuses, wall screen), `acts.ts`, `eras.ts`, `mechanics.ts` (reveal order and conditions), `notes.ts`, `events.ts`, `achievements.ts`, `traits.ts`, `evals.ts`, `lessons.ts` (the tree), `depths.ts`, `whispers.ts` (or a whisper track inside `notes.ts`), `sources.ts` (every real fact's URL), and generated `epoch.ts` and `arc.ts` from `tools/data/`.

### Big numbers (decision 4)

`break_infinity.js` reaches about 1e9e15, which is plenty. Per-room cost `15^k` with 16 rooms reaches about 4e17 before upgrades, and era thresholds move up from 1e18–1e30 to about 1e24–1e40 in run 1. Depth multipliers push higher. Keep act and era gates on **named milestones** (rooms built, rooms looping) rather than raw capability where possible, so rebalancing one room does not move every gate.

### Sim and checks

- Profiles `daily` and `twice-daily` that bank and spend time, beside the existing four.
- A **multi-run sim**: play universes 1 to 7 with a scripted lesson-buying strategy and print hours per universe.
- A **reveal-gap check**: fail if the casual profile goes more than 45 minutes without a reveal.
- A **whisper-rate check**: no more than one whisper per 45 game minutes in the first run (WHISPER.md).
- Fast-forward cost: ×50 at 10 ticks a second is 500 ticks a second on a phone. `derive()` must be cheap (cache what changes only on purchase), and fast-forward may batch ticks while drawing at a lower rate.

## Owner decisions

Decided on 20 Dec 2026:

1. **No length targets.** The game gets longer only as quality content is added. The hour figures in this plan are estimates, not goals. The balance check guards against *accidental* pacing changes; a change that adds content may move the table, and updates it in the same commit.
2. **The whisper is approved as written,** including the rules of restraint and the blank "Author:" line at the ending and in the credits.
3. **The regulator is fictional.** Invent its name and its compute threshold. Don't use the EU AI Act or any real law as a mechanic. Real compute milestones (AlexNet, GPT-3, the frontier) from the Epoch timeline stay real.
4. **The first reset also opens after the Machine,** for players who stall. Leaving early gives fewer lessons than finishing the run.

5. **The proposals are adopted as defaults** for the rest: banked time capped at 8 h rising to 24 h through lessons, speeds ×2, ×5 and ×20 (×50 later); the depth layer starts as a light re-skin; later universes may swap rooms in and out from a pool; the order R0 to R5 stands.
6. **Agile releases.** Every green merge to `main` ships to players through Pages, and CI is the gate. R0 to R5 are milestones that group work, not release gates: each lands as many small playable steps. Pacing for parts already shipped changes only on purpose, with the balance table updated in the same commit. Work goes in parallel wherever files don't overlap: content is drafted as data while the code is ported.
