# gap-static: static-check holes from "Known gaps"

Red first: every fixture planted against HEAD's rule logic in one run of the build, tokens, kit and layers sections (five lines FAIL). The `em` and end-to-end escape fixtures were written again later and proven red with the new `em` condition and `cssUnescape` neutralised (three lines FAIL), then restored. The brief's "length rule" matches no text; it was read as the component-selector entry.

| Item | State | Fixture and evidence |
|---|---|---|
| Component stylesheet selectors | done, with two allowances (picks) | `kit.mjs`, "the component selector rule bites" (12). Red: 7 bad selectors passed. 53 stylesheets hold it. |
| `@keyframes to` | layer sheets already done; component sheets done | Pass fixture in `layers.mjs`. `cssRules` now marks keyframe steps. |
| Uppercase `VAR(` in the token files | done | "a token file's var() is read in any case" (5). Red: 3 cases. Judged by `tokenFileProblems`, `token-rules.mjs`. |
| CSS escape in a property name | done | "a CSS escape in a var() name" (5) and, end to end, an escaped token read in a layer with no properties (`layers.mjs`). Red: both. |
| Look literals in shorthands | done for `border`, its sides and `font` | 10 mutations in the token-block fixtures. Red: "got no problem". 8 sound forms pass. |
| Four-digit fallback precision | done for derived tokens with a plain `line`, over the kit's font sizes | 2 mutations (`0.4376em`, `0.4374em`). Red: "got no problem". One real fault it cannot see, below. |
| Named colour in the jig's shorthand | not done | `jigColours` is in `scripts/check/generated.mjs`, outside the lane's files. It reads only a property's first word; it needs every word of `border`, `background`, `outline` and `box-shadow`. |
| Native element without `ensurePart` | done as a static line (a new line, a pick) | "the made-native rule bites" (7). Red: 4 makes passed. Reads each component's class file only; the browser line is unchanged. |
| Page links in comments, single quotes | already done | `linksOf` (`helpers.mjs`) does both; pass fixtures added in `layers.mjs`. |
| Page links with `media="print"` | not done | `linksOf` is in `scripts/check/helpers.mjs`, outside the lane's files. It needs to drop a link whose `media` is `print`. |

## Real fault found, not fixed
`kit/patterns/sheet/sheet.css`: `--_pattern-sheet-list-gap: var(--pattern-sheet-list-gap, var(--control-row-gap, 1em))`. It is read by `article.sheet > … > [data-part="body"] > :is(ul, ol)`, which sets no font size in this sheet, so it takes the page's (16px by default): 16px without the tokens, 14px with them (`0.875em`). The new line passes it, because `1em` is exact over the 14px type size and no static line knows which font an element has. Read from the stylesheet, not measured in a browser.

## The 26 fallbacks that are not exact over 16px
A first version of the line held 16px alone and failed these (17 lines). Each was read against the rule that uses it. All but #24 sit on an element of the size shown.

- 14px, `0.5em` of `--control-margin` (7px) or `--control-gutter`: input kbd inline padding and margin, input sm-button margin, number unit padding, upload button padding, badge, count, kbd and tag padding, index head block padding, index sort-mark gap.
- 14px, `1em` of `--type-label`, `--control-text-edge` or `--control-row-gap`: button sm icon glyph, field label padding, textarea mono line height and text padding, tooltip padding, index head inline padding, index caption gap, **#24 sheet list gap (the fault above)**.
- Heading sizes, `1em` of the same token that sets the font: text subheading (22), heading (24) and display (38) line heights, metric value line height (24), prose h3 (22) and h4 (18) line heights, story formula padding (`--levels-surface-padding`, 24, on `--type-heading`).

## For the user
`kit/CONTEXT.md` says every selector starts at the tag, and the layer line holds that literally. The component line also lets a selector open with `:is()` or `:where()` whose alternatives each end at the tag, because `kit/components/field/field.css` has five such:

- `:is(ui-field[layout="inline"], ui-field-group[layout="inline"] ui-field:is(:not([layout]), [layout="auto"])):not(:state(narrow))`
- the same followed by `> [data-part="label"]`
- the same followed by `> [data-part="label"][hidden]`
- the same followed by `> :not([data-part="label"])`
- `:is(ui-field[layout="hidden"], ui-field-group[layout="hidden"] ui-field:is(:not([layout]), [layout="auto"])) > [data-part="label"]`

So `:is(div ui-box)` passes. Keep the allowance, or make the line strict and rewrite those five.

## Other picks, not confirmed
- A base stylesheet (`text-field.css`, `toggle.css`) may start at any tag of a component that links it.
- Still open in the same gaps entry: `outline-color`, corner longhands, `fill`, a parenthesised colour fallback in a token file. Also seen: `40PX` in a component passes `kit.mjs`.

## For the orchestrator
- `scripts/CONTEXT.md`, "What check covers", item 2, does not name the new lines.
- `docs/STATE.md`, "Known gaps": strike what is done above and add the sheet list-gap fault.
- `node scripts/touched.mjs loop/next --dry`: "the full check, as no name covers scripts/check/kit.mjs, …". Not run, since the brief forbids the full check.
- The untouched baseline had one FAIL (package READMEs: compose's preview found port 4180 in use); it did not recur.
