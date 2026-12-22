# Balance search (20 Dec 2026)

Sweeps of the key numbers on seeds 1 to 3 across the four profiles, plus a first-timer ("novice": buys the cheapest thing in sight). Analysis only: no rules changed. The aim is to fix backlog items 2 (idle shortages), 3 (new-room neglect) and 8 (hopeless late grading) without breaking the cheater's "fooled" ending, and to show the trade-offs.

```
node tools/balance/search.ts --sweep single|combos|shortlist|all [--seeds 1,2,3] [--json out.json]
```

Each variant patches a copy of `src/sim/logic.ts` (`tools/balance/variant.ts`, 19 knobs; each patch must match exactly once, so a rules change that moves a number fails loudly). With no knobs it imports the real modules, and `run.ts --parity` checks the runner matches `sim.ts` exactly.

## What is measured

| Column | Meaning | Backlog |
|---|---|---|
| Machine, Ending | minutes, averaged over seeds, for idle / casual / active / cheater | pacing |
| Outcomes | per seed: h honest, m mostly, f fooled. Must stay `hhh hhh hhh fff` | the cheater ending |
| Novice Machine | the first-timer's Machine. The gap to casual is the price of neglecting new rooms | 3 |
| Room 4–6 lag | casual: minutes from building rooms 4 to 6 to their self-improving loop | 3 |
| Idle shortage | minutes of data, power or water shortage before the Machine (idle profile / idle novice) | 2 |
| Late share | lowest judged share from 3 h to the Machine (casual / idle) | 8 |
| Min <10% | minutes the novice spends with under 10% judged before the Machine | 8 |

## Today, and what each number does

| Variant | Machine i/c/a/ch | Ending i/c/a/ch | Outcomes | Novice | Idle short | Late share c/i | Min <10% | Lag |
|---|---|---|---|---|---|---|---|---|
| **today** | 220/197/154/210 | 347/292/233/318 | hhh hhh hhh fff | 260 | 20/15 | 14%/14% | 21 | 83 |
| rooms cost ×10 per room (15) | 220/177/130/180 | 349/275/209/290 | ok | 240 | 28/15 | 39%/7% | 21 | 56 |
| rooms cost ×12 | 220/180/140/195 | 345/280/220/303 | ok | 257 | 30/15 | 17%/12% | 25 | 70 |
| automation only ×12 per room | 220/180/142/200 | 345/277/222/305 | ok | 253 | 22/15 | 17%/13% | 24 | 70 |
| catch-up 0.3 (rooms behind the leader train faster) | 220/187/145/197 | 342/281/224/305 | ok | 250 | 23/15 | 15%/13% | 21 | 81 |
| next room ×30 or ×50 to build (40) | ±0 | ±1 | ok | 260 | 20/15 | 14%/14% | 21 | 78–89 |
| bot judges 1.2 (0.6) | 220/180/142/192 | 333/275/221/299 | ok | 247 | 28/15 | 26%/20% | 6 | 73 |
| bots judge ×1.15 per GPU generation | 220/190/148/205 | 345/284/227/309 | ok | 257 | 20/15 | 25%/22% | 0 | 81 |
| verifier tiers ×2.0 judging (1.7) | 220/180/142/195 | 333/274/221/302 | ok | 243 | 27/15 | 40%/27% | 0 | 73 |
| bot cost growth 1.13 (1.16) | 220/190/153/208 | 346/287/231/316 | ok | 257 | 26/15 | 17%/15% | 18 | 79 |
| grid 30 MW (20) | 220/197/154/210 | 347/292/233/318 | ok | 260 | 9/15 | 14%/14% | 21 | 83 |
| data storage 10 min of supply (90 s) | 220/190/154/210 | 347/288/233/318 | ok | 260 | 13/15 | 16%/14% | 21 | 81 |
| public data, curators, licences ×2 | ±0 to −7 | ±0 to −4 | ok | 260 | 23–26/15 | 16%/14% | 21 | 82 |
| generators, mains, chillers more | 0 | 0 | ok | 260 | 20/15 | 14%/14% | 21 | 83 |
| collapse anchor 0.15 or 0.4 (0.25) | 0 | 0 | ok | 260 | 20/15 | 14%/14% | 21 | 83 |

The cheater ends "fooled" in every variant tried: that ending comes from the Crunch count, which no economy number touches (see E7 in `exploits.md`). (Since 22 Dec 2026 there is no Crunch: the cheater passes every card, and its honesty is what ends it.)

## What the sweeps say

