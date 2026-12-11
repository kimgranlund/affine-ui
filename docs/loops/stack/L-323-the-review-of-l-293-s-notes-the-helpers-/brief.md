# L-323: the check's shared helpers, and every section run

Asked: "Build both" (2026-12-11), for the review of L-293's two structural notes.
Scope: `scripts/check/` (a new module beside the sections), `scripts/check.mjs`, `scripts/CLAUDE.md`.

## The notes
The review of L-293 (in STATE) found two things:
- Twelve helpers that only other sections use still live in `scripts/check/tokens.mjs`: `layerLines`, `budgetLines`, `entryFiles`, `linkPages`, `linkProblems` and seven more. A layer changing another section's rule still edits `tokens.mjs`.
- No line ties the entry to the folder. A dropped `await import` drops a whole section, and only `batch`'s fewer-passes refusal would see it.

## Do
1. **Move the helpers** each used by a section other than `tokens.mjs` (find them by import, not from the list above) into one shared module, `scripts/check/shared.mjs` if it fits that file's purpose, else a new one; say which. Move them byte for byte, then update the imports. The static check must print the same pass lines, in the same order, before and after: diff the outputs.
2. **A line** fails when a `scripts/check/*.mjs` section module is not imported and run by `scripts/check.mjs`, naming the module. Shared modules are listed as exempt by name. Add fixtures: a section missing from the entry is refused; a shared module is not.
3. **`scripts/CLAUDE.md`:** where helpers live, in one line, within the budget.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-323` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Another builder (L-322, the date picker) and a reviewer work at the same time. Kill only your own processes, by PID.
- Scratch scripts: `l323-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-323 --static`, plus the pass-line diff. Write `result.md` here.
