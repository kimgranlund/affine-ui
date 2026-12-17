---
name: review-cycle
description: Runs one review of a built stack layer through to its push - the reviewer, the verdict in docs/STATE.md, a fix stack layer for blocking findings, its batch, then the local code review and the user's push. Use for "review L-<n>" or "build the review's fixes". Not for building a goal (build-loop), a lane's review (build-loop, Review by risk), or a code review alone (the built-in /code-review).
---

# review-cycle

You are the orchestrator. This skill orders the steps; the rules are where each step points. The cycle it runs is "The stack layer's cycle" in `.claude/skills/build-loop/SKILL.md`, steps 4 to 6.

## From "Review L-<n>"

1. Find the range: `node scripts/stack.mjs status`, and the stack layer's commit by `git log --oneline --grep='^L-<n>:'`. A stack layer not yet in a green batch is reviewed after `node scripts/stack.mjs batch`, or the reviewer meets a red tree.
2. Brief the `reviewer` with "A stack layer, to the reviewer" in `.claude/skills/build-loop/briefs.md`: its own clone in the scratchpad, the range, ANSWERS when it reviews a fix, COMPARE, the open questions. Never your expected verdict, never the builder's report.
3. Do not wait on it: other work goes on.

## On its report

1. Record the verdict in `docs/STATE.md`, as the reviews before it are written there: pass or fail per stack layer, the blocking findings, the notes, what held, the full check's count. You alone write that file (`.claude/agents/orchestrator.md`).
2. A false sentence: fix it at once, yourself, in a docs-only commit, or in the fix stack layer when it sits in its files.
3. A blocking finding (broken behaviour, a check that cannot fail, a regression; `.claude/CONTEXT.md`, Author):
   - A plan defect, or a fix that would break a decision in `docs/decisions.md`: put it to the user first, as a Q id in the register of `docs/STATE.md` (dated, with what it blocks). Never build around it.
   - Otherwise: `node scripts/stack.mjs add "Review fixes, L-<n>: <what>" --files <scope> --after L-<n>`, with the user's words in `--say` when they gave any ("Yes, build fixes").
4. Notes that are not blocking stay in the record; they go into a fix stack layer only at the user's word.

## The fix stack layer

1. `node scripts/stack.mjs start <id>`, then brief the `builder` with "A fix, to the builder" in briefs.md: each finding in the reviewer's words, behaviour wanted and never a mechanism, a test red on the old code.
2. `node scripts/stack.mjs done <id>` commits it; then `node scripts/stack.mjs batch` for the full check and the tag.
3. Record it in `docs/STATE.md` as "not reviewed". Another review is at the user's word.
4. A fix that changes an entry file, `.claude/`, a registry, `kit/choices.ts`, the vocabulary or an agent's or skill's description goes to the `context-engineer`, scoped to it (`.claude/skills/build-loop/briefs.md`, "A context audit"); a full sweep only at the user's word, once per version.

## Push

1. After a green batch run `/code-review` locally on the range since the last push (D135; never a GitHub app or workflow). Its real findings go through this skill again, as a fix stack layer.
2. Main moves by pull request (D226, `.github/CONTEXT.md`): push the `claude/…` branch, open the pull request with its `Lane:` line and turn on auto-merge; `green-tag` tags the record once it merges. A tag push is denied in `.claude/settings.json`. Never a `loop/*` branch.
3. Once it merges, record the tags in `docs/STATE.md`'s Tracked list.
