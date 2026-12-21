# L-034: the small settled answers (D49, D53, D62, D63)

Status: record.

Built by a builder in the main checkout, uncommitted. Four parts.

## A. Role pairing in place of measured contrast (D62)

- `scripts/contrast.mjs` is deleted: nothing else used it once the check, `site/pages.mjs` and `scripts/site-check.mjs` stopped. No APCA, WCAG, threshold or `known` line is left in `check`.
- **The colour manifest** (`tokens/color/color.manifest.ts`): every `known` is gone (no `Q3` and no `D26` acceptance left there); "on-accent on track" leaves `contrast`, on-accent's `on` and `pairs`, and track's `pairs`. Two pairs join the list so that each role's `on` and the list say the same: **ink on track** (kind text: the avatar's initials; ink's `on` already listed track) and **muted on tint** (kind text: muted's `on` already listed tint; a menu item's muted chevron on its active tint). The list has 25 pairs. The rule on contrast is rewritten (below); the "meets Lc …" clauses are gone from the rules and the guidance.
- **A schema rule** (`colourPairProblems`, `scripts/token-schema.mjs`): each ground a role's `on` lists is the ground of a pair of that role. Fixture: "an on ground with no pair". Red first: the rule disabled, the fixture line FAILed ("an on ground with no pair: nothing").
- **The role-pairing rule** (`rolePairProblems`, `scripts/token-schema.mjs`; the line and its fixtures sit at the end of the tokens section of `scripts/check.mjs`). Over `readItems()` (every component, pattern, block and shell, a private component's sheets with its owner's), parsed by check's own `cssRules` after comments are stripped and CSS escapes decoded. A name resolves through every declaration of it in the item's sheets, else through its fallback; a role ends the chain; `var()` is read in any case and spacing, and only at the top of a value (a fallback is read only when its name is not declared). One declaration block is judged when it sets a ground (`background`, `background-color`) from a role and a text or mark colour (`color`, `fill`, `stroke`, `caret-color`, `text-decoration-color`, `-webkit-text-fill-color`) from a role: each colour on each ground must be a pair of `contrast`. On this tree: 35 blocks of 28 items judged, none outside the list.
  - Eight fixtures, on the real stylesheets and the real list: the primary button's label in ink through its private name; the same upper case and spaced; the same through a CSS escape; a block setting muted on the accent directly with its properties in capitals; a state that redeclares a private ground (the base rule's ink then sits on the accent); a pair dropped from the list; the wrong colour only in a comment (must add nothing); no stylesheet (must judge none). The line fails when no block is judged.
  - Red first: `button.css`'s primary label pointed at `--color-ink`: the real line FAILed with "ui-button { ui-button[variant="primary"] }: --color-ink (color) on --color-accent …"; restored. The parser's `var(` made case-sensitive: the fixture line FAILed on "the same in upper case and spaced"; restored.
- **What it cannot see** (each an instance on this tree):
  - A ground set by another block or an ancestor, which is where most text sits: `ui-field`'s muted help, `table.index`'s faint count on a hovered row's tint, pagination's hover track under its ink, the sheet's quiet labels.
  - Borders, outlines and shadows. Left out because four would fail with no pair to name: the badge's line on track and accent on tint, the current page's edge on track in pagination, and a checked mark's accent border on its accent ground. The focus ring is an outline, so no ring is judged.
  - A role drawn as a `background` that is itself a mark: the radio's on-accent dot, a separator's line, the splitter's handle, a slider's accent fill and thumb on its track.
  - Accent or edge used as `color` with no ground in the block: the table's sort caret, the status dot, the breadcrumb's separator.
  - Two blocks that combine on one element: a pressed primary button (tint from the pressed rule, on-accent from the primary rule) is not judged.
  - Media blocks: a block inside `@media` is judged on its own, like any other. A read in a script or an inline style, and every page stylesheet (demo, site, jig), are not read.
  - A private name declared only in another item's stylesheet resolves through its fallback, not that item's value; a literal or `transparent` ground is no role, so a block over one is not judged.
  - A parser that silently loses blocks: the line fails only when it judges none at all (35 judged today).
