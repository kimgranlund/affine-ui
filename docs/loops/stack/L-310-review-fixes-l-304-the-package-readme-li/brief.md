# L-310: the review of L-304's fixes

Asked: the standing "Yes, build fixes", for the review of L-304 (2026-12-10). L-304 is in 0.40.2, published.
Scope: `scripts/lib.mjs`, `scripts/check/examples.mjs`, `scripts/check/packages.mjs`, `packages/`, `README.md`, `llms.txt`.

Read first: the root `CLAUDE.md`, `scripts/CLAUDE.md`, D123, D136, D137, D141 in `docs/decisions.md`, L-304's `brief.md` and `result.md`, and the review: `docs/STATE.md`, "The review of L-304". Its probes (read-only; copy what you reuse) are in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-304-probes/`: `mut.mjs`, `mut2.mjs` and `mutlogs/` (the mutations that stayed green), `page.mjs` (the loader in three engines), `matrix.mjs` (the tsc cells), `r-kit/`, `r-tokens/`, `r-catalog/` (a project per README), `accessor/` (the split-accessor trial).

## Do
1. **Blocking, the README line.** Each rule of `packageReadmeProblems` (and the version rule at `scripts/check/examples.mjs` ~290) has a fixture whose expected message is that rule's alone: an install line naming another package, each of the five stale-wording patterns, the root README link (repository and root README each alone), the version. Every command shown runs, inline code included (`cat page.html | npx affine-ui-validate --fragment -`). Each of the review's ten README edits that stayed green fails: a renamed `startLoader` (every specifier and named import resolves in the built package), a dropped `core/` row (a folder named only inside a specifier does not count as named), a table cell cut to `motion.cs` (the glob anchored at both ends), a misspelt theme or group id, a wrong `jsxImportSource`, the printed "0 errors, 0 advice" changed (the line reads what the command prints), the quick start's `button.css` import dropped (finding 5: the bundle's styled `ui-button`, as the examples section holds the root README's pages, or say why it cannot be). Run the review's ten edits again: each red.
2. **Blocking, the kit quick start's loader.** The kit README's loader block works as the README tells a reader to load it: through an import map, unbundled, as the review's corrected wording says, or another route that runs. A line loads it as written and finds `ui-button` defined (a browser line in the examples section if one exists; say what you chose).
3. **The one-program line** also holds `react.d.ts` with `elements.d.ts` (and all three), red with the old `Native` form.
4. **Dead branches:** `propSchema`'s files branch (`scripts/lib.mjs` ~1293) and `reactTypes`' (~1644): delete, or hold each.
5. **Sentences:** the catalog README (3: "one JSON Schema per component, block and shell"; 15: "Save the markup as `page.html`, then ask the validator:"), `README.md` 27 and `llms.txt` 12 the same; `catalog.md`'s third line from `scripts/lib.mjs` ~743: "the runtime package @affine-ui/kit"; L-304's `result.md` (8, 28) in the review's words.
6. **The files type (D144, the user's "Widen the writes"):** `ui-upload`'s `value` reads `readonly File[]` and writes `readonly File[] | FileList | null | ''` (a split accessor in `elements.d.ts`; `prop:value` in `jsx.d.ts` and the React types the same, as each allows), from the generator for any files prop. tsc fixtures: `u.value = input.files`, a `FileList`, `null`, `''`, a frozen array compile; `u.value = 'x'` and `u.value.push(f)` do not; reads keep `.length` and `.map`. The review's `accessor/` probe is the trial.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write. Mutate only in `node scripts/stack.mjs snapshot L-310` copies; remove your own with `snapshot --remove <path>`, never `--sweep --all` (it removes other layers' copies).
- Another builder (L-309: the date picker, the locale) works in this checkout: touch none of its files. Other checks run on this machine: tell runs apart by working directory.
- Scratch scripts: `l310-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-310 --static`, and `--only <names>` for a browser line. Write `result.md` here: each rule and its own fixture, each of the review's edits and its red line, what did not run.
