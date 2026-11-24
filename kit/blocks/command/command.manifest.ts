import { defineBlock } from '../../manifest.ts';

const LIST = `<div data-part="list"><div role="group" aria-label="File"><ui-option value="new">New file</ui-option><ui-option value="open">Open file</ui-option></div><div role="group" aria-label="View"><ui-option value="zoom-in">Zoom in</ui-option><ui-option value="zoom-out" disabled>Zoom out</ui-option></div></div>`;
const PALETTE = (open = '') => `<block-command><ui-button data-part="trigger">Commands</ui-button><dialog data-part="dialog" class="dialog"${open} aria-label="Commands"><ui-combobox aria-label="Command" placeholder="Type a command">${LIST}</ui-combobox></dialog></block-command>`;

/** <block-command>, the command palette. Consuming and authoring rules: ../CLAUDE.md */
export default defineBlock({
  id: "command",
  tag: "block-command",
  class: "BlockCommand",
  base: "UIElement",
  file: "command.js",
  css: "command.css",
  level: "region",
  summary: "A command palette: a modal dialog holding a combobox whose list is the author's commands, opened by a method or the author's trigger. Typing filters, Enter or a click runs the active command, and the page hears `command`.",
  props: [],
  children: [
    { part: "trigger", by: "author", what: "Optional, first: any element (a ui-button) that a click on opens the palette. It gets aria-haspopup=\"dialog\" unless it has one, and its click never submits a form around it." },
    { part: "dialog", by: "author", what: "A dialog.dialog (the dialog pattern) marked data-part=\"dialog\", with an aria-label, a direct child. It holds one ui-combobox with an aria-label, whose list part holds the commands as ui-option elements, alone or in div[role=group][aria-label] groups." },
  ],
  regions: [
    { part: "trigger", required: false, what: "A ui-button or any element, first: a click opens the palette; open() does the same from a script." },
    { part: "dialog", required: true, what: "A dialog.dialog named by aria-label, holding a ui-combobox of ui-option commands; a group's aria-label is drawn as its heading." },
  ],
  uses: { components: ["combobox", "option", "button"], patterns: ["dialog", "drawer"] },
  private: [],
  events: [
    { name: "command", when: "A command was run: Enter on the active command, or a click on one, after the palette has closed and focus has gone back. Bubbles, is not cancelable. `detail: { value, label, option }`: the option's value, its text and the element." },
  ],
  states: [
    "open",
  ],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--line-label", "--margin", "--page-margin", "--shell-measure", "--surface-padding", "--text-label"],
  colors: ["--color-muted"],
  properties: [
    { name: "--block-command-width", default: "var(--shell-measure, 44em)", note: "The dialog's width, a content measure (44F); the dialog pattern caps it one inset from each edge of the viewport. A pick of this lane." },
    { name: "--block-command-padding", default: "calc(var(--surface-padding, 1.5em) - var(--border, 1px))", note: "Inside the border, as a card's: the box sits one surface padding from the dialog's outer edge." },
    { name: "--block-command-top", default: "var(--page-margin, 2.375em)", note: "The dialog's distance from the top of the viewport (it is not centred, so the list under the box always has room). A pick of this fix lane." },
    { name: "--block-command-list-max-height", default: "calc(8 * var(--control-height, 2.375em) + 2 * var(--margin, 0.4375em))", note: "The most the list grows to: the combobox's own cap, eight rows; the room under the box caps it further." },
    { name: "--block-command-list-gap", default: "var(--margin, 0.4375em)", note: "Kept clear of the list above it (the combobox's offset) and below it, at the bottom of the viewport: the room is 100% of the area under the box, less two of these." },
    { name: "--block-command-group-gap", default: "var(--margin, 0.4375em)", note: "Above each group, and so between a group's last command and the next heading." },
    { name: "--block-command-group-padding-inline", default: "var(--margin, calc(7em / 14))", note: "A heading's text, one margin in: where a command's text starts. Written over the label's 14px at 16px text." },
    { name: "--block-command-group-font-size", default: "var(--text-label, 0.875em)" },
    { name: "--block-command-group-line-height", default: "var(--line-label, calc(22em / 14))", note: "The label line: written over the label's 14px at 16px text." },
    { name: "--block-command-group-font-weight", default: "500" },
    { name: "--block-command-group-fg", default: "var(--color-muted, dimgray)" },
  ],
  a11y: {
    role: null,
    name: "None of its own: the dialog is named by its aria-label, the combobox by its own, each command by its text.",
    keys: [
      "Enter or a click on the trigger opens the palette: focus is in the combobox's text, every command listed",
      "Typing filters the commands to those whose text starts with the text; Down and Up move the active command, wrapping, and skip disabled ones (the combobox's keys)",
      "Enter runs the active command: the palette closes, focus goes back to the trigger and `command` fires; with no command active it does nothing and submits nothing; held, it runs one",
      "Escape closes the list; the next Escape closes the palette, and focus goes back to the trigger",
    ],
    keymap: [
      { says: "Typing filters the commands to those whose text starts with the text; Down and Up move the active command, wrapping, and skip disabled ones (the combobox's keys)", markup: PALETTE(' open'), start: "ui-combobox [data-part=\"text\"]", keys: ["z"], expect: { states: { "ui-option[value=\"new\"][hidden]": true, "ui-option[value=\"zoom-in\"]:not([hidden])": true } } },
      { says: "Typing filters the commands to those whose text starts with the text; Down and Up move the active command, wrapping, and skip disabled ones (the combobox's keys)", markup: PALETTE(' open'), start: "ui-combobox [data-part=\"text\"]", keys: ["ArrowUp"], expect: { active: "ui-option[value=\"zoom-in\"]" } },
      { says: "Enter runs the active command: the palette closes, focus goes back to the trigger and `command` fires; with no command active it does nothing and submits nothing; held, it runs one", start: "ui-button[data-part=\"trigger\"]", before: ["Enter", "ArrowDown"], keys: ["Enter"], expect: { focus: "ui-button[data-part=\"trigger\"]", states: { open: false } } },
      { says: "Escape closes the list; the next Escape closes the palette, and focus goes back to the trigger", markup: PALETTE(' open'), start: "ui-combobox [data-part=\"text\"]", before: ["ArrowDown"], keys: ["Escape"], expect: { focus: "ui-combobox [data-part=\"text\"]", states: { open: true, "ui-combobox:state(open)": false } } },
      { says: "Escape closes the list; the next Escape closes the palette, and focus goes back to the trigger", start: "ui-button[data-part=\"trigger\"]", before: ["Enter", "ArrowDown", "Escape"], keys: ["Escape"], expect: { focus: "ui-button[data-part=\"trigger\"]", states: { open: false } } },
      { says: "Escape closes the list; the next Escape closes the palette, and focus goes back to the trigger", markup: PALETTE(' open'), start: "ui-combobox [data-part=\"text\"]", before: ["ArrowDown", "Escape"], keys: ["Escape"], expect: { states: { open: false } } },
    ],
  },
  example: PALETTE(),
  examples: [
    { title: "Shown open, in groups, with a disabled command", markup: PALETTE(' open') },
  ],
  counterExamples: [],
  notes: [
    "The palette is the combobox: the filter is its (an option is shown when its text or its value starts with the text, ignoring case), its keys, its list popover under the box and its rule that an option the author hid, or one inside a hidden element, is never active. The block adds the dialog, the trigger, `command`, the Escape order and the group headings. A command whose words are not at the start of its text is not found by typing a later word: give it a value that starts with them, as a keyword.",
    "Enter runs a command only when the list is open with one active, which Down or Up gives; typing leaves none active, so Down then Enter runs the first. With none active Enter does nothing. The block does not make the first command active itself: the combobox has no public way to set the active option.",
    "The block hears the press on a command and the Enter on the active one itself, in capture (a press goes no further; an Enter is prevented, which the combobox honours): the combobox makes no choice of its own, so the text is not rewritten, nothing is submitted under its name (give it no name), and a command whose value is the text typed still runs. `detail.option` is the element pressed or active, so two commands with one value are told apart. The text is emptied by open(), not by closing.",
    "A held Enter runs one command. Until the Enter's keyup every Enter keydown in the document is cancelled, so the trigger that gets focus back is not pressed again. Enter repeats that arrive after the palette opened by a held Enter are cancelled by the block, so a form around the trigger is never submitted.",
    "Escape: the list first (it is a layer of the document's stack, core/dismiss.js), then the dialog, also inside another modal dialog, which stays open. Typed text is not cleared by Escape, as it is in a bare combobox. A close by the browser (a form method=dialog) is the same close.",
    "Focus goes back to the element that was focused when open() was called, or to the trigger that was clicked (a click on a button does not focus it in Safari), when focus is in the dialog or on the body.",
    "What is hidden is the author's `hidden` on a command or a group; the combobox does not read a class or a style, so neither does the palette.",
    "A group with no command shown gets data-empty and is not drawn; its aria-label is drawn as its heading (a ::before). Commands, groups, the dialog and the trigger may be added at any time: nothing is kept from connect.",
    "The dialog hangs `--block-command-top` (one page margin) from the top of the viewport instead of being centred, and the list is capped by the room under the box, so at any text size it fits below the text being typed and scrolls when it is longer; it never slides over the box. A press on the dialog itself (its backdrop, its padding) keeps focus in the text.",
    "State `open` is true while the dialog is open: by open(), by the trigger, or because the author wrote `open` on the dialog.",
    "The trigger is any element that is a direct child marked data-part=\"trigger\"; the block cancels its click, so a native button with no type does not submit a form. Another element may call open() on the block.",
  ],
});
