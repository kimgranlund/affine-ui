# L-053: The site's open picks of D69

Status: record.

Why: on 2026-11-24 the user judged every behavioural pick (D69, `docs/loops/picks-review/result.md`, "To change"). Seven of the site's are named here with the user's words, and `docs/STATE.md` does not say which are built. Not asked by the user in these words: the orchestrator's pick of decided, unbuilt work under the standing goal.

| Pick | As built then | The user's words |
|---|---|---|
| `settings-no-gear` | Settings is the word "Settings", no gear | "A gear icon" |
| `bar-380-wrap` | At 380px the bar wraps its tabs onto lines | "A menu button" |
| `site-links-ink` | Links are the text colour, underlined | "Links in the accent colour" |
| `copy-button` | Copy is a text button in the code's top end corner, copying the formatted markup | "An icon button that copies the raw source" |
| `settings-table-spans` | The folded Settings table is 3 + 2 + 2 + 5 of twelve, the Note column narrow | "A wider Note column" |
| `folded-specimens` | Folded specimens sit 4 + 4 + 4 of twelve | "One specimen per row when folded" |
| `group-heading-no-tab` | A group heading's link is skipped by Tab | "Leave it in the Tab order" |

Scope: `site` (pages, CSS, script, `index.html`); `scripts/site-check.mjs`, `scripts/check.mjs`; the patterns `kit/patterns/{story,sheet,index,specimens}` and `kit/blocks/index` where the change belongs to them; `demo/icons.js` only if an icon is shared. A file outside it: stop and report a plan defect.

## What to build

0. **First, per pick: built or not.** Look at the live site (`npm run serve` on a free port; neither 3000 nor 8080) and the code, and table the seven in `result.md`: built (by which layer), partly, or not. Build only what is not.
1. **A gear.** Settings in the bar is an icon button with a gear (Phosphor, registered in `site/site.js` in the weight its size asks for, never fetched), named "Settings" (`aria-label`), one control tall; the bar's fold walks still hold.
2. **A menu button at 380px.** Where the tabs do not fit on the bar's first line, they fold behind one menu button (a `ui-menu` or the `block-nav-menu`, whichever the kit's `avoid`s and `kit/choices.ts` pick; say which and why) instead of wrapping onto lines; at widths where they fit nothing changes. The bar walk of `check` at 320, 380, 850 and 1340px is updated to the new rule, red first on the old bar.
3. **Links in the accent** on the site's content (the colour role the kit's link pattern uses), keeping the underline; not the bar's tabs.
4. **Copy as an icon button that copies the raw source** (the example's markup as the manifest holds it, not the formatted one), named "Copy" by `aria-label`, with what it copied announced; the specimen-and-markup part's layout holds.
5. **A wider Note column** in the folded Settings table: its spans so the Note column takes the most (whole columns, summing to twelve; `SPANS` and `SPAN_TWIN`, `site/CLAUDE.md`).
6. **One specimen per row when folded**: specimens take the full twelve when the sheet folds.
7. **Group headings in the Tab order**: a group heading's link in the index takes a tab stop (and the block's keys still move over rows).
8. Each changed behaviour has a line of `check` (or an updated one) red first; say which.

## Proof

- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- Screenshots (Chromium; the bar also in Firefox and WebKit) at 380 and 1280px, light and dark, read: the bar, a component sheet's specimens and Copy, the folded Settings table, a page of links.

## Rules

Root `CLAUDE.md`, `site/CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Write `result.md` beside this brief: the built-or-not table, what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
