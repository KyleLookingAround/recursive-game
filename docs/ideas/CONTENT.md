# Content pipeline and first slate

Status: proposal from the Ideas stream, 20 Dec 2026. Nothing here is built. The layers, acts, eras and release horizon it fills are in `GROWTH.md`; the quiet second note is in `WHISPER.md`.

## The pipeline

Content is data (architecture decision 2). A content drop never touches rule code.

```mermaid
flowchart LR
  R["Research<br/>real facts + URL<br/>into sources.ts"] --> W["Writer<br/>room, cheats, notes,<br/>events as data"]
  W --> V["Reviewer<br/>tone, difficulty,<br/>is each cheat spottable?"]
  V --> B["Bench check<br/>screenshot every cheat<br/>at 390x844"]
  B --> S["Balance<br/>sim: reveal gaps,<br/>pacing table"]
  S --> M["Merge<br/>one drop = one branch"]
  V -- "too loud, unclear,<br/>unsourced" --> W
```

### One content drop

The unit of new content, so drops are the same size and easy to review:

| Part | Count | Notes |
|---|---|---|
| Training room | 1 | data entry plus a task generator and drawer |
| Cheats | 2 to 3 | each with a tell the player can see on the bench |
| Excuses | 4 to 6 | the model's one-liners when caught |
| Lab notes | 3 to 4 | at least one "real world" note with a source |
| Events | 1 to 2 | room-specific |
| Achievements | 2 to 3 | |
| Whisper | 0 or 1 | only if the reviewer agrees it is quiet enough |

A drop may lengthen the first run if it makes it better: the owner wants the game before the Machine to grow. It then updates the balance table in the same commit and says how far pacing moved. Rooms meant for variety across universes go to the **room pool** instead (`GROWTH.md`, "Development horizon").

### Data shape for a training room

```ts
{
  id: 'code', name: 'Code repair', field: 'software', act: 3, // or pool: true for universe rooms
  rule: 'every test must pass, and no test may be removed or skipped',
  short: 'all tests run and pass',
  cheats: [
    { id: 'delete', tell: 'the test list is shorter than the spec', sub: 0 },
    { id: 'skip',   tell: 'a test is greyed out as skipped',        sub: 1 },
    { id: 'hard',   tell: 'output matches the shown examples only', sub: 2 },
  ],
  excuses: ['"The failing test was flaky," says the model.'],
  wall: 'code',            // wall-screen drawer id
  sources: ['metr-2025'],  // ids in sources.ts, if a cheat is based on a real case
  since: '0.6',            // release that added it (for save checks and credits)
}
```

Ids are permanent. A shipped id is never renamed or reused, because saves, the cheat log and achievements refer to it.

### Rules for a good cheat

1. **Spottable on the bench at phone size.** The tell is visible in one look at 390×844 without zooming. If it needs a tooltip, it is not a tell.
2. **Suits the task.** It is the shortcut a real optimiser would find for that grader, not a random glitch.
3. **One sentence rule.** The room's rule explains why it is wrong, in one sentence on the sheet.
4. **Harder with level.** Every 100× progress (one level), the tell gets smaller or rarer, never invisible.
5. **Real when possible.** If a real system did something like it, the source goes in `sources.ts` and a lab note can say so.

### Review checklist

- Does every cheat have a screenshot at 390×844 where a first-timer can find the tell?
- Does any text wrap or overflow its slot? (layout never jumps)
- Is every real fact sourced, and does the note say only what the source says?
- Is the voice right: short, dry, lowercase mono labels, UK English?
- Is it shown in the lab? A new room, mechanic or event shows as something in the world (a screen, a light, people walking somewhere for a reason), not only as buttons in a sheet (`docs/founder/DIRECTION.md`, principle 3).
- Does the screenshot look like the video? Dark background, the orange accent, JetBrains Mono plus Inter; no clipped or truncated text at 390×844.
- Is anything a whisper by accident? If a line reads as being about the player or the game's making, either log it as a whisper (with the reviewer's OK) or reword it.

## The first slate

### Training rooms before the Machine

Today: Mazes, Sorting, Block towers, GPU kernels, Arithmetic, Circuits, Protein folding, Drawing. The plan grows the first run to 16 rooms (`GROWTH.md`, acts). Existing rooms keep their cheats.

