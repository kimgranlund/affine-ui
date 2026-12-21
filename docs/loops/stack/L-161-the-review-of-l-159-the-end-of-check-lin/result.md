# L-161: the end-of-check line's sentences

Status: done.

The review of L-159 found the gate line's message ("as its last statement") and the comment above it still said more than the line reads: it accepts the call under an `if`, a statement after it, and `endText(` outside the call's argument. Both now say what it reads, in the reviewer's words: after the last `await exitDrained(` there is no `process.exit(` or `console.log(`, and there is an `endText(`. The check itself is unchanged; its refusal of an end text holding `console.log(` (the safe side) is left.
