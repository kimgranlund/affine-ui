# L-135 result: two theme inputs

Status: record.

## What changed

- Control group: constants `--end-cell-share` (1) and `--end-empty-share` (0.5), derived `--end-cell` and `--end-empty` (share × H, `4F − 26` and `2F − 13`), each with a manifest entry and guidance.
- Type group: constants `--label-case` (`none`) and `--label-tracking` (`0em`).
- `ui-button` reads them at md and sm: cell = share × its own height − 2B, empty end = share × height − B; `text-transform` and `letter-spacing` / `text-indent` through `--_button-text-transform` and `--_button-letter-spacing`. Its own `--button-cell-width`, `--button-end-width`, `--button-sm-*`, `--button-letter-spacing` and the new `--button-text-transform` still win. With no input every box is what it was.
- `kit/test/button-theme-inputs.test.js` (in `suite.js`): five tests at 10, 14 and 22px: defaults, shares on a scope (whole at md), the button's own properties winning, case and tracking, own properties winning over them. Red with the reads removed from `button.css`, green with them.
- `scripts/check.mjs`: two fixture lines in the themes part: a theme with shares 1.5 and 1 passes the wholeness line; one with 0.25 fails on `--end-cell` and `--end-empty`.
- Jig: two dials (control group, "Button cell ƒ", "Button end ƒ", step 0.5). The case is a keyword and gets none; the tracking got none either (an em length the dial's px and factor units do not carry).
- Prototype `prototypes/densities/`: Capitals and Wider set the constants on each scope; its findings say the inputs exist.

## Picks, not confirmed

- Names: `--end-cell-share`, `--end-empty-share` ("cell" and "end" are D85 and D86's words), derived `--end-cell` and `--end-empty`; `--label-case`, `--label-tracking`. The button's new property `--button-text-transform`.
- The button reads the shares against its own height (so a set `--button-height` and the sm height are followed); the derived tokens are read by no stylesheet and exist so a theme's share is held whole.
- Scope of reading: the button only; each manifest note says the other end-cell controls keep H and H / 2.
- `--button-letter-spacing` now defaults to `var(--label-tracking, 0em)` (was `0px`); computed, the same.
- The type guidance entry's kind is `input` (the tracking is a length, not a keyword).

## What a page sees

Nothing, by default.
