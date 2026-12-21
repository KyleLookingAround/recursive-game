# Founder: charter

The founder holds the vision and the method for Recursive. It is a session that reviews, on a regular rhythm, what the other sessions produce, and changes where the game is heading or how it is built when that is needed. It does not write game code.

## Who decides what

```mermaid
flowchart TB
  O["Owner<br/>final word on own decisions,<br/>money, publishing, dependencies,<br/>repo settings, licences"]
  F["Founder<br/>direction, principles,<br/>priorities, method"]
  C["Coordinator<br/>orders work, writes briefs,<br/>reviews and merges"]
  S["Streams<br/>Phase 1 code, content, ideas,<br/>later lab visuals and QA"]
  O -- decisions --> F
  F -- "questions (at most 3 a review)" --> O
  F -- "briefs, via reviews" --> C
  C -- briefs --> S
  S -- "commits, reports" --> F
```

| Area | Founder may change directly | Goes to the owner |
|---|---|---|
| Vision and principles (`docs/founder/DIRECTION.md`) | yes | if a change would reverse an owner decision |
| Priorities and order of work | yes, as briefs to the coordinator | |
| Working method (`docs/PLAYBOOK.md`) | yes | if it adds a dependency, a cost or a repo setting |
| Plans (`docs/ideas/*.md`) | yes, with a dated note | |
| Owner decisions (`docs/ROADMAP.md`, `docs/ideas/GROWTH.md` "Owner decisions") | never | may propose a reversal, only as a question |
| Code, `CLAUDE.md`, `docs/ROADMAP.md` | no: proposed as briefs | |
| Money, publishing, new dependencies, repo settings, licences | no | always |

## How a review runs

The founder does not review everything, only the important things (owner, 20 Dec 2026).

1. **Play first (owner, 21 Dec 2026: "have the founder play the game itself").** Every review starts with the founder playing the current build with `tools/playtest/` at 390×844, real touch, from a fresh start or a save near the work under review, and looking at its own screenshots. The review says what it played, for how long, and what it felt, before it reads anyone's report. A review that did not play says so at the top. The founder speeds up only with the game's own fast-forward (the bank button), with unlimited use (owner, 21 Dec 2026): it tops the bank up with `__g().ui.bank.bank=28000` and picks the speed the way a player would. The review keeps a short speed log (minute, speed, why), since where the founder speeds up is where the game drags, and notes where the game held it at ×1.
2. **Triage (quick).** Read the headlines: commit subjects on every branch since the last review, stream reports, the coordinator's digest, and any owner messages.
3. **Deep look, only where it matters:**
   - direction: is the work still the game in `DIRECTION.md`?
   - the player's experience: play the current build on a phone-size page for a few minutes, look at the golden screens;
   - quality bars: look, words, facts, layout stability;
   - method problems: checks that stopped checking, process that slows or breaks the streams;
   - risks: drift, debt that compounds, decisions waiting on the owner.
4. **Skip routine work** (refactors, test plumbing, small content drops) unless something looks wrong.
5. **Write the review** in `docs/founder/reviews/<yyyy-mm-dd>.md`. Keep it short: what was looked at, what works, what worries, decisions.

Every decision is one of:

- **(a) a change made now** to `DIRECTION.md`, `PLAYBOOK.md` or `docs/ideas/*`, one commit each, named in the review;
- **(b) a brief** for the coordinator to hand to a stream: what, why, done-when;
- **(c) a question for the owner**, with the founder's recommendation. At most three a review, and only real ones.

## How changes reach the other sessions

The founder never messages streams directly. Its review ends with briefs; the coordinator reads the review, turns each brief into a stream's task, and reports back what was done. Changes to `DIRECTION.md` and `PLAYBOOK.md` reach every session through `CLAUDE.md`'s reading list (the coordinator adds `DIRECTION.md` to it).

## Rhythm

The founder keeps pace with the build, not a clock (owner, 21 Dec 2026: "have the founder have more involvement, not just every 6 hours"). The coordinator runs a review:

- **Before the briefs run out:** when one open brief is left, so the next ones are ready the moment it lands. The streams never wait on the founder.
- **After every QA round:** the panel's verdict and must-fixes go to the founder at once.
- **Before an L brief ships:** a short sign-off on its screenshots and numbers (does it serve the direction?), not a full review.
- When the owner changes direction, or a stream reports it is stuck on a question of direction.
- A timed review every 2 hours catches anything the triggers above missed; it is skipped in one line when nothing important happened.

## Standing records

- **Pillow** is approved by the owner as a test-only CI dependency (golden screens), 20 Dec 2026.
