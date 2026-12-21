# L-334: ui-upload pick() (the chat plan's step 5)

Asked: "Yes, plan them" (2026-12-11), and the answers D152 to D162. The plan is `docs/loops/chat-parts/plan.md`; the prototype that found the gap is `prototypes/agent-chat/`, with `docs/loops/stack/L-328-*/result.md` and `nowind.md`. Read `.claude/rules/` and the layer guide for the folder you touch.
D160 decides how files get in: the page writes chips, and `pick()` opens the picker.
Scope: `kit/components/upload/` and `kit/test/upload.test.js`.

## Contract
- **New method `pick()`:** opens the browser's file picker exactly as the button part does.
  - It does nothing while disabled, and needs a user activation, so it is called from a click or key handler.
  - The files arrive by the usual `beforechange`, `input` and `change`, with reason `input-change`.
  - It works on a hidden `ui-upload`.
- **The manifest:** a behaviour line says so. There is no agent action, since an agent has no user activation.

## Proof
- **The picker opens:** a Playwright `filechooser` event from `pick()` called in a `ui-menu-item` click handler, in three engines, with the `ui-upload` hidden.
- **Disabled:** no picker.
- **The files land** with one `beforechange`, `input` and `change`.
- **The test command:** `node scripts/stack.mjs test L-334 --only upload,pages`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-334` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-334/`), never under `scripts/`. Every `cd` ends `|| exit 1`.
- The screen may lock: WebKit is then owed.
- Write `result.md` here, with each mutation and its red per engine.
