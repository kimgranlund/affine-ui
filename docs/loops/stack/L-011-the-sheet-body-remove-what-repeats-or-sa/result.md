# L-011 result: the sheet body, remove what repeats or says nothing

Status: record.

The user's words: "why repeat the same content so many times for no reason?" The rule of the layer: a fact appears once on a screen, and nothing is printed that tells the reader nothing.

## Counts, before and after (the 45 component sheets)

| | before | after |
|---|---|---|
| lone dashes in cells | 428 | 0 |
| counts beside a label (`code[data-count]`) | 250 (80 of them "1") | 0 |
| a sentence printed in two parts of one sheet | 3 | 0 (the 3 below were removed) |
| Role column in Settings | every settings table | none |
| Accessibility parts | a two-column table of long cells, plus Keys | 45: two lines of prose, then a Key / Does table on 25 sheets, else a list |
| Rules parts | every manifest with rules | none on a component (every rule has a counter-example); tokens and blocks keep theirs, as lists |

Removed by item 10 (only three, across all 93 pages; the rest of the repeats the review counted are inside one part, as the brief defines it):
- `/components/button`, Parts: "An icon and no text makes an icon button: give it aria-label." (now in Do and do not, which comes first; the Rules part and the Do-not both used to carry it).
- `/components/select`, Behaviour: "Writing it fires no event." (printed in Settings first).
- `/components/option`, Use: "One choice in the list of a ui-select or in a ui-listbox." (the head's summary has it); the Use part is then empty and is not drawn.

## What was built, per item

1. Counts only on a layer page's index. Home's index label lost its count too (its groups carry theirs); the News part and every table part lost theirs.
2. An empty cell is `<td></td>`. `table()`, `cell`, `codeCell`, the index status cell, and in the check `keep`, `indexTable`, the colspan filler of `tablesIn` and `walk`, the swapped-cell fixture. The `faint` role stays in the tokens and in the index recipe (`data-empty`), drawn by nothing; the text-role line no longer looks for an empty cell or a count.
3. Settings has no Role column (`COLUMNS`, `SPANS` beside 2 + 1 + 1 + 6, folded 3 + 2 + 2 + 5, `SPAN_TWIN`, `HEADS`). An enum's values are one `span[data-part=text][data-value]` a line in the Note cell, the value in code, its note after it. `required` was in the Role cell: it is now "Required." first in the Note (7 props).
4. Specimens and Markup are one part, "Specimens": the three specimens, then the first example's markup. Copy is in a `div[data-part=sample]` with its `pre`: absolutely placed in the code's top end corner, and the code keeps a float of `--recipe-story-copy-size` (a control) free at its first line so text never runs under it. A sample is at most one measure wide, so the corner is near the code, not at the far end of the sheet.
5. Do and do not: one sentence above each pair (title, the rule's sentence, the rule id in code), then `div[data-part=pair]` of two `div[data-part=side]` each with one label ("Do not", "Do") and its sample. The sides are 5 + 5 of ten (6 + 6 folded) while a half is at least a sidebar (`--recipe-story-side-min`), else stacked, by a clamp. No rule between a label and its code.
6. Rules: a rule some counter-example breaks is not listed; the others (and a token group's or block's) are a list: the sentence, then its id in code. No Id / Text headings.
7. Accessibility: `Role: …` and `Name: …` as two paragraphs, then the Key / Does table where a keymap names keys, else the key sentences as a list. Keys come from each row's own `keys` only (never `before`), written as the prose writes them (`ArrowDown` → Down, `PageUp` → Page Up, `Control` → Ctrl, a typed letter → "a letter", in a chord "letter"); an unknown name throws. ui-select's first row no longer lists "c", ui-menubar's no "v". The check derives the keys with its own replacements (`said`).
8. Parts: "Its children" is plain text; a part with `by: element` has a blank Accepts cell (so the column drops where every part is made by the element).
9. A default cell (`td[data-tokens]`) is words in `span[data-token]` boxes (inline-block, `nowrap`) joined by real spaces: it breaks only after a space, and a token wider than the cell scrolls in the cell (`code` is a block with `overflow-x: auto`). Applies to the Default column of settings, properties and constants. An empty Note is blank.
10. `once()` in `pages.mjs` (twin: `printOnce` in the check): a sentence of four words or more is printed in the part that comes first; a later part loses it; a part never loses a sentence to itself. Order: head, Use, Do and do not, Settings, Events, Accessibility, Parts, States, Properties, Rules, Behaviour. The model is deduped before `table()`, so column dropping and the twin agree. Removed rows: a rule left with no sentence is dropped.
11. `lowerFirst`: "Not when a few options…", "Not when activating it takes…"; a name in code (`ui-`, a backtick) and an acronym (two capitals) keep theirs.

Recipes changed with their manifests and tests: `story` (sample, pair, side parts; properties `--recipe-story-copy-size`, `--recipe-story-side-min`, `--recipe-story-pair-inset`; an example "A sample and a pair" so the reach lines move them; tests for the sample's corner and the pair's switch), `sheet` (the pair spans the body box to box), `index` (`td[data-tokens]`; a test).

## The check, red first

Before any page change, with the new static lines on the old site: 359 labels carrying a count (`/components/checkbox: the label "States 4" carries a count: only a layer page's index does …`), 60 pages with `a cell prints a lone dash`, 15 `the Key column holds the single character "c"` (ui-select, ui-menubar and others), 3 `the sentence "…" is printed in site-parts and again in site-…` (one `head` and `site-use`, one `site-settings`). The Copy line's two-dimensional box: its first run, after the sample was built but before the sample's code lost the UA's `pre` margin, failed in all three engines with `Copy 812..854 x 488..508 is not inside its code 238..854 x 499..620`. I did not run that line on the old site (it had no sample to measure); on the old markup Copy sat under its code, outside the box vertically, and a horizontal-only test would already have held, which is why the line is two-dimensional. The index test of item 9 failed first on `a token wider than the cell scrolls inside it: expected [true,"auto"], got [false,"auto"]` (a hyphen is a line-break opportunity, so a token broke inside its name until `white-space: nowrap`).

New lines (static, per page, with a fixture each in `cases`): no cell is a lone dash; no label outside a layer page's index carries a count; no sentence of four words or more is printed in two parts; no Key cell holds a single character; no Rules part for a rule a counter-example shows. Held to the manifests by the second derivation: the Do and do not ledes and labels, the Accessibility lines and list, the Rules list, the Keys and every table. Browser: the grid walk teaches the pair (halves on column lines, 5 + 5 or 6 + 6, stacked below the least) and a pair's text starts at its half's line; the Copy line asserts Copy's box inside its code's box, nearer the top end corner, at 1340, 400 and 850px.

Checks run: `npm run build`; `npm run check:static` exit 0, 383 passes, no FAIL, no skip; `node scripts/check.mjs --only site,recipe-sheet,recipe-index,recipe-specimens,recipe-story`: 777 passes, 0 FAIL, 0 skip in Chromium, Firefox and WebKit. The full `npm run check` was not run (not asked).

## What I saw

Screenshots in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-011-shots/` (ui-button at 400, 850 and 1340px dark, 1340 light, in viewport-height pieces; ui-select at 1340 and 400 dark). I read the ui-button pieces at 1340 and 400 and the ui-select pieces at 1340 (top and Accessibility); the 850 and 1340 light pieces I took and did not open.

- ui-button at 1340: Use, then one Specimens part (three specimens, a rule, the code with Copy at the rule's end, 616px from the code's start), then Do and do not (one sentence, "Do not" left, "Do" right, each with its Copy at its own code's corner), Settings with the enum values one a line, Accessibility as two lines and one sentence list, Parts with a blank Accepts for the element's part, States, Properties with defaults that wrap after spaces and blank notes. No dash and no count anywhere.
- Still repeats: the Do-not sentence "An icon button with no name. An icon and no text makes an icon button: give it aria-label. icon-only-needs-name" is the title and the rule saying nearly one thing. In Settings the `size` note "sm is a nested control, one slot tall, for the inside of an input." precedes "sm Inside another control or a dense toolbar: a nested control, one slot tall." (two manifest fields, not a sentence match, so not removed). Several events' When cells repeat a sentence down one table (checkbox, switch, radio group: "when the user toggles it, or setChecked(), toggle() or an agent's action does."): same part, so kept.
- Says nothing, still: the Properties table's Note column is blank on many rows of ui-button (about half of those I could see); the Accessibility key list on ui-button is the single line "Enter and Space activate". The "Name" column of Properties is the one place a name breaks anywhere in a narrow cell.
- Reads worse: at 400px the pair is stacked, which is right, but each stacked code has a Copy at the far right with a short text line, and the `icon-only-needs-name` id wraps at its hyphens in the lede. The big Role line of ui-select ("combobox (on the element, with a tab stop, aria-haspopup, …)") is one long sentence, not short, since the manifest's `role` field holds a sentence. At 1340px the specimens' code block rule is one measure long, so it ends short of the specimens' rule above.
- ui-select at 1340: Accessibility has two lines then a three-row Key / Does table; the Key cell of the first row is "Down / Enter / Space / Up / Home / End / a letter"; no "c".

## Found

- Duplicated manifest sentences for a later layer (the site now hides three; the manifests still hold them): ui-button Parts (`submit`) and its `icon-only-needs-name` rule say the same sentence; ui-select's Behaviour repeats "Writing it fires no event."; ui-option's `use` is the first sentence of its `summary`. More are one concept in two fields, not exact: the `size` enum note and its `valueNotes` on ui-button, the checkbox / switch / radio-group / disclosure "when the user toggles it, or setChecked(), toggle() or an agent's action does." across `change` and `input` rows, "Not mirrored in right to left." on popover, tooltip and hover card, "Set it on the group to size every radio in it." (ui-radio).
- `a11y.role` in manifests is a sentence ("combobox (on the element, with a tab stop, …); the list is a listbox named from …"), so the "short line" is the manifest's own length; a later layer could split it into a role word and notes.
- The manifest field `role` of a prop (content / id / state / config) is no longer shown anywhere on the site; the kit's field is not renamed.
- 19 manifests have key sentences with no keymap (button, input, option, number, textarea, slider, checkbox, switch, radio, dialog, breadcrumb, pagination, form, drawer, toast, jig, trigger, command, nav-menu): they print as lists. A key row for them would give a Key column.
- Of the key rows' `keys`, a few carry setup presses as the row's own keys (select's `["ArrowDown", "Enter"]`), so "Down" shows in a row whose sentence is about picking; `before` is not used.
- `docs/STATE.md` still lists sheet numbers, the trigger and Zoom (L-010's found); the orchestrator writes it.
- Sheet text-role line: the hierarchy walk no longer reads "an empty cell" or "a count" (nothing draws them on its three sheets); the faint colour of a sheet number (`data-sheet`) and empty cell remain in `index.css`, unused by the site.
- The vocabulary line prints `stale` for rename counts; it was stale before this layer (the tree's counts moved).
- A pair's `max-inline-size` on the sample is the lede measure, so a pair at 2000px has each sample at most one measure; `--recipe-story-lede-measure` therefore also bounds a sample.

## Not done

- The full `npm run check`; the published pages were not republished (`stale` lines for the site and the demo remain; the site's hash is `c1d5656143427746` only until the next edit).
- The Properties table's Name column still breaks inside a name in a narrow cell (the brief's item 9 named the default cell).
- No manifest was edited (item 10).
- Real Firefox and Safari were not looked at: screenshots are Chromium only; the three engines ran the checks.
