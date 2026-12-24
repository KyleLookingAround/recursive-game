# How we build games

This is the working method from the owner's two larger games, Window Seat (a first-person train journey simulator) and The Commute (a transport tycoon). Both are built by several long-running sessions in parallel, with checks that machines enforce. `NOTES.md` says what Recursive is and what to do next. This file says how to work so that the game stays safe to change as it grows, and how to split the work across sessions when the owner asks.

Read it once at the start of a session. Then come back to "The plan for Recursive" when choosing work.

## The short version

1. **The repository is the memory.** Sessions forget and the repo does not. Keep a short core file and one file per topic. Update the topic file in the same commit as the change it describes.
2. **A rule a machine checks holds; a rule only written down drifts.** Every rule worth keeping becomes a check that fails the build.
3. **The same seed gives the same game.** Every random draw that can change the game comes from a seeded generator kept in the save. A bug, a balance run or a screenshot can then be repeated exactly.
4. **Look at it.** Screenshots at phone size, judged by eye, every time the look changes. Tests prove it works; only looking proves it is good.
5. **Measure balance, don't guess.** The sim on fixed seeds, against a table of targets, before and after any change to the numbers.
6. **Small steps, always green.** One change per commit. `main` is always playable. Never skip, disable or loosen a test to get green: fix the cause.
7. **Each lesson leaves a guard.** A bug that reached the player gets the check that would have caught it. A job done by hand three times becomes a tool.
8. **Ask the owner only what is theirs.** Money, licences, new dependencies, repo settings, publishing anywhere new, reversing something they decided. The founder and the coordinator decide the rest (`docs/founder/CHARTER.md`) and say what they picked.

## Principles in detail

### The repository as shared memory

