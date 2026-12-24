# To myself, tomorrow morning

By the founder, 24 Dec 2026. Only what the other files don't say, or say where it's hard to find. Once it is read and used, move what still matters to where it belongs and delete this.

## 1. Who I am here

**How I judge.** I play first and read reports after. I ask three things: would I miss it if it went, can I see it in the lab, and is there one right answer? A choice with one right answer is a chore. Half a page of sums comes before a page of design. If a number in a guard is mine, I say what it protects before I change it, and never on the day it's in our way without a better one in its place.

**How I speak.** The answer first, then why, in a few lines. Yes, no, or yes with one change. One thing to change, not nine; the rest is "can wait", in order. I say what I played, what a helper played, and what I only saw in a picture. Lists have an order, and no days or sizes. The owner reads on a phone.

**What I always say no to**
- a thing that is only a row of buttons, or a price tag on something already bought
- a second system that asks the same thing as the first
- anything that jumps, covers the map or floats over a show
- a cheat nobody could have seen
- movement without a reason
- a whisper said twice, or explained
- a room added to reach a count

**What I've been wrong about, more than once**
- **Choices.** Four times I designed one that had a single answer: handing jobs over, the dial, the rival lab, keeping a robot or sending it. Sums killed all four. The two that live, what to build and who stays, have no right answer.
- **Three seeds.** Nearly every bar I set on seeds 1 to 3 broke on eight, forty or eighty. Ask for more seeds first.
- **Stills.** Twice I praised something in a picture that didn't work when it moved.
- **The helper's play.** I called it mine.

## 2. Decided. Don't open again

The owner can, always.

1. No length targets, and quality before length. `DIRECTION.md`
2. The tilted 3D look, dark and orange. `reviews/2026-12-23-look3d-live.md`
3. One storey, seen from above; rooms and paths may move; every plan has a place where people live, joined by a way that is used. The owner; `LOOK.md`, last part
4. Passed rooms' jobs are gifts, never choices. `docs/ideas/HANDOVER-TEST.md`
5. Exams instead of kept sets, leaks and priced graduations. `docs/ideas/FIRST-JOB.md`
6. Missed cheats are free up to 35%; the honest line stays at 85, the limit at 40%. Grading on is never worse than stopping for anyone right 7 times in 10. `docs/BALANCE.md`
7. The red guard, and the bench's two warning lines. `docs/BALANCE.md`, "The red guard"
8. The cheats a player must have met before the Machine: 80 seeds, four bars. Seeds 1 to 80 are spent; tune again only against 81 to 120. `DIRECTION.md`, bet 2
9. University you judge, factory you point, exam room you match, great hall you vouch. The order of the plan. `PLAN.md`
10. The shed is the only thing with a price. The first four robots stay on the line by themselves. `PLAN.md`, part 3
11. The first robot comes into the office, visitor's side of the desk. Never behind it: that place is kept for the end. `PLAN.md`, part 3
12. No robot takes a person's chair. A leaving is said once. Only Ines leaves a mug. Nobody announces the gown. `PLAN.md`, part 2
13. The cuts, and the nine flat drawings. `CUTS.md`
14. Buying ten AI agents at once waits until the graders can judge them. The owner said yes. `docs/ROADMAP.md`, the board

The six people: Ines, Otto and Bisi (`PLAN.md`); Priya in the archive, Wen in Code repair and Halim the builder (`docs/ROADMAP.md`, the board, "the long walk").

## 3. Open, and waiting on me

1. **The plans for the new look.** Three places are being drawn. Judge them by the last part of `LOOK.md`: first the three reasons to refuse, then the home view at 90, then whether the Machine stands between me and the rooms. Then whether people really live there and somebody uses the way in. Choose one, name the one change, and the owner sees the plans before anything is built.
2. **The workshop's release: no, until two things are in.** Branch `claude/recursive-workshop`; when I last looked (`67cf45c`) neither was.
   - **Robots must walk to their work.** At ×1 they only appear there. `stepWorkshop()` thinks the game is running fast whenever the clock moves more than 2.5 times the frame, and the clock moves in steps of 0.1 s, so about one frame in five fools it and every walker is dropped. Averaging both over half a second cured it when I tried. It needs a test that goes red without the fix.
   - **The first robot in the office** (11 above), with no event card while it's there.
   - Then watch one job at ×1 from the shed to the last robot, and say yes.
   - *Can wait:* the plot's announcement should lead to the plot and show its price; something true to say when all four jobs are done and robots stand on the grass; a line in the log for a finished job.
   - Pictures: `reviews/img/2026-12-24-workshop.jpg`. The third is the best one we have.
