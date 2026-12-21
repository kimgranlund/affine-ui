# L-222 result: Fit M1, kit/core/fit.js with ui-list as its first consumer

Status: record.

Built: `kit/core/fit.js` (`fit(host, options)` and `lengths(el)`, header as the plan's contract), `ui-list` on it (its own ResizeObserver and MutationObserver gone; a `scrolled` signal bumped by its scroll listener and key handler; the 0.5 allowance stays in the list; its teardown of `tabindex` and `data-tabindex` stays, since the fit writes nothing on cleanup), the list's header comment and manifest sentence, `kit/CLAUDE.md` (core line, Timing line, two in-place edits), `kit/test/fit.test.js` (new, in `suite.js`), two tests in `kit/test/list.test.js`.

Tests, last run: `--only fit` 539 passes, `--only list` 575 (before the fit file was added), `--static` 497, each three engines green.

Reds, each mutation applied alone to `fit.js`, three engines each unless named (logs in the session scratchpad `m1/`):
- box guard dropped (`box && !drawn` to false): the no-box test.
- `lengths()` on `offsetWidth`: the quarter-pixel sweep. On a rect: the scale test and the zoom test, both red in Chromium, Firefox and WebKit (the plan said zoom Chromium and WebKit only; Firefox is red too).
- second read dropped: the bistable test and the no-box test (a changed verdict reads twice).
- the host's RO off: the no-box, trigger and settled tests; another element's RO off, childList, characterData, each of class, style and hidden, `when`, `loadingdone`: the trigger test (one mutation each).
- hold dropped: the settled test and the writes test (the async neutral).
- cleanup that leaves the frame and the alive check out: the settled test (a removed host with a pending frame writes; its fixture throws).
- the take-back of the fit's own records dropped: an endless microtask loop, so the suite times out in the three engines (red by hang, not by an assertion; the cap in the fixture's read does not end it).
- a page write during an async neutral not refitting: the writes test.
- the RO's snapshot filter dropped (every delivery refits): the no-box and bistable tests.
- `list.js`: both new list tests are red on the old `list.js` in the three engines (the inline span's text in place, the hidden parent), green on the new.

Picks, not confirmed:
- A first verdict is read once (no earlier verdict to go back to); a verdict that changes is read twice. So "one read on show" is one read for a first show and two where the verdict differs from the last (the no-box test holds 1, then 3 after a re-show at another width). The plan's text "one read" and its second-read rule disagree; the header is followed.
- The `visibility` route reads while hidden (a box), as the header says, not never, as the Proof says.
- Verdicts are the same by `Object.is` or by plain objects and arrays with the same entries; the list's verdict is `{ over, start, end }`.
- A size seen by the RO is a trigger only when `lengths()` of the host and `observe()` differ from the last fit's snapshot; a hidden fit sets it to unknown so the next delivery refits.
- A trigger heard during a pending fit sets one more fit, at most four in a row.
- The sweep fixture is 0.25px steps at 10px text (the plan's "quarters").
- The fonts event is `document.fonts` `loadingdone`; with the document hidden a pending frame becomes a task.

Found:
- `content-visibility: hidden` un-hiding delivers a ResizeObserver entry in all three engines (the late-show test passes with the host's own RO the only trigger there); L-215's open question is answered for these engines.
- Under `zoom`, computed border widths are snapped to device pixels (1.3px reads 1.333 at .75), so the zoom fixture has no border; padding and size agree with the twin.

Left (unheld): `inline: true` (the IntersectionObserver) has no fixture; M2 builds the button on it. The hidden-document path (a task instead of a frame, `visibilitychange`) is untested. `lengths()` takes no scrollbar out of `inside`. A first verdict that is bistable ends in the first state it read, not the stable one.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **Fit (D129):** `kit/core/fit.js` measures in one coordinate space and gives no verdict without a box; on it `ui-list` (L-222), the button's marks (L-223, fixing L-216's flip), the composer's drop (L-224), `block-index`'s stage (L-225), the popup's step width (L-226; L-249 corrected its zoom test, which had passed for nothing alone); L-248 writes after every read under `neutral`.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-222 to L-249 (at green-99)** passed six and failed L-223: each refit turns the public `:state(icon-end)` off and on, so a page's animation keyed to it restarts (at rest with a spinning end icon, 17 times in 2 s in Firefox, 2 in Chromium and WebKit, 0 before), through `fit`'s inline observer `threshold: [0, 1]`. Notes: `fit.js` has no try/finally (a throw stops it for good and leaves `settled` pending), three of its lines and others in the list, composer and `block-index` are unheld, the popup test's comparisons pass on NaN in Firefox, and two sentences. Built in L-254 (the button's read toggles a private `:state(pinned)` that the pin's CSS keys on, never `icon-end`; the default threshold; a try/finally; five fit tests) and L-255 (the list, composer, `block-index` and popup lines held, the popup's NaN red in three engines). Picks, not confirmed: `pinned` as a state, the adapter's skip. Left: a page transition on a length the pin sets can still restart. Not reviewed.
