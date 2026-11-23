# shell-lengths: the lane's result

Status: record of 2026-11-22, the L5 lane (App Shell lengths).

## Picks beyond the plan (not confirmed)

- The plan's names read the existing tokens: `--shell-app-dock-width` (the docked sidebar width, despite its name) reads `--shell-sidebar-width`; `--shell-app-breakpoint` reads `--shell-dock-width`; the rail and header read `--shell-rail-width` and `--shell-header-height`. No `frame` group was made.
- Two columns only when the shell has a sidebar (`:has(> shell-app-sidebar)`); two rows only when it has a header (`:has(> header)`). The header sits over main beside the sidebar, which runs the full height from the top.
- Visually hidden is the usual pattern: absolute, 1px square, -1px margin, clipped by `clip-path: inset(50%)`, no wrap. The query is a named container, `@container shell-app-sidebar (width < 8em)`, and the selector reaches any descendant (`shell-app-sidebar [data-rail="hide"]`).
- The header has a 1px line under it (`--shell-app-header-border-*`). Its min-height includes that line (border-box).
- The proof works out every expected length by hand (176/240/368, 38/70/134, 26/50/98, 644/916/1460, and 1090 in the content tier at F = 14), not by probing the same token.
- The sidebar's body part is `position: relative`. Without it the hidden labels (absolute, whose containing block was the sticky sidebar) escaped the body's scroll clip: a 60-row nav in the rail made the page 1830px tall in a 400px frame, in all three engines. A test now guards it.
- Main is `align-self: start` and `min-width: 0`, as well as being in a `minmax(0, 1fr)` column. Each guard alone holds main to its column, so the red proof broke both.
- `demo/shell.js` gained the icon define file (outside the lane's file list): the demo's nav buttons are icon plus a `data-rail="hide"` label, so the rail shows the icons. `demo/shell.html` sets `main { overflow-wrap: anywhere }`. Without it the 380px page is 389 wide, because "Overview" at display size is wider than main. That is the page's content, not the shell.

## What the plan got wrong

- The token group `frame` and its names (the tokens are `tokens/shell/`, `--shell-*`).
- "Name kept (Chromium's accessibility tree)": a test page cannot read that tree. `drive` exposes no CDP, and adding a step is in `scripts/`, outside this lane. The test asserts the DOM-level conditions instead: rendered, not `display: none`, `visibility: visible`, no `aria-hidden` above it, and its text in the link's text.

## Engines

- `@container (width < 8em)` resolves `em` on the sidebar, and the clamp on `100%` in `grid-template-columns` switches at exactly breakpoint versus breakpoint + 1px, in Chromium, Firefox and WebKit (Playwright 1.65.1). Nothing was substituted.

## Red proofs (each broken once, then restored)

- Clamp factor 999 → 0: docked lines red. Header min-height removed: header lines red (21px). Query 8em → 1em: rail lines red. Breakpoint as `68F − 36` and not the token: the tier line red (docked at 1090). Demo without `overflow-wrap`: the 380px line red (389). `1fr` with main's `min-width: 0` removed: the main-width line red (3060). `display: none` in the rail rule: the name-kept line red. No header row rule: the header line red (118 at F = 10). Body not positioned: the long-nav line red (1830).

## Sentences for kit/shells/CLAUDE.md

Replace the last line ("Lengths the shell needs … wait for the user.") with:

- The App Shell's lengths are tokens in `tokens/shell/`. Docking is a clamp on the shell's first column against `--shell-dock-width`, not a media query and not a script: a media query cannot see F or a tier.
- Inside the sidebar, `@container shell-app-sidebar (width < 8em)` tells the rail from the docked width, since 8F lies between the two at every F. Mark a label `data-rail="hide"` to hide it visually in the rail; keep an icon beside it.
- A shell's test pins the shell's width: the stage's width decides docked or rail.
