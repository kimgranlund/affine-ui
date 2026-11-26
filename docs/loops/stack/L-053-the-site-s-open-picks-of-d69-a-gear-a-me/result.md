# L-053: result

Status: record.

Built in the main checkout on `main`, uncommitted. All seven of the site's open D69 picks were unbuilt at e129d8a. Each is now built, and each changed behaviour has a check line that was red on the old source first.

## Step 0: built or not, at e129d8a

Read from the code and from the live site (`npm run serve` on port 8097; screenshots `shots/before-*`).

| Pick | Then | Evidence |
|---|---|---|
| `settings-no-gear` | not built | `site/index.html`: `<ui-button id="site-bar-settings" …>Settings</ui-button>`; no gear in `site/site.js`'s icons |
| `bar-380-wrap` | not built | `site/site.css` `[data-fold]`: the nav took `order: 3; flex: 1 0 100%`, its list `flex-wrap: wrap`; `before-home-380-*`: two tab lines |
| `site-links-ink` | not built | `site/site.css`: `shell-app a:any-link… { color: inherit }` |
| `copy-button` | not built | `site/pages.mjs` `code()`: a text button "Copy"; `site/site.js` copied `pre.textContent`, the formatted text |
| `settings-table-spans` | not built | `SPANS.settings.folded` was `[3, 2, 2, 5]` |
| `folded-specimens` | not built | `kit/patterns/specimens/specimens.css`: folded, `4 * 100% / 12` |
| `group-heading-no-tab` | not built | `site/pages.mjs` `indexHtml`: the heading's link had `tabindex="-1"` |

No earlier layer had built any of them: no `result.md` under `docs/loops/stack/` names them.

## What changed

1. **The gear.** Settings is now `<ui-button variant="quiet" aria-label="Settings">` holding a `ui-icon`, one control tall. In `index.html` the icon has no name; `site.js` names it "gear" after it registers its icons.
   - The bar is parsed before the bundle runs, and the bundle defines `ui-icon` before `site.js` (`scripts/lib.mjs` puts it last). So a name written in the markup was fetched from the CDN, and the clean-load line failed in Chromium on the first full run, which was stopped there. The gear is Phosphor's, registered in `site/site.js` in all three weights, and its paths are the same as `demo/icons.js`'s, so that file was not touched. It draws at md, the regular weight.
2. **The menu button.** It is `block-nav-menu`, not `ui-menu`, because the tabs go somewhere. `kit/choices.ts` sends links that "go somewhere" to `a native <a href>`. `ui-menu`'s use is "a short list of actions or settings", and its manifest's role is a menu of actions. `block-nav-menu`'s manifest names "the site's bar" and allows a `ui-disclosure` item whose panel is a list of links.
   - `tabsHtml` writes the six tabs, then one more item: `li[data-site="menu"] > ui-disclosure`, whose summary is a native button "Menu" and whose panel holds the same six links, written from TABS a second time.
   - `site.css` draws one or the other by `[data-fold]`: the row's tabs where they fit, the menu item where they do not. The bar's look overrides (zero padding and radius, the quiet colour, the inset underline) now apply only unfolded, so the panel's links have the block's own look: a tint behind the current one, weight 600.
   - `site.js` still measures unfolded and sets `data-fold`. On unfolding it closes an open menu.
   - The block lifts the panel into the top layer under its button, so it is never clipped. At 320 and 380px the bar is one line: the wordmark, Menu, the gear and the version.
