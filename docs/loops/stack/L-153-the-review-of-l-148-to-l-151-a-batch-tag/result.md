# L-153 result

Built: a batch tags only a check that ended, printed its end line and lost no output.

- `scripts/gate.mjs`: `END_PASSED` (the end line's text, once; `endText` uses it), `endsPassed(out)`, `exitDrained(code, text)` (writes, waits for stdout and stderr to drain, then exits).
- `scripts/check.mjs`: ends by `exitDrained` (both exits, including "no browser installed"), not `console.log` then `process.exit`. Gate section: the throwaway repo has a `docs/registry.ts` with no pages, so batch cases reach the keep step; the stub check can kill itself with SIGKILL.
- `scripts/stack.mjs`: red when the check's status is not 0 (a signal gives null; the message names it); refuses an exit 0 whose output does not end with the end line; the dead fallback on the commit subject is gone (no stored counts: the compare is skipped and it prints so); `check.log` is copied into `.green/green-<n>/` before the tag and a failed copy refuses; `greenCounts` stored. The header comment and the fewer-lines refusal now say "did not run or was lost when the check exited".

Fixtures (gate section): no end line refused; a check killed by SIGKILL after its lines refused; fewer in all and in one engine refused (no tag); as many as the last green tagged, check.log kept with its lines and end line, counts stored; `--fewer` tagged with counts 1; `exitDrained` delivers a megabyte and its end line to a slow reader.

Mutations, each red on a named line, then restored: drop `greenCounts`, drop the end-line test, `status ||` for `!== 0`, drop the check.log copy, drop the fewer refusal.
Not proven: the drain fixture. On this machine a bare `process.exit` after the writes lost nothing in a child with a piped stdout (dropping the drain stayed green). Corrected by the review of L-152 to L-156: with the drain taken out of `exitDrained` the static check ends at exit 13 on the fixture's unsettled await (`check.mjs`, the drain fixture), with no FAIL line; no line holds that `check.mjs` ends through `exitDrained`. The reviewer's loss came under load with a `spawnSync` reader; no deterministic model found.

Picks: the end line is the last non-blank line; `.green/check-<hash>.log` still names the kept log on a refusal.
