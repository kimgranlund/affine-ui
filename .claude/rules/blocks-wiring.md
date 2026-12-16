---
paths:
  - "kit/blocks/**"
  - "kit/shells/**"
---
# Wiring a block or a shell

What a block's or shell's script holds to; each line is a finding of the architecture review of 2026-12-12 (`docs/code-rubric.md`, L2 and K3). `kit/blocks/CONTEXT.md` says how a block is built.

- When a block needs a listener, a timer or a frame, use `this.listen` or `this.effect` and `hold()` the promise, because a bare timer escapes `settled` and a hand-written `disconnected()` repeats teardown the element already does.
- When a block fires its own event, use `this.emit`, because a raw `CustomEvent` is not composed or cancelable as every other kit event is.
