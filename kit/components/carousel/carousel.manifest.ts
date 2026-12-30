import { defineComponent } from '../../manifest.ts';

const slide = (v: string, t: string) => `<figure value="${v}"><p>${t}</p></figure>`;
const carousel = (attrs = '') => `<ui-carousel aria-label="Photos" value="a"${attrs}><div data-part="slides">${slide('a', 'First photo.')}${slide('b', 'Second photo.')}${slide('c', 'Third photo.')}</div></ui-carousel>`;
const example = carousel();
const part = (n: string) => `ui-carousel > [data-part=${n}]`;
const pick = (n: number) => `ui-carousel > [data-part=picker] > [role=tab]:nth-child(${n})`;
const sel = (n: number) => ({ [pick(n)]: { "aria-selected": "true" } });
const KEY_BUTTONS = "Enter and Space on the previous and next controls go to the previous and next slide, and stop at the ends";
const KEY_ARROWS = "Right and Left on the picker select the next and previous slide, and stop at the ends";
const KEY_RTL = "Under right-to-left, Left selects the next slide and Right the previous";
const KEY_ENDS = "Home and End on the picker select the first and last slide";
const KEY_TAB = "Tab goes from the previous control to the picker's selected tab, then to the next control";

/** <ui-carousel>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "carousel",
  tag: "ui-carousel",
  class: "UICarousel",
  base: "UIElement",
  file: "carousel.js",
  css: "carousel.css",
  kinds: ["group"],
  summary: "A row of slides that scroll and snap, with previous and next controls and a picker of tabs under them: the WAI-ARIA tabbed carousel, with no automatic rotation.",
  use: "A few slides of one subject (photos, steps, cards) shown one at a time, where a person moves along them. Not for content they must all see: use a list or a grid.",
  avoid: [
    { when: "Views of one subject, each named, that the person switches between often", instead: "ui-tabs", why: "Its picker is a row of dots that show no names, so the person cannot see which view a dot opens." },
  ],
  status: "experimental",
  props: [
    { name: "value", type: "string", default: "", note: "The value of the selected slide: its value attribute, else its 1-based place among the slides. When no drawn slide has the value written, the first drawn slide is selected and the written value is kept for a slide that later matches.", purpose: "state" },
    { name: "disabled", type: "boolean", default: false, note: "No tab stop among its controls; nothing moves or selects, and the slides do not scroll by hand. The selected slide stays.", purpose: "state" },
  ],
  children: [
    { part: "slides", by: "author", what: "The slides: its direct children, each with a value attribute (else its place counts). It is a live region (aria-live polite, unless the author wrote one) and not a tab stop. Each slide gets role tabpanel and aria-roledescription slide where it has none, and is inert while it is not the selected slide." },
    { part: "prev", by: "element", what: "The previous control, a button after the slides. It stays focusable and reads aria-disabled at the first slide." },
    { part: "picker", by: "element", what: "A tablist of one pick (a span with role tab, no part of its own) per drawn slide, created and removed to match, named by its slide's aria-label else Slide N, controlling its slide; between the two controls; one tab stop, the selected pick. It wraps in the room between the controls." },
    { part: "next", by: "element", what: "The next control, a button after the picker. It stays focusable and reads aria-disabled at the last slide." },
  ],
  effects: [
    { on: "*", does: "Marks every slide that is not selected inert, ids each slide, and writes role, aria-roledescription and aria-label (Slide N) on a slide that has none, naming it as its pick is." },
  ],
  events: [
    { name: "beforechange", when: "Before each new value from a control, a key, a hand scroll or an action. `detail: { key, value, previous, reason, source, event }`, key `value`, reason `item-press` (previous, next, a click on a pick), `list-navigation` (Left, Right, Home, End on the picker), `drag` (a hand scroll that settled on another slide) or `imperative` (select, setValue). Cancel it to refuse: the selected slide stays, and a refused scroll is scrolled back. Never for a property write.", detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" },
    { name: "input", when: "When a slide is selected by a person, select(), setValue() or an agent." },
    { name: "change", when: "As input." },
  ],
  states: [
    { name: "disabled", means: "Takes no key, click or hand scroll.", reach: "the disabled attribute" },
  ],
  provides: [],
  consumes: ["LocaleContext"],
  phrases: [
    { key: "carouselRole", default: "carousel" },
    { key: "slideRole", default: "slide" },
    { key: "slideLabel", default: "Slide {n}", params: ["n"] },
    { key: "previousSlide", default: "Previous slide" },
    { key: "nextSlide", default: "Next slide" },
    { key: "slidePicker", default: "Slides" },
  ],
  tokens: ["--control-border", "--control-height", "--radius-control", "--control-disabled-opacity", "--control-icon-md", "--control-icon-sm", "--control-margin", "--control-slot"],
  colors: ["--color-accent", "--color-edge", "--color-hover", "--color-ink", "--color-press", "--color-track"],
  properties: [
    { name: "--carousel-gap", default: "var(--control-margin, 0.4375em)", note: "Between the slides and the row of controls, and between the controls and the picker." },
    { name: "--carousel-control-size", default: "var(--control-height, 2.375em)", note: "The previous and next controls, square." },
    { name: "--carousel-control-radius", default: "var(--radius-control, 0.625em)" },
    { name: "--carousel-glyph-size", default: "var(--control-icon-sm, 1em)", note: "The caret in a control." },
    { name: "--carousel-fg", default: "var(--color-ink, black)" },
    { name: "--carousel-control-border-width", default: "var(--control-border, 1px)" },
    { name: "--carousel-control-border-color", default: "var(--color-edge, lightgray)" },
    { name: "--carousel-pick-size", default: "var(--control-slot, 1.5em)", note: "One pick's box, square." },
    { name: "--carousel-dot-size", default: "calc(var(--control-icon-md, 1.25em) / 2)", note: "The dot in a pick." },
    { name: "--carousel-dot-radius", default: "50%" },
    { name: "--carousel-dot-bg", default: "var(--color-track, gainsboro)" },
    { name: "--carousel-selected-dot-bg", default: "var(--color-accent, cornflowerblue)" },
    { name: "--carousel-control-hover-bg", default: "var(--color-hover, gainsboro)", note: "The previous and next controls' ground under the pointer, where a pointer can hover; not while disabled." },
    { name: "--carousel-control-press-bg", default: "var(--color-press, silver)", note: "The same while a pointer holds one (`:active`)." },
    { name: "--carousel-hover-dot-bg", default: "var(--color-press, silver)", note: "A dot that is not selected, under the pointer and while held: it rests on the track role, step 4, the scale's hover step, so it takes the next, the press step." },
    { name: "--carousel-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--carousel-focus-offset", default: "0px", note: "On the element's own edge by default; a negative value draws it inside, where a clipping ancestor or a neighbour cannot cover it." },
    { name: "--carousel-disabled-opacity", default: "var(--control-disabled-opacity, 0.45)" },
  ],
  a11y: {
    role: "group (the element, with aria-roledescription carousel); the picker part is a tablist, each pick a tab, each slide a tabpanel",
    name: "aria-label or aria-labelledby on the element; the controls are named Previous slide and Next slide, each pick by its slide's aria-label or Slide N.",
    keys: [KEY_BUTTONS, KEY_ARROWS, KEY_RTL, KEY_ENDS, KEY_TAB],
    apgPattern: { name: "Carousel", url: "https://www.w3.org/WAI/ARIA/apg/patterns/carousel/" },
    tabStops: 3,
    keymap: [
      { says: KEY_BUTTONS, start: part('next'), keys: ["Enter"], expect: { focus: part('next'), attrs: sel(2), changes: 1 } },
      { says: KEY_BUTTONS, start: part('next'), keys: ["Space"], expect: { focus: part('next'), attrs: sel(2), changes: 1 } },
      { says: KEY_BUTTONS, markup: carousel().replace('value="a"', 'value="b"'), start: part('prev'), keys: ["Enter"], expect: { focus: part('prev'), attrs: sel(1), changes: 1 } },
      { says: KEY_ARROWS, start: pick(1), keys: ["ArrowRight"], expect: { focus: pick(2), attrs: sel(2), changes: 1 } },
      { says: KEY_ARROWS, markup: carousel().replace('value="a"', 'value="b"'), start: pick(2), keys: ["ArrowLeft"], expect: { focus: pick(1), attrs: sel(1), changes: 1 } },
      { says: KEY_RTL, markup: carousel(' dir="rtl"'), start: pick(1), keys: ["ArrowLeft"], expect: { focus: pick(2), attrs: sel(2), changes: 1 } },
      { says: KEY_RTL, markup: carousel(' dir="rtl"').replace('value="a"', 'value="b"'), start: pick(2), keys: ["ArrowRight"], expect: { focus: pick(1), attrs: sel(1), changes: 1 } },
      { says: KEY_ENDS, start: pick(1), keys: ["End"], expect: { focus: pick(3), attrs: sel(3), changes: 1 } },
      { says: KEY_ENDS, markup: carousel().replace('value="a"', 'value="c"'), start: pick(3), keys: ["Home"], expect: { focus: pick(1), attrs: sel(1), changes: 1 } },
      { says: KEY_TAB, start: part('prev'), keys: ["Tab"], expect: { focus: pick(1), changes: 0 } },
      { says: KEY_TAB, start: pick(1), keys: ["Tab"], expect: { focus: part('next'), changes: 0 } },
    ],
  },
  example,
  examples: [
    { title: "A slide hidden", markup: example.replace('<figure value="b">', '<figure value="b" hidden>') },
    { title: "The whole set disabled", markup: carousel(' disabled') },
  ],
  rules: [
    { id: "needs-name", text: "A carousel has no name of its own: give the element aria-label or aria-labelledby." },
  ],
  counterExamples: [
    { title: "A carousel with no name", markup: `<ui-carousel value="a"><div data-part="slides">${slide('a', 'One.')}${slide('b', 'Two.')}</div></ui-carousel>`, breaks: "needs-name", fix: `<ui-carousel aria-label="Photos" value="a"><div data-part="slides">${slide('a', 'One.')}${slide('b', 'Two.')}</div></ui-carousel>` },
  ],
  behaviour: [
    "No automatic rotation: nothing changes the slide but a person or an action. The APG's rotation control is not built.",
    "Previous and next stop at the first and last slide (they do not wrap), as do Left and Right on the picker; at an end a control reads aria-disabled, keeps focus and does nothing.",
    "Only drawn slides count: one that is hidden, or in a hidden element, or display: none, or visibility: hidden, is never selected, picked or reached by a key or an action. A hide by a stylesheet rule is seen at the next change or key.",
    "Slides added, removed, hidden or given another value after connect move the selection by the same rule, silently, and the picker follows. The elements may be defined in any order.",
    "A change of slide scrolls the slides part so the slide's inline-start edge meets its own, as far as the part scrolls (smoothly, or at once under prefers-reduced-motion); `settled` waits for a smooth scroll, up to 1.5 s. Quick presses give one change each. Slides added, removed or hidden are put right at once.",
    "A hand scroll (a swipe, a wheel, the keys of a scroller) is a settle with the part somewhere our own scroll did not leave it. The slide nearest the inline-start edge becomes the value, reason `drag`, once; at the end of the scroll the last slide wins when it is fully in view. Refused, or while disabled, the slides scroll back. A settle is the scrollend event, or 120 ms after the last scroll where an engine has none.",
    "A slide that is not selected is inert, so Tab never reaches a control inside it.",
    "Slides are the width of the slides part unless the page says otherwise. A narrower slide is brought to the inline-start edge too (under rtl, the right one), but the last slides cannot reach it: the scroll goes as far as it can, and that slide is still the value that was chosen. By a hand scroll only the last of them can be chosen (the scroll's end), the others by a control, a key, a pick or an action.",
    "A part the author writes (prev, next, picker) keeps its content and is named by it or by its own aria-label; only a created part gets the caret and the default name, and the author's parts stay where they are written, so Tab follows the author's order. With none written the order is: slide content, prev, picker, next.",
    "An author's aria-label on a slide stays whenever it is not exactly the Slide N text the kit wrote; the pick takes it as its name.",
  ],
  decisions: {
    "properties.--carousel-focus-offset": ["D66"],
  },
});
