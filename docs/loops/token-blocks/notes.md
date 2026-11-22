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

## S1, review 1: fail (one blocking finding)

Blocking, builder: the `selected` claim in `kit/test/cases.js` cannot fail. The example option is first, so the select chooses it at mount and `:state(selected)` holds with the driver emptied; that case then measures an option in a closed list. The other six drivers fail when emptied. Fix F1.

Notes:
2. Plan defect: real changes pass `paint --pages`: a stack with `row` and a `gap` value, a number with an icon, `ui-option > ui-icon`; an input's affix spans, kbd and switch and the unchecked checkbox are seen by the jig line only. The S3 replan adds cases for the input, the number's icon, a chosen focused radio and the unchecked checkbox; F1 adds the stack and the option's icon.
3. Plan defect: S3's first line could not go green on S1's cases (ten names read by rules no case matched). The S3 replan answers it.
4. `paint --pages` compares `jig/dist/jig.html` as it lies: a source change without a build passes the jig line.
5. A missing engine does not fail a paint run ("skip", exit 0); any launch error reads as "not installed"; page errors are printed and do not fail.
6. Plan defect: the plan's swap proof is also red on quiet+pressed; the harness is right.
7. Unproven: emptied drivers ran in Chromium at F14 only, but for user-invalid and selected; the pages are compared in one light frame with nothing driven.

## S3, review 1: fail (one blocking finding)

Blocking, builder: a case whose host padding grows on a 0 ms interval passes line 3 in WebKit (red 1 of 3 runs for `ui-card · default`; the open select and the focused input pass). The settle, three chained 0 ms timers, can end in under 1 ms with no other timer fired. Fixed by the orchestrator with a 20 ms floor on the settle, which the reviewer's probe showed misses 0 of 10 in every engine; not re-reviewed.

Notes: a change every 50 ms is missed with or without the floor (the plan never says over what period a case must hold still); `apply` tests the state once and the settles after it do not re-test; the evaluate's `ms` and `cases` are read by nothing; `end?.error` cannot fire, so a throw in the page reads oddly in line 1 and line 3 passes; opening and closing the reach page sit outside any bound; the reach page's errors print only on a timeout or a failed load.

## S4, review 1: fail (two false sentences), after the merge into main

Held: nothing overridden renders as before in the full cross of variant, pressed, size and disabled plus 25 compound fixtures, seven frames, three engines; each of the 32 names, set inline, on a wrapper, on `:root` and by a tag rule, changes exactly the cells its manifest entry names (`probes/s4-review-1/matrix.mjs`).

Blocking, fixed on `main` the same day: the icon manifest said size sm and lg set `--icon-glyph-size`, false for an icon in a small button, which the button now sizes itself (a clause added to `--icon-box-size`); `kit/CLAUDE.md` said every block line is "over a token", and seven of the button's 32 read none ("or a literal").

Notes: a name wired to the wrong declaration passes the check and paint when the two defaults are equal (`--button-quiet-bg` and `--button-quiet-border-color` swapped: 691 passes, 0 differences). The orchestrator then audited all 17 stylesheets by script, each private name against the CSS property and the selector that read it, and found no miswiring; the audit is not in `check`. A page that set an old base name on the tag or inline no longer reaches a small button with `--button-height`, `-padding-inline`, `-gap`, `-icon-margin` or `-radius`, nor primary, quiet or pressed with `--button-bg` or `--button-border-color`; `--button-fg` no longer reaches primary or quiet and pressed. `--button-pressed-bg` has no effect on a quiet pressed button. The suite test's tag-rule and inline assertions never failed alone.
