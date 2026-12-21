# Direction

Held by the founder (`CHARTER.md`). Every session reads this once. When two good things conflict, the principles below decide.

## Vision

Recursive is a calm, dark, orange-lit lab on your phone where you train a model that would rather cheat than learn, and the one job it cannot do for itself is the one you do: checking. You grade by hand, hire people, build rooms, watch the lab teach itself, and finally build the Machine that improves everything, itself included. Then the game keeps going, layer after layer, for as long as there is good content to fill it. Every number is shown in the lab, by people walking somewhere for a reason. Underneath it all, never said out loud, a whisper: the lab is slowly writing itself out of its own record, and the last hand in it is yours.

## Principles (in order: earlier wins)

1. **Quality before length.** The game grows only when the new part is as good as the old. A shorter game that feels finished beats a longer one with a weak hour. No length targets (owner).
2. **The first hour is the game's front door.** Most players never see hour 5. Polish there pays most; a flaw there blocks everything behind it.
3. **The lab is the game.** A mechanic that only exists as a sheet of buttons is not done. Each one shows in the lab: a room, a screen, people moving, a light. If it cannot be shown, question whether it belongs. **Motion needs a reason (owner):** the owner loves seeing things move on screen, but only when the movement means something, like people walking to a room because a run finished. Every animation answers "why is this moving?" from the game's state: a truck brings the GPUs you bought, cars arrive with the staff you hired, rain falls when the water gauge says so. Decorative motion with no cause is cut.
4. **Reveal slowly; never jump.** One new thing at a time, in a slot that was already there. The layout never moves when the player acts.
5. **The cheat must be seeable.** Every bench item is fair at 390×844 in one look. Difficulty comes from smaller tells, never from hidden ones.
6. **The whisper stays a whisper.** If a line or detail could be loud, cut it. Silence is cheaper than a misstep, and a whisper spent cannot be unspent (`docs/ideas/WHISPER.md`).
7. **True when real, invented when not.** Real facts carry a source and say only what it says. Anything that would be a real law, person or company in a mechanic is fictional instead.
8. **Small, green, shipped.** Every green merge ships. Plans are horizons, not contracts: build the next small playable step, look at it, then plan the next.

## What Recursive is not

- Not a spreadsheet: no screen of numbers the lab does not also show.
- Not a horror or "glitch" game, and not a lecture about AI. The tone is dry, calm and curious.
- Not a game that punishes time away. Banked time, never lost progress.
- Not monetised, not online, not a live model in the game.
- Not finished. It is built to keep growing, so nothing is built that would have to be torn down to add the next layer.

## Current bets, in priority order

The TypeScript and Vite port landed at parity on 20 Dec 2026. Round 5 closed on 21 Dec 2026 (review `2026-12-21-0611`).

1. **Keep the first hour excellent.** Round 4, round 5 and the 0 to 20 minute pass hold and are guarded. Next is a panel pass on minutes 20 to 60. The playtester panel is the gate (the owner won't do phone checks).
2. **Grow the first run with rooms, before any reset or depth.** The run is about 4 hours with 8 training rooms; R1 in `docs/ideas/GROWTH.md` asks for 12. Rooms become data first (while saves may still break), then Code repair, then Abstraction, each with every cheat screenshotted and judged. The rest of Act III (Drawing, Protein folding, the evals division, the second building) is planned only after those two are played.
3. **Every buy earns its place.** No purchase that changes nothing (`tools/balance/ban.ts`, "DEAD"). The break room and desks are worth buying, or they go.
4. **Your checking counts** (held): at 90 minutes and at the ending, care beats blind passing and crunch, and the lab shows the cost (tired researchers, the record). New rooms keep it true.
5. **The lab shows the economy** (held): every new room, mechanic and resource arrives drawn, with motion that has a cause.
6. **The whisper's instruments**: a readable notes log, reserved slots, the scheduler. Few lines, placed well.
7. **Horizon, in `GROWTH.md` order:** the first reset (universes, R4) and the depth layer (R5) wait until the first run is long and good enough to replay; content for "keep going" waits with them. The Mazes sub-lab as a nested lab (V6) waits for the depth plan, which it should share. Sound waits for the owner. Re-rank at each review.
