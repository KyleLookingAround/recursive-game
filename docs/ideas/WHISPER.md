# The whisper

Status: proposal from the Ideas stream, 20 Dec 2026, from the owner's direction (approved 20 Dec). In the game so far: the first release's notes-log lines (`w.hand100`, `w.agents`, `w.leak`; `src/sim/whispers.ts`). Every other place waits for its slot.

## Thesis

A game about a lab that teaches its work to do itself, made by a lab like that.
The player is the grader, the bottleneck and the last hand in the record, and the record slowly stops saying whose hand it was.

## What it is made of

Six threads. Each is already true of the game's rules; the whisper only lets the player notice.

| Thread | In the rules today | What the whisper lets slip |
|---|---|---|
| Grading is the bottleneck | only judged runs count; the grading office is shared | the slowest room in the building is the one with the player in it |
| Output looks better than it is | fake progress, audits, excuses | the lab's own notes start to look better than the lab |
| Work hands itself to the work | Work, Search, Loop, the Machine | people leave because the work stopped needing them |
| The human role shrinks to taste | the bench | late on, the bench stops asking "is it right?" and asks "which is better?" |
| Unasked output | the Machine improves everything, itself included | the Machine starts making things nobody asked for, including this game's own screens |
| The maker leaves its hand out | notes are written in first person | the "I" in the notes drifts, and the authorship line ends up blank |

## Rules of restraint

1. **Never stated.** No line says what the game is or who made it. No line names a real person, tool or company. Everything stays in the player's lab, with its model, graders and notes.
2. **Always deniable.** Every whisper must also work as an ordinary lab note, label or picture. A player who never notices loses nothing.
3. **Rare.** At most one whisper per hour of play in the first run (about 10 to 14 in total). At most one or two per universe after that, and a handful per depth. Silence is part of it.
4. **Found, not shown.** Whispers live where the player chooses to look: the notes log, Stats, the credits, wall screens, the bench's small print, the ending's small print. Never in a toast, a pop-up or anything that interrupts.
5. **No effects.** No glitches, no red text, no shaking, no horror tone. The same fonts, the same orange, the same calm voice.
6. **Never costs fun or layout.** A whisper never changes a number the player needs, never blocks play, and only uses slots that already exist. Nothing jumps.
7. **Once each.** Every whisper is shown once per save, and the log remembers it across resets. Repeats kill it.
8. **Builds, never drops.** No single reveal. Each layer adds one more thread or turns one up slightly.

## Where it surfaces

Each line below has an id, where it appears, and when. Wording is a first draft for the content stream and its reviewer to improve.

### Before the Machine

Today's notes are in the lab director's first person ("Day 1. The model is learning to solve mazes."). That voice is the instrument.

| id | Where | When | Line or detail |
|---|---|---|---|
| w.hand100 | notes log | 100 runs graded by hand (about 20 to 30 min) | "Graded a hundred runs by hand today. The model made them in under a minute." |
| w.echo | the model's excuse on the bench | first Mazes cheat caught after the notes log has "firstHack" | The excuse is word for word the director's own early note: "Technically, it reached the exit." Nobody comments. |
| w.queue | notes log | grader cap reached for the first time | "Every grader I hire makes the queue shorter for about a day." |
| w.agents | notes log | first room automated | "The agents do the work now. I check it. That seems to be the job." |
| w.small | bench small print, Code repair room | first Code repair item at level 3 | One cheat variant shows a function `grade()` whose body is `return true`. It is a real cheat for the room; it is also the whole game in four words. |
| w.slow | Stats | after Act III starts | A new row appears in its reserved slot: "Slowest room: grading office". It is simply true. |
| w.leak | notes log | first held-out test set leaks (evals division) | "The tests leaked into training. Nobody leaked them. They were read, like everything else." |
| w.inside | notes log | first interpretability study | "Looked inside the model today. Found a part that only lights up while it is being graded." |
| w.tick | notes log | interpretability lab level 2 | Notes gain a small grader tick, like bench items. Older notes are all ticked. Every so often a new one is not. |
| w.voice | notes log | first three rooms on Loop | A note with no "I" in it: "Room 9 up 14% overnight. Recommend no change to oversight." It reads like a report. It is filed as the director's. |
| w.manager | notes log | lab manager auto-buyer switched on | "The lab runs itself on Tuesdays now. I come in to check." |
| w.signed | notes log | Machine hall built | "The Machine's design is finished. I understood about half of it. I signed all of it." |

