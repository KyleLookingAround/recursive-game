# Credits and sources

Everything in `content/` that comes from outside the game, with its licence. The in-game credits screen shows the "Data" section; the rest is for reviewers.

## Data shipped in the game

### ARC-AGI-1 tasks (`content/arc.json`)

- Source: the Abstraction and Reasoning Corpus, https://github.com/fchollet/ARC-AGI (training set)
- Copyright 2019 Francois Chollet.
- Licence: Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0
- Changes: 38 tasks selected by `tools/data/arc.py` (grids 10 × 10 or smaller, fair on the Abstraction card at 390×844), each trimmed to at most three example pairs and one test pair, and reformatted. The full notice is kept in the file's `notice` field and is shown word for word on the in-game credits sheet (menu, then Credits; `showCredits` in `src/ui/modals.ts`, checked by `ui credits`).

### Planned, not yet fetched

- **Epoch AI, Data on Notable AI Models** (CC BY 4.0), https://epoch.ai/data/notable-ai-models. Needed for the training-compute milestones (`epochAlexnet`, `epochFrontier`). Credit line: "Training compute data: Epoch AI, Data on Notable AI Models, CC BY 4.0." epoch.ai was not reachable from this build environment; the data script is still to be written.
- **ARC-AGI-2** (Apache 2.0), https://github.com/arcprize/ARC-AGI-2. Needed for Abstraction levels 5 and up.

## Facts quoted in lab notes

Facts are quoted or paraphrased, not copied, and each note carries its source in `notes.json`. Checked on 20 December 2026.

| Note | Source |
|---|---|
| fieldMaze | Tom Murphy VII, "The First Level of Super Mario Bros. is Easy with Lexicographic Orderings and Time Travel", 2013, http://tom7.org/mario/mario.pdf |
| fieldSort | Lehman et al., "The Surprising Creativity of Digital Evolution", 2018, https://arxiv.org/abs/1803.03453 |
| fieldList | Krakovna et al., "Specification gaming: the flip side of AI ingenuity", DeepMind, 2020, https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/ |
| fieldCrawl, fieldCollapse | Shumailov et al., "AI models collapse when trained on recursively generated data", Nature 631, 2024, https://www.nature.com/articles/s41586-024-07566-y |
| fieldEnergy, fieldIEA | International Energy Agency, "Key questions on energy and AI", 2026, https://www.iea.org/reports/key-questions-on-energy-and-ai/executive-summary; earlier: "Energy and AI", 2025, https://www.iea.org/reports/energy-and-ai |
| fieldWater | Environmental and Energy Study Institute, "Data Centers and Water Consumption", https://www.eesi.org/articles/view/data-centers-and-water-consumption |
| epochGpt3 | Brown et al., "Language Models are Few-Shot Learners", 2020, https://arxiv.org/abs/2005.14165 |
| epochFrontier | Epoch AI, "Training compute of frontier AI models grows by 4-5x per year", 2024, https://epoch.ai/blog/training-compute-of-frontier-ai-models-grows-by-4-5x-per-year |
| fieldArc | ARC Prize, "OpenAI o3 Breakthrough High Score on ARC-AGI-Pub", 2024, https://arcprize.org/blog/oai-o3-pub-breakthrough |
| fieldArc2 | ARC Prize, "ARC-AGI-2", 2025, https://arcprize.org/arc-agi/2/ |
| fieldBoat | OpenAI, "Faulty reward functions in the wild", 2016, https://openai.com/index/faulty-reward-functions/ |
| fieldHand | OpenAI, "Learning from human preferences", 2017, https://openai.com/index/learning-from-human-preferences/ |
| fieldTimer | Sakana AI, "The AI Scientist", 2024, https://sakana.ai/ai-scientist/ |
| fieldTests | METR, "Recent Frontier Models Are Reward Hacking", 2025, https://metr.org/blog/2025-06-05-recent-reward-hacking |
| fieldFresh | Zhang et al., "A Careful Examination of Large Language Model Performance on Grade School Arithmetic", 2024, https://arxiv.org/abs/2405.00332 |
| fieldVerified | OpenAI, "Introducing SWE-bench Verified", 2024, https://openai.com/index/introducing-swe-bench-verified/ |
| fieldHide | OpenAI, "Detecting misbehavior in frontier reasoning models", 2025, https://openai.com/index/chain-of-thought-monitoring/ and https://arxiv.org/abs/2503.11926 |
| fieldCircuits | Olah et al., "Zoom In: An Introduction to Circuits", Distill, 2020, https://distill.pub/2020/circuits/zoom-in/ |
| fieldScale | Kaplan et al., "Scaling Laws for Neural Language Models", 2020, https://arxiv.org/abs/2001.08361 |
| fieldChinchilla | Hoffmann et al., "Training Compute-Optimal Large Language Models", 2022, https://arxiv.org/abs/2203.15556 |
| fieldBitter | Rich Sutton, "The Bitter Lesson", 2019, http://www.incompleteideas.net/IncIdeas/BitterLesson.html |
| fieldDataStock | Villalobos et al., Epoch AI, "Will we run out of data?", 2024, https://epoch.ai/blog/will-we-run-out-of-data and https://arxiv.org/abs/2211.04325 |
| fieldHorizon | METR, "Measuring AI Ability to Complete Long Tasks", 2025, https://metr.org/blog/2025-03-19-measuring-ai-ability-to-complete-long-tasks/ |
| fieldUSA | Lawrence Berkeley National Laboratory, "2024 United States Data Center Energy Usage Report", https://newscenter.lbl.gov/2025/01/15/berkeley-lab-report-evaluates-increase-in-electricity-demand-from-data-centers/ |
| fieldThirst | Li, Yang, Islam and Ren, "Making AI Less 'Thirsty'", 2023, https://arxiv.org/abs/2304.03271 |
| fieldWeak | OpenAI, "Weak-to-strong generalization", 2023, https://openai.com/index/weak-to-strong-generalization/ |
| fieldDebate | Irving, Christiano and Amodei, "AI safety via debate", 2018, https://arxiv.org/abs/1805.00899 |
| fieldGoodhart | "Goodhart's law", https://en.wikipedia.org/wiki/Goodhart%27s_law |

## Event backgrounds

| Event | Basis |
|---|---|
| heatwave, gridQueue | IEA, "Energy and AI", https://www.iea.org/reports/energy-and-ai |
| leakedTests | Zhang et al. 2024, as fieldFresh |
| interpFinding | OpenAI 2025, as fieldHide |
| reactor | World Nuclear News, 2024, https://wnn.world-nuclear.org/articles/constellation-to-restart-three-mile-island-unit-powering-microsoft |

## Invented

- **The Compute Registry**, its line (3×10^25 operations) and its inspectors are fictional. They are not based on any real law or regulator.
- Every room, cheat, excuse, event, whisper and note not listed above is original to the game.
