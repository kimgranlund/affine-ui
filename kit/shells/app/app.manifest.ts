import { defineShell } from '../../manifest.ts';

/** <shell-app>. Authoring and consuming rules: ../CLAUDE.md */
export default defineShell({
  id: "app",
  tag: "shell-app",
  class: "ShellApp",
  base: "UIElement",
  file: "app.js",
  css: "app.css",
  level: "page",
  summary: "The frame of an application page: an optional sidebar, docked or a rail, then an optional author header over the author's main, touching.",
  props: [],
  children: [
    { part: "sidebar", by: "author", what: "A shell-app-sidebar, first child. Optional: without it the shell has one column and main spans its width." },
    { part: "header", by: "author", what: "The author's header element, before main: the page's banner landmark. Optional: at least a header height tall, its content centred, a line under it." },
    { part: "main", by: "author", what: "The author's main element, the page's main landmark: padded one page margin, its children one page margin apart. Required." },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--border", "--page-margin", "--row-gap", "--shell-dock-width", "--shell-header-height", "--shell-rail-width", "--shell-sidebar-width"],
  colors: ["--color-line", "--color-paper"],
  regions: [
    { part: "sidebar", required: false, what: "A shell-app-sidebar, first child of the shell." },
    { part: "header", required: false, what: "The page's header element, before main." },
    { part: "main", required: true, what: "The page's main element." },
  ],
  uses: { components: [], patterns: [] },
  private: ["sidebar"],
  properties: [
    { name: "--shell-app-bg", default: "var(--color-paper, whitesmoke)" },
    { name: "--shell-app-min-height", default: "100dvh", note: "At least the height of the viewport." },
    { name: "--shell-app-main-padding", default: "var(--page-margin, 2.375em)", note: "Main's padding on every side." },
    { name: "--shell-app-main-gap", default: "var(--page-margin, 2.375em)", note: "The space between main's children." },
    { name: "--shell-app-dock-width", default: "var(--shell-sidebar-width, 17em)", note: "The sidebar's width when docked, above the breakpoint (16F + 16)." },
    { name: "--shell-app-rail-width", default: "var(--shell-rail-width, 5.375em)", note: "The sidebar's width as a rail, at the breakpoint and below (8F - 42): a control and a slot each side." },
    { name: "--shell-app-breakpoint", default: "var(--shell-dock-width, 65.75em)", note: "The shell width above which the sidebar docks: the docked width, a measure and two page margins (68F - 36 at the product tier)." },
    { name: "--shell-app-header-height", default: "var(--shell-header-height, 3.875em)", note: "The header's minimum height (6F - 34); its content is centred." },
    { name: "--shell-app-header-padding-inline", default: "var(--page-margin, 2.375em)", note: "The header's padding at the start and the end, so its content lines up with main's." },
    { name: "--shell-app-header-gap", default: "var(--row-gap, 0.875em)", note: "The space between the header's children." },
    { name: "--shell-app-header-border-width", default: "var(--border, 1px)", note: "The line under the header." },
    { name: "--shell-app-header-border-color", default: "var(--color-line, gainsboro)" },
  ],
  a11y: { role: null, name: "None. The landmarks are the author's own elements and the sidebar's: the header is the page's banner and main its main, natively; the sidebar is complementary; a nav in it is the navigation.", keys: [] },
  example: "<shell-app style=\"--shell-app-min-height: auto\"><shell-app-sidebar><div data-part=\"head\">Affine</div><nav data-part=\"body\">Home</nav></shell-app-sidebar><header><strong>Overview</strong></header><main><p>One</p><p>Two</p></main></shell-app>",
  examples: [
    { title: "Narrower than the dock width: the sidebar is the rail", markup: "<div style=\"inline-size: 20em\"><shell-app style=\"--shell-app-min-height: auto\"><shell-app-sidebar><div data-part=\"head\">Affine</div><nav data-part=\"body\">Home</nav></shell-app-sidebar><header><strong>Overview</strong></header><main><p>One</p><p>Two</p></main></shell-app></div>" },
  ],
  notes: [
    "The sidebar and main touch with no gap: the sidebar's own end border is the only line between them.",
    "Docking is a clamp on the first column, not a query and not a script: above the breakpoint the column is the docked width, at the breakpoint and below it is the rail. The breakpoint is the shell's own width against --shell-dock-width, which follows the tier's page margin.",
    "In the rail the sidebar stays full height with no toggle and nothing off canvas; a descendant marked data-rail=\"hide\" is hidden visually and keeps its accessible name (shell-app-sidebar).",
    "The shell is a grid: without a sidebar it has one column; without a header main sits at the top of the one row, as tall as its content.",
    "Landmarks, by native elements where HTML has them: the author's header is the page's banner and main the page's main, because the shell is no sectioning element; the sidebar is a complementary landmark (shell-app-sidebar), and a named nav in its body the navigation. Shown inside an article, aside, main, nav or section, the header is no banner, as HTML says, and the sidebar takes no role, so the shell doubles none of the page's own landmarks. The shell itself adds no role.",
  ],
});
