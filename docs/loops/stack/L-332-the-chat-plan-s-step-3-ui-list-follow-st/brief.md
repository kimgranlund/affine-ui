# L-332: ui-list follow (the chat plan's step 3)

Asked: "Yes, plan them" (2026-12-11), and the answers D152 to D162. The plan is `docs/loops/chat-parts/plan.md`; the prototype that found the gap is `prototypes/agent-chat/`, with `docs/loops/stack/L-328-*/result.md` and `nowind.md`. Read `.claude/rules/` and the layer guide for the folder you touch.
Also read `kit/core/fit.js` (D129) and `.claude/rules/measured-states.md` in full: this element writes the scroll it measures.
Scope: `kit/components/list/` and `kit/test/list.test.js`.

## Contract
- **New prop `follow`:** a boolean, default false, purpose config.
- **Following.** A following list that was at its end when content grew is scrolled back to the end immediately, never smoothly, so a page's `scroll-behavior: smooth` cannot read as the reader leaving.
  - A reader's scroll away from the end stops following. A scroll back to the end, or End, starts it again.
  - While focus is on a descendant inside the list, it does not follow.
  - The list's own writes never count as the reader's scroll.
- **Decided through `fit.js`:** no verdict while the list has no box, and a list shown later starts at its end.
- **New state `following`.**
- **First, measure** the prototype's claim that a vertical list caps its children at the measure. Write the true sentence in the manifest's behaviour.

## Proof (`list.test.js`, three engines)
- **Appends:** while following, 50 children added one task apart leave it at the end after each.
- **The reader leaves:** a scroll up of one child, then an append, leaves the scroll where it was with following off. End brings it back.
- **Smooth scrolling:** under `scroll-behavior: smooth` it still follows.
- **Focus:** with focus on a child button, an append neither scrolls nor moves focus.
- **What `measured-states.md` asks:**
  - an ancestor transform, and zoom at 0.75 and 1.5;
  - a WebKit sweep of sizes and zooms with no flip, frame by frame;
  - hidden while 20 children arrive, then shown: at the end.
- **Each guard deleted in turn is red:** the reader-scroll test, the focus test and the immediate write.
- **The test command:** `node scripts/stack.mjs test L-332 --only list,pages`. The keymap rows are unchanged.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-332` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-332/`), never under `scripts/`. Every `cd` ends `|| exit 1`.
- The screen may lock: WebKit is then owed.
- Write `result.md` here, with each mutation and its red per engine.
