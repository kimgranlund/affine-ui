# L-344: result

The README line on the validator's flags now also runs `-x -` and expects exit 2, "unknown flag -x" and the usage line (the review of L-312 to L-314, note 7; the refusal itself is L-339's).

- `node scripts/stack.mjs test L-344 --static`: 580 passes, green.
- Red: with `scripts/validate.mjs` from before L-339 in a snapshot copy, the line FAILs.
