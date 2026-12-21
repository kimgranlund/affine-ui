# L-247: JSX J9: the jig's lists and options in h(); the jig declares its view

Status: record.

Built: step J9 of `docs/loops/jsx-core/plan.md`, under D125 and D128.

## What it is

- `kit/blocks/jig/jig.manifest.ts`: `view: "jig.view.js"`. The view line now reads the jig: its class and view hold no `innerHTML` and the examples pass the validator (1 of 7 blocks has a view).
- `kit/blocks/jig/jig.view.js`: `Options` (keyed `For` by id), `StateLines`, `PlainLines`, `SolveRows`, and `Canvas` with its tabs, roles and sizes; four more `examples` (nine in all).
- `kit/blocks/jig/jig.js`: no `innerHTML` is left. `host.innerHTML` (the stage's canvas, 26 KB, which the plan's file list did not name but the view line refuses) is built detached by `Canvas` and put in with `replaceChildren`; the theme and target options, the check lists, Solve's rows, the import errors and the lint lines are drawn by the view through `fill()` (the last scope stops first, as `draw()` does). `esc`, `ico`, `field`, `typeRow`, `tierBlock`, the `TIER_*` strings and `SIZES` are gone from the class.
- `kit/test/block-jig.test.js`: four tests.

## Same DOM

Read from the old code (a hook on the `innerHTML` setter) and the new in Chromium, Firefox and WebKit, markers stripped: the canvas string, both option lists, the contract, proposed and cross lists, Solve rows for all 31 targets and values "", 40 and 1, import errors, lint lines. All equal per engine (Solve and import text differ between engines by their own numbers and JSON messages, so each engine was compared with itself). The test snapshots hold the engine-equal parts.

## Proof

- Canvas snapshot (26 KB, one tag a line), a list test (options, three check lists, four Solve states, four lint tables, one import error), an identity test (options keep their element per id across a reorder) and an Apply test. Red under mutation in Chromium and Firefox: two attributes swapped on the tab list (canvas), `data-state` renamed (lists), `warn` class dropped (lists), `li` made `p` in the import errors (lists), the option key made new per item (identity), `prop:applyNeed` renamed (Apply).
- The view line is red for a wrong `view` name (`jig.vew.js`) and for one `innerHTML` put back in the class.
- `--only block-jig,jsx`: 620 passes (Chromium and Firefox). `--static`: 518. The whole check: 9,155 passes, green.

## Picks, not confirmed

- The canvas had no example: the validator refuses today's `ui-field` with a `help` and no `label` (`field-needs-label`, `nest-field` in the Layout showcase). With `label` added every other example passes. I kept the markup as it was and left the canvas out of `examples`.
- Options use a keyed `For` over a signal that nothing writes after the first build, so the identity test holds the view, not a jig path.
- A lint, solve or check list is built synchronously and swapped in whole (as `draw()`); a row's Apply is a `prop:applyNeed` function and the jig's delegated click is unchanged.
- The canvas's icon names are written in the view (the jig still registers the paths).

## Left

- `jig/CLAUDE.md` line 47 still says `host.innerHTML = …` (outside this layer's scope).
- WebKit owed to the batch (locked screen); the markup was compared in WebKit by hand, not by the suite.
- `jig.js` line 645's `createElement` for the "none" button and `place()`'s `firstElementChild` remain (not banned by the line).
