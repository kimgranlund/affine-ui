# kit/core/ and stateful behaviour

`kit/CLAUDE.md` says how a component is built; each file here documents its surface in its opening comment. This file holds what to drive before a fix to stateful behaviour is called done: an editable part, a state decided by measuring, a reader of typed text, a memory of the kit's own writes. Each line is a review that failed once.

## Editable parts

- When a fix writes to an editable part from its input handler, drive Undo after it in Chromium, because a script's write is not on the browser's undo stack.
- When a fix changes `white-space` on an editable part for a passing state, drive a space, Enter and a multi-line paste as the first edit in WebKit, because the rule shapes the text that edit writes.
- When a `beforeinput` rule is switched off for Undo or Redo, drive erase, edit, Undo, Redo in WebKit, because one press replays several history steps.
- When a fix takes generated content out of the line (a float, `shape-outside`), test it under an inherited `text-align` and with content wider than its box.

## States decided by measuring

- When a component decides a state from a child's box, compare in one coordinate space and give no verdict while it has no box; test under an ancestor transform and zoom, and in a container shown later.
- When it compares `offset*` with `client*`, sweep sizes and zooms in WebKit and allow its zoom rounding, because a failed test flips the state every frame.
- When the state itself sets a length it compares, trace it frame by frame under a page transition and under a kit rule that overrides one of the lengths.

## Readers of typed text

- When a reader tries every split of a text, test each part typed alone, a part left unfinished before the next (year first), and a language whose parts share a separator, because white space allowed inside one part lets it take the next part's first digit.
- When a reader's precedence changes so a stored value can read as another, drive every path that feeds it text read under the old rule: typed, written by script and attribute, restored by Undo, kept across a locale change.

## A memory of the kit's own writes

- Record it where the part is written and replace it on every write, so it is never older than the text on screen.
- When a fix clears it on an event (a reset, a mode or language change, an emptied value), also drive that event where nothing rewrites the part, because the text stays on screen with no memory behind it.
