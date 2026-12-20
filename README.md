# Recursive

An idle game about recursive self-improvement. You run an AI lab: train a model across many kinds of tasks, catch it cheating, and automate each training room until it improves itself. Then build the Machine, which does everything, including improving itself.

It was inspired by bycloud's video *The Fundamental Bottleneck of Recursive Self-Improvement*. The core idea is that a model only gets better if something can check its work. Fake progress that fools the graders is the enemy.

- **Play:** open `index.html` in a browser. It's one self-contained file, designed for a phone screen.
- **Build:** `python3 build.py`
- **Test:** `python3 test.py` (add `--sims` for the balance sims)
- **Dev notes:** see [NOTES.md](NOTES.md) for architecture, the economy, balance targets, the playtest log and the backlog.
