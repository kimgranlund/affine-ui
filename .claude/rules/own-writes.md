---
paths:
  - "kit/components/**"
  - "kit/blocks/**"
  - "kit/core/**"
  - "kit/test/**"
---
# A memory of the kit's own writes

What to drive before a component that remembers its own last write, to read it back, is called done. Each line is a review that failed once.

- Record it where the part is written and replace it on every write, so it is never older than the text on screen.
- When a fix clears it on an event (a reset, a mode or language change, an emptied value), also drive that event where nothing rewrites the part, because the text stays on screen with no memory behind it.
