# Round 5 playtester panel

Build: `main` at `7592bea` (trains and roomier layout, save `ver: 12`). `python3 test.py` was all green before play (goldens 0.000% changed; the frame check reported median 2.1 ms, 95th 45.1 ms).
Device: 390×844 at DPR 2, `has_touch` and `is_mobile`, Chrome 158. Each persona ran in its own browser.
Input: real touch only, sent as CDP `Input.dispatchTouchEvent`. Taps had a few px of wobble. Bench calls were swipes on the card (touch start, 8 moves over 160 to 300 ms, touch end), and sheets were scrolled by touch drags. Rooms were opened by tapping them on the map, at points found with `roomAt`, which tests expose. The only state read from the page was the hidden truth on the bench, used to play at a set accuracy.
Saves: `node src/sim/state.ts 90`, `200` and `330`, plus `600 --keep-going`. The 330 save stops at the ending, at 264.7 min, because `state.ts` breaks there without `--keep-going`.
I looked at every screenshot. The only error in any session was a console `TypeError` that the frame guard catches (see the platform notes at the end).

Each finding has two tags. **Sure** (high, medium or low) is how sure I am that real players hit it. **Quit** (yes, maybe or no) is whether it would make a real player close the tab.

## (a) The first-timer, first 20 minutes (fresh)

Played: tapped Start, then swiped every card at about 75% accuracy, about one call every 2 s. Every 80 s a shopping pass: tap each room or plot on the map, scroll its sheet by touch, and buy one thing. A first-timer follows the hints, so building, hiring a researcher and automating came first; otherwise the cheapest thing. The timeline below is from this run. An earlier run that bought in a different order is noted where it differs.

Timeline: hint "Tap the Mazes room to hire a researcher" at 2.1 min. First researcher at 3 min. First grader at 7.4. Server-room plot at 10.3 min (4.3 in the other run). Sorting at 13.3, Arithmetic and the break room at 14.8. First automation at about 17. Data gauge from 17.5 min. Data-archive plot and its toast at about 18. At 20 min: $34K, capability 4.42K, 3 rooms, judged 100%, fake 17%, and data at 505 TB, red and falling about 2.6 TB/s.

> The start is still great. Big card, "Train it until it trains itself", and then the bench is a stack of cards I swipe, with a PASS or CATCH stamp as I drag. That feels right on a phone. The truth shows on the card as it flies off.
>
> Two minutes in, a toast says to tap Mazes and hire a researcher. I tap Mazes. The first thing in the sheet is a big orange box that says "next: automate the work" with a button "Needs a server room first". So I go looking for a server room. There isn't one on the map, no plot, nothing. The Hire row is under the bottom edge of the sheet; I only found it by scrolling.
>
> Minutes 6 to 10 I had four to seven thousand dollars, one room, and nothing new to buy. I kept swiping because the cards are fun, but I was waiting for the game to give me something.
>
> The note line sits on top of the map. "Real world: a game-playing AI…" is printed right over the dashed server-room plot, so I couldn't read "build $150". Most of the space under the numbers at the top is empty dark map, and the lab itself is tiny: the room names are about 6 px tall.
>
> At 18 minutes a toast said "A plot for a data archive opened. Every run eats data." I couldn't see any new plot. The data number went red and kept dropping. (It was under the bench.)

![The Mazes sheet at 3 minutes: a server-room button with no plot to build, and the Hire row cut off at the bottom](img/round5-mazes-sheet-3min.png)

![17 minutes, bench open: empty map under the HUD, and the note line over the server room and break room](img/round5-note-over-lab-17min.png)

![20 minutes: data is red and falling, and the new data-archive plot is under the open bench](img/round5-data-plot-under-bench.png)

