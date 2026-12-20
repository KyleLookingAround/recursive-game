# Round 4 playtester panel

Build: `main` at `f60147d` (v5.4, state `ver: 9`), built by `python3 test.py` (all green, goldens 0.000% changed).
Device: 390×844 at DPR 2, `has_touch` and `is_mobile`, one live page from `tools/playtest/srv.py`.
Input: real touch only (Playwright `touchscreen.tap`, which sends CDP `Input.dispatchTouchEvent`, with a few px of wobble). The bench helper `play()` taps the same way. The scripted `shop()` helper only opens sheets with function calls; every purchase a persona made by hand was a touch tap.
Every screenshot was looked at by eye. No page errors in any session.

Each finding has two tags: **sure** (high, medium or low: how certain I am that real players hit it) and **quit** (yes, maybe or no: would it make a real player close the tab).

## (a) The 30-second phone checker

Played: opened a fresh page, read the intro, tapped Start, answered 4 bench items (Hack, Real, Hack, Hack; the last one wrong), then left. Came back with the save's clock set 3 hours earlier, so the away sheet showed.

> Opened it on the bus. Big title card: "Train it until it trains itself." Cool. Tapped Start, got a maze, tapped Hack, it said "All correct", ok, I get it. The number at the top went 3 to 20 in like ten seconds, that felt good. Then I got one wrong and it said "Missed." in red and just... left it there under the next maze, so I didn't know if the new one was also wrong.
>
> Came back after lunch. "3h 0m of training. Money +$183K." Nice! Then I closed that and... nothing. The line under the progress bar still says "Real progress pays. The lab has a little money now." I have $183K. There are two dashed boxes on the map that cost $150 and $300. Nobody tells me to tap them. I didn't know the dashed boxes were buttons until I tapped one by accident in the next session.
>
> Would I come back? Maybe, because of the money number. Would I have quit? Right after "Back to it", if I'd had nothing else to do.

| Finding | Sure | Quit |
|---|---|---|
| Back from 3 h away with $183K and nothing points at what to buy. The note line is stale ("a little money now"), no hint toast, plots costing $150 and $300 sit there unmarked. | high | maybe |
| The away windfall is far bigger than the economy it lands in: $183K against $150 and $300 buys (money went from +1.2/s to +30/s with one room). Nothing to spend it on for a while. | high | no |
| "Missed." stays under the next item, so the next item looks already judged. | high | no |
| The counter ticks behind the intro card before Start (1.5 → 1.6), and the whole bench is already drawn under the card. | medium | no |
| The menu is only reachable by tapping the 16 px tall word "RECURSIVE". No icon. A checker never finds it. | high | no |

Delighted by: the opening line, the instant "All correct", the counter jumping.
Wanted next: to be told what to do with the money.

## (b) The first-timer, first 15 minutes

Played: fresh context, Start, about 72% bench accuracy, about one call every 2.5 s, a shopping pass every ~2 minutes (the cheapest affordable thing per room, like a cautious newcomer), and one hand-built room (tapped the Sorting plot on the map and the orange Build button).

Timeline: Sorting at 2.5 min, Server room at 3.5, first grader at 4, break room and first automation at ~6, Arithmetic at ~7, data archive at ~11, Block towers at ~14, Crunch unlocked at 14.5. At 14.7 min: $28.8K, capability 3.31K, 4 rooms, judged 53%, data empty.

> The first two minutes are great. Mazes are readable, the bench tells you if you were right, and the maze on the wall in the mazes room is the same kind of thing. The Sorting room sheet was clear: "it outputs numbers that are sorted but not the ones it was given." I liked that it tells me how it will cheat.
>
> Then a bunch of stuff happened at once around minute 4: six meters appeared at the top. "compute 0.00/0.00". Zero out of zero? I just built a server room. I didn't know I had to buy racks inside it. "staff 3 · $1.1" - $1.1 what? Per second? It's cut off.
>
> Around minute 11 "data" turned red and said "empty". A toast said "License datasets or hire curators in the data archive." I didn't have a data archive. I had to find the plot. Then "Grading can't keep up" in a big box right on top of the rooms I was trying to look at.
>
> Arithmetic hacks are too easy: "5 + 8 = 58", "9 + 8 = 98". I can see the trick from across the room. Mazes were harder and more fun.
>
> At minute 14 a red "Crunch" button appeared next to "fake 22%" and pushed it sideways. I pressed it to see what it does. It said "30 seconds of skipped judging." I don't know if that was bad.
>
> The new Block towers room was built under the bench, so I never saw my new room until I closed the bench.
>
> I'd have quit at about minute 11, when data went red and I had two warnings and no idea which mattered more.

| Finding | Sure | Quit |
|---|---|---|
| Minute 4 reveals six gauges at once. `compute 0.00/0.00` right after building the server room reads as broken. | high | maybe |
| Staff gauge cut off: `staff 3 · $1.1` (the unit is clipped). Gauges and track labels are 9.5 to 10 px. | high | no |
| Data runs out at ~11 min while the data archive is still an unbuilt plot; the hint names a room the player doesn't have. Two warnings at once with no order. | high | **yes** |
| Toasts ("Real progress earns money", "Server room built", "Grading can't keep up") cover the rooms they talk about, in the middle of the lab. | high | no |
| A room built in the bottom rows sits under the open bench; the build moment is missed. | high | no |
| Arithmetic cheats are visible at a glance (digit concatenation), so the second bench task is easier than the first. | medium | no |
| The camera refits when a new plot appears (every room shrinks about 20%). It reads as the screen jumping. | high | no |
| Crunch appears with no warning about what it costs (crunches over 3 cost the honest ending, which is never shown). | high | no |
| Bench header crowds at 390 px: `optional · sharpens judging close ✕` with no gap; later `streak ×1.7 · close ✕` squeezes the subtitle. | high | no |
| The "Real world:" line is cut off with an ellipsis every time it appears. Tapping it opens the notes, but nothing says so. | high | no |

