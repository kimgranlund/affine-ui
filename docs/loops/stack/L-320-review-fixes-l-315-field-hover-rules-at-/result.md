# L-320: the review of L-315's fixes, result

Status: built in the tree, not committed. Item 2 and item 3 are plan defects (below); the rest is built.

## Blocking findings, before and after
1. **The palette's band (built).** The hover and press rules of the seven fields (input, number, textarea, select, combobox, date picker, one-time code) read `:where(:not(:state(disabled), :state(user-invalid))):hover`, so their specificity is the tag plus `:hover` (0,1,1), not (0,2,1). Before, the palette's bare field (`block-command > dialog.dialog > ui-combobox`, 0,1,3) drew `color(srgb 0.0039 0.0826 0.5107 / 0.098)` under the pointer in Chromium, Firefox and WebKit; now it draws `rgba(0, 0, 0, 0)`. The composer's text area likewise (its own rule stays, `block-composer > ui-textarea:where(...):hover`, 0,1,2). The jig and the index's filter hold no field of their own to strip (the index's filter is a `ui-input` in a card: checked by the one-class-two-tags strip test, not by a page of its own).
2. **A page's own ground under hover (plan defect, not built).** `--<id>-hover-bg` must fall back to the page's `--<id>-bg`, but the token-block line (`scripts/check/tokens.mjs` ~800, `blockProblems`) refuses a default that names a public property: "names no token, no private name of the block and no channel" (seven FAIL lines, one per control, when tried). A private name cannot stand in (it always resolves, so it cannot tell a page's ground from the default). Left as built: a page's own `--<id>-bg` is replaced under the pointer unless it also sets `--<id>-hover-bg`; the seven manifests' `--<id>-hover-bg` notes now say so. To build it, the line must allow a block's own public name in a nested fallback (`scripts/check/tokens.mjs`, outside the scope), or the hover must be told another way (a new property is not wanted). A test holds what does work: a page's own `--<id>-hover-bg` wins on all seven under Flat, Physical and Outline.
3. **Roles resolved on the region (a limit, stated).** Under Physical, the glasses and Outline the four flush ground and edge roles are `var(--color-mid)` and so on, resolved on the region, so a subtree that remaps `--color-mid`, `--color-edge` or `--color-edge-hover` below it does not reach its fields. The only mechanism that resolves them on the field is a second rule per material on the field tags, and `materialProblems` (`scripts/token-schema.mjs` ~606) holds each material to exactly one rule on `:scope, .scope, ui-tier`; its fixtures in `scripts/check/tokens.mjs` ~126 are outside the scope. Stated in the materials manifest (the flush guidance `use`). No page of the repo remaps those roles.

## Unheld lines, each held by a test red under its own mutation (all in `kit/test/hover-press.test.js`)
Mutations ran in a `snapshot L-320` copy with `check --only hover-press,materials`; Chromium, Firefox, WebKit (WebKit ran, the screen unlocked, 0 mouse steps lost).
| mutation | red line | engines |
|---|---|---|
| `:where(` taken out of all seven hover rules | "hover: a rule that strips a field's ground, of the palette's weight wins ..." (input, first of the loop) and "hover: the command palette's bare field and the composer's text area ..." (the palette's band) | three |
| the composer's hover rule deleted | the same palette-and-composer test, "the composer's text area stays bare under the pointer" | three, WebKit included |
| Frosted glass's `--relief-flush-ground-hover` set to transparent | "hover: the listbox's ground and border follow the material, and every material's hover roles ..." (light: frosted-glass hovered text box) | three |
| the listbox's `background` read `--color-over-1` | "hover: the listbox's ground and border follow the material ..." (a listbox under Flat is flat filled); the manifest and token-block lines also go red, being static | three |
| the select's press rule deleted | the existing row "ui-select, its ground" (held: --color-press) | three |
The listbox's ground and border, and the hover ground and edge of the text box under Physical, Frosted, Liquid and Outline, are read in both schemes. `composer.css` ~39 in WebKit: it was not green there in this test (the new test reads the text area under the pointer and is red in WebKit with the rule gone); the review's mutation probably ran a test that never hovers the text area.
`:not(:active)` in `select.css` ~68 was inert (the press rule, (0,2,1) and later, beats a hover now at (0,1,1) whatever the order): deleted; the select's press row holds the order.
The strip test stops at its first failing control (input), so the other six are red by the same mutation but not each named.

## Sentences
`--<id>-hover-border-color` in seven manifests (six listed plus the one-time code): it said "the scale's hovered border step" where Flat draws none; now it says transparent under Flat and `--color-edge-hover` under an edge-drawing material. `--<id>-hover-bg` notes: a page's own `--<id>-bg` is not kept. `color.manifest.ts` `--color-mid`'s use (a text control sits flush on mid only under a lit material) and `--color-field`'s (the field roles list large pairs and measure none). `materials.manifest.ts`: "flush on mid" now names the alpha ground, and the flush guidance gives the measurement (11 of 255 in light, 8 to 9 in dark, popover included) and the limit. L-315's `result.md`: status "committed", the D145 sections marked superseded, the popover measured.

## Contrast (item 6, for the user)
The review computed faint on `--color-field-hover` over over-2 in dark at Lc 28.8 against the target 30 (a placeholder on a hovered field in a dialog, drawer or popover). I would treat it as one more accepted miss, listed with the four of L-193, not as a reason to move a3: it is 1.2 under, only on the hover state, only in dark, only over over-2; the alternative is a fixed step for the hover ground, which D146 chose against. D146's steps are not changed; whether to accept it, or measure alpha pairs, is the user's.

## Did not run
The whole check; the site pages; a real Safari; forced colours for the new tests; the index's filter and the jig were not driven as pages (a page rule of the palette's weight stands for them).

## The test
`node scripts/stack.mjs test L-320 --only input,number,textarea,select,combobox,otp,listbox,date-picker,block-composer,block-command,hover-press,materials,pages`: its only FAIL is docs/STATE.md (decisions.md refers to Q53, which the register does not hold: the coordinator's record). Pass lines in the browser parts: Chromium 510, Firefox 510, WebKit 509.
