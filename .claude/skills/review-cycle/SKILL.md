---
name: review-cycle
description: Runs one review of a built stack layer through to its pull request - the reviewer, the verdict, its blocking findings fixed inside the same stack layer before done, then the push. Use for "review L-<n>" or "build the review's fixes". Not for building a goal (build-loop), a lane's review (build-loop, Review by risk), or a code review alone (the built-in /code-review).
---

# review-cycle

You are the orchestrator. This skill orders the steps; the rules are where each step points. The cycle it runs is "The stack layer's cycle" in `.claude/skills/build-loop/SKILL.md`, step 2.

## From "Review L-<n>"

1. `/code-review` (high) runs on a stack layer before its `done`, on the uncommitted diff: its findings are fixed inside it (D238).
2. After `done`, the stack layer's commit (`git log --oneline --grep='^L-<n>:'`) gets the `reviewer`, the one independent review of Deep work, briefed with "A stack layer, to the reviewer" in `.claude/skills/build-loop/briefs.md`: its own clone in the scratchpad, the range, ANSWERS when it reviews a fix, COMPARE, the open questions. Never your expected verdict, never the builder's report.
3. Do not wait on it: other work goes on.

## On its report

1. The verdict goes in the pull request body and the stack layer's commit message. `docs/STATE.md` takes only what stays open (`.claude/agents/orchestrator.md`).
2. A false sentence: fix it at once, in the same stack layer.
3. A blocking finding (broken behaviour, a check that cannot fail, a regression; `.claude/CONTEXT.md`, Author):
   - A plan defect, or a fix that would break a decision in `docs/decisions.md`: put it to the user first, as a Q id in the register of `docs/STATE.md` (dated, with what it blocks). Never build around it.
   - Otherwise: fix it inside the same stack layer, with a test red first in Chromium (in that engine, when the fault is one engine's). Before `done`, in the diff; after it, `node scripts/stack.mjs redo <id> "review fixes"`, `start` and `done` again, a second commit under the same id. Never a new stack layer.
4. Notes that are not blocking stay in the pull request body; they are built only at the user's word.
5. A fix that changes an entry file, `.claude/`, a registry, `kit/choices.ts`, the vocabulary or an agent's or skill's description goes to the `context-engineer`, scoped to it (`.claude/skills/build-loop/briefs.md`, "A context audit"); a full sweep only at the user's word, once per version.

## Push

1. `node scripts/stack.mjs done <id> --only <names>` (the names `node scripts/touched.mjs --dry` prints; `stack.mjs test <id>` first when it plans the full check) commits the stack layer with its fixes; no batch (D237).
2. Main moves by pull request (D226, `.github/CONTEXT.md`): push the `claude/…` branch, open the pull request with its `Lane:` line and turn on auto-merge. No batch: the full check runs nightly on main (D237). A tag push is denied in `.claude/settings.json`. Never a `loop/*` branch.
