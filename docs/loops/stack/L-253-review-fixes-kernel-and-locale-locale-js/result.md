# L-253 result

Status: record.

Built the review's notes 6 to 10 (L-217 to L-241 at green-99).

- `kit/core/locale.js`: `langOf` reads an invalid tag (`en_US`, `en-`, `x y`) as unknown, so the browser's language (plan.md:36); `phraseIn`'s plural rules also fall back when called with an invalid tag directly. A table entry that is not a string, plural object or function (null, a number) is skipped like a missing key. Holes read own properties (`{toString}`, `{constructor}` stay as written).
- `kit/core/element.js` and `docs/loops/kernel-edges/plan.md`: "the render is undone unless one of its own cleanups throws, and disconnected() runs."
- Tests: `locale-core.test.js` (invalid lang, null/number entry, own holes + unfilled hole + mixed-case tags, locale re-read after reconnect), `dismiss.test.js` (nested modals), `element.test.js` (hold of a finished period).

## Mutations (each red in Chromium and Firefox; WebKit owed, not run, screen locked)

invalid-lang (`langOf` without the validity test): red, WebKit too. `PluralRules` catch removed: red. null entry, number entry, `name in p`, unfilled hole to "", `tags()` lower-case removed, table tag lower-case removed, `#locale = null` removed (disconnect), `holding[0]` for the innermost pick, `owner.#period !== promise` removed: each "FAIL chromium: ..." and "FAIL firefox: ..." on its own new test (the last also in WebKit).

## Runs
- `--only locale-core,element,dismiss,locale,calendar --webkit-owed`: 761 passes, green.
- `--static`: 515 passes, green.

## Found
The mutation runs ran through `stack.mjs test` in a copy; the working files were restored byte for byte (cmp against saved copies). The `#locale` test is red only because the old computed goes stale after disconnect: confirmed by the mutation.
