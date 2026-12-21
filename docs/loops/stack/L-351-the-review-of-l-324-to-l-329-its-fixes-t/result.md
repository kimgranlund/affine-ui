# L-351: the review of L-324 to L-329, one fix round, result

Built in the tree, not committed.

1. **Finding 1** (`scripts/stack.mjs`): `inUse()` treats a copy whose folder is gone as not in use. Fixture 3d (a done layer's copy removed by hand while git lists it: `--sweep` exits 0, the record goes) and, in the `done` fixture, the finished layer's own copy removed before `done` (exit 0, its record swept). Red with the old line in the static check.
2. **Note 2** (`entry-files.mjs`): `globRe` turned a trailing `**` into `.[^/]*` (one level), because the `*` pass ran over the `.*` it had just written; `**` now goes through a placeholder. Fixture: a folder of subfolders only (`kit/**`) and two levels down (`kit/deep/a/**`). Red with the old line.
3. **Note 3** (`agents.mjs`): `claudeMarkdown()` reads `.claude/rules/` recursively; its fixture holds a rule in a subfolder, two deep, and a `.txt`. Red with the recursion removed.
4. **Note 4**: one icon test, a link gaining and losing `href`, an input's `type` changing to and from hidden. Red in Chromium and Firefox with `href` removed from `NAMING`, and again with `type` removed.
5. **Note 7**: an alert test at 10, 14 and 22: the alert one pixel too narrow for the buttons side by side, the second under the first, one `--row-gap` below, the part holding both. Red in Chromium and Firefox without `flex-wrap: wrap`.
6. **Notes 8 and 9** (`tokens.mjs`, since `lib.mjs` is outside the scope): the floor is the manifest's: measured pairs equal the strength-on-ground pairs the contrast list names, and cells are at least twice the pairs; an accepted entry that names no measured cell is refused (fixture); the label prints the counted pairs. A fixture with a ground that resolves to no step holds that the pair count sees an unmeasured pair (it tests the counts, not the check line, which stays green on the real data).
7. **Notes 10 and 11**: L-327's line 3 and L-324's "six" sentence in the review's words.

Note 6 (the icon around a textarea or a summary) stays a recorded gap.

Proof: `stack.mjs test L-351 --static` exit 0 (586 passes); `--only icon,pattern-alert` exit 0 (690 passes), WebKit owed (locked screen).
