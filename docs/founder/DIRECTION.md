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

The TypeScript and Vite port landed at parity on 20 Dec 2026.

1. **Make the first hour excellent**: Round 4's ten fixes and the opening pass (slower reveals, the data drought, no clipped text, no jumps, tap targets, readable notes, the next-goal line). The playtester panel is the gate (the owner won't do milestone phone checks).
2. **Your checking counts**: the ending counts your calls, catches pay more than passes, then the swipe bench. Until a careful player beats a blind one, the game's core promise is false (`docs/balance/exploits.md`, E1 and E2).
3. **The lab shows the economy**: traffic between rooms and things outside, in `docs/ideas/MAP.md`'s order, first-hour things first, each with a cause, under a frame-time check.
4. **Content as data**, then the first two rooms (Code repair, Abstraction) as the model drop: every cheat screenshotted and judged.
5. **Banked time and save export**, so a daily check-in is a good way to play and a save survives a cleared browser.
6. **The whisper's instruments**: a readable notes log, reserved slots, the scheduler. Few lines, placed well.
7. Everything after (acts IV and V, eras, universes, depth, sound) is horizon. Re-rank it at each review from what the game teaches us.
