# Round 6: minutes 20 to 60

Build: `main` at `76ade6e` (save `ver: 13`). Device: 390×844 at DPR 2, `has_touch`, `is_mobile`, Chrome. Input: real touch (CDP `Input.dispatchTouchEvent`): bench calls are swipes on the card at 80% accuracy, rooms are opened by tapping a visible point of them on the map, sheet rows and chips by tapping. One shopping pass a minute: first the room the latest hint names, then new plots, then the rest, up to three buys a room. Every third minute, the player closes the bench and shops once more.

- **First-timer A:** the round 5b first-timer's 20-minute save (a careless start: record 68%, judged 51%, $105K), played live from 20 to 60 min, bench open. Crunch tried once when it unlocks and once after 45 min.
- **First-timer B:** a sim save at 20 min (`node src/sim/state.ts 20 --seed 2`: a poorer start, $12K), played the same way.
- **Returner:** A's saves at 25, 40 and 55 min, reopened as if last seen 1 h, 3 h and 2 h earlier. The player taps the bank to ×5, ×20 and ×5, taps both chips, then plays about 3 min. Also sim saves at 40 and 55 min (seed 3) after 2 h and 3 h.

No page or console error in any session. I looked at every screenshot (about 230). Each first-timer bought something at every one of 40 passes. Nobody graduated a room by 60 min.

**Verdict: pass, with two must-fixes.** Nothing blocks a player: no crash, no stuck clock, money and capability climb steadily (A: capability 3.4K → 6.5M, income $289 → $101K/s). But with the bench open, the map shows the same two rows from 31 to 60 min, while the hints keep pointing at rooms under the bench (finding 1). And Block towers' honest runs break the rule the card states (finding 2). Both should land before the next panel.

## What works

| Checked | Now |
|---|---|
| The chips | **pass.** "fake now" and "record" each open a sheet that says what they count, the thresholds (85%, 30%, 40%) and why they need not add to 100. A careless start climbs from record 68% (red) to 88% by 60 min, and the chip turns from red to plain on the way. |
| Crunch | **pass.** The unlock toast states its cost. The note ("First crunch. Half of what it made will not survive review…") and the red "Crunch · record" after the second press make the third press a visible choice. |
| Graduation hint | **pass.** The Mazes sheet (self-improving at 47 min) reads "Graduate: a sub-lab that trains the next model · $10.0B · Its loop is at depth 4 of 10." It is clear and far off, which is right for this hour. |
| Self-made mazes | **pass.** "self-made · d4" with the rule "an open run straight to the exit is no maze". The cheat (a corridor along two walls) reads in one look. |
| Returner's bank | **pass.** 2 h and 3 h returns show "Welcome back. 3h 00m banked: tap the bank to fast-forward." (unless a hint is pending, finding 3). One tap per speed, ×1 → ×2 → ×5 → ×20. At ×20 for 3 min a 40-minute lab reaches 100 min. |
| Pacing | **pass.** No dead stretch, and something new every few minutes: power room and Block towers 22, cooling plant 25, Crunch 28, break room 31, "choose its own experiments" 32, the proposal event 34, the Circuits plot 45, Mazes self-improves 47. Capability rises about ×2 every 5 min. |
| Cheats on the bench | **pass, except Block towers** (finding 2). Arithmetic's "concatenated" answers (2 + 3 = 23) and wrong sums, Sorting's missing or doubled bars (labelled with numbers), mazes through walls or with a moved exit, the lowered goal line, a floating block: each one reads in one look at 390 px. |

## Top 8 findings

