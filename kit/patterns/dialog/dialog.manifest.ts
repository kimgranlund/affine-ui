import { definePattern } from '../../manifest.ts';

/** <dialog class="dialog">. Authoring and consuming rules: ../CLAUDE.md */
export default definePattern({
  id: "dialog",
  summary: "A native dialog with ui-card[level=\"dialog\"]'s look, opened by `await openDialog(el)`, which resolves to its returnValue.",
  element: "dialog",
  selector: "dialog.dialog",
  css: "dialog.css",
  script: "kit/core/dialog.js",
  exports: [
    { name: "openDialog", signature: "openDialog(dialog, { modal = true } = {}) → Promise<string>", what: "Opens a closed dialog with showModal() (show() when modal is false) after setting returnValue to ''; opens nothing when it is open. Resolves to returnValue at the next close, then puts focus back on the element that had it when called, if focus is in the dialog or on body. Rejects with TypeError for anything but a dialog element." },
  ],
  children: [
    { part: "heading", by: "author", what: "An h2 marked data-part=\"heading\", first, with an id the dialog's aria-labelledby names." },
    { part: "description", by: "author", what: "A p marked data-part=\"description\", right under the heading. Optional." },
    { part: "", by: "author", what: "The body: anything, --pattern-dialog-gap apart." },
    { part: "actions", by: "author", what: "A form method=\"dialog\" marked data-part=\"actions\", last, holding ui-button type=\"submit\" elements in a row; each one's value becomes the dialog's returnValue." },
  ],
  tokens: ["--border", "--dialog-padding", "--dialog-radius", "--line-title", "--page-margin", "--row-gap", "--surface-padding", "--text-title"],
  colors: ["--color-bench", "--color-edge", "--color-ink", "--color-muted"],
  properties: [
    { name: "--pattern-dialog-padding", default: "calc(var(--dialog-padding, 2.375em) - var(--border, 1px))", note: "Inside the border: the content sits --dialog-padding from the outer edge." },
    { name: "--pattern-dialog-radius", default: "var(--dialog-radius, 1.5em)" },
    { name: "--pattern-dialog-gap", default: "var(--surface-padding, 1.5em)", note: "The space between the children. A description takes none when its nearest drawn sibling before it is a drawn heading, skipping undrawn elements (style, template, script, link, meta, datalist, hidden, the live region, a popover, a dialog). The limit: with two or more drawn descriptions, at most two undrawn elements are skipped, so a description three or more undrawn elements after its heading takes the gap." },
    { name: "--pattern-dialog-border-width", default: "var(--border, 1px)" },
    { name: "--pattern-dialog-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--pattern-dialog-bg", default: "var(--color-bench, white)" },
    { name: "--pattern-dialog-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-dialog-heading-font-size", default: "var(--text-title, 1.125em)" },
    { name: "--pattern-dialog-heading-line-height", default: "var(--line-title, calc(26em / 18))" },
    { name: "--pattern-dialog-heading-font-weight", default: "600" },
    { name: "--pattern-dialog-description-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-dialog-actions-gap", default: "var(--row-gap, 0.875em)" },
    { name: "--pattern-dialog-inset", default: "var(--page-margin, 2.375em)", note: "The least space between a modal dialog and each edge of the viewport (not modal: of its containing block): its max width and height are 100% minus twice this." },
  ],
  a11y: { role: "dialog", name: "From aria-labelledby, which names the heading's id.", keys: ["Escape (the browser's: closes a modal dialog, returnValue '')", "Tab (the browser's: a modal dialog keeps focus inside)"] },
  example: "<dialog class=\"dialog\" open aria-labelledby=\"dialog-h\"><h2 data-part=\"heading\" id=\"dialog-h\">Delete the file?</h2><p data-part=\"description\">It cannot be undone.</p><p>The file and its history go.</p><form method=\"dialog\" data-part=\"actions\"><ui-button type=\"submit\" value=\"cancel\">Cancel</ui-button><ui-button type=\"submit\" variant=\"primary\" value=\"ok\">Delete</ui-button></form></dialog>",
  examples: [
    { title: "Alert dialog", markup: "<dialog class=\"dialog\" role=\"alertdialog\" open aria-labelledby=\"alert-dialog-h\" aria-describedby=\"alert-dialog-d\"><h2 data-part=\"heading\" id=\"alert-dialog-h\">Delete the file?</h2><p data-part=\"description\" id=\"alert-dialog-d\">It cannot be undone.</p><form method=\"dialog\" data-part=\"actions\"><ui-button type=\"submit\" value=\"cancel\" autofocus>Cancel</ui-button><ui-button type=\"submit\" variant=\"primary\" value=\"ok\">Delete</ui-button></form></dialog>" },
  ],
  notes: [
    "An alert dialog is the same pattern with role=\"alertdialog\", aria-describedby on the message, and autofocus on the safe action (Cancel), so that openDialog's showModal puts focus there and not on the destructive one.",
    "There is no ui-dialog: the element is the browser's own dialog, with its top layer, its backdrop (::backdrop, unstyled), its focus trap when modal and its Escape.",
    "A click on the backdrop does not close it, and the pattern sets no closedby.",
    "Escape with a ui-select list open inside a modal dialog, measured in Chromium, Firefox and WebKit: the first Escape closes the list only (the select cancels the keydown, so the browser sends the dialog no close request); the second closes the dialog and resolves ''. The list is a popover, so it shows above the modal dialog in the top layer.",
    "A dialog removed while open fires no close and stays open in all three engines; put back, it is open and not modal, and openDialog resolves at its next close.",
  ],
});
