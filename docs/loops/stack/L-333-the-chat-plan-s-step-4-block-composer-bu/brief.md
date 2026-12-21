# L-333: the composer, busy, Stop, disabled and a queued message (the chat plan's step 4)

Asked: "Yes, plan them" (2026-12-11), and the answers D152 to D162. The plan is `docs/loops/chat-parts/plan.md`; the prototype that found the gap is `prototypes/agent-chat/`, with `docs/loops/stack/L-328-*/result.md` and `nowind.md`. Read `.claude/rules/` and the layer guide for the folder you touch.
D159 decides Enter while busy: it queues the text, which is sent when the reply ends. The planner recommended otherwise; build D159. The plan's step 4 has the rest of the contract.
Scope: `kit/blocks/composer/` and `kit/test/block-composer.test.js`.

## Contract
- **New props `busy` and `disabled`:** booleans, default false, purpose state.
- **New part `stop`:** optional, an icon-only primary `ui-button` with an `aria-label`, written hidden.
  - While busy, it shows in send's box and hides send and voice.
  - A press fires `stop`, a new event that bubbles, carries no detail and is not cancelable.
- **Enter while busy (D159):** queues the text.
  - The block takes `:state(queued)`. The text stays in the area, marked queued, with a phrase announced ("Message queued").
  - When `busy` turns off, the block fires `submit` with the queued text and clears the queue.
  - Stop while a message is queued keeps the queue and sends it when busy ends. Editing the text cancels the queue.
  - Say each pick in `result.md`.
- **Disabled:** the text area and every bar button are disabled. No submit, tool, dictate, voice or stop event fires. The box draws its disabled look from existing roles.
- **Focus:** when send or voice holds focus as busy turns on, focus moves to stop. When stop holds focus as busy turns off, it moves to the button then shown, else to the text.
- **New states:** `busy`, `disabled`, `queued`.
- **Keymap rows:** Enter on stop, and Enter in the text while busy.
- **Examples:** one busy, one disabled. The "No disabled prop yet" note goes.
- **The compact model-button fit (D124, D129)** must not refit on the swap.

## Proof (`block-composer.test.js`, three engines)
- **The swap:** at 10, 14 and 22px, stop takes send's box exactly.
- **Focus:** it stays on a button in both directions, red without the move.
- **The stop event:** fires once a press, never while disabled.
- **The queue:** Enter while busy queues, one `submit` fires when busy ends, and editing cancels.
- **Disabled:** it refuses each event.
- **The fit:** unchanged under busy.
- **The test command:** `node scripts/stack.mjs test L-333 --only block-composer,pages`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-333` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-333/`), never under `scripts/`. Every `cd` ends `|| exit 1`.
- The screen may lock: WebKit is then owed.
- Write `result.md` here, with each mutation and its red per engine.
