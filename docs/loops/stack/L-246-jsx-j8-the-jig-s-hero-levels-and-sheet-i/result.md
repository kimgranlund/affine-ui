# L-246: JSX J8: the jig's hero, levels and sheet in h()

Status: record.

Built: step J8 of `docs/loops/jsx-core/plan.md`, under D125 and D128.

## What it is

- `kit/blocks/jig/jig.view.js`: `Hero` (a component: an icon at each end unless its pick is "none", and the label as one text node), `Levels` (the seven rows of the container levels' table; each cell a signal) with `LEVEL_NAMES`, `Schematic` (the drawing's `svg`), and three more `examples`.
- `kit/blocks/jig/jig.js`: `$("hero").innerHTML`, `$("levels").innerHTML` and `$("sheet").innerHTML` are gone. The hero and the levels are mounted once (stopped with the block) and `update()` writes their signals; an icon is resized in place and the label is written in its text node. `draw()` builds its shapes with `h()` in the order, and with the attributes in the order, the strings had, and swaps the new svg in whole (the last drawing's scope stops first).
- `kit/test/block-jig.test.js`: three tests.

## Same DOM

Read from the old code in Chromium, Firefox and WebKit, base and with leading "none", trailing lg and the label `A & "B" <c>`: the hero and the levels are byte-equal in the three, and the new page matches them (marker comments stripped). The schematic matched byte for byte in each engine (raw numbers). Its label width is the engine's own (39.16px in Chromium, 39.14 in WebKit), so the pinned copy has every number replaced by `#`: it holds the tags, attribute names and order, classes and text, and the drawn dimensions stay with the schematic tests.

## Proof

- Snapshot test (hero, levels, schematic at the base; hero and schematic with other ends and label) and two identity tests (hero: label node and icon elements kept across a label edit and a size change; levels: every cell's text node kept across a dial move). Under mutation, each red in Chromium, Firefox and WebKit: the hero written by `innerHTML` again (identity test), the levels cells rewritten by `textContent` (cell test), `class="ext"` dropped from one schematic path (snapshot test).
- `--only block-jig,jsx`: 656 passes. `--static`: 518 passes. The whole check: see the report.
- The three new examples go through the validator with the other five (`check` static line).

## Picks, not confirmed

- `Hero` and `Levels` are components used as `h(Hero, props)`, so the mount's scope owns the `computed` inside.
- The hero's and the levels' DOM now holds comment markers (`<!---->`) where a live hole stands, and the hero's `ui-button` holds them; the geometry tests show no box moved.
- The schematic snapshot normalises numbers (above), not per-engine copies.
- `Levels` keeps the row names in the view and `jig.js` still passes its own names in the row arrays (ignored).
- An icon is no longer rebuilt on a size change (it was, by `innerHTML`); the hero is written when its effect runs, a microtask after `update()`.

## Left

- The lists and options (J9), `host.innerHTML` (the panel's own markup), the check lists and the solve rows still use strings; the manifest has no `view` until J9.
