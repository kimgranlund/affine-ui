import { defineComponent } from '../../manifest.ts';

/** <ui-avatar>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "avatar",
  tag: "ui-avatar",
  class: "UIAvatar",
  base: "UIElement",
  file: "avatar.js",
  css: "avatar.css",
  kinds: ["part"],
  summary: "A picture of a person or a thing in a circle one control tall (or a slot, or a control and a slot), with fallback text shown while the image is missing, loading or broken.",
  use: "A person, a team or an account beside its name or on its own: in a list row, a header, a comment, a menu.",
  status: "experimental",
  props: [
    { name: "size", type: "enum", default: "md", values: ["sm", "md", "lg"], note: "md is one control tall (H), sm one slot (S, the nested height), lg a control and a slot (H + S, 6F − 34). A circle at every size.", purpose: "config", valueNotes: {
      sm: "Inside a control or a dense row, beside text of the body size: one slot square, the fallback in the label size.",
      md: "The usual size, on a row beside a control: one control tall, the fallback in the body size.",
      lg: "On its own: a profile's header, a person's card, a comment's author at the top of a thread: H + S square, the fallback in the heading size.",
    } },
    { name: "delay", type: "number", default: 0, note: "How many milliseconds the fallback stays undrawn while an image is still loading, from the connect or from a new src: a list of photos on a fast connection then does not flash initials first. An image that fails, or no image, shows the fallback at once. 0 draws it from the start.", purpose: "config" },
  ],
  children: [
    { part: "image", by: "author", what: "An <img data-part=\"image\"> with alt=\"\": the element's own name is the one read. It lies over the whole box; seen once it has loaded, and unseen (opacity 0, its box kept) in the fallback state. loading=\"lazy\" works." },
    { part: "fallback", by: "author", what: "A span marked data-part=\"fallback\" with short text (initials, one short word), shown while the image is missing, loading (after `delay`) or broken.", accepts: ["text"] },
  ],
  effects: [],
  events: [],
  states: [
    { name: "fallback", means: "No image is drawn: the fallback text is shown and the image part hidden.", reach: "no image part, one that is not an img, one not yet loaded, or one whose load failed" },
    { name: "waiting", means: "With delay: an image is still loading and the delay has not passed, so the fallback is not drawn yet, only the ground. The fallback state is on too.", reach: "a delay above 0 while an image loads, from the connect or from a new src; gone when it loads, fails or the delay ends" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--control-height", "--small-nested-height", "--control-slot", "--type-body", "--type-heading", "--type-label"],
  colors: ["--color-ink", "--color-track"],
  properties: [
    { name: "--avatar-size", default: "var(--control-height, 2.375em)", note: "The side at size md." },
    { name: "--avatar-sm-size", default: "var(--small-nested-height, 1.5em)", note: "The side at size sm." },
    { name: "--avatar-lg-size", default: "calc(var(--control-height, 2.375em) + var(--control-slot, 1.5em))", note: "The side at size lg: a control and a slot, H + S (26, 50 and 98px at 10, 14 and 22px text)." },
    { name: "--avatar-radius", default: "50%", note: "A circle. A length gives a rounded square." },
    { name: "--avatar-bg", default: "var(--color-track, gainsboro)", note: "Behind the fallback, and behind an image with transparent parts." },
    { name: "--avatar-fg", default: "var(--color-ink, black)", note: "The fallback text." },
    { name: "--avatar-font-size", default: "var(--type-body, 1em)", note: "The fallback text at size md; set on the fallback part, so the box's own lengths do not follow it." },
    { name: "--avatar-sm-font-size", default: "var(--type-label, 0.875em)", note: "The fallback text at size sm." },
    { name: "--avatar-lg-font-size", default: "var(--type-heading, 1.5em)", note: "The fallback text at size lg." },
  ],
  a11y: { role: "img (on the element)", name: "aria-label on the element (or aria-labelledby): the person's or thing's name. The image's alt and the fallback's text are not read: an img role's content is presentational.", keys: [] },
  example: "<ui-avatar aria-label=\"Kim Ba\"><span data-part=\"fallback\">KB</span></ui-avatar>",
  examples: [
    { title: "With an image, the fallback shown until it loads", markup: "<ui-avatar aria-label=\"Kim Ba\"><img data-part=\"image\" src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect width='8' height='8' fill='teal'/%3E%3C/svg%3E\" alt=\"\"><span data-part=\"fallback\">KB</span></ui-avatar>" },
    { title: "In a list of photos: no initials for the first half second of loading", markup: "<ui-avatar delay=\"500\" aria-label=\"Kim Ba\"><img data-part=\"image\" src=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect width='8' height='8' fill='teal'/%3E%3C/svg%3E\" alt=\"\"><span data-part=\"fallback\">KB</span></ui-avatar>" },
    { title: "One slot tall, inside a dense row", markup: "<ui-avatar size=\"sm\" aria-label=\"Design team\"><span data-part=\"fallback\">D</span></ui-avatar>" },
    { title: "Large, on its own at the head of a profile", markup: "<ui-avatar size=\"lg\" aria-label=\"Kim Ba\"><span data-part=\"fallback\">KB</span></ui-avatar>" },
  ],
  rules: [
    { id: "needs-name", text: "An avatar needs a name: give it aria-label or aria-labelledby with the person's or thing's name. The fallback text is not its name." },
  ],
  counterExamples: [
    { title: "An avatar with only initials, and no name", markup: "<ui-avatar><span data-part=\"fallback\">KB</span></ui-avatar>", breaks: "needs-name", fix: "<ui-avatar aria-label=\"Kim Ba\"><span data-part=\"fallback\">KB</span></ui-avatar>" },
  ],
  behaviour: [
    "The state follows the image's load and error events, heard in the capture phase on the element. When the element connects, an image that is already complete counts as drawn at once only if it has a natural width, which a broken image and one with no src lack; any other image is asked through img.decode(), and a load counts once decode() resolves for the src the image then holds (so an svg with no size, and an earlier src's late load in Firefox, are told apart from a broken image). `settled` waits for that answer once the image has arrived, never for an image still to be fetched.",
    "In the fallback state the image is unseen (opacity 0) and keeps its box over the fallback, so a loading=\"lazy\" image is still fetched when it comes into view, and replaces the fallback when it loads.",
    "delay counts from the moment the element connects, or from a change of the image's src or srcset while the fallback shows (after a failed image); a change of src on an avatar that shows its image keeps what it showed, as with no delay. The wait is a timer, not part of `settled`, and is cleared when the image loads or fails and when the element leaves the page. The name is on the element, so it is read the same throughout.",
    "A change of the image's src is seen when its load or error event arrives; until then the avatar keeps what it showed.",
    "The parts are found when the element connects: an image added later is not watched until it connects again.",
    "The image fills the box and is cropped to it (object-fit: cover).",
  ],
});
