# L-092 group 2: block-command at 10px

Status: record.

Both failures were wrong test expectations, not wrong CSS; only `kit/test/block-command.test.js` changed.

1. "The field's text ends before the close part" (10px). The fixture's close button held the text "X", so it was a three-column text button (two empty ends of H / 2 and the letter), 0.08px wider than the H the field's close room (`H + S`) is made for. The manifest says the close part is an icon-only button, one cell H wide. The fixture now holds `<ui-icon name="x">`; the CSS stands.
2. "One gap between the label's cut and the end part" (10px, expected 1 got 0). The end part is a cell: its content sits M inside its own box (docs/model.md "End cells"), and `ui-option:state(end)` sets the flex gap to 0 on purpose. The gap seen is the label's cut to the end part's content, M = `--gutter`; the test now measures to `e.left + paddingLeft`. No change to `kit/components/option/`.
