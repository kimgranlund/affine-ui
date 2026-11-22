import { defineComponent } from '../../manifest.ts';

/** <ui-switch>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "switch",
  tag: "ui-switch",
  class: "UISwitch",
  base: "UIToggleElement",
  file: "switch.js",
  css: "switch.css",
  level: "control",
  summary: "A switch. The element is the control; its children are its label.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "on", note: "Submitted with the name while on." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "checked", type: "boolean", default: false },
  ],
  children: [
    { part: "track", by: "element", what: "The track, before the label. Its thumb is drawn by the stylesheet." },
    { part: "", by: "author", what: "The label." },
  ],
  events: [
    { name: "input", when: "When the user toggles it." },
    { name: "change", when: "When the user toggles it." },
  ],
  states: ["checked", "disabled", "invalid", "user-invalid"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--gutter", "--mark", "--motion-duration", "--motion-easing", "--nested-radius", "--slot", "--switch-thumb", "--switch-width"],
  colors: ["--color-accent", "--color-bench", "--color-track"],
  properties: [],
  a11y: { role: "switch (on the element)", name: "Its text, or aria-label on the element.", keys: ["Space and Enter toggle"] },
  example: "<ui-switch name=\"public\">Public profile</ui-switch>",
  notes: [],
});
