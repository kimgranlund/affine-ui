# L-159: the end-of-check line's message

Status: done.

The review of L-157 and L-158 found that the gate line's refusal said `await exitDrained(..., endText(...))` was the check's "one write of the end line", while it reads only the code after the last `await exitDrained(` (a `console.log(endText(...))` and exit above it pass). The words are now "as its last statement". The orchestrator's sentence; nothing else changes.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-159 (2026-12-03, at 001eec50)** passed it, and found the records of L-158, L-159 and green-59 true (the batch line, the counts, the three page hashes). Its notes (the sentences fixed in L-161): the gate line's message ("as its last statement") and the comment above it (scripts/check.mjs ~1742-1745) still say more than the line reads: it also accepts the call under an `if`, a statement after it, and `endText(` outside the call's argument; and it refuses an end text that holds `console.log(` (the safe side).
