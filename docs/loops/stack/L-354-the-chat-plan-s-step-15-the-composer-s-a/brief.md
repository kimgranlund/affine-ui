# L-354: the composer's attachments part (the chat plan's step 15)

Asked: "Yes, plan them" (2026-12-11). D160 says files enter the composer as `span.chip`s the page writes, and `ui-upload`'s `pick()` opens the picker from the composer's own Add files tool. `pick()` is built (L-334) and `span.chip` is built (L-348).
Scope: `kit/blocks/composer/` (its class, CSS and manifest), `kit/test/block-composer.test.js`.

Read first:
- `kit/blocks/CLAUDE.md` (Author);
- the composer's manifest and class;
- `kit/patterns/chip/chip.manifest.ts`;
- `ui-upload`'s `pick()` in its manifest;
- the plan's step 15 in `docs/loops/chat-parts/plan.md`.

## Contract
- **The part:** `<div data-part="attachments">`, by the author, optional. It sits above the text in the box, and holds `span.chip`s, each with a remove button. The page fills and empties it.
- **Drawn only when present:** while the part has no chip it takes no space, neither height nor gap. Say how the block knows: `:has()` in CSS is preferred to script; if a script observer is needed, say why.
- **Layout:**
  - The chips wrap in rows with the kit's gap.
  - Their inline start insets match the text's start inset, so a chip's edge and the text's first character line up (D112); say which token.
  - The box grows by the part's height and the send row stays put.
- **Removing:** the page removes the chip from its own handler. The block sends focus when the focused chip is removed:
  - to the next chip's remove button;
  - else to the previous chip's;
  - else to the text.

  Focus must never fall to the body. A `MutationObserver` on the part is the expected way; say if there is a better one.
- **Add files:** the manifest's example shows the tool's button calling `upload.pick()` on a `ui-upload` the page keeps hidden. Its `change` event writes chips. The block adds no file logic of its own.
- **Package:** a page that uses chips links `kit/patterns/chip/chip.css`. Add `patterns: ["chip"]` to the block's `uses` if the layer check holds a CSS-only pattern there; otherwise say what holds it.

## Proof (`block-composer.test.js`, three engines, at 10, 14 and 22px)
- **Empty:** the box is the same height as before this layer, to 0.01px.
- **One chip:** the box grows by exactly the part's height plus one gap; the chip's start equals the text's start; the send row's position is unchanged relative to the box's end.
- **Focus:** removing the focused chip's own element moves focus to the next remove, then to the previous, then, with the last removed, to the text. `document.activeElement` is never `body`.
- **Add files:** a stubbed `pick()` is called once by a click on the tool in the example markup.
- **Hidden:** the part, and the headless line, with and without the token files.
- **Mutations:** each new rule and each focus branch removed in turn is red.
- **The command:** `node scripts/stack.mjs test L-354 --only block-composer,site,pages`.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-354` copies, and remove only your own.
- L-353 builds in the same tree (kit/patterns/turn, kit/patterns/registry.ts, kit/test/suite.js): touch none of those, and kill only your own processes.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-354/`. Every `cd` ends `|| exit 1`. The screen may lock: WebKit is then owed.
- If a site or layer check needs a change outside the scope, stop and say which.
- Write `result.md` here, with the measured heights, each mutation's red per engine, and any pick for the user.
