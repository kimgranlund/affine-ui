# L-374 result

Status: record.

**Replaced** (34 selectors in the review; 16 reach sites stay, see the list):
- `alert.css`, `empty.css`: the icon's `width`/`height` and its `> svg { 100% }` become `--icon-box-size` and the three glyph sizes, on `ui-icon[data-part]`.
- `trace.css`: the summary's padding and height, the panel's start and end padding, the caret's margins and both rotations become `--disclosure-*` on the `ui-disclosure` (rtl writes the open turn `-180deg`, since the component mirrors it).
- `nav-menu.css`: the summary's hover and press ground, focus offset and the current page's weight become `--disclosure-*` on the disclosure.
- `command.css`: the leading icon's width (`--combobox-cell-width`), the text's size and line, the option's height, end cell, radius, end colour and active ground become `--combobox-*` and `--option-*`.
- `composer.css`: the text part's padding (`--textarea-text-padding`, the pre-upgrade stand-in reads it too) and the queued italic.

**New public properties** (class, CSS and manifest together): `--disclosure-panel-padding-inline-end` (0px), `--disclosure-summary-font-weight` (inherit), `--combobox-text-font-size` and `--combobox-text-line-height` (inherit), `--option-end-fg` (inherit), `--textarea-text-font-style` (inherit). Each default equals what the part had.

**Check amended** (unconfirmed, D25's check): a pattern, block or shell sheet may declare a manifest-listed public name of a component on a rule whose subject is that component's tag (`onTag`, `tokens.mjs`; `foreign` in `blockProblems`). Component sheets still may not; a part's rule still may not. Fixtures both ways.

**Look compared**: computed style of every element under each trace, block-command, block-composer, block-nav-menu, alert and empty, plus rects, on `demo/index.html` and `demo/chat.html`, Chromium, 1280 and 390 wide, ltr and rtl, disclosures open, the palette open: before and after, 24 differences, all one hidden element (the command's chevron, display none: its unused width 28px to 30px). Queued italic and the pre-upgrade stand-ins are held by the block and component tests.

**The line**: `layers: L1` (pure over `{path: css}`; flags a rule that sets a non-custom property on a selector with a component tag followed by another compound), its grounding line (a replaced site leaves `L1_OPEN`) and its fixture line "..., on fixtures". Mutation: a reach rule put back in `trace.css` turned the L1 line red (see FOUND in the report).

**L4**: not built: a pattern manifest has no `uses` field, so it needs `kit/manifest.ts`, out of this scope.

**Limits**: `ol.trace li :is([data-part=summary]) > …` names no component tag and is not seen; a public name set on a host inherits into a nested one (a disclosure inside a trace panel would inherit the trace's).
