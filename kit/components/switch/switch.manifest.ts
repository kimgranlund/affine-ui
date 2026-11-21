import { defineComponent } from '../../manifest.ts';

/** <ui-switch>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "switch",
  tag: "ui-switch",
  class: "UISwitch",
  base: "UIToggleElement",
  file: "switch.js",
  level: "control",
  summary: "A switch. The track is one mark tall.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "on", note: "The value. A string, as in a native control." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "checked", type: "boolean", default: false },
  ],
  slots: [
    { name: "", accepts: "The label." },
  ],
  events: [
    { name: "input", when: "On toggle." },
    { name: "change", when: "On toggle." },
  ],
  states: ["checked", "disabled", "invalid", "user-invalid"],
  parts: ["track"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--gutter", "--mark", "--nested-radius", "--slot", "--switch-thumb", "--switch-width"],
  colors: ["--color-accent", "--color-bench", "--color-track"],
  a11y: { role: "switch (on the element)", name: "Its label, or aria-label when it has none.", keys: ["Space", "Enter"] },
  example: "<ui-switch name=\"public\">Public profile</ui-switch>",
  notes: ["Submits value only while checked."],
});
