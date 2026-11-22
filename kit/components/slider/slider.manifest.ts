import { defineComponent } from '../../manifest.ts';

/** <ui-slider>. Authoring and consuming rules: ../../CLAUDE.md */
export default defineComponent({
  id: "slider",
  tag: "ui-slider",
  class: "UISlider",
  base: "UIFormElement",
  file: "slider.js",
  css: "slider.css",
  level: "control",
  summary: "A slider. The element is the control: it draws a thick track that breaks around a tall thumb, and takes part in a form itself.",
  props: [
    { name: "name", type: "string", default: "", note: "The key the value is submitted under." },
    { name: "disabled", type: "boolean", default: false, note: "Also true when a fieldset above is disabled: read isDisabled." },
    { name: "required", type: "boolean", default: false, note: "No effect: a slider always has a value." },
    { name: "value", type: "string", default: "50", attribute: false, note: "A property only, never written to the DOM: the written value snapped to a step from min and held inside min and max (a value between two steps rounds up). Written text that is not a plain decimal number (spaces, hex, words) reads as the middle, not as the value attribute. Writing '' is writing nothing: it reads as the value attribute. An absent value attribute, or one that is not a plain decimal number, reads as the middle. Writing it fires no event." },
    { name: "defaultValue", type: "string", default: "", attribute: "value", note: "The value attribute: what the slider shows until value is written, and what a form reset returns to." },
    { name: "min", type: "number", default: 0 },
    { name: "max", type: "number", default: 100 },
    { name: "step", type: "number", default: 1 },
  ],
  children: [
    { part: "track", by: "element", what: "The thick track, at the end, aria-hidden. It breaks one thumb-width around the thumb." },
    { part: "thumb", by: "element", what: "The pill thumb, at the end, aria-hidden." },
  ],
  events: [
    { name: "input", when: "Each time the value changes while the pointer moves, and on a key." },
    { name: "change", when: "When the pointer is released and the value differs from the last one committed (the press, or a key during the drag), and on a key." },
  ],
  states: ["disabled", "invalid", "user-invalid"],
  provides: [],
  consumes: [],
  tokens: ["--border", "--control-height", "--control-radius", "--margin", "--slot", "--text-edge"],
  colors: ["--color-ink", "--color-track"],
  a11y: { role: "slider (on the element, with aria-valuenow, aria-valuemin and aria-valuemax)", name: "A label for its id, or aria-label on the element.", keys: ["Right and Up one step more, Left and Down one less", "Page Up and Page Down ten steps", "Home and End to min and max"] },
  example: "<ui-slider name=\"size\" min=\"10\" max=\"22\" value=\"14\" aria-label=\"Font size\"></ui-slider>",
  notes: [
    "A press anywhere on the element jumps the thumb there and captures the pointer; the element sets touch-action: pan-y: a vertical swipe on it scrolls the page, a horizontal drag moves the thumb. The press focuses it through the browser's own default, so a mouse press draws no focus ring and a Tab does.",
    "The drag ends when the primary button is released, when the element becomes disabled (nothing more fires from that drag, whether a move, a cancel, a release or a lost capture comes next, and the value stays the dragged one, not the last committed), or at a lost pointer capture (for example a script's releasePointerCapture). A pointercancel, which is a touch the browser took for a scroll, ends it too but fires no change: the value returns to the last committed one, and if the press had fired input, one input carries the restored value, so the last input heard is always the value.",
    "A move while the slider has no width (hidden mid-drag) changes nothing; the release still commits a change if the value moved before.",
    "Left to right only: a right-to-left page does not mirror it.",
    "step=\"any\" is not supported: a step of 0 or less, or one that is not a number, is 1.",
    "Page Up and Page Down move ten steps, where a native range moves one.",
    "Writing value = '' returns to the value attribute, not to the middle.",
    "A key with Alt, Ctrl or Meta held does nothing. There is no valueAsNumber, stepUp or stepDown.",
    "The thumb's centre is at half a thumb-width plus the share of the range times the rest of the width; the class writes the share as --pn on the element.",
  ],
});
