import { definePattern } from '../../manifest.ts';

/** <table class="table">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "table",
  summary: "A native table drawn as a ruled sheet: a line rule under every cell, figures end-aligned in the mono face with tabular numerals, a Phosphor caret on a sortable heading and a grabber on a movable one.",
  use: "For data a person reads across and compares: figures in columns under a header row, with the sortable headings marked.",
  avoid: [
    { when: "The rows are named entries a person scans and opens, one link a row", instead: "table.index", why: "The index keeps every row one control tall, flush with the sheet's text." },
  ],
  status: "experimental",
  element: "table",
  selector: "table.table",
  css: "table.css",
  script: null,
  exports: [],
  children: [
    { part: "", by: "author", what: "A native table's own parts: an optional caption first, a thead of th cells (scope=\"col\"), a tbody. Mark a numeric column's cells data-figure (th and td). Mark a sortable heading aria-sort=\"ascending\", \"descending\" or \"none\" and put one native button in it, holding the heading's label (the pattern draws the caret beside the button, up, down, or up and down for none; the page does the sorting, on the button's click). Mark a heading data-grab to show a grabber at its start (a look only: the page supplies the drag, and with it a keyboard way to move a column, WCAG 2.5.7). A cell may hold a span.badge." },
  ],
  tokens: ["--control-border", "--control-gutter", "--control-icon-sm", "--type-line-body", "--control-margin", "--control-row-gap", "--control-text-edge"],
  colors: ["--color-faint", "--color-ink", "--color-line", "--color-muted"],
  properties: [
    { name: "--pattern-table-border-width", default: "var(--control-border, 1px)" },
    { name: "--pattern-table-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-table-padding-block", default: "var(--control-margin, 0.4375em)", note: "Above and below the text of a cell." },
    { name: "--pattern-table-line-height", default: "var(--type-line-body, 1.5em)", note: "A cell's line: the body line of its scope, so a row is as tall inside a .scope as under a root of that size." },
    { name: "--pattern-table-padding-inline", default: "var(--control-text-edge, 0.875em)", note: "At each side of a cell." },
    { name: "--pattern-table-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-table-head-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-table-head-font-weight", default: "500" },
    { name: "--pattern-table-sorted-fg", default: "var(--color-ink, black)", note: "The sorted heading's text." },
    { name: "--pattern-table-caret-fg", default: "currentcolor", note: "A sorted heading's caret: the heading's own colour (ink), so it follows the text, and is CanvasText under forced colours." },
    { name: "--pattern-table-caret-idle-fg", default: "var(--color-faint, darkgray)", note: "The up-and-down caret of a sortable heading that is not sorted (aria-sort=\"none\")." },
    { name: "--pattern-table-caret-size", default: "var(--control-icon-sm, 1em)", note: "The caret's box, a square: the heading's font size, a little under its line." },
    { name: "--pattern-table-caret-gap", default: "var(--control-gutter, 0.4375em)", note: "Between the heading's text and its caret." },
    { name: "--pattern-table-grab-fg", default: "var(--color-muted, dimgray)", note: "The grabber of a heading marked data-grab." },
    { name: "--pattern-table-grab-gap", default: "var(--control-gutter, 0.4375em)", note: "Between the grabber and the heading's text." },
    { name: "--pattern-table-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "The ring of a sortable heading's button while it has keyboard focus." },
    { name: "--pattern-table-focus-offset", default: "0px" },
    { name: "--pattern-table-caption-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-table-caption-gap", default: "var(--control-row-gap, 0.875em)", note: "Between the caption and the table." },
    { name: "--pattern-table-figure-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)", note: "--font-mono is set by tokens/fonts.css; without it the system mono face." },
  ],
  a11y: { role: "table", name: "From the caption, or aria-label.", keys: [] },
  example: "<table class=\"table\"><caption>Settings</caption><thead><tr><th scope=\"col\" data-grab aria-sort=\"ascending\"><button type=\"button\">Name</button></th><th scope=\"col\" aria-sort=\"none\"><button type=\"button\">Status</button></th><th scope=\"col\" data-figure aria-sort=\"descending\"><button type=\"button\">Default</button></th></tr></thead><tbody><tr><td>size</td><td><span class=\"badge\" data-tone=\"accent\">New</span></td><td data-figure>14</td></tr><tr><td>density</td><td><span class=\"badge\">Stable</span></td><td data-figure>1.5</td></tr></tbody></table>",
  examples: [
    { title: "A sortable heading with keyboard focus", state: "focus-visible", markup: "<table class=\"table\"><caption>Settings</caption><thead><tr><th scope=\"col\" aria-sort=\"ascending\"><button type=\"button\">Name</button></th><th scope=\"col\" data-figure>Default</th></tr></thead><tbody><tr><td>size</td><td data-figure>14</td></tr></tbody></table>" },
  ],
  rules: [
    { id: "sortable-heading-holds-button", text: "A heading marked aria-sort holds one button and nothing else: the button's text is the heading's name, the caret is drawn beside it by the pattern, and the button is the heading's one Tab stop, pressed by Enter and Space (the APG sortable table). A heading with a caret and no button cannot be reached or pressed from the keyboard." },
  ],
  counterExamples: [
    { title: "A sortable heading with no button", markup: "<table class=\"table\"><caption>Settings</caption><thead><tr><th scope=\"col\" aria-sort=\"ascending\">Name</th></tr></thead><tbody><tr><td>size</td></tr></tbody></table>", breaks: "sortable-heading-holds-button", fix: "<table class=\"table\"><caption>Settings</caption><thead><tr><th scope=\"col\" aria-sort=\"ascending\"><button type=\"button\">Name</button></th></tr></thead><tbody><tr><td>size</td></tr></tbody></table>" },
  ],
  notes: [
    "The rule under a cell is the whole structure: no box, no shadow, no zebra. The header row has the same rule.",
    "A sortable heading's button is a native button reset to the heading's own text (no box, no ground, its font, colour and line), so a heading's box and the row's height are the same with or without it; the caret and the grabber stay on the th, either side of the button, and are not in its name. The pattern uses a native button, as the toast does, and not ui-button: a ui-button is a control H tall with end cells, which would grow the head row.",
    "A caret is a CSS mask of Phosphor's bold path, not a character, so it is not in the heading's name. A heading with no aria-sort shows none. The pattern sorts nothing and moves nothing.",
    "data-grab is the name of the look: the grabber and a grab cursor on the heading. The pattern does not move a column; the page supplies the drag and a keyboard way to do the same (WCAG 2.5.7).",
    "A cell with a vertical mark only (a badge) is as tall as its padding and the badge: no row height is set.",
    "A table is as wide as its columns need, and the pattern never makes it scroll: some engines tie a table's role to its display. One wider than its line (six columns at 380px and 14px text) makes the page scroll sideways, so the page puts it in a box of its own that scrolls sideways and pads by a focus ring's reach, as the sheet's body and the demo's wide boxes do.",
  ],
});
