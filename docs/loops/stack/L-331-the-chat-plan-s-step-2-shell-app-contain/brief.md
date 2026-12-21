# L-331: data-rail="remove" (the chat plan's step 2)

Narrowed by D164 (2026-12-11): a chat scrolls the page, so `contained` is not built. Build only the rail part below; ignore the `contained` items.

Asked: "Yes, plan them" (2026-12-11), and the answers D152 to D162. The plan is `docs/loops/chat-parts/plan.md`; the prototype that found the gap is `prototypes/agent-chat/`, with `docs/loops/stack/L-328-*/result.md` and `nowind.md`. Read `.claude/rules/` and the layer guide for the folder you touch.
Scope: `kit/shells/app/components/sidebar/` and `kit/test/shell-app.test.js`.

## Contract
- **`shell-app`:**
  - **New prop `contained`,** a boolean, default false, purpose config. When set, the shell is exactly `--shell-app-min-height` tall (`block-size`, not min). Main stretches to its row (`align-self: stretch`, `min-block-size: 0`, `overflow-y: auto`). A flex child of main with `flex: 1` and `min-block-size: 0`, such as a `ui-list`, is bounded and scrolls on its own.
  - **Without `contained`,** nothing changes.
  - **The manifest:** a note on how to bound a scroller, and an example of a contained shell holding a `ui-list` with a set least height.
  - **The sidebar** keeps its sticky max height of 100dvh.
- **`shell-app-sidebar`:** in the rail, `data-rail="remove"` takes an element out of the page (`display: none`, so no name and no focus), beside `"hide"`, which hides it visually and keeps its name. A note says to put a control under "remove", never "hide".

## Proof (`shell-app.test.js`, at 10, 14 and 22px, the width pinned)
- **With `contained`:** the shell's height equals the set length, main's bottom equals the shell's, and a `ui-list` child scrolls while the shell's height stays the same.
- **Without `contained`:** main's height equals its content's.
- **In the rail:** an input under `remove` is not focusable and not in the accessibility tree; under `hide` it keeps its name.
- **The test command:** `node scripts/stack.mjs test L-331 --only shell-app,pages`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-331` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-331/`), never under `scripts/`. Every `cd` ends `|| exit 1`.
- The screen may lock: WebKit is then owed.
- Write `result.md` here, with each mutation and its red per engine.
