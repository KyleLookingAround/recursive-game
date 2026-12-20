# Recursive: playtests

How to play the real build from a script, and what each round found. Add a "Round N" section for every round.

## Playtest tools

`tools/playtest/` keeps one phone-size page open so you can play across many steps:

```
npm run build                                     # builds dist/index.html (one self-contained page)
python3 tools/playtest/srv.py &                   # opens it with window.__test set, so __g() and the test functions exist
tools/playtest/run.sh <<'PY'
exec(open('tools/playtest/helpers.py').read(), globals())
await pg.get_by_text('Start', exact=True).click()
await play(60)            # grade for a minute at 85% accuracy
print(await shop())       # buy like a sensible player
print(await status())
await pg.screenshot(path='tests/out/shot.png')
PY
```

To play a saved state, open a new context with `add_init_script` that writes the save to `localStorage` (see `test.py`). Don't reload the page, or it saves over the injected save.

## Playtest log

### Round 1 (v5.1, played by hand plus with a scripted shopper)

Fixed in v5.2:
- The camera parked rooms under the bench. It now fits the area the bench leaves visible.
- The lab was a black void early on. The whole building shell and empty plots are now drawn.
- The empty Mazes room is now staffed by a starter researcher.
- The away sheet appeared after a 1-minute gap.
- You could buy agents with no compute.
- Nothing said what the bottleneck was. Shortage hints now fire at most every 2 min per kind.
- Level labels were hidden by desks.
- The bench showed a stale "Missed." and a cut-off subtitle. Sorting bars now have numbers.
- Building now has a moment (a scan-line reveal and a "built" pop).
- Sheets are shorter (72vh).
- A crash: archive drawing code had been pasted into `spotsOf`. The frame loop is now guarded.
- The v7 upgrade check looked for a missing field. It now checks the version.

### Round 2 (v5.3, mid and late game from saves)

Fixed in v5.3:
- Bought automated graders sat idle (71 bought, 7 running) because agents took all the compute. Graders now get compute first, and the button shows how many are running.
- New training rooms were stuck with one agent for hours, because compute was capped by 8×-cost server expansions. Added **Newer GPUs** (×2 compute per generation).
- The sim never saved up for the Machine. It now does, as a real player would.

### Round 3 (v5.4: research, environment, camera)

- Research: idle-game design writing (narrative wrapped around numbers, moving players from playing to planning, keeping velocity up, prestige only post-game) plus real AI material.
- Added real-world field notes to the lab notes, triggered at matching moments: the Tetris pause, the program that deleted a list to "sort" it, DeepMind's spec-gaming list, model collapse, data-centre energy and water.
- Added the model collapse mechanic, with anchor and drift readouts on the data archive sheet.
- Camera: pinch, scroll wheel, drag, and + / − / fit buttons. Taps still open rooms when zoomed in.
- Environment: floors per room type, an outside world (road, sign, entrance, swaying trees), delivery trucks for new hardware, a solar field that grows with generators, a robot vacuum in the corridors, coffee steam, whiteboards and plants. Night falls outside following the player's clock.
- Vendored the old tasks into `parts/tasks_core.js` and added `test.py`.
