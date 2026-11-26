# L-061: Elevation: a token group of generated shadows, every length a line in F

Status: record.

Why: step 1 of the plan the user approved (`docs/loops/q29-theme/materials-themes.md`, section 1): shadows are a theme's choice (D75), so the kit needs an elevation token group before materials can use it. Massimo's generator (`massimo-v4/packages/ui/src/shadows.ts`, and nowind's port `scripts/shadows.mjs`) is the model.

Scope: a new `tokens/elevation/` group (stylesheet, manifest) and `tokens/registry.ts`; `scripts/lib.mjs`, `scripts/build.mjs`, `scripts/check.mjs`, `scripts/token-schema.mjs`, `scripts/CLAUDE.md`, `tokens/CLAUDE.md`; `site` only for the token sheet the generator already makes; `docs/vocabulary.json` for the new terms. A file outside it: stop and report a plan defect.

## Settled after the first attempt (D82, 2026-11-26)

The builder found Massimo's layers cannot all be whole pixels. The user chose: **shadows are paint**, a named exception to "Do not round" (the root `CLAUDE.md` now says so): port Massimo's casts as they are, and make the wholeness check skip shadow values (say how, with a fixture that a non-shadow length still fails). **Six heights:** h0 none, h1 chip, h2 raised, h3 popup, h4 overlay, h5 modal: add h5 to L-065's elevation list (`kit/manifest.ts` or `tokens/manifest.ts`, wherever it lives; it is in scope for this). **Insets:** `--elevation-inset-1` (pressed) and `--elevation-inset-2` (a well). Generate the casts in `scripts/lib.mjs` from the group's constants.

## What to build

1. **Constants** (the inputs, D27, each with its reason): the ratio ρ, blur β, spread σ, and per scheme contact C, budget B, decay λ (Massimo's: ρ 2, β 2, σ ¼; light C .24 B .22 λ .72; dark C .6 B .44 λ .5), as the group's constants.
2. **Derived casts**, generated (never typed by hand): `--elevation-chip`, `-raised`, `-popup`, `-overlay`, `-modal` (Massimo's levels: s ¼, ½, 1, 1½, 2 with 3, 4, 5, 5, 5 key layers), and the insets `--elevation-pressed`, `-recessed`: a contact layer plus key layers, each length a line in F (no `px` literal above 2 in a kit file; the token file may hold the formulas), alpha a `light-dark()` pair over the neutral shade. Declared on the root and again where F is set (`.scope`, the tier classes), since a `var()` resolves where it is declared.
3. **Guidance** for every token (`what`, `use`, `scales`), held by L-052's completeness line; the token sheet prints it and a derived table.
4. **Checks**: the generated file is deterministic; each cast parses in three engines (a computed `box-shadow` with the expected layer count); every length is whole at 10, 14 and 22px or the constant is wrong ("Do not round").
5. No component reads the group yet.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Read `docs/loops/q29-theme/materials-themes.md` (the plan the user approved, 2026-11-26: "Yes, queue them"), D27, D74 to D77 in `docs/decisions.md`. The peer repos `/Users/kimba/Projects/massimo-v4` (archived) and `/Users/kimba/Projects/nowind` may be read, never written. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. A pick the plan leaves open is yours: make it, say it in `result.md` as not confirmed. Write `result.md` beside this brief: what changed, every new sentence (D53), picks not confirmed, what is now false in `docs/STATE.md`, what was not done.

## Proof

- Each new check line has a fixture that fails first; say which.
- `npm run build`, `npm run check:static` and the targeted `--only` run exit 0 (see How to finish); quote the pass counts and any `skip` or `stale`. (If WebKit fails at once saying the session is locked, say so.)

## After the taxonomy (D80, L-065)

This layer builds on L-065's closed axes and word rules: use its relief and elevation type names and lists, its surface ladder and `--fill-up`/`--fill-down`, and its role families; where this brief's names (elevation "levels", relief kinds `ground`, `field`) collide with them, the taxonomy's win.
