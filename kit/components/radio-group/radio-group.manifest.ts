import { defineComponent } from '../../manifest.ts';

/** <ui-radio-group>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "radio-group",
  tag: "ui-radio-group",
  class: "UIRadioGroup",
  base: "UIFormElement",
  file: "radio-group.js",
  css: "radio-group.css",
  kinds: ["group", "form-control"],
  summary: "Holds one value for the radios inside it, at any depth, and is one tab stop.",
  use: "One choice among a few, all visible at once: the radios sit in a column inside it, or in a row for two or three short ones (Yes, No).",
  avoid: [
    { when: "More than seven options, or space is short", instead: "ui-select", why: "Every radio is drawn at once, in a column, so more than seven take much room; a select shows only the chosen option until it is opened." },
  ],
  status: "stable",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under.", purpose: "id" },
    { name: "value", type: "string", default: "", note: "The value. A string, as in a native control.", purpose: "state" },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled.", purpose: "state" },
    { name: "required", type: "boolean", default: false, purpose: "state" },
    { name: "size", type: "enum", default: "md", values: ["sm", "md", "lg"], note: "The size of every radio in it that has no size of its own, by a rule in radio.css on this attribute; a radio's own size wins. The group's own layout does not change.", purpose: "config", valueNotes: {
      sm: "A dense place, or a group beside label-sized text: every mark F.",
      md: "The default: every mark as tall as a button's md icon, between F and S (1.5F − 4).",
      lg: "Every mark fills its slot, S.",
    } },
    { name: "orientation", type: "enum", default: "vertical", values: ["vertical", "horizontal"], note: "Which way the radios run. All four arrow keys move and select in both.", purpose: "config", valueNotes: {
      vertical: "A column, one field gap apart: the usual one, easy to scan, whatever the length of the labels.",
      horizontal: "A row, one row gap apart, that wraps: two or three options with a word each, such as Yes and No.",
    } },
  ],
  children: [
    { part: "", by: "author", what: "ui-radio elements, at any depth.", accepts: ["option", "group"], count: "many" },
  ],
  effects: [
    { on: "option", does: "Checks the radio whose value equals its own, and makes the checked radio, or the first enabled one when none is checked or the checked one is disabled, the group's one tab stop" },
  ],
  events: [
    { name: "beforechange", when: "Before each new value from a gesture or an action, before the input that announces it. `detail: { key, value, previous, reason, source, event }`, with reason `item-press` (a radio's click or Space), `list-navigation` (an arrow key) or `imperative` (an action). Cancel it to refuse the change: the value stays, and focus stays where an arrow key moved it. Never for a property write or a form reset.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "When the user picks a radio, or `setValue()`, `select()` or an agent's action does." },
    { name: "change", when: "When the user picks a radio, or `setValue()`, `select()` or an agent's action does." },
  ],
  states: [
    { name: "disabled", means: "Takes no change and disables every radio in it.", reach: "the disabled attribute, or a disabled fieldset above" },
    { name: "invalid", means: "The value is invalid: required and empty, or a custom message is set.", reach: "set by the element itself, from its value" },
    { name: "user-invalid", means: "Invalid and the person has been told.", reach: "set by the element itself, after a change, a failed submit or a script's checkValidity()" },
  ],
  provides: ["RadioContext"],
  consumes: ["LocaleContext"],
  phrases: [
    { key: "fillIn", default: "Please fill in this field." },
  ],
  tokens: ["--control-row-gap", "--levels-field-gap"],
  colors: [],
  properties: [
    { name: "--radio-group-gap", default: "var(--levels-field-gap, 0.4375em)", note: "The space between the radios in a column." },
    { name: "--radio-group-horizontal-gap", default: "var(--control-row-gap, 0.875em)", note: "With orientation horizontal: the space between the radios, and between the lines when they wrap; the gap between controls side by side." },
  ],
  a11y: { role: "radiogroup (on the element), with aria-orientation when horizontal", name: "aria-label on the element, or a ui-field around it.", keys: ["Arrow keys move and select"],
    apgPattern: { name: "Radio Group", url: "https://www.w3.org/WAI/ARIA/apg/patterns/radio/" },
    tabStops: 1,
    keymap: [
      { says: "Arrow keys move and select", "markup": "<ui-radio-group aria-label=\"Plan\" value=\"team\"><ui-radio value=\"free\">Free</ui-radio><ui-radio value=\"team\">Team</ui-radio><ui-radio value=\"corp\">Enterprise</ui-radio></ui-radio-group>", "start": "tab", "keys": ["ArrowDown"], "expect": {"focus": "ui-radio[value=\"corp\"]", "states": {"ui-radio[value=\"corp\"]:state(checked)": true, "ui-radio[value=\"team\"]:state(checked)": false}, "changes": 1} },
      { says: "Arrow keys move and select", "markup": "<ui-radio-group aria-label=\"Plan\" value=\"team\"><ui-radio value=\"free\">Free</ui-radio><ui-radio value=\"team\">Team</ui-radio><ui-radio value=\"corp\">Enterprise</ui-radio></ui-radio-group>", "start": "tab", "keys": ["ArrowRight"], "expect": {"focus": "ui-radio[value=\"corp\"]", "states": {"ui-radio[value=\"corp\"]:state(checked)": true, "ui-radio[value=\"team\"]:state(checked)": false}, "changes": 1} },
      { says: "Arrow keys move and select", "markup": "<ui-radio-group aria-label=\"Plan\" value=\"team\"><ui-radio value=\"free\">Free</ui-radio><ui-radio value=\"team\">Team</ui-radio><ui-radio value=\"corp\">Enterprise</ui-radio></ui-radio-group>", "start": "tab", "keys": ["ArrowUp"], "expect": {"focus": "ui-radio[value=\"free\"]", "states": {"ui-radio[value=\"free\"]:state(checked)": true, "ui-radio[value=\"team\"]:state(checked)": false}, "changes": 1} },
      { says: "Arrow keys move and select", "markup": "<ui-radio-group aria-label=\"Plan\" value=\"team\"><ui-radio value=\"free\">Free</ui-radio><ui-radio value=\"team\">Team</ui-radio><ui-radio value=\"corp\">Enterprise</ui-radio></ui-radio-group>", "start": "tab", "keys": ["ArrowLeft"], "expect": {"focus": "ui-radio[value=\"free\"]", "states": {"ui-radio[value=\"free\"]:state(checked)": true, "ui-radio[value=\"team\"]:state(checked)": false}, "changes": 1} },
      { says: "Arrow keys move and select", "markup": "<ui-radio-group aria-label=\"Plan\" value=\"team\"><ui-radio value=\"free\">Free</ui-radio><ui-radio value=\"team\">Team</ui-radio><ui-radio value=\"corp\">Enterprise</ui-radio></ui-radio-group>", "start": "tab", "before": ["ArrowDown"], "keys": ["ArrowDown"], "expect": {"focus": "ui-radio[value=\"free\"]", "states": {"ui-radio[value=\"free\"]:state(checked)": true, "ui-radio[value=\"corp\"]:state(checked)": false}, "changes": 1} },
      ...[["ArrowRight", "corp"], ["ArrowDown", "corp"], ["ArrowLeft", "free"], ["ArrowUp", "free"]].map(([key, to]) => ({ says: "Arrow keys move and select", markup: "<ui-radio-group aria-label=\"Plan\" value=\"team\" orientation=\"horizontal\"><ui-radio value=\"free\">Free</ui-radio><ui-radio value=\"team\">Team</ui-radio><ui-radio value=\"corp\">Enterprise</ui-radio></ui-radio-group>", start: "tab", keys: [key], expect: { focus: `ui-radio[value="${to}"]`, states: { [`ui-radio[value="${to}"]:state(checked)`]: true, "ui-radio[value=\"team\"]:state(checked)": false }, changes: 1 } })),
      { says: "Arrow keys move and select", "markup": "<ui-radio-group aria-label=\"Plan\" value=\"team\"><ui-radio value=\"free\">Free</ui-radio><ui-radio value=\"team\">Team</ui-radio><ui-radio value=\"corp\" disabled>Enterprise</ui-radio></ui-radio-group>", "start": "tab", "keys": ["ArrowDown"], "expect": {"focus": "ui-radio[value=\"free\"]", "states": {"ui-radio[value=\"free\"]:state(checked)": true, "ui-radio[value=\"team\"]:state(checked)": false}, "changes": 1} },
    ],
  },
  example: "<ui-radio-group name=\"plan\" value=\"team\" aria-label=\"Plan\"><ui-radio value=\"free\">Free</ui-radio><ui-radio value=\"team\">Team</ui-radio></ui-radio-group>",
  examples: [
    { title: "A group with a disabled radio, named by a ui-field", markup: "<ui-field label=\"Plan\"><ui-radio-group name=\"plan\" value=\"team\"><ui-radio value=\"free\">Free</ui-radio><ui-radio value=\"team\">Team</ui-radio><ui-radio value=\"corp\" disabled>Enterprise</ui-radio></ui-radio-group></ui-field>" },
    { title: "Two short options in a row", markup: "<ui-radio-group name=\"member\" value=\"yes\" orientation=\"horizontal\" aria-label=\"Member\"><ui-radio value=\"yes\">Yes</ui-radio><ui-radio value=\"no\">No</ui-radio></ui-radio-group>" },
  ],
  rules: [
    { id: "needs-name", text: "A radio group has no name of its own: put it in a ui-field with a label, or give it aria-label." },
  ],
  counterExamples: [
    { title: "A radio group with no name", markup: "<ui-radio-group name=\"plan\"><ui-radio value=\"free\">Free</ui-radio></ui-radio-group>", breaks: "needs-name", fix: "<ui-radio-group name=\"plan\" aria-label=\"Plan\"><ui-radio value=\"free\">Free</ui-radio></ui-radio-group>" },
  ],
  behaviour: [],
});
