# L-159: the end-of-check line's message

Status: done.

The review of L-157 and L-158 found that the gate line's refusal said `await exitDrained(..., endText(...))` was the check's "one write of the end line", while it reads only the code after the last `await exitDrained(` (a `console.log(endText(...))` and exit above it pass). The words are now "as its last statement". The orchestrator's sentence; nothing else changes.
