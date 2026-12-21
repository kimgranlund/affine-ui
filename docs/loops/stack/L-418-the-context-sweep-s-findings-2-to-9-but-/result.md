Status: maintained.

# L-418: the context sweep's findings 2 to 9 (but 1)

- **2, the digest.** `docs/STATE.md` only, words moved unchanged. Tracked keeps its 7 open items (publishing by tag, Pages, open questions, GitHub page, author email, housekeeping, outside this repo); a new `### Done since 2026-12-10` holds the other 81 (every L-n, green-n, Released, struck-through line, plus the 0.42.0, architecture review, cloud trial, headless restructure, deny rules, parallel limits and context-engineer items). The register's "Answered on …" and "On 2026-11-24 …" paragraphs sit under the existing `### Settled, kept for the goals that use it`. `registerOf` and `trackedOf` read both right (the check's register and digest lines pass). Digest: 45,053 characters before, 3,265 after (`node scripts/state-digest.mjs`).
- **3, push wording.** review-cycle step 2 of Push, publish step 6, STATE's L-393 line, as briefed.
- **4, the Pages route.** publish step 5 (its own continuation line: the 70-word bound) and `.claude/CLAUDE.md`'s Published pages bullet.
- **5, route trial.** `author-scripts` expects `scripts/build/outputs.mjs` (scripts/CLAUDE.md's Author names it); "(Q26)" gone from `about`.
- **6, the check line.** `scripts/check/records.mjs`, route-trial block: every folder CLAUDE.md found by `entryFiles` with an `## Author…` heading (outside a fence) needs an author task whose `expect` names `<file>#<heading>`; a fixture line (named, unnamed, fenced, no task). Red first: `no task names: prototypes/CLAUDE.md#Author` (only that one). Then `author-prototypes` added to tasks.json: green. Mutation: `author-demo` dropped: red, `no task names: demo/CLAUDE.md#Author`; restored.
- **7, 8.** `kit/CLAUDE.md` line 46 and root `CLAUDE.md` line 56 as briefed (root still 60 non-blank lines).
- **9, briefs.md.** A `WORKTREE` field on the stack-layer brief, and MUTATE reads "in `snapshot` copies or its WORKTREE". To stay at 60 lines and 70 words per line the ID line was shortened (SCOPE "it writes", READ "it needs", "the behaviour, never the mechanism", CHECK's second command "the same with `--only a,b`").
- **Check.** `npm run check:static` in the worktree exits 0, no FAIL, no skip. One `stale` line (Affine UI Runs: 2 rows behind the records) comes from the queue, not this layer.
