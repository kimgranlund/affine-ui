# L-151: the batch refuses fewer passing lines than the last green, and keeps its output

Status: done.

Asked: "Yes, fix the batch" (the user, 2026-12-02), after `green-55` printed 7,678 passes where the same commit gives 8,230, with no FAIL or skip, and was tagged.

Built:
- `scripts/gate.mjs`: `passCounts(out)` counts pass lines in all and per engine (`pass  <engine>:`); `fewerThan(now, last)` names each count below the last green's.
- `scripts/stack.mjs batch`: writes the whole output to `.green/check-<head>.log` before judging it, and on green moves it to `.green/green-<n>/check.log`; compares the counts with the queue's `greenCounts` (stored by each green batch), or, before the first, with the total in the last green tag's commit subject; refuses fewer, naming each count and the log, unless `--fewer "<why>"`, which the green commit's message carries. The green line prints the per-engine counts.
- `scripts/check.mjs`, the gate's line: six pure fixtures (counted per engine, more is not fewer, one engine fewer with the total kept, a key the last lacks, no last), and four batch runs in the throwaway repo (fewer in all and fewer in one engine refused, naming the kept log; as many, and fewer with `--fewer`, not refused). Red with the refusal disabled in `stack.mjs`, and with `fewerThan` comparing the total only; green restored.
- `scripts/CLAUDE.md`: the batch's output and the rule, in one line under the budget.

Picks, not confirmed: the flag name `--fewer`. The first batch after this (green-56) compared against nothing: the fallback reads the green tag's commit subject, which is the layer's (the review of L-148 to L-151; fixed in L-153).

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **A batch refuses fewer passing lines (L-151, 2026-12-02).** `green-55` printed 7,678 passes where the same commit gives 8,230, with no FAIL and no skip, and was tagged; which lines it missed is not known. Since L-151 `stack.mjs batch` keeps its whole output (`.green/green-<n>/check.log`), stores each green's counts in all and per engine (`greenCounts` in the queue), and refuses fewer unless `--fewer "<why>"`. Not reviewed.
