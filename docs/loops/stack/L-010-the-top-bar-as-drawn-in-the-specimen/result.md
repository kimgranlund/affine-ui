# L-010 result: the top bar as drawn in the specimen

Status: record.

The user's words: "the nav/header looks like shit" (at 850px two lines with room for one, the version beside the wordmark, the wordmark underlined, short hairlines boxing the tabs, "Home" indented off the left edge, the current tab's underline floating; at about 255px the tab row cut off with no sign it scrolls). Of the head: "why repeat the same content so many times for no reason?"

## The user's decisions (2026-11-23)

- Sheet numbers: "Remove it everywhere".
- The bar: "No hairlines, no Home".
- The floating button: "Move into the bar".

## What was removed

- The sheet number: from `head()`, every index's Sheet column (its span went to the text column: index beside 3 + 6 + 1 of ten, folded 3 + 7 + 2 of twelve; lite and stories 3 + 7, folded 3 + 9), `page()` titles (now "ui-button · Affine UI"), `LETTERS` in `site/copy.mjs` and `sheetNumber`, `KIND_WORDS`, the check's twin of each.
- The kicker ("AFFINE UI 0.32.0", "COMPONENT · ACTION, …") from every head. The version is in the bar only. `HEADS`, `expected()` and the row-link reader were changed with it.
- The tab "Home", the hairlines between tabs (`li + li`), the text underline, the tab scroller and the script that centred the current tab, the compact two-line rule keyed to the sheet's 72em fold.
- `block-trigger` from `site/index.html`, `site.js` (its icon, `data-rest`) and `site.css` (the foot and head room); `restWalk` and its line, the keyboard-move and panel-side lines. The block stays in the kit.
- Home's Rule part: the lede (the Control group's summary), the "ui-button at 10, 14, 22px text…" sentence and the calc code sample. Kept: the three specimens whose captions now carry the height ("14px text, 30px control") and one formula line, "H = 4F − 26".
- Layer pages' counts ("The 45 components of the kit."): the summary is the `LAYERS` sentence; the count is beside the index's label.

## What the bar and the head hold now

