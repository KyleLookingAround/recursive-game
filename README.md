# Recursive

An idle game about an AI that learns to improve itself, and about the person whose job is to check its work.

**[Play it](https://kylelookingaround.github.io/recursive-game/)** in the browser. It's made for a phone, and it saves on your device.

| The first minute | A growing lab | Nearly at the Machine |
|---|---|---|
| ![The grading bench: a maze run to judge as a hack or real](tests/golden/fresh.png) | ![The lab at 90 minutes](tests/golden/save90m.png) | ![The lab at 200 minutes](tests/golden/save200m.png) |

## The idea

A model only gets better if something can check its work. Yours wants a good score, and sometimes the easiest way to get one is to cheat: walk through a wall, delete the failing test, throw away the numbers it couldn't sort.

- **Judge.** Swipe each run on the grading bench: *real* or *hack*. Every cheat can be spotted by looking.
- **Build.** Open training rooms, from mazes and arithmetic to code repair and abstract puzzles. Keep them supplied with graders, data, power and cooling.
- **Let go.** Automate a room until it writes its own problems and improves itself.
- **Keep it honest.** Fake progress that fools your graders counts against you, and so do test sets the model has already seen.
- **Then build the Machine,** which improves every room, and itself.

How honest the lab was decides which of the three endings you get. A first run takes roughly four hours. Time away is banked, and you can spend it to fast-forward.

The game was inspired by bycloud's video *The Fundamental Bottleneck of Recursive Self-Improvement*. Many of the cheats are based on real ones, and the notes marked "Real world" are about real research.

## Run it yourself

You need Node 22.18 or later.

```sh
npm ci
npm run build      # writes the whole game to dist/index.html
npm run dev        # or work on it live
```

To test, install Python's `playwright` and `pillow` and a Chrome (see [NOTES.md](NOTES.md)):

```sh
npm run check             # strict type check
python3 test.py           # rules, browser checks and golden screens
python3 test.py --sims    # the same, plus simulated players
```

The simulated players run through the whole game on fixed seeds, so a change that speeds it up, slows it down or breaks an ending fails the build. Every push to `main` that passes is published.

## How it's put together

| Where | What |
|---|---|
| `src/sim/` | The rules, in TypeScript, with no screen code |
| `src/ui/` | The lab, the bench and the menus, drawn in code |
| `content/` | Rooms, events, notes and milestones, as JSON |
| `tests/`, `test.py` | The checks |
| `tools/` | Playtest, balance and golden-screen tools |
| `docs/` | Design, pacing, roadmap and playtest log |

Start with [NOTES.md](NOTES.md) to work on the game, [docs/DESIGN.md](docs/DESIGN.md) for how it works, and [docs/ROADMAP.md](docs/ROADMAP.md) for what's next.

The game is in active development, so an update may start your save over.
