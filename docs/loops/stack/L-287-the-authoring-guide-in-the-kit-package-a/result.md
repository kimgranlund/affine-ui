# L-287 result

Status: record.

## What changed

- `packages/kit/README.md` has a new section, "Write your own component", between "Which file for what" and "More". It is in the README, not a second file: a second guide would need `files`, `packagePlan` and `ALLOWED_EXTRA` changed, all outside this layer's scope, and npm shows the README first.
- The section has one complete small component, `x-chips` (a row of chips): the class, its define file, its stylesheet and a page, then one bullet each for props, signals, `connected()`, the change path, states and roles, parts, `fit`, `roving`, mounting a behaviour, style, what comes free, and testing.
- `scripts/CLAUDE.md`, item 5: the examples clause now says each `examples/` folder, framework ones too, builds or runs (it held 70 words before and after).

## Proof

- `node scripts/stack.mjs test L-287 --static`: 607 passes, green, 131 s. Every `@affine-ui/kit/...` specifier and every file name in the guide resolves in the built package (the README lines of `check`).
- The example, as printed: the four blocks were extracted from the README by script into a scratch project (outside the repo) whose `node_modules/@affine-ui/` held the built kit and tokens, served over http, and driven in Chromium, Firefox and WebKit. In each: the tag defines with no error or failed request; chips are 30px at 14px text and 62px at 22px (`4F - 26`); the pressed chip has `aria-pressed`; the first chip is the tab stop; ArrowRight moves focus; Enter fires `beforechange`, `input`, `change` in that order and moves `value`; at 150px wide the row has `:state(crowded)`.

## Not held by the check

- The three code blocks are fenced `mjs` and `css`, not `js`. The README's snippet rule (`snippetProblems`, `scripts/lib.mjs`) reads every unmarked `js` block that imports from `@affine-ui` and flags each method definition (`connected() {`, a getter) as a call to a name it does not import, so a class cannot pass under `js`. With `mjs` the example is not run by the check; it was run by hand as above.
- The smallest change to hold it: skip a definition (a name followed by `) {`) in `snippetProblems`, and add a line to `scripts/check/examples.mjs` that extracts the blocks and mounts them in the three engines. Both are outside this layer's scope.
- A fixture of that section ("a folder named only inside a specifier", the `core/` row dropped) is red if any prose code span starts with `core/`, so the guide names `signals.js`, `fit.js`, `roving.js`, `element.js` and `form.js` by file name and says "the core folder".
