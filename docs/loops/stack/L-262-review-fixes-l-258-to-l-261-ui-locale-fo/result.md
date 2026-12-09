# L-262 result: review fixes, L-258 to L-261

Status: record.

Built:
- `locale.js`: the observer's filter lets a characterData record through (only the part is observed for it, and its target is the script's text node, whose parent is the script), so a table edited in place (`data`, `nodeValue`, `appendData`) is followed again. A direct child script gaining or losing `data-part` or `type` is still followed; a record from below a direct child is still dropped, so a child calendar's renames start no round. The comment on what is watched is true.
- Tests, each red under its mutation in three engines: the three in-place edits (red with the characterData clause removed); a direct-child calendar repainting twelve times makes the locale read its `children` zero times (red with the filter replaced by a plain `this.#read()`); a detached tree whose root a page gave `h12`, holding an fr time picker "9:30 PM", reads "21:30" (red with the `localeAt` fallback replaced by a default locale).
- `calendar.test.js`: moving the first column while a day holds focus, with the page scrolled away, leaves the scroll where it was. Red without `preventScroll` in Chromium and Firefox; WebKit does not scroll for `focus()`, so it cannot be red there.
- The stray write after the last assertion of the h12 test is gone.
- Sentences: `calendar.manifest.ts` prev, next and the names paragraph say "a created control is named by the phrase previousMonth / nextMonth; an author's own prev or next is never named by the kit: its content or its own aria-label names it."

Corrections to L-258's `result.md`:
- Line 15: replacing the `localeAt` fallback with a default locale is red only where a page provided a locale on a detached root (the new test), not "equivalent".
- "The define order no longer matters" should read: a value the provider's clock can read is read again at connect; a 12-hour value already read as ISO by the language's clock stays ISO when an h23 provider arrives.

Pick, not confirmed: the filter test counts reads of the locale's `children` getter (a plain read would parse nothing, since the text is unchanged).
