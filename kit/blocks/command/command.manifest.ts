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
  summary: "A command palette: a modal dialog of a set height holding a combobox whose list is the author's commands, opened by a method or the author's trigger. Typing filters to the commands that contain the text and makes the first active, Enter or a click runs the active command, and the page hears `command`.",
  use: "For a palette of an application's commands that a person opens by a shortcut or a button and filters by typing.",
  avoid: [
    { when: "A button opens a few actions to pick from", instead: "ui-menu", why: "A menu shows every action at once, with no typing." },
  ],
  status: "experimental",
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
    { name: "--block-command-height", default: "calc(2 * var(--surface-padding, 1.5em) + 9 * var(--control-height, 2.375em) + 3 * var(--margin, 0.4375em))", note: "The dialog's set height, 9H + 3M + 2P (P the surface padding): the box (H), the list's gap (M) and the list's set height (8H + 2M) inside the padding and border, whatever the filter leaves. Change it with --block-command-list-height. A pick of L-040." },
    { name: "--block-command-padding", default: "calc(var(--surface-padding, 1.5em) - var(--border, 1px))", note: "Inside the border, as a card's: the box sits one surface padding from the dialog's outer edge." },
    { name: "--block-command-border-width", default: "var(--border, 1px)", note: "The dialog's border, as the dialog pattern draws it: counted where the list's room under the box is reckoned on a short viewport." },
    { name: "--block-command-top", default: "var(--page-margin, 2.375em)", note: "The dialog's distance from the top of the viewport (it is not centred, so the list under the box always has room). A pick of this fix lane." },
    { name: "--block-command-list-height", default: "calc(8 * var(--control-height, 2.375em) + 2 * var(--margin, 0.4375em))", note: "The list's set height, eight rows (the combobox's own cap), however many commands are shown: it scrolls inside it. On a viewport too short for it, the room under the box less a gap and the dialog's bottom caps it." },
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
      "Typing filters the commands to those whose text or value contains the text and makes the first active; Down and Up move the active command, wrapping, and skip disabled ones (the combobox's keys)",
      "Enter runs the active command, the first match once something is typed: the palette closes, focus goes back to the trigger and `command` fires; with no command active it does nothing and submits nothing; held, it runs one",
      "Escape clears the typed text and lists every command again; with the text empty it closes the palette, and focus goes back to the trigger",
    ],
    keymap: [
      { says: "Typing filters the commands to those whose text or value contains the text and makes the first active; Down and Up move the active command, wrapping, and skip disabled ones (the combobox's keys)", markup: PALETTE(' open'), start: "ui-combobox [data-part=\"text\"]", keys: ["z"], expect: { states: { "ui-option[value=\"new\"][hidden]": true, "ui-option[value=\"zoom-in\"]:not([hidden])": true } } },
      { says: "Typing filters the commands to those whose text or value contains the text and makes the first active; Down and Up move the active command, wrapping, and skip disabled ones (the combobox's keys)", markup: PALETTE(' open'), start: "ui-combobox [data-part=\"text\"]", keys: ["ArrowUp"], expect: { active: "ui-option[value=\"zoom-in\"]" } },
      { says: "Enter runs the active command, the first match once something is typed: the palette closes, focus goes back to the trigger and `command` fires; with no command active it does nothing and submits nothing; held, it runs one", start: "ui-button[data-part=\"trigger\"]", before: ["Enter", "ArrowDown"], keys: ["Enter"], expect: { focus: "ui-button[data-part=\"trigger\"]", states: { open: false } } },
      { says: "Enter runs the active command, the first match once something is typed: the palette closes, focus goes back to the trigger and `command` fires; with no command active it does nothing and submits nothing; held, it runs one", start: "ui-button[data-part=\"trigger\"]", before: ["Enter", "f", "i", "l"], keys: ["Enter"], expect: { focus: "ui-button[data-part=\"trigger\"]", states: { open: false } } },
      { says: "Escape clears the typed text and lists every command again; with the text empty it closes the palette, and focus goes back to the trigger", markup: PALETTE(' open'), start: "ui-combobox [data-part=\"text\"]", before: ["z"], keys: ["Escape"], expect: { focus: "ui-combobox [data-part=\"text\"]", states: { open: true, "ui-combobox:state(open)": true, "ui-combobox:state(empty)": true, "ui-option[value=\"new\"]:not([hidden])": true, "ui-option:state(active)": false } } },
      { says: "Escape clears the typed text and lists every command again; with the text empty it closes the palette, and focus goes back to the trigger", start: "ui-button[data-part=\"trigger\"]", before: ["Enter", "z", "Escape"], keys: ["Escape"], expect: { focus: "ui-button[data-part=\"trigger\"]", states: { open: false } } },
      { says: "Escape clears the typed text and lists every command again; with the text empty it closes the palette, and focus goes back to the trigger", start: "ui-button[data-part=\"trigger\"]", before: ["Enter"], keys: ["Escape"], expect: { focus: "ui-button[data-part=\"trigger\"]", states: { open: false } } },
      { says: "Escape clears the typed text and lists every command again; with the text empty it closes the palette, and focus goes back to the trigger", markup: PALETTE(' open'), start: "ui-combobox [data-part=\"text\"]", before: ["Alt+ArrowUp"], keys: ["Escape"], expect: { states: { open: false } } },
    ],
  },
  example: PALETTE(),
  examples: [
    { title: "Shown open, in groups, with a disabled command", markup: PALETTE(' open') },
  ],
  counterExamples: [],
  notes: [
    "The palette is the combobox: the filter is its (an option is shown when its text or its value contains the text anywhere, ignoring case), its keys, its list popover under the box and its rule that an option the author hid, or one inside a hidden element, is never active. The block adds the dialog, the trigger, `command`, the Escape rule, the set height and the group headings.",
    "Enter runs a command only when the list is open with one active. Typing makes the first match active, so typing then Enter runs the first match (the user's word of 2026-11-24, D69: \"Run the first match\"); Down and Up move it. Right after open(), or after an Escape cleared the text, every command is listed and none is active, so Enter does nothing until a key is typed or Down or Up is pressed.",
    "The block hears the press on a command and the Enter on the active one itself, in capture (a press goes no further; an Enter is prevented, which the combobox honours): the combobox makes no choice of its own, so the text is not rewritten, nothing is submitted under its name (give it no name), and a command whose value is the text typed still runs. `detail.option` is the element pressed or active, so two commands with one value are told apart. The text is emptied by open(), not by closing.",
    "A held Enter runs one command. Until the Enter's keyup every Enter keydown in the document is cancelled, so the trigger that gets focus back is not pressed again. Enter repeats that arrive after the palette opened by a held Enter are cancelled by the block, so a form around the trigger is never submitted.",
    "Escape: with text typed it clears the text and lists every command again, none active; with the text empty it closes the palette, whether the list is open or not (the user's word, D69: \"Escape first clears the text\"). This is the palette's rule: a bare combobox keeps its text on Escape. The combobox's open list is a layer of the document's stack (core/dismiss.js) and takes the key first; the block hears it after on its text and reopens the list on the cleared text; an Escape another layer took on another control in the dialog is left alone. A held Escape clears once and closes nothing until it is released (picked, not confirmed). The text is cleared by a property write, so no input or change fires (as open() empties it; picked, not confirmed). A modal dialog around the block stays open. A close by the browser (a form method=dialog) is the same close.",
    "Focus goes back to the element that was focused when open() was called, or to the trigger that was clicked (a click on a button does not focus it in Safari), when focus is in the dialog or on the body.",
    "What is hidden is the author's `hidden` on a command or a group; the combobox does not read a class or a style, so neither does the palette.",
    "A group with no command shown gets data-empty and is not drawn; its aria-label is drawn as its heading (a ::before). Commands, groups, the dialog and the trigger may be added at any time: nothing is kept from connect.",
    "The palette has a set height (the user's word, D69: \"use a set height on command palette\"): the dialog is `--block-command-height`, 9H + 3M + 2P (the box, a gap and the list's eight rows inside two surface paddings; 411px at 16px text with the tokens), and the list is `--block-command-list-height`, 8H + 2M, however many commands the filter leaves, scrolling inside it; so the palette does not change size as the list filters, and with two matches the list shows two rows and space under them (picked, not confirmed: the height). The dialog hangs `--block-command-top` (one page margin) from the top instead of being centred. On a viewport too short for it, the dialog is capped at the viewport less a top on each side and the list at the room under the box less a gap and the dialog's own bottom, so it never slides over the box or past the dialog. A press on the dialog's padding keeps focus in the text; a click on its backdrop closes the palette as `openDialog` does for any modal dialog, or, with the list open, closes the list first.",
    "Readonly (readonly on the combobox): the list never opens and no command runs, by Enter, by a press on one, or by a script's click (the user's word, D69: \"Read-only runs nothing\"). Escape closes the palette, since the text cannot be cleared.",
    "State `open` is true while the dialog is open: by open(), by the trigger, or because the author wrote `open` on the dialog.",
    "The trigger is any element that is a direct child marked data-part=\"trigger\"; the block cancels its click, so a native button with no type does not submit a form. Another element may call open() on the block.",
  ],
});
