# L-360: the trace pattern, ol.trace (the chat plan's step 10)

Asked: "Yes, plan them" (2026-12-11). Three decisions apply:
- D152 names `ol.trace` with `data-progress="running|done|failed|stopped"`;
- D156: a thinking step opens to its text, as muted prose;
- D163: the step's caret sits at the row's trailing end, pointing down when closed and up when open, for the chat's steps only. `ui-disclosure` keeps its leading caret everywhere else.

The prototype's `.step` rules in `prototypes/agent-chat/chat.css` (L-337) show the caret override that the user saw and asked for.
Scope: `kit/patterns/trace/`, `kit/patterns/registry.ts`, `kit/test/pattern-trace.test.js`, `kit/test/suite.js`.

Read first:
- `kit/patterns/CLAUDE.md` (Author), all 13 steps;
- the plan's step 10 and its risk "Step 10 may need a `ui-disclosure` change";
- `ui-disclosure`'s manifest: its public properties for the summary's padding and the caret's rotation;
- `ui-badge`, or `span.badge`, for the outcome;
- the spinner, if the kit has one; else say what shows running;
- `kit/patterns/turn/`, `kit/patterns/code/` and `kit/patterns/prose/`, the newest patterns.

Learnings to apply:
- WebKit lays text out in 1/64px steps. Compare a text range's edge to a length within one layout unit (`LAYOUT_UNIT = 1/64`, as in `kit/test/pattern-chip.test.js`), and keep 0.01px for boxes.
- Before choosing a long example, check the site's specimen-width line.
- Never run `npm ci` in a snapshot copy: it shares the main tree's `node_modules`, and emptied it once already.

## Contract
- **Markup:** `<ol class="trace">` holds one `<li data-progress="…">` per step. Each step is a `ui-disclosure` whose summary is the row, and whose panel holds the detail: a `figure.code`, or a `div.prose` with `data-tone="muted"` (or the step's own muted rule; say which) for thinking (D156). A step with no detail is a row with no disclosure; say how.
- **The row:** one control height tall, holding:
  - the status icon, or a spinner while running;
  - the name, ellipsized;
  - an outcome badge on failed or stopped;
  - the time, muted, never shrinking.

  Each is centred on the row. The caret is at the trailing end, after the time, set only through `ui-disclosure`'s public properties. If they cannot do it, stop and say which change `ui-disclosure` needs; it is outside the scope.
- **Progress:** running shows the spinner and no caret until there is detail. Done takes a quiet check icon, failed a critical-tone icon and badge, stopped a muted one. Colours come from the existing roles.
- **Spacing:** the trace is a list with no markers. Its rows are separated by the kit's row gap or none (say which), and the panel's content starts at the name's text start, so the detail lines up under the name (D112).
- **The manifest:**
  - `status: "experimental"`, a `use`, and an `avoid` (`ui-steps` or a stepper for a process the person moves through, if one exists);
  - `a11y`: the list is named by the page; each step's disclosure is named by its row; a running step is `aria-busy`; the outcome is in the text, not the colour only;
  - an example with all four states and one open thinking step, within the site's width.

## Proof (`pattern-trace.test.js`, three engines, at 10, 14 and 22px)
- **The row:** it is H tall; the icon, name, badge, time and caret are centred on it to 0.01px (boxes).
- **The caret:** it sits at the trailing end, one margin from the end; it rotates down when closed and up when open; rtl mirrors.
- **The detail:** its start equals the name's text start, within one layout unit.
- **Ellipsis:** a long name ellipsizes, and the time and caret keep their width.
- **Progress:** each value shows its icon, and running is `aria-busy`.
- **Hidden:** a hidden root or part; the headless line, with and without the token files.
- **Mutations:** each new rule removed in turn is red.
- **The command:** `node scripts/stack.mjs test L-360 --only pattern-trace,site,pages`, and `--static`.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-360` copies, never `npm ci` there. Remove only your own.
- Others work in the tree (the prototype's `index.html` and `chat.js`): touch nothing outside the scope, and kill only your own processes.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-360/`. Every `cd` ends `|| exit 1`.
- Write `result.md` here, with the measurements, each mutation's red per engine, and any pick for the user.