- **The story "Colour by role"**: the part Contrast is now **Pairs**, a table of the 25 pairs (Pair, Drawn as) with the swatches as before and no figure; columns 4 + 6 beside, 6 + 6 folded. `site-check.mjs` derives the rows a second time with its own words. At 320 and 400px the table is 480px wide and scrolls inside its box; the page does not scroll sideways and no cell is cut (measured in Chromium).
- `scripts/CLAUDE.md` (lines 5, 30, 31, replaced in place: it stays at 60), `tokens/CLAUDE.md`, `site/CLAUDE.md` and the comment in `scripts/board.mjs` say what is built.

### Every new sentence on the colour story (drafts; they stand unless the user objects, D53)

1. "Each pair of the manifest's `contrast` list: a role and the ground it may be drawn on. The four text roles are each drawn on paper and on bench. The focus ring is a whole outline value that no swatch draws, so its rows show the ground alone."
2. "No pair carries a figure. A page may set other colours under the roles, so a measure of these would hold only for this page. What holds everywhere is the pairing: `npm run check` fails on a kit stylesheet that sets a ground and a text colour in one rule when the list does not pair them."
3. The part's label "Pairs"; the column heads "Pair" and "Drawn as".
4. The words for each kind in "Drawn as": "Body text" (body), "Other text" (text), "Minor text" (large), "A line, a rail or a fill" (border), "The focus ring" (focus).
5. In the Roles part, "A ground carries the text measured on it" became "A ground carries the first text paired with it".

### New or changed sentences in the colour manifest (drafts)

- Rule on the four text roles: the clauses "(meets body text, 75)", "meets 60 for other text …" and "meets only the large-text 45" are gone; the rest stands.
- The last rule, before: "Contrast is checked by `npm run check` with APCA's Lc … the check fails when it no longer measures under, so the list cannot rot". After: "`contrast` lists the pairs the kit allows: a role drawn on a ground role, and what it is drawn as. `npm run check` measures no contrast, since a page may swap the colours under the roles (D62); it holds each role's `on` to the grounds of its pairs, and every kit stylesheet to the list wherever one declaration block sets both a ground and a text or mark colour from a role".
- Ink, use: "… on paper, bench or tint; it meets the threshold for body text (Lc 75) on paper and bench." → "Every text that must be read, on paper, bench or tint, and an avatar's initials on track." Its avoid: "secondary text (help, a subtitle, a kicker)" → "(help, a subtitle)": the kicker is quiet (type manifest), not muted.
- Muted, use: "Help text, a subtitle, a kicker, a table's secondary column. It meets the threshold for other text (Lc 60), not for body text (Lc 75)." → "Help text, a subtitle, a table's secondary column, a placeholder, a menu item's chevron." Avoid's why "muted is under Lc 75" → "running text is read longest, so it takes the strongest role".
- Quiet, use: the Lc 60 sentence is gone. Avoid's why "quiet is under the body threshold" → "quiet is a step lighter than muted".
- Faint, use: "It meets only the large-text threshold (Lc 45)." is gone. Avoid's why "faint is under the threshold for text" → "faint is the lightest text role, kept for what only orders a page".
- Accent, avoid "text", why: "the accent is measured as a border, not as text" → "the list pairs the accent as a fill, a mark or a border, never as text".

## B. The join's limit (D49)

