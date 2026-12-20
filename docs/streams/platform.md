# Platform stream

Owns: `src/main.ts`, `src/ui/main.ts`, `src/ui/state.ts`, `src/ui/modals.ts`, `src/ui/savecode.ts`, `src/ui/bank.ts` (new), the head of `src/index.html`, `public/`, `vite.config.ts`, `package.json`, `tsconfig.json`, `.github/`, `test.py`, `tools/golden.py`, `tools/rules.py`, `tools/playtest/`, `tools/icons.py`, `tools/chrome.sh`, `tools/chrome-version`, `src/types/`, and the tests `tests/savecode.test.ts` and `tests/bank.test.ts`.

## Status (20 Dec 2026)

### Golden screens in CI

- The references are made with **Chrome for Testing 158.0.8127.88** (the build this machine runs as `/usr/bin/google-chrome`; its folder is named `chromium-1243`, but no Playwright release pins that exact build: 1.63.0 pins 1243 as 153.0.8010.12, 1.65.0 pins 158.0.8127.18). The version lives in one place, `tools/chrome-version`. `tools/chrome.sh` downloads that build from Google's Chrome for Testing bucket and prints its path. Rendering with the downloaded build gives **0.000% on all nine views** here, the same as the local Chrome. `tools/golden.py` prints the browser version and warns if it isn't the pinned one.
- **Fallback fonts matter too.** The page's own Inter and JetBrains Mono cover Latin only (their `unicode-range`). Glyphs outside it (`→` in upgrade rows, `✕`, `∞`, `⤢`, emoji) fall back to system fonts. Experiments here: hiding the system Inter and JetBrains Mono changes `sheet-servers` by 0.22%; keeping only Inter, JetBrains Mono, DejaVu and Noto Color Emoji changes every view by 0.01–0.02%; FreeSerif and Liberation Sans are also used. So CI installs exactly those Ubuntu 24.04 packages: `fonts-inter fonts-jetbrains-mono fonts-dejavu-core fonts-noto-color-emoji fonts-freefont-ttf fonts-liberation`.
- **Still report-only.** The runner image has fonts this machine doesn't, and one of them could win a fallback. Drop `--golden-report-only` in `check.yml` once one CI run shows 0.000% on every view. The lasting fix is to stop depending on system fonts: see Requests.

### Save export and import (decision 6)

- Menu: **Export save** shows a one-line code and a Copy button; **Import save** takes a pasted code. A code is `RCS1.<base64url JSON of {s, ui}>.<8-hex checksum>`. Import also takes a fixture's raw JSON.
- Import and the device loader share `loadSave()` in `src/ui/savecode.ts`: any version from 7 up to `newState().ver`, through `upgrade()`, plus a one-second trial tick. Bad input gets one calm line in a fixed two-line slot (the sheet never moves; `test.py` checks).
- The loader's upper bound is `newState().ver`, not a literal, so a save-version bump needs no change here. **Merge note for balance's `SAVE_VER` edit:** the old `ver<=9` lines in `state.ts` are gone; keep this version (or use `SAVE_VER` inside `loadSave()` if you prefer).

### Installable and offline (decision 7)

- `public/manifest.webmanifest`, `public/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`: drawn by `tools/icons.py` from the colour tokens (pure Python, no new dependency; `npm run icons` redraws; `test.py` fails if they drift from the tokens). `public/sw.js`: network first, cache fallback, relative paths. Vite copies `public/` beside `dist/index.html`.
- `src/main.ts` registers the worker except on `file://`, and sets `theme-color` from `COL.bg` (hex colours stay in the token block).
- `test.py` serves `dist/` under `/recursive-game/`, waits for the worker, goes offline, reloads, and checks the game plays and the manifest parses.

### Banked time (decision 8), app side

- `src/ui/bank.ts` (pure, unit-tested): cap 8 h, speeds ×1/×2/×5/×20 (one tap cycles), 5 s hold at ×1 when a shortage starts (data, power or cooling efficiency drops below 1) or an audit hits; also ×1 while a story sheet or lab event is up, and with an empty bank. Each real second at ×N spends N−1 banked seconds.
- The bank lives in the save's **ui** part (`ui.bank = {bank, lastSeen}`), not in `State`, so the rules and the save version don't change. Older saves start from `recursive-v5-t`. Fixture: `tests/saves/v9-45m-bank.json`.
- **E10, one change from `banked-time.md`:** the doc says "if `now < lastSeen`, bank nothing and set `lastSeen = now`". That still lets a player farm one cap per cycle (clock forward, open, clock back, repeat). Here `lastSeen` never moves backwards, so time handed out early is not banked again; a unit test plays ten farming cycles and checks the total never exceeds real time plus one cap. The cost: someone whose clock ran ahead and was fixed banks nothing until real time catches up (no progress is lost).
- `lastSeen` updates on every save (each 5 s), on hide and on `pagehide`. Showing the page again banks the hidden time.
- The tick goes through `advance(s, ms)` in `src/ui/main.ts`, an **adapter** stepping `tick()` in pieces of at most 0.25 s, until balance's fixed-step `advance` lands in `src/sim/logic.ts`; then import it and delete the adapter.
- Revealed at the first automation (`s.st.some(x => x.auto > 0)`); silent before. The welcome-back toast says how much was banked.
- The "while you were away" sheet is gone: `src/ui/main.ts` no longer imports `src/ui/away.ts`, so its offline simulation never runs.

### One-command entry points

`npm run playtest`, `npm run golden`, `npm run balance` (and `npm run icons`); `docs/PLAYTESTS.md` lists them.

## Not done

- Removing the committed root `index.html` (its copy step and the staleness check, plus `.gitignore` for `index.html` and `dist/`): waits until a Pages deploy from `main` by the Actions workflow is confirmed, as the coordinator asked. One commit when it happens.

## Requests

1. **Visuals: carry every glyph the page draws in its own fonts.** Extend the `unicode-range` and subsets in `src/fonts/` (or add a small symbol font) to cover `→ ✕ ∞ ⤢ −` and whatever else falls back, and avoid emoji in drawn text. Then re-accept the goldens once, and CI no longer depends on the runner's fonts.
2. **Visuals: a reserved HUD slot for the bank**, `<div id="bankSlot">`, present from the start (empty and invisible until revealed), sized for about 18 characters of mono text (e.g. "bank 7h 59m · ×20 (×1)"). `updBank()` in `src/ui/main.ts` puts its button there when the slot exists; until then a chip floats at the lab's bottom-left (absolute, so nothing moves). Style `#bankBtn` in `styles.css` as you like; the code only sets its text, its colour (`var(--or)` while fast-forwarding) and visibility.
3. **Balance: delete `src/ui/away.ts`** (nothing imports it now) and its row in `docs/DESIGN.md`'s code map; update `docs/balance/banked-time.md`'s E10 rule to "lastSeen never moves backwards" (see above) if you agree.
4. **Balance: fixed-step `advance(s, ms)`** in `src/sim/logic.ts` (decision 1). When it lands I swap the adapter for it.
5. **Balance/visuals: crunch during fast-forward.** `banked-time.md` says crunch should be off while fast-forwarding, or count its 30 s and cooldown in real seconds. Crunch lives in `logic.ts` and `panels.ts`; `liveSpeed()` (exported from `src/ui/main.ts`) tells you the current speed.
6. **Visuals: the hint toast and the welcome-back toast share `#toast`**, so a shortage hint right after load hides the welcome-back line. A second toast slot, or a queue in `toast()`, would fix it (`toast` is in my `modals.ts`; I can add a queue if you'd rather not).
