import { defineBlock } from '../../manifest.ts';

/** <block-dialog>, a trigger that opens a dialog (A2UI's Modal). Consuming and authoring rules: ../CLAUDE.md */
const CLOSE = `<ui-button data-part="close" variant="quiet" aria-label="Close"><ui-icon name="x"></ui-icon></ui-button>`;
const SHARE = (open = '', close = CLOSE) => `<block-dialog><ui-button data-part="trigger">Share</ui-button><dialog data-part="dialog" class="dialog"${open} aria-labelledby="block-dialog-h"><div data-part="head"><h2 data-part="heading" id="block-dialog-h">Share this page</h2><p data-part="description">Anyone with the link can view it.</p></div><p>The link opens the page as it is now.</p><form method="dialog" data-part="actions"><ui-button type="submit" value="cancel">Cancel</ui-button><ui-button type="submit" variant="primary" value="copy">Copy link</ui-button></form>${close}</dialog></block-dialog>`;
/** The close part as the dialog's only control: Enter opens the dialog with focus on it. */
const ONLY_CLOSE = `<block-dialog><ui-button data-part="trigger">About</ui-button><dialog data-part="dialog" class="dialog" aria-label="About"><p>Version 0.35.0.</p>${CLOSE}</dialog></block-dialog>`;
const KEYS = [
  "Enter or Space on the trigger opens the dialog, modal: focus moves into it, to its first control (the browser's)",
  "Escape closes the dialog (the browser's), and focus goes back to the trigger",
  "Enter or Space on the close part closes the dialog, and focus goes back to the trigger",
  "Tab and Shift+Tab move between the dialog's controls (the browser's, while it is modal)",
];
const TRIGGER = "ui-button[data-part=\"trigger\"]";
const IN_DIALOG = "dialog[data-part=\"dialog\"] *";

