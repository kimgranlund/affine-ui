# The model

Status: maintained.

<!-- The public page design-system/geometry.html prints this file, up to "Fallbacks without the tokens" (scripts/build/design-pages.mjs): keep a decision's id, who decided and what was before in a comment. -->

Each scope has a local body size **F** in px. Many lengths are lines in F, `a·F + b`. Nothing is rounded before rendering. A shadow is paint and moves no box, so a cast's offsets, blur and spread may be fractional<!-- D82 -->; the casts are generated from the constants of `tokens/elevation/` by `elevationCasts` in `scripts/theme.mjs`.

## Linked control spacing

Start a new theme with `newDesign()` or set `profile` to `linked`. Its root carries `data-profile="linked"`. Try it on just one `.scope` and remove the attribute to inherit again. A saved design with no profile, the bundled themes and an unmarked page use classic spacing. A nested `.scope` can request `data-profile="classic"`. Linked spacing requires CSS `@scope` support.

A text step is F/4. The nominal border box is 7, 8, 9, 10 or 12 steps tall, normally 8. A nested button is 6 steps tall. The height is a minimum where text can grow. Icons take 4, 5 and 6 steps. Label and reading lines use 1.25 and 1.5 times the text size.

- Inside a control, one unit is its nominal height divided by 8. Start with 2 units from the inside of each border to the first or last part and 2 units once between adjacent parts. Optional parts leave no gap. A separate icon takes its own padding at the edge. A lone icon sits in a square with half the difference between height and icon size on each side, including the border.
- Round a corner by 1.5 units, at most half the height. The optional thirds rule replaces each exposed text padding with (height + capped radius) / 3. At 32px that gives 10⅔px for a square corner, 12⅔px for a 6px radius and 16px for a pill. The icon end and part gap stay 8px.
- Outside a control, multiply the step by 0.75, 1 or 1.25 to get a layout unit. Use 2 for a control gap, 4 between field groups, 6 inside a card and 8 at the page edge. A field label sits one text step above the control. Product, content and brand each use their local size once.
- Set a ratio at the nearest scope. A component override such as `--button-part-gap` wins there. Removing it restores the current inherited value. A button with `variant="text"` is an inline text action. It keeps its ends flush even with an icon or thirds, while adjacent parts still take one gap.

For example, at 16px text, setting `--button-height` to 40px changes the unit from 4px to 5px, the gap and end padding from 8px to 10px, and the radius from 6px to 7.5px. A local radius changes thirds as well. The same rule applies to input, select and combobox. Measure the combobox gap to the chevron drawing. Its surrounding whitespace belongs to the toggle's press area, which is at least 24px on each axis by default.

### Which edges align

Measured from the outside start edge in px, with a 1px border unless stated. Each pair is classic then linked, at standard size and ordinary padding. Field labels stay flush with the outside edge. A trailing icon leaves the text start unchanged. An icon at the start moves the label beyond the icon.

| F | Height | Plain button, pill or field | Small button | Borderless field | Label after medium icon |
|---|---|---|---|---|---|
| 14 | 30 / 28 | 10 / 8 | 10 / 6.25 | 10 / 7 | 29 / 32.5 |
| 16 | 38 / 32 | 14 / 9 | 12 / 7 | 14 / 8 | 37 / 37 |
| 18 | 46 / 36 | 18 / 10 | 14 / 7.75 | 18 / 9 | 45 / 41.5 |

## The control

The formulas below describe classic spacing. Its main lengths are whole pixels at whole body sizes.

| Symbol | Meaning | Line at the defaults |
|---|---|---|
| S | Slot: the content box of a control. An icon box is S square. | 2F − 8 |
| M | Margin: outer edge to slot. Never under the border. | F − 9 |
| B | Border. Fixed: it does not scale. | 1 |
| I | Inset: the padding inside the border, M − B. | F − 10 |
| H | Control height, S + 2M. | 4F − 26 |
| G | Gutter between parts inside a control. | F − 9 |

