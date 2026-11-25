# L-052: Token guidance prints: in kit/catalog.md and on every token sheet, with a completeness line for geometry and motion

Status: record.

Why: L-048 (`docs/loops/stack/L-048-guidance-on-the-small-tiers-shell-and-gr/result.md`) wrote `TokenGuide` entries for all 47 tokens of `small`, `tiers`, `shell` and `grid`, and found the orchestrator's premise false: geometry and motion guidance (`what`, `use`, `avoid`, `scales`) prints nowhere. Not in `kit/catalog.md` or `kit/catalog.json` (only the type roles and the colour roles and aliases print), not on a token sheet (Derived, Constants, Read by, Rules). Written guidance a consumer never meets does nothing; the route trial (`docs/loops/route-trial/sample-2/result.md`) shows consumers read the catalog and manifests, not token manifests. And nothing checks coverage: `token-schema.mjs` checks an entry's shape, not that every token of a group has one, nor that `what` and `use` are present. Not asked by the user in these words: the orchestrator's pick under the standing goal, the root of L-048's defect.

Scope: `scripts/lib.mjs`, `scripts/check.mjs`, `scripts/site-check.mjs`, `scripts/token-schema.mjs`, `scripts/CLAUDE.md`; `site`; `tokens` (manifests, `tokens/manifest.ts`, `tokens/CLAUDE.md`) for the missing entries and the type's comment; `docs/vocabulary.json` if a field name moves. A file outside it: stop and report a plan defect.

## What to build

1. **The catalog.** `kit/catalog.json` carries each geometry and motion group's guidance (allow-listed, as the colour section is: `tokens`, `layer`, `kind`, `what`, `use`, `avoid`, `scales`, nothing else), and `kit/catalog.md` a section per group (or one "Geometry" and one "Motion" section, beside "Type" and "Colour") that prints, per entry, the tokens, what, use, scales and each avoid with its instead. Both from the manifests by `lib.mjs`; `check` derives them a second time, with a fixture each that fails on a leaked field and on a dropped entry. Keep it short enough to read: the route trial's agents stopped at 728 of 3,248 lines.
2. **The token sheets.** Each geometry and motion token sheet on the site gets a guidance part (what, use, scales, avoid) placed where it helps a reader first (after the derived table is the default; say if you choose otherwise), within the sheet's grid and the "once" rule; `site-check.mjs` derives it from the manifests, never from the catalog, with a fixture that fails when an entry is dropped from the page.
3. **Completeness.** A `token-schema.mjs` line: every public token of every geometry and motion group sits in exactly one guidance entry, and every entry has `what`, `use` and `scales`. L-048 found control, radius, levels and motion incomplete: write their missing entries (D53: the builder drafts, the user may object; list every new sentence in `result.md`), so the line passes; a fixture fails on a token with no entry and one with no `what`. Say in `tokens/manifest.ts`'s comment and `scripts/CLAUDE.md` what is now required.
4. Within the line budgets.

## Proof

- Each new line red first; `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- The grid sheet and the control sheet in a browser screenshot at 1280 and 400px (Chromium), read; say what the guidance looks like there.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Before relying on a premise about what prints where, grep the generated files for one sentence of it. Write `result.md` beside this brief: what changed, every new sentence, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
