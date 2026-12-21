# L-312: a signal writing ui-upload's value loops

Asked: the standing "Yes, build fixes", the review of L-310's note 1 (2026-12-10). Old: in 0.40.2 and 0.40.3.
Scope: `kit/components/upload/`, `kit/core/bind.js`, `kit/test/upload.test.js` (the test file that holds the upload's tests; if it has another name, use that and say so).

## The fault
Writing a signal into `ui-upload`'s `value` through `prop:value` (kit JSX, `kit/core/jsx.js` over `kit/core/bind.js`) with a non-empty list (an array, a frozen array, a `FileList`) makes 100 property writes and an uncaught "signals: effects were still writing after 100 rounds (owner: jsx mount)", in three engines; the value ends right. `bind.js` (~53-54) reads the property back and compares with `Object.is`; `upload.js` (~32-36) always stores a fresh frozen copy, so the read-back never equals what was written. The review's probe: `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-310-probes/up.mjs` (read-only; copy it).

## Do
Fix it where the cause is: one write per change of the signal, no error, the value right, in three engines. Choose and say in `result.md` why: `bind.js` comparing against what it last wrote rather than the property read back (it must still write when the element's value changed by other means, e.g. a user's pick, then the signal is set again to the same list), or `ui-upload` keeping the identity of a written frozen array whose files are unchanged, or both. Every other component and binding keeps its behaviour: run the binding tests and the upload tests in three engines. Tests: a signal of an array, a frozen array and a `FileList` written through `prop:value`, counting writes and errors, red on the old code in three engines; and the case above (a pick, then the same list again) as a test. Read `.claude/rules/own-writes.md` first.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-312` copies; remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Another builder (L-292: `scripts/probes/`, `scripts/CLAUDE.md`) works in this checkout; a reviewer runs checks in its own clone: tell runs apart by working directory, kill only your own processes by PID.
- Scratch scripts: `l312-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-312 --only upload,<the binding tests' names>`. Write `result.md` here.
