import { defineComponent } from '../../manifest.ts';

/** <ui-slider>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "slider",
  tag: "ui-slider",
  class: "UISlider",
  base: "UIElement",
  file: "slider.js",
  css: "slider.css",
  level: "control",
  summary: "A native range input the author writes, drawn as a thick track that breaks around a tall thumb.",
  props: [
  ],
  children: [
    { part: "input", by: "author", what: "A native input type=\"range\" marked data-part=\"input\". It is the author's native control: it carries the name, the value and every constraint, and takes part in the form by itself. min, max and step go on it." },
  ],
  events: [
    { name: "input", when: "The native input's own, while the thumb moves." },
    { name: "change", when: "The native input's own, when the user lets go." },
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--margin", "--slot", "--text-edge"],
  colors: ["--color-ink", "--color-track"],
  a11y: { role: "slider (the native input)", name: "A label element, or aria-label on the input.", keys: ["Arrow keys, Home, End, Page Up and Page Down, as in any native range"] },
  example: "<ui-slider><input data-part=\"input\" type=\"range\" name=\"size\" min=\"10\" max=\"22\" value=\"14\" aria-label=\"Font size\"></ui-slider>",
  notes: [
    "A script that writes the input's value sets it through the element's value property, or calls update() afterwards, so the track follows: a script write fires no event.",
  ],
});
