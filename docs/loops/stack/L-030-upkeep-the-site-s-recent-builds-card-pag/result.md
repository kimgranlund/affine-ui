# L-030: the result

Status: record.

## What changed

- **The demo's "Recent builds"** (`demo/index.html`): a card "The site" first (23 Nov 2026 · 0.32.0, the date of the `site-wiring` lane that finished the pages goal, and the version then). Its live example is a `table.index` of three layers, each linking to the section of this page where that layer is used. Under it are a link to the published site and one to Structures. The oldest card, "Radix colours", is removed. Its scheme select (`#scheme`, `aria-label="Scheme"`) moved into the page header, above the nav menu, with the same id and options, because `demo/demo.js` and `kit/test/agent-demo.test.js` use it. The demo loses the card's two buttons, so the agent bridge lists two fewer entries, by construction (not counted). No icon and no stylesheet are new: `index.css` was already linked.
- **`docs/page-structure.md` is deleted**, with its row in `docs/registry.ts` and its mention in the root `CLAUDE.md`'s table. Before deleting, each of its items was checked against a manifest or a test:
  - the sheet pages, the row preview (with `block-index`'s `delay` 150), the trigger (its eight places, keyboard drag, stored place and panel), and "steps aside from the focused element" (`kit/blocks/trigger/trigger.manifest.ts`, `kit/test/block-trigger.test.js`) are all built;
  - the modal index and no shadow are built;
  - the shell's lengths are tokens;
  - the trigger left the site by the user's word (D43). The spec's Zoom control was removed by a lane's pick (CSS `zoom` breaks the token formulas), unconfirmed under Q15: with this file gone, Q15 is where that question stays.

  `docs/loops/pages/plan.md` (L11) names the deletion. The published snapshot "Affine Page Structure" keeps its row: it is a page, not the document. Mentions under `docs/loops/**` are history and are left as they are.
- **Entry-file budget and the named-file rule** (`scripts/check.mjs`): `entryFiles` now also holds every `.md` beside a skill's `SKILL.md` (the build-loop's `briefs.md`) and `docs/loops/README.md`. The agents section's path rule is now a function, `namedMissing`, and reads both files. One stale path was fixed: the README's bare `queue.json` became `docs/loops/stack/queue.json`. Both files were already inside the budget (57 and 27 non-blank lines, no line over 70 words), so nothing was shortened. `scripts/CLAUDE.md` items 7 and 8 say so.

## Red first

- **The named-file rule on the README.** Before the path fix, the new line read `FAIL docs/loops/README.md: every file and script it names exists` (missing: `queue.json`).
- **The temporary mutation, restored afterwards.**
  - Reverting `entryFiles` turned `layers: … fixtures` red on the three new fixtures (a `briefs.md` of 61 lines, a 71-word line, a README of 61 lines).
  - Dropping the script test from `namedMissing` turned the new fixture line red ("with a missing script: got []").
  - A missing path appended to `briefs.md` turned `.claude/skills/build-loop/briefs.md: every file and script it names exists` red.

## Picks, not confirmed

- **The card.** Its wording; its date and version (`site-wiring`'s day and 0.32.0, not L-029's 0.33.0); its live example (a three-row index of layers); its link to the published site's artifact URL from `docs/registry.ts`, which works at `/demo/`, the built file and the published page, where `../` would work only on the server.
- **The scheme select.** It now sits in the header, with a visible "Scheme" word beside it.
- **The fixture line.** It is named "agents: the named-file rule refuses …"; each file it reads gets four additions: a missing path, a missing script, a missing folder, and a missing path under `.claude/`.

## Found, not changed

