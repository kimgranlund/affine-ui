---
paths:
  - "scripts/check/**"
  - "scripts/site-check.mjs"
---
# Writing a check line

What a new or changed check line holds to; each line is a finding of the architecture review of 2026-12-12 (`docs/code-rubric.md`, S1 to S3). `scripts/CONTEXT.md` says how the check is organised.

- When a rule gets a fixture that must fail, print the fixture as its own line ending "on fixtures", because a line that joins the rule and its control hides which half went red.
- When a check needs a fixture, build it in `memoryFs` or a `mkdtemp` folder, never under the tree, because a crash leaves the plant where the next build reads it.
- When a line can only fail on one branch, platform or state of git, give it a fixture that fails everywhere, because the batch runs detached and such a line passes there by construction.
