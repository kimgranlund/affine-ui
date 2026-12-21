---
paths:
  - "kit/components/**"
  - "kit/blocks/**"
  - "kit/core/**"
  - "kit/test/**"
---
# A memory of the kit's own writes

What to drive before a component that remembers its own last write, to read it back, is called done. Each line is a review that failed once.

- When a component remembers its own last write to read it back, record it where the part is written and replace it on every write, because a memory older than the text on screen read that text as another value (L-273).
- When a fix clears it on an event (a reset, a mode or language change, an emptied value), also drive that event where nothing rewrites the part, because the text stays on screen with no memory behind it.
- When a component hides its own host from assistive technology, count as named everything that can name it (text, alt, a role, a tab stop, a label inside), and diff the engine's accessibility tree, base against head, on a fixture of each, because a name the control took from its content went silently.
- When a reader starts to depend on the memory of the kit's own write, drive a blur over text that does not read, then the next edit, because focusout asks the seam for the unreadable text and a write there replaced the memory while the old text still showed.
- When a memory compares a property's read-back, drive the first write before the element has its children, then a reset, because a read-back of `""` taken as a witness skipped the write that put a control back.
