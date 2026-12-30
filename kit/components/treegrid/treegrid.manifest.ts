import { defineComponent } from '../../manifest.ts';

const body = '<tr data-value="kit"><td>kit</td><td>Folder</td><td data-figure>3</td></tr><tr aria-level="2" data-value="core"><td>core</td><td>Folder</td><td data-figure>2</td></tr><tr aria-level="3"><td>roving.js</td><td>Module</td><td data-figure>9</td></tr><tr aria-level="3"><td>signals.js</td><td>Module</td><td data-figure>7</td></tr><tr aria-level="2"><td>catalog.md</td><td>Text</td><td data-figure>40</td></tr><tr><td>README.md</td><td>Text</td><td data-figure>1</td></tr>';
const files = (expanded: string, cls = 'index') => `<ui-treegrid aria-label="Files"${expanded ? ` expanded="${expanded}"` : ''}><table class="${cls}"><thead><tr><th>Name</th><th>Kind</th><th data-figure>Size</th></tr></thead><tbody>${body}</tbody></table></ui-treegrid>`;
const closed = files('');
const open = files('kit');
const first = 'tbody tr:nth-child(1) td:nth-child(1)';
const row = (n: number) => `tbody tr:nth-child(${n})`;

/** <ui-treegrid>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "treegrid",
  tag: "ui-treegrid",
  class: "UITreegrid",
  base: "UIElement",
  file: "treegrid.js",
  css: "treegrid.css",
  kinds: ["control"],
  summary: "The APG treegrid on the author's own table: body rows in levels that open and close, each row focusable, with ui-grid's cells and keys beside.",
  use: "A table whose rows nest and open level by level, with columns beside the hierarchy: files with sizes, a budget by category.",
  status: "experimental",
  props: [
    { name: "expanded", type: "string", default: "", note: "The keys of the open parent rows, space-separated: a row's key is its data-value, else its first cell's text, with each run of white space as one -. A parent whose key is empty never opens; two parents with one key open together.", purpose: "state" },
  ],
  children: [
    { part: "", by: "author", what: "One native <table>, drawn by a table pattern or the page. Each body row's aria-level gives its level (none is 1); a row is a parent when the next one is deeper. Its cells may hold links and kit controls, each reached by Enter.", accepts: ["table", "a", "action", "control", "form-control"], count: "one" },
  ],
  effects: [
    { on: "*", does: "As ui-grid, with role treegrid on the table; on every body row writes aria-level (1 where there is none), data-level (the level, at most 8, which the stylesheet indents by), aria-setsize, aria-posinset, aria-expanded on a parent, data-folded on a row under a closed parent, which is then not drawn, and a roving tabindex (-1, or 0 on the one stop) on each drawn body row, which takes focus" },
  ],
  events: [
    { name: "beforechange", when: "Before `expanded` changes from a gesture or an action, with reason `press` (Right, Left, a click on a caret) or `imperative` (expand, collapse, toggle). Cancel it to refuse: the row stays as it was.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "When a row opens or closes, from a person, an action or an agent." },
    { name: "change", when: "As input." },
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--control-gutter", "--control-icon-sm", "--control-slot"],
  colors: ["--color-muted"],
  properties: [
    { name: "--treegrid-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "Drawn on the focused cell or row while focus is visible." },
    { name: "--treegrid-focus-offset", default: "0px", note: "On the element's own edge by default; a negative value draws it inside, where a clipping ancestor or a neighbour cannot cover it." },
    { name: "--treegrid-indent", default: "calc(var(--control-slot, 1.5em) + var(--control-gutter, 0.4375em))", note: "How far each level moves the first cell's content in." },
    { name: "--treegrid-toggle-size", default: "var(--control-slot, 1.5em)", note: "The box at the start of a body row's first cell that holds the caret." },
    { name: "--treegrid-caret-size", default: "var(--control-icon-sm, 1em)" },
    { name: "--treegrid-caret-inset", default: "calc((var(--_treegrid-toggle-size) - var(--_treegrid-caret-size)) / 2)", note: "Centres the caret in its box." },
    { name: "--treegrid-gap", default: "var(--control-gutter, 0.4375em)", note: "Between the caret's box and the cell's text." },
    { name: "--treegrid-caret-color", default: "var(--color-muted, dimgray)" },
    { name: "--treegrid-expanded-caret-rotate", default: "90deg" },
  ],
  a11y: {
    role: "treegrid (on the table; rows and cells take row, gridcell, columnheader and rowheader)",
    name: "aria-label or aria-labelledby on the element, copied onto the table when it has none of its own.",
    keys: [
      "Right on a closed parent row opens it; on an open parent or a leaf row it moves to the row's first cell",
      "Left on an open parent row closes it; on any other row it moves to its parent row",
      "Enter on a parent row opens or closes it",
      "Down and Up on a row move to the next and previous shown row; Home and End to the first and last",
      "Right on a closed parent's first cell opens it; elsewhere Right moves to the next cell",
      "Left on a row's first cell moves to the row",
      "Down and Up move to the cell in the same column of the next and previous shown row",
      "Home, End, Ctrl+Home, Ctrl+End, Page Down and Page Up move as in a grid",
      "Enter moves into the control a cell holds; Escape moves back to the cell",
    ],
    apgPattern: { name: "Treegrid", url: "https://www.w3.org/WAI/ARIA/apg/patterns/treegrid/" },
    tabStops: 1,
    keymap: [
      { says: "Right on a closed parent row opens it; on an open parent or a leaf row it moves to the row's first cell", start: row(1), keys: ["ArrowRight"], expect: { focus: row(1), attrs: { [row(1)]: { "aria-expanded": "true" }, [row(2)]: { "data-folded": null } }, changes: 1 } },
      { says: "Right on a closed parent row opens it; on an open parent or a leaf row it moves to the row's first cell", markup: open, start: row(1), keys: ["ArrowRight"], expect: { focus: first, changes: 0 } },
      { says: "Right on a closed parent row opens it; on an open parent or a leaf row it moves to the row's first cell", start: row(6), keys: ["ArrowRight"], expect: { focus: "tbody tr:nth-child(6) td:nth-child(1)", changes: 0 } },
      { says: "Left on an open parent row closes it; on any other row it moves to its parent row", markup: open, start: row(1), keys: ["ArrowLeft"], expect: { focus: row(1), attrs: { [row(1)]: { "aria-expanded": "false" }, [row(2)]: { "data-folded": "" } }, changes: 1 } },
      { says: "Left on an open parent row closes it; on any other row it moves to its parent row", markup: open, start: row(5), keys: ["ArrowLeft"], expect: { focus: row(1), changes: 0 } },
      { says: "Enter on a parent row opens or closes it", start: row(1), keys: ["Enter"], expect: { focus: row(1), attrs: { [row(1)]: { "aria-expanded": "true" } }, changes: 1 } },
      { says: "Enter on a parent row opens or closes it", markup: open, start: row(1), keys: ["Enter"], expect: { focus: row(1), attrs: { [row(1)]: { "aria-expanded": "false" } }, changes: 1 } },
      { says: "Down and Up on a row move to the next and previous shown row; Home and End to the first and last", start: row(1), keys: ["ArrowDown"], expect: { focus: row(6) } },
      { says: "Down and Up on a row move to the next and previous shown row; Home and End to the first and last", markup: open, start: row(5), keys: ["ArrowUp"], expect: { focus: row(2) } },
      { says: "Down and Up on a row move to the next and previous shown row; Home and End to the first and last", markup: open, start: row(2), keys: ["End"], expect: { focus: row(6) } },
      { says: "Down and Up on a row move to the next and previous shown row; Home and End to the first and last", markup: open, start: row(5), keys: ["Home"], expect: { focus: row(1) } },
      { says: "Right on a closed parent's first cell opens it; elsewhere Right moves to the next cell", start: first, keys: ["ArrowRight"], expect: { focus: first, attrs: { [row(1)]: { "aria-expanded": "true" }, [row(2)]: { "data-folded": null } }, changes: 1 } },
      { says: "Right on a closed parent's first cell opens it; elsewhere Right moves to the next cell", markup: open, start: first, keys: ["ArrowRight"], expect: { focus: "tbody tr:nth-child(1) td:nth-child(2)", changes: 0 } },
      { says: "Left on a row's first cell moves to the row", markup: open, start: first, keys: ["ArrowLeft"], expect: { focus: row(1), attrs: { [row(1)]: { "aria-expanded": "true" } }, changes: 0 } },
      { says: "Left on a row's first cell moves to the row", markup: open, start: "tbody tr:nth-child(5) td:nth-child(1)", keys: ["ArrowLeft"], expect: { focus: row(5), changes: 0 } },
      { says: "Down and Up move to the cell in the same column of the next and previous shown row", start: "tbody tr:nth-child(1) td:nth-child(2)", keys: ["ArrowDown"], expect: { focus: "tbody tr:nth-child(6) td:nth-child(2)" } },
      { says: "Down and Up move to the cell in the same column of the next and previous shown row", markup: open, start: "tbody tr:nth-child(5) td:nth-child(2)", keys: ["ArrowUp"], expect: { focus: "tbody tr:nth-child(2) td:nth-child(2)" } },
      { says: "Down and Up move to the cell in the same column of the next and previous shown row", markup: open, start: "tbody tr:nth-child(1) td:nth-child(1)", keys: ["ArrowUp"], expect: { focus: "thead tr th:nth-child(1)" } },
      { says: "Home, End, Ctrl+Home, Ctrl+End, Page Down and Page Up move as in a grid", markup: open, start: "tbody tr:nth-child(2) td:nth-child(2)", keys: ["End"], expect: { focus: "tbody tr:nth-child(2) td:nth-child(3)" } },
      { says: "Home, End, Ctrl+Home, Ctrl+End, Page Down and Page Up move as in a grid", markup: open, start: "tbody tr:nth-child(2) td:nth-child(2)", keys: ["Control+End"], expect: { focus: "tbody tr:nth-child(6) td:nth-child(3)" } },
      { says: "Enter moves into the control a cell holds; Escape moves back to the cell", markup: open.replace('<td>catalog.md</td>', '<td><a href="#catalog">catalog.md</a></td>'), start: "tbody tr:nth-child(5) td:nth-child(1)", keys: ["Enter"], expect: { focus: "a[href='#catalog']" } },
      { says: "Enter moves into the control a cell holds; Escape moves back to the cell", markup: open.replace('<td>catalog.md</td>', '<td><a href="#catalog">catalog.md</a></td>'), start: "tbody tr:nth-child(5) td:nth-child(1)", before: ["Enter"], keys: ["Escape"], expect: { focus: "tbody tr:nth-child(5) td:nth-child(1)" } },
    ],
  },
  example: closed,
  examples: [
    { title: "Two levels open, on the table pattern", markup: files('kit core', 'table') },
  ],
  rules: [
    { id: "needs-name", text: "A treegrid has no name of its own: give it aria-label or aria-labelledby." },
  ],
  counterExamples: [
    { title: "A treegrid with no name", markup: "<ui-treegrid><table class=\"index\"><tbody><tr><td>kit</td></tr></tbody></table></ui-treegrid>", breaks: "needs-name", fix: "<ui-treegrid aria-label=\"Files\"><table class=\"index\"><tbody><tr><td>kit</td></tr></tbody></table></ui-treegrid>" },
  ],
  behaviour: [
    "Everything ui-grid's manifest says holds for the cells: one tab stop (here on a cell or a body row), drawn rows and cells only, controls in cells reached by Enter, a focused cell revealed, focus kept when a focused cell's row goes, Right and Left mirrored under rtl. A focused body row that the author removes or hides by a script gives focus to the row now at its place, else the one before (ui-grid's recovery); one folded by a parent closing gives it to the parent row (below).",
    "Rows first, cells too: each drawn body row takes focus, and its ring is drawn on its own edge; the tab stop is the row or cell last focused, else the header's first cell. On a row Right and Left open, close and climb, and Enter opens or closes a parent (once while held); Down, Up, Home, End, Page Down and Page Up move by rows. On a row's first cell Right still opens a closed parent and Left goes back to the row: it no longer closes or climbs. In any other cell the keys are a grid's.",
    "A row under a closed parent is marked data-folded and not drawn, and is never focused, even where a page's own CSS draws it; when a parent closes by a key, a click, an action or a property write while focus is on a row under it or in one of its cells, focus moves to the parent row (the nearest row above that is still shown). aria-setsize and aria-posinset count folded rows, not rows the author hid.",
    "A pointer's click in a parent's caret box (the start of its first cell) opens or closes it; elsewhere a click only focuses the cell. A script's click() opens nothing.",
    "The first cell of each body row starts with a caret box (a ::before) a slot wide and a gutter from the text; each level moves it in by a slot and a gutter, up to level 8; a row deeper than 8 keeps level 8's indent (by data-level, which the element writes).",
    "The caret sits on the middle of the first cell's label in the cell's own font, whatever else the line holds (a button, an avatar). A label set larger than its cell (a span with its own font-size) sits off its caret, by 1.6 to 4.6px for a 1.5em label at 10 to 22px text and more for a larger one: to size a first cell's label, set the size on the cell, not on a span in it.",
    "Where scripting is on, a row under a closed parent is not drawn before the script runs when expanded names no key; a page without scripting shows every row. With a key, every row is drawn until the script runs.",
    "An agent's expand, collapse and toggle take a row's key or its first cell's text; items lists the parent rows.",
  ],
  decisions: {
    "behaviour.Rows first, cells": ["D69: treegrid-cells, the user, 2026-11-24", "L-043: a reading of \"Left from a first cell back to its row\""],
    "properties.--treegrid-focus-offset": ["D66"],
    "behaviour.The caret sits": ["D99"],
  },
});
