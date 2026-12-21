# L-355: the prose pattern, div.prose (the chat plan's step 9)

Asked: "Yes, plan them" (2026-12-11). Three decisions apply:
- D152 names `div.prose`;
- D161 makes `--color-link` accent 11 (built);
- D154 sets the renderer's subset, which this pattern must style whole, so step 14's output needs no other CSS.

The prototype's `.body` rules in `prototypes/agent-chat/chat.css` ("prose: generated rich text has no kit part") are the gap this closes.
Scope: `kit/patterns/prose/`, `kit/patterns/registry.ts`, `kit/test/pattern-prose.test.js`, `kit/test/suite.js`, `kit/choices.ts`, `kit/components/text/text.manifest.ts`.

Read first:
- `kit/patterns/CLAUDE.md` (Author), all 13 steps;
- the plan's step 9 and D154's subset in `docs/decisions.md`;
- the type tokens: the heading sizes, `--line-body`, `--group-gap`, the section gap;
- `kit/patterns/code/` (`figure.code`) and `kit/patterns/table/` (`table.table`);
- `ui-text`'s manifest;
- `kit/choices.ts` and the route-trial tasks the check holds per option (L-325: an option needs its consumer task; find where);
- `kit/patterns/turn/`, the newest pattern.

## Contract
- **Element:** `div.prose`, a container of plain HTML elements the page or the renderer writes. The pattern styles its descendants, with every selector starting at `div.prose`.
- **What it covers:**
  - **Rhythm:** p, ul and ol (nested), li, h3 to h6, blockquote, hr, and `a` in `--color-link` (underlined, with a visible focus ring);
  - **Inline:** code (monospace, a quiet ground, no wrap break inside the word unless the line overflows), strong, em;
  - **Nested parts:** `figure.code` (spacing only; its own CSS styles it), and `table.table` inside a `div[data-part="scroll"]` that scrolls sideways and is a tab stop.
- **Rhythm values:**
  - Blocks are spaced by `--group-gap`.
  - A heading takes the section gap above it and the group gap below; say the tokens.
  - Lists indent by one existing inset token; say which, and why it lines a bullet up (D112).
  - First and last children have no outer margin, so the prose sits flush in a turn's body.
  - No new constant; if one is unavoidable, it is an input, named once with its reason.
- **Widths:**
  - Prose never sets its own width; the turn does.
  - A long word or URL wraps (`overflow-wrap: anywhere`) except inside `pre`.
- **Choices:** add a "words" option, generated or rich text, naming `div.prose`, to the choice where a page picks how to show text, with its consumer task where the check requires one.
- **`ui-text`:** add an avoid whose instead is `div.prose`, for many paragraphs of rich text.
- **The manifest:**
  - `status: "experimental"`, a `use`, and an `avoid` (`ui-text` for one line of interface text);
  - `a11y`: the heading levels start at h3 under a page's h2, links are named by their text, and the table's scroll part is named;
  - an example holding every element above, kept within the site's specimen width rule. Check `scripts/site-check.mjs`'s "no specimen wider than the whole line" before adding a wide table: L-350's learning.

## Proof (`pattern-prose.test.js`, three engines, at 10, 14 and 22px)
- **Gaps:** each gap between blocks equals its token to 0.01px; the first child's top and the last child's bottom are the container's.
- **Lists:** a list's text starts at the stated inset; nested lists indent once more.
- **Wrapping and scrolling:** a long URL wraps inside the prose; a wide table scrolls inside its part and the prose does not widen.
- **Links:** a link's colour is `--color-link`'s, with a whole focus ring.
- **Hidden:** a hidden root or part; the headless line, with and without the token files.
- **Mutations:** each new rule removed in turn is red, with the fixture's container wider than the content where width matters.
- **The command:** `node scripts/stack.mjs test L-355 --only pattern-prose,site,pages`, plus `--static` for the choices and route lines.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-355` copies, and remove only your own.
- L-354 builds in the same tree (kit/blocks/composer, kit/test/block-composer.test.js): touch neither, and kill only your own processes.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-355/`. Every `cd` ends `|| exit 1`. The screen may lock: WebKit is then owed.
- If a check needs a file outside the scope (the route trial's tasks, `site/site.js` for an icon), stop and say which.
- Write `result.md` here, with the measured gaps, each mutation's red per engine, and any pick for the user.
