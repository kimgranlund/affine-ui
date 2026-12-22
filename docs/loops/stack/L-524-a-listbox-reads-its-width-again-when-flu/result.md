# L-524: result

Status: record.

`flush` set or taken away, as an attribute or a property, reads the listbox's width again at once.
Red first in Chromium and WebKit: `flush set as an attribute: the width of a listbox made flush: expected 164.016, got 168.016`.

The independent review (Sonnet, its own clone; Fable is capped) passed it with no blocking finding: one read per change of `flush`, none missed, no loop. It found an older fault, not this range's, now in docs/STATE.md, "Known gaps".
