# Working on Recursive

- Read `NOTES.md` first, starting with **"Start here (next session)"**. If the user just says "go", continue the playtest-and-improve loop described there, starting with the Round 4 plan.
- Never edit `index.html` by hand; it's built. Edit `logic.js` (rules), `ui.html` (screen), `parts/*.js` and `tasks_new.js`, then run `python3 build.py`.
- After any change, run `python3 test.py`. After any balance change, run `node sim.js` and compare with the table in NOTES.md.
- Play the game yourself with `tools/playtest/` and look at screenshots before you call a round done.
- Keep the layout from jumping or resizing when the player acts. Design for a phone (390×844, touch). Keep the look of the video: dark background, orange accent, JetBrains Mono plus Inter.
- Report progress to the user briefly, with a visual diagram.
- Add what you learn to the playtest log and backlog in NOTES.md, and commit on a branch; merge to `main` when green.
