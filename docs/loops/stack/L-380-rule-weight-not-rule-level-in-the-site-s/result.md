# L-380 result

Status: record.

"Rule level" is now "rule weight" (D178) in the site's notes and its parser, together:

- `site/pages.mjs`: the table id `rule-levels` is `rule-weights`, the block `ruleLevels` is `ruleWeights`, the column "Level" is "Weight", the parsed field `level` is `weight`, and the notes' prefix is "Rule weight N, <where>:".
- `scripts/site-check.mjs` reads the same prefix, table id and block name.
- The patterns' notes: `kit/patterns/sheet` and `kit/patterns/index` manifests, `index.css`, and the two "level 3" mentions in `specimens` (css and manifest) now say weight.
- `site/CLAUDE.md`, `site/stories/every-length.mjs`, `site/stories/colour-by-role.mjs`: names and prose.

## Site diff

`site/dist/site.html` built in a snapshot before and after: 22 changed fragments, all the words moved: "Rule level N" to "Rule weight N" (three notes), the specimens note's "level 3" to "weight 3", the story's heading, id, `aria-label` and `data-table` (`rule-levels` to `rule-weights`), the column head "Level" to "Weight", and the two css comments. Nothing else moved.

## Check

`stack.mjs test L-380 --static`: 635 passes. `--only site`: 737 passes (WebKit owed to the batch).

## Not done

The retired term is not held by a check. The word rules (`WORD_RULES`) are in `scripts/token-schema.mjs` and scan entry files and manifests' `what` sentences, not the site's notes or manifest notes; both are out of this scope. For the orchestrator: add "rule level" to `hiddenLabel` of the container-level term in `docs/vocabulary.json`, and, if wanted, a `WORD_RULES` line with its fixture in `scripts/check/vocabulary.mjs`.