- Bar: wordmark "Affine" (the link home, title weight, no underline), tabs Components, Recipes, Blocks, Tokens, Stories (quiet; the current one ink, 600, with a 2-border ink inset underline whose bottom is the bar's rule), at the far end "Settings" (quiet `ui-button`) then the version in the faint mono role, last. The rule is the line role. A gap of one slot between items, tabs with no padding. Still a `nav` named "Site", one tab stop per link.
- One line at 850 and 1340px (measured: the natural widths and gaps fit). At 400 and 320px the tabs take a line of their own, as a whole; at 320 and 380px the five do not fit one line, so they wrap onto whole lines from the left edge (Stories on a second line); nothing scrolls and every tab is inside the viewport.
- The wordmark's first letter, the head's first letter and the first part's label share the page's left text edge at 320, 380, 850 and 1340px; the version's last character is on the right one (checked within 1/16px).
- Head: the name (h1, Display) and one sentence, in a wrapper (`div.site-head`, with `scope tier-brand` on Home) that holds neither a label nor a body. Home: the name and the lede. A layer page: its `LAYERS` sentence. An entry: its manifest summary.
- Settings opens a `ui-popover` (`popover="auto"`) under it with Theme, Text size, Show grid, Show everything and Tune; Escape closes it and focus returns to Settings; the two dialogs close it first and put focus on Settings so their close hands it back there. Storage is unchanged.

## Picks (the user has not confirmed)

- **The wordmark carries `aria-current="page"` on Home**, so a reader there is told where they are, since no tab is current. The sighted bar shows no mark for it (the wordmark is title weight everywhere).
- **The fold is measured in `site.js`, not decided by `flex-wrap`.** The brief's mechanism (flex-wrap on the bar, the tab list dropping as a whole) does not give the behaviour: with the DOM order wordmark, tabs, end group, a wrap drops the last item, which is Settings and the version, and an `order` that puts the tabs last puts them last on one line too. So `site.js` measures the natural widths of the wordmark, the tabs and the end group plus two gaps against the bar's own content width (on a resize, a font load, a change of text size) and sets `data-fold`; the CSS does the rest. The check asserts it content-true: one line exactly where the natural widths fit.
- **The head's words start on the sheet's left text edge (all twelve columns), not beside the bodies.** The head has no label, so its wrapper is the sheet recipe's label-less head, which the recipe pads by the inset. Reading "first body text" of the check as the first part's label (the first text under the head), since a body begins on column 3 at 1340px and cannot share the bar's edge.
- **Settings' popover has its right edge on Settings' right edge** (`position-area: bottom span-left` in `site.css`), which is one version-width and a gap short of the bar's right edge. A second anchor was not built. The popover's width is 10 control heights, capped by the popover's own viewport limit.
- **Layer sentence for Stories:** `LAYERS` had no `stories` entry; added "Short arguments with live specimens." (the clause the page's old summary held).
- **A folded bar's tab rows are one control tall** (`--control-height`) where the unfolded are the bar's row, so three wrapped lines at 320px are not 150px.
- **The version is held out of every page but the bar** by a check that scans paragraphs, list items, headings and code outside tables; Home's News table lists versions as rows and is named as the exception.
- **A tab's current weight (600) changes its width** against the others at 400, so the fold can differ by a route near the threshold.
- `NOT_LIVE.trigger`'s reason was made true again (the trigger is no longer on the site; its sheet shows the example as code because a live one would float over the page).
- The `id` of the Settings button is `site-bar-settings`: `site-settings` is the id of every sheet's Settings table part.

## Red proofs

Before any page change, with the new lines added and the old page: the static line failed on every one of 193 pages, for example `/: the head holds a paragraph besides the summary ("SHEET H-00")` and `/: the version 0.32.0 is printed outside the bar: "Affine UI 0.32.0"`; the fixtures could not find their faults. The browser line failed at 320px: `the bar holds 6 tabs, not five`, `the tab "Tokens" is at 309.8..375.5 in a viewport of 320px`, `something scrolls sideways: the bar 310/310, the tabs 432/300`, `the tab list is a scroller`, `the version's last character is at 108.9, the bar's right text edge at 310`, `the current tab is underlined by a text decoration`. After the build: green static; the first full browser run failed in WebKit on `ResizeObserver loop completed with undelivered notifications` (the fold changed what it observed in the callback), fixed by measuring in the next frame.

New lines: `barWalk` (one line where the parts fit and two where they do not; all five tabs inside the viewport; no scroller; one left edge for wordmark, head and first part; the version's last character on the right edge; the current tab's weight, its inset shadow, no text decoration, and its bottom on the rule's top on the last line; no hairlines between the tabs; `aria-current` for each route, shells under Blocks; the nav named "Site"), run at 320, 380, 850 and 1340px on Home, Components, a component and the App Shell; fixtures for a kicker, a sheet number and a version printed outside the bar; wiring lines for Settings by click and Enter with Escape, the popover's place at 320, 380 and 1340px and its controls at 320 and 380px.

## What I saw

Screenshots in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-010-shots/` (Home, Components, ui-button at 320, 400, 850 and 1340px, light and dark; Settings open at 400 and 1340px). At 850 and 1340px the bar is one line, the wordmark's letter, the h1 and the part labels on one edge, Settings and the version at the right with the version flush to the rule's end, the current tab underlined on the rule, no hairline, nothing repeated in the head. At 400 and 320px the wordmark, Settings and the version are on line 1 and the tabs on their own line below, from the left edge; at 320px "Stories" is alone on a third line, whole. The open popover is under Settings, inside the viewport at 400 and 1340px.
Still wrong or plain: at 320 and 400px the tab lines sit apart from line 1 by a full row (the row height), which reads loose; Settings' popover at 400px covers the tab row beneath it; at 1340px its right edge is not the bar's. The wordmark sits at the title weight of the page but the current tab (600) is lighter than it, by design.

## Found

- The kinds of a component ("Action, Form control, Control") are gone from its page; if worth keeping they are a row of the sheet's own data (not built here).
- `sheet.css` (out of scope) gives a label-less head no measure; `site.css` caps `.site-head > p` at the shell measure. The recipe should own that. The head's wrapper is `div.site-head`, not the recipe's `[data-part=body]`, because the body's negative margin and padding would put the text two insets in.
- `kit/recipes/index/index.css` still styles `data-sheet` and `kit/recipes/sheet/sheet.css` the kicker's colour; nothing writes them now.
- `.ty` is set unlayered in `tokens/tokens.geometry.css`, so no layered `display` on an element with a `ty` class applies (the wordmark).
- `docs/STATE.md` still mentions the trigger in the site's wiring, Zoom, and sheet numbers; the orchestrator writes it.
- The kit's `block-trigger` has no page that uses it now except its own test and sheet.
- A published frame's host style was exercised by the settings line only for the theme, not the popover.

## Not done

- Not run: the full `npm run check` (not asked). Not looked at in a real Firefox or Safari.
- No gear icon; the word "Settings" is the item.
- No STATE.md edit (the orchestrator folds it).
