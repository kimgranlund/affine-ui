# L-060: Headless fallback colours from the user's Medium Chroma named colours

Status: record.

Why: D69 (`docs/loops/picks-review/result.md`, `fallback-colours`): without the token files each component falls back to a named colour near its role, and the user asked to "use named options in Medium Chroma" from their page "Named CSS Color Tonal Palettes". On 2026-11-26 the user pointed to it as files: `/Users/kimba/Projects/_shared/CSS Colors (named)/Named CSS Color Tonal Palettes-project/` (read only; never write there). The orchestrator read `Medium.dc.html` ("Medium chroma", 40 names) and `Neutral.dc.html` ("Neutral", 11):

- Medium chroma: aquamarine, cadetblue, cornflowerblue, darkcyan, darkgoldenrod, darkkhaki, darkolivegreen, darksalmon, darkseagreen, darkslateblue, darkturquoise, goldenrod, indianred, khaki, lightcoral, lightpink, lightsalmon, lightseagreen, lightskyblue, mediumaquamarine, mediumseagreen, mediumturquoise, midnightblue, olive, olivedrab, palegoldenrod, paleturquoise, palevioletred, peru, pink, plum, saddlebrown, salmon, sandybrown, seagreen, sienna, skyblue, steelblue, teal, turquoise.
- Neutral: black, darkgray, dimgray, gainsboro, gray, lightgray, seashell, silver, snow, white, whitesmoke.

A grep of the kit's fallbacks found every chromatic one already on the Medium list (skyblue, paleturquoise, and the status fallbacks darkgoldenrod, seagreen, steelblue) and every neutral one on the Neutral list, except two: `crimson` (the critical role, about ten uses) and `deepskyblue` (the focus ring, e.g. `ui-button`'s `2px solid deepskyblue`). D23: a fallback is the named colour closest to its role. Not asked by the user in these words beyond D69 and the pointer: the orchestrator's reading.

Scope: every stylesheet under `kit/components`, `kit/patterns`, `kit/blocks`, `kit/shells` that names a fallback colour, and its manifest where the manifest states the default; `tokens` where a token file or manifest names a fallback (`tokens/color/color.manifest.ts` lists a named fallback per role); `scripts/check.mjs`, `scripts/token-schema.mjs`; `kit/CLAUDE.md`; `kit/test` where a test reads a fallback. A file outside it: stop and report a plan defect.

## What to build

1. **Find every named-colour fallback** in the kit and the tokens (in `var()` fallbacks, shorthands like `2px solid deepskyblue`, `light-dark()`, and the colour manifest's per-role fallback list), not just the simple form: list them in `result.md` with their role.
2. **Replace each that is not on the two lists** with the Medium Chroma name nearest its role's own colour (the role's step in the default palette, light mode, since a named colour ignores the scheme): nearest by HCT hue first, then tone, computed and listed in `result.md` with each candidate's distance (a measurement of closeness, not of contrast; D74 is about contrast). The critical role and the focus ring are the expected two; say if the grep found more.
3. **A check line** holds every named-colour fallback in the kit to the union of the two lists (fixtures: one name off the lists fails, a listed one passes, a name inside a shorthand is seen), so a later fallback cannot drift off them. Name the lists' source (the user's file) in the check's message and `kit/CLAUDE.md`'s headless sentence.
4. The headless lines (`check`'s "without the tokens lays out as with them") still pass; the headless fallbacks still differ from the tokens only where D23 says.

## Proof

- `npm run build`, `npm run check:static` and the targeted `--only` run exit 0 (see How to finish); quote the pass counts and any `skip` or `stale`. (If WebKit fails at once saying the session is locked, say so.)
- A screenshot of the demo without the token files (the headless frame `check` uses, or a page with only the kit's CSS), Chromium, showing an error state and a focus ring; read it.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Never write under `/Users/kimba/Projects/_shared`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, the full list and each choice with its distances, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.

## Since L-059 (2026-11-26)

The accent is Blue in both schemes (D79), so the accent's fallback `skyblue` and the focus ring's `deepskyblue` are now far from their roles: choose each from the Medium Chroma list by nearest to the role's new step (likely among steelblue, cornflowerblue, lightskyblue). A comment in `site/pages.mjs` (about line 194) still says "sky contrast": fix it if in scope, else say so.
