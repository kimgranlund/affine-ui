---
paths:
  - "kit/components/**"
  - "kit/blocks/**"
  - "kit/test/**"
---
# Editable parts

What to drive before a fix to an editable part (a text control's `contenteditable` part) is called done. Each line is a review that failed once; `kit/CONTEXT.md` says how a component is built.

- When a fix writes to an editable part from its input handler, drive Undo after it in Chromium, because a script's write is not on the browser's undo stack.
- When a fix changes `white-space` on an editable part for a passing state, drive a space, Enter and a multi-line paste as the first edit in WebKit, because the rule shapes the text that edit writes.
- When a `beforeinput` rule is switched off for Undo or Redo, drive erase, edit, Undo, Redo in WebKit, because one press replays several history steps.
- When a fix takes generated content out of the line (a float, `shape-outside`), test it under an inherited `text-align` and with content wider than its box, because the float that took the placeholder out of the line ignored the inherited `text-align` and fell 18 to 126px short of a placeholder wider than the box (L-176, L-178).
