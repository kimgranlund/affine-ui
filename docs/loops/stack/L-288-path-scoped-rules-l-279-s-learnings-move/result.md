# L-288 result

Built: `node scripts/stack.mjs test L-288 --static` green, 551 passes, 186 s.

## Files
- `.claude/rules/editable-parts.md`, `measured-states.md`, `typed-text-readers.md`, `own-writes.md`: the twelve lines of `kit/core/CLAUDE.md`, by topic. Paths: `kit/components/**`, `kit/blocks/**`, `kit/test/**` (editable parts, readers), plus `kit/core/**` for the measured states and own writes.
- `kit/core/CLAUDE.md` deleted: nothing in it was about core itself. `kit/CLAUDE.md` line 6 now points to `.claude/rules/`.
- Corrections: the measuring rule names `kit/core/fit.js` (`fit()`, `lengths()`) and "no verdict while the element has no box"; "allow its zoom rounding" is gone; the `offset*` line says they are off by up to 2 under zoom in WebKit and to read `lengths()` instead.
- Root `CLAUDE.md`: "No shadow roots" merged with the headless rule, "no barrels" (60 lines kept).
- `docs/decisions.md` D23's row: "the kit is tree-shakeable", and the rejected options (system colours, a 14px reference F). No Q id in it (the register rule reads decisions.md).
- `.claude/CLAUDE.md`: "What loads when" and the rules row in the tree (44 lines).
- Checks: `scripts/check/entry-files.mjs` (rules exist; budget, `paths:` front matter and backticked files per rule, five fixtures), `vocabulary.mjs` (word rules and the bare "layer" line read the rules), `records.mjs` (register-id rule reads them).

## How rules load
Claude Code's changelog (`~/.claude/cache/changelog.md`: "Rules and skills `paths:` frontmatter now accepts a YAML list of globs"; "path-scoped `.claude/rules` and nested CLAUDE.md files not loading when Write or Edit creates or changes a file in their scope (previously only Read loaded them)") and the nonoun context plugin's host table (`.../context-system/references/routing/hosts/claude-code.md`: "Rule file with `paths`: when a matching file is read, written or edited; dropped after compaction until a matching file is touched again"; probed: absent at start, arrived beside the first read). Not read from Anthropic's own docs page.

## Mutations (in a snapshot copy, sections tokens, records, vocabulary, entry-files only)
- 60 lines appended to `own-writes.md`: red "own-writes.md: inside the budget ... 71 of 60 lines".
- `kit/core/no-such.js` named: red "names missing path kit/core/no-such.js".
- "Q99" written: red "docs/STATE.md: every open question ..." naming own-writes.md.
- "Each layer says it.": red "the work stack's word ... own-writes.md:14 a bare layer".
- The fixtures line (own-writes' base) also holds a long line, a missing script and no `paths:`.

## Not run
Full check and browsers. The snapshot partial run showed 17 unrelated FAILs from unbuilt generated files in that copy. The budget line for rules is a separate loop in `entry-files.mjs`, not `entryFiles()` (tokens.mjs, out of scope); the named-file rule is a copy of `agents.mjs`'s, which L-291 owns. Folding them is a later step.
