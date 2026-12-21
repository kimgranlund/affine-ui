---
paths:
  - "kit/components/**"
  - "kit/blocks/**"
  - "kit/test/**"
  - "scripts/probes/**"
---
# Readers of typed text

What to drive before a reader that turns typed or written text into a value (the date picker's, the number's) is called done. Each line is a review that failed once.

- When a reader tries every split of a text, test each part typed alone, a part left unfinished before the next (year first), and a language whose parts share a separator, because white space allowed inside one part lets it take the next part's first digit.
- When a reader's precedence changes so a stored value can read as another, drive every path that feeds it text read under the old rule: typed, written by script and attribute, restored by Undo, kept across a locale change, because a date typed as ISO before the locale's dates turned on silently became another day, with no event (L-271).
- When a reader hands text to a second format's reader, also hand it text the first pattern does not match, and sweep languages whose two formats differ in separator in Firefox and WebKit, because Playwright's Chromium lacks some languages' data.
- When a sweep is rerun to prove a reader's new path, first count the texts that reach the path (removing the path must change the sweep's result), because a generator written for an earlier change may emit none, and its zero then proves nothing.
