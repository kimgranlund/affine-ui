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
  summary: "The sidebar of the App Shell: a head, a body that fills and scrolls, and a foot, as wide as the shell's first column, docked or a rail.",
  use: "As the first child of shell-app only, for the page's navigation: a head, a body that scrolls and a foot.",
  status: "experimental",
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
  tokens: ["--border", "--region-padding", "--relief-lifted-ground", "--relief-lifted-edge", "--relief-lifted-shadow", "--relief-lifted-filter"],
  colors: ["--color-over-1", "--color-line", "--color-over-2", "--color-mid"],
  properties: [
    { name: "--shell-app-sidebar-padding", default: "var(--region-padding, 1.5em)", note: "Inside the border; the end side is less the border width, so every part is this far from the outer edge." },
    { name: "--shell-app-sidebar-gap", default: "var(--region-padding, 1.5em)", note: "The space between the parts." },
    { name: "--shell-app-sidebar-bg", default: "var(--relief-lifted-ground, var(--color-over-1, white))" },
    { name: "--shell-app-sidebar-border-width", default: "var(--border, 1px)", note: "The line on its end edge." },
    { name: "--shell-app-sidebar-border-color", default: "var(--relief-lifted-edge, var(--color-line, gainsboro))" },
    { name: "--shell-app-sidebar-max-height", default: "100dvh", note: "At most the viewport's height; the body scrolls inside it." },
    { name: "--shell-app-sidebar-shadow", default: "var(--relief-lifted-shadow, none)", note: "Its shadow: the lifted relief's under a material (Physical and the glass materials draw one), none under Flat." },
    { name: "--shell-app-sidebar-filter", default: "var(--relief-lifted-filter, none)", note: "Its backdrop filter: the lifted relief's under a glass material, none otherwise." },
  ],
  a11y: { role: "complementary (through ElementInternals; an author's own role wins) where the shell is the page's frame; none inside an article, aside, main, nav or section, or an element with their roles, as a native header there is no banner", name: "None by default: one complementary landmark on a page needs none. Give it aria-label when the page has another. Put a named nav in the body for the navigation landmark.", keys: [] },
  example: "<shell-app-sidebar><div data-part=\"head\">Affine</div><nav data-part=\"body\">Home</nav><div data-part=\"foot\">Help</div></shell-app-sidebar>",
  notes: [
    "The sidebar pads nothing and each part pads itself: the body's box reaches the sidebar's edges and the parts beside it, and pads itself by the padding at the sidebar's edges and by the gap beside another part, so a control at its edge keeps its whole focus ring inside the scroll box. The content stays one padding from the sidebar's edge and one gap from the next part.",
    "Its width is the shell's first column: set --shell-app-dock-width or --shell-app-rail-width on the shell to change it. It is an inline-size container named shell-app-sidebar.",
    "In the rail (narrower than 8em, which lies between the rail 8F - 42 and the docked 16F + 16 at every F), a descendant marked data-rail=\"hide\" is hidden visually: one pixel, clipped and out of the flow, still in the accessible name. Mark a nav label so, and keep its icon.",
    "The labels hide below 8em of the sidebar's own font size: a rail set to 8em or wider keeps its labels, and a docked width under 8em hides them.",
    "The rail does not clip: content not marked data-rail=\"hide\" that is wider than the rail reaches over main.",
    "It is as tall as the shell, so its ground and line run the full height; it is sticky at the top of the shell, so it stays in view as the page scrolls.",
    "It is a complementary landmark where the shell is the page's frame, so the head (a title, a switcher) and the foot (an account) are inside a landmark, as the user asked of the shell's landmarks (picks review, shell-no-roles); the nav in its body is the navigation landmark inside it. Not navigation itself, which would double the nav. Inside an article, aside, main, nav or section it has no role, the rule a native header follows, so a shell shown inside a page's own landmark adds none. The rule is read each time it is connected. Picked by the builder, not asked.",
  ],
});
