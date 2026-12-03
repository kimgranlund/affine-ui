# L-163: The review of L-160 and L-161: the schematic's notes and a theme picker in the jig

Status: done.

The user's words: "Yes, build fixes". Changed: `kit/blocks/jig/jig.js`, `kit/blocks/jig/jig.manifest.ts`, `jig/jig.src.html`, `kit/test/block-jig.test.js`, `scripts/lib.mjs` (`jigThemes()`). `jig.css` untouched. Screenshots (Chromium, 14px, cell share 0.5, Editorial picked, and the default) in `shots/`.

## Changes

1. **Finding 2, the four end buttons on one line.** The buttons read `sm`, `md`, `lg`, `none` (each keeps `title="icon-sm"` and so on); "icon-sm" was 84px wide and the four did not fit the 264px column. Now 50, 51, 42, 63px on one line on the jig page at 1600 and 400px and in Tune at 1600px; in Tune at a 400px window (a 278px frame) on two lines, where they were four (corrected by the review of L-162 to L-164).
2. **Finding 3, the glyph in a narrow cell.** The drawn glyph is `min(icon size, cell width)`, as the real button's svg is squeezed to its cell; its dimension says that size ("icon-md 13" at share 0.5, 14px). Measured against the real button at 10, 14, 22px and shares 0.5, 1, 2 (27 cases, Chromium): equal.
3. **Finding 4, a theme picker.** A "Theme" group between View and Constants: a `ui-select` listing every theme of `tokens/themes/registry.ts` in its order (Affine first, the default), with the theme's sentence under it. A theme is applied as a page applies it: `data-affine-theme` on the root (which carries colour to the roles declared there) and on `#host`, with the theme's other attributes (its material) on `#host` only, from `themeAttributes()`. The build writes each theme's file (no faces: no request) twice into a new `/*TOKENS:themes*/` style: under the root as the file is, and under `.host[data-affine-theme="<id>"]`, which beats the host's own constants. A new `data-part="themes"` JSON (`/*THEMES*/[]`) lists `{ id, name, sentence, attrs }`. The dials start from the theme: picking one reads its constants as the new base (the inline dial styles are put back after the read), resets the dials, overrides and history. `context.theme` is exported by `changeSet()`; `importSet` refuses an unknown id and applies nothing, reads `from` against the named theme's base, and applies it on success.
4. **Finding 1, the tests** (`kit/test/block-jig.test.js`, three new tests): the script-made none buttons and the four on one line at 1600 and 400px; none at an end (the real button loses the icon; the empty end is drawn, as wide as its dimension); the bands on the label's span; each glyph's size, centring and dimension at shares 0.5, 1, 2 and 10, 14, 22px; the drawn label's case, tracking and indent; the theme picker (registry order, default, Editorial's capitals and empty end against the real button, dials on top, refusal of an unknown theme, a colour theme's roles, a material theme's attribute, no `@import`).

## Red then green

Each mutation applied alone to the source, rebuilt, `node scripts/check.mjs --only block-jig` (a count is the FAIL lines in three engines, so 3 is one test red in all three, 6 is two tests):
none button `if (false)` 6; `#hero` keeps its icon for none 6; bands on the full inside 3; empty end not drawn 3; glyph centred on the cell's width = the inside's 3; glyph not squeezed 3; label case removed 6; letter spacing removed 3; indent removed 3; theme base not re-read 3; theme's host attribute not set 3; unknown theme not refused 3; host copy of the theme css not written 3; root attribute not set 3; the four labels back to "icon-sm" and so on (the panel's wrap) 3. Green with the sources restored: block-jig lines pass in Chromium, Firefox and WebKit (the screen was unlocked, WebKit ran). A first try of the wrap mutation changed only "lg" and stayed green (it still fits); the test is red once all three are long.

## Picks (not confirmed)

- The picker's place: its own group "Theme" after View, since View says "(changes nothing)" and a theme changes the base; its label "Theme"; a `ui-select`.
- The theme reaches the host by its own `.host[data-affine-theme]` rule, since the host declares its constants itself and the root's rule cannot reach it; colour reaches the roles through the root, so a colour theme also recolours the panel (the roles are declared on the root; screenshot: Editorial's olive and crimson on the panel too). The material goes on the canvas only: a script may not name a material (a check line), so the attributes come from the stamped list.
- A theme's faces are not applied (a request to a font host); Editorial's serif and mono are absent in the jig.
- Picking a theme discards the dial edits and the undo history; a theme is the base.
- `changeSet().context.theme` is new; `themeFromChangeSet` ignores it, so a change set made on Editorial becomes a theme holding only the moved dials: Editorial's own constants, colours and faces are dropped, and the result is Affine plus those changes (corrected by the review of L-162 to L-164). Not handled.
- The end labels `sm`, `md`, `lg`, `none` instead of `icon-sm`.. (the title keeps the long name).

## Not proven

- The site's Tune frame was not run: it carries the same built jig document (the frame at 400px is tested), and the full `check` and its site lines were not run here. The theme CSS grows `jig/dist/jig.html` and `site/dist/site.html`.
- Firefox and WebKit screenshots not read; the drawing equals the real button in the tests in all three, the glyph probe by hand in Chromium only.
- The jig's `jig/CLAUDE.md` says "eight marks, five rows": it now has ten (`/*TOKENS:themes*/`, `/*THEMES*/[]`); not edited (outside this layer's scope).
- Facing a reload: a reconnect clears the theme attributes (code, not tested).
