import { defineComponent } from '../../manifest.ts';

/** <ui-select>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "select",
  tag: "ui-select",
  class: "UISelect",
  base: "UIFormElement",
  file: "select.js",
  css: "select.css",
  level: "control",
  summary: "A select. The element is the control: a box with an optional icon, the chosen option's text and a chevron, and a list the author writes that opens under it. It takes part in a form itself.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false, note: "An empty value is valueMissing." },
    { name: "value", type: "string", default: "", attribute: false, note: "A property only, never written to the DOM. Unset, it is the value attribute, else '' with a placeholder, else the first enabled option's value. Writing it fires no event." },
    { name: "defaultValue", type: "string", default: "", attribute: "value", note: "The value attribute: what the select shows until value is written or a pick is made, and what a form reset returns to." },
    { name: "placeholder", type: "string", default: "", note: "Shown, muted, while no option is chosen. With it, the value starts empty instead of the first option's." },
  ],
  children: [
    { part: "", by: "author", what: "Before the list: one ui-icon, which says what kind of value it is." },
    { part: "list", by: "author", what: "A div marked data-part=\"list\" holding the ui-option elements, at any depth. The element gives it role listbox, an id and popover=\"manual\", and shows it under the box while open. Nothing in it is moved or copied." },
    { part: "value", by: "element", what: "A span at the end, aria-hidden, holding the chosen option's text, or the placeholder. An author may write their own." },
    { part: "chevron", by: "element", what: "A span holding a caret-up-down svg (Phosphor), at the end, aria-hidden. An author may write their own instead." },
  ],
  events: [
    { name: "input", when: "A pick changed the value." },
    { name: "change", when: "A pick changed the value." },
  ],
  states: ["disabled", "invalid", "user-invalid", "open", "placeholder"],
  provides: ["SelectContext"],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--gutter", "--icon-md", "--inset", "--margin", "--slot", "--text-edge"],
  colors: ["--color-bad", "--color-edge", "--color-ink", "--color-muted", "--color-paper"],
  a11y: { role: "combobox (on the element, with a tab stop, aria-haspopup, aria-expanded, aria-controls and aria-activedescendant)", name: "A ui-field around it, a label for its id, or aria-label on the element.", keys: [
    "Closed: Down, Enter or Space opens on the selected option; Up and Home open on the first option, End on the last; a printable key opens on the first match",
    "Open: Up and Down move one option, Page Up and Page Down ten, Home and End to the ends; Enter, Space or Alt+Up picks and closes; Tab picks, closes and moves on; Escape closes without a pick",
    "Typeahead resets after 500 ms. Disabled options are skipped. The active option scrolls into view",
  ] },
  example: "<ui-select name=\"region\" placeholder=\"Choose a region\" required><ui-icon name=\"globe\"></ui-icon><div data-part=\"list\"><ui-option value=\"eu\">Europe</ui-option><ui-option value=\"us\">United States</ui-option></div></ui-select>",
  notes: [
    "A press anywhere on the box toggles the list. A click on an enabled option picks it, closes the list and fires input and change when the value changed. Escape closes it without a pick, and a press outside closes it and picks nothing. A disabled select, its own or a fieldset's, does none of it.",
    "Text sits two margins from the start, or M + S + G after an icon. The chevron is a slot box with an md glyph, one margin from the end, and text stops one gutter before it.",
    "The list opens one margin below the box (above it when it does not fit), at least as wide as the box and as wide as its widest option. Rows are one control tall inside one margin of padding (the border counted), with their text one margin in; the list has the control's corner and the rows the nested radius, a border and no shadow. It holds 8 rows and scrolls past that, and is capped by the room on the side it opens.",
    "The active row is tinted, the selected row is weight 500 and a disabled option is muted. The active option is named by aria-activedescendant while the list is open.",
    "Options may be added, removed, relabelled or disabled at any time, and may be defined after the select: the box and the value follow.",
    "Moving the active option changes no value; only a pick does, and it fires input and change only when the value changed. Up at the first option and Down at the last stay put; Page keys clamp; a disabled option is skipped by every key, and a list of disabled options has no active option.",
    "Typeahead matches the start of an option's text, ignoring case. The same character typed again steps through the options that start with it. Space belongs to the string while one is in progress. Keys with Control, Meta or Alt held are the browser's, except Alt+Up and Alt+Down. Focus leaving the select closes the list; Tab is not cancelled.",
    "Not in ui-join yet: join.css does not let it grow, and its corners do not read --radius-start or --radius-end.",
  ],
});