| F | H | S | I | B |
|---|---|---|---|---|
| 10 | 14 | 12 | 0 | 1 |
| 12 | 22 | 16 | 2 | 1 |
| 14 | 30 | 20 | 4 | 1 |
| 16 | 38 | 24 | 6 | 1 |
| 18 | 46 | 28 | 8 | 1 |
| 22 | 62 | 36 | 12 | 1 |

- **Range:** 10px to 22px text. 10px is the zero point, where I = 0. Below it M is held at B and the scale goes flat.
- **Edges:** a form control's ends are cells (below<!-- D85 -->); elsewhere (a table cell, a pagination item, a tab) text sits 2M from an edge, the text edge, and an icon box M.
- **Icons:** sm = F, md = F + ½(S − F), lg = S.
- **Marks:** a checkbox's box, a radio's ring and a switch's track are an icon's drawing, `size` sm, md or lg: F, 1.5F − 4, 2F − 8. md, a button's md icon, is the default<!-- since L-039, D69 -->; lg, the slot, fills the icon wrapper; sm and md are centred in a row that stays one slot tall. A switch is 2 marks − 4B wide with a thumb of mark − 4B; a checkbox's corner is ¼ of its mark. lg is whole at every F. md, the default, is a half pixel at an odd F (12.5 at 11px, 15.5 at 13px), and its centring margin, (S − md) / 2 = (F − 8) / 4, is whole only where F is a multiple of 4 (1.5 at 14px).
- **Slider:**<!-- rule N --> a slider's handle is half the mark of its size tall (0.5F, 0.75F − 2, F − 4) and as wide as the inset, never under 2B; its track is (mark − 8) / 3, never under B: (2F − 16) / 3 at the default, whole only where F − 8 is a multiple of 3 (4 at 14px, 5.33 at 16). The slider stays H tall.
- **Slopes 1, 2, 4:** I, S and H grow 1, 2 and 4px per px of text, so text : slot : height tends to 1 : 2 : 4.

## End cells

A form control (button md and sm, input, number, select, combo box, date picker; an option and a menu item at their own height) lays out its ends as cells and has no padding<!-- D85 -->. B is the border.

| End holds | Width from the outer edge | Inside the border | At 10, 14, 22px |
|---|---|---|---|
| an affix (icon, chevron, mark, icon button) | H − B, a square inside the border, the affix filling it, glyph exactly on H / 2<!-- L-100 --> | `--<id>-cell-width` = H − 2B | 13, 29, 61 |
| text wider than a square (a unit, a kbd, a text affix, a nested text button) | max(H − B, content + 2M) | content and M on each side, M − B at the edge | at least 13, 29, 61 |
| nothing (a button, input, number, textarea, select, combo box, date picker) | 2M, `--control-text-edge`, on every corner<!-- D112; the button, D256 --> | `--<id>-end-width` = 2M − B | 2, 10, 26 |
| nothing (an option or a menu item, a row) | M, on every corner<!-- D112 --> | `--<id>-end-width` = M | 1, 5, 13 |

