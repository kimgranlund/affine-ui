import { definePattern } from '../../manifest.ts';

/** <dialog class="drawer">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "drawer",
  summary: "A dialog on the inline-end edge, the full height, as wide as its content, opened by `await openDialog(el)` like a dialog and resolving to its returnValue.",
  use: "For details, settings or filters the person opens over the page's end edge and closes again, with the page still in view beside them.",
  avoid: [
    { when: "The person must answer one short question before going on", instead: "dialog.dialog", why: "A centred dialog holds the eye on the question." },
  ],
  status: "experimental",
  element: "dialog",
  selector: "dialog.drawer",
  css: "drawer.css",
  script: "kit/core/dialog.js",
  exports: [
    { name: "openDialog", signature: "openDialog(dialog, { modal = true } = {}) → Promise<string>", what: "The dialog pattern's helper (kit/core/dialog.js), unchanged: it opens a closed dialog with showModal(), closes it on a backdrop click as on Escape (the press and its release both outside the drawer), shows no ring on the first control after a pointer press opened it, resolves to returnValue at the next close and gives focus back." },
  ],
  children: [
    { part: "head", by: "author", what: "A div marked data-part=\"head\", first: the title and its sentence, with no gap between them. It holds the heading and, optionally, the description. A head that holds no drawn element is not drawn." },
    { part: "heading", by: "author", what: "Inside the head, first: an h2 marked data-part=\"heading\", with an id the dialog's aria-labelledby names." },
    { part: "description", by: "author", what: "Inside the head, right under the heading: a p marked data-part=\"description\". Optional." },
    { part: "", by: "author", what: "The body: anything, each drawn child --pattern-drawer-gap from the next." },
    { part: "actions", by: "author", what: "A form method=\"dialog\" marked data-part=\"actions\", last, holding ui-button type=\"submit\" elements in a row; each one's value becomes the returnValue." },
  ],
  tokens: ["--levels-dialog-padding", "--control-border", "--levels-surface-padding", "--type-title", "--type-line-title", "--control-row-gap", "--page-margin", "--materials-relief-floating-ground", "--materials-relief-floating-edge", "--materials-relief-floating-shadow", "--materials-relief-floating-filter", "--materials-relief-floating-lit", "--materials-relief-floating-shade", "--materials-relief-floating-blend"],
  colors: ["--color-strong", "--color-edge", "--color-over-1", "--color-ink", "--color-muted", "--color-over-2", "--color-line"],
  properties: [
    { name: "--pattern-drawer-padding", default: "var(--levels-dialog-padding, 2.375em)" },
    { name: "--pattern-drawer-padding-start", default: "calc(var(--levels-dialog-padding, 2.375em) - var(--control-border, 1px))" },
    { name: "--pattern-drawer-gap", default: "var(--levels-surface-padding, 1.5em)", note: "The one gap between the drawn children, bare text and a display: contents wrapper's children included. The heading and its description sit together in the head part, with none between them." },
    { name: "--pattern-drawer-border-width", default: "var(--control-border, 1px)" },
    { name: "--pattern-drawer-border-color", default: "var(--materials-relief-floating-edge, var(--color-edge, lightgray))" },
    { name: "--pattern-drawer-bg", default: "var(--materials-relief-floating-ground, var(--color-over-2, white))" },
    { name: "--pattern-drawer-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-drawer-heading-font-size", default: "var(--type-title, 1.125em)" },
    { name: "--pattern-drawer-heading-line-height", default: "var(--type-line-title, calc(26em / 18))" },
    { name: "--pattern-drawer-heading-font-weight", default: "600" },
    { name: "--pattern-drawer-heading-fg", default: "var(--color-strong, black)", note: "The heading's colour: the strong text role. A tone on an alert's heading wins over it." },
    { name: "--pattern-drawer-description-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-drawer-actions-gap", default: "var(--control-row-gap, 0.875em)" },
    { name: "--pattern-drawer-inset", default: "var(--page-margin, 2.375em)" },
    { name: "--pattern-drawer-shadow", default: "var(--materials-relief-floating-shadow, none)", note: "Its shadow: the floating relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--pattern-drawer-filter", default: "var(--materials-relief-floating-filter, none)", note: "Its backdrop filter: the floating relief's under a glass material, none otherwise." },
    { name: "--pattern-drawer-rim", default: "linear-gradient(to bottom right, var(--materials-relief-floating-lit) calc(50% - var(--materials-relief-floating-blend) * 0px), var(--materials-relief-floating-shade) calc(50% + var(--materials-relief-floating-blend) * 0px)) border-box border-area no-repeat,", note: "The rim, a background layer with its comma, over the ground: its one border, painted as one layer under a lit material by the side it is on: lit on the left, shaded on the right (background-clip: border-area); none under Flat and Outline. Where an engine has no border-area, the border's own two tones." },
  ],
  a11y: { role: "dialog", name: "From aria-labelledby, which names the heading's id.", keys: ["Escape (the browser's: closes a modal dialog, returnValue ''); a click on the backdrop, beside the drawer, does the same","Tab (the browser's: a modal dialog keeps focus inside)"] },
  example: "<dialog class=\"drawer\" open aria-labelledby=\"drawer-h\"><div data-part=\"head\"><h2 data-part=\"heading\" id=\"drawer-h\">Filters</h2><p data-part=\"description\">Narrow the list.</p></div><p>Status, owner and date.</p><form method=\"dialog\" data-part=\"actions\"><ui-button type=\"submit\" value=\"cancel\">Cancel</ui-button><ui-button type=\"submit\" variant=\"primary\" value=\"ok\">Apply</ui-button></form></dialog>",
  rules: [
    { id: "head-holds-title", text: "The heading and its description sit inside the head part, never directly in the drawer: there they stand one gap apart instead of together." },
    { id: "needs-name", text: "The drawer is named: aria-labelledby with the heading's id, or aria-label when it has no heading." },
  ],
  counterExamples: [
    { title: "A description directly in the drawer", markup: "<dialog class=\"drawer\" open aria-labelledby=\"f-h\"><div data-part=\"head\"><h2 data-part=\"heading\" id=\"f-h\">Filters</h2></div><p data-part=\"description\">Narrow the list.</p></dialog>", breaks: "head-holds-title", fix: "<dialog class=\"drawer\" open aria-labelledby=\"f-h\"><div data-part=\"head\"><h2 data-part=\"heading\" id=\"f-h\">Filters</h2><p data-part=\"description\">Narrow the list.</p></div></dialog>" },
    { title: "A drawer with no name", markup: "<dialog class=\"drawer\" open><div data-part=\"head\"><h2 data-part=\"heading\">Filters</h2></div><p>Status and owner.</p></dialog>", breaks: "needs-name", fix: "<dialog class=\"drawer\" open aria-labelledby=\"f-h\"><div data-part=\"head\"><h2 data-part=\"heading\" id=\"f-h\">Filters</h2></div><p>Status and owner.</p></dialog>" },
  ],
  notes: [
    "Its width is not chosen: max-content, stopping --pattern-drawer-inset short of the other edge. A width is the user's to choose (docs/loops/parity/plan.md, For the register).",
    "It sits on the inline-end edge only, square cornered, with a border on its inline-start edge; picked, not confirmed.",
    "The pattern sets no animation: how a drawer enters is motion, the user's to choose.",
    "While it is open as a modal the page behind it does not scroll, keeps its place and does not move sideways, as behind the dialog pattern: openDialog locks it (kit/core/page-lock.js), and a page that calls showModal() itself calls lockPage(dialog) after it. Shown not modal, the page scrolls on. A page that writes the root's or the body's own overflow inline (or the whole style attribute) while a modal is open loses the lock for that opening in Firefox and WebKit. Where the bar is drawn by ::-webkit-scrollbar the room is kept by padding, and an element fixed to that edge moves by the bar's width while the modal is open.",
    "A column with one gap, as the dialog pattern: a heading or a description written directly in the drawer, outside the head, stands one gap from its neighbours and takes no title look. The validator refuses that markup (head-holds-title)."
  ],
  decisions: {
    "properties.--pattern-drawer-heading-fg": ["D113"],
    "properties.--pattern-drawer-rim": ["D90"],
    "notes.A column with": ["D51", "D55"],
  },
});