- **Item 2, idle shortages, is mostly two things.** The intro shop buys 5 racks on a 20 MW grid (4 racks), so power is short for the first ~16 minutes until the power room. Then data runs dry once around minute 50, because storage holds only 90 s of supply. Grid 30 MW and 10 minutes of storage take the idle profile from 20 to 2 minutes of shortage. Banked time removes the rest (`banked-time.md`). The novice's shortages need the lab manager or a pause, not numbers.
- **Item 3, new-room neglect, is about automation costs.** Rooms 4 to 6 take 83 minutes to loop, because automation costs ×15 per room while each room's value grows only ×5. A catch-up bonus barely helps (83 → 81): rooms are waiting for money, not progress. Cheaper automation for later rooms (×12) cuts the lag to 70 and the novice's gap to casual. Cheaper rooms overall (×10) cuts it to 56 but speeds everything 10–15%.
- **Item 8, late grading, is milder than the backlog says and is mostly self-inflicted.** No profile drops below 10% today (casual's lowest is 14%); only the novice does, for 21 minutes. The bigger cause is E3: agents bought past grading capacity. A shopper that skips them keeps the lowest share at 34% with no number changed. Of the number fixes, judging that grows with GPU generations is the most targeted: it acts only late, when the share falls, and barely moves pacing.
- **Water, generators, the collapse anchor and the data supply rates do nothing at today's settings.** The shopper always over-supplies them, so they are not where the balance lives. The anchor never binds: licences outrun synthetic runs. If model collapse is meant to bite, it needs a stronger anchor *and* a shopper that does not over-buy licences.

## Candidate settings, with trade-offs

| Set | Knobs | Machine i/c/a/ch | Ending | Idle short | Late share c/i, min <10% | Lag | Trade-off |
|---|---|---|---|---|---|---|---|
| **S0 no numbers** | fix E3 (show "grading full" on agents; teach the shopper) | 220/190/146/– | casual 271–274, idle 305–316 | 20 | 33%/31%, 0 | – | Fixes 8 by information alone. Endings 15–35 min sooner. Leaves 2 and 3 |
| **S1 light** | grid 30, storage 10 min, bots ×1.15 per GPU generation | 220/190/148/203 | 345/284/227/309 | **2** | **25%/22%, 0** | 81 | Fixes 2 and 8. Pacing moves 2–4%, **inside the ±10% table tolerance**. Does nothing for 3 |
| **S2 S1 + automation ×12/room** | + autoBase 12 | 220/180/136/190 | 344/275/216/298 | 2 | 26%/20%, 0 | **67** | Fixes 2, 3 and 8. Active Machine −12%: the balance table must be updated |
| S3 S1 + automation ×10/room | + autoBase 10 | 200/170/129/180 | 341/270/209/289 | 0 | –/18%, 0 | 54 | Strongest on 3, but the whole run is 10–16% shorter. Casual reaches the Machine before 3 h |
| S4 S1 + rooms ×12 | + csBase 12 | 220/177/134/185 | 344/272/213/294 | 0 | 50%/20%, 0 | 63 | Cheaper researchers and agents too, so it also feeds the E3 trap |
| S5 grid, storage, tiers ×2.0 | tierJ 2.0 in place of the GPU lever | 220/180/142/195 | 333/273/220/302 | 10 | 36%/26%, 0 | 71 | Helps 3 and 8 together, but makes every verifier purchase stronger, early ones too |

All six keep `hhh hhh hhh fff`.

## Recommendation for the next stage

1. **S0 first**, as a UI change, since E3 is a trap whatever the numbers. Then rerun the table.
2. **S1 next**: three small numbers, within tolerance, and they fix items 2 and 8. Ship it as one commit with the table refreshed.
3. **Decide item 3 with the owner, between S2 and doing nothing.** S2 is the only set that fixes neglect by numbers, and it shortens the first run by about 10%. The owner wants the run to grow only with content, so the alternative is a UI fix ("value per dollar" on each room) and no number change. A later content drop can then give the time back.
4. **Then fix E1, E2 and E7** (honesty that counts your calls, a bench that pays for catches, a tempting Crunch). They change what "fooled" means, so rerun the cheater profile and add a "careless" profile (blind bench) that must not end honest.

Caveats: averages over three seeds, with the casual and idle profiles shopping every 10 or 20 minutes, so their Machine times move in 10-minute steps. The novice is a crude stand-in for a first-timer. Check S1 and S2 on screen, with `tools/playtest/`, before shipping either.
