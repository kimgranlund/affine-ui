# L-386 result: the review of L-383, fixed

Status: record.

Each test below was red on the code before the fix (a snapshot with the fix reverted, not the tree), and is green after, in Chromium and Firefox (and WebKit, run apart by hand in headless; the batch owes the locked-screen run).

1. **An unmoved click picks a row** (`select-popup.test.js`, select and combobox at 600 by 300): red in the three engines for the select (value v0 to v2), green for the combobox before and after (it opens on the click, after the release, so no release lands on a row). Fix: `select.js` keeps where the opening press went down and a release at that point picks nothing; a release at another point still picks.
2. **A viewport shorter than eight rows** (same file, 600 by 260 in a frame, End and Home, or 12 and 11 ArrowDown and ArrowUp for the combobox): red in the three engines for both (list 7 to 325, Firefox 145 to 463, of 260). Fix, in both `select.css` and `combobox.css`: `max-height: min(<8 rows>, calc(100dvh - <gap>))`, flush rule too. The list now lies in the viewport (7 to 260) in the three engines and scrolls; where it fits neither below nor above it still slides over the box (finding 1's guard).
3. **Firefox, a select in the dialog block** (`block-dialog.test.js`, select and combobox, centred and as a sheet): red in Firefox only (centred gap 126 for 5). Fix in `blocks/dialog/dialog.css`: centred by auto margins between insets of 0, no transform; the sheet's top is 100%, which puts its middle on the bottom edge, and `translate: 0 -50%` lifts it flush (the sheet kept the translate: no length switches a keyword). Firefox still misplaces a list inside the sheet: pinned (the test goes red when it is fixed), in the dialog manifest. Not a script offset; D174 stands.
4. **WebKit focus tests**: the two next controls are inputs; red in WebKit with a button, green with an input.

## Notes
- dismissable's routes: one test each, select and combobox (Escape, a press outside, a focus move by script), each with focus on another control and the list opened by property. Mutated `escape:false`, `outside:false`, `focus:false` in a snapshot: each turned only its own test red, six runs.
- Box off the left edge: not restored. An area starts at the anchor, and no inset in an area clamps it; the fix is anchor() insets for ltr, a restructure of every popup. Pinned as it is, stated in the manifests.
- CSS-only `direction: rtl`: pinned (placed as ltr, one margin under the box) and stated; `:dir()` reads the attribute.
- Zoom 2 in Firefox: asserts the list lies over the box (gap below 0), not -0.95.
- Sentences: select.css, both manifests, dialog.css, `popup.js` (a missing comment star, the area rule, transform).

## The question (D175): a list opened by property
Measured for select, combobox, popover, menu and date-picker in Chromium and Firefox: every one closes on a focus move (Tab) and from the pointerdown of the page's own opening press; select follows them, nothing changed. WebKit (headless) differs by its own Tab, not by the kit.
