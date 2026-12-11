# L-327: the review of L-319 to L-321's notes, D149 and D150, result

Committed as 1bb7d9b0; the edits to L-319 to L-321's result.md are in f1f952a5.

- **D149** (`scripts/check/tokens.mjs`): a component's own listed public name is a fallback only where a state's property (`--<id>-<state>-<facet>`, states in `STATES`) falls back to its base, as the whole fallback, with a fallback of its own. Each refusal has its own message: its own fallback, not a base of the line, no fallback of its own, inside calc() or beside another value. A prefixed id (`box-lid`) now gets "its manifest does not list". Twelve fixtures.
- **D150**: the seven fields' hover edge reads `--<id>-hover-border-color`, then `--<id>-border-color`, then the material's; manifest defaults and notes say so. `kit/test/hover-press.test.js`: a page's own border colour alone keeps its edge under the pointer, Flat, Physical and Outline; red on the old CSS in Chromium, Firefox and WebKit.
- **Icon**: exposed for `aria-description`, a link, a button or an input inside; generated content stated as a limit (manifest, header); the inert `takeRecords()` after the own removal removed. Tests: five rows in EXPOSED, a later-arrival test, and the drain test (a page's aria-hidden one microtask after naming is kept); the drain test is red without the drain line, the rows and arrival test red without the new selectors, each in three engines.
- `materials.manifest.ts`: a remap on a `.scope` or `ui-tier` does reach the field (D151). Sentences: `kit/CLAUDE.md` 54, `scripts/CLAUDE.md` 34 (both at 70 words), L-319 item 4, L-320 and L-321 status lines and item 2.
- Not measured: the cell-by-cell comparison with no page value; the chain is unchanged when the page's name is unset, so it is by construction, not by a run.
- Check: `stack.mjs test L-327 --only icon,...,pages` exit 0, 1858 passes; `npm run check:static` exit 0.
