# Recursive

An idle game about recursive self-improvement. You run an AI lab: train a model across many kinds of tasks, catch it cheating, and automate each training room until it improves itself. Then build the Machine, which does everything, including improving itself.

It was inspired by bycloud's video *The Fundamental Bottleneck of Recursive Self-Improvement*. The core idea is that a model only gets better if something can check its work. Fake progress that fools the graders is the enemy.

- **Play:** open `index.html` in a browser. It's designed for a phone screen.
- **Build:** `npm ci`, then `npm run build` (Vite; writes one self-contained page to `dist/index.html` and the root `index.html`)
- **Test:** `python3 test.py` (add `--sims` for the balance sims)
- **Dev notes:** start at [NOTES.md](NOTES.md); the topic files in [docs/](docs/) cover the design, balance targets, roadmap and playtest log.