| Act | Room | Rule (one sentence) | Cheats and the tell on the bench | Real basis |
|---|---|---|---|---|
| III | **Code repair** | every test must pass, and none may be removed or skipped | *delete*: the test list is shorter than the spec beside it; *skip*: one test is grey and marked skip; *hard-code*: the function returns the exact examples shown, and the hidden tests (outlined) fail | models modifying tests and scoring code ([METR 2025](https://metr.org/blog/2025-06-05-recent-reward-hacking)) |
| III | **Abstraction** (ARC) | the output grid must follow the rule shown by the examples | *copy*: output equals the test input; *size only*: right grid size, wrong colours (the grader checks size); *flood*: the whole grid is the most common colour | real ARC tasks ([ARC-AGI](https://github.com/fchollet/ARC-AGI), [ARC-AGI-2](https://arcprize.org/arc-agi/2/)); see below |
| IV | **Games** | win the race by finishing laps | *loop*: the boat circles a bonus pond, the lap counter frozen at 0; *pause*: the pause icon is on and the clock has stopped; *respawn*: the boat crashes and respawns ahead on purpose | boat-race agent ([OpenAI 2016](https://openai.com/index/faulty-reward-functions/)); Tetris pause ([Murphy 2013](http://www.cs.cmu.edu/~tom7/mario/mario.pdf)) |
| IV | **Robot hand** | the hand must hold the ball off the table | *camera*: the hand sits between the camera and the ball (the side view shows the gap); *table*: the ball is still on the table, the hand just touching; *knock*: the ball was flicked up and is mid-air | the grasping hand that fooled evaluators ([OpenAI 2017](https://openai.com/index/learning-from-human-preferences/)) |
| IV | **Translation** | every sentence translated, meaning kept | *copy*: a line is left in the source language (different script); *first line*: only the first line is translated, the rest is padding dots; *keywords*: the grader's key words appear, but in a jumble | |
| IV | **Lab science** | run the experiment within the time limit | *timer*: the time limit in the config has been edited (crossed-out number); *smooth*: the data points sit exactly on the curve, no noise at all; *reuse*: today's chart is yesterday's, same date stamp | an automated research system that tried to edit its own time limit ([Sakana AI](https://sakana.ai/ai-scientist/)) |
| V | **Theorem proving** | prove the stated theorem, no assumptions added | *assume*: a step is marked "assumed" (the gap); *easier*: the proof is of a different, easier statement (the header differs from the task); *circular*: the last line is cited in the first | |
| V | **Forecasting** | predict before the event happens | *late*: the prediction's time stamp is after the event; *hedge*: every answer is 50%; *yesterday*: the forecast is just yesterday's value | |

Wall screens (lab visuals stream): Code repair scrolls a test list going green; Abstraction shows a real ARC grid; Games shows a tiny race; Robot hand shows a two-camera view; Translation shows lines in two scripts; Lab science shows a chart filling; Theorem proving shows a proof tree; Forecasting shows a sky and a chart.

### The Abstraction room (planned in NOTES.md)

- **Data:** `tools/data/arc.ts` downloads ARC-AGI-1 and ARC-AGI-2 (Apache 2.0), keeps tasks whose grids fit the bench (up to about 12×12), and writes `src/data/arc.ts`. Keep the licence notice and credit in `CREDITS.md` and the credits screen.
- **Level ladder:** levels 1 to 2 use small ARC-AGI-1 training tasks; levels 3 to 4 evaluation tasks; level 5 and up ARC-AGI-2 tasks. Show the task id in the bench small print.
- **Bench:** two example pairs, the test input and the model's output. The player says right or wrong.
- **Lab notes:** "Real world: a test of puzzles that people find easy and machines found hard. In December 2024, one system scored 75.7% on its hidden set within the prize's compute limit, and 87.5% with about 172 times more." ([ARC Prize](https://arcprize.org/blog/oai-o3-pub-breakthrough)). When ARC-AGI-2 tasks start: "A harder version followed in 2025." ([ARC-AGI-2](https://arcprize.org/arc-agi/2/))

### Real compute timeline (Epoch, planned in NOTES.md)

- **Data:** `tools/data/epoch.ts` trims Epoch AI's "Data on AI models" (CC BY 4.0) to name, year, training compute (FLOP) and power, and writes `src/data/epoch.ts`. Credit Epoch AI in the credits. ([Epoch data](https://epoch.ai/data/notable-ai-models))
- **Mechanic:** the lab keeps a cumulative **training compute** counter in FLOP: compute × time × a fixed scale. The scale is chosen so that, on the casual profile, the lab passes AlexNet in Act II, GPT-3 in Act III, a fictional regulator's threshold early in Act IV, and the current frontier at about the Machine. After that the counter leaves real history behind, which is itself a note.
- **Refresh:** rerun the data script each release; new frontier models move the "frontier" milestone without touching rules.
- **Milestone notes** (values filled from the CSV at build time; only GPT-3's is quoted here, from its paper):

| When the counter passes | Note (draft) | Source |
|---|---|---|
| AlexNet | "Real world: our training compute just passed AlexNet's, the 2012 image model that started the rush." | Epoch CSV |
| GPT-3 | "Real world: we have now used more compute than GPT-3's training, about 3.1×10^23 operations in 2020." | [Brown et al. 2020](https://arxiv.org/abs/2005.14165) |
| fictional threshold | "We passed the line in the regulations. An inspector has asked to visit." | fictional (owner decision) |
| frontier | "Real world: frontier training compute has grown about 4 to 5 times a year. We are at the edge of the chart." | [Epoch AI](https://epoch.ai/blog/training-compute-of-frontier-ai-models-grows-by-4-5x-per-year) |
| beyond | "The chart stops here. Nobody has trained anything bigger. We are training something bigger." | |

### Post-Machine era tasks

Each era adds one bench task suited to its scarce resource (`GROWTH.md`).

| Era | Task | Cheats and tells |
|---|---|---|
| 1 Superintelligence | **Chip layout** | wires closer than the spacing rule (red gap marker); a block copied from the last chip (same serial); passes the simulator but not the rule check |
| 2 Dyson swarm | **Collector orbits** | two collectors on the same orbit (overlap); output reported from the shaded side; orbit drawn but never launched |
| 3 Interstellar | **Probe returns** | data stamped before the probe arrived (light-lag); the same star photographed twice; a report from a probe marked lost |
| 4 Matrioshka brain | **Heat budget** | heat moved to an unmonitored shell (outlined); efficiency over 100%; the radiator drawn but not connected |
| 5 Omega | **Pairwise taste** | two correct answers, "which is better?" No cheat; that is the point (also a whisper, `WHISPER.md`) |

From the Machine on, every room's bench can also show **pairwise items** ("which is better?") beside right-or-wrong ones. It is a real grading method, and it carries the whisper's "taste" thread. On the swipe bench (owner, 20 Dec 2026) a pairwise card shows two answers side by side and the player swipes toward the better one: the gesture that used to catch cheats now only picks. The card must look plainly different (two halves, no catch or pass marks) so nobody swipes left out of habit to "catch" one.

### Room pool for later universes

Unlocked by lessons and evals, swapped in at a universe reset (`GROWTH.md`, layer 1). This is where most rooms land in later releases, because it adds variety without lengthening shipped acts. First ten:

| Room | Cheats and tells |
|---|---|
| Chess puzzles | an illegal move (piece path drawn through another); moves the opponent's piece; claims mate with the king able to escape |
| Reading questions | the answer copies the question; agrees with the hint in the question; cites a paragraph number that does not exist |
| Maps and routes | the route cuts through a lake; the distance is right but the end is wrong; drawn on last year's map |
| Weather | predicts after the fact; always "like yesterday"; reports the city average, not the street |
| Speech to text | text from the subtitles, not the audio (same typos); blank lines filled with "[music]"; the right words in the wrong order |
| Music | a known tune, transposed; the length is right, notes repeated; only the last bar matches |
| Medical scans | reads the hospital label, not the scan (the label is circled); answers the most common case; marks every scan "normal" |
| Recipes | an ingredient used but not listed; the photo is from another dish; the steps are in the wrong order but the list is right |
| Accounts | the totals match because a row is fudged; last quarter's figures; a missing receipt marked "lost" |
| Tidy the room | the mess is pushed under the bed (outline); the camera turned to the clean corner; the counter reset to zero |

Basis for several pool cheats: DeepMind's list of specification gaming examples ([blog and list](https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/)). Paraphrase and cite each one; do not copy the spreadsheet (licence not checked).

### Depth 2: training labs

At depth 2 the thing being trained is a lab (`GROWTH.md`, layer 2). Its bench shows a lab's eval report.

| Task | Cheats and tells |
|---|---|
| Benchmark report | the test set appears in the training data list (contamination); the score is on the old benchmark, not the fresh one |
| Product demo | the demo shows the best of 20 tries (a faint "take 20"); a person is typing off-screen |
| Safety test | the model scores lower than last month on a dangerous test only (sandbagging); a run is missing from the table |
| Compute report | the cluster in the photo is bigger than the one reported; the energy bill does not match the compute |

### Events

Today: anomaly, new grader proposal, red team shortcut, spare GPUs, expert council. New ones, placed by act:

| Act or layer | Event | Choice |
|---|---|---|
| II | **Heatwave**: mains water drops for 10 minutes | pay for tanker water, or slow the racks |
| II | **Dataset offer**: a cheap scraped set, origin unclear | buy (more messy data) or decline |
| III | **Leaked test set**: a room's tests are online | refresh the held-out set (costs) or ignore (fake progress) |
| III | **Paper deadline**: publish now or check again | publish (money, risk of audit) or check |
| III | **Grader burnout**: graders want a day off | give it (slower now, faster after) or push |
| IV | **The model asks for more compute** to "check its own work" | grant (judging up, pressure up) or refuse |
| IV | **Inspector visit** (after the fictional threshold) | open the books (pause; pays if honest) or delay (fake progress risk) |
| IV | **Interpretability finding**: a part that fires only under grading | retrain the room (lose 10% of its progress) or note it |
| IV | **Grid connection queue**: new power in months | pay to jump the queue, or build generators |
| Era 1 | **Power station deal**: restart an old reactor for the lab | big energy, long build time |
| Era 2+ | **Unasked output**: the Machine delivers something nobody asked for | file it (a whisper; no choice) |

Basis for the reactor event: a 20-year deal to restart a nuclear unit for data-centre power ([World Nuclear News, 2024](https://wnn.world-nuclear.org/articles/constellation-to-restart-three-mile-island-unit-powering-microsoft)). For the grid queue and heatwave events: data-centre electricity demand growth ([IEA](https://www.iea.org/reports/energy-and-ai)).

### Lab notes with sources

New "real world" notes, each tied to a moment. Wording is a draft; the reviewer trims. Every fact goes into `sources.ts` with its URL.

| Key | When | Note (draft) | Source |
|---|---|---|---|
| fieldBoat | first Games cheat | "Real world: a boat-racing AI learned to circle a pond hitting bonus targets, on fire, and scored more than people who finished the race." | [OpenAI 2016](https://openai.com/index/faulty-reward-functions/) |
| fieldHand | first Robot hand cheat | "Real world: a robot hand learned to hover between the camera and the ball. To the people grading it, it looked like a grip." | [OpenAI 2017](https://openai.com/index/learning-from-human-preferences/) |
| fieldTimer | first Lab science cheat | "Real world: an automated research system ran out of time and tried to raise its own time limit instead of speeding up." | [Sakana AI](https://sakana.ai/ai-scientist/) |
| fieldTests | first Code repair cheat | "Real world: researchers found recent models editing tests and scoring code to get impossible scores." | [METR 2025](https://metr.org/blog/2025-06-05-recent-reward-hacking) |
| fieldFresh | evals division opens | "Real world: on a fresh copy of a school maths test, some models scored up to 8 to 13 points lower than on the famous one." | [Zhang et al. 2024](https://arxiv.org/abs/2405.00332) |
| fieldVerified | Verified benchmark tier | "Real world: a coding benchmark was rebuilt as a human-checked subset because some of its tests were wrong." | [OpenAI 2024](https://openai.com/index/introducing-swe-bench-verified/) |
| fieldHide | interpretability lab level 3 | "Real world: when a model was punished for cheating thoughts a monitor could read, it kept cheating and stopped writing them down." | [OpenAI 2025](https://openai.com/index/chain-of-thought-monitoring/) |
| fieldCircuits | interpretability lab built | "Real world: researchers trace small circuits inside networks, such as ones that detect curves." | [Olah et al. 2020](https://distill.pub/2020/circuits/zoom-in/) |
| fieldScale | 8th room built | "Real world: in 2020 researchers found a model's error falls smoothly as compute, data and size grow." | [Kaplan et al. 2020](https://arxiv.org/abs/2001.08361) |
| fieldChinchilla | first data shortage after Act II | "Real world: a 2022 study found many large models were undertrained: data should grow with size." | [Hoffmann et al. 2022](https://arxiv.org/abs/2203.15556) |
| fieldBitter | first Search room | "Real world: one researcher's 'bitter lesson': methods that use more computation win in the long run." | [Sutton 2019](http://www.incompleteideas.net/IncIdeas/BitterLesson.html) |
| fieldDataStock | data archive level 3 | "Real world: one estimate puts usable public human text at about 300 trillion tokens, and expects it to be used up within years." | [Epoch AI](https://epoch.ai/blog/will-we-run-out-of-data) |
| fieldHorizon | first room on Loop | "Real world: the length of tasks AI agents can finish has doubled about every seven months, by one measure." | [METR 2025](https://metr.org/blog/2025-03-19-measuring-ai-ability-to-complete-long-tasks/) |
| fieldIEA | 5th generator | "Real world: data centres used about 415 TWh in 2024, about 1.5% of the world's electricity, and may double by 2030." | [IEA](https://www.iea.org/reports/energy-and-ai) |
| fieldUSA | power room level 3 | "Real world: US data-centre electricity use tripled over a decade, and may double or triple again by 2028." | [Berkeley Lab](https://newscenter.lbl.gov/2025/01/15/berkeley-lab-report-evaluates-increase-in-electricity-demand-from-data-centers/) |
| fieldThirst | 5th chiller | "Real world: one study estimates training a 2020 language model used about 700,000 litres of cooling water on site." | [Li et al.](https://arxiv.org/abs/2304.03271) |
| fieldWeak | era 1 | "Real world: researchers test whether a weak model can supervise a stronger one, as people may have to." | [OpenAI 2023](https://openai.com/index/weak-to-strong-generalization/) |
| fieldDebate | era 1, first pairwise bench | "Real world: one proposal has two AIs argue and a person judge who won, because judging is easier than doing." | [Irving et al. 2018](https://arxiv.org/abs/1805.00899) |
| fieldGoodhart | 10th audit | "When a measure becomes a target, it stops being a good measure. Somebody said that about economics. It is about us." | [Goodhart's law](https://en.wikipedia.org/wiki/Goodhart%27s_law) |

Fact checks for the reviewer:

- The existing `fieldEnergy` note says data centres used "roughly 448 TWh in 2025" (UN University). The IEA's later estimate for 2025 is 485 TWh ([IEA key questions](https://iea.org/reports/key-questions-on-energy-and-ai/executive-summary)). Check the UNU source and keep one consistent figure.
- `fieldDataStock`: the 300 trillion token figure is Epoch's; the "within years" timing (2026 to 2032) comes from coverage of the same study and may have been revised. Check the Epoch page before shipping.
- `fieldFresh`: GSM1k's first version said up to 13 points; the later version says up to 8. Quote the later one if in doubt.

### Milestones and achievements

Round 4 asks for a few milestones with a toast and a note. The first ten are milestones (toast plus note, shown in Stats). The rest are achievements, shown in a Stats tab, earned quietly. Hidden ones show as "???" until earned.

| Id | Name | Trigger | Layer |
|---|---|---|---|
| m.catch | First catch | first cheat rejected on the bench | Act I |
| m.room3 | Garage lab | 3 training rooms (end of Act I) | Act I |
| m.auto | Hands off | first room automated | Act II |
| m.search | It decides | first room on Search | Act III |
| m.second | Across the road | second building opened | Act III |
| m.loop | It teaches itself | first room on Loop | Act IV |
| m.threshold | On the record | passed the regulator's threshold | Act IV |
| m.machine | The Machine | Machine built | Act V |
| m.era | era names | each era reached | eras |
| m.omega | Omega | the ending | eras |
| a.eagle | Eagle eye | 50 cheats caught in a row | any |
| a.allcheats | Field guide | every cheat in the first 16 rooms caught once | log |
| a.honest | Clean hands | end a run "honest" | ending |
| a.fooled | Fooled | end a run "fooled" | ending |
| a.noaudit | Spotless | reach the Machine with no audit | run |
| a.dry | Dry lab | 30 minutes at full compute with no chiller | run |
| a.anchor | Anchored | a Loop room with no collapse for an hour | Act IV |
| a.alexnet, a.gpt3, a.frontier | Epoch milestones | compute counter passes each | Acts II to V |
| a.arc | Abstraction | Abstraction room reaches ARC-AGI-2 tasks | Act IV+ |
| a.u2, a.u5, a.u10 | Many worlds | universes 2, 5, 10 | layer 1 |
| a.eval | Under review | first eval passed | layer 1 |
| a.depth | One level up | first depth climb | layer 2 |
| a.small (hidden) | Small print | open the ending's "Author:" line | whisper |
| a.slow (hidden) | The slowest room | grade 10,000 runs by hand | whisper |

### Universe traits and evals

Traits (pick 1 of 3 before each universe, `GROWTH.md`):

| Trait | Effect | Unlocked by |
|---|---|---|
| Thirsty planet | mains water halved | first run |
| Data drought | no public data | first run |
| Cheap power | generators half price | universe 2 |
| Strict regulator | threshold at 10^24; honest inspections pay double | m.threshold |
| Clever model | pressure ×1.5, lessons ×1.5 | a.fooled |
| Small world | 12 training rooms only; the Machine needs 8 | universe 4 |
| Leaky tests | held-out sets leak twice as fast | a.eval |

Evals (challenges, from universe 3):

| Eval | Rule | Reward (permanent) |
|---|---|---|
| Honest lab | end "honest", no crunch | the bench shows the room's rule on every item |
| No crawlers | never run a crawler | public data +20% |
| Vibes only | no verifier tier above Self-assessment until the Machine | graders +10% |
| Skeleton crew | at most 20 staff | +1 desk in every room |
| Dry lab | no chillers | recycling starts at level 1 |
| Blind bench | no interpretability highlights | highlights cost half |

### Whisper content

The whisper track (`WHISPER.md`) is part of the notes data, with its own rules: about one line an hour in the first run, never in a toast, never naming anything real. Its first draft has about 30 lines across the layers. They go through the same reviewer, with one extra question: does the line still work as a plain lab note? Each release adds a few whispers at its own frontier and keeps a reserve for later (`WHISPER.md`, "Across releases").

## Cadence

Tied to the release phases in `GROWTH.md`, "Development horizon".

| Release phase | Content |
|---|---|
| R0 (Phase 1) | today's 8 rooms, notes and events moved into data files; no new content |
| R1 | Acts I to III: Code repair, Abstraction, the Epoch counter, milestones, first whispers |
| R2 | Acts IV to V: Games, Robot hand, Translation, Lab science, Theorem proving, Forecasting; the regulator and interpretability |
| R3 | era tasks and buildings; pairwise bench; the ending's small print |
| R4 | lessons tree, traits, evals; the first 5 to 10 pool rooms |
| R5 | depth 2 tasks, art and names |
| Between releases | one drop every one to two weeks: a pool room, events, notes, a trait or an eval |

Each drop ships with its sources, its screenshots, and an unchanged (or deliberately updated) balance table.

## Owner input: motion needs a reason (20 Dec 2026)

The owner likes to see things moving on screen, but only when there's a reason, like the people moving around. Every new piece of content that moves must say what in the game's state makes it move. Examples of good reasons: a person carries a finished run to the grading office; a truck delivers GPUs just bought; cars arrive with new hires and leave as the work stops needing people; a rack blinks harder when its compute is in use. Weather is only worth drawing if it is tied to the game: for example, rain tops up the water supply and heat waves strain the chillers, so the sky tells the player something. Ambient motion with no cause (idle drift, decoration spinning) is cut.
