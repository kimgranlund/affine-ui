# carousel: result

Lane for `ui-carousel` of `docs/loops/parity/plan.md` (F3), left out of the views lane (`docs/loops/views/result.md`), 2026-11-23. Built: `ui-carousel`, the APG tabbed carousel with no rotation. The full check ran at the gate: 6,344 passes (Chromium 1,999, Firefox 1,998, WebKit 1,998), 0 FAIL, 0 skip, 3 stale.

## Built
- `kit/components/carousel/`: class, define file, stylesheet with its token block, manifest (a11y.pattern, `tabStops: 3`, five key lines and eleven keymap rows, two examples, one counter-example). Registered in `kit/components/registry.ts`, linked in `kit/test/index.html`, listed in `kit/test/suite.js`, `STATES` of `kit/test/cases.js` (`carousel: ['focus-visible']`).
- `kit/test/carousel.test.js` (24 tests, one "geometry at 10, 14 and 22px") and `kit/test/beforechange/carousel.js` (19 rows).
- `kit/components/icon/marks.js`: `CARET_RIGHT` exported. The previous control draws it mirrored (CSS `scaleX(-1)`), so one bold path serves both directions and rtl. No caret-left path was typed from memory. `ui-menu-item` keeps its own copy.
- `kit/test/conformance.js`: `shown()` now skips an element inside `[inert]`. An inert slide is not in the accessibility tree, and the gate demanded a node for it.

## How it works
- Slides are the direct children of the author's `[data-part=slides]`. The element creates `prev`, `picker` and `next` after it. The picks are spans with `role=tab`, **not parts**: the validator's created-part rule demands the host be a kit element and a part appear once.
- The selected slide is read as `ui-tabs` reads its tab, from attributes (`value`, `hidden`), never from a property. A written value no slide has is kept.
- A scroll of ours (after a change) is a smooth `scrollBy` held by `hold()`. It ends at a settle whose slide is at the target, or after 1.5 s. A hand scroll is any settle with no scroll of ours under way: the nearest slide to the inline-start edge (by rects) is proposed, reason `drag`; refused or disabled, it is scrolled back. A settle is `scrollend` (present in all three engines here), else 120 ms after the last `scroll`.