3. **Links in the accent.** A link in the content (`main#page`, the "Show everything" dialog), and the code inside it, is `--accent-11`. Links stay underlined. The bar's links keep their own colours. Specimens are untouched.
4. **Copy.** Copy is an icon button: `ui-button size="sm" aria-label="Copy"` with a `copy` icon (Phosphor, three weights, drawn at sm, bold). It carries the raw source in `data-source`, the text as the manifest or story holds it. `site.js` copies that and announces "Copied: " followed by the code's name, for example "Copied: Example, markup". "Copy failed" is unchanged. The sample's layout is unchanged: Copy is still inside the code box, in its top end corner.
5. **A wider Note.** The folded Settings table is now 2 + 2 + 2 + 6. That is the widest Note the folded rule allows (no column under two). `SPAN_TWIN` was changed with it.
6. **One specimen a row, folded.** `site.css`, under `@container sheet-part (width < 72em)`, sets `--pattern-specimens-figure-min: 100%` on a part's body. The pattern's own clamp then gives every figure the whole line. Beside the label nothing changes.
7. **Group headings in the Tab order.** The heading's link has no `tabindex`. Tab goes from the filter to the Components heading, then to the rows' one stop, and Down still moves row to row.
   - That broke a contract of the block: "Tab from the row reaches the preview's controls". The stage comes after the table, so a heading link after the row was now the next stop. Home's row-preview line went red in all three engines.
   - `block-index.js` now keeps the preview's controls next after their row, wherever the stage sits. With a preview open:
     - Tab from the row goes to its first control.
     - Shift+Tab from that control goes back to the row.
     - Tab from its last control goes to the table's next stop after the row, here the next group's heading, or with none on past the block as before.
     - Alt+Tab (WebKit's link Tab) is handled the same.
     Where no stop stands between, the order is the same as before: the moves are scripted now, and land where the browser's own did, so the block's tests pass unchanged.
   - `kit/blocks/index`'s manifest (the table part, the Groups note and the preview note) and `block-index.js`'s header now say the three moves, and that a heading link with no tabindex is a Tab stop of its own, and one with `tabindex="-1"` is reached by a pointer only. The block's code did not change.
   - `kit/patterns/story/story.manifest.ts`'s copy part now says Copy may copy the source the code was printed from.

`site/CLAUDE.md` was changed in place to match: the fold, Settings, the specimens, the sample's Copy, and the link colour.

## The lines, red first

`node scripts/check.mjs --only site` was run on the old source with the new lines; the log was kept in the session scratchpad only. Red were:

- **Static.** "site: each page's title, h1, summary, …" failed with "the Copy buttons copy ["(nothing)"], expected the raw sources …", "a Copy button is not an icon button named "Copy"" and "a group heading's link has a tabindex". "site: the bar is a navigation menu of the 6 tabs, with a menu button whose panel holds them, a gear named Settings and the version" failed with "no menu button …; Settings is … holding Settings". Its fixture line now also mutates the menu away and the gear into a word.
- **In all three engines:**
  - The bar walk: "/ at 320px: the bar has no menu button (li[data-site="menu"] > ui-disclosure …)".
  - The grid walk and the Width walk: "the settings table's "Note" says span 6 / folded 5". For the specimens, the grid walk run alone at 768px on the old source gave "the specimen "10px" (folded, the whole line) runs 5..257.65625, not column lines 1..13".
  - The text-roles walk: "/tokens/control in light at 820px: a link in a part … is oklch(0.1812 …), --accent-11 is oklch(0.4961 …)".
  - The new line "on Home a group heading's link is a Tab stop …": "Tab from the filter lands on a #/components/icon, not the Components group heading's link".
  - That line also holds the code inside a link (a row's name, a heading's) to accent 11. It was proven in the page: with `main#page a code { color: var(--color-ink) }` added, both read `oklch(0.1812 …)` against `oklch(0.4961 …)`. It sits there because none of the text-roles walk's three sheets has a link with code in it.
  - The Copy line: "Copy is not an icon button named "Copy" … the sample reads "(no data-source)" … the live region says "Copied" …, not "Copied: Example, markup"".
- **The preview's Tab order**, in all three engines, driven as the row-preview line drives it (focus the switch row, Tab, Shift+Tab, Tab, Tab), with `block-index.js` as at HEAD and the heading links in the Tab order:
  - Chromium and Firefox: `["#/patterns","#/components/switch","#/blocks"]`. Tab skipped the preview.
  - WebKit: `["ui-switch","#/components/switch","body"]`. Tab past the preview left the block.
  - With the fix all three give `["ui-switch","#/components/switch","#/patterns"]`.
  - The row-preview line now asserts the Shift+Tab and the Tab past.
- **The bar walk's later assertions**, which the old bar never reached because it stopped at "no menu button". Each was broken once in the page (a style or a write before the walk, at 380 or 1340px), and each said so:
  - The row tabs drawn while folded: "the tabs are not folded behind one menu button: 6 tabs drawn in the bar".
  - The menu drawn while unfolded: "the parts fit … and the tabs are not the bar's row".
  - The panel hidden: "a press on the menu button does not open its panel".
  - The panel moved 400px: "the open menu runs 476.9..591.3 …: not under its button inside the page".
  - The panel's list in a row: "the open menu's tabs are not one under another".
  - The old fold rule put back: "what the bar draws fits on one line (257px of 360px) and it takes two".
  - A word in Settings, or Settings two controls tall: "Settings is not an icon button with a gear, named Settings, one control tall".
  - The wordmark and the tabs in the accent: "the wordmark is oklch(0.4961 …), not the ink role" and "a bar tab is …, not the quiet role".

## Proof

- `npm run build` ran clean.
- **`npm run check` on the tree before the last edit** (the preview note of item 7 in `kit/blocks/index/index.manifest.ts`, text only):
  - Exit 0 and 7,121 passes: Chromium 2,243, Firefox 2,242, WebKit 2,242 (Chromium's one more is the GC line).
  - 0 FAIL and 0 skip.
  - One `stale` line, the site's: it changed, and is republished from a green tag.
- **Earlier runs.** An earlier full run failed in Chromium (stopped there) on the gear fetched from the CDN ("requested https://cdn.jsdelivr.net/…/regular/gear.svg"), fixed as item 1 says. A `--only site,block-index` run then failed on the text-roles line, "no element of the class "the code of a link in a part"": none of its three sheets holds a link with code in it, so that assertion moved to the Home line.
- **`npm run check` on the final tree, twice:**
  - Exit 1 both times, on one line: "FAIL  webkit: kit suite timed out: no test started for 20s" at "block-trigger panel: a modal dialog opened from inside leaves the panel open beneath". WebKit then ran nothing more.
  - The macOS screen was locked from 19:10:56 (`ioreg`: CGSSessionScreenIsLocked = Yes). The run above finished at 18:56, before the lock. STATE records WebKit's test mouse failing while the screen is locked.
  - The last edit changes no code, and this layer touches nothing `block-trigger` uses.
  - In those runs Chromium (2,243) and Firefox (2,242) passed in full, 0 FAIL. The static lines passed: 394, with one `stale` line, the site's, "set published: 40c2451e31e32b7d".
  - **WebKit was not proven on the final tree.**
- Screenshots in `shots/`, 48 taken (Home, a button sheet and Tokens at 380 and 1280px in light and dark in Chromium; Home in Firefox and WebKit; 768px in Chromium; the open menu at 380px; Home at 22px text at 320 and 380px). Read:
  - Chromium: Home at 380 light, the open menu at 380 light, the button sheet's specimens at 768 light, its Settings table at 768 light and dark, Tokens at 1280 light and dark.
  - Firefox: Home at 380 dark, the open menu at 380 light.
  - WebKit: Home at 380 and 1280 light, the open menu at 380 dark.
  - At 22px text: Home at 380 and the open menu at 320.
  - The other 34 were not read.
- What they show:
  - At 380px the bar is one line (Affine, a caret and "Menu", the gear, the version), and the open menu lists the six tabs under its button, alike in the three engines.
  - At 768px and up the six tabs stand in the row as before, with the gear in place of the word.
  - Content links are accent 11 and underlined: teal-blue in light, light blue in dark.
  - At 768px each specimen has a line of its own, and the Note column is the widest.
  - At 22px text the folded bar takes two lines at 320 and 380px. The wordmark and Menu are on the first. The gear and the version wrap to a second, at the end. The bar walk allows that, since the three do not fit side by side. At 320px the open menu covers the version's line.

- **Picking a tab from the menu**, at 380px in all three engines, by a click on Patterns and by Enter, Down three times, Enter (Blocks):
  - The hash moved, `aria-current` was on the tab in both lists, the panel closed, and focus was on the h1.
  - Picking the page already shown (Enter on Patterns while on Patterns) closes the panel and leaves focus on the body: there is no navigation to focus the h1, and the focused link is hidden.
- **More shots read**: the button sheet at 1280 dark, Tokens at 380 light, and the Components index at 1280 light with a row focused (`after-components-row-focused-*`). On the tint fill the focused row's name is accent 11 on accent 5.

## Picks, not confirmed

- **The link colour is `--accent-11`.** No kit pattern colours a link and no colour role exists for link text. `--color-accent` is step 9, a fill, which STATE records at Lc 19 on paper in light. Step 11 is what the demo's links read, which the user kept as built (`demo-links-accent`). It is an alias, read by the site and never by the kit.
- The index's row names and the Read by readers are links, so they turn accent as well, with the code inside them.
- The menu button's word is "Menu", with the disclosure's caret, in the quiet role. It sits after the wordmark, not at the end, so the version stays last.
- **The block's Tab handling** is new kit behaviour, built so that the brief's item 7 keeps the preview's Tab contract. With a preview open, the block now moves focus by script on Tab and Shift+Tab, and on Alt+Tab too.
  - In WebKit a plain Tab past the preview now lands on the next heading's link, which plain Tab otherwise skips there.
  - Only the site's row-preview line holds it; no test in `kit/test/block-index.test.js` does, since that file is outside the scope.
- A focused or open row's name is accent 11 on the tint (accent 5), a pair the colour manifest does not list.
- The panel's links use the block's own look (the current one on the tint), not the bar's underline.
- Copy keeps the default variant (a ground and an edge) so it reads over the code, not the quiet variant the button manifest gives an icon-only tool. It is small (`size="sm"`), and its name is the bare "Copy" the brief asked for, so on a page with many samples every Copy has the same name. What it copies is said only after a press.
- The folded Settings spans are 2 + 2 + 2 + 6. A long attribute name may break inside its two columns, as the Properties table already does (Known gaps).
- One specimen a row is the site's setting, through the pattern's public `--pattern-specimens-figure-min`, not a change to the pattern. The pattern's folded rule (4 + 4 + 4) is held by `kit/test/pattern-sheet.test.js`, which is outside this layer's scope. A page other than the site still gets three a row.

## Now false in docs/STATE.md

- "The bar (L-010, D43): … Settings; the version; … one line where they fit, else the tabs on whole lines of their own." Folded, the tabs are now behind a menu button, and Settings is a gear.
- "`check`, …: … the bar at 320, 380, 850 and 1340px". It now also reads the menu, its panel and the gear.
- The site after the layers: "at 320 and 400px the tab lines sit a full row below the first line, and at 320px "Stories" is alone on a third line (L-010)" is gone. "the folded Settings table's Note column is narrow (settled, D69)" is now 6 of 12.
- The index block's sentence that a heading's link takes `tabindex="-1"`: on the site it no longer does.

## Not done

- Nothing the brief asked for is left undone.
- Not looked at: the menu under rtl, touch, and a real screen reader. `check`'s bar walk runs at 14px text only. At 22px only its sideways-scroll and Settings lines run; the bar walk at 22px was run by hand here (passes, two lines).
- Out of scope and now behind: `scripts/CLAUDE.md`'s site paragraph says "one line where it fits, six tabs drawn". `kit/patterns/specimens`' own sheet and `kit/test/pattern-sheet.test.js` still hold three a row folded, which stays true of the pattern.
- `/stories/matrix` is now 60 specimens one a row wherever its parts fold.
