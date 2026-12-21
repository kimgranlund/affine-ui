# L-347 result: the notes of the review of L-281 to L-303

Built (notes 2, 4 to 10 of the review in `docs/loops/stack/L-281-*/result.md`; note 1 is Q69, not touched).

- Note 2: `.claude/skills/build-loop/briefs.md`, both `.env` lines say a deny rule refuses commands naming them (line 38 trimmed elsewhere to stay at 70 words).
- Notes 5, 6: `.claude/skills/review-cycle/SKILL.md`, the commit by `git log --oneline --grep='^L-<n>:'`; the pushed tags recorded in Tracked.
- Note 4: `scripts/check/agents.mjs`, a line holds `permissions.deny` to the 9 refusals the entry files state (7 generated-file Edit rules from `.claude/CLAUDE.md`, `git push` and `npm publish` from the orchestrator), each with its stating file and sentence; fixtures drop each rule and one drops a sentence.
- Note 7: the named-file line reads `yml`/`yaml` paths, only those with a directory part (a bare `check.yml` in `.claude/skills/build-loop/SKILL.md` line 49 would otherwise fail, and that file is outside the scope); two fixtures.
- Note 8: `scripts/check/examples.mjs`, a line holds README's "on npm at X" and package-lock.json's two versions to package.json's; four fixtures.
- Note 9: README's JSX example says to serve the folder with a static server.
- Note 10: `scripts/CLAUDE.md` line 4: the workflow's own build, by hand `.green/green-<n>/packages/`.

Proof: `node scripts/stack.mjs test L-347 --static` green (583 passes, static). Mutations in a snapshot copy: see the report.
