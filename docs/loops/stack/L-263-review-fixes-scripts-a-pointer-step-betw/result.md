# L-263 result

Status: built; WebKit ran (screen unlocked).

## Built

- Pointer read-back (`scripts/check.mjs`, `exposeDrive`): a `down` over a frame starts a framed drag; every later step up to and including its `up` counts as framed and is not read back (the frame holds the mouse, so `elementFromPoint` there returns `<html>`). The next drag is read again. Fixture: down over a frame, move and up over the page, then a click: 3 framed, 1 checked, 1 fault; red with the drag flag off.
- Proof: `--only block-trigger,tabs` with a temporary record of every engine (reverted): Chromium, Firefox and WebKit each "checked 73, framed 12, resent 0, never landed 0". Before the change the review recorded 2 never landed an engine (the move and up of `block-trigger.test.js:178-179`).
- `scriptType` (`scripts/lib.mjs`): splits on HTML ASCII white space only, so `<script x&nbsp;type="application/json" type="module">` reads "module"; the value is trimmed by the same set. Fixtures: that tag (refused) and an upper-case value `Application/JSON` (accepted); both red under mutation (`\s` back, lower-casing removed).
- `toMarkup`: a script whose text holds `<!--` throws (a style may); a tag name must match `[A-Za-z][A-Za-z0-9-]*`; raw-text tags are compared in lower case (`h('SCRIPT')` is raw, and its end tag is refused); control characters and `<` in an attribute name are held. Five new fixtures plus `<`, quote and space in the name list (16 toMarkup fixtures); each red under its mutation.
- Correction: L-257's `result.md:22` "no suite test uses one" is false: `block-trigger.test.js` (:161, :179) and `tabs.test.js` (:337) drive inside iframes. L-257's file stays as written.

## Left

- Picks: refuse (not escape) `<!--` in a script; the strict tag-name pattern (no namespace colon).
