# L-077 result

Status: record.

## What changed

- `package.json`, `package-lock.json` (its two version fields): 0.34.0 to 0.35.0. No other place writes the current version: the demo's "Recent builds" cards hold the versions their builds shipped in (0.33.0, 0.32.0, 0.30.0), not 0.34.0, so none was changed (the brief expected a literal there; there is none to move).
- `site/news.mjs`: the "next" comment is the 0.35.0 line with its sources; a 0.35.0 entry names each breaking change with its layer (block-command L-069 and L-074; the option's end and label parts L-069 and L-074; the table's marks and properties L-071; the empty's media size L-070; theme faces L-067; Physical's sheen L-075).
- `scripts/validate.mjs`: rule `option-label-in-part` (in `RULES`, and in the new `ADVICE_RULES`): a `ui-option` with a `data-part="end"` child and text outside a label or end part gets advice, never an error.
- `scripts/check.mjs`: `exampleProblems` takes a counter-example of an advice rule as drawing that advice and no error, and its fix as drawing none; the fixture option lists the parts and the rule; five new validator fixtures (bare text, an unmarked span, green with a label part and an icon, green with no end part, a fragment).
- `kit/components/option/option.manifest.ts`: the rule and a counter-example (a combobox row with bare text and an end part) whose fix writes the label part.

## Picks, not confirmed

- Rule id `option-label-in-part`; it applies to `ui-option` only (not `ui-radio`).
- An unmarked `span` with text beside the end part counts as bare text, as the anonymous flex item it is.
- Advice rules are a subset list (`ADVICE_RULES`) so counter-examples of them are held to "that advice, no error" instead of "that error alone".
- The news sentence follows L-069's "For the next version's news" and the other layers' results; `detail.label` and the select/listbox reading are from L-074's result.

## Checked

- `npm run build`: built.
- `npm run check:static`: exit 0, "all checks passed", 0 FAIL, no skip. `stale` lines for the site, demo and jig pages and the run board, as expected after a source change. A first run failed the validator-fixtures line (my two green cases expected `experimental` advice, which the fixture catalog's option does not draw); fixed, rerun green.
- `npm run validate -- demo/index.html`: 0 errors.
- `node scripts/check.mjs --only option,pages,site`: 601 passes, 3 FAIL, none from this layer:
  - chromium and firefox: "every listed property restyles its component" and "set on an ancestor reaches" both fail for `--option-end-gap` (L-074's new property): no case in `kit/test/cases.js` (out of this scope) puts an option with an end part in the state that reads it. Needs a reach case or an `ignore` for it.
  - webkit: "the macOS session is locked", WebKit was not run.

## Found

- The demo has no 0.34.0 literal (its cards carry the versions of their builds), so `demo/index.html` is unchanged.
- The rule is advice, so the validator's counter-example machinery (errors only) gained an `ADVICE_RULES` branch.

The orchestrator added an option case with an end part to `kit/test/cases.js` (scope widened, in `log.md`), so `--option-end-gap` has a reach case: `--only option` then had no FAIL in Chromium or Firefox (445 passes); WebKit was locked.
