# The memo test: should the shop become decisions? (22 Dec 2026)

**Verdict: only mend the events. Don't build a memo slice.** The shop is not a decision, but the lab hasn't got the choices to put in its place: none of the twenty is real.

```
1 is the shop a
  decision? ....... no
  one plain rule beats
  every shopper found
2 enough real
  choices? ........ no
  0 of 20 (needed 8)
  0 after the Machine
  (needed 3)
```

The idea is A in `REWORK.md`; the brief is review `2026-12-22-0600`, part c. Rules as on `6722e15`, tools `71bfd33`, seeds 1 to 3. "Points" are points of honesty.

## 1. The shop

**The manager's one rule:** fix the shortest gauge first (judged, compute, power, water, data), with the cheapest thing that raises it, for at most a tenth of the money. Nothing short: buy the cheapest useful thing. The player still picks plots, automation, the Machine, graduations and kept sets. Both shop at the same visits.

Minutes to the ending, mean of three seeds (Machine in brackets):

| Shopper | casual | active |
|---|---|---|
| **manager** | **252** (210) | **201** (157) |
| today's sims | 288 (227) | 227 (172) |
| speedrun's weights | 303 (240) | 237 (170) |

- Honesty: manager 87.4 casual, 93.2 active; today's sims 86.8 and 91.9.
- **I tried to beat it.** Of 112 random shoppers, the best active one ends 1% sooner. For casual, letting it spend half the money at once is the best: 1 to 5% sooner. The bar was 10%.
- **Is it only the player's part that is better?** Partly, for casual. With that part the same, the manager's routine still ends 4 to 7% sooner than the sims' for casual, 9 to 11% for active.
- **The shop can be played badly, though.** Of 40 shoppers near the manager's rule, 13 had not finished in 5.5 hours. It punishes mistakes and hardly rewards skill.
- **One result goes the other way:** a slow casual shopper ends 1.8 to 2.3 points more honest, but 48 to 66 minutes later. I don't count that as beating the manager.

## 2. The choices

Each was asked in a real run, both sides played to the ending, three times a seed. **Real** means one side wins by 2 minutes or a room graduated, the other by half a point, on two seeds of three.

Casual, with the manager shopping. Each side: ending, honesty. All 11 rooms graduate unless it says so. Shown before the Machine, or (after) after it.

**Events in the game's files today**
- Suspicious jump (minute 20 only): audit 251.0, 87.1 · ride 250.8, 86.9
- New grader: accept 251.7, 86.8 · review 251.3, 87.0
- Shortcut: patch 250.7, 87.2 · ignore 251.4, 86.9
- Heatwave: tanker 251.6, 87.1 · ride it out 251.6, 87.1
- Test set leaked: refresh 251.7, 87.0 · ignore 251.4, 86.7
- Cheap dataset\*: buy 251.2, 87.0 · decline 251.4, 87.0
- Paper deadline\*: publish 251.6, 86.8 · check 251.2, 87.0
- Graders' day off\*: give it 251.2, 87.0 · push on 251.2, 87.0

**Written, not in the game**
- More compute\*: grant 251.4, 86.9 · refuse 251.4, 87.0
- Inspector\*: open the books 251.8, 87.1 · later 251.8, 87.1
- Part that fires under test\*: retrain 250.9, 87.1 · note it 251.4, 86.9
- Unasked design\* (after): build 252.1, 87.4 · file 252.1, 87.4
- Grid queue, old reactor: their moment never came up, so not measured

**New memos**
- Graduate now, or wait 15 minutes (after): now 252.1, 87.0 · wait 250.7, 86.7, only 8 rooms
- Kept place (after): next room out 250.4, 86.7, 10 rooms · worst leak 251.7, 86.6
- Crunch (after): take it 250.9, 86.7 · don't 252.1, 87.0
- New room, or hire first: room 250.4, 86.4 · hire 250.4, 87.3
- Machine grades Code repair\* (after; ×3 speed, half the judging: my numbers): yes 246.0, 87.0 · no 252.1, 87.0
- Machine improves itself, or holds 10 minutes (after): improve 250.5, 86.9 · hold 251.0, 87.0

\* Needs rules the game doesn't have. I added them in the tool, as `content/README.md` words them. They would not have counted anyway.

**Trying to break it.** Active: 0 real. The sims' shopper instead of the manager: 0. Asked at 20 to 60 minutes: 0. Six events asked every 12 minutes (10 to 13 times a run), always answered the same way: the honest side gains up to 1.4 points and never costs 2 minutes. So **the honest side is free**, which is why there is no choice.

## What would make one real

What one dose is worth to a casual player just after the Machine:

| Dose | ending | points |
|---|---|---|
| 10 min of income | 0 | 0 |
| 60 min of income | −1.5 to −2.6 | −0.1 to −0.5 |
| lab ×1.5 for 15 min | −6 to −7 | −0.2 to −0.4 |
| 10 cheats passed | 0 | −0.6 |
| one set leaked for good | −1 to −2 | −0.6 to −1.1 |

- **Every event pays or charges seconds of income** (30 to 90 today). That is worth nothing. Time has to be paid in lab speed.
- **Mend all eight with one shape:** the tempting side runs the lab ×1.5 for 15 minutes and lets one room's set leak for good. Cheats passed work for casual only: an active player sees 4,000, so 30 more change nothing. The leak costs them 0.9. This is worked out from the table, not played.
- **It can work, just.** The Machine's grader ask with that leak added comes out real with the manager (5.6 minutes against 0.5 points), but not with the sims' shopper (0.3 points). Active was not tried.
- **Three of the eight can never appear:** the dataset, the deadline and the day off use effects the page skips. Build those effects or cut the events. The suspicious jump hardly ever comes to a careful player. (Since built: all eight can appear.)

## The red team

It goes ahead as a pick and waits for nothing here. **But change its payoff first.** `ACT4.md` pays with lower pressure in the target room. With *all* pressure gone from *every* room from minute 100, honesty moves 0 to 0.3 points; from the Machine on, 0.0. Its price, the room 20% slower for 20 minutes, is nearly free too (0 to 0.4 minutes for active). Pay it in what the record counts, leaked sets or cheats passed, and charge it in lab speed. Not measured: the steering its researchers stop doing, and the worth of seeing a new cheat first.

## What sims can't tell

- Whether a choice **feels** tempting. A small number can still make a good moment.
- Whether people enjoy buying. "The shop has one right answer" is not "remove it".
- What a real person buys: nobody was watched.
- Answers mixed over a run, more than one new kind of ask at once, or seeds past 3.
- Endings wobble by a minute or two when a shopping visit shifts, so the 2-minute bar is close to the noise.

A side finding: `BALANCE.md` measures a shopper that one plain rule beats to the ending by 11 to 13%. If the lab ever buys for itself, the table moves by that much.

## Run it again

```
node tools/balance/memo.ts casual
  --seed 1
  --who sim,line,manager
node tools/balance/memosearch.ts
  active taste 0 4 --near
node tools/balance/choices.ts forks
  casual manager --seed 1 --dir D
node tools/balance/choices.ts play
  D/*.json > out
node tools/balance/choicetable.ts out
node tools/balance/choices.ts price
  D/casual-manager-1-01-after.json
```
