# L-260 result

Status: built; WebKit owed (the screen is locked).

## Built

- Pointer read-back (`scripts/check.mjs`, exposeDrive): before reading back, the step's point is tested with `document.elementFromPoint`; one over an `iframe` is counted as `framed` and not read (the page's mouse listener cannot see inside a frame), never as a miss. A failed WebKit line's note says "(N over a frame, not read)". Fixture: a step over a frame is not sent again, not a fault, counted three times; red with the skip off.
- L-257's `result.md` line 22 said "no suite test uses one": wrong. `block-trigger.test.js` (:161, :179) drives inside iframes, and so does `tabs.test.js` (:337); the other framed drives were not enumerated, since every step is told by the point, not by the test.
- `pageScriptProblem`: a new `scriptType(tag)` reads the tag's attributes (quoted, bare, case-insensitive; the first `type` wins; `;` parameters cut). Seven new fixtures (data-type, a decoy in another attribute, first type wins both ways, charset, upper case, no type); red on the old regex.
- `toMarkup`: `script` and `style` text is written raw (an element inside, or its own end tag in the text, throws); an attribute name with white space, a quote, `<`, `>`, `/`, `=` or a control character, or empty, throws. Five fixtures, each red under its mutation.
- Unheld lines, each red under its mutation: the a2ui cycle guard's release (a component twice in a list, and a diamond; red in Chromium and Firefox); the sm pin rule (`ui-button: sm and md: a label and an end icon in a set width pin the icon...`, red with `:state(pinnedx)` in Chromium and Firefox; the old sm geometry test was red under it too); `form?: Live<string>` in the JSX types (a good file with `<ui-input form>`, a bad one `<ui-card form>`, a mutation of the package); `tooShort`'s translation (its own test, since tooShort waits for a user edit and cannot sit in the on-mount table; red with the phrase key swapped).

## Left

- A clean WebKit run recording 0 never landed was not seen: the screen is locked, WebKit is owed to the batch. The six other framed steps were not found by running; the point test covers any.
- The button and tooShort mutations ran through `node scripts/check.mjs --only` in the main checkout (their sources are outside this layer's scope, so `stack.mjs test` does not carry them); restored.
- Picks: `framed` read by elementFromPoint at the step's point; a script's text containing its end tag throws.
