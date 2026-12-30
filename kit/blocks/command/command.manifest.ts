import { defineBlock } from '../../manifest.ts';

const keys = (...k: string[]) => `<span data-part="end">${k.map((x) => `<kbd class="kbd">${x}</kbd>`).join(' ')}</span>`;
const note = (t: string) => `<span data-part="end">${t}</span>`;
const LIST = `<div data-part="list">`
  + `<div role="group" aria-label="Files" data-filter="files"><ui-option value="new"><ui-icon name="plus"></ui-icon><span data-part="label">New file</span>${keys('Ctrl', 'N')}</ui-option><ui-option value="open"><ui-icon name="file"></ui-icon><span data-part="label">Open file</span>${keys('Ctrl', 'O')}</ui-option><ui-option value="download"><ui-icon name="download"></ui-icon><span data-part="label">Download a copy</span>${note('PDF')}</ui-option></div>`
  + `<div role="group" aria-label="Settings" data-filter="settings"><ui-option value="prefs"><ui-icon name="gear"></ui-icon><span data-part="label">Preferences</span>${keys('Ctrl', ',')}</ui-option><ui-option value="account"><ui-icon name="user"></ui-icon><span data-part="label">Account</span>${note('Signed in')}</ui-option><ui-option value="delete" disabled><ui-icon name="trash"></ui-icon>Delete account</ui-option></div>`
  + `</div>`;
const FILTERS = `<ui-toggle-group data-part="filters" aria-label="Show" value="all"><ui-button value="all" variant="quiet">All</ui-button><ui-button value="files" variant="quiet">Files</ui-button><ui-button value="settings" variant="quiet">Settings</ui-button></ui-toggle-group>`;
const FOOTER = `<div data-part="footer"><span><kbd class="kbd">↑</kbd> <kbd class="kbd">↓</kbd> Move</span><span><kbd class="kbd">↵</kbd> Run</span><span><kbd class="kbd">Esc</kbd> Close</span></div>`;
const CLOSE = `<ui-button data-part="close" variant="quiet" aria-label="Close"><ui-icon name="x"></ui-icon></ui-button>`;
const PALETTE = (open = '') => `<block-command><ui-button data-part="trigger"><ui-icon name="magnifying-glass"></ui-icon>Search</ui-button><dialog data-part="dialog" class="dialog"${open} aria-label="Commands"><ui-combobox aria-label="Command" placeholder="Search commands"><ui-icon name="magnifying-glass"></ui-icon>${LIST}</ui-combobox>${CLOSE}${FILTERS}${FOOTER}</dialog></block-command>`;
const BARE = `<block-command><ui-button data-part="trigger">Commands</ui-button><dialog data-part="dialog" class="dialog" open aria-label="Commands"><ui-combobox aria-label="Command" placeholder="Type a command"><div data-part="list"><ui-option value="new">New file</ui-option><ui-option value="open">Open file</ui-option><ui-option value="quit">Quit</ui-option></div></ui-combobox></dialog></block-command>`;

/** <block-command>, the command palette. Consuming and authoring rules: ../CONTEXT.md */
const KEYS = [
  "Enter or a click on the trigger opens the palette: focus is in the combobox's text, every command listed",
  "Typing filters the commands to those whose label or value contains the text and makes the first active; Down and Up move the active command, wrapping, and skip disabled ones (the combobox's keys); a pointer moving over a command makes it active",
  "Enter runs the active command, the first match once something is typed: the palette closes, focus goes back to the trigger and `command` fires; with no command active it does nothing and submits nothing; held, it runs one",
  "Escape clears the typed text and lists every command again; with the text empty it closes the palette, and focus goes back to the trigger",
  "Left and Right, while the text is empty, move the filter to the previous or the next button of the filters, wrapping (mirrored right to left): the list shows only the groups it names, every group with all",
  "Tab moves from the search field to the filters, to the results list and to the close button, then back to the field; Shift+Tab goes back the same way; a part that is not there, or a list that is not drawn, is passed by",
  "On the results list Down and Up move the active command, wrapping, Home and End go to the first and the last, Enter runs it, and a printable character goes back to the search field, typed there",
];
const LIST_PART = "[data-part=\"list\"]";
const CLOSE_PART = "ui-button[data-part=\"close\"]";
const ALL = "ui-button[value=\"all\"]";
const TEXT = "ui-combobox [data-part=\"text\"]";
const TRIGGER = "ui-button[data-part=\"trigger\"]";

