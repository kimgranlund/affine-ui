# L-348: the chip pattern, span.chip (the chat plan's step 11)

Asked: "Yes, plan them" (2026-12-11). D152 names the pattern `span.chip`. D160 says files enter the composer as chips the page writes, and step 15 then uses them in the composer's attachments part.
Scope: `kit/patterns/chip/`, `kit/patterns/registry.ts`, `kit/test/pattern-chip.test.js`, `kit/test/suite.js`.

Read first:
- `kit/patterns/CLAUDE.md` (Author), all 13 steps.
- The plan's step 11 in `docs/loops/chat-parts/plan.md`, and its risk: "the combo box's own chips will look different until they share tokens".
- `kit/components/combobox/combobox.css`: its chip tokens, `--nested-height` and `--nested-radius`.
- The end-cell model, in the field's or the button's end cells.
- D112 (insets).
- `kit/patterns/nav-item/`, the newest pattern, as a model.

## Contract
- **The element:** `span.chip`, a non-interactive label for a thing (a file, a person), with its parts:
  - `media`: optional, a `ui-icon` or an `img`;
  - `name`: one line, ellipsized;
  - `meta`: optional, muted, never shrinks (a size, "2 MB");
  - `remove`: optional, an icon-only `button` with an `aria-label` the page writes, such as "Remove report.pdf".
- **Height:** the chip is one control height tall (H), as a composer's row holds it. Say whether a smaller size (`--nested-height`, the combobox chip's) belongs to this pattern as a `data-size`, or stays the combobox's; build only H unless the answer is obvious from the tokens.
- **The end-cell model:** the media and the remove button each sit in a square cell of H at their end. The inset is `--margin` where an end has no cell (D112). No new constant; if one is unavoidable it is an input, named once with its reason.
- **Grounds:** the chip is a quiet filled surface, using the tokens a neutral badge or tag uses. The remove button has hover and press grounds under `(hover: hover)` and a focus ring inside the chip's box that is not clipped.
- **Width:** a chip never grows past its container, and the name is what shrinks.
- **The manifest:**
  - `status: "experimental"`, a `use` and an `avoid` (`span.tag` or the badge for a status, a button for an action);
  - `a11y`: the remove button's name, and that removing returns focus to the page's choice, which step 15 handles;
  - an example, plus examples with media and with remove.
- **The script:** none. The page wires the remove.

## Proof (`pattern-chip.test.js`, three engines, at 10, 14 and 22px)
- **Height:** the chip is H tall, and the media, name, meta and remove centres equal the chip's to 0.01px.
- **Cells:** the remove cell is a square of H at the inline end; the empty end's inset is `--margin`; rtl mirrors.
- **Ellipsis:** a long name ellipsizes in a narrow container, and the meta and remove keep their width.
- **Grounds:** hover changes only the button's ground.
- **Hidden:** a hidden root or part.
- **The headless line,** with and without the token files.
- **Mutations:** each new rule removed in turn is red. The fixture's container is wider than the chip, where a rule's width matters (the L-345 learning).
- **The command:** `node scripts/stack.mjs test L-348 --only pattern-chip,site,pages`.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-348` copies, and remove only your own, never `--sweep --all`.
- Others build in the tree (L-347 on scripts/check and docs): kill only your own processes, by PID.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-348/`. Every `cd` ends `|| exit 1`. The screen may lock: WebKit is then owed.
- Write `result.md` here, with the measured centres, each mutation and its red per engine, and any pick for the user.
