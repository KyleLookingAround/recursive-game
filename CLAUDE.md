# Working on Recursive

- Read `NOTES.md` first, starting with **"Start here (next session)"**. If the user just says "go", continue the playtest-and-improve loop described there, starting with the Round 4 plan.
- Then read `docs/PLAYBOOK.md` once per session: how the owner's games are built (seeded randomness, checks machines enforce, golden screens, balance baselines, working in parallel) and the phased plan for this repo. Its Phase 1 comes before, or as the first part of, the Round 4 plan.
- Never edit `index.html` by hand; it's built. Edit `logic.js` (rules), `ui.html` (screen), `parts/*.js` and `tasks_new.js`, then run `python3 build.py`.
- After any change, run `python3 test.py`. After any balance change, run `python3 test.py --sims`, which compares the sims with `docs/BALANCE.md`.
- Play the game yourself with `tools/playtest/` and look at screenshots before you call a round done.
- Keep the layout from jumping or resizing when the player acts. Design for a phone (390×844, touch). Keep the look of the video: dark background, orange accent, JetBrains Mono plus Inter.
- Report progress to the user briefly, with a visual diagram.
- Add what you learn to the playtest log and backlog in NOTES.md, and commit on a branch; merge to `main` when green.
- Commits are authored `KyleLookingAround <KyleMck10@hotmail.com>`, one change each, with a short imperative message. Messages, comments and docs never mention Claude, Anthropic or AI tools, and carry no `Co-authored-by` or "Generated with" lines.
