# L-326 result

The review of L-288, L-291, L-292, L-296, L-307 and L-308 (`docs/loops/stack/L-292-*/result.md`, "## Review") answered.

1. **Reader probe.** The datetime generator also emits the language's own 12-hour separator (`c.alt.sep`) and counts the texts built on it. At c09366cc against 2750942c: datetime texts 4,570,668 (4,537,272 before), 33,396 built on that separator, read by head 1,536, read newly under a 24-hour clock 1,536, each differing from the parent (the path L-309 added); time texts 21,587,832, same 21,585,708, 2,124 new (unchanged); exit 1. L-292's `result.md` sentence corrected in place.
2. **Route probe.** Each engine prints how many rows threw in each tree and the first few; a row that throws in both trees is counted. Not run in a browser (237 s); `node --check` only.
3. **`stack.mjs`.** `batch` sweeps after its report lines, inside a try; a copy that cannot be removed is named on stderr by `sweep()` and costs nothing else. `sweep()` spares a done stack layer's copy made more than one second after the layer's `finished` (the copy's birth time; `finished` is written to the second); a running process is not looked for. An unknown flag is refused by every command. Fixtures in `scripts/check/kit.mjs`: a done layer's copy younger and older than its `finished`, three commands with an unknown flag, `done` leaving another active layer's copy, `batch` sweeping a done layer's copy and reporting a copy it cannot remove (chmod 555). Each red under its mutation (seven, in snapshot copies): `inUse` always false, no batch sweep, no flag check, `done` sweeping all, a throwing sweep (the batch exits 1).
4. **Rule `paths:`.** A glob must match at least one file; rules in subfolders of `.claude/rules/` are read recursively (Claude Code discovers them so; my reading of its docs, not tried). Fixtures: a misspelt glob, a glob matching nothing in a fixture tree, the subfolder walk, a brace glob that matches. Red when the match test or the recursion is removed.
5. `typed-text-readers.md` also loads for `scripts/probes/**`.
6. The L-315 learning is one line in `measured-states.md` (picked: all four rules cover `kit/components/**`; this is the one about states; the line is the brief's words).
7. Sentences: `kit/CLAUDE.md` 6, `.claude/CLAUDE.md` 25, `builder.md` 36 and 39, `briefs.md` 32.

## Left
- Seventeen empty older `affine-snap-L-*` folders (the review's note on L-291) were not touched.
- The STATE lines and L-296's commit title are the orchestrator's.
- The routes probe was not run in a browser; the reader probe was not run head against head.
