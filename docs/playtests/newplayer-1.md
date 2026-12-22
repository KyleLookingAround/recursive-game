# New player 1: the first 17 minutes, and 8 in a hurry

Build `59d1d25` (live), 22 Dec 2026. 390×844, DPR 2, real touch, ×1, no page errors. Played before reading any design, balance or playtest document. Every call and buy was made from screenshots.

```
carry on? ...... yes
a friend? ...... yes, if they
                 get past minute 7
cards right .... 136 of 136
worst moment ... 7:30, the full bar
best moment .... 7:22, a new card
```

**Verdict.** The first five minutes are excellent: every step answers the last. I'd carry on, mostly for the next silly cheat. A friend who likes numbers would too; an impatient one would drift off at about 6. Nothing says where it is all going until 16:30, and that was the thing I most wanted to know.

## Timeline

| Minute | What happened, and what I thought |
|---|---|
| 0:03 | First card. The rule is under it, so I know what to do. |
| 0:08 | The first hack, and "the wall was more of a suggestion". I smiled. Money, and a hint to hire. |
| 0:15 | Two hires, and income *fell* from $1.1 to $0.33 a second. Did I do that wrong? |
| 2:08 | "More runs than anyone can check." Two graders, 30% to 100%, capability up threefold. The best explained thing here. |
| 4:06 | Server room, rack, automate by 4:21, led by hints I could tap. The bench now says "optional". |
| 5:22 | Lost on the map. I tapped "judged" on a guess and the right room opened. Lovely. |
| 5:36 to 6:57 | Nothing useful to buy, and mazes. |
| 7:22 | Sorting. The first card that isn't a maze, after about 70 that were. |
| 7:30 | Search: a full bar, and "opens in about 13 min". Oh. |
| 8:23 | Arithmetic. All three answers are 10. I laughed. |
| 9:44 | $8K for a better judge: capability from 13 to 23 a second. Worth saving for. |
| 10:40 | Energy and water go red together; two rooms put it right by 11:03. Busy, and clear. |
| 12:53 to 16:00 | Saving $80K for Block towers. One clear goal, a bit long. |
| 16:30 | A line appears: train, automate, self-improve, ?, omega. *That's* the game. |

I'd have put the phone down at 6:30 or 7:30.

## The three questions

**Minutes 5 to 8: a short hole, not a rest.** 5:00 to 5:36 is busy and 6:57 on is good. The 80 seconds between are the hole: money goes from about $150 to $1.66K, capability sits at 10 a second, and every card is a maze. A rest would have something to look at or choose.

**The full bar: it annoys.** I had watched that bar for three minutes because it promised ×3. When it filled, the rule changed. An honest time beats "soon", but it gives no reason, and it went *up*.

**Dots and gauges: gauges yes, dots half.** Solid means "something to buy here" within a minute. Outlined I never worked out (first seen at 13:41): I opened the room and found nothing different. By 11:35 I had stopped looking at dots. The gauges I read without help, except compute (fix 5).

## To fix, by how much it hurts

**1. The full bar whose wait grows (7:30).** Said 13 min at 7:30, 17 at 9:53, 12 at 12:53, 11 at 13:47 and 9 at 15:30, with the bar at 18.4K of 3.00K.

![The same button at 7:30 and at 9:53](img/newplayer1-wait.png)

- *Likely cause:* `beatIn()` counts two minutes for each reveal ahead in the queue, and more join it. The bar only knows progress.
- *Done when:* the bar isn't full until Search can be bought, or fills with whatever is really being waited for; and the time shown never goes up on seeds 1 to 3.

**2. The hole (5:36 to 6:57).**

![5:54 and 6:25: more money, the same everything](img/newplayer1-lull.png)

- *Likely cause:* graders are full until a $1.6K expansion, agents are held back by grading, and Sorting's plot waits its turn (`build1` in `BEATS`).
- *Done when:* a careful first-timer sees a card that isn't a maze by 6:00, and never goes 60 seconds between 5 and 8 with nothing worth buying.

**3. No sign of where this goes (until 16:30).** The road is the best hook in the game, and its space sits empty above the map for 16 minutes. (Lower half of the picture under fix 5.)

- *Likely cause:* the `track` beat is ready at the first automation (4:21) and then queues behind gauges.
- *Done when:* the road shows within a minute of the first automation, moving nothing.

**4. Dots on everything (5:42, 11:35).** All eight rooms that sell something had a solid dot at 11:35, when nothing was short. At 5:42 the one on Mazes led only to an agent whose own row says "another agent adds nothing". At 16:04, spending my money turned the outlined ones solid.

![11:35, every dot solid; 16:00, some outlined](img/newplayer1-dots.png)

- *Likely cause:* `offers()` ignores "grading full", and "matters" is 5% of the money in hand, so a poor lab finds everything matters.
- *Done when:* a buy that says it adds nothing never lights a dot, and at 12 minutes no more than half the rooms are solid.

**5. Compute is red at 23/32 (14:33).** It looks like nine to spare. The server room says 32 and 35 asking.

![Compute red with room to spare; the road at 16:30](img/newplayer1-top.png)

- *Likely cause:* the gauge (`rC`) leaves out the automated graders; the sheet counts them.
- *Done when:* gauge and sheet show the same two numbers, and red always means the first is the larger.

## Must not be lost

![All sevens, all right; digits glued together; a floating block](img/newplayer1-cards.png)

- **The cheats are the joke and the lesson.** 5 × 6 = 56. A floating block. Three sevens that are all correct. The fact about the bug-fixer that emptied the list arrived just after I had caught that trick.
- **The chain from 2:08 to 5:36.** Something goes red, a tap on the gauge or the hint opens the room, one buy puts it right.
- **A hack pays more than a real run,** so looking hard feels worth it.

## The impatient player (8 minutes, random taps)

97 of 184 right, 56 hacks passed. At 8:13 capability was 1.1K; mine was 3.9K. The game noticed and was funny about it: a tired team, auditors reading my calls, an audit at about 6:45. Hints and the "build" button carried them a long way, but from 5:03 to 8:13 judging fell from 44% to 32%, off screen, with no hint about it in any shot, and capability stood at 2.2 a second. A wrong call does mark the fault in red, but the card is gone in under a second. What stays says "was a hack", not where.

## Against round 10

- **Fixed, and it shows:** hiring at 0:08, automation at 4:21 (was 10:27), gauges that open rooms. None of the 57 hacks I called was a flawless run.
- **Moved:** its quitting point was 6:00 to 10:27; mine is 5:36 to 7:30. The full bar was "Automate" then and is "Search" now.
- **The same:** Sorting is the first real change of play.

## Not tested

- **I am not a person.** Between looks the game's clock was held, and I read the mazes enlarged. So 136 of 136 says the cards are fair, not that they are easy: on a phone I'd expect dead ends that clip a wall to be missed. The pace, about eight cards a minute, was my choice. Boredom and annoyance are judged, not felt.
- **Not a real phone:** no thumb, glare, sound, buzz or frame rate. I swiped once and tapped the rest; I didn't pinch.
- One seed for each run, no break and return, and nothing after 17 minutes.
