# L-197 result: the review of L-194, captions true under a tier

Status: record.

## Built
- `site/site.js` `tierSpecimens`: a specimen holding its own `ui-tier` (the nesting story's "same example in each tier") is left untiered with its caption unchanged. Pick: its tier adds its own step, so any caption would be false at the drawn size.
- `scripts/site-check.mjs` "the Tier setting": the pages now include `/stories/nesting`; a specimen holding a `ui-tier` is read as fixed (size and caption as under Product); after the switch back to Product, every non-fixed specimen's `--tier` must equal the build's (the tier class removed).
- L-194's `result.md`: the false "Built, not gated" opening corrected.

- `site/site.css`: the bar's wordmark (`.site-bar > a`, class `t-title`/heading class, one element) takes `--color-strong` by `.site-bar > a:any-link`. Since L-196 put the type roles' colours in `@layer kit`, the rule `shell-app > header a:any-link { color: inherit }` in `@layer site` beat them, so the role walk failed. The 18 failures are that one element: the wordmark on `/components/button`, `/components/tabs` and `/tokens/control`, at 820, 1280 and 2000px, in light and dark. No other element failed; `tokens/` is unchanged.

## Proof
- With the `ui-tier` skip removed from `site.js`, the Tier line is red in three engines on the nesting story (`node scripts/check.mjs --only site`); with it, green.
- With `scope.classList.remove('tier-content', 'tier-brand')` deleted, the Tier line is red in three engines ("under product: --tier is 2, the build's is 1"); before this layer nothing held it.

## Found
- The same partial runs printed FAIL lines on `serve:` and the text-roles line, in files outside this scope (other builders' uncommitted edits in the tree).
