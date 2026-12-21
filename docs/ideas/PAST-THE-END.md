# Past the ending: end the list honestly (proposal, round 5 item 7)

Founder brief 5 (21 Dec): no new goal past the ending; end the list honestly. Done (21 Dec): `complete()` in `src/sim/logic.ts`, guarded by `tests/complete.test.ts` and `honest end` in `test.py`. The Machine and era buildings use their biggest effect per level (`PAST_X`), and rows still for sale show two decimals.

## What the player sees now

At the 600-minute keep-going save every Machine and era upgrade says "the next is ×1", at prices about 1e52 below the money. Six rows that do nothing, each still asking to be bought.

## Proposal

1. **A rule for "complete".** `pastNote()` already knows what the next purchase adds. When the next step adds less than 1% (`lv()` of n+1 over n, times the upgrade's factor, under 1.01), the upgrade is complete: `canBuy` says no, and its row reads "Complete".
2. **One quiet row.** The Machine sheet folds complete upgrades into one dim line: "Complete: the Machine, chip fabs, Dyson swarm… Capability keeps climbing on its own." No price, no button.
3. **The calm coda stays.** `pastSlow()` keeps capability climbing; the HUD and the lab keep living. Nothing to buy until a real next layer (universes, `GROWTH.md`) has a plan as good as the first hour.
4. **Guard.** The 600-minute keep-going save (`tests/saves/v12-600m-keepgoing.json`) must show no upgrade row whose next step is worth under ×1.01, and the keep-going sims keep every number finite.

Pacing before the ending does not change: the rule only bites after `s.endLv` is set.
