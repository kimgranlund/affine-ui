# L-325: the first context sweep's findings

Asked: "Run the sweep", then "Yes, build L-280" and its follow-on L-325 (2026-12-11).
Scope: `CLAUDE.md`, `.claude/agents/`, `.claude/skills/`, `kit/CLAUDE.md`, `scripts/CLAUDE.md`, `demo/CLAUDE.md`, `docs/model.md`, `docs/loops/route-trial/`, `scripts/check/agents.mjs`, `scripts/check/records.mjs`.

The findings, with evidence and the exact replacement sentences, are in the context-engineer's report, which this brief carries. Build findings 2 to 7, 9 and 10. Finding 1 was L-280 (done), and finding 8 was records (done).

- **2. Route to the context-engineer.** `.claude/agents/orchestrator.md` item 3 gains: "A change, by a lane or a stack layer, to an entry file, `.claude/`, a registry, `kit/choices.ts`, the vocabulary or an agent's or skill's description goes to the `context-engineer`, scoped to it (briefs.md, "A context audit"). A full sweep only at the user's word, once per version." Say the same in one line in `.claude/skills/review-cycle/SKILL.md` and `.claude/skills/add-component/SKILL.md`. The root `CLAUDE.md` row for `.claude/` names four skills (build-loop, review-cycle, publish, add-component) and the four subagents.
- **3. The route trial.**
  - A line in `scripts/check/records.mjs` fails when a `kit/choices.ts` choice id has no consumer task in `docs/loops/route-trial/tasks.json` that starts with that id. Add fixtures.
  - Add the consumer tasks for the five choices with none: several-of, one-after-another, words, picture, file. Their answers follow each option's tag and entry, as the others do.
  - Correct the three author keys: author-claude, author-scripts, author-kit (adding demo/index.html), as the sweep says.
- **4. The `.claude` lines read by folder.** The named-path and Q-id lines in `scripts/check/agents.mjs` and `records.mjs` read `.claude/agents/*.md`, `.claude/skills/*/*.md` and `.claude/rules/*.md` by directory, with the fixtures extended to the new files.
- **5. Where a learning goes.** The root `CLAUDE.md` Learning "Where" line names a `.claude/rules/` file first, in the sweep's sentence, under 70 words. `builder.md` and `reviewer.md` LEARNING lines say "for an entry file or a rule".
- **6.** `kit/CLAUDE.md` line 52: the geometry sentence on empty ends, in the sweep's words (2M − B on a text control, H / 2 on a button, M on a row). `docs/model.md` line 47, where the label starts at 2M, not H / 2: check it against D112 first.
- **7.** `scripts/CLAUDE.md` lines 4, 18 and 42:
  - three packages;
  - release by tag (D139, the publish skill);
  - the four read-only or editing agents.
- **9.** `.claude/agents/context-engineer.md` line 14 and `briefs.md`'s context-audit EVIDENCE: the route-trial sample is run by the orchestrator on fresh agents before a full sweep, and the context-engineer reads its record.
- **10.** `demo/CLAUDE.md` line 3: the demo is the reference for consuming the kit, and an undecided idea is tried in `prototypes/`.
- Also: the publish skill's line 20 says "the "Pages:" item" and line 32 "a "Released <version>" item".

Keep every entry file within its budget. Where a file is at 60 lines, sharpen or merge a line rather than add one.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-325` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Another builder (L-324) works at the same time. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/l325/`), never under `scripts/`. Every `cd` ends `|| exit 1`.
- Test: `node scripts/stack.mjs test L-325 --static`. Write `result.md` here, with each finding and what changed.
