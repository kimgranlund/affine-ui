# L-062: Materials: paint and relief roles, the five materials as scopes, surfaces read the relief roles

Status: record.

Why: step 2 of the plan (`docs/loops/q29-theme/materials-themes.md`, section 2), D76 and D77: five materials (Flat, Physical, Liquid Glass, Frosted Glass, Outline) over the aspects edge, ground, blur and elevation. Massimo's relief model (`massimo-v4/packages/ui/src/materials.ts`) and nowind's plain-CSS port (`scripts/materials.mjs`, `scripts/utilities.mjs` around the `@scope` blocks, `theme/theme.materials.css`) are the models.

Scope: a new `tokens/materials/` group; `tokens/registry.ts`; every surface under `kit/` that draws a ground, an edge or a cast (their stylesheets and manifests, token blocks per D25); `scripts/lib.mjs`, `scripts/build.mjs`, `scripts/check.mjs`, `scripts/token-schema.mjs`, `scripts/site-check.mjs`, `scripts/CLAUDE.md`, `tokens/CLAUDE.md`, `kit/CLAUDE.md`; `site`, `demo`, `jig` only where a surface's markup or a check needs it; `docs/vocabulary.json`. A file outside it: stop and report a plan defect.

## What to build

1. **Paint roles** (`light-dark()` pairs over the colour roles: bevel top and bottom, rim, specular, glass face frosted and clear, outline line), and **relief roles** a surface reads: `--relief-<kind>-ground`, `-edge`, `-shadow`, `-filter` for the kinds the kit needs (start from raised, recessed, field, ground, overlay; say the final list).
2. **Flat first, unchanged:** with `data-material` absent or `flat`, every surface draws exactly as today. Every geometry, paint and reach line of `check` stays green with no fixture changed.
3. **The four others** as scopes, nearest wins (`@scope ([data-material="x"]) to ([data-material])`): Physical (lit face, bevel, the raised and popup casts of L-061), Frosted Glass (a translucent blurred face, rim, cast), Liquid Glass (a clearer face, rim, sheen; the lens bends only in Chromium, so a blur elsewhere, said), Outline (a 1px line, no ground, no cast).
4. **Surfaces read the relief roles** through their token blocks (button: raised; text controls, select box, slider track: field or recessed; card, dialog, drawer: ground; popover, menu, listbox list, tooltip, hover card, combobox and date picker popups: overlay; say each). No component names a material.
5. **The rule, checked:** a material never moves a box: render the demo and a component sheet under each of the five and compare every box (the existing walks or a new line), with a fixture that fails when a material changes a length. A test per material that a raised and an overlay surface paint its roles in three engines.
6. Screenshots: the demo under each material, light and dark, Chromium, plus Liquid Glass in Firefox and WebKit; read them.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Read `docs/loops/q29-theme/materials-themes.md` (the plan the user approved, 2026-11-26: "Yes, queue them"), D27, D74 to D77 in `docs/decisions.md`. The peer repos `/Users/kimba/Projects/massimo-v4` (archived) and `/Users/kimba/Projects/nowind` may be read, never written. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. A pick the plan leaves open is yours: make it, say it in `result.md` as not confirmed. Write `result.md` beside this brief: what changed, every new sentence (D53), picks not confirmed, what is now false in `docs/STATE.md`, what was not done.

## Proof

- Each new check line has a fixture that fails first; say which.
- `npm run build`, `npm run check:static` and the targeted `--only` run exit 0 (see How to finish); quote the pass counts and any `skip` or `stale`. (If WebKit fails at once saying the session is locked, say so.)

## After the taxonomy (D80, L-065)

This layer builds on L-065's closed axes and word rules: use its relief and elevation type names and lists, its surface ladder and `--fill-up`/`--fill-down`, and its role families; where this brief's names (elevation "levels", relief kinds `ground`, `field`) collide with them, the taxonomy's win.
