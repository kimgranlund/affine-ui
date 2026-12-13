---
paths:
  - "scripts/*.mjs"
  - "scripts/check/**"
---
# Script functions

What a function in `scripts/` holds to; each line is a finding of the architecture review of 2026-12-12 (`docs/code-rubric.md`, S4).

- When a function computes from files, write the pure `xFrom(data)` and a thin loader `x()` that reads and calls it, because only the pure half takes a fixture (`indexFrom` and `index` in `scripts/build/registries.mjs` are the pattern).
