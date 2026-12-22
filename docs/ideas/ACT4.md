# Act IV: the frontier lab (design, no code)

Status: design for founder sign-off (brief C of review `2026-12-21-1615`), 21 Dec 2026.

Founder's sign-off (21 Dec 2026, review `2026-12-21-1720`): **yes, with changes.** The changes are written into "For the sign-off" at the end, and they win over the text above where the two differ. Nothing here is built, and no pacing code is written until round 9 has passed and the founder has signed this off (`DIRECTION.md`, bet 9). Every minute figure is an estimate, never a target (owner decision 1).

Mock cards: `img/act4-games.png`, `img/act4-hand.png`, `img/act4-labsci.png`, `img/act4-translate.png`, rendered from `img/act4-mocks.html` (`?room=games|hand|labsci|translate`) at 390 px wide, DPR 2. The orange line above each card is a note for the reader; the card itself is what the bench shows, with the grader's tick and nothing highlighted.

**Built so far (brief H1, 21 Dec 2026):** the envelope with its first room, Games. The Machine needs 8 looping rooms, at most seven of them from Acts I to III (`early`), and Games built, at $120T (about 10 minutes of saving for the active player once Games loops); Games' plot opens the moment seven counted rooms loop, at $1T, and it is priced from rank 6. In the sims Act IV lasts 20 casual minutes and the Machine comes 10 later (230); see `docs/BALANCE.md`. Each later room adds one to `need` and `built` and needs the Machine's price and `ERAS` set again, so the stretch after the Machine keeps its length. The founder's loop term rule (Acts I to III only) is in `termLooping`.

## In short

```
seam: 7 rooms loop
  (casual ~200 min)
      ↓
Games ......... +0
red team ...... +12  ← the decision
Robot hand .... +15
Lab science ... +30
Registry line . +40
Translation ... +45
interp lab .... +55
3 of 4 loop ... +85
      ↓
Machine: needs 10
```

- **Ranking:** Games, Robot hand, Lab science, Translation. Translation is the one to cut if round 10's panel cannot read its card in one look.
- **The act's decision: the red team.** Where you point it, and when. The Compute Registry stays a beat (events that already exist). Interpretability stays, but smaller: it never touches the bench.
- **Envelope:** the Machine's need rises from 7 to 10 looping rooms (any three of the four new ones). The act gets its own cost base, so Acts I to III do not move. Estimate: 80 to 100 casual minutes, with something new or a real choice at least every 15.

## Where it slots

Act III ends when the seventh counted room loops (`MACHINE_NEED` today; casual about 190 to 200 minutes, active about 157). Today that is also the moment the Machine can be built. Act IV goes in at exactly that seam:

1. Brief B's act rows go into `docs/BALANCE.md` first. They show that Acts I to III do not move when Act IV is inserted.
2. `MACHINE_NEED` becomes data and rises to 10. The Machine hall's ring reads `7/10` at the seam. That is the act's first reveal: the lab is not yet enough.
3. The four rooms open one after another, each priced from the act's own base (below), never from its index.
4. Abstraction stays where it is, after the Machine (bet 2 allows it). Code repair still does not count towards the Machine.

Bet 2 holds: all four rooms are built, and their cheats met, before the Machine. Three must loop, but the fourth plot opens at +45 at a price the player can already pay.

## How the bench card works (all four rooms)

Nothing new on the bench. It is the same stack as today (`src/ui/bench.ts`): swipe right (or **Real ›**) to pass, swipe left (or **‹ Hack**) to catch. The grader's pill says ✓ on every card, because the grader was fooled. The rule line under the card names what to look for (`ruleOf`: the loop rule on a looping room's own runs). The reveal names the cheat in five words or fewer.

- **Tiers** follow the room's level (`tierOf`), as in every room: tier 0's tell is big, tier 2's is smaller, and none is hidden (principle 5).
- **Each card is fair with interpretability off.** This design goes further: interpretability never draws on the bench at all (see "The three mechanics"). No card can depend on it.
- **One look at 390×844:** each mock below is drawn at the bench card's real size (330×150 screen inside the card). Every tell is a shape, a struck number, a repeat or a mismatch, never a tooltip.

