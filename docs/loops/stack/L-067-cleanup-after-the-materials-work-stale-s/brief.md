# L-067: Cleanup after the materials work: stale sentences, word rules, materials guidance printed, theme faces and errors, Physical and Liquid Glass readable

Status: record.

Why: the layers L-058 to L-066 recorded gaps they left (each layer's `result.md`, and `docs/STATE.md`'s entries for them); the user, 2026-11-27: "proceed with all identified and suggested next steps". A reviewer is reading L-058 to L-066 in parallel; its blocking findings get their own fix layer after this one, so do not chase review findings here.

Scope: `tokens`, `kit`, `site`, `scripts`; `docs/vocabulary.json`, `docs/model.md`; the entry files that carry the work stack's bare "layer" (`.claude/CLAUDE.md`, `.claude/skills/build-loop/`, `docs/loops/README.md`, `prototypes/CLAUDE.md`, the root `CLAUDE.md`), within their budgets. A file outside it: stop and report a plan defect.

## What to build

1. **Stale sentences** (each found by a layer, each now false): the elevation manifest says no component reads a shadow (false since L-062); `tokens/manifest.ts` says `aliasOf` lasts "until the 0.34.0 bump" and that relief and material are "declared only"; "paper" and "bench" as role names in kit comments, manifests and test names (they are rungs `mid` and `over-1` since L-066; keep the words only where they mean the plain idea); grep for others of the same kind and fix them. Every changed sentence listed in `result.md`.
2. **Word rules (D80):** the work stack's bare "layer" becomes "stack layer" (or "a layer of the stack") in the entry files above and in `scripts/stack.mjs`'s header and messages; the word-rule check then covers those files too, with a fixture.
3. **Materials guidance printed:** the materials group's guidance (`what`, `use`, `scales` for its roles) prints in `kit/catalog.md` and `kit/catalog.json` and on its token sheet as the geometry and motion guidance does (L-052), held by the completeness line; same for the elevation group if it is not.
4. **Theme faces:** L-063's faces use a relative `@import`, which breaks where a page inlines its stylesheets (the site does). Make a theme's faces load the way `tokens/fonts.css` does today on each page that links them (a `<link>` the page writes, or a faces file the build inlines), say which, with a fixture of a theme with faces; no theme ships faces yet, so add one test-only fixture theme, not a registry entry.
5. **A broken theme file** must not make build, check and serve throw: `check` reports it as a FAIL naming the file, with a fixture.
6. **Physical reads faint at 14px; Liquid Glass is busy behind a dialog in dark** (L-062, L-064). These are inputs (D27): look at the demo and the Materials tab under each at 10, 14 and 22px in light and dark (Chromium, and Liquid Glass in Firefox and WebKit), and change only named constants of the materials or elevation groups, each with its reason in its manifest, to make Physical's bevel and cast read at 14px and Liquid Glass's dialog legible in dark (a stronger face or backdrop under a dialog is the likely root). Before and after screenshots; say each value you changed and why. Flat must not change.

## How to finish

Do not run the full `npm run check`: `npm run build`, `npm run check:static`, and `node scripts/check.mjs --only <the items and test files you changed, tokens, materials, site, pages>`. The orchestrator runs the full check in the batch.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Wait for a long check by its notification, never an `until … pgrep -f` loop. Write `result.md` beside this brief: what changed (every sentence and value), picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
