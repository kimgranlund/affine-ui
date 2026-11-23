# eq-nodes: the result

Status: record.

**Found** by the carousel fix lane: `eq()` in `kit/test/harness.js` compared by `JSON.stringify`, which writes every DOM node as `{}`. So `eq(document.activeElement, x, …)` passed for any two elements, and so did a list of nodes against another list of the same length. Ten such lines were on `main` (block-index 2, calendar 1, carousel 1, otp 1, menubar 1, tabs 4).

**Changed.** `eq()` writes a node as its identity (`node#<n> <tag#id>`), so two different elements differ and the message names both. Plain values compare as before.

**Proof.** A new test in `kit/test/drive.test.js`, "harness: eq tells two DOM nodes apart, alone and inside a list". With the old `eq` put back it fails in three engines (see the lane's log for the gate). The full check with the new `eq` and no other change printed no FAIL: the ten assertions were true, they only could not have failed.

**Not done.** `eq` still treats `undefined` inside an object as absent and `NaN` as `null` (JSON's rules); no line on this tree depends on either that I looked for. A node from another document or a `window` is not handled.
