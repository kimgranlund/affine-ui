# L3 app-shell: result

**Built:** `kit/shells/app/` (`app.js`, `app.define.js`, `app.css`, `app.manifest.ts`), its private `components/registry.ts` and `components/sidebar/` (class, define, css, manifest), `kit/shells/registry.ts`, `demo/shell.html` and `demo/shell.js`, `kit/test/shell-app.test.js`. Nothing else written.

**Surfaces.** `shell-app` (level page, no props, no role): regions `sidebar` (optional) and `main` (required, the author's `<main>`); uses nothing; private `sidebar`; tokens `--page-margin`; colour paper; properties `--shell-app-{bg, min-height (100dvh), main-padding, main-gap}`. `shell-app-sidebar` (level region): parts `head`, `body` (fills, scrolls), `foot`; tokens `--border`, `--region-padding`; colours bench, line; properties `--shell-app-sidebar-{padding, gap, width (auto), bg, border-width, border-color, max-height (100dvh)}`. No length of the shell's own: the sidebar is as wide as its content; no rail, breakpoint, header or measure.

**Proofs** (`node scripts/check.mjs --only shell-app,pages`, exit 0, 284 pass, 0 FAIL, 0 skip; 49 lines per engine in chromium, firefox, webkit): at F = 10, 14, 22, probed from `--region-padding` and `--page-margin`: sidebar right edge = main left (0.01); head, body, foot each `--region-padding` from the outer edge on all sides (end side with the border) and apart; main's children `--page-margin` from main's edges and apart; width = content + 2 padding, and `--shell-app-sidebar-width` on an ancestor sets it; no sidebar: main spans the shell; in a 400px iframe scrolled 800, the sidebar's top is 0 and its height at most 400. Also the props and headless lines of both tags, and `demo/shell.html` loads and defines 4 tags. Each assertion was red once (sticky removed, end-side padding without the border, width unset, main gap removed, main's flex-grow removed) in all three engines, then restored. `check:static` has no FAIL.

**Plan, where I left it.** (1) `shell-app`'s manifest `tokens` lists `--page-margin` only: the plan also listed `--border`, but the shell's stylesheet never reads it (the sidebar does). (2) The shell is `align-items: flex-start`, so the sidebar is content-tall (up to 100dvh) and its bench ground ends under the sidebar's content when main is short and the shell tall; a full-height ground needs a chosen length or a stretch, not decided. (3) Tests use `div`, not `p`, in main (the reset leaves `p` a margin). (4) The test file loads the two CSS files by `<link>` at the top; the sticky test builds an iframe from `pageSheets()`.

**For `demo/CLAUDE.md`:** the tree gains `shell.html   the App Shell page: shell-app with its sidebar and a main, loaded by check as a page (not built into demo/dist, not published)` and `shell.js   its define imports`. Author: "`shell.html` links the sidebar's CSS before `app.css` and imports only `kit/shells/app/app.define.js`, never the private folder."

**Waits for the user's lengths:** sidebar width token and value; collapsed rail; the breakpoint where the sidebar becomes a drawer; a header region and height; a content measure. Nothing built or picked for them.

## Fix after the review

- The sidebar is `align-self: stretch`: as tall as the shell (capped at the viewport, body scrolling inside), its ground and line run the full height.
- The body bleeds out one sidebar padding on each side (negative margin) and pads itself by the same, so a control at its edge keeps its whole focus ring inside the scroll box; the content stays one padding from the edge and from the next part. The tests measure the body's content box for that reason.
- New proofs, each red with its rule removed in three engines: the fill (taller main), the cap and scroll and foot in view (body taller than the frame), and a control 4px inside the scroll box at F 10, 14, 22.
- Sentences made true: "without it main spans the shell's width"; `demo/shell.html` no longer prints a version.
- Still open, not fixed: main is on fractional pixels (73.86 / 121.67 / 215.84 wide at F 10 / 14 / 22) with a content-wide sidebar; at 380px and F 22 the page scrolls sideways. Both wait for the shell's lengths.
