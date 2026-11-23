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
  summary: "The frame of an application page: an optional sidebar, then the author's main, touching.",
  props: [],
  children: [
    { part: "sidebar", by: "author", what: "A shell-app-sidebar, first child. Optional: without it main spans the shell's width." },
    { part: "main", by: "author", what: "The author's main element: padded one page margin, its children one page margin apart. Required." },
  ],
  events: [
  ],
  states: [],
  provides: [],
  consumes: [],
  tokens: ["--page-margin"],
  colors: ["--color-paper"],
  regions: [
    { part: "sidebar", required: false, what: "A shell-app-sidebar, first child of the shell." },
    { part: "main", required: true, what: "The page's main element." },
  ],
  uses: { components: [], recipes: [] },
  private: ["sidebar"],
  properties: [
    { name: "--shell-app-bg", default: "var(--color-paper, whitesmoke)" },
    { name: "--shell-app-min-height", default: "100dvh", note: "At least the height of the viewport." },
    { name: "--shell-app-main-padding", default: "var(--page-margin, 2.375em)", note: "Main's padding on every side." },
    { name: "--shell-app-main-gap", default: "var(--page-margin, 2.375em)", note: "The space between main's children." },
  ],
  a11y: { role: null, name: "None. The landmarks are the author's main and nav.", keys: [] },
  example: "<shell-app style=\"--shell-app-min-height: auto\"><shell-app-sidebar><div data-part=\"head\">Affine</div><nav data-part=\"body\">Home</nav></shell-app-sidebar><main><p>One</p><p>Two</p></main></shell-app>",
  notes: [
    "The sidebar and main touch with no gap: the sidebar's own end border is the only line between them.",
    "No width, rail, breakpoint, header or measure is set here: the user has not chosen them (docs/loops/layers/plan.md, WAITS FOR Q2).",
  ],
});
