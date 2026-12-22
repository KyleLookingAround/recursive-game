# One big rework: running the lab (founder proposal, 21 Dec 2026)

**Tested on 22 Dec 2026: the memo test says not to build idea A.** The shop is not a decision, but no real choices were found to replace it. See `MEMO-TEST.md`.

The owner asked: if I could pick up one feature, or one connected set, and rework it from the ground up, what would it be, and why? This is a proposal. Nothing changes until the owner decides.

Evidence is tagged **[play]** (my own sessions, reviews `2026-12-21-1811-play` and `2026-12-21-2000`), **[panel]** (`docs/PLAYTESTS.md`, `docs/playtests/`) or **[sims]**. Anything untagged is my opinion.

## The pick

**How you run the lab when you are not grading:** the room sheets full of upgrade rows, the buying of more of each thing (agents, graders, racks, generators, chillers, curators), the shortage hints that tell you what to buy, and the half of the run after the Machine, which runs on them.

The game has two halves. The bench is excellent: a card, a tell, a swipe, a laugh. The other half is a shop. I would keep the bench and the lab as they are and rebuild the shop into a handful of real decisions.

```
today
 swipe ── great
 buy ──── rote
 after the
 Machine ─ watch

reworked
 swipe ── same
 buy ──── automatic
 decide ─ a few memos,
          swiped like
          runs
 after the
 Machine ─ it asks,
          you answer
```

## Why this one

1. **Where I sped up is where buying is the only thing to do.** [play]
   - At ×20 from 68 to 84: "four automations bought, nothing to decide".
   - At ×20 from 160 to 164: "the same button seven times".
   - At ×5 or ×20 from 149 to the Machine this evening.
   - At ×20 for the whole stretch from 191 to 336, after the Machine.

   The game held me at ×1 only for the bench, story sheets and beats.
2. **A dumb shopper plays it nearly as well as I do.** [play] [panel]
   - Every panel persona shops by a rule: "the cheapest thing under 2% of the money, unless a build or automation". The rule works.
   - This evening a cheapest-first helper bought $7B agents for two game hours, with $35Qi in hand and "Automate · $10B" waiting. Nothing in the game said "you're doing it wrong" except a grader hint, repeated 14 times out of 14.

   If a one-line rule plays the shop, the shop is not a decision.
3. **The players asked for decisions, not more buttons.** [panel]
   - "Wanted next: to be told what to do with the money" (round 4).
   - "A planning view: what limits me now", "something to do between $204B and $27T" (round 4).
   - "Past Omega… there's nothing to decide any more" (round 5).
   - "Something to buy every pass, but mostly graders and agents" (round 8).
   - Judging hints 6 to 12 times a session with the same advice (round 9).
4. **The one real management decision we built is invisible.** [play] [panel] The evals office was meant to be "a choice about what your checks are worth". Two founder plays and round 9 found it a sheet of near-identical rows that costs nothing to ignore: I got the Aligned Bloom, honesty 87%, with eight of nine sets 70 to 100% leaked. A decision buried in a sheet among forty buy rows will always be skipped.
5. **After the Machine, the player stops mattering.** [play] [sims] It is about 40% of a run (191 to 336 for me). Graduations, eras and the ending arrive whatever I do, and the bench's verdicts are the Machine's. The vision's last line is "the last hand in it is yours". In play, the last hand is the ×20 button.
6. **Principle 3 says so already:** "a mechanic that only exists as a sheet of buttons is not done." Most of the economy is exactly that. The lab draws it beautifully, but you change it through a modal sheet that covers the lab.

**What the game becomes if this is fixed:** the same calm lab, but every few minutes it asks you something only you can answer, in the same swipe you already know. The numbers grow by themselves, which is what an idle game should do. And after the Machine the asks change voice: the Machine asks you to let it do your job, one room at a time. Saying yes is faster; saying no keeps your hand in. The whisper becomes something you do, not something you read.

## Three ideas

### A. Memos: decisions in the bench stack

- **Minute to minute:**
  - You swipe runs as today. Every 3 to 6 minutes a memo card joins the stack: a trade-off drawn as a picture, with two outcomes.
  - Examples: refresh a set first, or graduate now on a leaked one; double the agents in Drawing, or keep compute free for the graders; take the crunch deadline, or not.
  - A lab manager (backlog item 2) buys the more-of-X items by itself, by a simple policy you never have to touch.
  - After the Machine, the memos become the Machine's own asks: "Let me write Code repair's grader." Yes is ×3 speed and the room leaves your bench for good; no keeps your graders on it.
