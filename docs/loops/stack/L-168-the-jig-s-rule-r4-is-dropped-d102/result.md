# L-168: The jig's rule R4 is dropped (D102)

Status: done.

Scope: `kit/blocks/jig/jig.js`. The contract's rule R4 ("The scale starts at 10px: the padding there is zero or more") is removed, with a comment where it stood naming D102: since L-167 it read the margin through the token's floor at the border, so it could not fail. The contract now has R1 to R3. No test named R4; the test that no shipped theme with no change fails a contract rule still holds. Nothing else names R4 outside the records.
