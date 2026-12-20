# Round 4 art review

Build: `main` at `f60147d` (v5.4). Screens: fresh game (0 to 18 min, played by touch), saves at 90 and 200 min, and the `night` golden (the same 200-min save at 1 am). All at 390×844, DPR 2. Crops below are half size.

Pillars checked: dark `#101214`, orange `#ed731f`, JetBrains Mono plus Inter, lowercase mono labels, layout never jumps, phone first, the look of the RSI video.

## What holds

- **Palette.** Every colour comes from the `COL` token block (the rules check enforces it). Background, cards and lines are the right near-blacks; orange is the only accent on the HUD, track, plots and Build button. The extra hues are all semantic and muted: green and red for right and wrong, blue for water, teal for data. No drift found.
- **Type.** Inter for headings and body, JetBrains Mono for numbers, labels and notes. Labels are lowercase mono (`judged`, `compute`, `self-improve`, `your office`). Sheet headings are sentence-case Inter, which matches the video's title cards.
- **The lab.** At 200 min it looks like the video: a dark plan view, thin grey walls, orange wall screens, the Machine hall's orange spokes. This is the game's best screen.
- **Reserved slots.** The track row and the six gauges have space from the first frame, so nothing below them moves when they appear. Sheet headers did not move when buying (sheet box `10,233,370,600`, heading `27,269,336,26` and close button `319,252,44,40`, identical before, after one buy and after 12).
- **Bench box.** `#bench` stays at `10,505,370,329` through every mode change (one item, three items, the Machine audit).

## Drift found

Each item: **sure** (high, medium, low) and **quit** (yes, maybe, no).

### 1. HUD chips jump when Crunch changes text (sure: high, quit: no)

![Crunch pushes the fake chip and cuts the title](img/hud-crunch-jump.png)

Bounding boxes (x, y, w, h in CSS px):

| State | `#chipFake` | `#crunch` | HUD title |
|---|---|---|---|
| Crunch hidden (before 14 min) | x ≈ 318 | hidden | full |
| `Crunch` | 250, 52, 68, 22 | 324, 52, 55, 22 | full |
| `Crunching… 29s` / `Crunch in 108s` | 197, 52, 68, 22 | 271, 52, 108, 22 | `4 training ro…` |

The chip row is right-aligned and the Crunch label varies in length, so the fake chip moves 53 to 121 px and the title is truncated while crunching. Fix: a fixed-width Crunch chip (fits `Crunch in 150s`) reserved from the start, and a countdown in tabular figures.

### 2. Cut-off text (sure: high, quit: maybe for the audit bench)

![The "Real world:" line, cut off](img/realworld-cutoff.png)

- The notes line is one line, `nowrap`, with an ellipsis: every "Real world:" note loses its point ("…found models trained ov…"). Known. Two lines reserved, or a slow marquee, or a "more" affordance.
- **Machine-audit bench:** "Tap any verdict it got w…", subtitle "audit the Machine · earns …", rules line "Protein folding: no…". The core instruction of the late game is unreadable.
- `staff 3 · $1.1` drops its unit; the 200-min `staff 101 · $215` also has no `/s`.
- HUD title `RECURSIVE · 4 training ro…` while crunching (see 1).

![Bench header with no gap before close](img/bench-header-crowded.png)

- Bench header: subtitle and `close ✕` touch (`sharpens judging close ✕`), and `streak ×1.7 · close ✕` crowds the subtitle. At 390 px the header needs either a shorter subtitle or the streak on its own line.

### 3. Overlaps inside the canvas and cards (sure: high, quit: no)

![Wall-screen overlaps](img/screen-overlaps.png)

- Wall screens: "one swapped out" sits on the red `HACK` tag (sorting); `lv6`/`lv7` overlap the first equation (arithmetic, from 90 min on); "No data" over the maze; "built" over the block-tower drawing just after building.
- Bench verdict cards: the green or red border is drawn over the card title, and "honest"/"it cheated" sits on the drawing.

![Verdict border over the card title](img/verdict-clips-title.png)

- Machine-audit cards: "Machine: real" pills cover the bottom of the maze and protein drawing; `36 × 10 = 12360` touches the left edge.
- The bottom-left tree is drawn over `tap a room to manage it`; staff stand on the `data archive` label.
- The `RECURSIVE LABS` sign is clipped by the top of the lab frame in early saves.

### 4. Too small to tap (sure: high, quit: no)

Measured hit boxes (CSS px) against a 44×44 minimum:

| Control | Size | What it does |
|---|---|---|
| `#brand` ("RECURSIVE · …") | 131 to 186 × 16 | the only way into the menu, notes, stats, reset |
| `#log` (notes line) | 370 × 16 | opens the notes |
| `#crunch` | 55 to 108 × 22 | Crunch |
| `chipR` (grounding) | 115 × 22 | |
| `zIn` / `zOut` / `zFit` | 34 × 34 | camera |
| `revBtn` ("grading bench") | 119 × 38 | reopens the bench |

Text below 11 px: all gauge labels and values (10 px), track labels (9.5 px), `tap a room to manage it` (10.5 px). Canvas labels (`lv7`, room names, plot prices) are about 6 to 7 CSS px at the auto-fit zoom of a full lab.

### 5. The lab view jumps (sure: high, quit: no)

The canvas box never moves (`11,181,368,654`), but the auto-fit camera rescales the whole lab whenever a plot or room appears: at 1 min the office is about 150 px wide, after the Server-room plot appears it is about 120 px. Rooms slide under the player's thumb. Ease the zoom over half a second, or only refit when the player isn't touching and the new bounds don't fit.

### 6. Night doesn't read as night (sure: high, quit: no)

![Day (left) and the night golden (right), same save](img/day-vs-night.png)

Mean colour of the same regions, day vs night:

| Region | Day RGB | Night RGB |
|---|---|---|
| Outside strip (top) | 22, 28, 23 | 13, 17, 21 |
| Building interior | 35, 33, 32 | 36, 34, 32 |
| Outside strip (bottom) | 24, 30, 27 | 18, 22, 25 |

Only the grass and trees darken. The building, which is 90% of the view, is unchanged. Ideas, all within the palette: dim corridors and empty rooms with a dark overlay, keep rooms with people or running screens lit (wall screens glow orange), a warm `lamp` pool at desks still occupied, fewer people walking, the car park emptying. It also sets up the whisper's room-lights thread (`w.light`).

### 7. Toasts cover the lab (sure: high, quit: no)

Hint toasts are a large bordered box in the upper middle of the lab, exactly over the room they describe (server room, sorting, mazes). They are large for one sentence and hide the action they announce. Anchor them to the bottom of the lab frame, above the bench, at one or two lines.

### 8. Phone-first balance of the screen (sure: medium, quit: no)

With the bench open (the default), the bench takes 329 of 654 px of the lab frame; rooms in the bottom rows are hidden, including newly built ones. The bench card also leaves about 80 px empty below its buttons. Tightening the bench (or letting the camera fit the area above it, which it does for the first rows only) would show the whole lab on a phone.

## Not checked

- Real phone fonts (the screenshots use the installed Inter and JetBrains Mono; on a phone Google Fonts may load slower and flash a fallback).
- Motion: screenshots can't judge the scan-line build reveal or walking. In live play people move with purpose and nothing stuttered.
