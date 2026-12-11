# L-240 result

Status: done.

`kit/CLAUDE.md`'s line on accessibility and dates became "Accessibility and words", one line, the guide at its budget: text the kit writes is a phrase (`static phrases`, `phrase()`), written only over its own last write, kept in a class field because a reconnect makes a new closure (the review of L-229 to L-257, L-259); locale text goes through `textFor` and `valueFor`; `Intl` dates take `calendar: 'gregory'` (the old line's reason, which fa, th and ar-SA default from, is dropped for room).

Proof: the static check passes, its budget and path lines among it (69 words on the line, 60 non-blank lines).

Written by the orchestrator. No pick.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-240 and L-262 to L-266 (at 9e86812a, 2026-12-09)** passed L-240, L-262, L-263, L-264 and L-266 and failed L-265 on one regression: choosing a day in datetime mode under `dates="locale"` takes the first split of the text whose right side reads as a time, so it writes a time nobody typed (de "21:30" gives T01:30, en "11:30 PM" T13:30, fi "8.12.26" T12:26; three engines; the parent gave T00:00). A full check in a clone, 9,206 passes. Holds: L-262's characterData clause, filter and `localeAt` fallback red in three engines; L-263's static mutations and the pointer read-back (never landed 2 before, 0 after); L-264's written-tags lines red on `ui-switch` removed; L-266 moves no box (349,560 boxes, three engines) and names the input "Website" once. Notes: the picker's "Every other locale takes ISO hh:mm alone" is false since L-265; its cap, `noBidi` and opt-in gate are unheld; the time reader is cubic in white space (old, 2.5 to 4.4 s at 3,200 spaces); upload's created button rewrites a page's words (old, against `kit/CLAUDE.md`'s phrase line); a `release` step does not end a framed drag; no upper-case void tag fixture for `toMarkup`; `scripts/CLAUDE.md`'s bundle sentence; L-264's title claimed an example per region (corrected in its brief and the queue). Fixes: L-267 (a time is taken only after a joining text whose left part has the shape of a date in the language's form or ISO; the picker's time sentences; the cap, `noBidi` and opt-in gate each red when removed; the time reader trims first, a white-space test red on the old regex; upload's created button rewritten only over its own last write, `#buttonWord`) and L-268 (a `release` step ends a framed drag; an upper-case void tag fixture; the bundle sentence), each test red on the old code in a snapshot copy. Left by L-267: one test holds triggers A and B together; `readDateTime` still reads "1/2/20261:30" with no gap; a non-digit run with white space reads quadratically, under the test's bound; picks, not confirmed: the date-shape rule, the 300 ms bound. Not reviewed. Its learning, for `kit/CLAUDE.md` (at its budget): when a reader tries every split of a text, test each part typed alone and in a language whose parts share a separator.