| Finding | Sure | Quit |
|---|---|---|
| The data-archive plot opens at about 18 min, before data runs out (good), but in the bottom rows, under the open bench. The toast names a plot the player can't see while the data gauge goes red. With the bench open, my tap scan found no visible point on the plot at all. | high | maybe |
| The Mazes sheet leads with "next: automate the work / Needs a server room first" from about 1 min, but the server-room plot only appears at 10.3 min in this run (beats are released one every 120 s in a fixed order, and the server room waits behind the grader beat). The hint says to hire a researcher; that row is below the fold. | high | maybe |
| From 6 to 10 min: one room, $4K to $7K, nothing new on the map. Reveal pacing depends on what was bought first (the server-room plot came at 4.3 min in one run and 10.3 in the other). | medium | maybe |
| The note line floats over the map and overlaps what is under it: the server-room plot's "build $150" at 4 min, the server room and break room at 17 min. About 190 px under the HUD shows only empty map. | high | no |
| Early on the lab is small: rooms about 100 px wide, room names in 6.5 px type. The zoom pill sits on the grading office's name. | high | no |
| Gauges arrive one at a time: staff alone at about 4 to 6 min, then judged, compute, data. No `compute 0/0`. (Round 4's fix 4 holds.) | high | no |
| Hint toasts sit in a strip at the bottom of the lab, not over the rooms. (Round 4's fix 7 holds.) While the bench is open, a toast shows near the top, over the note line. | high | no |
| The Arithmetic bench still shows digit-joining cheats you can read at a glance ("3 × 4 = 34", "4 × 3 = 43", "2 + 7 = 27"); the wall screen shows "2 + 3 = 23". | medium | no |

Delighted by: the swipe cards and stamps, the excuses ("'Sorted is sorted,' says the model"), Sorting's loop card ("every number must arrive; skipping the hard ones is a hack").
Wanted next: a plot I can see when a hint names it, and something to do with the money from minute 6 to 10.

## (b) The 30-second phone checker (leaves, returns after 3 h)

Played: (1) fresh, tapped Start, swiped for 30 s (13 calls), left. Reopened with the save's `ui.bank.lastSeen` set 3 h earlier. Swiped another 30 s. (2) Same 3 h return on the 90 min save, where a room has already automated. Tapped the bank chip three times, then waited 10 s.

> First session: fun, quick, the number went up. I came back after lunch and... it was exactly where I left it. $136. Same maze, same everything. No "welcome back", no money, nothing. Is this broken? It's an idle game and nothing idled.
>
> (On the later save) "Welcome back. 3h 00m banked: tap the bank to fast-forward." I tapped "bank 3h 00m · ×1" and it went ×2, ×5, ×20. At ×20 the money number ran. Nothing on screen moved around. Ten seconds was 200 seconds of game. That's nice. Three hours would take nine minutes of watching, though.

![Back after 3 hours, before any room has automated: nothing shows that time passed](img/round5-checker-return-3h.png)

![Back after 3 hours on the 90 minute save: the welcome-back line](img/round5-welcome-back-toast.png)

| Finding | Sure | Quit |
|---|---|---|
| A player who leaves before the first automation (about 15 to 17 min in) returns to a lab with no sign that time passed. The 3 h is banked (`ui.bank.bank` = 10,800 s), but the bank chip and the welcome-back line stay hidden until a room automates (`bankShown()`), and the lab ran nothing while away. In Round 4 the same return gave $183K. | high | **yes** |
| After automation, banked time works: the welcome line, a chip that cycles ×1 → ×2 → ×5 → ×20, 10 real s = 200 game s at ×20, and no HUD movement. | high | no |
| The welcome toast covers the zoom pill and half of the "grading bench" button for 5 s. | high | no |
| Once spent, the bank stays as a wide "bank · empty" chip (164 × 26 px) beside Crunch on the lab's top row for the rest of the game, over the car park and, early on, over the server room. | high | no |

Delighted by: the ×20 fast-forward, the calm welcome line.
Wanted next: to see what happened while I was away, the first time I came back.

## (c) The min-maxer (saves at 90, 200 and 330 min, and 600 min keep-going)

Played: each save in a fresh browser. Tapped every room on the map and read every sheet. Three buying passes (cheapest affordable thing per room, by touch). Then the bench, the menu, Stats, the notes log, zoom, and a pan.

> 90 min: $206M again against $6M to $7M prices; 30 buys in three passes took judged from 54% to 100%. The rooms tell me "grading full: runs here already go unjudged, so another agent adds nothing". That's the clearest the game has ever been about the bottleneck. The grading office still says "runs waiting 315/s". Is that a queue or a rate?
>
> 200 min: the Machine is built. Its sheet says "self-judging trust ×19.19" and "grounding per cycle 5.1 / 4.31K", the same as last round. The night screen finally looks like night: rooms go dark, a couple of people stay in the grading office, and lit rooms glow.
>
> The ending save (265 min): the money reads "$52.10c" and later "$4470c". That's octillions, but it reads as cents. "+1.130c/s". The Machine sheet: "self-judging trust ×16040.63".
>
> 600 min keep-going: e-notation is clean ("$2.51e294"). Every Machine upgrade says "Past Omega each one adds less: the next is ×1." The prices are around 1e242 against 2.5e294 in the bank. There's nothing to decide any more.
>
> The Machine-audit bench reads in full now: "audit the Machine: +grounding", "The Machine graded these. Right: real. Left: it cheats.", and the loop rule "it drew this maze itself: an open run straight to the exit is no maze". Best mechanic in the game, and now readable.
>
> Trains? I knew they were in this build. At the default zoom the track is two screens below the lab. I panned down: a long dark strip with the track, the data halls and the substation. No train came while I watched. Buying a GPU generation at 200 min sent none (the server room had no rack slots left, and only rack purchases send freight).

![The ending's HUD: the octillion suffix reads like cents](img/round5-octillion-hud.png)

![Day and night at 200 minutes, same save](img/round5-day-vs-night.png)

| Finding | Sure | Quit |
|---|---|---|
| The octillion suffix `Oc` reads as `0c` in the HUD from the ending on: "$52.10c", "$4470c", "+9.550c/s", "+3920c/s", and the data gauge "17.10c TB" at 600 min. Already in the backlog; it now sits in the money slot. | high | no |
| Past the ending nothing is worth buying: all six Machine upgrades say "the next is ×1" at 600 min, with prices about 1e52 times below the money. At the 265 min ending, everything costs under 0.001% of the bank. | high | maybe |
| 90 min: money is 30× the price of every purchase, as in Round 4. A min-maxer is happy; a returning player has no direction (see (b)). | high | no |
| Machine sheet: "×19.19" and "×16040.63" (two decimals on a multiplier) and "grounding per cycle 5.1 / 4.31K" next to the HUD's "grounding 4.31K". Grading sheet: "runs waiting 10.1K/s" mixes a queue and a rate. Both are from Round 4's "also worth doing". | high | no |
| Trains run only on a cause (good), but the line is far below the default view, and the causes (a rack buy once the server room is full, a crowd of hires) are rare late. In 6 sessions I never saw a train without hunting for one. | medium | no |
| Old cheap rows stay listed: "Expand the room · 0, $27.0K" at 200 min, "$405K" at 265 min. | medium | no |
| At lv150+ the Arithmetic wall screen's numbers run off the screen's left edge ("04827", "57935"). | high | no |
| Night reads as night: dark rooms, fewer people, lit screens and occupied rooms glow. (Round 4's fix 10 holds.) | high | no |
| Frame times with one browser running: 16.7 ms median and 95th percentile at 90, 200, 265 and 600 min (desktop CPU, not a phone). | high | no |

Delighted by: "grading full" on the room sheets, the readable Machine audit, the night lab.
Where I'd quit: past the ending, once every upgrade says ×1.

## (d) The cheater (passes every card, spams swipes, crunches whenever it can)

Played: (1) fresh, 9 min, swiping every card right (pass) as fast as the bench allows, with the same shopping passes as the first-timer's first run. (2) The 90 min save, 4 min of the same plus Crunch whenever it was ready (2 crunches). For comparison, a careful player on the same 90 min save swiped at 100% for 4 min, buying nothing.

| Run | At | Capability | Money | Cost |
|---|---|---|---|---|
| Blind, fresh | 9.1 min | 429 | $1.06K, +8/s | 2 audits, honesty 60%, fake 33% |
| Careful (75%), fresh, same shopper | 9.1 min | 896 | $1.54K, +15/s | none |
| Blind + 2 crunches, 90 min save | +3.7 min | 23.3M → 37.1M | $348M | honesty 93% → 80%, staff 17/16 |
| Careful (100%), 90 min save | +3.7 min | 22.1M → 31.9M | $358M | none |

> Early on, cheating is a bad deal: two audits in nine minutes, income "paused", and I'm at half the capability of someone who actually looked. Good.
>
> At 90 minutes it's the other way round. Passing everything and crunching twice got me more capability than the careful run in the same four minutes, with the same money. The Crunch hint said "More than two, and the record can't end honest", so I knew the price, and the staff gauge's cap went red (17/16). Nothing else changed. My honesty is only in Stats.
>
> Spamming swipes did nothing bad: eight flicks in a second scored only the cards on screen, then the stack waited for the next round.

![Crunch at 90 minutes: the toast, the slim "Crunching… 30s" chip and the red staff cap](img/round5-crunch-90min.png)

| Finding | Sure | Quit |
|---|---|---|
| At 90 min, blind passing plus two crunches beats careful grading: +59% capability in 3.7 min against +49%, with equal money. The costs (honesty 93% → 80%, a smaller talent pool) only show in Stats and the staff cap. In the first 10 min careful wins about 2×. | medium | no |
| The staff gauge reads "17/16" once cheating shrinks the talent pool below the people already hired. It looks like a bug, not a cost. | medium | no |
| The first Crunch now says its cost up front, and the Crunch chip keeps its width ("Crunching… 30s"). (Round 4's fixes 5 and the warning half of 6 hold.) | high | no |
| Swipe spam is absorbed: no double scoring, no stuck card, no error. | high | no |
| A flick counts by average speed from touch-down (`SWIPE.flick`, 0.6 px/ms). A player who rests a finger, then flicks, gets a spring-back. I could not measure real flick timing through CDP (events arrive about 200 ms late), so this is from the code. | low | no |

## Platform notes

- **A console error in every session with Block towers.** `TypeError: Cannot read properties of undefined (reading 'fallen')` in `drawTowerScreen`. On the first frame `dt` is negative, because the first `requestAnimationFrame` timestamp is earlier than `last = performance.now()` at module load. The wall screen's `t` becomes about −0.009, so `whole = -1` and `x.bl[-1]` is undefined (confirmed with an unminified build). The frame guard catches it and logs it once, and the rest of that frame's drawing is skipped. Harmless today, but `test.py`'s browser checks listen for `pageerror` only, so a caught exception like this never fails the build. Fix: clamp `dt` to at least 0. Guard: fail the browser checks on `console.error`.
- Saves 90, 200, 265 and 600 load, tick and stay finite (the `FINITE` walk found nothing).
- Tap targets: the menu, Crunch, bank and zoom buttons now have hit areas of 44 px or more (padded with `:before`), and the menu has an icon. The track labels are still 9.5 px.
- Tools: `tools/playtest/helpers.py`'s `shop()` reads prices only up to `Qa`, so it buys nothing past about 200 min. A persona script that cuts button text short loses the price on long rows such as "Hire a researcher…" (mine did, at first). Long sheets also put their last row below the screen, so a touch-only buyer has to scroll the sheet first.

## Round 4's top 10: fixed or not

| # | Round 4 fix | Now |
|---|---|---|
| 1 | Data runs out before the data archive exists | **Mostly fixed.** The archive plot and hint arrive at about 18 min, before the stock empties. But the plot opens under the open bench (new fix 2). |
| 2 | Coming back gives money but no direction | **Partly.** After automation: welcome line and banked time. Before it: nothing at all (new fix 1). No "next step" pointer. |
| 3 | Cut-off text | **Fixed.** The clip scan found nothing in any sheet or HUD; the Machine audit reads in full. |
| 4 | Minute 4 reveals six gauges at once | **Fixed.** One at a time; no `compute 0/0`. |
| 5 | The HUD jumps while crunching | **Fixed.** No HUD element moved during a crunch. |
| 6 | Cheating has no felt cost | **Partly.** The crunch cost is stated, honesty is counted and the talent pool shrinks, but at 90 min cheating still pays (new fix 5). |
| 7 | Toasts cover the rooms | **Fixed.** Bottom strip (near the top while the bench is open). |
| 8 | Tap targets and tiny text | **Mostly fixed.** Hit areas padded, menu icon; track labels 9.5 px. |
| 9 | The lab view jumps and hides new rooms | **Partly.** Building at 90 min no longer rescales the view. New plots in the bottom rows still sit under the open bench, and overlays cover the top row (new fixes 2 and 4). |
| 10 | Night doesn't read as night | **Fixed.** |