export default defineBlock({
  id: "command",
  tag: "block-command",
  class: "BlockCommand",
  base: "UIElement",
  file: "command.js",
  css: "command.css",
  level: "region",
  summary: "A command palette: a modal dialog of a set height with a bare search field across its top, optional filters under it, the author's commands flush below in quiet groups, each with an optional icon and a shortcut or note at its end, and an optional footer of key hints. Typing filters to the commands that contain the text and makes the first active, Enter or a click runs it, and the page hears `command`.",
  use: "For a palette of an application's commands that a person opens by a shortcut or a button and filters by typing.",
  avoid: [
    { when: "A button opens a few actions to pick from", instead: "ui-menu", why: "A menu shows every action at once, with no typing." },
  ],
  status: "experimental",
  props: [
    { name: "shortcut", type: "string", default: "", note: "A key that opens the palette from anywhere on the page, as \"Mod+K\": modifiers joined by + and then the key; Mod is Meta (⌘) on a Mac and Control elsewhere, and Ctrl, Alt, Shift and Meta name one each. Only that exact set of modifiers matches. A keydown the page's own handler prevented before the document's bubble, a repeat or a key during a composition opens nothing. Empty: no shortcut.", purpose: "config" },
  ],
  children: [
    { part: "trigger", by: "author", what: "Optional, first: any element (a ui-button) that a click on opens the palette. It gets aria-haspopup=\"dialog\" unless it has one, and its click never submits a form around it." },
    { part: "dialog", by: "author", what: "A dialog.dialog (the dialog pattern) marked data-part=\"dialog\", with an aria-label, a direct child. It holds one ui-combobox with an aria-label (optionally a leading ui-icon in it), whose list part holds the commands as ui-option elements, alone or in div[role=group][aria-label] groups, each optionally with a leading ui-icon and an end part (a shortcut in kbd.kbd elements, or a note). The block sets the combobox's `embedded` property. Beside the combobox, each optional and a direct child of the dialog: a close part (a ui-button, icon only, variant quiet), a filters part (a ui-toggle-group, single, of ui-button elements whose values name groups by their data-filter; \"all\" or none shows every group), an empty part (a p with the line shown when nothing matches; the block creates \"No results\" when there is none) and a footer part (a div of key hints, each a span of kbd.kbd keys and a word)." },
  ],
  regions: [
    { part: "trigger", required: false, what: "A ui-button or any element, first: a click opens the palette; open() or the shortcut does the same." },
    { part: "dialog", required: true, what: "A dialog.dialog named by aria-label, holding a ui-combobox of ui-option commands and, optionally, close, filters, empty and footer parts; a group's aria-label is drawn as its heading." },
  ],
  uses: { components: ["combobox", "option", "button", "toggle-group", "icon"], patterns: ["dialog", "drawer", "kbd"] },
  private: [],
  events: [
    { name: "command", when: "A command was run: Enter on the active command, or a click on one, after the palette has closed and focus has gone back. Bubbles, is not cancelable. `detail: { value, label, option }`: the option's value, its label (its text less an end part's) and the element." },
  ],
  states: [
    { name: "open", means: "The dialog is open.", reach: "open(), the trigger, the shortcut, or the author's open attribute on the dialog; closed by close(), a command, Escape on empty text, the close part or the backdrop", drive: { keys: ["Enter", "ArrowDown"], start: "ui-button[data-part=\"trigger\"]" } },
    { name: "caret-focus", means: "While the palette is open and its field can be typed in: the field draws no focus ring, the caret shows where focus is; the conformance gate takes focus on the state's field, the first text part, input or textarea inside it while that is editable, as drawn focus. A read-only field has no caret, so the state is off and the field draws the combobox's own ring.", reach: "as open", drive: { keys: ["Enter", "ArrowDown"], start: "ui-button[data-part=\"trigger\"]" } },
    { name: "empty", means: "The dialog is open and no command is shown: the empty part is drawn in the list's place.", reach: "typing, or a filter, that leaves no command shown" },
  ],
  provides: [],
  consumes: ["LocaleContext"],
  phrases: [
    { key: "noResults", default: "No results" },
  ],
  tokens: ["--control-border", "--control-height", "--radius-control", "--type-line-label", "--type-line-title", "--control-margin", "--page-margin", "--control-row-gap", "--layout-measure", "--control-slot", "--radius-surface", "--type-label", "--type-title"],
  colors: ["--color-hover", "--color-line", "--color-muted"],
  properties: [
    { name: "--block-command-width", default: "var(--layout-measure, 44em)", note: "The dialog's width, a content measure (44F); the dialog pattern caps it one inset from each edge of the viewport." },
    { name: "--block-command-height", default: "calc(11 * var(--control-height, 2.375em) + 15 * var(--control-margin, 0.4375em) + 3 * var(--control-border, 1px))", note: "The dialog's set height, 11H + 15M + 3B: the field (H + 2M), the filters (H + M), the list's eight rows and a margin at each end (8(H + M) + 2M) and the footer (H + 2M + B) inside the dialog's borders, whatever the filter leaves and whichever parts are written." },
    { name: "--block-command-top", default: "var(--page-margin, 2.375em)", note: "The dialog's distance from the top of the viewport: it is not centred, so the field stays where it is as the list filters." },
    { name: "--block-command-inset", default: "var(--control-slot, 1.5em)", note: "The most the dialog's sides keep from the viewport's: a narrow screen gives it more room than the dialog pattern's page margin does." },
    { name: "--block-command-radius", default: "var(--radius-surface, 1.1875em)", note: "The dialog's corner, the surface radius (a share of H, H / 2 by default, that a theme may set), in place of the dialog pattern's larger one." },
    { name: "--block-command-field-height", default: "calc(var(--control-height, 2.375em) + 2 * var(--control-margin, 0.4375em))", note: "The field's row, H + 2M: a control with a margin above and below it." },
    { name: "--block-command-field-padding-inline", default: "var(--control-margin, 0.4375em)", note: "The field's padding at its start, and at its end with no close part: one margin, as the rows sit." },
    { name: "--block-command-field-close-room", default: "calc(var(--control-height, 2.375em) + var(--control-margin, 0.4375em))", note: "The field's padding at its end when a close part is written: the close button and a margin." },
    { name: "--block-command-field-font-size", default: "var(--type-title, 1.125em)", note: "The field's text and placeholder: the title size, larger than a command." },
    { name: "--block-command-field-line-height", default: "var(--type-line-title, calc(26em / 18))", note: "Written over the title's 18px at 16px text." },
    { name: "--block-command-rule-width", default: "var(--control-border, 1px)", note: "The rule under the field and above the footer." },
    { name: "--block-command-rule-color", default: "var(--color-line, gainsboro)", note: "The rules, in the line role." },
    { name: "--block-command-close-inset", default: "var(--control-margin, 0.4375em)", note: "The close part's distance from the dialog's top and end edges: one margin, which centres it in the field's row." },
    { name: "--block-command-filters-height", default: "calc(var(--control-height, 2.375em) + var(--control-margin, 0.4375em))", note: "The filters' row, a control and a margin above it: the list starts under it." },
    { name: "--block-command-filters-padding", default: "var(--control-margin, 0.4375em)", note: "Above and at each side of the filters: one margin." },
    { name: "--block-command-list-padding", default: "var(--control-margin, 0.4375em)", note: "Between the dialog's sides and the rows: one margin." },
    { name: "--block-command-list-end", default: "var(--control-margin, 0.4375em)", note: "At each end of the list, a transparent border that a row scrolled under it never covers." },
    { name: "--block-command-row-height", default: "calc(var(--control-height, 2.375em) + var(--control-margin, 0.4375em))", note: "A command's row, H + M: taller than a select's option, as the references." },
    { name: "--block-command-empty-end-width", default: "var(--control-margin, 0.4375em)", note: "The field's empty ends: one margin, a row's own empty end, so with the field's padding the text sits 2M in, where a row's does." },
    { name: "--block-command-cell-width", default: "var(--control-height, 2.375em)", note: "The field's icon cell, which a row's matches. The control height, not a row's H + M." },
    { name: "--block-command-row-radius", default: "var(--radius-control, 0.625em)", note: "A command's corner, the control radius, which its filled active ground shows." },
    { name: "--block-command-active-bg", default: "var(--color-hover, gainsboro)", note: "The active command's ground: the neutral hover ground, as both references, in place of the option's tint." },
    { name: "--block-command-end-fg", default: "var(--color-muted, dimgray)", note: "A command's end part, its shortcut's words or its note: muted, a listed pair on the hover ground." },
    { name: "--block-command-group-gap", default: "var(--control-margin, 0.4375em)", note: "Above each group, and so between a group's last command and the next heading." },
    { name: "--block-command-group-padding-inline", default: "var(--control-margin, calc(7em / 14))", note: "A heading's text, one margin in beside the list's margin: where a command's text starts, a row's empty end. Written over the label's 14px at 16px text." },
    { name: "--block-command-group-padding-bottom", default: "var(--control-margin, calc(7em / 14))", note: "Under a heading, over its first command. Written over the label's 14px at 16px text." },
    { name: "--block-command-group-font-size", default: "var(--type-label, 0.875em)" },
    { name: "--block-command-group-line-height", default: "var(--type-line-label, calc(22em / 14))", note: "The label line: written over the label's 14px at 16px text." },
    { name: "--block-command-group-font-weight", default: "500" },
    { name: "--block-command-group-fg", default: "var(--color-muted, dimgray)", note: "A heading's colour: quiet, so it does not read as a command." },
    { name: "--block-command-empty-padding-inline", default: "calc(2 * var(--control-margin, 0.4375em))", note: "The empty line's text, where a command's text is: the list's margin and a row's empty end, 2M." },
    { name: "--block-command-empty-line-height", default: "calc(var(--control-height, 2.375em) + var(--control-margin, 0.4375em))", note: "The empty line, one row tall." },
    { name: "--block-command-empty-fg", default: "var(--color-muted, dimgray)", note: "The empty line's colour." },
    { name: "--block-command-footer-height", default: "calc(var(--control-height, 2.375em) + 2 * var(--control-margin, 0.4375em) + var(--control-border, 1px))", note: "The footer: a control and a margin above and below it, under its rule." },
    { name: "--block-command-footer-padding-inline", default: "var(--control-margin, 0.4375em)", note: "The footer's hints, one margin in." },
    { name: "--block-command-footer-gap", default: "var(--control-row-gap, 0.875em)", note: "Between the footer's hints." },
    { name: "--block-command-footer-hint-gap", default: "var(--control-margin, 0.4375em)", note: "Between a hint's keys and its word." },
    { name: "--block-command-footer-fg", default: "var(--color-muted, dimgray)", note: "The footer's words; each kbd keeps the kbd pattern's own." },
  ],
  a11y: {
    role: null,
    name: "None of its own: the dialog is named by its aria-label, the combobox by its own, each command by its label (an end part is aria-hidden), the filters by their aria-label and the close button by its own.",
    keys: KEYS,
    keymap: [
      { says: KEYS[1], markup: PALETTE(' open'), start: TEXT, keys: ["p"], expect: { states: { "ui-option[value=\"new\"][hidden]": true, "ui-option[value=\"prefs\"]:not([hidden])": true }, active: "ui-option[value=\"open\"]" } },
      { says: KEYS[1], markup: PALETTE(' open'), start: TEXT, keys: ["ArrowUp"], expect: { active: "ui-option[value=\"account\"]" } },
      { says: KEYS[2], start: TRIGGER, before: ["Enter", "ArrowDown"], keys: ["Enter"], expect: { focus: TRIGGER, states: { open: false } } },
      { says: KEYS[2], start: TRIGGER, before: ["Enter", "f", "i", "l"], keys: ["Enter"], expect: { focus: TRIGGER, states: { open: false } } },
      { says: KEYS[3], markup: PALETTE(' open'), start: TEXT, before: ["p"], keys: ["Escape"], expect: { focus: TEXT, states: { open: true, "ui-combobox:state(open)": true, "ui-combobox:state(empty)": true, "ui-option[value=\"new\"]:not([hidden])": true, "ui-option:state(active)": false } } },
      { says: KEYS[3], start: TRIGGER, before: ["Enter", "p", "Escape"], keys: ["Escape"], expect: { focus: TRIGGER, states: { open: false } } },
      { says: KEYS[3], start: TRIGGER, before: ["Enter"], keys: ["Escape"], expect: { focus: TRIGGER, states: { open: false } } },
      { says: KEYS[3], markup: PALETTE(' open'), start: TEXT, before: ["Alt+ArrowUp"], keys: ["Escape"], expect: { states: { open: false } } },
      { says: KEYS[4], markup: PALETTE(' open'), start: TEXT, keys: ["ArrowRight"], expect: { focus: TEXT, states: { "[data-filter=\"settings\"][hidden]": true, "[data-filter=\"files\"]:not([hidden])": true, "ui-button[value=\"files\"][aria-pressed=\"true\"]": true } } },
      { says: KEYS[4], markup: PALETTE(' open'), start: TEXT, keys: ["ArrowLeft"], expect: { focus: TEXT, states: { "[data-filter=\"files\"][hidden]": true, "[data-filter=\"settings\"]:not([hidden])": true } } },
      { says: KEYS[4], markup: PALETTE(' open'), start: TEXT, before: ["ArrowRight"], keys: ["ArrowLeft"], expect: { states: { "[data-filter=\"files\"]:not([hidden])": true, "[data-filter=\"settings\"]:not([hidden])": true } } },
      { says: KEYS[5], markup: PALETTE(' open'), start: TEXT, keys: ["Tab"], expect: { focus: ALL } },
      { says: KEYS[5], markup: PALETTE(' open'), start: ALL, keys: ["Tab"], expect: { focus: LIST_PART, active: "ui-option[value=\"new\"]" } },
      { says: KEYS[5], markup: PALETTE(' open'), start: LIST_PART, keys: ["Tab"], expect: { focus: CLOSE_PART } },
      { says: KEYS[5], markup: PALETTE(' open'), start: CLOSE_PART, keys: ["Tab"], expect: { focus: TEXT } },
      { says: KEYS[5], markup: PALETTE(' open'), start: TEXT, keys: ["Shift+Tab"], expect: { focus: CLOSE_PART } },
      { says: KEYS[5], markup: PALETTE(' open'), start: LIST_PART, keys: ["Shift+Tab"], expect: { focus: ALL } },
      { says: KEYS[5], markup: PALETTE(' open'), start: ALL, keys: ["Shift+Tab"], expect: { focus: TEXT } },
      { says: KEYS[6], markup: PALETTE(' open'), start: LIST_PART, keys: ["ArrowDown"], expect: { focus: LIST_PART, active: "ui-option[value=\"open\"]" } },
      { says: KEYS[6], markup: PALETTE(' open'), start: LIST_PART, keys: ["ArrowUp"], expect: { active: "ui-option[value=\"account\"]" } },
      { says: KEYS[6], markup: PALETTE(' open'), start: LIST_PART, keys: ["End"], expect: { active: "ui-option[value=\"account\"]" } },
      { says: KEYS[6], markup: PALETTE(' open'), start: LIST_PART, before: ["End"], keys: ["Home"], expect: { active: "ui-option[value=\"new\"]" } },
      { says: KEYS[6], start: TRIGGER, before: ["Enter", "Tab", "Tab", "ArrowDown"], keys: ["Enter"], expect: { focus: TRIGGER, states: { open: false } } },
      { says: KEYS[6], markup: PALETTE(' open'), start: LIST_PART, keys: ["d"], expect: { focus: TEXT, states: { "ui-option[value=\"new\"][hidden]": true, "ui-option[value=\"download\"]:not([hidden])": true } } },
    ],
  },
  example: PALETTE(),
  examples: [
    { title: "Shown open: a search icon, a close button, filters, groups of commands with icons, shortcuts and notes, a disabled command, and a footer of key hints", markup: PALETTE(' open') },
    { title: "The least it takes: a combobox of commands, with no icon, filters, close button or footer", markup: BARE },
  ],
  counterExamples: [],
  notes: [
    "The empty line the block makes says the phrase noResults: English, or the page's table for the nearest lang (provideLocale or ui-locale), rewritten when the table changes; an empty part the author wrote, or text put in the one the block made, is kept.",
    "The palette is the combobox, embedded: the filter is its (an option is shown when its label or its value contains the text anywhere, ignoring case), its keys and its rule that an option the author hid, or one inside a hidden element, is never active. The block sets its `embedded` property, so the list is no popup and no layer of its own: it is drawn flush in the dialog, under the field (and the filters) down to the footer, and a pointer moving over a command makes it active. The block adds the dialog, the trigger, the shortcut, `command`, the Escape rule, the filters, the close button, the empty line, the set height and the group headings.",
    "The field is a bare line across the top, H + 2M tall: the combobox with no border, ground, chevron or focus ring, its text at the title size, its leading icon and its text where a command's icon and text sit, and a rule in the line role under it. Focus in the field is shown by the caret and the open palette, as in both references.",
    "Everything sits one margin in from the dialog's sides: the field's icon and text, the rows, the headings, the filters and the footer's hints. A command's row is H + M tall, its ends the option's own cells: its text starts half a control height in, or at H after an icon cell, and the field's icon and text are given the same cells; a heading is one margin under the group above and one margin over its first command. The active command is filled with the hover ground (neutral 4, `--color-hover`), as both references draw it, with the control radius; its end part is muted, a listed pair on that ground (picked, not confirmed). The dialog's corner is the surface radius (`--block-command-radius`).",
    "Enter runs a command only when the list is open with one active. Typing makes the first match active, so typing then Enter runs the first match; Down and Up move it, and a pointer moving over a command makes it active. Right after open(), or after an Escape cleared the text, every command is listed and none is active, so Enter does nothing until a key is typed, Down or Up is pressed or the pointer moves over a command.",
    "The block hears the press on a command and the Enter on the active one itself, in capture (a press goes no further; an Enter is prevented, which the combobox honours): the combobox makes no choice of its own, so the text is not rewritten, nothing is submitted under its name (give it no name), and a command whose value is the text typed still runs. `detail.option` is the element pressed or active, so two commands with one value are told apart; `detail.label` is the label, without an end part's shortcut or note. The text is emptied by open(), not by closing.",
    "A held Enter runs one command. Until the Enter's keyup every Enter keydown in the document is cancelled, so the trigger that gets focus back is not pressed again. Enter repeats that arrive after the palette opened by a held Enter are cancelled by the block, so a form around the trigger is never submitted.",
    "Escape: with text typed it clears the text and lists every command again, none active; with the text empty it closes the palette, whether the list is open or not. The block hears it first, in capture, so the embedded list never takes it; an Escape another layer took on another control in the dialog is left alone. A held Escape clears once and closes nothing until it is released (picked, not confirmed). The text is cleared by a property write, so no input or change fires. A modal dialog around the block stays open. A close by the browser (a form method=dialog) is the same close, and a click on the backdrop closes the palette at once: the list is part of the dialog, no layer of its own (earlier, it closed the popup list first).",
    "The filters: a ui-toggle-group marked data-part=\"filters\", single, whose buttons' values name groups by their data-filter. With a value other than '' or \"all\", the block writes `hidden` on every group whose data-filter differs (and takes off only what it wrote); a group with no data-filter and a command outside a group stay under every filter. Left and Right on the text, while it is empty and with no modifier, move the filter to the previous or the next enabled button, wrapping, mirrored right to left (picked, not confirmed: the reference uses the same keys); a press on a button changes it too, and keeps the focus in the text. With text typed, Left and Right move the caret as in any text.",
    "Focus goes back to the element that was focused when open() was called, or to the trigger that was clicked (a click on a button does not focus it in Safari), when focus is in the dialog or on the body. A click on the close part closes the palette the same way; the press keeps the focus in the text until then.",
    "What is hidden is the author's `hidden` on a command or a group, or the filter's; the combobox does not read a class or a style, so neither does the palette.",
    "A group with no command shown gets data-empty and is not drawn; its aria-label is drawn as its heading (a ::before), a quiet label one margin under the group above. While the palette is open and no command is shown (the text or the filter leaves none) the block has :state(empty) and the empty part is drawn in the list's place: the author's, or a p saying \"No results\" the block makes the first time it is open. Commands, groups, the dialog and the trigger may be added at any time: nothing is kept from connect.",
    "The palette has a set height: the dialog is `--block-command-height`, 11H + 15M + 3B (the field H + 2M, the filters H + M, the list's eight rows of H + M inside a margin at each end, the footer H + 2M + B and the dialog's two borders; 526px at 16px text with the tokens), whichever parts are written, so the list takes what a missing part leaves; the list scrolls inside it and the space under its last row is the dialog's own ground (picked, not confirmed: the height). The dialog hangs `--block-command-top` (one page margin) from the top instead of being centred. On a viewport too short for it, the dialog is capped at the viewport less a top on each side, and the list ends at the footer with it.",
    "The filters and the footer each keep to one line, so the list's place below is known: the filters scroll sideways where the chips do not fit; a hint of the footer that does not fit wraps below its clip, so the first hints stay and the last go. The dialog keeps at most one slot (`--block-command-inset`, the viewport's own, not the palette's inset) from the viewport's sides.",
    "Readonly (readonly on the combobox): the list never opens and no command runs, by Enter, by a press on one, or by a script's click. Escape closes the palette, since the text cannot be cleared. With the list closed (read-only, Alt+Up) the list's place is blank.",
    "State `open` is true while the dialog is open: by open(), by the trigger, by the shortcut, or because the author wrote `open` on the dialog.",
    "The trigger is any element that is a direct child marked data-part=\"trigger\"; the block cancels its click, so a native button with no type does not submit a form. Another element may call open() on the block.",
  ],
  decisions: {
    "notes.The field is a": ["L-069: the user, 2026-11-27: \"don't use focus rect on input field focus\""],
    "states.caret-focus": ["L-069: the user, 2026-11-27: \"don't use focus rect on input field focus\""],
    "properties.--block-command-height": ["L-069: a pick", "L-103: took the slot out"],
    "properties.--block-command-radius": ["D89", "D92", "L-069: a pick"],
    "properties.--block-command-empty-end-width": ["D112"],
    "properties.--block-command-active-bg": ["L-069: a pick"],
    "properties.--block-command-group-padding-inline": ["D112"],
    "properties.--block-command-empty-padding-inline": ["D112"],
    "notes.Everything sits one": ["L-103: the user: \"too much padding/inset now\", which took the slot of 2026-11-27 down to a margin", "D85", "D86"],
    "notes.Enter runs a": ["D69: the user, 2026-11-24: \"Run the first match\""],
    "notes.Escape: with text": ["D69: the user, 2026-11-24: \"Escape first clears the text\"", "L-069"],
    "notes.The palette has": ["D69: the user, 2026-11-24: \"use a set height on command palette\""],
    "notes.Readonly (readonly on": ["D69: the user, 2026-11-24: \"Read-only runs nothing\""],
  },
});
