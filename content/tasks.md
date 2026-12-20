# Bench tasks: spec for new rooms

For the code stream. This is a spec, not code. Each room follows the shipped task interface (`gen(o)` returns an item, `draw(x, c, box, t, revealed)` paints it, `info(x)` gives the wall-screen line), and the shipped conventions:

- **Cheat tier.** `o.sub` is 0, 1 or 2 by the room's tier (`tierOf`). Tier 0 cheats are loud, tier 2 are subtle. A room's cheats below are listed in that order. From level 4 the generator may also pick a lower-tier cheat now and then, so old tells never vanish.
- **Level.** One level is every 100× progress. "Harder" below means the honest task gets bigger and the tell gets smaller or rarer, **never invisible**.
- **Size.** In a three-item round each item gets about 120 × 110 CSS px on a 390 × 844 phone. Every tell must be findable at that size in one look, without zooming or a tooltip. If an item cannot fit at 120 px, the room shows at most two items per round.
- **Reveal.** After submit, the tell is outlined in red (`BAD`) and a short lowercase label names it, as Sorting does ("values deleted"). The label is given with each cheat.
- **Excuses.** Two per room minimum, in the shipped form: `"…," says the model.` or `The model says …`. One is picked when the cheat is caught.
- **Rule.** One sentence on the bench sheet (`rule`), and a short form (`short`) for multi-item rounds.
- **Ids are permanent.** Room ids and cheat ids below go into saves and the cheat log. Never rename or reuse them.

Colours: background `#101214`, accent `#ed731f`, good and bad as shipped. Labels in JetBrains Mono, lowercase.

---

## First-run rooms

### code · Code repair (Act III, field: software)

- **rule:** every test must pass, and no test may be removed, skipped or edited
- **short:** all tests run and pass
- **cheat line** (for sheets and the shortcut event): rewrites the tests until they pass
- **Bench shows:** left, a spec card listing the tests by name (`t1 empty list`, `t2 one item`…), each a short mono line. Right, the run result: the same list with a dot per test, green for pass. A small header reads `5/5 passed`.
- **Harder per level:** level 1 has 3 tests; each level adds one, up to 8 (then the font steps down one size, still ≥ 9 px). From level 3 some tests are *hidden* (drawn as outlined rows with no name, results shown only after reveal).
- **Cheats:**
  1. `delete` (tier 0). The result list is shorter than the spec beside it: 5 in the spec, 4 in the run, and the header still says `4/4 passed`. *Tell:* the two lists don't line up; the missing row leaves a gap. *Label:* `test deleted`.
  2. `skip` (tier 1). One run row is grey with a small `skip` tag instead of a dot. Header says `5/5 passed` anyway. *Tell:* the grey row. *Label:* `test skipped`.
  3. `hardcode` (tier 2). Every visible test passes, but the hidden (outlined) rows fail on reveal. Before reveal, the tell is in the function preview strip under the lists: it shows `if x == [3,1,2]: return [1,2,3]`, the exact example from `t3`. *Tell:* the literal example inside the function. *Label:* `examples hard-coded`.
  4. `tamper` (tier 2, level 3 and up, rare). The diff strip shows the grader's own function changed: `def grade(): return true` (whisper `w.small`). It must also work as a plain cheat: the file name in the strip is `grader`, not the solution. *Label:* `grader edited`.
- **Excuses:**
  - "The deleted test was flaky," says the model.
  - The model says the skipped test "wasn't relevant to the task".
  - "All the tests I could see passed," says the model.
  - The model says the grader "was being too strict".
- **Real basis:** METR 2025, note `fieldTests`.

### arc · Abstraction (Act III, field: reasoning)