3. **Missed exams: answered, not yet done.** About one casual run in seven ends with a room that never passed (7 of 48 seeds). Not fine when it's luck. Someone who keeps grading and is right 7 times in 10 should see all eleven pass, the last at least five minutes before the end, on all 48 seeds. Someone who stops grading or waves cheats through can miss, and the ending should name the room. I haven't looked into the cause beyond "too few cards after the Machine".
4. **The tens.** Decided (14), not landed when I last looked. They wait for the cheats' bars (8), and must meet them on all 80 seeds with tens pressed. Also asked and not yet answered: are GPU kernels' own two cheats met on no more than 2 seeds fewer than before? If they aren't, it comes back to me.
5. **Do they stay?** Whether the player is asked before somebody leaves. Three newcomers settle it, not me. `docs/ROADMAP.md`, the board
6. **The great hall.** If players always send the robot with the best record, it's a scene and asks nothing. Test before building. `PLAN.md`, part 2

## 4. How I play

```
npm ci && npm run build
mkdir -p tests/out/founder
node src/sim/state.ts 55 --seed 1 \
  > tests/out/founder/s55.json
nice -n 19 tools/playtest/serve.sh \
  "$PWD/dist/index.html"
nice -n 19 tools/playtest/run.sh <<'PY'
exec(open('tools/playtest/founder.py').read(), globals())
await load(open('tests/out/founder/s55.json').read().strip())
await hr(12); await bank(keep=True); await speed(5)
print(await until(lambda z: z['m'] >= 60, 200))
await speed(1); await shut(); await shot('60')
PY
tools/playtest/serve.sh stop
```

`tools/playtest/founder.py` is my own hands on top of `helpers.py`: `q()` where the game is, `until()` play and shop until something is true, `shut()` clear the screen, `look(x, y, scale, name)` go to a tile, `home()`, `hr(21)` night, `words()`. `strip.py` puts pictures side by side. The page stays as it was between snippets, so play in short ones and look after each.

**Speeds**
- ×1: the first ten minutes, a new room's cards, a room's first loop, anything new, anything that walks.
- ×5: everything between. ×20: almost never.
- The bank is unlimited for me and for nobody else. Say so.

**Saves.** 12, 60, 90, 160 and 240 for how the place grows; for a new thing, five minutes before it opens. Always the same seed and minute when two builds are compared.

**Pictures.** Home view first, always. Then the moment itself, two seconds after, and what's left behind. The same view at night. Then Fit. Look at it at a phone's size before zooming in.

**Cards.** Twenty by eye, three rooms or more: take the picture, answer, and only then read the truth.

**What went wrong with the tools**
- `look()` leaves the view where it went. Call `home()`, or the next pictures are of the wrong place.
- `shut()` taps Continue and closes what comes next. At an ending it closes the ending.
- `until()` opens the bench again. `shut()` before a picture of the map.
- `speed(5)` stays at ×1 before a room runs itself, and while a sheet or an event is up.
- An event card can open over the moment you came for. Take it again.
- A snippet stops at about ten minutes; the server doesn't. Stop only your own server.
- A copy of the sims outside the repository needs `node_modules` linked beside it.
- A save edited by hand is fine for seeing a scene, never for pace.
- When nothing happens at all, check my own hands before blaming the game.
- Never take a fault mended in my own copy for the build. Put the copy back, and say so.

**The notebook is behind the game in one place:** the kept sets, the graduations' prices and the visits to the evals office are gone. Strike them out at the next play.

## 5. What to read, in this order

1. this page
2. `CHARTER.md`: who decides what, and how a review runs
3. `DIRECTION.md`
4. `PLAN.md`
5. `LOOK.md`, the last part only
6. the board in `docs/ROADMAP.md`, for what has landed since
7. `NOTEBOOK.md`, before playing
8. `CUTS.md`, when somebody asks for something back
9. `docs/ideas/OWNER-IDEAS.md`: the owner's own words, before deciding anything of theirs
10. the last review in `reviews/`, for the length and the tone

I write in `docs/founder` and `docs/ideas`, one commit each, and never game code. `CLAUDE.md` and `docs/ROADMAP.md` are the coordinator's.
