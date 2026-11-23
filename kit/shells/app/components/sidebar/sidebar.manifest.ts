import { definePrivateComponent } from '../../../../manifest.ts';

/** <shell-app-sidebar>. Private to <shell-app>; authoring and consuming rules: ../../../CLAUDE.md */
export default definePrivateComponent({
  id: "sidebar",
  tag: "shell-app-sidebar",
  class: "ShellAppSidebar",
  base: "UIElement",
  file: "sidebar.js",
  css: "sidebar.css",
  level: "region",
  summary: "The sidebar of the App Shell: a head, a body that fills and scrolls, and a foot, as wide as its content.",
  props: [],
  children: [
    { part: "head", by: "author", what: "The top part: a title or a switcher." },
    { part: "body", by: "author", what: "The middle part, which takes the space left and scrolls: usually a nav." },
    { part: "foot", by: "author", what: "The bottom part: an account or a link." },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--region-padding"],
  colors: ["--color-bench", "--color-line"],
  properties: [
    { name: "--shell-app-sidebar-padding", default: "var(--region-padding, 1.5em)", note: "Inside the border; the end side is less the border width, so every part is this far from the outer edge." },
    { name: "--shell-app-sidebar-gap", default: "var(--region-padding, 1.5em)", note: "The space between the parts." },
    { name: "--shell-app-sidebar-width", default: "auto", note: "As wide as its content; set a length to fix it." },
    { name: "--shell-app-sidebar-bg", default: "var(--color-bench, white)" },
    { name: "--shell-app-sidebar-border-width", default: "var(--border, 1px)", note: "The line on its end edge." },
    { name: "--shell-app-sidebar-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--shell-app-sidebar-max-height", default: "100dvh", note: "At most the viewport's height; the body scrolls inside it." },
  ],
  a11y: { role: null, name: "None. Put a nav in the body for the landmark.", keys: [] },
  example: "<shell-app-sidebar><div data-part=\"head\">Affine</div><nav data-part=\"body\">Home</nav><div data-part=\"foot\">Help</div></shell-app-sidebar>",
  notes: [
    "The body's box reaches one --shell-app-sidebar-padding past its content on every side (it bleeds into the sidebar's padding and gap and pads itself by the same), so a control at its edge keeps its whole focus ring inside the scroll box. The content stays one padding from the sidebar's edge and from the next part.",
    "It is as tall as the shell, so its ground and line run the full height; it is sticky at the top of the shell, so it stays in view as the page scrolls.",
  ],
});
