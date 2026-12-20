# Working on Recursive

- Read `NOTES.md` first. It has the architecture, economy, balance targets, playtest log and backlog.
- Never edit `index.html` by hand; it's built. Edit `logic.js` (rules), `ui.html` (screen), `parts/*.js` and `tasks_new.js`, then run `python3 build.py`.
- After any change, run `python3 test.py`. After any balance change, run `node sim.js` and compare with the table in NOTES.md.
- Keep the layout from jumping or resizing when the player acts. Keep the look of the video: dark background, orange accent, JetBrains Mono plus Inter.
- Add what you learn to the playtest log and backlog in NOTES.md.
