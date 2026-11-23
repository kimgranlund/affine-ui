# carousel: result

Lane for `ui-carousel` of `docs/loops/parity/plan.md` (F3), left out of the views lane (`docs/loops/views/result.md`), 2026-11-23. Built: `ui-carousel`, the APG tabbed carousel with no rotation. Green: `npm run build`, `npm run check:static` and `node scripts/check.mjs --only carousel,tabs,beforechange,conformance,site` (see the report for the line counts). The full check was not run.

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
- Slides take `aria-label` "Slide N" (N among the drawn) where they have no label of their own, and the pick is named the same; the kit rewrites only a label it wrote, so an author who labels a slide after the kit has done so loses the label at the next change (not tested).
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
