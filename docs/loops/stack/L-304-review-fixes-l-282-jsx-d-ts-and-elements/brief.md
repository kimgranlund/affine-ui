# L-304: the review of L-282's fixes, a files prop type, and the package READMEs (D141)

Asked: the standing "Yes, build fixes" for the review of L-282, and the user's answers "Add a files type" and "In L-304" (D141).
Scope: `scripts/lib.mjs`, `scripts/check/` and `scripts/check.mjs` (split by section since L-293: a check line goes in its section's module), `scripts/build.mjs`, `scripts/validate.mjs`, `packages/`, `kit/manifest.ts`, `kit/components/upload/`, `README.md`, `llms.txt`.

Read first: the root `CLAUDE.md`, `scripts/CLAUDE.md`, `kit/CLAUDE.md`, D123, D136, D137 and D141 in `docs/decisions.md`, and the review: `docs/STATE.md`, "The review of L-282". Its probes are in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-282-probes/` (read-only; `tsA/`, `tsB/` hold the two-file tsconfigs).

## Do
1. **The two type files together (blocking).** `@affine-ui/catalog/jsx.d.ts` and `@affine-ui/kit/elements.d.ts` type-check in one program with `skipLibCheck` off (the review's fix: `Omit<Native, keyof Kit>`; yours to confirm). A check line compiles both in one program, red on the old generator.
2. **A files type (D141).** The manifest schema (`kit/manifest.ts`, `Prop.type`) gains a type for a list of File; `ui-upload`'s `value` uses it; every generator that reads a prop's type follows it: `elements.d.ts` (`readonly File[]` or what fits the frozen array), `react.d.ts`, `jsx.d.ts`, the JSON Schemas (a property-only prop: say how a schema of attributes treats it), the catalog (`catalog.json`, `catalog.md`, `index.json`, `entries/`), and the site's Properties table if it prints types. The schema check (`scripts/check/` and `scripts/token-schema.mjs` or wherever `Prop.type` is held) accepts it. A tsc fixture: `u.value = files` compiles and `u.value = 'x'` does not.
3. **The seven unheld lines** (review note 3): each red under its mutation, or deleted when dead; the "66 pairs" clause made to bite or reworded (note 4).
4. **The package READMEs (D141)**, `packages/{tokens,kit,catalog}/README.md`, what npm shows. Each: the name and one sentence; an install line; a quick start that runs; a "which file for what" table (for the catalog, each file and the question it answers, the keys of `catalog.json` including `choices` and the token guidance); links to the repository, the root README and the site; versions written `__VERSION__` (filled at build, as `package.json` is), never a literal. The kit's "From 0.39.0" list moves to its CHANGELOG or goes. The review's sentence fixes: the kit's TypeScript bullet (only manifest props are typed), the catalog's `load` (kit specifiers only), `fonts.css` (Inter, Inter Tight, IBM Plex Mono).
5. **The root README and `llms.txt`:** the agent route names, for an npm user, the catalog's files (`index.json`, `entries/<tag>.json`, `catalog.json`'s `choices`), and keeps the repo's `.ts` files for one working on Affine itself.
6. **The check holds the package READMEs** as it holds the root README: every named file exists in the built package, every version equals `package.json`'s, every command shown runs (reuse the examples section's offline runner), no stale wording. Each new line red under a mutation.
7. **Sentences** (review note 9): "two packages" and the JSX modes in the check modules and `scripts/build.mjs`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write. Mutate only in `node scripts/stack.mjs snapshot L-304` copies; leave them for the orchestrator. Scratch scripts: `l304-*`, every `cd` ending `|| exit 1`.
- Another builder (L-305: the date picker, the locale) works in the same checkout: do not touch its files.
- Test: `npm run build`, `node scripts/stack.mjs test L-304 --static`, and `--only <names>` for any browser line; one full check at a time on this machine (`pgrep -f "scripts/check.mjs"`).
- Write `result.md` here: what changed, picks, each mutation and its red line, what did not run.
