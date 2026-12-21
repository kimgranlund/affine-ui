# L-367 result

Built: the review's findings 1 to 4, 6 and 7 for `kit/core/prose.js`, its test and `prose.manifest.ts`.

- 1. A `!` that opens no image is text (the last `else` was the newline branch; it now tests `\n`, and a `!` advances).
- 2. Wrapping has one budget (32 steps a character): the walk stops where the budget would run out, so a refused wrap costs no more than it spends; the open brackets are made inactive by one number (`dead`), not a walk of the stack.
- 3. A table's cells are at most twice the characters of its source: a short row is padded to the header's width only while the table's characters last (`size`, set at parse, so a block stays a function of its lines).
- 4. A link nested past the limit, or past the budget, leaves its text where it is.
- 6, 7. The manifest says what bounds the time and that the output holds `ui-button` and `ui-icon`, with the files a page loads.
- Corpus: `HTTP://EXAMPLE.COM` accepted; white space inside an accepted scheme removed (the strip mutant survives only a row that is accepted because of the strip, so that row is accepted, not refused); one inside a scheme not accepted refused. Two mutants (case fold, strip) added; the suite holds five.

Red on f0e3b2bc's `prose.js` (copy of the layer, old file laid over, `check.mjs --only prose-render`), Chromium and Firefox: the corpus; triple-star openers; emphasis pairs past 12 deep; open brackets then links; emphasis pairs round a 12-deep run; the table's cells; the link's text; the mutants test (it asserts the real file is clean). Open images then links was red in Firefox only. WebKit not run (locked screen): owed to the batch.
