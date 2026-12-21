# L-066: Version 0.34.0 (D71): the one bump for the breaking changes; paper and bench retired for their rungs (D80)

Status: record.

Why: D71 (the user, 2026-11-24: "One bump when all are in"): the version moves once, to 0.34.0, when the breaking changes are in. They are now (L-038 to L-065). D80 kept `--color-paper` and `--color-bench` as aliases of the ladder's `mid` and `over-1` until this bump; D83 keeps the ladder's ties. Not asked by the user in these words beyond D71 and D80: the orchestrator's pick of the last step under "run any next steps until we're done".

Scope: `package.json` (and `package-lock.json` if it carries the version); every reader of `--color-paper` and `--color-bench` under `tokens`, `kit`, `site`, `demo`, `jig` and `scripts` (stylesheets, manifests, tests, the colour manifest, `reset.css`); `site/news.mjs` (the version entry, held to git or `docs/decisions.md` as its header says); `docs/vocabulary.json` (the retired names as hidden labels, "retire, don't delete"); `docs/model.md`; the root `CLAUDE.md` only if a line names the old version or the aliases. A file outside it: stop and report a plan defect.

## What to build

1. **The version:** 0.34.0 in `package.json` (and the lock file), and wherever the build prints it (the site's bar reads it; the demo's cards keep their own dates and versions as records of when each was built: leave those).
2. **Retire the aliases (D80):** every reader of `--color-paper` reads `--color-mid`, every reader of `--color-bench` reads `--color-over-1`; the two aliases are removed from the colour group and its manifest; `docs/vocabulary.json` keeps "paper" and "bench" as hidden labels of the rungs, pointing at them; a `check` line (or the existing token-read line) fails on any reader of a retired name, with a fixture. The look does not change: the rungs equal the aliases' values (screenshots before and after, Chromium, light and dark, demo and Home: byte-identical expected).
3. **The news entry** for 0.34.0: one line naming the breaking changes since 0.33.0, each with its decision or layer, held as `site/news.mjs` holds the others. At least: L-038's `bad` renamed `critical`; L-039's marks medium by default and the size-token renames; L-044's logical `start`/`end` on popover, tooltip and hover card and the rtl submenu keys; L-046's `head-holds-title` error; L-050's `ui-upload`; D73 the spinner's medium default; L-055 generated files out of git; L-058's four new colour roles; L-059 and D78/D79 the colour source (HCT boards, P3 default, sRGB companion, Blue accent); L-060 the fallbacks; L-062 the relief properties; L-065 the taxonomy (families, the ladder), and this layer's retired aliases. Read each layer's `result.md` for anything it marked breaking that this list misses.
4. `docs/STATE.md` is the orchestrator's; list in `result.md` what is now false there (the version line, "paper and bench aliases until the bump").

## How to finish

Do not run the full `npm run check`: run `npm run build`, `npm run check:static`, and `node scripts/check.mjs --only <the items and test files you changed, site, pages>`. The orchestrator runs the full check in the batch.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Wait for a long check by its notification, never an `until … pgrep -f` loop. Write `result.md` beside this brief: what changed, the news line, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
