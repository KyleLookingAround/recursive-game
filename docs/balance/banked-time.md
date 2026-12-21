# Banked time: design and what the sim needs (20 Dec 2026)

Architecture decision 8: time away is not simulated. It is banked, and the player spends it later as fast-forward. Owner defaults (GROWTH decision 5): cap 8 h rising to 24 h through lessons, speeds ×2, ×5 and ×20, ×50 later. This note turns that into rules, checks them in the runner, and lists what the sim needs. Analysis only: nothing in the game changed.

The runner models it already: a scenario's `strategy.bank` gives the session length, time away, cap, speed, how often the player shops (in real seconds) and whether a shortage pauses fast-forward. Scenario `B1` (`tools/balance/scenarios/10-banked-daily.json`) is the guard.

## How profiles play with a bank (seeds 1 to 3)

| Profile | Bank rules | Machine (game min) | Ending | Shortage before the Machine (min) | Real minutes played | Check-ins to the ending |
|---|---|---|---|---|---|---|
| idle today | offline simulation, shops every 20 min | 220 | 347 | 9–25 | – | 18 |
| idle, bank and spend | 1 min every 20 min, ×20 | 204 | 297 | 7–15 | 16 | 16 |
| idle, bank and spend, **pause on shortage** | same, ×1 for 5 s when a shortage starts | 196–206 | 290–298 | **0–1** | 16 | 16 |
| idle, slow spender | 2 min every 20 min, ×5 | 176 | 257 | 5 | 53 | 27 |
| daily | 25 min a day, cap 8 h, ×20 | 185 | 283 | 5–6 | 38 | 2 (day 2) |
| daily, fast | cap 24 h, ×50, no pause | 199 | 339 | 14–21 | 31 | 2 |
| daily, fast, pause on shortage | cap 8 h, ×50 | 206–212 | 337–342 | 5–6 | 31–32 | 2 |
| twice daily | 15 min twice a day, cap 8 h, ×20 | 185–195 | 284–288 | 13–19 | 29 | 2 (day 1) |
| binge | 3 h, then daily, ×20 | 154 | 254 | 3–4 | 184 | 2 |

What this shows:

1. **Banking fixes idle shortages only if the player is there when the time runs.** Spending the bank at ×20 while shopping every 30 real seconds is a shop every 10 game minutes, like casual. At ×50 it is every 25 game minutes, and the shortages come back (14–21 min). A 5-second drop to ×1 when a shortage *starts* removes them for about a real minute of extra play. Pausing for as long as the shortage lasts also works, but it doubles real play time when the player cannot afford the fix.
2. **Fully spent, a bank keeps calendar pace.** Game time per day = session + min(cap, time away). With today's ~5-hour first run, a daily player finishes on day 2 after 38 real minutes, whatever the cap. **The cap only matters once a run is longer than one session plus one bank.** Today 8 h and 24 h give identical results.
3. **Speed sets how much game time a session can hold.** At ×20 a 25-minute session spends about 8 h, so a 24 h bank needs ×50 (29 min) or it carries over. Pair the 24 h cap with the ×50 unlock.
4. **Slower speeds play better per game minute** (×5: Machine at 176, ×50: 206–212), because the player shops more often in game time. That is fair: the bank is time, and spending it carefully pays.

## Proposed rules

| Rule | Proposal | Why |
|---|---|---|
| Fills | 1 s per real second the game is closed or hidden. Silent until revealed. | "8 h away = 8 h of lab" |
| Clock safety (E10) | Store `lastSeen`; it never moves backwards. If `now < lastSeen`, bank nothing and keep `lastSeen` (time away counts only from the latest moment ever seen). Never add more than the cap. Update `lastSeen` on hide, on close and every 10 s. | Stops clock-forward farming |
| Cap | 8 h to start. 12, 16, 24 h from lesson nodes; 24 h arrives with ×50. | Owner default; the cap starts to bind as content grows |
| Speeds | ×1, ×2, ×5, ×20; ×50 from a lesson node. One tap cycles. | Owner default |
| Auto-pause to ×1 | when a shortage starts (5 s), when a lab event opens, when an automation, room or Machine becomes affordable for the first time, and at audits | "The bank never spends past a decision" (GROWTH) |
| Reveal | fast-forward unlocks in Act II, at the first automation, in a HUD slot reserved from the start; before that, a return still shows the bank (locked) and a welcome-back line saying what it buys | Reveal slowly; the layout never jumps |
| Bench | rounds run in real time and pay per round, so grading during fast-forward is worth less per game minute | Honest: fast-forward is for the automated lab |
| Crunch | fast-forward holds at ×1 while a crunch runs, so its 30 s are real seconds (`liveSpeed()` in `src/ui/main.ts`); the cooldown still runs at game speed, like every other timer | At ×20, the 150 s cooldown would be 7.5 real seconds |
| Offline progress | removed (`parts/away.js` and the "while you were away" sheet); the welcome back line says how much was banked | Decision 8 |
| Daily cap (Melvor, GROWTH) | not needed while a run fits in one bank; revisit at 24 h | Keep it simple |

## What the sim needs

| Need | State | Notes |
|---|---|---|
| A bank-and-spend loop | **done in the runner** (`tools/balance/play.ts`, `strategy.bank`) | One loop step is one real second; it spends `speed` ticks while the bank lasts, then plays live |
| Rework the `idle` profile | to do in `src/sim/sim.ts` | Proposal: 1 min every 20 min, ×20, pause on shortage. The idle row moves from 220/347 to about 200/295. A deliberate pacing change: update `docs/BALANCE.md` in the same commit |
| Calendar profiles | to do | `daily` (25 min, ×20, 8 h) and `twice-daily` (2 × 15 min). New columns: real minutes played, and the day of the Machine and of the ending |
| Fixed step at 10 ticks a second (decision 1) | to do | `sim.ts` steps 1 s. Two hours from the 200-min save grow capability 3% more at a 0.25 s step than at 1 s (7% more than at 2 s), so moving to 0.1 s shifts the table a little: re-baseline once, alone. About 10× slower; still under a minute for the four profiles |
| Pause triggers in the rules | to do | `derive()` already exposes `dataEff`, `powerEff` and `coolEff`; the pause needs a "shortage started" edge, which belongs in the UI loop, not the rules |
| Guards | `B1` is in; to add | B1: under 10 min of shortage before the Machine for the daily player. Add a unit test of bank accrual (clock moved back, then forward, gains at most the real time away, never above the cap), and a check that the same save, seed and speed choices give the same state at ×1 and ×20 |
