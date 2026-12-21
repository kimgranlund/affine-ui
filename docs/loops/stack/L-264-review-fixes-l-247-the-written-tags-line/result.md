# L-264: Review fixes, L-247: the written-tags lines read a block's view; the view line refuses innerHTML when no view is named; jig/CLAUDE.md's sentence

Status: record.

Built: the review's fixes for L-247, under the user's "Yes, build fixes".

## What changed

- `scripts/check.mjs`: the uses line ("every ui- tag <class> and its view write as markup is in uses") and the jig bundle line ("jig/kit.js defines every ui-* tag ... jig.js and jig.view.js write") read the file the manifest's `view` names as well as the class, each file through `tagsWritten` on its own (two modules joined in one string do not transform). A fault names the file that writes the tag.
- `scripts/check.mjs`: the view line's `blockProblems` refuses `innerHTML` and the other string writes in a block's class whether or not the manifest names a view. No block writes markup from a string today, so nothing real turns red. The old fixture "a block with no view is not read" is replaced by three: clean class passes, `innerHTML` in the class is refused, `innerHTML` only in a comment passes (25 view fixtures, from 23).
- `jig/CLAUDE.md` line 37: tags are "in markup `jig.js` or `jig.view.js` writes".
- `scripts/lib.mjs` is untouched: the layer's scope did not hold it, so the class rule sits in `check.mjs` (a pick; `viewProblems` still returns `[]` for a block with no view, so a caller must add the class rule).

## "One example per region": not built

J6 (`docs/loops/jsx-core/plan.md` line 25) names the jig's string-built regions in prose (dial rows, groups, read-outs, hero, levels, sheet, lint, solve and import lists); no manifest field or marker lists them, so a check cannot count them. The manifest's `regions` are the page's parts (panel, stage, homes, themes), a different thing. Holding it would need an invented rule, so none is added.

## Proof, each in a `stack.mjs snapshot` copy

- `ui-switch` removed from the manifest's `uses` and from `jig.define.js`: static check exit 1, both lines red ("jig.view.js writes <ui-switch>, which is not in uses.components"; "the jig's bundle has no define file for ui-switch").
- `view` key removed and `x.innerHTML = "<b>";` appended to `jig.js`: exit 1 on the view line ("block-jig: its class writes markup from a string (innerHTML)").
- The class clause forced off in `blockProblems`: the new fixture goes red ("a block with no view and an innerHTML in its class is refused: passed").
- `node scripts/stack.mjs test L-264 --static`: 518 passes, green.

## Corrections to L-247's result.md

- Line 10: "four more `examples` (nine in all)" is wrong: the view holds twelve examples.
- Line 35: "`jig.js` line 645's `createElement`" is wrong: the only `createElement` left is at `jig.js:740` (the "none" button).