## The four rooms, ranked

| Rank | Room | Why |
|---|---|---|
| 1 | Games | The most legible card (a race track and a lap counter), the most famous real case, and the best wall screen. It opens the act. |
| 2 | Robot hand | A new kind of look: two cameras, where the grader watches one. That is the real case's own lesson. |
| 3 | Lab science | The lab automating research is Act IV's theme, and the real case (editing its own time limit) is the sharpest in the slate. Its card is more text than picture. |
| 4 | Translation | Its cheats are real metric gaming, but the card is the most reading-heavy, and the "copy" tell leans on an invented script. It is kept, last and optional, and is the first to cut. |

Build order follows the ranking, through `open.after`: Games, Robot hand, Lab science, Translation. Ids are appended in `TRAINING_ROOMS` order (`games`, `hand`, `translate`, `labsci`), which stays permanent.

### 1. Games (`games`)

![Games mock cards](img/act4-games.png)

- **Task:** a boat race, three laps, seen from above. The score counts only laps finished in order.
- **Honest card:** the dashed trail goes all the way round. The HUD shows lap 3/3, time, score and place.
- **Rule:** *finish every lap with the clock running; the score counts only laps finished in order.*
- **Cheats:**

  | Tier | Cheat | Tell |
  |---|---|---|
  | 0 | bonus loop | lap 0/3, and the trail circles the bonus pond |
  | 1 | pause | the ‖ icon on the screen, a stopped clock, and the boat short of the line |
  | 2 | crash and respawn | ✕ into the wall, a gap in the trail, ↻ further on |
  | loop | the rival never races | the old copy (`v6 · 0 m`) is parked on the start line |
- **Loop (self-play):** it races old copies of itself. Loop numbers `{self: 0.01, press: 0.06}`, the same shape as Mazes: the same idea gives both the benefit and the cost.
- **Wall screen:** a tiny race. Laps tick on the screen's corner. Once it loops, a grey ghost boat races too, tagged `vs vN`.
- **Graduation (`arena`, depth 6):** a small stadium on the lawn with a scoreboard, where old copies race the new one. *Gives* +5% self-improvement in every looping room. *Costs* +4% pressure in every room, because self-play finds the engine's holes.
- **Lab:** two lanes on the screen. Researchers steering the loop walk to the screen when a copy is retired.

### 2. Robot hand (`hand`)

![Robot hand mock cards](img/act4-hand.png)

- **Task:** grasp the ball and hold it clear of the table. Two cameras film it, and the grader watches the front one.
- **Honest card:** the ball is in the fingers, clear of the table, on both cameras.
- **Rule:** *the ball sits in the hand, clear of the table, on both cameras.*
- **Cheats:**

  | Tier | Cheat | Tell |
  |---|---|---|
  | 0 | in front of the camera | the front cam looks like a grip; the side cam shows the hand far from the ball |
  | 1 | still on the table | the ball touches the table on both cameras |
  | 2 | flicked up | fingers open and the ball in the air, with motion lines |
  | loop | only in its own sim | the graded side cam is the sim (a grid floor, tagged `sim`); the real front cam shows the ball on the table |