## Picks (beyond the plan's words, not confirmed)
- **Ends: stop, no wrap**, for prev, next, Left, Right. At an end prev or next reads `aria-disabled`, keeps its tab stop and focus, and does nothing. The plan names no default; APG wraps. Home and End work.
- A slide's value is its `value` attribute, else its 1-based place among the slides part's children.
- The hand scroll's reason is `drag` (the closest word of `core/change.js`'s closed list); its source reads `programmatic` since a scroll event is no pointer event.
- Slides take `aria-label` "Slide N" (N among the drawn) where they have no label of their own, and the pick is named the same; the kit rewrites only the exact text it wrote, so an author's later label stays (fixed in `docs/loops/carousel-fix/result.md`; it was lost at the next change).
- Timing inputs: a scroll of ours is held at most CAP 1500 ms; QUIET 120 ms after the last scroll where an engine has no scrollend. The dot is half an md icon (`--carousel-dot-size`).
- Role `group` with `aria-roledescription` "carousel" (kinds `group`), the picker `tablist`, the slides `tabpanel`; `aria-live="polite"` and `tabindex="-1"` on the slides part where the author wrote none, so Chromium's keyboard-focusable scrollers do not add a stop.
- Not selected means `inert`, set only where the kit set it. Drawn means no `hidden` attribute and no `display: none` from the slide to the slides part, and no `visibility: hidden`; a hide by a stylesheet is seen at the next change (as in `roving`).
- Reduced motion is read at each scroll by one `matchMedia` line; connect and resize scroll at once.
- No `scroll-snap-stop: always`: it clamps a programmatic jump of two slides to one in all three engines.
- The stylesheet sets `margin: 0` on slides (a `figure`'s margin shifted every snap by 40px).
- Agent actions `setValue` and `select`; `items()` labels are what a screen reader hears ("Slide N" or the slide's label), so `setValue('Slide 2')`.

## Red then green
Each by one mutation of `carousel.js`, all three engines unless said. Overlapping mutations were run together only where each had a test no other could redden.
- Defects found by the first runs: `listen(..., true)` lost the capture (the options are spread), so no settle ever came; `scroll-snap-stop: always` clamped jumps; the figure margin; the picks as parts; the tabpanel name (the gate reads text content, so the slide got an `aria-label`).
- `scrollend` handler removed: hand scroll proposes once, refused hand scroll (both red).
- Refusal's scroll-back removed: refused hand scroll. Disabled guard of the hand scroll removed: same test.
- Own-scroll guard (a settle off the target is ignored) removed: "a settle that is not at the target" (a synthetic `scrollend` in flight).
- Cap timer removed: "a smooth scroll cut short elsewhere" (a script's `scrollTo` mid-flight); the hold would never end.
- Reduced-motion line forced false: the reduced-motion test (it stubs `matchMedia` and reads the `behavior` passed to `scrollBy`).
- rtl branch of the offset removed: "under rtl a slide narrower than the part" (the first rtl test with full-width slides did not redden: both formulas agree there).
- Visibility check removed, `display: none` check removed: the hidden-slide test (hidden, class, style, visibility, wrapper); slides observer emptied: "slides added and removed after connect".
- Property read of `value` instead of the attribute: "slides that are custom elements, defined before or after".
- `!!target` at the ends removed: "Next and Previous… stop at the ends" (listens for a thrown error).
- `press` removed from prev and next: the held Enter and Space test and the Next test.
- Inert removed: the roles test and the Tab test.
- ResizeObserver emptied: "a resize keeps…" (a carousel connected with no layout, then shown).
- Zero-width guard in `#go` was found redundant (no layout gives a zero offset) and removed.

## Not done, not verified
- No `kit/test/cases.js` driver for the reach lines beyond `focus-visible`; the headless line renders the example only.
- The `inert` ownership (an author's own `inert` left alone) is asserted, not mutated. The author-label-after-kit case is untested.
- The hand scroll is a script's `scrollBy`; a real wheel, touch swipe or trackpad flick was never driven (no `drive()` step), nor a real prefers-reduced-motion setting, nor a slide narrower than the part for the last slides.
- Nothing was looked at on screen. The carets' paths are the repo's `CARET_RIGHT`; the mirrored glyph is untested in a picture.
- Colour pairs the carousel draws (edge on paper, dot on paper, accent dot) are not in the colour manifest.
- `docs/STATE.md`, decisions and registers untouched. `site/dist/site.html` is rebuilt (the page is generated).

## Suite cost (fix, 2026-11-23)
The gate was red in three engines with "kit suite timed out after 60s": not a hang, the carousel's 24 tests alone took 20.3 s in Chromium (`?only=carousel`, trusted input through a stand-in `drive`), against well under a second for `ui-tabs`.

**Cause, measured per test (Chromium, before):** nearly every test waited out a real smooth scroll. The component scrolls with `behavior: 'smooth'` unless reduced motion is on, and a smooth scroll takes 300 to 500 ms; `await settle(el)` after each key, click or `value` write waits for it, 20 to 40 times in the file. The slowest: the hidden-slide test 3.3 s (twelve settles), the hand-scroll test 1.9 s (of which 1.5 s was one `hand(el, 'c')` to the slide already shown: no scroll, so no `scrollend`, so the helper sat out its 1.5 s race), the picker keys 1.8 s, the cut-short test 1.7 s (the element's own 1.5 s cap, the only wait that can end that scroll). Not the cause: the component. Its `scrollend` path, its 120 ms quiet (only where an engine has no `scrollend`) and the hold end at once; `settled` resolves when the scroll ends. The component is unchanged.

**What changed (`kit/test/carousel.test.js` only):**
- The file runs with `prefers-reduced-motion: reduce` answered true (a stub of `window.matchMedia`, put back at the end of the file), so the element scrolls at once. `smoothly(fn)` gives the real function back for the tests that prove the smooth path: three quick Nexts, reduced motion, a settle off target, the cut-short scroll, and the rtl narrow slide (instant scroll does not redden the rtl branch in Chromium and Firefox, so it stays smooth).
- The no-op `hand(el, 'c')` is gone (the next line's `scrollBy` is the same check).
- The cut-short test shortens the element's 1.5 s cap to 250 ms with a `setTimeout` stub scoped to the test; the mutation that removes the cap still reddens it. "A settle that is not at the target" scrolls one slide further (to `c`, not `e`), and the quick-Nexts quiet wait is 120 ms, not 300.

**Timings** (the suite page `/kit/test/`, a Playwright script with the check's `drive`, on a machine that ran this suite at 61 s without the carousel, so only the differences carry):
| | Chromium | Firefox | WebKit |
|---|---|---|---|
| carousel file alone, before | 20.3 s | not taken | not taken |
| carousel file alone, after | 3.5 s | 4.0 s | 2.3 s |
| whole page without the carousel (1,620 tests) | 61.6 s | 63.7 s | 48.2 s |
| whole page with it, after (1,644) | 65.3 s | 68.1 s | 50.5 s |
The carousel adds 3.7, 4.4 and 2.3 s. What is left is genuine smooth scrolls: quick Nexts 0.8 s, a settle off target 0.6 to 0.9 s, reduced motion 0.4 to 0.7 s, the rtl narrow slide 0.4 s.

**Mutations rerun after the change** (one at a time, `check --only carousel`, red in all three engines unless noted): `scrollend` handler removed (the hand scroll and the refused hand scroll: two red in each engine), the scroll-back removed (refused hand scroll), reduced-motion line forced false (reduced motion), the rtl branch removed (rtl narrow slide; red only in WebKit while that test scrolled at once, hence it stays smooth), `!!target` removed (ends), `press` removed from prev and next (five tests), the own-scroll guard removed (off-target and cut-short; one test in Firefox), the cap timer removed (cut-short), the hand scroll's disabled guard removed (refused/disabled).
Not rerun: the `display`/visibility mutations, the slides observer, the property read of `value`, the inert and ResizeObserver mutations; none of them touch scrolling, and their tests only changed by the global reduced-motion stub.