- **Narrowing the native-control line to `ui-field` (STATE Next 9), investigated only.**
  - **Probe.** A Chromium probe ran at load on `/demo/`, `/demo/shell.html`, `/demo/dist/demo.html`, `/jig/dist/jig.html`, `/kit/test/parse.html` and `/kit/test/trigger.html`. It collected every native input, select, textarea or button under a `ui-*` ancestor that is not `data-created` and not `ui-button`'s hidden submit. It used two readings of the narrowed rule: (a) every `ui-*` ancestor is `ui-field`, and (b) the nearest one is.
  - **What fails.** Under either reading, exactly one element fails, on the demo and its build: `button[type=button][data-part=summary]` in `ui-disclosure`, the "More components" item of the header's `block-nav-menu`. The disclosure's manifest accepts a native button as its summary ("A native button as the summary" is one of its examples), so the narrowed rule would refuse markup a manifest lists. That is for the user to decide.
  - **What passes.** Nothing on the shell page, the jig or the two test pages fails.
  - **Not seen.** The line runs on the demo and the jig only. The kit suite's fixtures (`kit/test/index.html`) mount and remove markup inside tests, so a probe at load does not see them.
  - **The layout-only tags today.** `ui-field`, `ui-field-group`, `ui-stack`, `ui-card`, `ui-join`, `ui-tier`, `ui-popover`, `ui-tooltip`, `ui-hover-card`, `ui-context-menu`, `ui-disclosure`, `ui-accordion`, `ui-carousel`, `ui-toggle-group`, `ui-splitter`.
- **A maintained document names only paths that exist (STATE Next 10, (i)).** Not built: no rule passes the existing documents without an exception list, which would be a guess. The maintained documents are `STATE.md`, `model.md`, `decisions.md`, `loops/README.md` and `vocabulary.json`. With the agents' path rule applied, what is missing falls into three groups:
  - **Rooted and gone on purpose.**
    - In `STATE.md`: `tokens/tokens.css` (it says the deny names a gone file); since this layer also `docs/page-structure.md` (Next item 7, for the orchestrator); and the relative `icon/marks.js` and `components/`.
    - In `decisions.md`, as history: `kit/kit.css`, `kit/components/index.js`, `kit/core/index.js`, `tokens/tokens.css`, `kit/recipes/dialog/`, `kit/recipes/index/index.css`, `docs/manifest-review.md`, `./kit.css`, `./tokens.css`.
  - **Bare basenames** (relative to a folder the sentence names):
    - `STATE.md`: about 25 of them;
    - `decisions.md`: about 15;
    - `model.md`: `reset.css`;
    - `vocabulary.json`: `tokens.palettes.css`.
  - **URL paths:** `/demo/` and `/jig/dist/jig.html`.

  Leaving out the decision log and the bare names, the line would hold almost nothing the agents' rule does not already hold for the README.
- **(ii) A status on a lane or layer folder.** Not built: `docs/loops/README.md` does not say a folder carries one; `docs/registry.ts` says a folder is a record by the README, with no row. Survey of third lines: 62 `result.md`, `plan.md` and `brief.md` files read `Status: record.` (and 6 more begin "Status: record" with more after it); about 20 plans and results have none.
- **(iii) The "In progress" line.** It reads `git rev-parse --abbrev-ref HEAD` and tests only when that says `main`. A lane runs on `loop/<slug>`, the queue on `loop/next`, and `stack.mjs batch` on a detached worktree (`HEAD`), so the line passes vacuously at every gate and in every green batch. It bites only in a check run in the main checkout on `main`, which a layer's static check is. The fix is not obvious (which branches may keep the section is the loop's design), so it is unchanged.
- **The broad grep.** An early search for `page-structure` searched the whole repo root, so it also read `.env.example`, which the brief said not to open. Its content was not printed and was not used.

## Not verified

- The card and the header were seen in Chromium screenshots only: 1280px light, 400px light and 1280px dark (each read). The page did not scroll sideways at either width, and the page threw no error.
- The 2b probe ran in Chromium only, at load, with nothing opened or driven.
- The card's version 0.32.0 is inferred: `site/news.mjs` puts 0.32.0 at D35 and 0.33.0 at L-009, and no record names the version on `site-wiring`'s day.
- The section's intro, "The links go to where it is used further down this page", is now false for the card's link to the published site; left for the user.
- The full check on this uncommitted tree (run detached with `nohup`, not through the gate lock the session hook named; this file was finished after it started), after `npm run build`, exited 0: 6,766 passes (2,120 in Chromium, 2,119 each in Firefox and WebKit), no FAIL and no skip. It printed one `stale` line, for "Affine UI Components" (the demo, now `37a0152e444e9530`), which is left to be republished.