Delighted by: the Sorting cheat description, the excuse "'Sorted is sorted,' says the model.", the wall screens matching the bench, the lab filling with people by minute 8.
Wanted next: a single "next step" hint, and to see the room I just built.

## (c) The min-maxer, saves at 90 and 200 minutes

Played: `node state.js 90` and `node state.js 200` (seed 1), each loaded in a fresh context. Opened rooms by tapping them on the map, bought by tapping, read Stats, the menu, the Machine sheet and the Machine-audit bench.

> 90 minutes in, judged is 33% in red and I have **$196M**. The grading office's three upgrades cost $6M to $6.5M. The game let me sit on thirty times the price of everything. I bought the benchmark suite and 12 automated graders (the price climbs from $6.25M to $37M in 12 buys) and spent $195M. Judged went 32% → 61%. Capability rate went +26.9K/s → +37.5K/s. Income barely moved (467K → 495K/s). So grading feeds capability, not money: fine, but nothing on the sheet says that. "runs waiting 595/s" - is that a queue or a rate?
>
> 200 minutes: $15.1T, the Machine is built, GPU kernels costs $204B and is still a plot. "Let the Machine improve itself" costs $27T. Stats is clean and I like it (build times, bench accuracy, honesty 92%). The Machine sheet says "self-judging trust ×19.19" and "grounding per cycle 5.1 / 2.47K", while the HUD chip says "grounding 2.47K". Which number is the one I want to raise? Two decimals on a multiplier is noise.
>
> The Machine-audit bench is the best mechanic in the game and its instructions are cut off: "Tap any verdict it got w…", subtitle "earns …", rules line "Protein folding: no…". I had to guess.
>
> The night golden looks identical to the day one. I wanted the lab to look like 1 am.
>
> Where I'd quit: never at 90 min (too much to buy), but at 200 min I'd be waiting on $27T with nothing to do but tap the audit bench.

| Finding | Sure | Quit |
|---|---|---|
| Machine-audit bench: instruction, subtitle and rules line are all truncated at 390 px. | high | maybe |
| Saves at 90 and 200 min hold 30× to 70× the price of every buy. That is partly the `state.js` shopper (it buys every 10 min and saves for the Machine), but nothing in the UI tells a player money is piling up. | medium | no |
| Grading-office stats don't say what the payoff is (capability, not money); "runs waiting 595/s" mixes a queue and a rate. | high | no |
| Machine sheet numbers (×19.19, 5.1 / 2.47K) and the HUD grounding chip don't explain each other. | high | no |
| "Machine: real" verdict pills sit over the maze and the protein drawing; `36 × 10 = 12360` touches the card's left edge. | high | no |
| Wall-screen labels collide with content: `lv6`/`lv7` over the first arithmetic line; "one swapped out" over the red HACK tag; "No data" over the maze. | high | no |
| Night does not read as night (see the art report). | high | no |

Delighted by: the full lab at 200 min (the Machine hall with its spokes is the best picture in the game), Stats, the audit bench idea.
Wanted next: a planning view ("what limits me now"), and something to do between $204B and $27T.

## (d) The cheater

Played: continued the first-timer's game at 14.7 min. Tapped Crunch 6 times in a row, then mashed the bench as fast as rounds came (about every 1.6 s), calling everything "hack" and then everything "real" for two and a half minutes, pressing Crunch whenever it was ready.

> Spamming Crunch does nothing after the first tap: it runs for 30 s then cools down for 150 s. Fair. But every time it changes text ("Crunching… 29s", "Crunch in 108s") the button gets wider and shoves the fake chip 53 px left, and the title at the top gets cut to "4 training ro…". The top bar wobbles every second I'm crunching.
>
> Mashing Submit without tapping anything: 6 rounds in 10 s. The bench just tells me "2 hacks got through" in red. No penalty I can feel. Over 3 minutes of pure cheating, fake went 22% → 35%, money went $28K → $55K, capability rate went 3.7 → 8.4/s. No audit (audits only start above 40% fake). Cheating paid, and nothing told me it would cost me later.
>
> The "Crunches: 0" row is in Stats, and the ending needs fewer than 4 for "honest". I'd never know that.
>
> I'd quit when I realised there was no catch, or keep cheating forever. Either way the honesty theme is invisible to me.

| Finding | Sure | Quit |
|---|---|---|
| Crunch button text changes width every second and moves the fake chip (x 250 → 197) and truncates the HUD title. A layout jump on the most-tapped HUD control. | high | no |
| Cheating has no felt cost before 40% fake: in 3 minutes fake rose 22% → 35% while money doubled. The ending's crunch limit (under 4 for honest) is never shown. | high | no |
| Bench mashing gives "1 of 3 right" feedback but no streak loss message or other sting; streak resets silently. | medium | no |

Delighted by: the "it cheated" verdict cards, red and specific.
Wanted next: a visible consequence, and a hint that the record is being kept (Stats already has the rows).

## Panel verdict

No crash, no page error, the clock never stuck, and nothing in the first 15 minutes is certain to make most players quit. The one likely quit point is the data shortage at ~11 minutes (first-timer). The summary ranks the fixes.
