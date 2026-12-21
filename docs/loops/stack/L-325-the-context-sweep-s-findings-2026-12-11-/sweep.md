# The context-engineer's first full sweep (2026-12-11, at 0.41.0): its findings, as reported

**3.** `kit/choices.ts` has 20 choices with 50 options, and the trial has 37 consumer tasks. Five choices, 13 options, have no task: several-of, one-after-another, words, picture, file. Three author entries in the key contradict their guides:
- **author-claude** expects SKILL.md, but `.claude/CLAUDE.md` says a changed report block "needs no other file".
- **author-scripts** expects build.mjs and check.mjs, but `scripts/CLAUDE.md` names `outputs()` in lib.mjs and `.gitignore`.
- **author-kit** lacks demo/index.html, which `kit/CLAUDE.md` names.

STATE's "37 consumer (one per option)" and "sixteen" choices are the orchestrator's to correct.

**4.** The named-path rule reads only build-loop/SKILL.md, briefs.md, `.claude/CLAUDE.md`, the 5 agents and `docs/loops/README.md`, not review-cycle, publish, add-component or `.claude/rules/*.md`. The Q-id rule lists planner, builder, reviewer and orchestrator by name.

**5.** Replace the root `CLAUDE.md`'s Learning "Where" line with: "**Where:** the narrowest file every affected agent reads, where the cause is defined. What to drive before a kind of fix is done: a `.claude/rules/` file whose `paths:` name that code. Else a folder's `CLAUDE.md` (Consume or Author), an agent file for how a role works, this file last and only as a pointer."

**6.** For `kit/CLAUDE.md`'s geometry sentence: "**CSS cannot see a text node:** the class marks what an end holds as a state (`ui-button`'s `:state(icon-start)`). No negative margin (D42). **Geometry** (D85, D86, D112, `docs/model.md`): a form control has no padding; an affix fills an H-square cell inside the border; an empty end is 2M − B on a text control (`--text-edge`), H / 2 on a button, M on a row; a nested control is `--nested-height` tall."

**7.** In `scripts/CLAUDE.md`:
- **Line 4:** "the three packages in `dist/packages/` (D123, D137) ... released by tag (D139, `.claude/skills/publish/SKILL.md`)". Count the words, since the line is at 70.
- **Line 18:** "the three npm packages".
- **Line 42:** "holds planner, builder, reviewer and context-engineer ... (all but the builder cannot edit)".

**9.** In `.claude/agents/context-engineer.md` line 14: "... and the latest route-trial record (`docs/loops/route-trial/sample-<n>/`), which the orchestrator runs on fresh agents before a full sweep." In `briefs.md`'s EVIDENCE: "for a full sweep, the route-trial sample's record".

**10.** In `demo/CLAUDE.md` line 3: "... It is the reference for consuming the kit, and holds an element of every registered component; an undecided idea is tried in `prototypes/`."

**Below the cap:**
- `kit/CLAUDE.md` 6-9 do not name core/lens.js, locale.js, media.js or specimens.js.
- `own-writes.md`'s last bullet (a host hidden from assistive technology) is not about own writes.
- Neither review-cycle nor add-component names the board sync.
