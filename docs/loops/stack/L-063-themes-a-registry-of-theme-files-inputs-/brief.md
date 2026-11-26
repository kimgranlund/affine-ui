# L-063: Themes: a registry of theme files (inputs only), built per theme, Affine and colour-only family swaps

Status: record.

Why: step 3 of the plan (`docs/loops/q29-theme/materials-themes.md`, section 3), D75 (inputs only), D76 (both schemes; faces per theme; first themes Affine and colour-only family swaps), D77 (a theme picks a material). Massimo's `themes.ts` (`defineTheme`, `themeAttributes`, `themeCode`) is the model; Affine's theme is plain data and CSS.

Scope: a new `tokens/themes/` folder (a type, a registry, a file per theme); `scripts/lib.mjs`, `scripts/build.mjs`, `scripts/check.mjs`, `scripts/token-schema.mjs`, `scripts/CLAUDE.md`, `tokens/CLAUDE.md`, `kit/CLAUDE.md`, the root `CLAUDE.md` (one table row, within its budget); `package.json`, `.gitignore` (the new generated files); `docs/vocabulary.json`. A file outside it: stop and report a plan defect.

## What to build

1. **The type and registry:** a theme is `{ id, name, sentence, colour: { <role>: { light, dark } families }, material, elevation (constants or none), faces?, constants? }`, only inputs (D75), each override with its reason. The registry lists every theme with a status (experimental).
2. **The build:** `tokens/tokens.theme-<id>.css` per theme (generated, not in git, D63) setting only what it overrides under `[data-affine-theme="<id>"]`; the scheme stays `data-theme` and `light-dark()`, so both schemes work (D76); a theme's faces bring their own font stylesheet.
3. **First themes:** Affine (today's inputs, no overrides) and two or three colour-only family swaps from the 31 source families (e.g. neutral mauve with accent violet; neutral sage with accent teal), material Flat.
4. **Checks:** a theme names only existing inputs with values of their kind; every derived length stays whole at 10, 14 and 22px under each theme; the demo renders under each theme in three engines with no box moved for colour-only themes; fixtures each way.
5. The jig: its change set can be saved as a theme file (a command or a documented step), if within scope; else say so.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Read `docs/loops/q29-theme/materials-themes.md` (the plan the user approved, 2026-11-26: "Yes, queue them"), D27, D74 to D77 in `docs/decisions.md`. The peer repos `/Users/kimba/Projects/massimo-v4` (archived) and `/Users/kimba/Projects/nowind` may be read, never written. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. A pick the plan leaves open is yours: make it, say it in `result.md` as not confirmed. Write `result.md` beside this brief: what changed, every new sentence (D53), picks not confirmed, what is now false in `docs/STATE.md`, what was not done.

## Proof

- Each new check line has a fixture that fails first; say which.
- `npm run build`, `npm run check:static` and the targeted `--only` run exit 0 (see How to finish); quote the pass counts and any `skip` or `stale`. (If WebKit fails at once saying the session is locked, say so.)