export default defineBlock({
  id: "dialog",
  tag: "block-dialog",
  class: "BlockDialog",
  base: "UIElement",
  file: "dialog.js",
  css: "dialog.css",
  level: "region",
  summary: "A trigger the person sees and a dialog that opens over the page, modal, when it is pressed: centred, or below a width a bottom sheet along the viewport's bottom edge; it closes by an optional close part, the backdrop or Escape, and focus goes back to the trigger.",
  use: "For content that opens over the page from a button the person sees, and shuts the rest of the page until they close it: a form, a confirmation, details to read.",
  avoid: [
    { when: "The content opens beside its button and the page stays usable while it is open", instead: "ui-popover", why: "A popover is not modal: it opens by its anchor, the page behind it still takes presses, and it closes when the person clicks away." },
    { when: "The page opens the dialog itself, from a script, with no trigger of its own", instead: "dialog.dialog", why: "The dialog pattern with openDialog is the whole of it; the block only adds the trigger and the sheet." },
  ],
  status: "experimental",
  props: [],
  children: [
    { part: "trigger", by: "author", what: "Optional, first: any element (a ui-button) that a click on opens the dialog. It gets aria-haspopup=\"dialog\" unless it has one; its click never submits a form around it; a disabled one opens nothing." },
    { part: "dialog", by: "author", what: "A dialog.dialog (the dialog pattern) marked data-part=\"dialog\", a direct child, named by aria-labelledby or aria-label: its head, its body, its actions as the pattern says, and optionally a close part." },
    { part: "close", by: "author", what: "Optional, a direct child of the dialog: a quiet icon button with an aria-label (ui-button with a ui-icon name=\"x\"); a click on it closes the dialog. It sits in the dialog's top end corner, centred on the heading's first line, and the head leaves it room." },
  ],
  regions: [
    { part: "trigger", required: false, what: "A ui-button or any element: a click opens the dialog; open() does the same." },
    { part: "dialog", required: true, what: "A dialog.dialog named by aria-labelledby or aria-label, holding the content and, optionally, a close part." },
  ],
  uses: { components: ["button", "icon"], patterns: ["dialog", "drawer"] },
  private: [],
  events: [],
  states: [
    { name: "open", means: "The dialog is open.", reach: "open(), a press on the trigger, or the author's open attribute on the dialog; closed by close(), the close part, Escape, the backdrop or a form method=\"dialog\" inside", drive: { keys: ["Enter"], start: TRIGGER } },
  ],
  provides: [],
  consumes: [],
  tokens: ["--control-border", "--control-height", "--levels-dialog-padding", "--radius-dialog", "--type-line-title", "--control-margin", "--page-margin", "--layout-measure"],
  colors: [],
  properties: [
    { name: "--block-dialog-sheet-below", default: "var(--layout-measure, 44em)", note: "The width under which the dialog is a bottom sheet: the content measure, 44F (616px at 14px text). Compared with the viewport's width (100vw) by a clamp, with no media query, since a media query does not see F. A pick." },
    { name: "--block-dialog-inset", default: "var(--page-margin, 2.375em)", note: "What the centred dialog keeps from each edge of the viewport, as the dialog pattern does; the sheet keeps it at its top only." },
    { name: "--block-dialog-radius", default: "var(--radius-dialog, 1.625em)", note: "The dialog's corners, the pattern's; the sheet's bottom corners are square." },
    { name: "--block-dialog-border-width", default: "var(--control-border, 1px)", note: "The dialog's border, the pattern's; the sheet draws it at its top only." },
    { name: "--block-dialog-close-top", default: "calc(var(--levels-dialog-padding, 2.375em) - var(--control-border, 1px) + (var(--type-line-title, 1.625em) - var(--control-height, 2.375em)) / 2)", note: "The close part's distance from the dialog's top and end edges, inside the border: the pattern's padding, less half of what the control is taller than the heading's line, so it is centred on that line." },
    { name: "--block-dialog-close-room", default: "calc((var(--type-line-title, 1.625em) + var(--control-height, 2.375em)) / 2 + var(--control-margin, 0.4375em))", note: "The head's padding at its end while a close part is drawn: (L + H) / 2, as far as the close button reaches past the content's end edge, and a margin." },
  ],
  a11y: {
    role: null,
    name: "None of its own: the dialog is named by its aria-labelledby or aria-label, the trigger by its text, the close part by its aria-label.",
    keys: KEYS,
    keymap: [
      { says: KEYS[0], start: TRIGGER, keys: ["Enter"], expect: { focus: IN_DIALOG, states: { open: true } } },
      { says: KEYS[0], start: TRIGGER, keys: ["Space"], expect: { focus: IN_DIALOG, states: { open: true } } },
      { says: KEYS[1], start: TRIGGER, before: ["Enter"], keys: ["Escape"], expect: { focus: TRIGGER, states: { open: false } } },
      { says: KEYS[2], markup: ONLY_CLOSE, start: TRIGGER, before: ["Enter"], keys: ["Enter"], expect: { focus: TRIGGER, states: { open: false } } },
      { says: KEYS[2], markup: ONLY_CLOSE, start: TRIGGER, before: ["Enter"], keys: ["Space"], expect: { focus: TRIGGER, states: { open: false } } },
    ],
  },
  example: SHARE(),
  examples: [
    { title: "Shown open: a heading and its sentence, a body, two actions and a close part", markup: SHARE(' open') },
    { title: "With no close part: Escape, the backdrop and the actions close it", markup: SHARE('', '') },
  ],
  counterExamples: [],
  notes: [
    "A2UI's Modal (v1.0 basic catalog): its `trigger` child is the trigger part and its `content` child is what the dialog holds. The guide's ways to close are an X (the close part), the backdrop and, here, Escape; its swipe to dismiss is not built.",
    "The dialog is the dialog pattern, opened modal by openDialog (kit/core/dialog.js): a backdrop click closes it as Escape does, a form method=\"dialog\" inside closes it with the pressed button's value as its returnValue, and the browser keeps Tab inside it.",
    "Below --block-dialog-sheet-below (the content measure, 44F) the modal dialog is a bottom sheet, the guide's mobile form: the viewport's whole width, flush on the bottom edge, its top corners round and the others square, with no border but at its top, at most the viewport less one inset tall. The drawer pattern is an inline-end side sheet with no bottom placement, and a dialog carries one pattern's class, so the block draws the sheet itself from the dialog pattern's box. A pick.",
    "Centred, it carries no transform, so a ui-select or ui-combobox inside it places its list under its box in the three engines (a transform on an ancestor of the anchor misplaces an anchored list in Firefox, by the transform's offset). As a sheet it keeps a translate of half its height to lie flush, so in Firefox a list opened inside a sheet is misplaced: a limit of the engine, pinned by a test that goes red when it is fixed.",
    "A dialog opened by the author's open attribute is not modal and is drawn as the pattern draws it, centred in its place, never as a sheet.",
    "Focus goes back to what had focus when it opened, or to the trigger that was clicked (WebKit focuses no button on a click), when focus is then in the dialog, nowhere, or on an ancestor of it.",
    "A held Enter that opens the dialog, or closes it from the close part or an action of a form method=\"dialog\", does nothing more until it is released: every Enter keydown in the document is cancelled until its keyup, so the control that gets focus is not pressed by the repeats.",
    "Against ui-popover: a popover is not modal, opens by its anchor and leaves the page usable; this block shuts the page behind its dialog until it closes.",
  ],
});
