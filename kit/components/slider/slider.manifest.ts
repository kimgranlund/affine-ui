import { defineComponent } from '../../manifest.ts';

/** <ui-slider>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "slider",
  tag: "ui-slider",
  class: "UISlider",
  base: "UIFormElement",
  file: "slider.js",
  level: "control",
  summary: "A native range input: a thick track that breaks around a tall pill thumb.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "value", type: "string", default: "", note: "The value. A string, as in a native control." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false },
    { name: "min", type: "number", default: 0 },
    { name: "max", type: "number", default: 100 },
    { name: "step", type: "number", default: 1 },
    { name: "label", type: "string", default: "" },
  ],
  slots: [
  ],
  events: [
    { name: "input", when: "While dragging." },
    { name: "change", when: "On release." },
  ],
  states: ["disabled"],
  parts: ["input"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--margin", "--slot", "--text-edge"],
  colors: ["--color-ink", "--color-track"],
  a11y: { role: "slider (the native range inside)", name: "label, or aria-label on the element.", keys: ["Arrow keys, Home, End, PageUp, PageDown (native)"] },
  example: "<ui-slider name=\"size\" min=\"10\" max=\"22\" value=\"14\" label=\"Font size\"></ui-slider>",
  notes: ["The submitted value is always a number held inside min and max."],
});
