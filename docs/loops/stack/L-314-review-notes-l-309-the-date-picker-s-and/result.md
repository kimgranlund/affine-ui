# L-314 result

## Changed
- `kit/components/date-picker/date-picker.js`: the sentence at ~695 (D142: a 24-hour clock reads a 12-hour time with its day period too, a 12-hour clock a 24-hour time as ISO hh:mm); the header's "as অপৰাহ্ন 9.30 the same" (line 15); `!clock.twelve &&` deleted from `readTime`'s fallback (line 111).
- `kit/components/locale/locale.manifest.ts` 16 and 72: "whatever its separator" is "with a colon or the language's own 12-hour separator".
- `.claude/rules/typed-text-readers.md`: one line (count the texts that reach a path before trusting a rerun sweep).
- L-309's `result.md`: the datetime sweep sentence and the Firefox cause, in the review's words.

## Proof
- `!clock.twelve &&` could hold nothing: `alt` is set only where the clock is not twelve-hour, and an alt clock's own `alt` is null. `scripts/probes/date-picker-reader.mjs` with this tree against HEAD's date-picker.js: 21,587,832 time texts and 4,537,272 datetime texts, 0 differences, exit 0.
- `node scripts/stack.mjs test L-314 --only date-picker,locale`: 1,032 passes, green; the copy removed.

## Found
- `date-picker.manifest.ts` 157 and `date-picker.js` 15 said "whatever its separator" too; both lines were changed, to the same words as the locale's.
- The probe reads V8's Intl only.
