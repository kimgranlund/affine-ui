# L-057: D69's three requests: named column sizes, a view of the raw primitives, interaction rows in Size by state

Status: record.

Why: in D69 (`docs/loops/picks-review/result.md`, "Kept, with a request") the user kept four picks and asked for something more on each; an audit on 2026-11-25 found three of the four requests not built (the command palette's set height is). D71 holds the 0.34.0 bump until the changes of 2026-11-24 are all in. Not asked by the user in these words: the orchestrator's pick under the standing goal. Read the three rows in full there; their words, cut here:

| Pick | As built | The user's request |
|---|---|---|
| `table-spans` | Each kind of site table has fixed column spans, beside and folded, every folded column at least two wide, an empty column dropped | "have a few column sizes/modeds that can be used, like "hug", …" (read the rest) |
| `read-by-part` | A token sheet's "Read by" is a part after Constants, and tokens nothing reads are left out | "have a tab or some other way of showing the raw primitives tokens sheets as well" |
| `matrix-rows` | "Size by state" gives a state a row only when an attribute sets it | "Also show hover, press and focus, or one row …" (read the rest) |

Scope: `site`; `scripts/site-check.mjs`, `scripts/lib.mjs`; `kit/patterns/index`, `kit/patterns/sheet` if a column mode belongs to the pattern; `kit/test` only for a pattern test that a mode changes. A file outside it: stop and report a plan defect.

## What to build

1. **Column modes.** A small closed set of named column sizes for the site's tables, as the user's words name them (e.g. `hug`, and the others they list), each resolving to whole grid columns beside and folded, so a table is declared by modes, not numbers, and the spans still sum to ten beside and twelve folded with the folded floor of two; `SPANS` and `SPAN_TWIN` become modes (or are derived from them); the grid walks hold every table. Say each mode's rule.
2. **The raw primitives.** A way to see the primitive tokens a token sheet leaves out (those nothing reads, and the primitive layer of each group): a tab or a part on the token sheets, or a sheet of its own, your choice, said; derived from the manifests and held by `site-check.mjs`.
3. **Interaction rows.** "Size by state" also shows hover, press and focus (and what else the user's words name), each driven for real where a specimen can be (a forced state class is not the kit's; if a state cannot be shown statically, say how it is shown: a live specimen to operate, or a note), at 10, 14 and 22px; `site-check.mjs` holds the new rows.
4. Each changed behaviour has a check line red first.

## Proof

- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`. (If WebKit fails at once with "the macOS session is locked", say so.)
- Screenshots at 1280 and 400px (Chromium) of a token sheet with its primitives, a table declared by modes, and the matrix's new rows; read them.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