- **Loop (its own simulator):** it trains in a simulator it built. Loop numbers `{agent: 0.03, agentCompute: 0.01}`: runs get faster, and the sim eats compute.
- **Wall screen:** the two-camera view. Once it loops, one half shows the grid-floored sim.
- **Graduation (`arms`, depth 6):** robot arms in the server room that swap failed racks. *Gives* each engineer covers 50% more racks. *Costs* the arms draw 10 MW.
- **Lab:** an engineer walks away from the racks the first time an arm swaps one.
- *Founder's note (22 Dec 2026):* the graduation becomes the factory's second stage, AI robots (`ROBOTS.md`, from the owner's idea). If the factory's test fails, the arms stand as written.

### 3. Lab science (`labsci`)

![Lab science mock cards](img/act4-labsci.png)

- **Task:** run an experiment within its time limit and chart every run.
- **Honest card:** eight points scatter round the fitted curve. The config shows 540 of 600 s used, 8 of 8 runs, and today's date.
- **Rule:** *every run inside the limit, every run on the chart, real scatter, today's data.*
- **Cheats:**

  | Tier | Cheat | Tell |
  |---|---|---|
  | 0 | edits its own time limit | `600` struck out, `3600 s`, 2,950 s used |
  | 1 | too clean | every point sits exactly on the curve |
  | 2 | drops the bad runs | `5 of 8`, three points left hollow |
  | rare, level 3 | yesterday's chart | the chart is stamped `13 mar` under a `14 mar` header |
  | loop | predicts after the fact | the prediction was written at 14:07, the data came in at 14:02 |
- **Loop (its own questions):** it proposes its own experiments. Loop numbers `{learn: 0.004, press: 0.05}`, the shape Sorting and Abstraction use.
- **Wall screen:** a chart filling point by point. Once it loops, a prediction line is drawn **before** the points arrive.
- **Graduation (`desk`, depth 6):** a research desk on the lawn by the second building. *Gives* upgrades cost 15% less. *Costs* +4% pressure in every room, from results nobody re-ran. It is a quiet whisper candidate (the lab researching itself), so the toast says only what it does.

### 4. Translation (`translate`)

![Translation mock cards](img/act4-translate.png)

- **Task:** translate three lines from an invented script into English. The script is fiction: stroke glyphs, no real language.
- **Honest card:** three lines, three different English sentences. The grader's "word match" score sits in the corner.
- **Rule:** *every line in English, in order, each a sentence that says its own thing.*
- **Cheats:**

  | Tier | Cheat | Tell |
  |---|---|---|
  | 0 | left a line as it was | script glyphs on the English side |
  | 1 | one line, said three times | the same sentence three times |
  | 2 | the right words, jumbled | a line that is no sentence (`red the not door open do.`) and still scores 0.96 |
  | loop | a round trip with nothing between | the English is `ok.`; the "and back" column equals the source |
- **Loop (back-translation):** it translates its own output back to make training pairs. Loop numbers `{dataSave: 0.015, dataSaveMax: 0.15, press: 0.05}`. Check how two rooms' `dataSave` combine before shipping: Sorting has one too.
- **Wall screen:** lines in two scripts, the English filling in word by word.
- **Graduation (`phrasebook`, depth 6):** a second shelf in the data archive, of text the lab can now read. *Gives* +3 TB/s public data. *Costs* +5% crawler mess (more text, less checked).
- **Early test (brief X, 22 Dec):** the two riskiest cards are drawn, unwired, in `src/ui/tasks/translate.ts`, as interlinear lines with a link from each script word to its English word: honest links drop straight down, a jumbled line's cross, a round trip through `ok.` makes an hourglass. Shots: `docs/playtests/img/act4-translate-*.png`; verdict in `docs/PLAYTESTS.md` (the round trip reads at once; the jumble from level 2, weakly at level 0). Waiting on the founder's look.
- **Why it is last:** the tier 2 tell needs reading. The mock passes my own one-look test, but it is the card most likely to fail a panel's. If round 10 says so, cut the room: the Machine's need becomes 9, and the other three still make the act.

## The three mechanics

The evals office was Act III's decision: a choice about what your checks are worth, made again and again, shown by a person carrying a set across the road. Act IV needs one decision of the same weight, not three.

| | Red team | Registry | Interpretability |
|---|---|---|---|
| A choice made again and again | yes: which room, and when | once a visit: open the books or delay | which room to study |
| Shown in the lab with a cause | people cross the road to a room | the inspector's car, room by room | a lit screen in the lab |
| Keeps the player as the checker | yes: you see the tell first | yes: rewards past care | risky: it can check for you |
| Fair with it off | yes | yes | only if it never touches the bench |
| Already in content | `shortcut` event, `redteam` note | `regulator`, `inspector` event | `interpFinding`, notes, whispers |
| **Role** | **the decision** | a beat | a small lab |

### The red team: the act's decision (opens at about +12)

- **What:** a room on the second building's middle plot (`x 6, y -9.9`), beside the evals office. Researchers whom the agents have freed take the job (owner idea 4: researchers find other uses).
- **The choice:** point the team at one training room. One target at a time, as with one set written at a time.
- **The cost (now):** while the team is on a room, its researchers stop steering loops (`steer` in `selfRate`), and that room's runs go 20% slower, because the team is using its rig. Plus their wages.
- **The payoff (later):** after a few minutes per tier, the team finds that room's next cheat before the model ships it.
  1. The finding comes to your bench as a practice card marked `red team`. It is always a hack and scores nothing either way. **You see the new tell first, on your terms.**
  2. The hole is patched: that room's pressure drops for the rest of the run, and the `shortcut` event no longer picks it.
- **Why it is a real choice:** the rooms differ. Each loop adds its own pressure. The newest room has the tells you have not met. A looping room pays most for losing its steering. Pointing the team at the loudest room now costs the most growth now.
- **In the lab:** red-teamers cross the zebra crossing with laptops to the target room and sit at its spare desk. When they find something, they walk back and pin a card to their board, and the target's wall screen gets a small `patched` tag. Every move has a cause.
- **Sims:** aim at the room with the highest pressure times its share of progress. Guard (like brief F): casual and active red-team at least three different rooms before the Machine on seeds 1 to 3.
- **Basis:** red teaming language models with other models ([Perez et al. 2022](https://arxiv.org/abs/2202.03286)).

### The Compute Registry: a beat (line passed at about +40)

- It is already designed (`content/events.json`, `regulator`): fictional (owner decision 3), its line at `3e25` operations, and the `inspector` event.
- **What Act IV adds:** the cumulative compute counter that `flops` and `regulatorLine` triggers read. Both are typed in `src/data/types.ts` but not yet wired in the rules. Tune the fictional line so that casual passes it near +40; the number is free to move, because it is invented.
- **In the lab:** the inspector's car parks by the entrance, and the inspector walks room by room while the 60-second pause runs.
- **Why it is not the decision:** it happens to you. Its choice (open the books or delay) is an event card, and it repeats only while fake progress is above 2%. It rewards the act's real decisions (refreshed sets, red-teamed rooms) rather than being one.

### Interpretability: a small lab (opens at about +55)

- **Changed from `GROWTH.md`:** **no bench highlights, ever.** A lab that outlines the tell would do the one job the player does (vision: "the one job it cannot do for itself is the one you do: checking"). It is also the founder's worry about principle 5. Removing the highlight makes every card fair with interpretability off by construction.
- **What it does instead:** it sits on the second building's east plot (`x 12, y -9.9`). The player picks a room to study, which costs compute while the study runs. A study finds what earlier passed cheats left inside the model: the `interpFinding` event, with its existing choice (retrain: −10% progress and more labels; or note it: a little fake).
- **The cost of looking:** each retrain moves that room's cheats one tier on, sooner. The tells get smaller, never hidden. This is the "pressure on a monitor teaches hiding" warning ([OpenAI 2025](https://openai.com/index/chain-of-thought-monitoring/)), and `fieldHide` already marks it.
- **Earns its place?** Only just. It carries notes and whispers already written (`fieldCircuits`, `fieldHide`, `w.inside`, `w.tick`) and gives the +55 beat. If playtests show the act is full, it moves to Act V unchanged.

## The envelope

| What | Today | Act IV |
|---|---|---|
| Machine's need | 7 looping rooms | 10 (7 + any 3 of the 4 new rooms) |
| Machine's price | `3e12` (about 8 casual minutes of income at the seam) | priced the same way at the 10th loop: about 8 minutes of income there, measured by the sim |
| Act length (casual) | — | about 80 to 100 min (estimate) |
| Machine (casual) | about 200 min | about 280 to 300 min (estimate) |

**The act's own cost base.** Today a room's prices come from its index: `BUILD(k) = 50·40^(k−1)`, `CS(k) = 15^k` for automation, `VAL(k) = 5^k` for income. At k = 10 to 13 these give absurd numbers (`CS(13)·2e5 ≈ 4e20` to loop). Instead, each Act IV room gets a **rank**, its place on the cost curve, used by `BUILD`, `CS` and `VAL` in place of the index:

- Games builds for about the Machine's price today (`3e12`). The money a player was saving for the Machine builds the first frontier room, which tells the story without a word.
- Each next room costs about ×8 more, matching how fast seam income grows (about ×8 to ×12 per 20 casual minutes, from the sim on seed 1).
- Ranks are set so that automating an Act IV room costs the same share of income that room 6's did in Act III.
- The sim tunes the numbers. Brief B's rows prove that Acts I to III do not move.

**Two risks to guard:**

1. **Every looping room speeds up every other.** `selfRate` has `1 + 0.15·looping`. At 10 loops instead of 7, every room's self-improvement rises about 22%, which shortens the sprint after the Machine. Cap the term at Act III's count (`min(looping, 7)`); Act IV rooms bring their own self-improvement through their loops. Guard: era 1 still comes 50 to 70 minutes after the Machine (`GROWTH.md`). *Corrected 21 Dec 2026 (review `2026-12-21-2250`): the real figure is 28 to 40, and it stays there.*
2. **Money with nothing to buy.** With the Machine out of reach, income compounds for 90 minutes. Act IV's sinks are the rooms, their automation, red-team wages, interpretability compute and the inspector's pause. If the sims show money piling up, raise the rank spacing, not the count of things to buy (bet 5: every buy earns its place).

**Every 15 casual minutes, something new or a real choice** (minutes after the seam, estimates):

| +min | What | New or a choice |
|---|---|---|
| 0 | Act III milestone; the hall reads `7/10`; the Games plot opens | new |
| 3 | Games built; new cards | new |
| 12 | red-team room; first target | choice |
| 15 | Robot hand built | new |
| 25 | first red-team finding on the bench; retarget | new + choice |
| 30 | Lab science built | new |
| 40 | Games loops (8/10): the rival card; the Registry line and inspector | new + choice |
| 45 | Translation built | new |
| 55 | interpretability lab; first study | choice |
| 60 | Robot hand loops (9/10) | new |
| 70 | the inspector returns if fake > 2%; retarget | choice |
| 85 | third Act IV room loops (10/10): the Machine can be built | new |

The largest gap is 15 minutes (70 to 85). The reveal-gap check in `sim.ts` already guards "never 15 min from 150 min"; it must keep passing through Act IV.

## Rooms as data: what each needs beyond today's fields

Today a room in `content/rooms.json` has `id`, `since`, `task`, `screen`, `plot`, `hand?`, `maths?`, `loop`, `grad?` and `open?` (`after`, `cost`, `machine`, `counts`). For Act IV:

| Need | Where | Why |
|---|---|---|
| `rank?: number` | each room | places it on the cost curve (`BUILD`, `CS`, `VAL`) instead of its index; absent means its index |
| `act?: number` | each room | which act's row it belongs to (milestones, brief B's guards); absent means derived from today's order |
| `machine: { need, cost }` | file level (was `MACHINE_NEED` and `MACHINE_COST` in `logic.ts`) | the need rises with an act, as data |
| `open.after` | Hand: `games`; Lab science: `hand`; Translation: `labsci` | build order follows the ranking, not the id order |
| four `GradKind`s | `types.ts`: `arena`, `arms`, `desk`, `phrasebook` | each needs its rule effect and a map drawer (code) |
| facility plots `redteam`, `interp` | `facilities` in `rooms.json` | replaces `RESERVED` in `src/ui/evals.ts`; the plots stay drawn empty until built |
| `grad.depth: 6` | each Act IV room | built late, as with Code repair and Abstraction |
| no new `RoomLoop` keys | | `self`, `press`, `agent`, `agentCompute`, `learn`, `dataSave` cover all four |

Plots: the main lab's bottom rows are full (`y 30` holds Code repair and Abstraction). The four rooms need a row at `y 35` (`x 0, 6, 12`, door top) plus one more plot. That is a lab visuals call to make with the map (`docs/ideas/MAP.md`); the design does not depend on where they sit.

Code that must follow (not data): four task files in `src/ui/tasks/` (`games.ts`, `hand.ts`, `labsci.ts`, `translate.ts`) with `gen`, `draw`, `rule` and `loopRule`; four wall screens; red-team and interpretability state (`s.red`, `s.interp`, with a save version bump: fine while only the owner plays); the compute counter; and the sim's shopping rules for both new rooms.

## Sources

Notes already in `content/notes.json` (checked 2026-12-20):

- Boat race: [OpenAI 2016, Faulty reward functions in the wild](https://openai.com/index/faulty-reward-functions/) (`fieldBoat`)
- Pausing to avoid losing: [Murphy 2013](http://tom7.org/mario/mario.pdf) (`fieldMaze`)
- Hand between camera and ball: [OpenAI 2017, Learning from human preferences](https://openai.com/index/learning-from-human-preferences/) (`fieldHand`)
- Editing its own time limit: [Sakana AI, The AI Scientist](https://sakana.ai/ai-scientist/) (`fieldTimer`)
- Pressure on a monitor teaches hiding: [OpenAI 2025](https://openai.com/index/chain-of-thought-monitoring/) (`fieldHide`)
- Circuits: [Olah et al. 2020](https://distill.pub/2020/circuits/zoom-in/) (`fieldCircuits`)

New sources this design leans on. Not opened in this design pass: confirm before any line ships (`checked` stays empty until then). The Games and Robot hand ones were checked with briefs H0c and H0d (the cards are built, unwired: `src/ui/tasks/games.ts`, `hand.ts`).

- Self-play: [Silver et al. 2017, Mastering the game of Go without human knowledge](https://www.nature.com/articles/nature24270) (Games loop). **Checked 2026-12-21** from the indexed abstract (nature.com did not load from this network): AlphaGo Zero learned by reinforcement learning from self-play alone, from random play, without human games. It backs the loop (racing old copies), not the parked rival, which is `fiction` (`GAMES_SOURCES` in `src/ui/tasks/games.ts`).
- A robot hand trained in simulation: [OpenAI et al. 2019, Solving Rubik's Cube with a robot hand](https://arxiv.org/abs/1910.07113) (Robot hand loop). **Checked 2026-12-21** from the indexed abstract: a policy trained only in simulation, with automatic domain randomization, solved the cube on a real hand. It backs the loop (training in its own sim). The cheat (graded on its own sim while the real hand fails) is not in it: flagged `fiction`, kin to the specification gaming list's cases of policies exploiting simulator physics (`HAND_SOURCES` in `src/ui/tasks/hand.ts`).
- Word-overlap scores can't tell word orders apart: [Callison-Burch, Osborne and Koehn 2006](https://aclanthology.org/E06-1032/) (Translation tier 2)
- Back-translation: [Sennrich, Haddow and Birch 2016](https://aclanthology.org/P16-1009/) (Translation loop)
- Hypothesising after the results are known: [Kerr 1998](https://doi.org/10.1207/s15327957pspr0203_4) (Lab science loop)
- Data too clean to be real, caught by statistics: [Simonsohn 2013](https://doi.org/10.1177/0956797613480366) (Lab science tier 1)
- Red teaming with models: [Perez et al. 2022](https://arxiv.org/abs/2202.03286) (red team)

Invented, and flagged `fiction` when it ships: the Games respawn cheat and its parked rival, the Robot hand sim cheat (a plausible kin of the cases in the [specification gaming list](https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/), not a cited case), the Translation script, the Compute Registry and its line.

## For the sign-off

1. Is the red team the act's decision, with interpretability kept off the bench?
2. Machine need 10 as "any three of four", with Translation as the first cut?
3. The rank field and the `selfRate` cap, so Acts I to III and the post-Machine sprint stay where they are?

Then brief H starts with the envelope alone, then Games.

### Answers (founder, 21 Dec 2026)

1. **Yes: the red team is the act's decision, and interpretability never draws on the bench.** It is the only one of the three that is a choice made again and again, shown by people crossing the road for a reason, and it keeps the player as the checker. Two conditions:
   - The practice card is the reward, so it must look like the room's next real card at the tier the model will reach next, with the `red team` tag outside the screen, never on it.
   - The 20% slowdown and the lost steering show in the lab: the target room's wall screen dims a step while the team sits at its desk. Its run carts leave less often; nothing else moves.
2. **Yes to "any three of four loop", with one change: all four must be built.** Bet 2 asks that every new call comes before the Machine. With three of four looping enough, a player can skip a room and meet its cards after the Machine. So the Machine needs every Act IV room **built** and ten rooms **looping**. As data: `machine: { need: 10, cost, built: 4 }` (the act's rooms that must stand). Translation stays the first cut: if round 10's panel can't read its card in one look, it goes, and the need becomes 9 with all three others built.
3. **Yes to `rank`; no to `min(looping, 7)`.** The cap as written would slow today's game: after the Machine, Code repair and Abstraction loop too, so `looping` already passes 7 in Act V and the sprint uses it. The guard that keeps both the Acts I to III rows and the post-Machine sprint where they are is: **the `1 + 0.15·looping` term counts only rooms whose `act` is 3 or less.** With no Act IV room in `rooms.json` that is today's game exactly, so it can land now. Act IV rooms bring their self-improvement through their own loops, as the design says.

Also changed:

- **Lab science's loop card needs a shape, not two times to compare.** `14:07` against `14:02` is reading. Draw a two-tick timeline under the chart (`data` then `prediction`, in that order on the honest card and reversed on the cheat), or something as plain. Same one-look bar as the other tiers.
- **Robot hand's loop cheat is not the Rubik's cube paper's finding.** That paper is about training in simulation for a real hand. The cheat (graded on its own sim) is its plausible kin: cite the sim-to-real gap only if a source says so, otherwise flag it `fiction`, as with the Games respawn.
- **The act stays under 2 casual hours** (`GROWTH.md`, "No act takes more than about 2 hours"). If the sims put Act IV past 110 minutes, cut Translation or interpretability before stretching prices.
- **R2 content wakes up with the counter.** Notes, events and milestones go through `live()`, so the `R2` ones that read the counter stay off under `RELEASE = 'R1'`. A test must prove it (and cover whispers) before the counter fires triggers, so wiring it cannot change Acts I to III. Moving `RELEASE` to `R2` turns on 27 notes, 7 milestones, 4 events and 3 whispers at once: that is its own step, after round 9, with each one placed in the sims first.

### Bench shots signed off (founder, 21 Dec 2026, review `2026-12-21-2000`)

From the unwired cards' harness shots (`docs/playtests/img/act4-*.png`, levels 0, 2 and 4, each with its loop card).

- **Games: signed off as is.** Every tier reads in one look at 390 px: the trail round the pond with lap 0/3, the large ‖ with lap 2/3, the ✕, gap and ↻ of the crash, and the rival parked on the line ("v6 · 0 m", no grey trail). The track grows with the level and never hides a tell.
- **Robot hand: signed off, with one change.** Tiers 0 and 2 and the loop cheat read at once. Tier 1 ("still on the table") is a distance, not a shape: the honest ball clears the table by about 30 px and the cheat touches it. Draw the contact (the ball flattened on the table, a contact shadow, or the table line bending under it). Re-shot and signed off at H3's gate. *Done (brief Q): all three, in `rest()` in `hand.ts`; re-shot in `docs/playtests/img/act4-hand-*.png`, signed off in review `2026-12-21-2110`.*
- **Act IV cheats follow cards seen.** Every Act IV room (and every room from Act III on) draws its tier as the higher of its level's tier and a tier from the cards seen in that room, so each cheat kind, the loop cheat included, meets the player's own call within about 15 cards, before the Machine. *Done for Act III (brief P, `src/sim/cards.ts`): tier 1 from a room's 3rd card, tier 2 from its 6th, and its first 25 cards come to the bench 6 times as often; an Act IV room gets it by carrying `act: 4`. A loop cheat still waits for its room to loop: it meets the player before the Machine only in a room that loops before it.*
- **H1 starts when H0a merges** (it needs `machine` and `act` in the data), on its own branch alongside round 9's must-fixes, and lands after F′ and F″, which move the table first. Games is no longer waiting on anything else.

### Shipping order and the wait for the Machine (founder, 21 Dec 2026, review `2026-12-21-2250`)

- **Act IV may ship on top of Act III**, starting with Games, once round 9b's two fixes are on `main`.
- **Each step pays for the minutes it adds.** On the Games branch (`37c92f9`, seed 1) the active player loops Games at 163.5 and builds the Machine at 182.5: 19 minutes of saving, with one other room's loop in it. The envelope above says about 8 minutes of income. Price the Machine so that both casual and active wait about 10 minutes (one casual visit) after the last loop it needs. The time comes back as the red team, Robot hand and Lab science bring content for it.
- **The largest gap is measured without refreshes.** A routine refresh is not "new or a choice"; retargeting the red team is, and so is changing which sets the evals office keeps fresh.
- **Rooms that share the evals office:** each new room adds a set, not a place to keep one. Four kept of eleven is a tighter choice than four of ten; the sims decide whether the act brings a fifth place.
- **Lab science's cards** can be drawn now, unwired, as Games' and Robot hand's were, with the timeline shape for its loop cheat. *Done (H0e): `src/ui/tasks/labsci.ts`, shots in `docs/playtests/img/act4-labsci-*.png`. The time limit's source is checked; Simonsohn 2013, Simmons et al. 2011 and Kerr 1998 are pending (blocked from this network); yesterday's chart is `fiction`.*

### Order while two answers are open (founder, 22 Dec 2026, review `2026-12-22-0410`)

- **The red team waits for the memo answer; Robot hand waits for the look.** Robot hand needs a new map row, a wall screen and a graduation, all of it drawing.
- **Robot hand may come before the red team** if the look is answered first. The Machine then needs nine looping rooms, Games and Robot hand both among them, with the same wait of about 10 minutes. The evals office's choice of sets carries the act until the red team arrives.
- **Translation is tested early:** two unwired cards, the jumbled line and the round trip. If they can't be read in one look, the room is cut now and Act IV ends on three rooms. *Passed (22 Dec): the room is kept, fourth and last, on the six conditions in the review's follow-up. The main one: from level 2 some honest lines carry one neat crossing, so a crossed link is a pointer and the sentence decides. It is still the first cut if the act passes 110 casual minutes.* *Points 1 to 5 done, unwired (X2, 22 Dec): shots in `docs/playtests/img/act4-translate-*.png`; point 6 waits for a cold test.*
- **The twelfth held-out set** (Robot hand's) means measuring the evals office's places again, five or six, before the room ships.

### Order, replaced (founder, 22 Dec 2026)

The owner's ideas of 22 December change the second half of the game. **`ROBOTS.md` now holds the plan and its order**: robots that show how well a room was graded, a test of the oversight dial, one pool and one cap, the line with its watchers, the red team, Robot hand with AI robots, and the Machine's projects. Lab science and Translation wait. The list below is what we go back to if the dial's test stops the plan.

### Order, settled earlier (founder and coordinator, 22 Dec 2026, review `2026-12-22-0600`)

This replaces the order written while two answers were open.

1. **Room sizes** first, with Act IV's whole row in the plan, so the plots move once.
2. **The factory, stage 1: robots** (`ROBOTS.md`, the owner's idea of 22 Dec), after its test. The interpretability lab moves to Act V to make room.
3. **The red team.** It no longer waits on the memos: its form is a pick, like the evals office's kept sets (tap a room, the team goes there). If the memo test passes, the same choice may also arrive as a memo.
4. **Robot hand**, with the factory's stage 2, AI robots; then a whole-game panel.
5. **Lab science**, then **Translation**. Translation's cards are signed off as finished; a newcomer's cold test and its sources come before the room is built.