- **Text:**<!-- D112, the user, 2026-12-06: "Option D" --> text sits two margins, `--control-text-edge` (2M = 2F − 18), from the outer edge of what it sits in: a text control's empty end is 2M − B inside the border, a field's label and help take no padding and start on the box's outer edge<!-- D256 -->, and inline the label ends 2M before the control. Whole pixels at every size.<!-- D111's H / 4 and its third exception to "Do not round" are gone. -->
- **A button's label** starts at 2M or at H − B and has no padding<!-- D256 -->: 2M is where a text control's text starts, on a pill, a rounded box and a square alike. A button is never narrower than it is tall (`--button-min-width`), so one letter makes a square. Size sm's end is half its height, S / 2 = F − 4, or 2M when that is less, so it is never wider than an md button's: 2, 10 and 18px, the two equal up to 14px text.
- **The border:** a cell sits inside it<!-- the user's pick -->, so a label beside it is at H − B and the glyph is exactly on H / 2 (15 at 14px<!-- L-100 -->). One icon alone sits inline, H − 2B wide, its glyph exactly on H / 2; the label is in inline flow, so bare text and inline elements share one line<!-- L-093 -->.
- **Rows** have no border: an empty end is one margin M<!-- D112 -->, a cell H. With the list's border and inset (M together) a row's text sits 2M from the list's edge, on the box's text line.
- **Shape and height:** a cell is H square whatever the corner (pill, square, a `corner-shape` a page sets), since no end reads the radius; a taller control (`--<id>-height` over H at the same text size) widens its cells to its height while the glyph keeps its icon size; its empty ends stay 2M.
- **Tracking:** `--button-letter-spacing` sets the label's letter-spacing and the same text-indent, so the space after the last letter is balanced and the letters stay centred; one icon alone has no label, so its indent is 0 and it is the same square under any tracking<!-- L-146 -->.
- **What a theme sets:**<!-- D94 --> a button's end widths read shares of its height, `--control-end-cell-share` (1 by default: a cell is H less two borders) and `--control-end-empty-share` (0: an empty end is 2M less the border, or this share of H when that is more<!-- D256 -->); `--type-label-case` (none or uppercase) and `--type-label-tracking` (0em) are the button's label, read at any text size, tracking in em. A button's own `--button-*` property wins over each.

## Radius

Control radius r = F − 6, capped at a pill. Each level out adds one margin, each level in removes one:
nested clamp(r / 2, max(r − M, M), r) · control r · card H / 2 · dialog H / 2 + M<!-- D89 -->. At 14px: 5, 8, 15, 20.

The card's corner is a share of H, `--radius-surface-factor` (0.5, so H / 2), and the dialog's adds `--radius-corner-factor` × M (1): both inputs a theme may set<!-- D92, L-129 -->. The share times H must be whole at every size; at Affine's H, 4F − 26, that means a multiple of 0.5 (H / 4 is F − 6.5): Square and Dense sets both to 0, every control, card and dialog square (a radio's mark and a switch stay round); Editorial sets the card's share to 0 around its 3px controls<!-- the user, D92 -->, its dialog one margin round; a concentric r + M (F − 6) is no share of H.

