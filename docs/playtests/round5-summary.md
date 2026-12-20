# Round 5 review summary

Source: `round5-panel.md` (four personas, real CDP touch with swipes on the bench, 390×844 at DPR 2). Build: `main` at `7592bea` (save `ver: 12`). Saves at 90, 200 and 265 min (the 330 run stops at the ending), plus 600 min with keep-going.

**Verdict: block, because a player who leaves before the first automation (about 15 to 17 min in) comes back to a lab that shows no sign that any time passed.** The 3 h is banked but hidden, and nothing ran while they were away. For an idle game's most common first session (play briefly, come back later), that is a likely quit, and Round 4's return gave $183K. It is a small fix (fix 1). Nothing else blocks: no crash, no stuck clock, and saves stay finite to 600 min. Fixes 2 and 3 should land with it, since they sit in the same first 20 minutes.

What got better since Round 4: the swipe bench feels native on a phone, gauges arrive one at a time, text no longer clips, the Machine audit reads in full, Crunch states its cost and keeps its width, night reads as night, and careful grading beats blind passing about 2× in the first 10 minutes.

## Top 10 fixes, by player impact

Streams: **lab visuals**, **balance and content**, **platform**. Size: S (an hour or two), M (a day), L (more).

| # | Fix | Who hits it | Sure | Quit | Stream | Size |
|---|---|---|---|---|---|---|
| 1 | **An early return shows nothing.** Before any room automates, `bankShown()` hides the bank chip and the welcome-back line, so 3 h away banks 10,800 s silently and the lab looks exactly as it was left ($136, same card). Show the welcome line and the bank from the first return (the chip can stay out of the HUD until then), or say what the time will buy: "3h banked. It unlocks when a room runs itself." | every player whose first session is short | high | **yes** | platform | S |
| 2 | **The data-archive plot opens under the open bench.** At about 18 min the toast says a plot opened; data goes red by 20 min. With the bench open, no point of the plot is visible. Fit the camera above the bench, the note line and the chips, or pan to a plot when its hint fires. The same fit puts the bank chip over the server room and the note line over the top row. | every first-timer who keeps the bench open | high | maybe | lab visuals | M |
| 3 | **The Mazes sheet sends you to a server room that doesn't exist yet.** From about 1 min the sheet leads with "Needs a server room first", but the plot came at 10.3 min in one run (4.3 in another), and the "hire a researcher" row the hint asks for is below the fold. Lead with the action that is possible now (Hire), hide the Work box until its plot exists, and shorten the 6 to 10 min wait (one room, $4K to $7K, nothing new). | every first-timer | high | maybe | balance and content | M |
| 4 | **The early lab is small and the overlays sit on it.** Rooms about 100 px wide with 6.5 px names, about 190 px of empty map under the HUD, the note line printed over plots ("build $150") and rooms, and the zoom pill on the grading office's name. Start closer, and keep labels and plots out from under the note line. | everyone, first 30 min | high | no | lab visuals | M |
| 5 | **At 90 min cheating pays.** Blind passing plus two crunches: +59% capability in 3.7 min against +49% for a careful player, with equal money. The costs show only in Stats (honesty 93% → 80%) and a red staff cap that reads "17/16". Make crunch and passed hacks cost something the lab shows (an audit risk, tired researchers walking slower), and show the honesty record near the fake chip. | cheaters, min-maxers | medium | no | balance and content | M |
| 6 | **The octillion suffix reads as cents.** From the ending on, the HUD shows "$52.10c", "$4470c" and "+9.550c/s", and the data gauge "17.10c TB". Switch to e-notation from octillion, or render the suffix so it can't be read as `0c`. | everyone who reaches the ending | high | no | platform | S |
| 7 | **Past the ending nothing is worth buying.** At 600 min all six Machine upgrades say "the next is ×1", and prices sit about 1e52 below the money. At the 265 min ending, every price is under 0.001% of the bank. Give keep-going a goal worth saving for, or end the upgrades' list honestly. | players who keep going | high | maybe | balance and content | L |
| 8 | **Nobody sees the trains.** The line is two screens below the default view, and late on its causes (a rack buy once the server room is full, a crowd of hires) are rare: buying a GPU generation at 200 min sent nothing. Pan or inset to the train when the player causes one, or bring the line into the default view. | everyone | medium | no | lab visuals | M |
| 9 | **The Machine and grading sheets still don't explain their numbers.** "self-judging trust ×19.19" (×16040.63 at the ending), "grounding per cycle 5.1 / 4.31K" next to the HUD's "grounding 4.31K", and "runs waiting 10.1K/s" (a queue or a rate?). Drop the decimals, name what to raise, and split the queue from the rate. | min-maxers, 90 min on | high | no | balance and content | S |
| 10 | **Caught exceptions never fail the build.** Every session with Block towers logs `TypeError … reading 'fallen'`: the first frame's `dt` is negative (the first `requestAnimationFrame` timestamp is earlier than `last` at module load), so the tower screen reads `bl[-1]`. The frame guard swallows it, and `test.py` listens only for `pageerror`. Clamp `dt` to at least 0, and fail the browser checks on any `console.error`. | nobody sees it; it hides the next real bug | high | no | platform | S |

## Also worth doing (smaller impact)

- The spent bank stays as a wide "bank · empty" chip on the lab's top row for the rest of the game; hide it while empty, or shrink it (lab visuals, S).
- Arithmetic cheats still read at a glance ("3 × 4 = 34", "2 + 7 = 27"); mix in off-by-one answers (balance and content, S).
- The welcome-back toast covers the zoom pill and half of the "grading bench" button for 5 s (lab visuals, S).
- Old cheap rows stay listed late ("Expand the room · 0, $27.0K" at 200 min) (balance and content, S).
- At lv150+ the Arithmetic wall screen's numbers run off its left edge (lab visuals, S).
- Track labels are still 9.5 px (lab visuals, S).
- A flick counts by average speed from touch-down, so a rest-then-flick springs back (from the code; low confidence) (platform, S).
- `tools/playtest/helpers.py`'s `shop()` reads prices only up to `Qa` (platform, S).

## Round 4's top 10

| # | Round 4 fix | Now |
|---|---|---|
| 1 | Data runs out before the archive exists | mostly fixed (now fix 2) |
| 2 | Coming back gives no direction | partly (now fix 1) |
| 3 | Cut-off text | fixed |
| 4 | Six gauges at once | fixed |
| 5 | HUD jumps while crunching | fixed |
| 6 | Cheating has no felt cost | partly (now fix 5) |
| 7 | Toasts cover rooms | fixed |
| 8 | Tap targets and tiny text | mostly fixed |
| 9 | Lab view jumps, hides new rooms | partly (now fixes 2 and 4) |
| 10 | Night doesn't read as night | fixed |

```mermaid
flowchart TD
  A["0-3 min: swipe cards, great"] --> B["1-10 min: 'needs a server room', no plot (3)"]
  B --> C["6-10 min: one room, money idle (3)"]
  C --> D["leave and come back: nothing happened (1)"]
  C --> E["18 min: data archive under the bench (2)"]
  E --> F["90 min: cheating pays (5)"]
  F --> G["ending: $4470c (6)"]
  G --> H["600 min: every upgrade x1 (7)"]
```
