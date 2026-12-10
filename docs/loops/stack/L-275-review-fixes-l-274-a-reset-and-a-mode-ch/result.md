# L-275 result

Status: record.

## What changed

`kit/components/date-picker/date-picker.js`, `date-picker.manifest.ts` (the date-form sentence), `kit/test/date-picker.test.js`.

1. **Reset and mode change keep the pair.** `formResetCallback` and `changed('mode')` no longer set `#wrote = NO_PAIR`; they still clear `#typed` and the new `#erased`. A reset or mode change that rewrites the part replaces the pair through `textFor`; one that leaves the part leaves its own text readable. The mode is still part of the pair, so date-mode text is not read in datetime and the reverse.
2. **Undo (D133).** The emptied-value clear moves the pair to `#erased`; the capture `input` listener on the element restores it when `inputType` is `historyUndo`, the part's text equals the stashed text and the mode is the same, before the base reads the part. `#erased` is dropped by the next write of a non-empty value, a reset and a mode change.
3. **Language (D134).** `lang` is out of the pair (typedef, `NO_PAIR`, `textFor`, `valueFor`). The base's `#reshow` calls `textFor` at focusout to compare, which would have replaced the pair with the new language's text while the old text still showed; `textFor` now keeps the pair in that case and holds the new text as `#pending`, which `#adopt()` makes the pair once the part holds it (called in `valueFor` and in the dates effect).
4. **`textFor` for text that is not the value** (a page's `el.textFor('abc')`) is no write and leaves the memory: only a call for the element's own current value is (every base call site passes `this.value`; `el.value = 'abc'` still reaches `textFor('abc')` with value 'abc' and still forgets the pair, test c).
5. Sentences: the manifest's date-form paragraph, the header comment, the `#wrote` comment, the reset test's title.

## Tests (new or changed), red on a13f59c3's date-picker.js

Run in a snapshot of HEAD with the old source under the new test file (Chromium / Firefox / WebKit; the screen was unlocked, WebKit ran):

- reset to a never-edited default, touch, no change, date and datetime: red in all three.
- mode to datetime and back, touch, no change: red in all three.
- select all, Backspace, Undo, no change, date and datetime: red in Chromium and WebKit. Firefox's Undo restores nothing; the test returns there at that point, so it holds nothing in Firefox.
- en-US then en-GB (own text, touch twice with a focusout between, then a date only en-GB reads) and kk-Arab then sv: red in all three. It replaces L-274's test e, which asserted the opposite tie.
- en-US then kk-Arab: the base shows the text in the new form, and a touch twice keeps the date: red in all three (kk-Arab's text is a valid ISO date for another day).
- a page's `textFor('abc')` leaves the memory: red in all three.
- Green on both (guards): a reset that rewrites the part; an Undo of text the picker did not write (skips where Undo restores nothing).

## Lines held, each red alone on the new source (mutation in a snapshot; engines)

- `own.mode` in `valueFor`: tests d and the new both-directions test, three engines.
- `#typed` clear on mode change; `#typed` clear on reset: the new "typed before a reset or a mode change" test, three engines.
- `#typed` clear for a non-empty write: test g's second half, three engines (before, g held only the empty write).
- the text half and the value half of the dates-change clear: two tests, three engines.
- the Undo restore: Chromium and WebKit.
- `#adopt`: the en-US then kk-Arab test, three engines.
- `textFor`'s value guard: three engines.
- the emptied-value clear (`#wrote = NO_PAIR` in `changed('value')`): red in Chromium and WebKit, **not in Firefox**. There the part keeps a `<br>` after an erase, so the base's `#sync` reaches `textFor('')`, which now empties the pair; the line is redundant in Firefox and cannot be held there.
- Test c now types the whole own text, datetime's included (it typed 10 characters before, which can never equal a datetime pair's text).

## Picks, not confirmed

- `#erased` as the name and the place of the stash; dropped by a non-empty write, a reset, a mode change. A script's `value = ''` also stashes, so an Undo that brings back the old own text after it reads as the old date.
- `#pending`/`#adopt` for the compare; `#adopt` checks the part's text and the mode, not the value (the value is the text typed over it meanwhile).
- After a language change the base rewrites the own text to the new language's form at focusout (en-US "12/8/2026" becomes en-GB "08/12/2026"); the tests expect it.
- `textFor` for a value other than the element's own is no write.

## Left

- A page that calls `textFor` with the element's own current value (not a fixed text) still replaces the pair; indistinguishable from the base's write.
- Undo is not driven in Firefox (restores nothing); Redo is not driven in any engine.
- Mutation copies: the snapshot worktree `/var/folders/rt/2p4p49z17k7fntz7tlyqr2xh0000gn/T/affine-snap-L-275-BlXVJg/tree` is still there (removing it needs git).
