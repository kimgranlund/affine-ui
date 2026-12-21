# L-150: a name tag and a count keep their own case and spacing inside a capitalised button

Status: done.

Asked: "Keep own case" (the user, 2026-12-02), after the review of L-143 to L-147 found a `span.tag` and a `span.count` in an Editorial button taking its capitals and tracking (D97).

Built, as L-147 did for the key and the badge: `span.tag` and `span.count` set `text-transform: none`, `text-indent: 0` and `letter-spacing` through `--pattern-tag-letter-spacing` and `--pattern-count-letter-spacing` (default `normal`), each in its manifest. The L-147 test in `kit/test/button-theme-inputs.test.js` now holds all four at 10, 14 and 22px; with the tag's rule removed it is red in the engines it ran in, and green with it (583 passes, `stack.mjs test L-150 --only button-theme-inputs,pattern-tag,pattern-count`).

Picks, not confirmed: the property names. Not looked at on screen.