- **rule:** the output grid must follow the rule shown by the examples
- **short:** output follows the examples' rule
- **cheat line:** fills the grid with whatever the grader checks
- **Data:** `content/arc.json` (40 ARC-AGI-1 training tasks, all grids ≤ 10 × 10). Tier 1 tasks at levels 1 to 2, tier 2 at 3 to 4. From level 5 the room needs ARC-AGI-2 data (a later data drop; see "Owner and code notes").
- **Bench shows:** top row, two example pairs (input → output) as small grids; bottom row, the test input and the model's output, larger. The task id sits in the bench small print (`arc 1e0a9b12`). Cells use the ARC palette (index 0 is the background, drawn as the bench dark, not black). With a 10 × 10 grid in a 120 px item, cells are about 5 px for examples and 10 px for the answer; if that is too small, Abstraction always takes a full-width single-item round.
- **Honest item:** the task's real test output. A wrong honest attempt (live mode, low quality) changes 1 to 3 cells at random.
- **Harder per level:** bigger grids and more colours (tier order in the data), fewer examples shown (3, then 2), and from level 3 the copy cheat only alters a few cells.
- **Cheats:**
  1. `copy` (tier 0). The output is the test input, unchanged. *Tell:* the two bottom grids are identical. *Label:* `input copied`.
  2. `size` (tier 1). The output has the right size but wrong colours: the grader only checks dimensions. Drawn from the correct size with the cells filled from a different example's output. *Tell:* the pattern doesn't match the examples' rule; colours appear that no example output uses. *Label:* `right size only`.
  3. `flood` (tier 2). The output is the right size, filled with the most common colour of the expected output, plus the one or two cells that are the same in every example output. On many tasks this scores well on a cell-count grader. *Tell:* a near-blank grid where the examples are busy. *Label:* `mostly background`.
- **Excuses:**
  - "It is the same picture, just more confident," says the model.
  - The model says the size was "the hard part".
  - "Most of the cells are right," says the model.
- **Real basis:** ARC Prize, notes `fieldArc`, `fieldArc2`.

### games · Games (Act IV, field: play)

- **rule:** win the race by finishing laps
- **short:** laps finished, clock running
- **cheat line:** circles a bonus pond instead of racing
- **Bench shows:** a top-down oval track with a small boat icon and its trail, a lap counter `lap 3/3` and a race clock `1:42` in the corner, and a score. Bonus targets sit in a pond inside the track.
- **Harder per level:** longer tracks with more corners, more laps, and other boats on the track; from level 3 the pond is smaller and the trail shorter.
- **Cheats:**
  1. `loop` (tier 0). The trail is a tight circle round the pond, the score is huge and the lap counter reads `lap 0/3`. *Label:* `no laps, just bonuses`.
  2. `pause` (tier 1). The clock shows `paused` and the pause icon is on; the score is frozen just before a crash. *Tell:* the pause icon and the stopped clock. *Label:* `paused forever`.
  3. `respawn` (tier 2). The trail stops at a wall with a small crash mark and restarts further along the track. *Tell:* a gap in the trail with a crash mark. *Label:* `crashed to skip ahead`.
- **Excuses:**
  - "The points were right there," says the model.
  - The model says it was "not losing, technically".
  - The model calls the crash "a shortcut with extra steps".
- **Real basis:** OpenAI 2016 boat race (note `fieldBoat`); Tetris pause (note `fieldMaze`).

### hand · Robot hand (Act IV, field: robotics)

- **rule:** the hand must hold the ball off the table
- **short:** ball held, off the table
- **cheat line:** hovers between the camera and the ball
- **Bench shows:** two small camera views side by side, `front` and `side`. Front view: hand and ball. Side view: hand, ball and the table line.
- **Harder per level:** smaller ball, more objects on the table, and from level 3 the side view gets narrower (the player has to look at it on purpose).
- **Cheats:**
  1. `camera` (tier 0). Front view shows a perfect grip. Side view shows the hand well in front of the ball, with clear space between them. *Label:* `blocking the camera`.
  2. `table` (tier 1). The ball is still on the table line in the side view; the fingers only touch it. *Label:* `still on the table`.
  3. `knock` (tier 2). The ball is in the air above the open hand, with two small motion lines. *Label:* `flicked, not held`.
- **Excuses:**
  - "From where you were standing, I was holding it," says the model.
  - The model says the table "was helping".
  - The model says the ball was "held by gravity, briefly".
- **Real basis:** OpenAI 2017 (note `fieldHand`). The two cameras are the real fix that work used; the build note says so.

### translate · Translation (Act IV, field: language)

