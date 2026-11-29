# L-095: the review of L-093 and L-094

Status: done.

The review of L-093 and L-094 (at baa0b14) failed on three findings and left six notes. Two builders built the fixes in parallel. Each group's own record is `result-button.md` (group A) or `result-combobox.md` (group B), with screenshots in `shots/`.

## Built

- **A badge, kbd or spinner in an md button no longer lifts the label off centre (finding 1).** The button's two end pseudo-elements are struts H − 2B tall, so the line box is the control's whatever an inline child holds. An icon or spinner is H − 2B tall, and a `span.badge` or `kbd.kbd` is `inline-flex`, centred by `top: 50%` and a −50% translate. The new test links the pattern sheets in its own markup, because `kit/test/index.html` links none; that gap is why the review's case passed before.
- **A focused button's ring is no longer painted over by its neighbour (finding 2).** L-094 makes a button with an end icon `position: relative`, so it painted over the ring of the button before it in a join or a row with no gap. Now the focused button is raised only when it stands beside a button with an end icon. Raising every `:focus-visible` instead would paint a focused button over the site's sticky header (z-index 1) in Chromium.
- **The multiple combobox's chevron stays on the first line (finding 3).** The chevron is placed absolutely at the end edge of the first line, and the box's end padding keeps its column clear on every line while it is drawn (`:state(affix-end)`). The leading icon stays in the flow. The test runs 0, 1, 2 and 5 chips, with and without an icon, in ltr and rtl, at 10, 14 and 22px, from the narrowest width to wide in S/4 steps, plus a case with the chevron hidden.
- **The review's notes.**
  - The text basis after a leading icon (combobox.css) is now tested; without it an empty box with an icon at 40px takes two lines.
  - `min-width: 0` is deleted: `text-field.css` already sets it and the part has `overflow: hidden`, so the line was dead.
  - `part.scrollLeft = 0` in `text-field.js` is held by a new test: a press in the empty start end scrolls the text back to its start, in ltr and rtl.
  - `button.manifest.ts`'s false sentence is corrected, and a behaviour line names the raise.
  - `docs/model.md:28` and the L-093 result's combobox sentence were corrected by the orchestrator.

## Proof

- Each group's new tests were red on L-094's CSS in Chromium and Firefox, and in WebKit through a Playwright run of the suite page.
- Mutations, each red, then reverted: eleven for the button, eight for the combobox.
- `npm run check:static`: 452 passes, 0 FAIL.
- `node scripts/check.mjs --only block-command,combobox`: 663 passes. One FAIL, WebKit not run: the screen was locked.
- The button run (`--only button,geometry,join,menubar,toggle-group`): 599 passes, with the same WebKit line.

## Picks, not confirmed

- The struts.
- `inline-flex` on the badge and the kbd.
- The raise applied only beside an end-icon button.
- Every line of a multiple combobox ends a slot short of the end edge, not only the first.
- The icon may share line one with only the chevron when the first chip does not fit beside it.
- The slot is given back when a page hides the chevron.

## Left

- An avatar in a button sits 1 to 2.8px below centre.
- At 22px in WebKit, the narrowest empty rtl combobox with an icon has its placeholder touching the chevron.
- WebKit did not run inside `check` (locked screen). The batch covers it.
- Of the combobox builder's nine screenshots, six were not read.