- **On the phone:** a memo looks like a bench card (same size, same buttons, an orange "memo" tag). Room sheets become read-only: what the room is, what limits it, its graduation. The note line shrinks to story and beats.
- **Removed:** most upgrade rows, most shortage hints, `shop()`-style passes, and the evals sheet's row of buttons (a set refresh becomes a memo when it matters).
- **Cost:** L, around four streams' worth of work: the auto-buyer, the memo engine and content, sheets made read-only, and balance.
- **Main risk:** memos read as pop-up quizzes, or as interruptions to the swipe rhythm. Players who like buying lose the "I bought that truck" moment (it stays as motion: the truck still comes).
- **Cheapest test:**
  1. A sims profile where an auto-buyer replaces all shopping. If pacing stays within the table's ±10%, the shop was not a decision.
  2. Twenty memos written on paper from real sim states between 140 and Omega. If fewer than ten are real trade-offs (both sides tempting), stop.
  3. Then a playable slice: memos only for evals and graduation, 140 to Omega, played by me and one panel session.

![memo mock](img/rework-memo.png)

### B. The budget: one allocation, no shopping

- **Minute to minute:** income is split four ways (people, compute, checking, new rooms) on four steppers in one strip. The lab builds by itself to that split. When a gauge goes red in the lab, you nudge the split.
- **On the phone:** one fixed strip in the HUD's reserved slot. No buy rows anywhere. The lab shows where the money goes: trucks for compute, cars for people.
- **Removed:** every buy button except new rooms and the Machine.
- **Cost:** M.
- **Main risk:** set it once and it is right for hours, which is a spreadsheet with fewer cells. It also loses all the small purchases' feedback.
- **Cheapest test:** in the sims, search for the best fixed split. If one split stays within 5% of the best play from start to Omega, there is no decision and B is dead.

### C. Hands on the floor: move your people

- **Minute to minute:** your staff are finite (the talent pool already caps them). You drag researchers and graders between rooms in the lab itself: a room starving for checks gets two graders walked over. Buying only grows the pool, slowly.
- **On the phone:** drag a person from one room to another. They walk there. A room shows its staff as desks filled.
- **Removed:** per-room hire rows, the grading office's grader rows.
- **Cost:** L.
- **Main risk:** people are a few pixels at the lab's zoom on a 390 px phone; dragging them fights the bench for the screen and for the finger.
- **Cheapest test:** a 10-minute prototype of one move ("send a grader to Drawing") on a 160-minute save at today's zoom, played with real touch. If it can't be done in one try, stop.

### My choice: A, memos

It is the only one that turns the shop into decisions without new screens: it reuses the swipe the owner chose and the card frame the panels already read fluently. It mends the evals office and the empty half after the Machine with the same tool. And it puts the whisper into the player's own hands ("each yes is one less thing you check", never written in the game). B is cheaper but likely has no decision in it. C is the most beautiful, and the most likely to fail on a phone; one good move from C (walking graders to a room) can come later as a memo's motion.

## Runners-up

- **The half after the Machine on its own** (eras, the bench's mode C). Lost because it is a symptom: the same empty shop runs it. Memo idea A fixes it as part of the whole.
- **The evals office.** Lost because it is too narrow, and F′ and F″ are already giving it stakes. Under A, it becomes the first memos.
- **The bench itself** (more tiers, harder tells). Lost because it is the best part of the game. Don't rework what works.

## What it means for work under way (recommendation only)

```
carry on
 E  lab fixes
 P, Q  bench cards
 O  opening plots
 H0a, H0b  data
 H1  Games room
keep small
 F′, F″  evals
 N  hints
hold, pending owner
 H2  red team
```

- **Carry on:** E (shows on screen, rows that stay still), P and Q (cards), O (the opening), H0 and H1 (Games is a room and a card, which the rework keeps). All of them survive any of the three ideas.
- **Keep small:** F′ and F″ (evals stakes) and N (hint spacing). Under A, refreshing becomes a memo and most hints go. Land what the round 9 must-fixes need, and no more polish.
- **Hold:** H2, the red team. It is Act IV's management decision ("which room, and when"), so under A it should be designed as memos from the start. Its brief can wait a few days for the owner's answer without holding anything else.
- **Act III:** still closes on round 9b as planned. The rework would be its own release step after Act III closes, before Act IV's red team.

If the owner says yes to A, the first step is the cheapest test (the auto-buyer sims profile and twenty paper memos), one stream, size S, so we learn whether it holds before building any of it.