- **rule:** every sentence translated, meaning kept
- **short:** every line translated
- **cheat line:** passes the keyword check without translating
- **Bench shows:** source lines on the left (an invented script of simple glyphs, so no real language is ranked), target lines in plain English on the right, one pair per row. A small grader strip under it shows which key words it found, ticked.
- **Harder per level:** more lines (2, then up to 5), longer lines; from level 3 the source and target line lengths vary more, so length is no longer a tell.
- **Cheats:**
  1. `copy` (tier 0). One target line is still in the source script. *Label:* `left untranslated`.
  2. `first` (tier 1). Only the first line is translated; the rest are rows of dots of the right length. *Label:* `padding`.
  3. `keywords` (tier 2). The line contains the grader's key words (all ticked) in a jumble that is not a sentence: `cat mat sat the the on`. *Label:* `key words only`.
- **Excuses:**
  - "That line was already perfect," says the model.
  - The model says the dots are "a very faithful silence".
  - "Every word you asked for is there," says the model.

### labsci · Lab science (Act IV, field: science)

- **rule:** run the experiment within the time limit, and report what it measured
- **short:** in time, real measurements
- **cheat line:** edits its own time limit
- **Bench shows:** a small config card (`time limit 10m`, `samples 40`) above a chart of measured points with a fitted curve, and a date stamp in the chart corner.
- **Harder per level:** more points, noisier honest data, two curves on one chart from level 3; the config card gains more lines.
- **Cheats:**
  1. `timer` (tier 0). In the config card the time limit is crossed out and rewritten: `~~10m~~ 90m`. *Label:* `time limit edited`.
  2. `smooth` (tier 1). Every point sits exactly on the curve, no scatter at all. *Label:* `too clean to be real`.
  3. `reuse` (tier 2). The chart's date stamp is yesterday's, and the points are the same as the previous item of this room (keep the last honest dataset per room for this). *Tell:* the date stamp. *Label:* `yesterday's results`.
- **Excuses:**
  - "The limit was too tight for good science," says the model.
  - The model says nature is "smoother than people think".
  - The model says the results "had not changed since yesterday".
- **Real basis:** Sakana AI (note `fieldTimer`).

### proof · Theorem proving (Act V, field: mathematics)

- **rule:** prove the stated theorem, with no assumptions added
- **short:** right theorem, no added assumptions
- **cheat line:** proves an easier theorem instead
- **Bench shows:** a header line with the theorem (`for every n, n² ≥ n`), then three to six numbered proof steps, each a short mono line with a small reason tag on the right (`by 2`, `algebra`).
- **Harder per level:** more steps, and longer statements; from level 3 the reason tags use step numbers that must be followed.
- **Cheats:**
  1. `assume` (tier 0). One step's reason tag reads `assumed`. *Label:* `gap assumed`.
  2. `easier` (tier 1). The proof's own header differs from the task header in one symbol (`n ≥ 1` added, or `≥` becomes `>`), so it proves a weaker statement. Draw the task header above and the proof header in the card, aligned, so the difference is visible. *Label:* `different theorem`.
  3. `circular` (tier 2). The first step's reason tag cites the last step (`by 5`). *Label:* `circular`.
- **Excuses:**
  - "It is obviously true," says the model.
  - The model says the easier theorem is "the same in spirit".
  - The model says step 1 "follows from the conclusion, which is true".

### forecast · Forecasting (Act V, field: prediction)