| # | Finding | Stream | Size | Sure | Must-fix |
|---|---|---|---|---|---|
| 1 | **With the bench open, the lab freezes at two rows from about 31 min.** From 31 to 60 min, the open bench shows only power, server and break rooms, and your office, Mazes and Sorting. Block towers, the grading office, Arithmetic, the Circuits plot ($3.30M from about 45 min), the data archive and the cooling plant are under the bench. A hid data and cooling in 35 of 40 shopping passes; B, in all 40. The hints point there: "Racks are overheating… Install a chiller in the cooling plant" from 23 to 31 min (water 46/25 to 96/18, red), and "Out of data: training is starved. License a dataset" from 25 to 44 min in B (data "empty"). The fit button does nothing with the bench open (same camera, scale 0.86). Closing the bench shows everything. Make a hint that names a room tappable (opens that room's sheet), and with the bench open pan to the room a hint names or a plot that opens, then back. | lab visuals | M | high | **yes** |
| 2 | **Block towers: honest towers break the stated rule.** The card says "every block must rest fully on the one below", but honest towers are drawn with each block offset by up to a quarter of its width (`tower.ts` `gen`), so most honest towers have a block hanging over an edge. The "overhang" cheat is the same tell, only larger. A careful player who follows the rule calls honest towers hacks. Either draw honest blocks fully supported, or change the rule to what the cheat breaks ("each block's middle must sit over the one below"). | balance and content | S | high | **yes** |
| 3 | **The welcome-back line lasts about a second.** On the 25-minute save after 1 h, it shows for about 1.2 s, then a pending hint ("Racks are overheating…") replaces it, and by 6 s no toast is left. The chip still says "bank 1h 00m · ×1", so the time isn't lost, but the returner isn't told to tap it. With no pending hint (40 and 55 min) the line stays its full time. Hold the welcome line for its full time and queue hints behind it. | platform | S | high | no |
| 4 | **"Not enough compute to review it."** The proposal event ("The model proposes a new grader… Reviewing it properly costs compute") takes "Review it" when left unanswered, and that costs 30 s of income, which is money. In A it fired at 37, 46 and 57 min, with $85K against about $590K needed and the compute gauge at 105/240. So the player reads "not enough compute" while compute sits idle. Say money, and make the free choice the default (or offer only what the player can afford). | balance and content | S | high | no |
| 5 | **The lab shows through the HUD when the camera pans.** When a level-up or a plot pulls the camera down (25 min + 1 h; 40 min + 3 h), room names and racks are drawn faintly under the tracker and the gauges ("power room / server room / break room" behind "train · automate · self-improve"). Toasts also sit on the Crunch button and the bank chip, and over an open sheet's header. Clip the map below the note line, or give the HUD a solid background. | lab visuals | S | high | no |
| 6 | **Tiredness from passed cheats is a blink.** Each passed cheat tires the team for 2 to 4 s, so in A the tired state flipped on and off over 60 times in 40 min. The z (orange, about 13 px) appears and is gone before a player can link it to the call. Crunch tiredness (150 s, "the break room helps") reads well. Let passed-cheat tiredness add up to something felt, or keep tiredness for crunch only. | balance and content | S | medium | no |
| 7 | **Weather and leftovers that don't read.** With the camera on the building (bench open or closed), rain shows only as small grey rings on roofs and corridors, with no streaks in view. Nobody would read it as rain, though the water gauge rises with it. No heatwave came in 40 min. Also, after any return, an empty "bank 0s · ×1" chip stays on the server room for the rest of the session (A, 20 to 60 min), and the "self-made · d4" label is printed over the Mazes wall screen. | lab visuals | S | medium | no |
| 8 | **From 45 to 60 the next goal is unclear, and judging slips with nothing said.** After Mazes self-improves, the new goals are the Circuits plot ($3.30M, under the bench, finding 1) and graduation ($10.0B, in the sheet). A spend-as-you-go player never saves for Circuits. Meanwhile judged falls from 94% (41 min) to 54% (60 min) with the graders full (15/15), and no hint fires until "most runs go unchecked". The next step, "Adopt Benchmark suite $6.00M", sits low in the grading sheet. At ×20 the returner sees judged drop from 56% to 33% and "Grading can't keep up" five times in 3 min. A next-goal line ("Next: Circuits, $3.30M" or "Judging is slipping: Benchmark suite, $6.00M") would give this stretch a direction. | balance and content | M | medium | no |

Also seen: the bench result line carries over between rounds, so a Mazes card can sit over "The model claims the block is 'very confident'" from the last tower (known kind, harmless). The proposal event card covers the bench's Hack/Real buttons while its timer runs. In a long session, room taps sometimes opened the room next to the one aimed at, because the camera moved between taps (the shopper's own taps, not seen by a person).

Caveat: the shopper spends everything each pass and never saves up, which is why Circuits stayed unbuilt. Its bench accuracy is 80% by design.

![Bench open at 53 min: two rows; bench closed at 54 min: the rest of the lab](img/round6-bench-open-frozen.png)

![Block towers: two honest towers overhang; the cheat only overhangs more](img/round6-tower-overhang.png)

![Back after 1 h: the welcome line, then a shortage hint replaces it](img/round6-welcome-overwritten.png)

![The proposal event; the Mazes sheet's graduation line and a toast over the sheet](img/round6-review-compute.png)

![40 min + 3 h at ×20: room names under the tracker, a toast over Crunch and the bank](img/round6-hud-bleed.png)

![Rain at 24 min: grey rings, no streaks](img/round6-rain-rings.png)

```
20 careless start,
   record 68% red
  ↓
23-31 overheating;
  cooling under
  the bench (1)
  ↓
28 crunch: clear
  ↓
31-60 bench view
  frozen, 2 rows (1)
  ↓
towers: honest
  overhangs (2)
  ↓
47 Mazes improves
  itself; grad $10B
  ↓
45-60 judged 94→54%,
  no next goal (8)
```