**Nesting.**<!-- D167 --> A contained element's corner falls to half its container's, then grows back with the inset: r = 0 where the inset is 0 (the container's clip draws the corner), else clamp(R / 2, max(R − inset, inset), R), R the container's radius and inset the distance from the container's outer edge to the element (padding plus border where there is a border). R − inset is the concentric corner; it is never under the inset (a thick inset reads as a round pad, not a sharp one) and never under R / 2. No new input: R / 2 and the inset meet where R − inset = inset. Control r = F − 6 and M = F − 9 at the defaults, so nested is 3, 5, 13px at 10, 14, 22px<!-- it was 3 at every size -->.

A row in a list (menu, select, listbox, combo box) takes the same rule over its list's padding plus border: the channel `--row-radius`<!-- L-108 -->. At the defaults the padding and border make one M, so a row's corner is the nested radius, and a list a page rounds rounds its rows with it. A tree row's ground (inset 2px) and a nav-menu panel's link use it too. A corner that is a border's inner curve (an input's end button, a code block's bottom, r − B) is the container's own geometry, not a nested element, and stays r − B.

## Levels

The container levels (`CONTAINER_LEVELS` in `tokens/manifest.ts`; "level" means one of these and nothing else). Each names the rung of the surface ladder it paints and its border's role (`containers` in the levels manifest<!-- D80 -->); part, control, field and group paint none and show their host's.

| Level | Example | Padding | Gap between children | At 14px | Ground | Edge |
|---|---|---|---|---|---|---|
| Control | button, input | M | G inside; row gap 2M between controls, at least 4px | 5, 5, 10 | its own face | its own |
| Field | control + help | — | field gap, M | 5 | its host's | none |
| Group | fields together | — | group gap, H/2 | 15 | its host's | none |
| Surface | card, alert, empty, item | S | S | 20 | over-1 | surface-line |
| Dialog | dialog, drawer, every popup | H | S | 30 | over-2 | edge |
| Region | sidebar, the index's stage | S | S | 20 | over-1 | surface-line |
| Page | content area | H | H | 30 | mid | none |

An app shell is flush: the sidebar and the content area touch. A dialog is its own level, padded by H, not a step between control and page.

## Surface ladder

Five rungs, under darker and over lighter than the middle in both schemes<!-- D81 -->, each a neutral step per scheme from the step table's grounds:

| Rung | Light | Dark | Painted by |
|---|---|---|---|
| under-2 | 4 | 1 | nothing in the kit |
| under-1 | 3 | 1 | nothing in the kit; the page's `--color-fill-down` |
| mid | 2 | 1 | the page<!-- paper until 0.34.0 --> |
| over-1 | 1 | 2 | a surface, a region<!-- bench until 0.34.0 --> |
| over-2 | 1 | 3 | a dialog, every popup |

The source has no step lighter than 1 in light nor darker than 1 in dark, so over-2 equals over-1 in light and under-1 and under-2 equal mid in dark: the page and the surfaces keep their grounds. Each surface sets `--color-fill`, `--color-fill-up` and `--color-fill-down` on itself: its rung and the rungs one up and one down, held at the ends. No kit part reads them: a part keeps its own rung wherever it sits, and the fills stay for a page's own use<!-- D84 -->.

**A surface's line.**<!-- D245 --> Under Flat a card, an alert, an item and the sidebar have a transparent border on the page, of the same width, so no box moves: their fill marks them, 1.09 to 1.13 to 1 against the page in every theme. On another surface the fills can be equal (a card in a card in both schemes, a card in a popup in light), so there the border is `--color-line`. The role is `--color-surface-line`: transparent on the root, and `--color-line` on the children of every surface and of a person's turn. Unchanged: an empty's dashed line, a person's turn, a toned alert's tone, every popup's edge, the default button's, and the rules between parts.

## Text strengths

Five text roles on fixed neutral steps<!-- D113 -->, the same in both schemes:

| Role | Step | Reads |
|---|---|---|
| `--color-strong` | 12 | every heading (the display, heading, subheading and title roles, a card's, dialog's, drawer's and empty's title) and strong text |
| `--color-ink` | 11 | all default text, long reading text included: values, labels, menu items, list rows |
| `--color-muted` | 10 | help, descriptions, captions, kickers, field icons, table and index heads |
| `--color-faint` | 8 | what sits back: a placeholder, a chevron, the calendar's other months, a table's idle caret |
| `--color-disabled` | 7 | the text of a disabled menu item, option, tree item or pagination link |

<!-- The quiet text role is gone (its readers read muted, the same step). -->A selected row's ground, `--color-tint`, is accent 3 in both schemes. Steps are the source's values as they are<!-- D74; a measured target per strength is a later layer -->.

## Type

Six roles. Line height is the size plus one leading, S − F.

| Role | md line | At 14px: sm, md, lg |
|---|---|---|
| Label | F − 2 | 10, 12, 14 |
| Body | F | 12, 14, 16 |
| Title | F + 2 | 14, 16, 18 |
| Sub-heading | 2F − 10 | 16, 18, 22 |
| Heading | 2F − 8 | 18, 20, 24 |
| Display | tier × (4F − 26) | 22, 30, 38 |

- sm and lg are the whole scale read at text 2px smaller and larger, so roles keep their order in every column.
- From Title up, a role is at least 2px above the one below (Display 4px). This only acts under 14px text.
- No text is set under 9px.

## Tiers

| Tier | Text | Space multiplier | Page margin | Card padding | Control | Display md |
|---|---|---|---|---|---|---|
| Product | F | ×1 | 30 | 20 | 30 | 30 |
| Content | F + 2 | ×1.5 | 57 | 24 | 38 | 57 |
| Brand | F + 4 | ×2 | 92 | 28 | 46 | 92 |

(Values at F = 14.) The multiplier applies in full at the page and between sections, by half inside a surface (never under 1), and not at all inside a group or a control. Display is the one type role it multiplies.

## Working with lines

- **Whole pixels:** a token is whole at every whole F exactly when a and b are integers.
- **Inequalities:** a rule comparing two lines holds across a range when it holds at both ends. A floor or cap adds the size where it starts.
- **Crossings:** two lines meet at (b₂ − b₁) / (a₁ − a₂). Use it to state thresholds exactly.
- **Hitting a target:** at a fixed F each token is linear in each constant, so "make H 32 at 14px" has one exact answer per constant. The jig's Solve lists them.

## Fallbacks without the tokens

A component reads each token through its own property with a fallback: `--radio-group-gap: var(--levels-field-gap, 0.4375em)`. A page that links no token file gets the fallback. A fallback is `k·F` for one F, so it equals its token at that size only. The reference is **F = 16**, the browser's own text size: every ratio is k / 16, a page with no tokens at its default size is the system at F = 16, and nothing is rounded.

| Token | At F = 16 | Fallback |
|---|---|---|
| slot, icon-lg, mark, nested-height, surface-padding, section-gap, line-body | 24 | `1.5em` |
| margin, gutter, field-gap | 7 | `0.4375em` |
| inset, range-thumb-width | 6 | `0.375em` |
| row-gap, text-edge, text-label | 14 | `0.875em` |
| control-height, dialog-padding, page-margin | 38 | `2.375em` |
| icon-sm, mark-sm, switch-thumb-md | 16 | `1em` |
| icon-md, mark-md, switch-thumb | 20 | `1.25em` |
| control-radius | 10 | `0.625em` |
| nested-radius | 7 | `0.4375em` |
| surface-radius | 19 | `1.1875em` |
| dialog-radius | 26 | `1.625em` |
| line-label | 22 | `1.375em` |
| line-title | 26 | `1.625em` |
| text-title | 18 | `1.125em` |
| mark-radius-sm, mark-radius-md, mark-radius | 4, 5, 6 | `0.25em`, `0.3125em`, `0.375em` |
| switch-thumb-sm, range-thumb | 12 | `0.75em` |
| range-thumb-sm, range-thumb-md | 8, 10 | `0.5em`, `0.625em` |
| range-track-sm, range-track-md, range-track | 8/3, 4, 16/3 | `calc(1em / 6)`, `0.25em`, `calc(1em / 3)` |
| switch-width-sm, switch-width-md, switch-width | 28, 36, 44 | `1.75em`, `2.25em`, `2.75em` |
| group-gap | 19 | `1.1875em` |
| border | 1 | `1px` (a constant, not a length in F) |

- **An element with its own font size:** on an element whose font size is a token (label 14px or title 18px at F = 16), `em` is that size, not the scope's. A fallback there is the value over that size: at F = 16 a 24px length on a label is `calc(24em / 14)`, and on a title `calc(24em / 18)`. Write a decimal only when it terminates (`1.5em`); never truncated digits.
- **Tiers:** the tier tokens (surface-padding, section-gap, dialog-padding, page-margin) fall back at tier 1, the Product tier.
- **Colours** fall back to a named colour, stated once as `fallback: <name>` in each colour constant's note in `tokens/color/color.manifest.ts`. A named colour ignores the dark scheme. The focus ring's fallback is stated in its own note: `2px solid steelblue`.
- **Motion** and every other constant fall back to the constant's manifest default.
- `--font-mono` is no token: only `tokens/fonts.css` declares it, so a component reads it with a monospace fallback and a page's own value stays.
- **What `check` does with them:** the manifest's `properties` equal the public names its token block reads, in order and with the same defaults; every token read sits in a block line, with a fallback; an `em` is a token's fallback or a listed default; a colour fallback equals its note. For each component that lists `properties` it also renders the manifest `example`, and again with each enum value and boolean set on its root, in two frames at 16px: one with the token files and `reset.css`, one with the component's CSS alone. Every box, padding, border, radius, gap, font size and line height must agree within 0.01px. In the frame with tokens the example sits in a `.scope` at 16px with `line-height: var(--type-line-body)`; in the other, in a 16px block with `line-height: 1.5em`, which is what `reset.css` gives a page.
