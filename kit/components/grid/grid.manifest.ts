import { defineComponent } from '../../manifest.ts';

const row = (n: number) => `<tr><td>${n}</td><td>loop/${n}</td><td data-figure>${n % 60}s</td></tr>`;
const table = (rows: string) => `<ui-grid aria-label="Builds"><table class="table"><thead><tr><th>Build</th><th>Branch</th><th data-figure>Time</th></tr></thead><tbody>${rows}</tbody></table></ui-grid>`;
const builds = table([412, 411, 410].map(row).join(''));
const long = table(Array.from({ length: 14 }, (_, i) => row(420 - i)).join(''));
const links = table('<tr><td>412</td><td><a href="#b412">main</a></td><td data-figure>62s</td></tr><tr><td>411</td><td><a href="#b411">loop/grid</a></td><td data-figure>58s</td></tr><tr><td>410</td><td><a href="#b410">loop/tree</a></td><td data-figure>70s</td></tr>');
const mid = "tbody tr:nth-child(2) td:nth-child(2)";

/** <ui-grid>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "grid",
  tag: "ui-grid",
  class: "UIGrid",
  base: "UIElement",
  file: "grid.js",
  css: "grid.css",
  kinds: ["control"],
  summary: "The APG data grid on the author's own table: one tab stop, and the arrow keys move between its cells. It adds no look but the focused cell's ring.",
  use: "A table a person moves around cell by cell from the keyboard, or whose cells hold controls: a results sheet, a list of builds with actions.",
  avoid: [
    { when: "The person only reads the rows and columns, and no cell holds a control", instead: "a native <table class=\"table\">", why: "A grid makes the table one Tab stop that the arrow keys move cell by cell: a table that is only read needs neither." },
  ],
  status: "experimental",
  props: [],
  children: [
    { part: "", by: "author", what: "One native <table>, drawn by a table pattern (table.table, table.index) or the page. Its cells may hold links and kit controls, each reached by Enter.", accepts: ["table", "a", "action", "control", "form-control"], count: "one" },
  ],
  effects: [
    { on: "*", does: "Writes role grid on the table, row on each row, and gridcell, columnheader or rowheader on each cell, where the author wrote no role; copies its own aria-label and aria-labelledby onto a table that has no name; gives every drawn cell a tabindex, one of them 0, and no undrawn cell a 0; and gives every control inside a cell tabindex -1, unless the author wrote its tabindex" },
  ],
  events: [],
  states: [],
  provides: [],
  consumes: [],
  tokens: [],
  colors: [],
  properties: [
    { name: "--grid-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "Drawn on the focused cell while focus is visible." },
    { name: "--grid-focus-offset", default: "0px", note: "On the element's own edge by default; a negative value draws it inside, where a clipping ancestor or a neighbour cannot cover it." },
  ],
  a11y: {
    role: "grid (on the table; rows and cells take row, gridcell, columnheader and rowheader)",
    name: "aria-label or aria-labelledby on the element, copied onto the table when it has none of its own.",
    keys: [
      "Right and Left move to the next and previous cell in the row",
      "Down and Up move to the cell in the same column of the next and previous row",
      "Home and End move to the first and last cell of the row",
      "Ctrl+Home and Ctrl+End move to the first cell of the first row and the last cell of the last row",
      "Page Down and Page Up move ten rows down and up",
      "Enter moves into the control a cell holds; Escape moves back to the cell",
    ],
    apgPattern: { name: "Grid", url: "https://www.w3.org/WAI/ARIA/apg/patterns/grid/" },
    tabStops: 1,
    keymap: [
      { says: "Right and Left move to the next and previous cell in the row", start: mid, keys: ["ArrowRight"], expect: { focus: "tbody tr:nth-child(2) td:nth-child(3)" } },
      { says: "Right and Left move to the next and previous cell in the row", start: mid, keys: ["ArrowLeft"], expect: { focus: "tbody tr:nth-child(2) td:nth-child(1)" } },
      { says: "Down and Up move to the cell in the same column of the next and previous row", start: mid, keys: ["ArrowDown"], expect: { focus: "tbody tr:nth-child(3) td:nth-child(2)" } },
      { says: "Down and Up move to the cell in the same column of the next and previous row", start: mid, keys: ["ArrowUp"], expect: { focus: "tbody tr:nth-child(1) td:nth-child(2)" } },
      { says: "Home and End move to the first and last cell of the row", start: mid, keys: ["Home"], expect: { focus: "tbody tr:nth-child(2) td:nth-child(1)" } },
      { says: "Home and End move to the first and last cell of the row", start: mid, keys: ["End"], expect: { focus: "tbody tr:nth-child(2) td:nth-child(3)" } },
      { says: "Ctrl+Home and Ctrl+End move to the first cell of the first row and the last cell of the last row", start: mid, keys: ["Control+Home"], expect: { focus: "thead th:nth-child(1)" } },
      { says: "Ctrl+Home and Ctrl+End move to the first cell of the first row and the last cell of the last row", start: mid, keys: ["Control+End"], expect: { focus: "tbody tr:nth-child(3) td:nth-child(3)" } },
      { says: "Page Down and Page Up move ten rows down and up", markup: long, start: mid, keys: ["PageDown"], expect: { focus: "tbody tr:nth-child(12) td:nth-child(2)" } },
      { says: "Page Down and Page Up move ten rows down and up", markup: long, start: "tbody tr:nth-child(13) td:nth-child(2)", keys: ["PageUp"], expect: { focus: "tbody tr:nth-child(3) td:nth-child(2)" } },
      { says: "Enter moves into the control a cell holds; Escape moves back to the cell", markup: links, start: mid, keys: ["Enter"], expect: { focus: "a[href='#b411']" } },
      { says: "Enter moves into the control a cell holds; Escape moves back to the cell", markup: links, start: mid, before: ["Enter"], keys: ["Escape"], expect: { focus: mid } },
    ],
  },
  example: builds,
  examples: [
    { title: "Cells that hold links, on the index pattern", markup: links.replace('class="table"', 'class="index"') },
  ],
  rules: [
    { id: "needs-name", text: "A grid has no name of its own: give it aria-label or aria-labelledby." },
  ],
  counterExamples: [
    { title: "A grid with no name", markup: "<ui-grid><table class=\"table\"><tbody><tr><td>412</td></tr></tbody></table></ui-grid>", breaks: "needs-name", fix: "<ui-grid aria-label=\"Builds\"><table class=\"table\"><tbody><tr><td>412</td></tr></tbody></table></ui-grid>" },
  ],
  behaviour: [
    "Focus is on a cell (gridNav, focus mode): the grid's one tab stop is the cell last focused, else the first. The header row is a row like the others. Keys from inside a cell's control are the control's.",
    "Only drawn rows and cells are reached: a row or cell that is hidden (the attribute, display: none, visibility hidden or collapse), or inside a hidden or undrawn element, is passed over. A hide by a script (the hidden attribute, a style or a class on the table, a row or a cell) is seen at once; a hide by a stylesheet rule or a media query changes no attribute and is unseen until the next key, focus or such change, so if it hides the row holding the tab stop, Tab skips the grid till then. A row moved with the focused cell in it (a sort) keeps the focus on that cell. When the focused cell, the one holding the focused control, or a focused row (a subclass's that takes focus, ui-treegrid's), is hidden or removed, focus moves to the cell at the same row and column of what is drawn now: for a row, the row now at its place, else the one before.",
    "Every way a cell takes focus (a key, a click, Escape, focus coming back) scrolls it into view inside each scrolling box around it and then the page, on both axes, by the least that shows it; the ring is inside the cell, so it is never clipped at a scroller's edge.",
    "Enter or F2 on a cell moves focus to the first enabled control inside it; Escape from inside returns to the cell, unless the control used Escape (a select closing its list). Tab from a control leaves the grid; Shift+Tab goes to its cell.",
    "Under direction rtl, Right and Left are mirrored: Left moves to the next cell.",
    "Colspan and rowspan are not modelled: a spanned cell is one cell of its own row. The grid holds no value, selection or sort.",
  ],
  decisions: {
    "properties.--grid-focus-offset": ["D66"],
  },
});
