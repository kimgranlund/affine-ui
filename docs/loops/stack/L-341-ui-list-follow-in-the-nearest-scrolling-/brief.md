# L-341: ui-list follow in the nearest scrolling box (D164)

Asked: "the chat should have sticky header and footer (composer) and the whole thing should scroll" (2026-12-11), recorded as D164.
Scope: `kit/components/list/`, `kit/test/list.test.js`.

Read first:
- L-332's `result.md`, which built `follow` for the list's own box;
- `.claude/rules/measured-states.md`, in full;
- `prototypes/agent-chat/` (L-340), the page this is for. It follows the document by hand in `chat.js`.

## Contract
- **The scrolling box.** When a following list does not scroll itself, that is when its own box cannot overflow, it follows in the nearest scrolling ancestor, `document.scrollingElement` included. A list that scrolls itself keeps L-332's behaviour exactly.
- **Guards.** The same as L-332's, now on that box:
  - the reader's scroll away stops following;
  - a scroll back to the end, or End, starts it again;
  - focus inside the list stops it;
  - the list's own writes are instant, never smooth, and never count as the reader's;
  - the decision sits in `fit`'s neutral step.
- **The list's end.** "At the end" means the box's end. A sticky footer, such as the chat's dock, covers the box's bottom, so the list's last child must be in view above it, not merely the document at its end. Use the box's scroll end. State in `result.md` what a page with a sticky footer must do, for example `scroll-padding-block-end` on the box, and say whether the list reads it.
- **Two lists in one scrolling box** each decide alone. Say what happens and hold it with a test.
- **The manifest** says which box is followed.

## Proof (`list.test.js`, three engines)
- **A plain page:** a following list in a document that scrolls, with 50 appends one task apart, keeps the document at its end. A reader's scroll up stops following, and End starts it again.
- **The sticky dock:** with a sticky dock 120px tall and `scroll-padding-block-end` set, the last child's bottom is above the dock after each append.
- **L-332's tests** stay green, unchanged.
- **Mutations:** each new guard is red under its own mutation.
- **The command:** `node scripts/stack.mjs test L-341 --only list,pages`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-341` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-341/`, never under `scripts/`. Every `cd` ends `|| exit 1`. The screen may lock: WebKit is then owed.
- Write `result.md` here, with each mutation and its red per engine.