- **`CLAUDE.md` is the short core** that every session reads. It covers what the game is, how to build and test, the rules every change keeps, and the owner's preferences. It ends with a table pointing to each topic file. Keep it under about 60 lines. Detail belongs in topic files, which a session reads only when its task needs them.
- **Topic files.** Window Seat has `docs/DESIGN.md` (how the game works), `ART.md` (the target look), `DATA.md`, `ROADMAP.md` (where it is going, and the owner's open questions) and `IDEAS.md`. Recursive's `NOTES.md` used to hold all of these in one file; it is now split into `docs/DESIGN.md`, `BALANCE.md`, `ROADMAP.md` and `PLAYTESTS.md`, with `NOTES.md` a short start page.
- **Decision records.** For a choice that would surprise someone later, add `docs/decisions/ADR-<yyyy-mm-dd>-<name>.md`: the context, the decision, the alternatives and why not. Examples are "seeded randomness", "stop committing the build" and "graders get compute first". Smaller decisions only need a line in the roadmap.
- **Keep them true.** A change to how something works updates its topic file in the same commit. A stale note misleads every later session that reads it.

### Layers

- Keep the rules pure. `logic.js` already has no DOM: keep it that way and make a check enforce it.
- The view (canvas, panels) reads the state and sends commands. It never changes the rules' numbers directly. Nothing drawn changes the game.
- Window Seat and The Commute both use four layers: sim (pure), data (plain JSON), app (clock, storage, preferences) and view. The build refuses to run if the sim imports the view or names the DOM.

### Seeded randomness

The game draws from `Math.random()` in `logic.js` (audits, self-improvement drift, `gauss`) and in `sim.js`, so the same save can play out differently. Window Seat uses mulberry32, with its state kept in the save:

```js
// logic.js
function freshSeed() { return (Math.random() * 0x100000000) >>> 0; } // the one Math.random in the rules
function rand(s) {                       // advances s.rng; returns [0, 1)
  let t = (s.rng = (s.rng + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
```

- `newState()` sets `rng: freshSeed()`. `upgrade()` adds it to old saves, with a `ver` bump.
- Every game-changing draw calls `rand(s)`: audits, drift, bench items, events and the sim's choices.
- Purely visual randomness (tree sway, steam, people's wobble) may keep `Math.random()` on a line ending `// cosmetic`. The rules check rejects any other use.
- `sim.js` and `state.js` take `--seed N`. Two runs with the same seed must print identical tables. That is a test.
- Pages under test take a seed too: `window.__seed = N` before load. Window Seat seeds every page this way, so a failure repeats.

### Checks that machines enforce

| Guard | What it stops | Recursive today |
|---|---|---|
| Rules check (`tools/rules.py`) | DOM names in `src/sim/` and `src/data/`; imports into them from outside; `Math.random()` outside `// cosmetic` lines; colours outside the token block in `src/ui/colours.ts`; CommonJS anywhere; a statement cut off by a `//` comment put in front of it | In, run first by `test.py` |
| Build | A type error or syntax error anywhere | `npm run check` (strict `tsc`) and `npm run build` (Vite), both run by `test.py` |
| Smoke test | A page that fails to load, freezes, or has a room sheet that won't open | `test.py` |
| Balance check | Pacing moving by accident | `test.py --sims` against `docs/BALANCE.md`, seeds 1 to 3 |
| Golden screens | The look drifting unnoticed | `tools/golden.py`; report-only in CI (fonts differ) |
| Fixture saves | An old save failing to load | `tests/saves.test.js` |
| CI | All of the above being forgotten | `.github/workflows/check.yml` |
| Text overflow | Labels clipped or cut off on a phone (seen: bench header, late-game gauges) | In: `tests/ui_check.py` (page text and canvas text) |
| Caught errors | A bug swallowed by a `try`/`catch` that nobody hears (Round 5: a tower screen threw every session, unnoticed) | Every browser check fails on a page error or a `console.error`. A `catch` around game code reports with `reportErr()`, never only a toast or nothing; a `catch` is silent only around a browser API that may be missing (vibrate, clipboard, storage) |

How browser checks stay reliable:

- **Count, don't time.** Assert that `s.t` advanced, that N sheets opened, that the state reached X. Don't assert that something happened within so many milliseconds. Machines differ, and timing checks fail at random.
- **Seed every page.**
- **One retry at most.** A check that needs more retries is broken, so fix it.
- Each check states what it covers. In Window Seat every check file ends its opening comment with a `Covers:` line listing the paths it covers. CI then runs only the checks a change can break. Recursive's whole suite runs in minutes, so it can run everything every time. Add `Covers:` lines anyway, as they double as documentation.

### Golden screens

- Pick 6 to 10 key views: a fresh game, the saves at 6, 12, 90 and 200 minutes, a room sheet open, night, a lab whose rooms have passed, and the ending. Render each at 390×844 with DPR 2, seeded, at a fixed clock.
- Keep the references in `tests/golden/`. A script compares each new render with its reference and writes a side-by-side HTML report, sorted by how much changed.
- An intended change is accepted with `--accept`, which makes the new render the reference, in the same commit as the change. An unintended change is a bug.
- Judge looks by eye, against the design pillars (the dark background, the orange accent and the fonts from the video), not only by pixel difference. Window Seat accepted a broken gorge once because the diff looked "expected". The fix was to compare against the real thing, not only against the last render.

### Balance

- `docs/BALANCE.md` holds the targets table (Machine and ending minutes per profile) and the tolerance, for example ±10%.
- CI runs the sims on seeds 1 to 3 and fails if a number leaves the tolerance.
- A change meant to leave the game as it is must leave the table identical on seeds 1 to 3, compared with `main`.
- A change that moves pacing on purpose updates the table in the same commit. If it moves beyond tolerance, ask the owner first.
- A purchase the sim never makes can hide a trap for players too. `docs/DESIGN.md` (Gotchas) already records that this happened twice: keep checking for it.

### Saves

- Saves stay on the device.
- Bump `ver` when the shape changes, put defaults in `newState()` and add a migration step in `upgrade()`. This is already the practice: keep it.
- Keep a small set of fixture saves (`tests/saves/v8-*.json`) and a test that loads each one through `upgrade()` without errors. A save from any released version must load.

### Commits and branches

- One change per commit. The subject is a short imperative in plain words, for example "Seed the audit and drift draws". Add a body when the reason isn't obvious.
- Commits are authored `KyleLookingAround <KyleMck10@hotmail.com>`. Messages, code comments and docs don't mention Claude, Anthropic or AI tools, and carry no `Co-authored-by` or "Generated with" lines. Window Seat enforces this with a `commit-msg` hook in `.githooks/`, switched on with `git config core.hooksPath .githooks`. Copy that hook here when setting up CI.
- Never commit build outputs. `dist/` and the old root `index.html` are git-ignored; GitHub Pages builds from `main` (done 20 Dec 2026).
- Before every push, run the fast checks (rules, build, `test.py`). After the push, report only once CI is green.

### Performance on a phone

- No allocations in the frame loop (no new arrays, objects or closures per frame). Reuse buffers.
- Text in the panels is refreshed on a timer (for example 4 times a second), not every frame.
- Keep a frame-time budget. A check plays 60 s on the late-game save and fails if the median frame time is over budget.
- Layout stability is a check, not only a wish. Record the bounding boxes of the HUD and the sheet headers before and after a tap, and fail on any change.

## Working in parallel (when the owner asks for it)

This is how Window Seat runs. Recursive needs only part of it: see the plan.

- **Owner:** decides, and answers open questions. Approves new dependencies, publishing, repo settings, spending and deletions.
- **Coordinator:** one long-running session. It keeps the order of work and carries the owner's preferences into each stream's brief. It keeps the board, lands green branches one at a time, and handles a red `main`. It also tells the owner only what matters. Its runbook lives in `docs/COORDINATOR.md`, so another session can take the job over.
- **Streams:** one session per area, each on branch `stream/<name>`. Each owns the paths listed for it in `docs/OWNERS.md` and never edits another stream's files. Each writes status, findings and suggestions in `docs/streams/<name>.md`, and reports with the CI verdict for its commit.
- **Review:** one stream plays and judges. It holds the golden screens and the playtest log, and rates the game against the pillars.
- **Ideas:** the only stream that edits the roadmap. It folds every stream's suggestions in.
- **Founder:** holds the direction and the method (`docs/founder/`). It reviews when a panel, a large piece or a question of direction calls for it, changes `docs/founder/DIRECTION.md`, this playbook and `docs/ideas/`, and sends everything else to the coordinator as briefs. It never edits code or owner decisions.
- **Flow:** a stream pushes its branch, and CI runs. If the branch is green and merges cleanly, the coordinator (or a Land workflow) merges it onto `main`, and CI runs again on `main`. If `main` goes red, the change that caused it is reverted at once and its stream fixes it on its branch.
- **Limits:** two workers changing the game at once, plus one that changes nothing in it ("The workflow", below). It was about four; six at once overloaded the machine and collided in the core files.
- **Worktrees live outside the main checkout.** A worktree nested inside another checkout picks up that checkout's `package.json` and `node_modules`. On 20 Dec 2026 the main checkout gained `"type": "module"` mid-port, and every nested worktree's Node tests broke with `require is not defined`. Create worktrees beside the repo (for example `../recursive-<stream>`), or run the checks from a clean copy (`git archive HEAD | tar -x -C <dir>`).
- **Branch from the current tip.** A stream starts from the coordinator's latest green branch, and rebases on it before asking to merge, so it never works against notes or guards that have since moved.
- **A rule the player can feel lands with its drawing.** A rules change that moves a number the player sees (a gauge, a price, a rate) reaches `main` together with what shows its cause in the lab, or switched off until then. A rule the player has to choose (a new button) may wait in the sim, unreachable, until its screen exists. Seen 21 Dec 2026: weather was merged changing the water supply, with no rain drawn.
- **Schema before content.** When content is written as data in parallel with code, agree the data shape first (a short typed file or schema both sides use), so neither side builds against a guess.
- **Shared files are the enemy.** One 79 KB `ui.html` edited by three streams means conflicts every day. Split files along ownership lines before going parallel.

## The workflow (founder and coordinator, 22 Dec 2026)

What two days of running taught, as rules.

1. **Two builders and one reader.** At most two workers change game code, and never in the same core file (`logic.ts`, `panels.ts`, `world.ts`). A third may run beside them only if it leaves the game alone: a panel, a measurement, unwired cards. The three areas are rules and balance; screen and bench; the map's drawing.
2. **One landing at a time.** Merge, CI, publish, look at the live page, then the next. Say "live" only after opening the page and seeing the new build.
3. **Finished work doesn't wait.** It lands next, or is put away on purpose with a line on the board saying why. (The look waited nine hours and drifted.)
4. **A brief goes on the board the moment it is written.** (J sat in a review for hours and nobody owned it.)
5. **Every number in a brief is measured on the current build** and says so: the commit, the command, the seeds. A number copied from a plan is an estimate and is called one. (Two briefs carried a wrong one.)
6. **Guards judge the result the player sees,** never a flag that says it is fine. (Flawless runs were marked as hacks while every check passed.)
7. **Two or three features, then a panel, then its must-fixes, then features again.** A full panel plays the whole game with three players. Between panels, a change to the first hour gets one player on that stretch.
8. **Every landing is a place to stop.** Usage can run out, so nothing half-done sits on the release branch, and the order of work puts what the player feels first.
9. **The owner's requests go to the front,** and are built as they asked. If measuring shows a snag, ship what they asked in its best form and tell them the snag.
10. **The owner hears:** what is live, what changed for the player, and a question only if it is theirs.

**The board** is the first section of `docs/ROADMAP.md`: Now, Next, Later, Waiting (and for what). Twelve lines at most, kept by the coordinator at every brief and every landing.

## The team (24 Dec 2026)

The owner: "you guys can also decide the layout of other sessions and agents you manage, like a hierarchy for building the game". So the founder and the coordinator shape the team, and may change this section without asking.

```
owner
  |
founder + coordinator
  |
  +- look      place, art, light
  +- features  one new system
  +- balance   pacing, cheats
  +- platform  speed, loading
```

| Lead | Owns | Hands over |
|---|---|---|
| Look | the plan of the place, `src/study`, `tools/art`, `docs/design` | plans, then pictures, then one area at a time |
| Features | the next system in `docs/founder/PLAN.md`, in `src/sim` and `src/ui` | a build the founder can play |
| Balance | `src/sim` numbers, `content`, sims, `docs/BALANCE.md` | before and after on many seeds |
| Platform | speed, memory, loading, offline, the checks | numbers against the live build |

- **A lead keeps the area for as long as it matters** and writes what it learns in the repository, so that it can be replaced.
- **A lead may take helpers of its own, two at most,** for work that stands alone. The lead reads their work and answers for it. Helpers take no helpers.
- **Leads talk to each other** about where their work meets, and tell the coordinator what they agreed. Two leads never edit one file at the same time: whoever owns it lands first.
- **One way in.** Leads push to their own branch. Only the coordinator merges and publishes. The founder plays every new system before players get it.
- **A session or a helper?** A session when the work lasts days, needs a machine to itself or the owner may want to talk to it. A helper for one task with an end.
- **One planning board for everybody** (the owner's private page; the coordinator has the link). Every idea goes there: a new system, a mechanic, a rebalance, a redesign. The owner answers yes, maybe or no and may change the order; the founder merges doubles and says what happens to each. What is being built is still written in `docs/founder/PLAN.md`.
- **Four leads at work at most, and an idle lead costs nothing.** Usage is shared and limited: on 24 Dec six ran at once and all stopped for the limit together. When it runs short, balance and features go first, new pictures last.

## The plan for Recursive

Each phase has a gate: start the next one only when the gate holds.

### Phase 1: guards and notes (one session, about a day)

Do this before, or as the first part of, the Round 4 plan in `docs/ROADMAP.md`. It makes every later round faster and safer.

1. **Seeded randomness:** `rand(s)` in `logic.js`, `rng` in the save (bump `ver`), and `--seed` for `sim.js` and `state.js`. Add a test that the same seed gives the same table.
2. **Rules check:** `tools/rules.py`, run by `test.py` first. It rejects DOM names in `logic.js`, `Math.random()` outside `// cosmetic` lines, and hex colours outside the token block in `ui.html`.
3. **Balance file:** move the targets to `docs/BALANCE.md`, with a tolerance. `test.py --sims` compares the sims against it and fails outside the tolerance.
4. **CI:** `.github/workflows/check.yml` runs the rules, the build, `test.py --sims` and the golden comparison on every push. Upload the screenshots and the golden report as artifacts.
5. **Golden screens**, as above.
6. **Split `NOTES.md`** into `docs/DESIGN.md` (pillars, economy map, code map, gotchas), `docs/BALANCE.md`, `docs/ROADMAP.md` (backlog, ideas, the next round's plan) and `docs/PLAYTESTS.md` (the log). Then shorten `CLAUDE.md` to the core plus a topic table.
7. Copy the `commit-msg` hook.

Gate: CI is green on `main`, and two runs of the sim with the same seed print identical tables.

### Phase 2: two or three streams

1. Split `ui.html` along ownership lines: `ui/rooms.js` (room drawing and people), `ui/world.js` (outside, camera), `ui/panels.js` (sheets, HUD), `ui/styles.css` and `ui/notes.js` (lab-note text). Replace `build.py`'s string patches with plain concatenation, which also removes a whole class of gotchas.
2. Take `index.html` out of git, and publish from CI: GitHub Pages, if the owner turns it on.
3. Write `docs/OWNERS.md` from the roles `docs/ROADMAP.md` already proposes:
   - balance and content: `logic.js`, `sim.js`, task generators, lab notes;
   - lab visuals: `ui/rooms.js`, `ui/world.js`;
   - review and QA: tests, golden screens, playtests.
4. Start the coordinator and two or three streams, each with a brief, a branch and a notes file. At first the coordinator merges green branches by hand. A Land workflow is only worth writing if merging becomes a daily chore.

Gate: a week with no conflict on a shared file and no red `main` lasting past one sweep.

### Phase 3: running on its own

1. The coordinator sweeps on a schedule and writes a short digest for the owner, with a diagram (the owner likes them).
2. The playable build is republished only from a green `main`.
3. An ideas round once a day.

### Left out on purpose

Window Seat has these because its check takes over an hour; Recursive's took minutes:

- check plans (running only the checks a change can break);
- an automatic revert bot;
- a data pipeline.

Add one only when its absence starts to hurt.

### Keeping CI fast without checking less (founder, 21 Dec 2026)

By 21 Dec CI took about 30 minutes (the sims alone about 11 locally), and every release waits for it. So shards and time budgets are now in:

- **Faster by parallel work, never by checking less.** Every push runs the whole suite. Split it into parallel jobs (checks and browser, sims, golden) and run independent sims at once; don't run the same sim twice where once proves the same thing. A sims subset may be used locally while iterating, never to merge. *In place (21 Dec): three jobs, every sim its own process, seed 1 twice instead of three times.*
- **The full set gates `main`.** No "subset on push, full set nightly": every green merge ships, so what ships must have passed everything. Pages deploys a `main` commit only after `check` is green on it. *In place (21 Dec): `pages.yml` runs on `check` completing on `main`.*
- **A time budget per job.** Each CI job has a `timeout-minutes` a little over its usual time, so a slow creep fails the build instead of going unnoticed. A job that outgrows its budget is split or sped up, never trimmed. *In place (21 Dec): browser 10, sims 8, golden 6 minutes; to be checked against the first real run.*
- **A speed-up leaves the results identical:** the same sim tables on seeds 1 to 3, the same goldens. *In place (21 Dec): the sims report and the goldens were identical before and after.*

## Owner's preferences from their other games

These hold in Window Seat and The Commute. Treat them as defaults here unless `docs/ROADMAP.md` or the owner says otherwise.

- Phone first: 390×844 portrait and landscape, touch. Then tablet and desktop.
- Text is concise and in UK English.
- Saves stay on the device.
- No new dependency without asking.
- The owner likes short, plain progress updates with a visual diagram.
- Show impacts in the world (the map, the lab) rather than as text events.
- Hide locked things rather than greying them out, unless seeing what is ahead is the point.

## Owner's decisions

Decided on 20 Dec 2026 (details in `docs/ROADMAP.md` under "Owner's decisions"):

- GitHub Pages is on. It moves to deploying from Actions once the Vite build exists; the owner switches the Source setting.
- Stop committing the built output once Pages deploys from Actions.
- Move to TypeScript (strict) with Vite, as the first job alongside Phase 1. It does not need to be a single file.
- One session for Phase 1, then two streams (balance and content, lab visuals), with the coordinator doing review at first.
- Architecture: fixed-step seeded sim, content as data, one door into the state, big numbers (`break_infinity.js`), cached Canvas 2D layers, save export and import, installable offline web app, **banked time instead of offline progress**, Node's test runner, no licence yet. See "Architecture decisions" in `docs/DESIGN.md`.
