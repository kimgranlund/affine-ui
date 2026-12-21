# L-397 result: the full check on Linux (D196)

Status: record.

Built in `.claude/worktrees/stack-L-397`, uncommitted. Proof: the official Playwright image v1.65.1-noble, `--cpus=4`, a copy with Linux's `npm ci`.

- **Bounds** (`scripts/check/suite-bound.mjs`, pure, 13 fixtures in `kit.mjs`): no wall clock over the whole suite; a test must start within max(20 s, 5 x the longest gap seen) times 8/cores (at least 1); the tail 60 s times that; a page that loads again is a restart. Shards and bounds read `availableParallelism()` (a container's quota; `cpus()` said 18). Reach, pages, site and preupgrade bounds scale too (preupgrade 60 s: WebKit mounts in 52 s with the other engines busy).
- **Tests** that assumed a Mac: context-menu (Control+click is macOS only: dispatched path elsewhere), block-command (label of three sentences), block-composer (`wideEm` measures the wide width), pattern-prose (the line read from a lone item), preupgrade (`fonts: true` on carousel, card, listbox: may not move off macOS), treegrid caret (+0.01), list (default not prevented), textarea (resize and Undo against a native one off macOS), date-picker (kk-Arab needs year-day-month data), shell-app, the gate fixture as root.
- **Docker, last full run** (exit 0, "all checks passed"): Chromium 3,516, Firefox 3,515, WebKit 3,512 passes; 7 skip lines: astro (D195) and webkit's site form line x3 (D196: after a failed submit and a press, the empty email field takes no typing in WebKit on Linux; keydown arrives, no beforeinput; three kit fixes did not help; stated skip in `scripts/site-check.mjs`). `check:static` in the worktree: exit 0.
- **macOS**: `stack.mjs test L-397`: 7,696 passes, Chromium and Firefox; WebKit owed (screen locked).
- **Red under the old fault on macOS**: option label ellipsis (command), composer drop, prose nested margin, list guard, textarea resize, treegrid caret +2px, context-menu (Firefox's path), the bound and `fonts` fixtures.
- Not reproduced: popover rtl 30px, `--popover-step` reach (cloud fonts; Docker's pass in 5 font sets). Hypothesis: content width on a 30px step boundary.
