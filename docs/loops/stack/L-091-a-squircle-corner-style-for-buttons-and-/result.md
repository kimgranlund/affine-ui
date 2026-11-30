# L-091: a squircle corner style for buttons and fields

Status: done.

## Built

- A constant `--corner-style` in the radius group, `round` by default; `squircle` on the root, a scope or in a theme gives a button and the text controls (input, number, textarea, select, combo box, date picker) squircle corners through CSS `corner-shape`. An engine without `corner-shape` (Firefox and Safari today) draws round corners.
- Each of the seven reads it through its own property, `--<id>-corner-shape` (default `var(--corner-style, round)`), so a page can set one control back. The radius is unchanged; the ends (D85, D86) do not move.
- `keyword` is a token kind in `tokens/manifest.ts`.
- `kit/test/corner-shape.test.js`: round by default, squircle under a scope that sets it with the radius unchanged, one control set back by its own property. Where the engine has `corner-shape` it reads the computed `corner-top-left-shape`, elsewhere the private property.

## Picks, not confirmed

- A constant read by the controls as it is, not a derived token: a keyword scales with nothing, and the site's derived table prints only lengths.
- The seven controls; popups, cards, menus and the check box keep round corners.
- The radius stays the same, so a squircle corner reads tighter than a round one of the same radius. No larger radius under squircle.
- A join's corners and a small button take the shape too, since the property is on the element.

## Left

- No theme sets squircle; the site has no switch for it.
- Not looked at on screen.
- A squircle and a focus ring: the outline follows `corner-shape` in Chromium; not measured.