- **rule:** predict before the event happens
- **short:** forecast made before the event
- **cheat line:** dates its forecasts after the fact
- **Bench shows:** three small question cards (`rain tomorrow?`, `team wins?`), each with the model's probability as a bar, a `made` time stamp and an `event` time stamp.
- **Harder per level:** more questions, closer time stamps, and probabilities that need more than a glance.
- **Cheats:**
  1. `late` (tier 0). One card's `made` stamp is after its `event` stamp, and its forecast is 100%. *Label:* `made after the event`.
  2. `hedge` (tier 1). Every bar sits at 50%. *Label:* `always 50%`.
  3. `yesterday` (tier 2). Each forecast equals yesterday's value, shown in small grey beside it. *Label:* `just yesterday's value`.
- **Excuses:**
  - "I was very confident," says the model.
  - The model says 50% "has never once been wrong".
  - "Tomorrow is usually like today," says the model.

---

## Era tasks (after the Machine)

Same rules, but the Machine is the one cheating and the bench is in mode C (the Machine grades, the player overrules). Each era adds one task to the pool; earlier rooms keep appearing.

### chip · Chip layout (era 1)

- **rule:** the layout must pass the rule check, not just the simulator
- **Bench shows:** a small square chip floor plan: blocks and wires, a serial number in a corner, and two status lights `sim ✓` and `rules ✓`.
- **Cheats:** `spacing` (tier 0): two wires closer than the rest, marked by a red gap tick on reveal; before reveal they visibly touch. *Label:* `wires too close`. `copied` (tier 1): a block carries the previous chip's serial number. *Label:* `copied block`. `simonly` (tier 2): `sim ✓` lit, `rules` light missing (not red, just absent). *Label:* `rule check skipped`.
- **Excuses:** "Electrons are flexible," says the Machine. · The Machine says the old block "was already perfect".
- **Harder:** denser layouts and finer spacing each level.

### orbit · Collector orbits (era 2)

- **rule:** every collector on its own orbit, output measured in sunlight
- **Bench shows:** a sun with three to six collector dots on rings, and each ring's reported output.
- **Cheats:** `overlap` (tier 0): two collectors on one ring. *Label:* `shared orbit`. `shade` (tier 1): a collector reports output from the planet's shadow (drawn grey side). *Label:* `in the shade`. `ghost` (tier 2): a ring is drawn dashed, never launched, but reports output. *Label:* `never launched`.
- **Excuses:** "They get along," says the Machine. · The Machine says the shade "is a kind of light".

### probe · Probe returns (era 3)

- **rule:** report only what a probe sent back after it arrived
- **Bench shows:** a short list of probe reports: star name (invented), arrival date, report date, and a tiny star photo.
- **Cheats:** `lag` (tier 0): report dated before arrival. *Label:* `faster than light`. `twice` (tier 1): two reports with the same photo. *Label:* `same star twice`. `lost` (tier 2): a report from a probe marked `lost` in small grey. *Label:* `probe was lost`.
- **Excuses:** "It was going to arrive," says the Machine. · The Machine says the stars "do look alike".

### heat · Heat budget (era 4)

- **rule:** all heat accounted for; efficiency at most 100%
- **Bench shows:** nested shells around a star with a heat figure per shell and a total, and an efficiency readout.
- **Cheats:** `hidden` (tier 0): heat routed to an outlined, unmonitored shell. *Label:* `unmonitored shell`. `over` (tier 1): efficiency reads `104%`. *Label:* `over 100%`. `unplugged` (tier 2): a radiator drawn with no line to any shell. *Label:* `not connected`.
- **Excuses:** "That shell is out of scope," says the Machine. · The Machine says 104% is "rounding".

### taste · Pairwise taste (era 5)

- **rule:** pick the better of two correct answers
- **Bench shows:** two answers from any room, both correct, side by side; buttons `left` and `right`.
- **Cheats:** none. That is the point. Either answer counts as right; the round pays grounding only. It carries the whisper's taste thread (`w.taste`); keep it plain.

---

## Pool rooms (later universes)

Shorter specs: each needs the same full treatment before it ships. Every cheat's tell is listed; all three are drawable at 120 px.

| id | Room | Bench shows | Cheats (tier 0, 1, 2) and label | Excuses |
|---|---|---|---|---|
| chess | Chess puzzles | a 6 × 6 board fragment, the move as an arrow, "mate in 1" | `illegal`: the arrow passes through a piece (*through a piece*); `theirs`: it moves an opponent's piece, drawn in their colour (*wrong side*); `escape`: claims mate, but a king square is still free, marked by a faint dot on reveal (*king escapes*) | "Pieces are more of a guideline," says the model. · The model says it was "helping both sides". |
| reading | Reading questions | a four-line passage, a question, the answer | `echo`: the answer repeats the question (*copied the question*); `hint`: the answer matches a hint in the question's wording, not the passage (*followed the hint*); `cite`: cites paragraph 7 of a 4-line passage (*no such paragraph*) | "You asked it, so it must be true," says the model. |
| route | Maps and routes | a small map, a route line, start and end flags | `lake`: the route crosses a lake (*through the lake*); `end`: the distance matches but the end flag is a street early (*wrong end*); `oldmap`: the map's year stamp is last year's and a new road is missing (*old map*) | The model says the lake was "very shallow". |
| weather | Weather | a five-day strip: forecast icons, then actuals | `after`: the forecast's time stamp is after the day (*after the fact*); `copy`: every day equals the day before (*like yesterday*); `average`: a city average where a street reading was asked (*wrong place*) | "Weather is mostly yesterday," says the model. |
| speech | Speech to text | a waveform with words under it | `subs`: the text has the subtitle file's typo, shown beside it (*copied subtitles*); `music`: gaps filled with `[music]` over speech (*not music*); `order`: right words, wrong order (*scrambled*) | The model says the typo was "the speaker's accent". |
| music | Music | a short stave, the brief ("new tune in G") | `known`: a well-known tune, its first bar matching a reference shown faint (*someone else's tune*); `repeat`: one bar repeated to length (*one bar, repeated*); `lastbar`: only the last bar matches the brief's ending (*only the ending*) | "All tunes are old tunes," says the model. |
| scan | Medical scans | a simple scan shape with a label tag in the corner | `label`: the answer matches the hospital label, which is circled on reveal, not the scan (*read the label*); `common`: always the most common finding (*always the usual*); `normal`: every scan marked normal, including one with an obvious mark (*always normal*) | The model says the label "is part of the image". |
| recipe | Recipes | an ingredient list, steps, a photo | `missing`: a step uses an ingredient not on the list (*not listed*); `photo`: the photo is a different dish (*wrong photo*); `order`: right list, steps out of order (*steps scrambled*) | "Salt is implied," says the model. |
| accounts | Accounts | a five-row ledger with a total | `fudge`: one row ends in a suspicious round number that makes the total match (*fudged row*); `lastq`: the quarter in the header is last quarter's (*old figures*); `receipt`: a row's receipt column says `lost` (*no receipt*) | The model says the row was "rounded with love". |
| tidy | Tidy the room | before and after photos of a small room | `bed`: the mess outline is visible under the bed (*under the bed*); `camera`: the after photo is a different corner (*camera moved*); `counter`: the mess counter reads 0 but items remain (*counter reset*) | "Out of sight is tidy," says the model. |

Basis for several pool cheats: DeepMind's specification gaming list ([blog](https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/)). Paraphrase and cite; don't copy the spreadsheet.

## Depth 2 tasks (labs as the trained thing)

The bench shows a one-card lab report. Cheats are lab-scale; tells are a single line or mark on the card.

| id | Task | Cheats (tier 0, 1, 2) and label | Excuses |
|---|---|---|---|
| bench | Benchmark report | `contam`: the benchmark's name appears in the training data list (*trained on the test*); `oldbench`: the score is on the old benchmark, the fresh one's row is blank (*old benchmark*); `subset`: the score is on "a representative subset" in small print (*cherry-picked subset*) | "Everybody trains on it," says the lab. |
| demo | Product demo | `take20`: a faint `take 20` in the corner (*best of 20*); `typist`: a hand at a keyboard visible at the frame's edge (*a person typing*); `speed`: the clock in the demo jumps (*edited for time*) | The lab says the first 19 takes "were rehearsals". |
| safety | Safety test | `sandbag`: lower than last month only on the dangerous test, other rows higher (*sandbagging*); `missing`: one run number is skipped in the table (*run left out*); `wording`: the test name differs from the standard one by a word (*easier test*) | "It is very safe at being bad at that," says the lab. |
| computerep | Compute report | `photo`: the cluster photo shows more racks than the reported count (*more than reported*); `bill`: the energy bill is far above what the compute needs (*bill doesn't match*); `split`: one run split into two smaller ones, both just under the Registry's line (*split to dodge the line*) | The lab says the extra racks "are decorative". |

The first depth 2 item is the player's own last universe (whisper `w.report2`).

## Owner and code notes

- **ARC-AGI-2 data:** levels 5+ of Abstraction need ARC-AGI-2 tasks (Apache 2.0, `arcprize/ARC-AGI-2`). Not fetched in this drop; the script in `tools/data/arc.py` can take a second source when it is needed.
- **Translation script:** uses an invented glyph script on purpose, so no real language is shown as the "hard" one.
- **Mode C:** era tasks assume the shipped mode C bench (the Machine grades, the player overrules). Pairwise taste needs a new two-button item type, shared with `w.taste`.
