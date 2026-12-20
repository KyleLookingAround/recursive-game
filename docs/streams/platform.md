# Platform stream

Owns: `src/main.ts`, `src/ui/main.ts`, `src/ui/state.ts`, `src/ui/modals.ts`, the head of `src/index.html`, `public/`, `vite.config.ts`, `package.json`, `tsconfig.json`, `.github/`, `test.py`, `tools/golden.py`, `tools/rules.py`, `tools/playtest/`, `src/types/`.

## Status (20 Dec 2026)

### Golden screens in CI

- The references are made with **Chrome for Testing 158.0.8127.88** (the build this machine runs as `/usr/bin/google-chrome`; its folder is named `chromium-1243`, but no Playwright release pins that exact build: 1.63.0 pins 1243 as 153.0.8010.12, 1.65.0 pins 158.0.8127.18). The version lives in one place, `tools/chrome-version`. `tools/chrome.sh` downloads that build from Google's Chrome for Testing bucket and prints its path. Rendering with the downloaded build gives **0.000% on all nine views** here, the same as the local Chrome. `tools/golden.py` prints the browser version and warns if it isn't the pinned one.
- **Fallback fonts matter too.** The page's own Inter and JetBrains Mono cover Latin only (their `unicode-range`). Glyphs outside it (`→` in upgrade rows, `✕`, `∞`, `⤢`, emoji) fall back to system fonts. Experiments here: hiding the system Inter and JetBrains Mono changes `sheet-servers` by 0.22%; keeping only Inter, JetBrains Mono, DejaVu and Noto Color Emoji changes every view by 0.01–0.02%; FreeSerif and Liberation Sans are also used. So CI installs exactly those Ubuntu 24.04 packages: `fonts-inter fonts-jetbrains-mono fonts-dejavu-core fonts-noto-color-emoji fonts-freefont-ttf fonts-liberation`.
- **Still report-only.** The runner image has fonts this machine doesn't, and one of them could win a fallback. Drop `--golden-report-only` in `check.yml` once one CI run shows 0.000% on every view. The lasting fix is to stop depending on system fonts: see Requests.

## Requests

1. **Visuals: carry every glyph the page draws in its own fonts.** Extend the `unicode-range` and subsets in `src/fonts/` (or add a small symbol font) to cover `→ ✕ ∞ ⤢ −` and whatever else falls back, and avoid emoji in drawn text. Then re-accept the goldens once, and CI no longer depends on the runner's fonts.
