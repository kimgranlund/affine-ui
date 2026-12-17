import { defineComponent } from '../../manifest.ts';

// A short picture that needs no network: a teal ground with a light band, 4 by 3, so a fit shows.
const pic = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='30'%3E%3Crect width='40' height='30' fill='teal'/%3E%3Crect y='12' width='40' height='6' fill='khaki'/%3E%3C/svg%3E";
const img = (attrs: string) => `<ui-image src="${pic}"${attrs}></ui-image>`;

/** <ui-image>. Authoring and consuming rules: ../../CONTEXT.md */
export default defineComponent({
  id: "image",
  tag: "ui-image",
  class: "UIImage",
  base: "UIElement",
  file: "image.js",
  css: "image.css",
  kinds: ["part"],
  summary: "An image from a URL, checked before it is fetched, in a box of one of six sizes (an icon, an avatar, three features, a header), each a line in F, the picture scaled into it by fit.",
  use: "A picture that is content: a product shot in a card, a photo heading a page, a thumbnail beside a row, an image an agent sends by URL.",
  avoid: [
    { when: "A person, a team or an account shown by its picture, with initials while the picture is missing", instead: "ui-avatar", why: "ui-avatar shows fallback text while the image loads or fails and is named as the person; ui-image draws nothing in its place." },
    { when: "A glyph from the icon set beside a label or in a button", instead: "ui-icon", why: "ui-icon draws a vector glyph in the text colour, in the weight of its size; an image is a picture and keeps its own colours." },
  ],
  status: "experimental",
  props: [
    { name: "src", type: "string", default: "", note: "The URL. Checked by mediaUrl in kit/core/media.js before the image is given it: trimmed; only http: and https: written with // and a host, data:, and a relative path that does not start with two slashes. Any other value, or none, is refused: nothing is fetched or drawn. A2UI's url.", purpose: "content" },
    { name: "alt", type: "string", default: "", note: "What the picture shows, read in its place; alt=\"\" for a decorative picture, which is then not read. Copied as written onto the image; an element with no alt attribute leaves the image with none, which the validator refuses (needs-alt). Set alt=\"\" as an attribute: a property write of \"\" removes the attribute. A2UI's description.", purpose: "content" },
    { name: "fit", type: "enum", default: "auto", values: ["auto", "fill", "contain", "cover", "none", "scale-down"], note: "How the picture is scaled into the box, as CSS object-fit. A2UI's fit; scale-down is its scaleDown.", purpose: "config", valueNotes: {
      auto: "fill, A2UI's default, except cover for an avatar and a header, as the A2UI guide says for a header and as ui-avatar crops.",
      fill: "Stretched to the box, its proportions lost where the box's differ.",
      contain: "Whole, as large as fits, the rest of the box empty.",
      cover: "The box filled, its proportions kept, the overflow cropped.",
      none: "At its own size, centred, cropped where larger.",
      "scale-down": "As none, or as contain where that is smaller.",
    } },
    { name: "variant", type: "enum", default: "medium-feature", values: ["icon", "avatar", "small-feature", "medium-feature", "large-feature", "header"], note: "The box's size. The feature unit is 2H + S (10F − 60: 40, 80, 100 and 160px at 10, 14, 16 and 22px text). A2UI's variant, in kebab-case (smallFeature is small-feature).", purpose: "config", valueNotes: {
      icon: "The large icon size, one slot square (S, 2F − 8: 24px at 16px text), in a line of text; square corners.",
      avatar: "An avatar's default size, one control square (H, 4F − 26: 38px at 16px text), in a line of text, cut to a circle.",
      "small-feature": "One feature unit square (2H + S: 100px at 16px text), in a line of text, its corners the control radius.",
      "medium-feature": "As wide as its container up to three units (6H + 3S: 300px at 16px text), two units tall (4H + 2S: 200px), its corners the control radius.",
      "large-feature": "As wide as its container, four units tall (8H + 4S: 400px at 16px text), its corners the control radius.",
      header: "As wide as its container, two units tall (4H + 2S: 200px at 16px text), square corners: a banner at the top of a surface.",
    } },
  ],
  children: [
    { part: "image", by: "element", what: "An <img data-part=\"image\"> it creates at its end and fills the box with: its src the checked URL, its alt the element's. Hidden, with no src, while the URL is refused." },
  ],
  effects: [],
  events: [],
  states: [
    { name: "refused", means: "No URL, or one the check refused: the image has no src and is hidden, and the box is drawn empty.", reach: "src empty or refused (javascript:, file:, https:host, //host)" },
  ],
  provides: [],
  consumes: [],
  tokens: ["--control-height", "--radius-control", "--control-icon-lg", "--control-slot"],
  colors: [],
  properties: [
    { name: "--image-icon-size", default: "var(--control-icon-lg, 1.5em)", note: "The side of an icon: the large icon size, one slot." },
    { name: "--image-avatar-size", default: "var(--control-height, 2.375em)", note: "The side of an avatar: one control, as ui-avatar's default." },
    { name: "--image-avatar-radius", default: "50%", note: "A circle. A length gives a rounded square." },
    { name: "--image-small-feature-size", default: "calc(2 * var(--control-height, 2.375em) + var(--control-slot, 1.5em))", note: "The side of a small feature: one unit, 2H + S (40, 80 and 160px at 10, 14 and 22px text)." },
    { name: "--image-medium-feature-width", default: "calc(6 * var(--control-height, 2.375em) + 3 * var(--control-slot, 1.5em))", note: "The widest a medium feature grows in its container: three units, 6H + 3S." },
    { name: "--image-medium-feature-height", default: "calc(4 * var(--control-height, 2.375em) + 2 * var(--control-slot, 1.5em))", note: "A medium feature's height: two units, 4H + 2S." },
    { name: "--image-large-feature-height", default: "calc(8 * var(--control-height, 2.375em) + 4 * var(--control-slot, 1.5em))", note: "A large feature's height: four units, 8H + 4S." },
    { name: "--image-header-height", default: "calc(4 * var(--control-height, 2.375em) + 2 * var(--control-slot, 1.5em))", note: "A header's height: two units, 4H + 2S." },
    { name: "--image-radius", default: "var(--radius-control, 0.625em)", note: "The corners of the three features: the control radius." },
  ],
  a11y: { role: null, name: "The image's alt, copied from the element's alt attribute; the element itself has no role. alt=\"\" makes it decorative, and it is not read.", keys: [] },
  example: img(' alt="A teal field under a pale band"'),
  examples: [
    { title: "A header across its container, cropped to fill", markup: img(' variant="header" alt="A teal field under a pale band"') },
    { title: "A small feature, the whole picture shown", markup: img(' variant="small-feature" fit="contain" alt="A teal field under a pale band"') },
    { title: "An avatar and an icon in a line of text, decorative", markup: `<p>${img(' variant="avatar" alt=""')} Kim Ba ${img(' variant="icon" alt=""')}</p>` },
    { title: "A refused URL draws nothing", markup: '<ui-image src="javascript:alert(1)" alt="Never shown"></ui-image>' },
  ],
  rules: [
    { id: "needs-alt", text: "An image needs an alt attribute: what the picture shows, or alt=\"\" when it is decorative and says nothing the text beside it does not." },
  ],
  counterExamples: [
    { title: "An image with no alt", markup: img(''), breaks: "needs-alt", fix: img(' alt="A teal field under a pale band"') },
  ],
  behaviour: [
    "The URL is checked before the image is given it (mediaUrl, kit/core/media.js, after the A2UI guide's Media URLs): leading and trailing white space and control characters are trimmed; http: and https: are kept only with // and a host; data: is kept; a relative path is kept unless it starts with two slashes (/ or \\), which would reach another host; tab, newline and carriage return are dropped before the slashes are read, and one inside a scheme or its slashes refuses the URL. Every other scheme (javascript:, file:, blob:, ftp:, content:) and an empty value are refused.",
    "A refused URL draws nothing: the image keeps no src, so nothing is fetched, and is hidden; the element keeps its box, empty, with no ground, and is in the refused state. A2UI asks for nothing or the platform's empty placeholder rather than an error.",
    "The element takes the URL rather than an author's <img>: a parsed <img src> is fetched before any script runs, so only an element that holds the URL can refuse one before it is requested.",
    "Each box is set by its variant and never by the picture's own size, so the layout does not move as it loads. A picture that fails to load is the browser's broken image in the box.",
  ],
});