`kit/components/join/join.manifest.ts`, `use` (which reaches the catalog and the site's Use part; `behaviour` does not reach the catalog and already said it since L-027): "Controls that act as one: an input and the button that sends it." → the same, then "The row's sides follow the direction written in the markup, a dir attribute on the join or an ancestor; a direction set only by a style, or a vertical writing mode, is not supported." No behaviour changed; regenerated by `npm run build`.

## C. The sixteen sentences (D53), before and after

The four disagreements with the tree (the pages are the evidence):

1. **Heading, use.** Before: "Headings of a page to read (a guide, an article), under its Display." After: "The name of a page that has no Display, under its kicker (the demo's `<h1 class="ty t-heading">`), or a section of a page to read (a guide, an article) under its Display." Its `what` follows: "A page's own heading where it has no Display, or a section's heading on a prose page."
2. **Sub-heading, use.** Before: "The second level of headings on a page to read." After: "A section under a page's Heading or Display, on a page to read or a page of examples (the demo's sections are `<h2 class="ty t-subheading">`)." Its `what` drops "on a prose page".
3. **The kicker, its elements and its avoid.** Elements before: span, p; after: span, p, h2 (every part label of a sheet is `h2.ty.t-label.t-kicker`). Avoid before: not "the only heading of a section" (title instead), "a kicker sits beside a name; it is never a heading by itself". After: not "the heading of a card or a dialog" (title instead), and not "a section's heading on a page to read" (sub-heading instead), "a kicker heads a part only on a reference sheet, where the label names the part". Its use adds: "On a reference sheet it is also each part's heading (`<h2 class="ty t-label t-kicker">`), the part's label."
4. **`--leading`, use.** Before: "A role's line height is its size plus this (`.ty` sets it). Add it to a size when text is set without a role class and has no line token of its own." After: "Read by `.ty`, which makes a role's line height its size plus this, and by the three line tokens; no component or pattern reads it."

The twelve with no "when not to", each given one (before: none):

5. **`--color-bad`.** Not for text that only needs weight or emphasis, with nothing wrong: use ink, "bad tells a person something failed or must be fixed".
6. **`--focus-ring`.** Not for marking a selected or pressed item: use tint, "the ring says where focus is, not what is chosen".
7. **`--font-body`.** Not for setting the face of Display, Heading or Sub-heading: `--font-display`, "`fonts.css` gives those three their face through it; leave theirs unset".
8. **`--leading`.** Not for the line height of text a component sets without a role class: use `--line-body` (or label, title), "a line token is its size plus this leading already".
9. **`--text-heading`.** Not for the heading of a card or a dialog: `--text-title`.
10. **`--text-subheading`.** Not for a part's label on a reference sheet: `--text-label`, "a sheet uses three sizes, label, body and Display".
11. **`--text-title`.** Not for a heading between sections of a page to read: `--text-subheading`.
12. **`--text-body`.** Not for a label, help text or text inside a nested control: `--text-label`.
13. **The `--text-*-sm` set.** Not for a component's or a pattern's own text: `--text-label`, "no kit stylesheet reads the sm or lg scale: a part reads the md sizes".
14. **The `--text-*-lg` set.** Not for a component's or a pattern's own text: `--text-body`, "no kit stylesheet reads the sm or lg scale; a larger part is a scope with a larger font size".
15. **`--line-label` to `--line-title`.** Not for text that carries a role class: `--leading`, "`.ty` already sets its line height, its size plus the leading".
16. **The subtitle modifier.** Not for a paragraph or running text: body, "a subtitle is one muted line beside a name".

## D. Screenshots beside their records (D63)

The folder is `shots/` inside a lane's or a layer's folder, `docs/loops/**/shots/` in `.gitignore` (proved by `git check-ignore -v` on a lane path and on this layer's). Said in `.claude/agents/builder.md` (one line: the brief's SHOTS, in the main checkout, the one place outside the worktree a builder may write), `.claude/agents/reviewer.md` (one line; its tools are unchanged, Read, Grep, Glob, Bash), `.claude/skills/build-loop/briefs.md` (its opening line: every brief to a builder or reviewer gives SHOTS; no line added, it stays at 57) and `docs/loops/README.md` (the folder list and the stack line). The named-file check reads a bare `shots/` in backticks as a missing path, so the files write "the shots folder" and the backticked form only with its placeholder (`docs/loops/<slug>/shots/`).

## Picks, not confirmed

- The field keeps its name `contrast` and the type `ContrastPair` its `kind`, now "what the foreground is drawn as", with no threshold: renaming them would move `tokens/manifest.ts` lines the vocabulary cites, outside this scope.
- The pairing rule judges text and mark colours only, not borders, so it needs no exception list; one declaration block at a time.
- Two pairs added, ink on track and muted on tint, from the `on` lists that already named them; the schema now holds `on` and the list equal.
- The story's part named "Pairs"; the kind words of "Drawn as".
- The join's limit written in `use`, not `behaviour` or an `avoid`.
- Every sentence of part C and of the colour manifest listed above; muted's use now names a placeholder and a menu item's chevron, read from the stylesheets.
- Two `instead`s point at each other: `--leading` says use `--line-body` in a component, and the line tokens say use `--leading` (through `.ty`) for text with a role class; `--font-body` says leave the heading faces to `--font-display`, whose own avoid says read `--font-body` in a component or page. Each pair reads as two sides of one rule; the user may want one sentence instead.
- The screenshot folder's name and place (the main checkout, so a worktree's removal does not take them); a builder may write there though it is outside its worktree (`builder.md` step 3 and the brief templates' DIRECTORY say so).

## Found, not changed (outside the scope)

- **Q3 can leave the register.** Nothing in this scope names it now. Still naming Q3 or the measured thresholds: `docs/STATE.md` lines 22 ("Contrast.", the measurement), 69 (Q3 itself), 218; `docs/decisions.md` line 34 (D26) and 52 (D44); `docs/lineage.md` lines 30 and 35 (`scripts/contrast.mjs`, the thresholds); `docs/loops/records/probe.sh` line 64 (a fixture's text, no reference to the register); root `CLAUDE.md` line 38 ("with the site's lines and contrast"); `tokens/manifest.ts` lines 28 to 37 (`ContrastPair`: "measured by `npm run check` (scripts/contrast.mjs)", the APCA thresholds, the `known` field, now unused) and lines 88 to 89 (`on`: "a ground listed and not measured is a gap"), 182 ("the pairs `npm run check` measures"); `docs/vocabulary.json`'s `contrast-kind` ("The threshold a measured pair … must reach"); `kit/patterns/index/index.manifest.ts:65` and `kit/patterns/tag/tag.manifest.ts:34`, which give measured Lc figures as reasons.
- Whether `check` stays green once Q3 is deleted: every registered document that names Q3 is listed above (`docs/STATE.md`, `docs/decisions.md`, `docs/lineage.md`); in this scope none does.
- The colour manifest keeps two measured reasons for an input: on-accent's note "(APCA)" and the rule that it is "the one with the higher Lc": they say why white was picked, not what the check holds.
- Sentences in `docs/STATE.md` this layer makes false, not only stale: "Works", the **Contrast** item (line 22: the 24 pairs measured, thresholds, `known`); **Q3** (line 69); **Q20** item (6), on "on-accent on track" (the pair is gone); Known gaps, "no line requires every `on` ground to have a measured pair (ink on track, muted on tint are not)" (line 162: both are pairs now and a line requires it); the avatar's "ink on track … a pair the colour manifest lacks" (Displays, line 152, and Q15) and "muted on tint" (line 173), now pairs; "Colour contrast" under Not verified ("Machine-checked for the pairs the colour manifest lists"); the known gap "a part's label is a kicker alone on an `h2`, against the type manifest's guidance" (now the guidance); the type-roles Known gap on Q19's sixteen (settled here). `docs/decisions.md` D26 (line 34), D34 (42), D37 (45), D44 (52) carry measured Lc figures as history; `docs/lineage.md` lines 30 and 35; `docs/vocabulary.json` line 815.
- The kicker's `what` still says "muted, widely spaced capitals" while its class sets quiet; not changed here (found after the full check had started).
- Between my first and last static runs the demo's and the Runs board's `stale` lines went away with no action of mine: another session may be writing in this checkout.
- The sheet pattern and the site still put a kicker's label 15px above its body (a known gap, unchanged).

## Not verified

- No lane builder or reviewer has yet written to a shots folder outside its worktree; the harness's rules for that path are untried.

- Screenshots, in Chromium only, of the story at 400px light and 1280px light and dark: `shots/colour-by-role-*.png` in this folder. Seen: the Pairs table, the swatches drawn by their own tokens on their grounds, the ring's rows as the ground alone, "Minor text" in view at 400px (an earlier wording, "Text that only orders a page", ran past the visible part of the table, which scrolls in its box at 400px, and was shortened). Not looked at in Firefox or WebKit.
- The new sentences on screen beyond the colour story.

## Check

`npm run build`, then `npm run check`: exit 0, "all checks passed", 6,730 passes (Chromium 2,123, Firefox 2,122, WebKit 2,122), no FAIL, no skip; one `stale`, the site (`de93ecdbaed1ed30`). After the full run, the entry-file wording (builder step 3, the brief templates' DIRECTORY, the README's stack line) and this record changed; `node scripts/check.mjs --static` after them: exit 0, 362 passes, the same `stale`. The site's second derivation was seen to bite: one `DRAWN_AS` word changed in `site/pages.mjs` alone made "site: each page's tables equal their manifests" FAIL on the two faint rows; restored and rebuilt.
