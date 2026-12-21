# L-325: result

Static check in a copy: 576 passes, 0 FAIL. Mutations in a snapshot copy, each red on its own line.

- **2** orchestrator item 4 (its own item: item 3 was at the word cap), review-cycle step 4 of "The fix stack layer", add-component step 5: route to the `context-engineer`. Root `CLAUDE.md` `.claude/` row names four subagents and four skills.
- **3** `scripts/check/records.mjs`: a line fails when a `kit/choices.ts` choice has no consumer task `<id>-<n>`. 13 consumer tasks added (several-of, one-after-another, words, picture, file); author-claude, author-scripts, author-kit keys corrected. Fixtures: four cases (control, missing, author-only, longer id). Red: the words and file tasks removed; the rule removed (the three fixture cases).
- **4** `claudeMarkdown()` in `scripts/check/agents.mjs` reads agents, skills and rules by folder; the named-path and Q-id lines use it. Fixtures: a fake tree, the disk, a Q-id fixture. Red: the skills folder dropped (three lines); a Q999 in publish; a missing path in review-cycle; both in a rule.
- **5** root Learning "Where" line; builder and reviewer LEARNING lines.
- **6** `kit/CLAUDE.md` geometry sentence; `docs/model.md` line 47 was stale against D112 (now a button's label only, at H / 2).
- **7** `scripts/CLAUDE.md` lines 4, 18, 42 and the route-trial line. **9** context-engineer line 14, briefs EVIDENCE. **10** demo line 3. Publish skill item names.

Found: `demo/CLAUDE.md` may not name `prototypes/` (a prototypes line fails), so it says "tried as a prototype (root `CLAUDE.md`, Where things are)". The route-trial records live in `sample-<n>/` folders, which the check's record reading (top-level `.json` only) never sees, so "a row per task" is held for no record.
