import { defineBlock } from '../../manifest.ts';

const ROW = (n: string, extra = '') => `<tr><td><a href="#/components/${n}">${n}</a><template data-part="preview"><p>The ${n}, live.</p></template><ui-button data-part="preview-button" tabindex="-1" size="sm">Preview</ui-button>${extra}</td><td data-figure>${n.length}</td></tr>`;
const TABLE = `<table class="index" data-part="table" aria-label="Everything"><thead><tr><th scope="col" aria-sort="ascending">Name</th><th scope="col" data-figure>Props</th></tr></thead><tbody>${ROW('button')}${ROW('select')}${ROW('switch')}</tbody></table>`;
const TRY = `<table class="index" data-part="table" aria-label="Everything"><tbody><tr><td><a href="#/components/button">button</a><template data-part="preview"><ui-button>Try it</ui-button></template><ui-button data-part="preview-button" tabindex="-1" size="sm">Preview</ui-button></td></tr>${ROW('select')}</tbody></table>`;
const EXAMPLE = `<block-index><ui-input data-part="search" type="search" aria-label="Filter"></ui-input>${TABLE}<div class="preview" data-part="preview" popover="manual"></div></block-index>`;

/** <block-index>, the index with a row preview. Consuming and authoring rules: ../CLAUDE.md */
export default defineBlock({
  id: "index",
  tag: "block-index",
  class: "BlockIndex",
  base: "UIElement",
  file: "block-index.js",
  css: "index.css",
  level: "region",
  summary: "A ruled index table whose rows are one Tab stop moved by the arrows, filtered by a search field, each row showing a live preview of what it names beside it when it is pointed at or focused.",
  props: [
    { name: "delay", type: "number", default: 150, purpose: "config", note: "Milliseconds a mouse or pen rests on a row before its preview opens, and leaves the row and the preview before one it opened closes. Focus opens at once." },
  ],
  children: [
    { part: "search", by: "author", what: "Optional, first: a ui-input type=\"search\" with an aria-label. Each input filters the rows." },
    { part: "table", by: "author", what: "A table.index, with one tbody or several. A group may start with a heading row: a tr whose only cell is a th[scope=\"rowgroup\"], which may hold a link with tabindex=\"-1\" (the arrows move over data rows only). Each body row holds, in one cell (the first, or one after a sheet-number column), the row's link (an a[href], its Tab stop), an optional template data-part=\"preview\" (what the preview shows) and an optional ui-button data-part=\"preview-button\" tabindex=\"-1\" (\"Preview\", for touch). Any other link or control in a row needs tabindex=\"-1\", or it is a Tab stop of its own." },
    { part: "preview", by: "author", what: "Optional, after the table: a div.preview popover=\"manual\", written empty. Made at the end, with data-created, when it is missing." },
  ],
  regions: [
    { part: "search", required: false, what: "A ui-input type=\"search\", first: filters the rows by their text; Down moves to the first row shown." },
    { part: "table", required: true, what: "A table.index, with several tbody when grouped, a th[scope=rowgroup] heading row first in each: a heading is never matched, counted or reached by the arrows, and hides while its group shows no row. Its body rows each hold their link first, an optional template data-part=\"preview\" and an optional preview button." },
    { part: "preview", required: false, what: "A div.preview popover=\"manual\", empty: the block fills it from a row's template on open and empties it on close." },
  ],
  uses: { components: ["input", "button"], patterns: ["index", "preview"] },
  private: [],
  events: [],
  states: ["previewing", "filtered", "field"],
  provides: [],
  consumes: [],
  tokens: ["--row-gap", "--margin"],
  colors: [],
  properties: [
    { name: "--block-index-gap", default: "var(--row-gap, 0.875em)", note: "Between the search and the table." },
    { name: "--block-index-focus-ring", default: "var(--focus-ring, 2px solid deepskyblue)", note: "Drawn on the focused row." },
    { name: "--block-index-focus-offset", default: "-2px", note: "Inside the row's box, so a part that scrolls around the table does not cut the ring. A pick of this lane (the ring's width, negated), not a derived length." },
    { name: "--block-index-flow-gap", default: "var(--margin, 0.4375em)", note: "Under a preview that opens in flow, before the next row." },
  ],
  a11y: {
    role: null,
    name: "None of its own: the table is named by its caption or aria-label, the search by its aria-label, each row by its link.",
    keys: [
      "Tab enters the rows at one stop, the row last focused or the first",
      "Down and Up move to the next and previous row shown; Home and End to the first and last; Page Down and Page Up ten rows",
      "Enter follows the focused row's link",
      "Down in the search moves to the first row shown; Up on the first row moves back to the search",
      "Escape closes the innermost layer open inside the preview, else the preview and nothing else, inside a modal dialog too",
      "Tab from a row with its preview open moves into the preview; Tab past its last control leaves it, and it closes",
    ],
    keymap: [
      { says: "Down and Up move to the next and previous row shown; Home and End to the first and last; Page Down and Page Up ten rows", start: "a[href=\"#/components/button\"]", keys: ["ArrowDown"], expect: { focus: "a[href=\"#/components/select\"]" } },
      { says: "Down in the search moves to the first row shown; Up on the first row moves back to the search", start: "a[href=\"#/components/select\"]", keys: ["ArrowUp", "ArrowUp"], expect: { focus: "ui-input [data-part=\"text\"]" } },
      { says: "Tab enters the rows at one stop, the row last focused or the first", start: "ui-input [data-part=\"text\"]", keys: ["Tab"], expect: { focus: "a[href=\"#/components/button\"]" } },
      { says: "Tab enters the rows at one stop, the row last focused or the first", start: "ui-input [data-part=\"text\"]", before: ["ArrowDown", "ArrowDown", "Shift+Tab"], keys: ["Tab"], expect: { focus: "a[href=\"#/components/select\"]" } },
      { says: "Down in the search moves to the first row shown; Up on the first row moves back to the search", start: "ui-input [data-part=\"text\"]", keys: ["ArrowDown"], expect: { focus: "a[href=\"#/components/button\"]" } },
      { says: "Escape closes the innermost layer open inside the preview, else the preview and nothing else, inside a modal dialog too", start: "a[href=\"#/components/button\"]", keys: ["Escape"], expect: { focus: "a[href=\"#/components/button\"]", states: { previewing: false } } },
      { says: "Tab from a row with its preview open moves into the preview; Tab past its last control leaves it, and it closes", markup: `<block-index>${TRY}<div class="preview" data-part="preview" popover="manual"></div></block-index>`, start: "a[href=\"#/components/button\"]", keys: ["Tab"], expect: { focus: "div.preview ui-button", states: { previewing: true } } },
      { says: "Tab from a row with its preview open moves into the preview; Tab past its last control leaves it, and it closes", markup: `<block-index>${TRY}<div class="preview" data-part="preview" popover="manual"></div></block-index>`, start: "a[href=\"#/components/button\"]", keys: ["Tab", "Tab"], expect: { focus: "next", states: { previewing: false } } },
    ],
  },
  example: EXAMPLE,
  examples: [
    { title: "a row focused, with no search", markup: `<block-index>${TABLE}<div class="preview" data-part="preview" popover="manual"></div></block-index>`, state: "focus-visible" },
  ],
  notes: [
    "Groups: a table may hold several tbody, each starting with a heading row (a tr with one th[scope=rowgroup]). The heading is not a data row: the search does not match its text, `count` does not count it, the arrows skip it, it has no preview. The block hides it with hidden while none of its tbody's rows is shown and shows it again when one is, so a group with no match leaves nothing behind; a heading the author hid stays hidden. A link in a heading takes tabindex=\"-1\", like any other link in the table: it is reached by a pointer, and a keyboard reaches the layer by the page's own navigation, so the rows stay one Tab stop and there are no extra stops between groups.",
    "Rows are one roving Tab stop (core/roving.js, focus mode): the item is each row's first a[href], so Enter, and Enter with a modifier, are the link's own. A row with hidden on it or above it, or display: none itself, is never an item, never focused and never matched. A closed dialog around the block does not count: the tab stop is written before showModal(), so Tab and Shift+Tab reach the first row when it opens. Focus on a row reveals the whole row by the least amount.",
    "The search filters on each input, case-insensitive with white space collapsed, over the row's text without the preview button's. A row that does not match gets hidden, which the block also removes; a row the author hid stays hidden and is not counted. `count` reads the rows shown; `filtered` is on while the query is not empty; the count is announced politely. A row that is filtered out while its preview is open closes it.",
    "A row's template is cloned into the preview when it opens, and the preview is emptied when it closes, so only one row's specimen is connected at a time. The preview is set to popover=\"manual\" if it is not, anchored to the row (core/popup.js) and placed by the preview pattern's CSS: beside the row where the page left room there (L-004: site.css keeps whole columns free at the table's end; the box starts on a column line). Where there is none it leaves the top layer: the block removes popover from it and puts it in flow, in a row (tr[data-part=preview-row]) right under its row, which pushes the rows below down, so it covers no row and hides none from a keyboard moving down; a close puts it back as a closed popover. It closes when its row leaves view (scrolled out of a scroller or the viewport).",
    "Focus on a row's link from the keyboard or a script opens its preview at once. Focus that a mouse or pen press gives it opens nothing, so a preview cannot open under the pointer between press and release and take the link's click; after a touch tap on the link Chromium opens it, because the focus arrives after the press's task. A mouse or pen resting on a row opens its preview after `delay`, but only when the preview sits beside the row: where there is no room beside it, hover opens nothing (the preview would open in flow and shift the rows under the pointer), and focus or the preview button open it, in flow. This is the orchestrator's reading of the user's \"a live preview beside the row you point at\", not confirmed. A press cancels a pending hover open. A pointerover made by a scroll under a resting pointer opens nothing. Leaving the row and the preview closes one the pointer opened after `delay`, so the gap can be crossed; entering the preview cancels every pending open and close, so a row grazed on the way opens nothing. A touch over a row opens nothing: the preview button toggles it. Whichever came last wins.",
    "It is one layer of the document's stack (core/dismiss.js, escape off) whose anchor is the row. Escape is the block's own, in the bubble phase of the document: while a layer is open inside the preview (:popover-open or dialog[open]: a ui-popover, a dialog, a ui-menu, a ui-select's list), Escape is that layer's and the preview stays; with none, the first Escape closes the preview only (a modal dialog around it stays open, and takes the next Escape). A press outside the row and the preview, or focus leaving both, closes it. After Escape the same row opens again only once the pointer has left it or focus moved to another row.",
    "Closing by Escape or the preview button with focus inside the preview puts focus back on the row's link. Tab from the row goes into the preview, which follows the table in the DOM, and past its last control out of the block: nothing traps.",
    "The preview button is not drawn where the primary pointer can hover (@media (hover: hover)) and the preview has room beside its row (the state `field`, measured when the block resizes and when a pointer moves over it); with no room, a mouse user has the button too. It needs tabindex=\"-1\" so that the rows stay one Tab stop.",
  ],
});
