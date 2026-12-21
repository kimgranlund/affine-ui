# L-064: The Materials and Themes tabs, and Theme and Material in Settings

Status: record.

Why: step 4 of the plan (`docs/loops/q29-theme/materials-themes.md`, section 4): the user asked for "a tab each". Massimo's Surfaces and Themes pages (`massimo-v4/apps/playground/src/pages/surfaces.tsx`, `themes.tsx`) and nowind's `site/docs/materials.html` and five-region demo are the models.

Scope: `site`; `scripts/site-check.mjs`, `scripts/lib.mjs`, `scripts/check.mjs`; `kit/patterns` and `kit/blocks/index` only if a pattern needs a part; `demo` if it gains the switchers. A file outside it: stop and report a plan defect.

## What to build

1. **A Materials tab:** the five materials' settings (lighting, transmission, delineation), a relief × material matrix of live specimens on a textured backdrop strip, the elevation levels (level, layers, used for) with one level's layers taken apart, and the paint roles; derived from the manifests, held by `site-check.mjs`.
2. **A Themes tab:** a tab per theme over one bento of real components (a card, a form, a dialog, a table), what a theme sets (from the registry and the type), each theme's inputs; derived from the theme files.
3. **Settings:** Theme and Material beside Scheme, stored and applied before paint as Scheme is.
4. The bar's eight tabs fold behind Menu where they do not fit (L-053); the grid and bar walks hold; screenshots at 380 and 1280px, light and dark, read.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Read `docs/loops/q29-theme/materials-themes.md` (the plan the user approved, 2026-11-26: "Yes, queue them"), D27, D74 to D77 in `docs/decisions.md`. The peer repos `/Users/kimba/Projects/massimo-v4` (archived) and `/Users/kimba/Projects/nowind` may be read, never written. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. A pick the plan leaves open is yours: make it, say it in `result.md` as not confirmed. Write `result.md` beside this brief: what changed, every new sentence (D53), picks not confirmed, what is now false in `docs/STATE.md`, what was not done.

## Proof

- Each new check line has a fixture that fails first; say which.
- `npm run build`, `npm run check:static` and the targeted `--only` run exit 0 (see How to finish); quote the pass counts and any `skip` or `stale`. (If WebKit fails at once saying the session is locked, say so.)

## Since L-061 (2026-11-26)

A shadow's generated formula is 450 to 990 characters, so the elevation sheet's Derived table is unreadable at 380px (14,890px tall). Print a shadow on the sheets (and on the Materials tab) as a specimen and a short summary (height, layers, far drop, used for), with the full formula behind a disclosure or in the catalog only; `site-check.mjs` derives the same. Also: numbers in the generated casts print as a double's shortest form (`0.39999999999999997`): print them at a fixed number of significant digits in `scripts/lib.mjs` (paint, D82), with the check deriving the same.