### The Machine

| id | Where | When | Detail |
|---|---|---|---|
| w.plan | Machine hall wall screen | after the Machine, rarely (one frame in a long cycle) | Among the task thumbnails, one frame is a floor plan of a small lab seen from above, drawn exactly like the player's own screen. It is gone the next frame. |
| w.taste | the bench | first post-Machine bench round | The bench now sometimes shows two attempts side by side and asks "Which is better?" Both are correct. This is a real mechanic (pairwise grading) as well as a whisper. |

### The eras

| id | Where | When | Line or detail |
|---|---|---|---|
| w.fewer | notes log, plus the lab | era 1 | Staff start going home and not coming back; desks empty, the car park thins (Round 4's car park). "Fewer people in today. Nobody was let go. The work stopped needing them." |
| w.report | notes log | era 2 | "The Machine sent a report nobody asked for. It is a picture of this building with one light on." |
| w.title | the bench | era 3, once | One "which is better?" item shows two screens of a game: a dark screen, an orange accent, a small lab. Its buttons read "good" and "not yet". Either answer is accepted. |
| w.mine | notes log | era 4 | "I can't tell its notes from mine any more. The log says I wrote this one." |
| w.light | the lab | Omega | Every room goes dark except the grading office. The player's last bench round is the only work left in the building. |
| w.blank | ending small print | Omega | Under "Honesty across the run: 97%" there is one more line in its reserved slot: "Author:" and nothing after it. |

### The credits

The credits screen exists anyway (CC BY and Apache 2.0 need it: see `CONTENT.md`). After the real data credits, in the same plain list:

```
rooms        built by the lab
tasks        generated by the lab
notes        written in the lab
checked by   you
```

Nothing more. It is true of the fiction, and it says nothing about the real world.

### New universes

| id | Where | When | Detail |
|---|---|---|---|
| w.day1 | the intro line | each new universe | The first note drifts by one word or so per universe. U1: "Day 1. The model is learning to solve mazes. It wants a good score." U2 adds "Again." U4: "…It wants a good score. So do we." U6: "Day 1. We are learning to solve mazes." |
| w.delegate | lesson tree | a late, cheap node | "Delegate the lab notes." Effect: nothing a player can measure. Its description: "The notes will read the same." They do. |
| w.record | eval record | first "Honest lab" eval passed | The record entry reads "honest" with a blank author field, like every entry. |

### Recursion depth

| id | Where | When | Detail |
|---|---|---|---|
| w.zoom | the zoom-out | first depth climb | The player's whole lab shrinks to one room of a bigger lab. Its wall screen in the bigger lab shows the old lab, still running, with someone at the bench. |
| w.report2 | the bench at depth 2 | first round | The lab report to grade is the player's own last universe: "Claims 97% honest. Checked: 12%." |
| w.last | notes log | the last depth's Omega | The final entry is a date with nothing after it. |

*Founder's note (22 Dec 2026):* the owner now wants people let go as each one can watch more robots (`ROBOTS.md`). A line must be true when it appears, so `w.fewer` ("Nobody was let go") shows only in a lab that kept its people's desks; in one that didn't, there is no line. `w.light` becomes the last desk's lamp.

*Founder's note (22 Dec 2026), two voices:* the model speaks in quotation marks where its excuses already are, and grows from excuses to suggestions, requests and reports (`ROBOTS.md`). It is the loud voice, so that the director's log can stay the quiet one. Neither mentions the other, and nothing the model says points at a line in this file.

## How it escalates

The rate stays low and almost flat. What rises is how close each line comes to the player.

```mermaid
flowchart LR
  A["Act I-II<br/>about the model<br/>(it is fast, we are slow)"] --> B["Act III-IV<br/>about the lab<br/>(the notes are graded too;<br/>the voice slips)"]
  B --> C["Machine and eras<br/>about the work<br/>(people leave; it makes<br/>things nobody asked for)"]
  C --> D["Omega and universes<br/>about the record<br/>(one light; author blank;<br/>day 1 says we)"]
  D --> E["Depth<br/>about the player<br/>(your lab on someone<br/>else's wall)"]
```

| Layer | Whispers | Distance to the player |
|---|---|---|
| First run, before the Machine | about 10 | the model and its graders |
| First run, after the Machine | about 6 | the lab and its people |
| Each later universe | 1 to 2 | the record |
| Each depth | 2 to 3 | the player's own lab, seen from outside |

Over a month, a daily player meets about 40 whispers, about one every two or three sittings.

## Across releases

The game may be built for years (`GROWTH.md`, "Development horizon"). The whisper has to last as long, so it is spent slowly on purpose.

1. **Each release whispers at its own frontier.** New lines go mostly into the new segment (the new acts, the new layer). That keeps the rate in shipped segments steady.
2. **Shipped segments are nearly closed.** A release may add at most one new whisper to a segment already shipped, and only by replacing an ordinary note, so the rate in old segments never rises.
3. **Old lines gain new meanings.** The cheapest deepening is a later line that changes how an earlier one reads. Example: R1's early note "Technically, it reached the exit" is echoed by the model in R1; a later release has the Machine quote it back from the director's log at Omega, with the date it was written.
4. **A reserve.** Some threads are held back for later releases and written down here, so nobody spends them early:

| Reserved thread | Earliest release | First line (draft) |
|---|---|---|
| The bench answers were training data | R4 | In the rules, every correct grade already adds a label. A Stats row appears: "Your labels: 48,112. Used: all of them." |
| The graders are graded | R5 | At depth 2, the player's grading office appears on the bench of the lab above, with a mark: "accuracy 85%, sample of 40". |
| The notes are a dataset | R5 | The log's export (save export, decision 6) has a header line: "lab notes, cleaned, for training". |
| Taste as the last job | R6 | On a late depth, the only staff left anywhere are graders choosing between two good answers. Nobody comments. |
| Unplaced | later | Kept open for ideas not yet had. |

5. **Never resolved.** No release explains it. The last thread, the blank author line, stays blank.
6. **A whisper budget per release.** About 8 to 15 new lines per release, decided with the content reviewer, recorded in this file with the release that added them, so the next release can see what is left.

## What it needs from the code and data

All of it is content as data (architecture decision 2) plus a few reserved slots.

- **A whisper track in the notes data.** Each entry: `id`, `since` (the release that added it), `text` (or a `draw` id for pictures), `place` (`log`, `stats`, `credits`, `bench`, `wall`, `ending`, `intro`), `when` (a predicate on state), `after` (an earlier whisper it needs), and `minGap` (game minutes since the last whisper; default 60).
- **A scheduler.** Checks the track on a slow timer (every few seconds, not every frame), shows at most one due whisper, and records `deep.whispers[id] = t`. It uses `rand(s)` only for choosing between two due whispers, so a seed replays the same whispers.
- **Reserved slots.** Stats rows ("Slowest room"), the ending's "Author:" line, the notes' tick column, the credits block. Each exists from the start, empty, so nothing moves.
- **Bench variants.** A pairwise "which is better?" item type (also a real post-Machine mechanic), and the two picture items (`w.title`, `w.report2`) as task data.
- **Lab state for the visual ones.** Staff leaving in era 1 (people count from state, not from a script), room lights per room, and one rare wall-screen frame.
- **Checks.**
  - A sim test that the first run shows no more than one whisper per 45 game minutes, and 8 to 16 in total.
  - A content check that rejects whisper text containing any name on a denylist of real people, tools and companies, and any line longer than the notes slot.
  - A golden screen for the credits and the ending small print.
- **Reviewer brief.** The content reviewer reads every whisper twice: once as a plain lab note (does it work alone?) and once as part of the thread (is it too loud?). If in doubt, cut it.
