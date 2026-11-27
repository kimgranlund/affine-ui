import { definePattern } from '../../manifest.ts';

/** <dialog class="dialog">. Authoring and consuming rules: ../CLAUDE.md */
export default definePattern({
  id: "dialog",
  summary: "A native dialog with ui-card[level=\"dialog\"]'s look, opened by `await openDialog(el)`, which resolves to its returnValue.",
  use: "For a step the person must answer before going on: a confirmation, a short form, a choice; with role=\"alertdialog\" for a destructive one.",
  avoid: [
    { when: "The content is details, settings or filters the person keeps open beside the page", instead: "dialog.drawer", why: "A drawer keeps the page in view at its side; a centred dialog covers it." },
  ],
  status: "experimental",
  element: "dialog",
  selector: "dialog.dialog",
  css: "dialog.css",
  script: "kit/core/dialog.js",
  exports: [
    { name: "openDialog", signature: "openDialog(dialog, { modal = true } = {}) → Promise<string>", what: "Opens a closed dialog with showModal() (show() when modal is false) after setting returnValue to ''; opens nothing when it is open. While modal, a backdrop click (pressed and released outside the box) closes it as Escape does, after a cancelable cancel; after a pointer press opened it, the control it focuses shows no ring. Resolves to returnValue at the next close, then puts focus back on the element that had it when called, if focus is in the dialog or on body. Rejects with TypeError for anything but a dialog element." },
  ],
  children: [
    { part: "head", by: "author", what: "A div marked data-part=\"head\", first: the title and its sentence, with no gap between them. It holds the heading and, optionally, the description. A head that holds no drawn element is not drawn." },
    { part: "heading", by: "author", what: "Inside the head, first: an h2 marked data-part=\"heading\", with an id the dialog's aria-labelledby names." },
    { part: "description", by: "author", what: "Inside the head, right under the heading: a p marked data-part=\"description\". Optional." },
    { part: "", by: "author", what: "The body: anything, each drawn child --pattern-dialog-gap from the next." },
    { part: "actions", by: "author", what: "A form method=\"dialog\" marked data-part=\"actions\", last, holding ui-button type=\"submit\" elements in a row; each one's value becomes the dialog's returnValue." },
  ],
  tokens: ["--border", "--dialog-padding", "--dialog-radius", "--line-title", "--page-margin", "--row-gap", "--surface-padding", "--text-title", "--relief-floating-ground", "--relief-floating-edge", "--relief-floating-shadow", "--relief-floating-filter"],
  colors: ["--color-over-1", "--color-edge", "--color-ink", "--color-muted", "--color-over-2"],
  properties: [
    { name: "--pattern-dialog-padding", default: "calc(var(--dialog-padding, 2.375em) - var(--border, 1px))", note: "Inside the border: the content sits --dialog-padding from the outer edge." },
    { name: "--pattern-dialog-radius", default: "var(--dialog-radius, 1.5em)" },
    { name: "--pattern-dialog-gap", default: "var(--surface-padding, 1.5em)", note: "The one gap between the drawn children, bare text and a display: contents wrapper's children included. The heading and its description sit together in the head part, with none between them." },
    { name: "--pattern-dialog-border-width", default: "var(--border, 1px)" },
    { name: "--pattern-dialog-border-color", default: "var(--relief-floating-edge, var(--color-edge, lightgray))" },
    { name: "--pattern-dialog-bg", default: "var(--relief-floating-ground, var(--color-over-2, white))" },
    { name: "--pattern-dialog-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-dialog-heading-font-size", default: "var(--text-title, 1.125em)" },
    { name: "--pattern-dialog-heading-line-height", default: "var(--line-title, calc(26em / 18))" },
    { name: "--pattern-dialog-heading-font-weight", default: "600" },
    { name: "--pattern-dialog-description-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-dialog-actions-gap", default: "var(--row-gap, 0.875em)" },
    { name: "--pattern-dialog-inset", default: "var(--page-margin, 2.375em)", note: "The least space between a modal dialog and each edge of the viewport (not modal: of its containing block): its max width and height are 100% minus twice this." },
    { name: "--pattern-dialog-shadow", default: "var(--relief-floating-shadow, none)", note: "Its shadow: the floating relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--pattern-dialog-filter", default: "var(--relief-floating-filter, none)", note: "Its backdrop filter: the floating relief's under a glass material, none otherwise." },
  ],
  a11y: { role: "dialog", name: "From aria-labelledby, which names the heading's id.", keys: ["Escape (the browser's: closes a modal dialog, returnValue ''); a click on the backdrop does the same", "Tab (the browser's: a modal dialog keeps focus inside)"] },
  example: "<dialog class=\"dialog\" open aria-labelledby=\"dialog-h\"><div data-part=\"head\"><h2 data-part=\"heading\" id=\"dialog-h\">Delete the file?</h2><p data-part=\"description\">It cannot be undone.</p></div><p>The file and its history go.</p><form method=\"dialog\" data-part=\"actions\"><ui-button type=\"submit\" value=\"cancel\">Cancel</ui-button><ui-button type=\"submit\" variant=\"primary\" value=\"ok\">Delete</ui-button></form></dialog>",
  examples: [
    { title: "Alert dialog", markup: "<dialog class=\"dialog\" role=\"alertdialog\" open aria-labelledby=\"alert-dialog-h\" aria-describedby=\"alert-dialog-d\"><div data-part=\"head\"><h2 data-part=\"heading\" id=\"alert-dialog-h\">Delete the file?</h2><p data-part=\"description\" id=\"alert-dialog-d\">It cannot be undone.</p></div><form method=\"dialog\" data-part=\"actions\"><ui-button type=\"submit\" value=\"cancel\" autofocus>Cancel</ui-button><ui-button type=\"submit\" variant=\"primary\" value=\"ok\">Delete</ui-button></form></dialog>" },
  ],
  rules: [
    { id: "head-holds-title", text: "The heading and its description sit inside the head part, never directly in the dialog: there they stand one gap apart instead of together." },
    { id: "needs-name", text: "The dialog is named: aria-labelledby with the heading's id, or aria-label when it has no heading." },
  ],
  counterExamples: [
    { title: "A heading directly in the dialog", markup: "<dialog class=\"dialog\" open aria-labelledby=\"del-h\"><h2 data-part=\"heading\" id=\"del-h\">Delete the file?</h2><p>It cannot be undone.</p></dialog>", breaks: "head-holds-title", fix: "<dialog class=\"dialog\" open aria-labelledby=\"del-h\"><div data-part=\"head\"><h2 data-part=\"heading\" id=\"del-h\">Delete the file?</h2></div><p>It cannot be undone.</p></dialog>" },
    { title: "A dialog with no name", markup: "<dialog class=\"dialog\" open><div data-part=\"head\"><h2 data-part=\"heading\">Delete the file?</h2></div><p>It cannot be undone.</p></dialog>", breaks: "needs-name", fix: "<dialog class=\"dialog\" open aria-labelledby=\"del-h\"><div data-part=\"head\"><h2 data-part=\"heading\" id=\"del-h\">Delete the file?</h2></div><p>It cannot be undone.</p></dialog>" },
  ],
  notes: [
    "An alert dialog is the same pattern with role=\"alertdialog\", aria-describedby on the message, and autofocus on the safe action (Cancel), so that openDialog's showModal puts focus there and not on the destructive one.",
    "There is no ui-dialog: the element is the browser's own dialog, with its top layer, its backdrop (::backdrop, unstyled), its focus trap when modal and its Escape.",
    "A click on the backdrop closes a modal dialog as Escape does (openDialog): the press and its release both outside the box, so a drag out of a field does not close it; a cancel listener that calls preventDefault keeps it open, as for Escape; a press while a popup inside is open closes the popup only. A dialog opened by show() is not closed so. The pattern sets no closedby.",
    "After a mouse or pen press opened it, the first control shows no focus ring in any engine (WebKit drew one); opened by a key, it does. A text control shows its ring on any focus.",
    "A column with one gap (D51): every drawn child is one gap from the next, bare text and a display: contents wrapper's children included, and what is not drawn (hidden, a popover, a dialog) takes none. Its direct children's block margins are zero; a display: contents wrapper's children keep theirs. A heading or a description written directly in the dialog, outside the head, stands one gap from its neighbours and takes no title look: wrap them in the head. The validator refuses that markup (head-holds-title, D55).",
    "Escape with a ui-select list open inside a modal dialog, measured in Chromium, Firefox and WebKit: the first Escape closes the list only (the select cancels the keydown, so the browser sends the dialog no close request); the second closes the dialog and resolves ''. The list is a popover, so it shows above the modal dialog in the top layer.",
    "A dialog removed while open fires no close and stays open in all three engines; put back, it is open and not modal, and openDialog resolves at its next close.",
  ],
});
