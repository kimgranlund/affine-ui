# token-blocks: reviewers' notes

Notes are recorded, not fixed in their step. The orchestrator moves what is left into `docs/STATE.md` at the finish.

## S2, review 1: pass

1. Rules (c) and (d) do not open `text/text.css` or `toggle/toggle.css` for a component those files are not the base of: `text.css` declaring `--button-bg` passes. Closes for each base once a component on it is marked (S6, S7).
2. Rule (g)'s `emIn` misses `-1em` and an upper-case `EM`. The old rule had the same pattern; no stylesheet holds either form.
3. A nested rule and `@property` are invisible to rules (c), (d), (f), (h) and (i). No kit stylesheet nests or registers a property.
4. Plan defect, the look list (pick 11): `border: 1px solid red`, `font: 700 1px serif`, `outline-color`, a corner longhand, `fill`, a literal beside a private `var()`, and a literal as a channel's fallback pass rule (h).
5. Plan defect: a converted sheet whose marker is misspelt is judged by the old rules until S10.
6. Plan defect: `scripts/CLAUDE.md` points at `kit/CLAUDE.md`, Properties, which S4 writes.
7. The message for a custom property declared in a styling rule lists all eleven channels as keeping theirs; only join's two and slider's three may be declared.
8. Unproven: branches of `blockProblems` with no fixture (a private name declared twice; a block default naming nothing known; a token default with no fallback, a wrong constant default, a wrong focus-ring fallback; an em in a base file; the join and slider exemptions; every look property but `opacity` and `border-radius`). Each bites when called directly (`probes/s2-review-1/bypass.mjs`, `exemptions.mjs`). `5e-1em` passes.
