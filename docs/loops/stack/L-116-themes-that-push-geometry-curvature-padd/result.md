# L-116 result: themes that push geometry

Status: record.

Four themes added to `tokens/themes/registry.ts`, each pushing a different model. Every override is a constant that exists, of its default's kind, with its reason in the theme file; no token, formula or type was added or changed (`theme.ts` untouched; one change in `token-schema.mjs`, below). Every derived length stays whole at 10, 14 and 22px because only integer slopes and offsets are used, and a factor is a half or whole only on a line whose coefficients are even (S = 2F - 8, H = 4F - 24 or - 30 or - 22: even).

## Change to the schema

`themeBuiltProblems` removed a face rule from the built file by a non-global regex, so a theme with constants and a `:root` face rule (Editorial) reported its own face rule as an undeclared override. The regex is global now (`scripts/token-schema.mjs`). No new fixture (`scripts/check.mjs` is outside the scope); Editorial is the real case, and the existing fixture-faces theme still passes.

## Built per theme

- **Square and Dense** (`square-dense`, Outline, gray and indigo): `--radius-slope` 0, `--radius-offset` 0px, `--corner-factor` 0 (square at every level); `--margin-offset` -3px (M = F - 11, density from the one input all spacing reads); `--row-gap-factor` 1; `--surface-factor`, `--dialog-factor`, `--region-factor`, `--page-factor` 0.5 (half the padding).
- **Soft and Roomy** (`soft-roomy`, Physical, sand and orange): `--radius-slope` 2, offset 0px (always over H / 2, so a pill by the cap); `--corner-factor` 2; `--corner-style` squircle; `--margin-offset` 1px (M = F - 7); `--field-gap-factor` 2; `--group-gap-factor` 1; `--surface-factor`, `--dialog-factor`, `--region-factor` 1.5; `--page-factor` 2.
- **Editorial** (`editorial`, Flat, olive and crimson, faces `tokens/themes/editorial-faces.css`: Newsreader for display, heading and subheading, Plex Mono kicker, each named directly because only `fonts.css` may read `--font-display` or set `--font-mono`): radius slope 0 and offset 3px; `--title-step` 4px, `--heading-offset` 6px, `--subheading-offset` 2px, `--display-offset` 0px, `--role-gap` 4px; `--tier-content` 2, `--tier-brand` 3, `--tier-content-text` 4px; `--group-gap-factor` 1; `--page-factor` and `--surface-factor` 1.5.
- **Glass** (`glass`, Liquid Glass, slate and cyan): `--radius-offset` 0px (radius F, near pill); `--margin-offset` 0px; `--row-gap-factor` 3; elevation `--elevation-blur` 3, `--elevation-ratio` 3, `--elevation-light-budget` 0.14 (a longer, fainter cast).

## Picks, not confirmed

- Which constants and how far (all mine); the colour pairs (gray/indigo, sand/orange, olive/crimson, slate/cyan); Newsreader as the serif; the faces file in `tokens/themes/`; Outline for dense (buttons still fill with the accent); `--border` left at 1px.

## Left

- `--slot-offset` (and so the slot line) cannot be a theme input today: it changes the small group's fractions (`--mark-radius-lg`, `--range-track-md`, which are fractional in Affine too), and the wholeness line of `check` holds those to their no-theme value. Editorial first used it for more leading and failed; it was dropped.
- `--border` is "fixed" in its manifest and its tests; a thick-border theme was not tried.
- Editorial's type pushes show only where a title, heading or display is drawn; the bento has a title only (`--heading-offset` and `--display-offset` show nowhere in it), and the check stubs the fonts, so the serif was not seen. Tiers apply by class, not by theme, so the bento shows none.
- Glass is the closest to Affine in shape (radius and gap); its look is the material, which only Chromium's lens bends, and the bento has little behind its panes.
- A theme cannot express a half step on an odd-coefficient line (a 0.5 `--corner-factor` or `--group-gap-factor` on H when H's constant is not a multiple of 4), so those were avoided.

## Seen

Screenshots in `shots/` (Chromium, 1280px, light and dark, each theme's tab). Square and Dense: square, outlined, tight. Soft and Roomy: pill buttons and fields, card corners much rounder, orange, Physical bevels, the most padding. Editorial: 3px controls and 8px cards, generous card padding, crimson; its serif did not load (the check stubs fonts). Glass: near-pill, bevelled rim and a lit edge, cyan; the closest to Affine in shape. Not looked at in Firefox or WebKit.

## Checked

`npm run check:static`: the four theme lines pass (7 themes). Red lines in the same run are other layers' (`kit/blocks/composer` manifest and the demo's `ui-popover` markup). The browser wholeness line was not seen to finish (the machine was loaded by other layers); I read every derived length of the geometry and type groups at 10, 14 and 22px under each new theme in Chromium by hand: whole, or equal to Affine's own fraction.
