# carousel-fix: result

Fix lane for the review of `ui-carousel` (`docs/loops/carousel/result.md`), 2026-11-23. Files: `kit/components/carousel/` (class, stylesheet, manifest), `kit/test/carousel.test.js`, `kit/test/conformance.test.js`, `docs/loops/carousel/result.md` (item 9's sentences).

## What changed
- **One rule for whose scroll it is (items 1, 2).** The part remembers where we last left it (`#rest`, set by every `#go` exit, by the end of our smooth scroll and by a handled settle). A settle with no scroll of ours under way is the person's only when `scrollLeft` differs from it by 1px or more. A scroll of ours goes as far as the part scrolls (`#reach` cuts the move to the range, negative under rtl) and ends at that destination (`#moving.to`, within 2px), not when the slide's offset is zero. A move under 1px returns at once with no hold, so `settled` never waits out the 1.5 s cap for a scroll that cannot happen. The value is what was chosen, whether or not the slide reaches the start.
- **A hand scroll's slide:** the one nearest the inline-start edge; at the scroll's end the last drawn slide wins when it is fully in view. With six slides at a third, d, e and f share the end position, so a hand scroll reaches f there and d, e only by a control, a key, a pick or an action. Stated in the manifest.
- **Slides changing (item 2):** when only the slides changed (the selected one stays), the part is placed again at once, and the new position recorded, so a browser's clamp scroll is not a person's.
- **Author's parts (item 3):** the caret is drawn only on a created part; an author's prev or next keeps its content and is named by it or its own aria-label. The DOM order is the author's; created parts come after; Tab follows the DOM. Manifest `behaviour` says so.
- **Focus (item 7):** a slide that stops being shown with focus inside moves focus to the new slide's pick (else the slides part); a removed pick that held focus gives it to the pick now selected.
- **Picker (item 8):** `flex-wrap: wrap; justify-content: center; max-width: 100%`, no new property.
- **Labels (item 9):** the kit records the exact text it wrote per slide; any other `aria-label` is the author's, whenever written.
- **Item 10:** the mousedown handler is kept and tested; "at once on connect" is tested.
- Sentences: carousel.js header, the manifest's behaviour lines, `docs/loops/carousel/result.md` line 3 and Picks (with CAP 1500 ms, QUIET 120 ms, the dot at half an md icon).

## Red then green
Red on the unfixed code, all three engines unless said: narrow slides, reduced (4 at 60%: a second `drag` puts the value back, next never dead); narrow, smooth (the same); hand scroll to the end (c, not d); parts (text lost, no name); labels (author's later label lost); focus after removing the selected last slide; picker overlap (2 picks cross a control at 8 slides); "already as far as it goes" (cap waited). Item 2 (hide a and b before c): red in WebKit only (`drag` to d), as the reviewer said; Chromium and Firefox keep the part in place by scroll anchoring.

Guards, each one line removed, run under the file's reduced-motion stub, red in three engines unless said:
- `#rest` compare removed: 6 at a third, next to the last, and "e selected" (a settle where we left the part).
- `#reach` clamp removed: "already as far as it goes" and the smooth walk at a third.
- the `< 1` move guard removed (item 4): the hidden half, inside `smoothly()`; the reach mutation reddens the other half.
- last-wins removed: the hand scroll to the end. Settle-at-destination replaced: the two older off-target tests.
- caret gate, label rule, picker focus, wrap, mousedown (preventDefault, then the focus alone), `mine.has` (item 5; the test now reads `b.inert` while b is selected): each red.
- `focusSlide` line removed: red only after `eq` on elements was found to compare nothing (`eq` serialises, so `eq(document.activeElement, x)` always passed): those four lines now compare with `===`.
- re-place at once removed: red in WebKit only (the test spies `scrollBy` inside `smoothly()`); the others scroll-anchor.
- first placement smooth: red in three (spy on `scrollBy`).
- `[inert]` clause of `shown()` removed: the new conformance fixtures are red in three (a nameless button under `[inert]` is then reported); an inert tab outside a tablist is still reported for its owner.

## Picks (not confirmed)
- The 2px tolerance for "at the destination" (scrollWidth rounds); an author's own empty prev or next draws nothing and relies on its aria-label.
- A nudge by script that does not snap back is a person's scroll (no snap fires after a programmatic nudge in any engine here); the hand-scroll tests use the end and a settle with no movement.

## Not done
- A real wheel, swipe or pen was never driven; nothing looked at on screen; the picker's wrapped look is measured, not seen.
- A stylesheet hide still reads as a hand scroll if it moves the part; the square control box clips an author's longer text.
- The validator and `kit/manifest.ts` were not read for an author-written prev: the manifest's `children` still lists prev as created by the element.
