# docs-review: result

Asked by Kim on 2026-12-24 ("Run the review"), after 0.47 to 0.51 and D226 to D245. The last full sweep was 2026-12-14 (L-417, L-418).

## The route trial

Three fresh agents (Sonnet), 13 questions on what changed since the last sweep, from `AGENTS.md` only. Each question got an answer; the 72 tasks of `docs/loops/route-trial/tasks.json` were not run, so this is no sample of that trial.

| Asked | Answered | What misled them |
|---|---|---|
| A theme from JSON, lengths without a browser, a border on every card, the validator as data | 4 of 4; the border line works from this repo, not from 0.51.0 | `README.md` named neither `affine-ui-theme` nor `--json`; the JSON route sat under "A scale from one colour" |
| Compose: import, a live module, diff, data | 4 of 4; the module was printed, not run | `packages/compose/README.md` had no route from `compose/`; `base=cdn` from a clone printed `cdnkit/core/html.js` |
| A new popup, what to run and who merges, versions, a release, a decision | 5 of 5, three in part | the orchestrator and the lane guide against `.github/CONTEXT.md` on who pushes and merges; `docs/STATE.md` at 0.41.0; `RELIEF_SURFACES` named nowhere |

## The sweep

The context-engineer made ten findings. Fixed here: the lane route, the full check in five guides, the reviewer's record, the public jig, themes in the README, the card's contract, the five sentences later decisions made false, the two expired facts, and the sentence on denied edits.

Two checks came of it: a file that places a popup needs a row in `SURFACES` and `RELIEF_SURFACES`; Compose refuses a `base=` that is no folder from a clone.

`docs/STATE.md` went from about 43,500 words to 21,700: "Works, and is checked", the two "The work of" sections and "Done since 2026-12-10" are in `docs/loops/state-archive/result.md`, whole.

## The review

The reviewer (Sonnet; Fable was at its limit) passed ecc2dec5 with six notes. Each sentence is fixed, the popup check reads every import form and no longer blames its fixture for a real miss, and the open items it found in the archive are back in `docs/STATE.md`, "Known gaps". It does not see a component that calls `showPopover()` itself.

## Left

- `scripts/loop.mjs` predates merging by pull request: nothing moves `loop/next` after a merge (67 commits behind on 2026-12-24), so the guide gives the command by hand. The run board marks a lane done only on a `finish` row, so a lane merged by pull request shows as running (`scripts/board.mjs`).
- "Known gaps" (14,100 words): its records of built layers name what is still left in 33 of 49 entries, so it needs a reading, not a move.
- Kim's: whether the claude.ai pages are republished after each green batch or only when asked (`.claude/skills/publish/SKILL.md` says both; they are at `green-189`), and with it the run board's sync and the line on published links in `INSTRUCTIONS.md`.
- Kim's: deny rules for five generated files `.claude/settings.json` does not list (`docs/dist/**`, `compose/registry.json`, `compose/api.js`, `tokens/scale.data.js`, `tokens/theme.data.js`).
