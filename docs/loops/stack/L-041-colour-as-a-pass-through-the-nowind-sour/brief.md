# L-041: Colour as a pass-through: the nowind source scales and a semantic layer per role

Status: record.

Asked, in these words: "copy source Radix colors from /Users/kimba/Projects/nowind/theme/colors-raw and extend something like /Users/kimba/Projects/nowind/theme/colors-semantic"; "we should never worry about contrast, as we are just a pass through with colors" (D74). With it, from D73: "`ui-spinner` defaults to medium like every other sized control".

Scope: `tokens/color`, `tokens/CLAUDE.md`, `scripts/lib.mjs`, `scripts/build.mjs`, `scripts/check.mjs`, `scripts/token-schema.mjs`, `kit/components/spinner`, `kit/test`, `site`, `demo`, `docs/vocabulary.json`.

## What to build

1. **The source.** Copy the 31 family files `<family>.json` from `/Users/kimba/Projects/nowind/theme/colors-raw/` (read-only there; never edit nowind) into `tokens/color/source/radix/`, unchanged, as data. Each holds `steps` 1 to 12 per mode (`css` in OKLCH, `hex`, `srgb`), `alpha` and `tonal`. Remove `tokens/color/source/radix-hct.dtcg.json` (git keeps it) and point `colorSourcePath` and everything that reads it at the new folder. Do not copy nowind's CSS or its `semantic.*`: the build makes the CSS.
2. **Pass-through values.** Emit each step as the source writes it (its `css` value, OKLCH), not converted to hex; an alpha step as the source writes it. Nothing is rounded, clamped or adjusted. `tokens/tokens.palettes.css` keeps its names (`--<scale>-1..12`, `-a1..a12`, `-050..950`), now from these files.
3. **A semantic scale per role,** after nowind's `colors-semantic/*.css`, in `tokens/color/color.css` and its manifest: `--neutral-*`, `--accent-*`, and new `--critical-*`, `--warning-*`, `--success-*`, `--information-*`, each with steps `1`..`12`, `a1`..`a12` and `-contrast`, every one `light-dark(light, dark)` from the source. Families stay as decided: neutral slate | sand, accent sky | blue, critical red, warning amber, success green, information blue (D34, D67, D71). `-contrast` is the text colour on that role's step 9: white for every role, as today's `--color-on-accent` (a pick; say so).
4. **Roles point at steps.** `--color-critical: var(--critical-11)` and the other three likewise; `--color-on-accent: var(--accent-contrast)`; the rest as today (D26). No role holds a literal colour.
5. **No contrast work (D74).** Remove every contrast figure (Lc, APCA, ratios) and contrast wording from the colour manifest and the guides you touch. Keep the role-pairing line of `check` (which ground a text role sits on is structure, not contrast), but rename nothing in it.
6. **Spinner:** `ui-spinner` with no `size` is medium, like the marks of L-039 (its manifest, stylesheet, tests, the site and demo text that say large).
7. Keep each token file loading alone: every `var()` in `tokens.color.css` has a fallback or names a property of its own file; a fallback colour is the name in the manifest's `note`, as today.

## Proof

- `npm run build`, `npm run check:static`, then `npm run check` exit 0; quote the pass count and any `skip` or `stale` line.
- A line of `check` holds that every value in `tokens.palettes.css` and every role scale equals the source file's `css` for that step and mode, with a fixture that fails on one changed value.
- Screenshots in `docs/loops/stack/L-041-…/shots/` (ignored by git): the site's colour sheet and "Colour by role" story, and the demo, at 1280px, light and dark, in Chromium, Firefox and WebKit. Read them; say which you read.

## Rules

Root `CLAUDE.md`, `tokens/CLAUDE.md`, `scripts/CLAUDE.md`. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit; the orchestrator does. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
