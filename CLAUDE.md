# Working on Recursive

An idle browser game about recursive self-improvement, phone first. It is a long-lived project, built for months or years: the repository is the memory, saves should load across releases (but see below), and every lesson leaves a guard (a check that fails the build).

- Read `NOTES.md` first, starting with **"Start here (next session)"**. If the user just says "go", continue the playtest-and-improve loop described there, starting with the Round 4 plan in `docs/ROADMAP.md`.
- Then read `docs/founder/DIRECTION.md`: where the founder is steering the game now.
- Then read `docs/PLAYBOOK.md` once per session: how the owner's games are built (seeded randomness, checks machines enforce, golden screens, balance baselines, working in parallel) and the phased plan for this repo. Its Phase 1 comes before, or as the first part of, the Round 4 plan.
- The game is built, not committed: `npm run build` writes `dist/` (git-ignored), and GitHub Pages builds and deploys it from `main`. Edit `src/` (strict TypeScript): `src/sim/` (rules, no DOM), `src/ui/` (screen), `src/styles.css` and `src/index.html`, then run `npm run build` (Vite writes `dist/index.html`, one self-contained page, plus `public/`). Content lives in `content/*.json`, typed by `src/data/types.ts`. `npm run check` is the strict type check.
- After any change, run `python3 test.py`. After any balance or content change, run `python3 test.py --sims`, which compares the sims with the current pacing in `docs/BALANCE.md`. There are no length targets: the game grows only as quality content is added, and a change that moves pacing on purpose updates that table in the same commit.
- Play the game yourself with `tools/playtest/` and look at screenshots before you call a round done.
- Keep the layout from jumping or resizing when the player acts. Design for a phone (390×844, touch). Keep the look of the video: dark background, orange accent, JetBrains Mono plus Inter.
- Report progress to the user briefly, with a visual diagram. They read on a phone: keep diagrams under 30 characters wide (vertical flows and short lines, no wide tables or side-by-side columns), or they wrap and become unreadable.
- Add what you learn to the playtest log (`docs/PLAYTESTS.md`) and the backlog (`docs/ROADMAP.md`), and commit on a branch; merge to `main` when green. Update a topic file in the same commit as the change it describes.
- Commits are authored `KyleLookingAround <KyleMck10@hotmail.com>`, one change each, with a short imperative message. Messages, comments and docs never mention Claude, Anthropic or AI tools, and carry no `Co-authored-by` or "Generated with" lines. `git config core.hooksPath .githooks` switches on the hook that checks this.
- Never skip, disable or loosen a test to get green: fix the cause.
- **For now (owner, 20 Dec 2026): breaking old saves is fine.** While the game is changing fast and only the owner plays it, a change may drop old saves instead of migrating them: bump the save version, refresh the fixtures, and make sure an old save starts a fresh game cleanly rather than crashing. The owner will say when saves must load forever again.

| Topic | File |
|---|---|
| Start here, the loop, set-up | `NOTES.md` |
| Pillars, economy, code map, gotchas, how to test, architecture | `docs/DESIGN.md` |
| Current pacing (seeds 1 to 3, ±10%) | `docs/BALANCE.md` |
| Owner's decisions, Round 4 plan, backlog, tooling plans, TypeScript notes | `docs/ROADMAP.md` |
| Playtest tools and log | `docs/PLAYTESTS.md` |
| The look: direction, palette, light, materials, room sizes | `docs/ART.md` |
| Working method and phased plan | `docs/PLAYBOOK.md` |
| The founder's direction | `docs/founder/DIRECTION.md` |
