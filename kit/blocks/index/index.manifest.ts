import { defineBlock } from '../../manifest.ts';

const ROW = (n: string, extra = '') => `<tr><td><a href="#/components/${n}">${n}</a><template data-part="preview"><p>The ${n}, live.</p></template><ui-button data-part="preview-button" tabindex="-1" size="sm">Preview</ui-button>${extra}</td><td data-figure>${n.length}</td></tr>`;
const TABLE = `<table class="index" data-part="table" aria-label="Everything"><thead><tr><th scope="col" aria-sort="ascending">Name</th><th scope="col" data-figure>Props</th></tr></thead><tbody>${ROW('button')}${ROW('select')}${ROW('switch')}</tbody></table>`;
const TRY = `<table class="index" data-part="table" aria-label="Everything"><tbody><tr><td><a href="#/components/button">button</a><template data-part="preview"><ui-button>Try it</ui-button></template><ui-button data-part="preview-button" tabindex="-1" size="sm">Preview</ui-button></td></tr>${ROW('select')}</tbody></table>`;
const EXAMPLE = `<block-index><ui-input data-part="search" type="search" aria-label="Filter"></ui-input>${TABLE}<div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div></block-index>`;

/** <block-index>, the index with a row preview. Consuming and authoring rules: ../CONTEXT.md */
export default defineBlock({
  id: "index",
  tag: "block-index",
  class: "BlockIndex",
  base: "UIElement",
  file: "block-index.js",
  view: "index.view.js",
  css: "index.css",
  level: "region",
  summary: "A ruled index table whose rows are one Tab stop moved by the arrows, filtered by a search field, each row showing a live preview of what it names when it is pointed at, pressed or focused: on a wide stage beside a narrow list of names, or floating over the rows where there is no room for one.",
  use: "For a long index a person filters by typing, each row showing a live preview of what it names: the site's Home and Show everything.",
  avoid: [
    { when: "The list is short and its rows need no preview", instead: "table.index", why: "The pattern is the same table with no script." },
  ],
  status: "experimental",
  props: [
    { name: "delay", type: "number", default: 150, purpose: "config", note: "Milliseconds a mouse or pen rests on a row before its preview opens, and leaves the row and the preview before a floating one it opened closes. Focus and a press open at once." },
  ],
  children: [
    { part: "search", by: "author", what: "Optional, first: a ui-input type=\"search\" with an aria-label. Each input filters the rows." },
    { part: "table", by: "author", what: "A table.index, with one tbody or several. A group may start with a heading row: a tr whose only cell is a th[scope=\"rowgroup\"], which may hold a link: with no tabindex a Tab stop of its own, with tabindex=\"-1\" a pointer's only (the arrows move over data rows only either way). Each body row holds, in its first cell, the row's link (an a[href], its Tab stop), an optional template data-part=\"preview\" (what the preview shows) and an optional ui-button data-part=\"preview-button\" tabindex=\"-1\" (\"Preview\", for touch). Any other link or control in a row needs tabindex=\"-1\", or it is a Tab stop of its own." },
    { part: "stage", by: "author", what: "Optional, after the table: a div holding the preview. Made at the end, with data-created, when it is missing." },
    { part: "preview", by: "author", what: "Optional, in the stage: a div.preview popover=\"manual\", written empty. Made in the stage, with data-created, when it is missing." },
  ],
  regions: [
    { part: "search", required: false, what: "A ui-input type=\"search\", first: filters the rows by their text; Down moves to the first row shown." },
    { part: "table", required: true, what: "A table.index, with several tbody when grouped, a th[scope=rowgroup] heading row first in each: a heading is never matched, counted or reached by the arrows, and hides while its group shows no row. Its body rows each hold their link first, an optional template data-part=\"preview\" and an optional preview button." },
    { part: "stage", required: false, what: "A div after the table: the rest of the block beside a list of --block-index-list-width, where the rest holds the preview's least width and the list its least; the other ground, sticky and as tall as the view; else no width, the table draws every column, and the preview floats." },
    { part: "preview", required: false, what: "A div.preview popover=\"manual\" in the stage, empty: on open the block fills it, on a stage with the row's caption and specimen (the preview pattern's parts; the specimen has no box of its own), floating with the template's clone; it empties it on close." },
  ],
  uses: { components: ["input", "button"], patterns: ["index", "preview"] },
  private: [],
  events: [],
  states: ["previewing", "filtered", "staged"],
  provides: [],
  consumes: ["LocaleContext"],
  phrases: [
    { key: "shownCount", default: "{count} shown", params: ["count"] },
    { key: "allShown", default: "All shown" },
  ],
  tokens: ["--control-row-gap", "--layout-sidebar-width", "--control-margin", "--control-height", "--materials-relief-lifted-ground", "--materials-relief-lifted-shadow", "--materials-relief-lifted-filter"],
  colors: ["--color-over-1", "--color-mid", "--color-tint", "--color-over-2", "--color-line"],
  properties: [
    { name: "--block-index-gap", default: "var(--control-row-gap, 0.875em)", note: "Between the search and the table." },
    { name: "--block-index-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "Drawn on the focused row." },
    { name: "--block-index-focus-offset", default: "0px", note: "On the element's own edge by default; a negative value draws it inside, where a clipping ancestor or a neighbour cannot cover it." },
    { name: "--block-index-list-width", default: "var(--layout-sidebar-width, 17em)", note: "The list's width while it has a stage: a column of names, a sidebar's width (16F + 16). A page on a grid sets it in its own columns (the site: three of the sheet's twelve). The stage takes the rest." },
    { name: "--block-index-list-min", default: "0px", note: "The least list: under it there is no stage, the table draws every column and the preview floats. None by default, since the default list is a length; a page whose list is a share of its width names one (the site: a sidebar)." },
    { name: "--block-index-stage-min", default: "calc(9 * var(--control-height, 2.375em))", note: "The least stage: the preview pattern's width, 9H. Under it the stage's track is 0 and the preview floats (a clamp, no query). The specimen on the stage is at least this wide." },
    { name: "--block-index-stage-block-size", default: "100vh", note: "How tall the sticky stage is at most: the view the list scrolls in. Where the block scrolls inside a box (a dialog), that box's height (the site: 100cqb on a size container)." },
    { name: "--block-index-stage-padding", default: "var(--control-margin, 0.4375em)", note: "The least room between what the stage shows (the caption and the specimen) and the stage's edges." },
    { name: "--block-index-stage-bg", default: "var(--materials-relief-lifted-ground, var(--color-over-1, white))", note: "The stage's ground: the other ground from the list's (the page's mid rung). In a box on another rung (a dialog is over-2), set the rung that is not the box's." },
    { name: "--block-index-current-bg", default: "var(--color-tint, paleturquoise)", note: "The fill of the row whose preview is open (data-previewed), as the index pattern fills a row under the pointer." },
    { name: "--block-index-stage-shadow", default: "var(--materials-relief-lifted-shadow, none)", note: "Its shadow: the lifted relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--block-index-stage-filter", default: "var(--materials-relief-lifted-filter, none)", note: "Its backdrop filter: the lifted relief's under a glass material, none otherwise." },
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
      { says: "Tab from a row with its preview open moves into the preview; Tab past its last control leaves it, and it closes", markup: `<block-index>${TRY}<div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div></block-index>`, start: "a[href=\"#/components/button\"]", keys: ["Tab"], expect: { focus: "div.preview ui-button", states: { previewing: true } } },
      { says: "Tab from a row with its preview open moves into the preview; Tab past its last control leaves it, and it closes", markup: `<block-index>${TRY}<div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div></block-index>`, start: "a[href=\"#/components/button\"]", keys: ["Tab", "Tab"], expect: { focus: "next", states: { previewing: false } } },
    ],
  },
  example: EXAMPLE,
  examples: [
    { title: "narrow, with no room for a stage: the table draws every column and a preview floats over the rows", markup: `<block-index style="max-inline-size: 30em">${TABLE}<div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div></block-index>` },
    { title: "a list under its least width: no stage", markup: `<block-index style="--block-index-list-min: 20em">${TABLE}<div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div></block-index>` },
    { title: "a row focused, with no search", markup: `<block-index>${TABLE}<div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div></block-index>`, state: "focus-visible" },
  ],
  notes: [
    "What the search says aloud after a query, \"{count} shown\", and when it is emptied, \"All shown\", are the phrases shownCount and allShown: English, or the page's table for the nearest lang (provideLocale or ui-locale), followed live.",
    "Groups: a table may hold several tbody, each starting with a heading row (a tr with one th[scope=rowgroup]). The heading is not a data row: the search does not match its text, `count` does not count it, the arrows skip it, it has no preview. The block hides it with hidden while none of its tbody's rows is shown and shows it again when one is, so a group with no match leaves nothing behind; a heading the author hid stays hidden. A link in a heading is the author's: with no tabindex it is a Tab stop of its own, before its group's rows, so Tab reaches each group's heading and the rows' one stop in between (the site's Home); with tabindex=\"-1\" it is a pointer's only and the table is one Tab stop. The arrows move over data rows only either way.",
    "Rows are one roving Tab stop (core/roving.js, focus mode): the item is each row's first a[href], so Enter, and Enter with a modifier, are the link's own. A row with hidden on it or above it, or display: none itself, is never an item, never focused and never matched. A closed dialog around the block does not count: the tab stop is written before showModal(), so Tab and Shift+Tab reach the first row when it opens. Focus on a row reveals the whole row by the least amount.",
    "The search filters on each input, case-insensitive with white space collapsed, over the row's text without the preview button's. A row that does not match gets hidden, which the block also removes; a row the author hid stays hidden and is not counted. `count` reads the rows shown; `filtered` is on while the query is not empty; the count is announced politely. A row that is filtered out while its preview is open closes it.",
    "A row's template is cloned into the preview when it opens, and the preview is emptied when it closes, so only one row's specimen is connected at a time. The block is a grid: the list (the search, the table) and the stage beside the table, whose track is the rest of the block past --block-index-list-width where the rest holds --block-index-stage-min (9H) and the list holds --block-index-list-min, and 0 where either does not (a clamp, so the switch follows the text size). On a stage (state staged) the list is a column of names: each row draws its first cell only, which holds its link, and its other cells are not drawn (display: none, so the search still matches their text and they leave the accessibility tree). The stage shows the current row: its caption, a paragraph per other cell with text, copied from those cells, so each sentence is in the tree once, on the stage, for the row shown; and under it the specimen, the template's clone. A row with no template shows its caption alone, and a row with neither shows nothing. The preview loses its popover attribute and stands in flow as a group filling the stage less one stage padding on each side: the caption at its top start and the specimen centred across the group and down in the height under the caption. The block sizes the group to the part of the stage that is in the window (and in the box the block scrolls in) at each open, scroll and resize, so the specimen is centred in what shows even where the stage is low in the view; the stage is sticky and at most --block-index-stage-block-size tall, so what it shows is not tied to its row's height or place; the stage is the other ground and the specimen stands on it with no box of its own. With no stage the table draws every column and a row with a template floats its preview: a popover=\"manual\" anchored to the row (core/popup.js), the template's clone alone, placed by the preview pattern beside the row, else under or over it at its end side, over the rows, which do not move. The row whose preview is open carries data-previewed and is filled with the tint, edge to edge of the list.",
    "Focus on a row's link (a key, a script or a press) opens its preview at once, and so does a mouse or pen press anywhere on a row; a mouse or pen resting on a row opens it after `delay`, on a stage and floating alike. A touch opens nothing by hovering or pressing (a finger that scrolls the list): the preview button toggles it. A row that comes under a resting pointer (a scroll, a change of layout, the page just loaded) opens nothing until the pointer moves. On a stage, leaving the rows keeps the preview: the stage shows the last row opened until another opens or it is closed. Floating, leaving the row and the preview closes one the pointer opened after `delay`, so the gap can be crossed, and a scroll that takes its row out of view (the viewport or a box that clips it) closes it; a stage's preview is not tied to its row, so a scroll does not close it. Entering the preview cancels every pending open and close, so a row grazed on the way opens nothing. Whichever came last wins.",
    "It is one layer of the document's stack (core/dismiss.js, escape off) whose anchor is the row. Escape is the block's own, in the bubble phase of the document: while a layer is open inside the preview (:popover-open or dialog[open]: a ui-popover, a dialog, a ui-menu, a ui-select's list), Escape is that layer's and the preview stays; with none, the first Escape closes the preview only (a modal dialog around it stays open, and takes the next Escape). A press outside the row and the preview, or focus leaving both, closes it, on a stage too. After Escape the next hover opens a preview again, the same row's included.",
    "Closing by Escape or the preview button with focus inside the preview puts focus back on the row's link. Tab from the row goes into the preview, and past its last control out of the block: nothing traps. The preview's controls come right after their row whatever Tab stop stands between (a group heading's link with no tabindex): the block moves focus itself, Tab from the row to the first control, Shift+Tab from the first back to the row, Tab from the last to the table's next stop after the row, or with none on past the block as the browser goes; Alt+Tab, WebKit's Tab to links, the same.",
    "The preview button is not drawn where the primary pointer can hover (@media (hover: hover)): hover opens the preview there, on a stage and floating. It needs tabindex=\"-1\" so that the rows stay one Tab stop. The state `staged` is read from the stage's computed width (core/fit.js) when a preview opens and when the block or its stage resizes; an open preview moves to where the stylesheet now puts it. It is kept while the block has no box (hidden, a closed dialog): the row stays open on the stage and the preview gains no popover.",
    "Under forced colours the previewed or focused row has a line along its top and its bottom.",
  ],
  decisions: {
    "properties.--block-index-focus-offset": ["D66"],
    "notes.A row's template": ["L-101", "L-036: picks, not confirmed: the grounds, the end side of the float, a sidebar's width for the list, the caption's roles", "L-037: picks, not confirmed, the same"],
  },
});
