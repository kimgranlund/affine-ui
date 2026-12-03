# L-156: the tree grid caret's limit in its manifest

Status: done.

The user's "Yes, add it" (2026-12-02), after D99 kept L-148's rule. `kit/components/treegrid/treegrid.manifest.ts` gains one `behaviour` line: the caret follows the middle of a first-cell label in the cell's own font, a label set larger than its cell sits up to 4.6px off, and the size goes on the cell. It prints in `kit/catalog.md` and on the tree grid's site sheet. No code changes; nothing checks that a page follows it. The sentence is the orchestrator's.
