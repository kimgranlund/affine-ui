# L-293: split scripts/check.mjs by section

Asked: "build L-293 next" (2026-12-10); queued from the user's "address the known limits as well": `scripts/check.mjs` is one 7,279-line file that every layer adding a check line touches, so no two such layers can run at once.
Scope: `scripts/check.mjs`, `scripts/check/` (new), `scripts/lib.mjs`, `scripts/CLAUDE.md`.

## Do
1. Move each `section('<name>')` block of `scripts/check.mjs` (build, tokens, kit, packages, examples, layers, schema, before the script, conformance, generated, site, prototypes, agents, records, vocabulary, entry files, browser, and any other) into its own module under `scripts/check/`, one file per section, named for it (`scripts/check/packages.mjs` …). Helpers used by one section move with it; helpers shared by two or more go to one shared module (`scripts/check/shared.mjs`) or stay in `scripts/lib.mjs` if they are pure and already there. `scripts/check.mjs` stays the entry: same flags (`--static`, `--only`, `--self-test`, `--force`, the rest), same order of sections, same `exitDrained` ending, which a gate line holds.
2. **Behaviour is unchanged, and proven so:** the same pass, FAIL, skip, stale and time lines, in the same order, with the same text. Prove it: run `npm run check:static` before your change and after, in a `node scripts/stack.mjs snapshot L-293` copy for the before, and diff the two outputs with the time figures masked. Then the browser part: `node scripts/stack.mjs test L-293` (the whole check in a copy; about six minutes) and compare its per-engine pass counts with green-124's (Chromium 2,945, Firefox 2,944, WebKit 2,942) and its line set with `.green/green-124/check.log` (times masked). Every difference is a fault to fix, not to explain.
3. Lines in the check that read `scripts/check.mjs` itself as text (the end-of-check gate line, the named-file rule, the layer line's import scan, any `readFile('scripts/check.mjs')`) must read the new files where the thing they hold moved. Find them with grep before you start; list each in `result.md` with how it changed, and show each still red under its mutation.
4. `scripts/CLAUDE.md`: say where a new check line goes (the section's module), within its 60-line budget.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write. Mutate only in `node scripts/stack.mjs snapshot L-293` copies; leave them for the orchestrator.
- Moving code: no rewrite of a line's logic, its message or its order. Keep each moved block byte for byte where you can.
- Two reviewers are working in their own clones on this machine; one full check at a time: before `stack.mjs test L-293` without flags, wait until `pgrep -f "scripts/check.mjs"` lists none but your own.
- Write `result.md` here: the module map, the self-reading lines, the diff results, what did not run.
