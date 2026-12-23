# Recursive: start here

An idle game about recursive self-improvement (RSI): train an AI in a lab until it can train itself. It runs in the browser, phone first. These notes are for whoever works on it next, a person or a session, possibly years from now. Read this page, then the topic file your task needs.

| File | What's in it |
|---|---|
| `docs/DESIGN.md` | Design pillars, economy map, where things are, code map, gotchas, how to test, architecture decisions |
| `docs/BALANCE.md` | Current pacing on seeds 1 to 3 (no length targets: a guard against accidental change), the tolerance, the sim profiles |
| `docs/ROADMAP.md` | Working with the owner, the owner's decisions, the Round 4 plan, the backlog, tooling still to build, notes for the TypeScript switch, how to split work across sessions |
| `docs/PLAYTESTS.md` | The playtest tools and the log of every round |
| `docs/PLAYBOOK.md` | How the owner's games are built, and the phased plan for this repo |

## Start here (next session)

**First read "The board" at the top of `docs/ROADMAP.md`:** what is being built now, what is next and what waits. The way of working is "The workflow" in `docs/PLAYBOOK.md`; the founder and the coordinator decide direction together (owner, 22 Dec 2026, `docs/founder/CHARTER.md`). Where the older text below differs, those win.

**The game is drawn in the 3D look** (default since 23 Dec 2026; `docs/ART.md`, "The 3D look: the standard"). `?flat` shows the old flat look for one release; the golden screens and the screen checks run in the 3D look, and one check keeps `?flat` loading. What is still flat in both looks is listed in `docs/ART.md`.

The owner's instruction to the next session is "go". That means **continue the playtest-and-improve loop**:

1. **Set up** (once): `pip install playwright pillow && python3 -m playwright install chromium` (skip the browser if Chrome is at `/usr/bin/google-chrome`, or set `CHROME=/path/to/chrome`). Node 22.18 or later is needed: it runs the TypeScript sim (`src/sim/`) and the Node tests directly. Run `npm ci` once. Switch on the commit-message hook with `git config core.hooksPath .githooks`: `.githooks/commit-msg` rejects messages that mention AI tools or carry `Co-authored-by` or "Generated with" lines.
2. **Baseline:** run `python3 test.py --sims`. It runs the rules check, the Node tests (fixture saves, content types), the strict type check, the Vite build, the balance sims on seeds 1 to 3 (against the current pacing in `docs/BALANCE.md`), the smoke tests and the golden screens. Everything should pass.
3. **Play a round.** Use `tools/playtest/` (see `docs/PLAYTESTS.md`) to play a fresh game for 5 to 10 minutes and a couple of saved states (`node src/sim/state.ts <minutes>`). Look at the screenshots yourself: judge how it looks and feels as well as whether it works.
4. **Write findings** under a new "Round N" heading in `docs/PLAYTESTS.md`, then pick the most valuable fixes and improvements. Prefer the owner's backlog priorities in `docs/ROADMAP.md`.
5. **Build, test, sim, commit.** Make small commits with clear messages on a branch, then merge to `main` when a round is green. Update `docs/BALANCE.md` if numbers move, and accept golden screens (`python3 tools/golden.py --accept`) only for intended changes, after looking at them.
6. **Report each round to the owner** with a short plain-language summary and a **visual progress diagram** (they like diagrams). Then start the next round.

The next round is the Round 4 plan in `docs/ROADMAP.md`. Phase 1 of `docs/PLAYBOOK.md` comes first: its guards (seeded randomness, rules check, balance file, golden screens, CI, notes split, commit hook) are in; the TypeScript and Vite switch is next.
