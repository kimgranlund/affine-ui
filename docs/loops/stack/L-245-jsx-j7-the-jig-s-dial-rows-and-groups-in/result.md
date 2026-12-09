# L-245: JSX J7: the jig's dial rows and groups in h()

Status: record.

Built: step J7 of `docs/loops/jsx-core/plan.md`, under D125 and D128.

## What it is

- `kit/blocks/jig/jig.view.js` (new, DOM-free): `Row` (label, slider, number, hint, "was" line with Reset, and for the override row its hidden reason box), `Group`, `Tune` (the "Fine tuning" disclosure), `ReadLine` (label, formula, `<output>`), and `examples` (five, one per function). It imports only `core/jsx.js` and `core/signals.js`.
- `kit/blocks/jig/jig.js`: the string-built rows, groups, the disclosure and the read-out lines are gone. `place(parent, description)` mounts a description in a fragment, moves its element into the panel (no marker left beside it) and hands the stop to `block.use`, so a disconnect stops it. A read-out is two signals (`text`, `was`); `update()` writes them, so the `<output>`'s text node is written and never replaced. The manifest is unchanged (no `view` yet, J9).
- `kit/test/block-jig.test.js`: two tests, and the pinned snapshot `PANEL_SNAPSHOT`.

## Same DOM

The snapshot is the `#constants` and `#derived` panels of the built jig page as the old code made them, read in Chromium, Firefox and WebKit (byte-equal in the three), one tag a line. The new page matches it in all three, except for the comment markers a live hole leaves (`<!---->`), which the test removes before comparing.

## Proof

- Examples through the validator: `viewProblems` on the real view returns `[]`. Under mutation it is red: `size="huge"` on the `ui-number` (unknown-attribute) and `variant="nope"` on the `ui-button` (enum-value), each on both examples that draw them. Run by a Node script on the manifest with `view` set, since the manifest names none until J9 (the class still holds `innerHTML`, so the real line would stay red on the class).
- Snapshot test, red in three engines under: `title` and `for` swapped on the row's label (attribute order).
- Read-out test (the text node is kept across a dial move, the "was" line shows beside it), red in three engines under: the old write (`output.innerHTML = ...`) put back.
- `--only block-jig,jsx`: 643 passes. `--static`: 517 passes. The whole check: see the report.

## Picks, not confirmed

- A read-out's "was" is a second signal and `<i>` is a function child, so the `<output>` holds comment markers in the DOM; its text is as before.
- The override row's reason box is part of `Row` (`reason` is its accessible name), where it was appended by the script.
- The snapshot is embedded in the test file (45 KB) rather than a file of its own, to stay in the layer's scope.
- A read-out is now written when its effect runs (a microtask after `update()`), not in the same call.
- `place` uses `block.use` to carry the stop; the first build is synchronous.

## Left

- The hero, levels and sheet (J8) and the lists and options (J9) still use `innerHTML`; the manifest has no `view` until J9.
- The snapshot holds the base page at 14px; a moved read-out's `<i>` is held by the second test, not by the snapshot.
