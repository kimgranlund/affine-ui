# L-069 result: the command palette, redesigned after the Claude and ChatGPT palettes

Status: record.

Built in the main checkout, uncommitted. Screenshots are in `shots/` beside this file (ignored by git): `before-*` were taken before any edit, `wip-*` mid-way, `after-*` at the end; each name gives the page, scheme, text size, query, width and engine.

## What changed

- **`kit/blocks/command`** (class, stylesheet, manifest, define file). The dialog has no padding and holds, top to bottom: the field (the combobox as a bare line, H + 2S tall, its text at the title size, a rule in the line role under it, no chevron and no focus ring), an optional close part (a quiet icon `ui-button`, centred in the field's row, one S from the end), an optional filters part (a single `ui-toggle-group` whose values name groups by `data-filter`), the list flush in the dialog (no border or ground of its own, rows H + M tall, one S in from the sides, the active row filled with `--color-hover` at the control radius, an end part muted), quiet group headings (label role, quiet, one S above, one M below), an empty part (one quiet row, "No results" made by the block when none is written, drawn while `:state(empty)`), and an optional footer of key hints (H + 2M under a rule, one S in). New: a `shortcut` prop ("Mod+K"), the `empty` state, Tab order, the filters' keys, the close part, hover making a row active. `uses` gained `toggle-group`, `icon` and the `kbd` pattern; the define file imports the two components.
- **`kit/components/combobox`**: an `embedded` property (no attribute; `:state(embedded)`): the list is no popover, no anchor, no top layer, no width steps; it hangs under the box (inside its border) unless a layer places it; no dismiss layer (focus leaving and a press outside keep it open; Escape and Alt+Up close it); a pointer that moved makes a row active; a drawn embedded list takes focus (`tabindex="-1"`) with its own `aria-activedescendant` and keys (Down, Up, Home, End, Enter, Escape, a printable key back to the text). It accepts one leading `ui-icon` (`--combobox-icon-fg`, an example added). Its filter and `items()` read an option's label without its end part.
- **`kit/components/option`**: an `end` part (a direct child span, a shortcut in `kbd.kbd` or a note) at the row's end, flex with the label; `label` (a property) is the text less the end part; the value from text is the label; the option writes `aria-hidden="true"` on the end part unless the author wrote `aria-hidden`. `optionLabel()` in `option/context.js` is shared by the option, the combobox and the block.
- **`kit/patterns/dialog`** (manifest only): four parts, `close`, `filters`, `empty` and `footer`, described as block-command's, because the validator holds a dialog's `data-part` children to the dialog's own list.
- **`demo/index.html`**: the palette with a search icon, groups with `data-filter`, icons and notes, a disabled command, filters, a footer, `shortcut="Mod+K"`, and `kbd.css` linked. No close part: `demo/icons.js` (out of scope) has no `x`.
- **`site/site.js`**: the Phosphor `x` in three weights, for the close part in the manifest's examples.
- **`site/news.mjs`**: a header line for the next version's entry (below); no entry, since `check` holds the newest to `package.json`.
- **Tests**: `kit/test/block-command.test.js` (geometry, set height, backdrop, filters, close, shortcut, end part, hover, Tab, the list's keys, a press after a scripted scroll; `:popover-open` reads replaced by a drawn test), `kit/test/combobox.test.js` (embedded, the icon, end parts, the list's focus and keys).

## Picks, not confirmed

- **The field's focus**: no ring at all; the caret and the open palette show it. The user, 2026-11-27: "don't use focus rect on input field focus". (Built first as the combobox's ring clipped by the dialog to its lower edge; dropped at that word.)
- **Spacing**: everything one S in from the dialog's sides, rows H + M, field H + 2S, filters one S under the rule, headings S above and M below, footer H + 2M with its hints one S in. The user, 2026-11-27: "feels pretty tight still"; the terms are the orchestrator's reading of it and mine.
- **Tab order**: field, filters (one stop), results list (one stop), close part, back to the field; Shift+Tab the other way; a missing, hidden or undrawn stop is passed by. The user, 2026-11-27: "the tab patterns in ui command should be to tab from search to filters to results". The close part is the last stop, after the results (pick).
- **The active row's fill**: neutral, `--color-hover` (ink and muted on hover are listed pairs), not the option's tint.
- **The filter keys**: Left and Right on the field while its text is empty, with no modifier, move the filter (wrapping, mirrored under rtl); on the filters themselves, the toggle group's own arrows and Space. A press on a filter button focuses it (the block focuses it, since WebKit focuses no button on a click). A filter hides only groups with a `data-filter` that differs; a group with none, and a command outside a group, stay under every filter; "all" or no value shows every group.
- **The trailing part's name**: `end`, the logical side opposite the icon. It is `aria-hidden`, so the option's name is its label.
- **The height**: 11H + 3S + 12M + 3B (field H + 2S, filters H + S, eight rows of H + M inside a margin at each end, footer H + 2M + B, two borders): 453px at 14px, 577px at 16px; at 22px it is capped by the viewport. With a part missing the list takes its room.
- **The corner**: `--block-command-radius`, the surface radius (a control's and a margin), not the dialog pattern's (two levels out).
- **The shortcut**: built: `shortcut="Mod+K"`, Mod is Meta on a Mac and Control elsewhere, the exact modifier set, heard in the document's bubble so a page's handler that prevents the key wins; a repeat or a composition opens nothing.
- **`embedded` as a property, not an attribute**: an attribute would be a boolean prop, which `kit/test/cases.js` crosses with `open` and whose `open` claim wants a `:popover-open` list (out of scope). The attribute form needs that claim to accept a drawn embedded list.
- **A dialog written `open`** (the "Shown open" example) shows its list once, when the block first finds it open.
- **The backdrop**: a click closes the palette at once, the list open or not (before: the first click closed the popup list).
- **Hover**: a pointer that moved, to another point than the last it reported, over an enabled row makes it active. Not "as now": before L-069 the combobox's pointer did nothing.

## What I saw on screen

Demo, Chromium, 1280px (`after-demo-*`): at 14px light and dark the palette reads as the references: a bare search line with its icon, the rule, the three filter chips (the pressed "All" drawn with the quiet button's pressed border), quiet "Go to" and "Page" headings, rows with icons and a right-aligned muted note, the disabled row muted, the footer's three hints. With "use" two rows show, the first filled with the hover ground; with "zzz" a single quiet "No results" line sits where the first row would be, and the dialog keeps its height. At 22px the dialog is capped by the 800px viewport. At 380px (22px text) the dialog is 256px wide (the dialog pattern's inset, as before): labels are clipped at the row's end with no ellipsis, notes are cut with an ellipsis or pushed out, the "Scheme" chip and the footer's last hints are clipped; at 14px, 380px, it is tight but whole. The site's Blocks sheet (`after-site-*`, Chromium, light and dark): the three trigger specimens; the 10px specimen opened and typed "file" shows the two matches with their Ctrl shortcuts in `kbd`s, the first filled, the close `x` drawn. Firefox and WebKit: one shot each of the demo at 14px light (`after-demo-light-14px-all-1280w-firefox.png`, `-webkit.png`).

## What is now false in docs/STATE.md

- "The combo box, the one-time code and the palette (L-040)": "the palette's field carries the combo box's chevron" and "with no match the palette is a tall empty panel with no line saying so" are no longer true; its "set height (9H + 3M + 2P)" is now 11H + 3S + 12M + 3B.
- The pilots' "a submenu opens on a click or a key, never on hover" is untouched, but "`ui-combobox` has no multi-select or inline completion" stays true; the combobox now has an embedded mode not listed.
- "The blocks, recorded and not fixed: … the reach and headless lines see the palette closed or not modal, so the list under the box is measured by the layout test only": the open example now draws its list in the dialog.

## For the next version's news (breaking)

`--block-command-padding`, `--block-command-border-width`, `--block-command-list-height` and `--block-command-list-gap` are gone; `--block-command-height`, `--block-command-group-gap` and `--block-command-group-fg` have new defaults, and twenty-odd properties are new; the dialog's corner is the surface radius; a backdrop click closes the palette even with the list open; the palette's combobox is embedded (its list is no popover); an option's value from text and `detail.label` leave an end part out. The required markup is unchanged: today's palette markup still works.

## Not done, and found

- **The conformance gate's drawn-focus line failed for block-command** in three engines when the builder reported, by the user's word on the field's focus. The orchestrator then widened the scope to `kit/test/conformance.js` (`log.md`): a focused editable element inside `:state(caret-focus)` passes, the block sets that state, and the line passes. The review of L-067 to L-073 found that a read-only palette then shows no focus (L-074).
- Select and listbox still read an end part's text (their typeahead and the select's box); the validator cannot refuse an end part outside a combobox list (its rules are in `scripts/validate.mjs`), and `needs-text` passes an option whose only text is its end part.
- With an end part the row is a flex row, so a long label is clipped with no ellipsis (the end part gives way first, with one).
- The filters and the footer are one line and clipped by the dialog where they do not fit (380px at 22px).
- The empty line is not a live region: "No results" is not announced.
- The demo has no close part (no `x` icon registered there); its own Ctrl/⌘K binding in `demo/demo.js` (out of scope) still runs beside the shortcut attribute, harmlessly.
- Found: a modal dialog's `showModal()` focuses the embedded list first (it is the combobox's first focusable child, `tabindex="-1"`) on its way to the text; in Chromium that made the first row active at every open, so a held Enter on the trigger ran it. The list now makes its first row active only a microtask after focus arrives, and only if focus stayed.
- The filter keys on the field (Left and Right with empty text) stay beside the user's Tab order; they may be redundant now that the filters are a Tab stop.
- The `x` paths in `site/site.js` are recalled from Phosphor 2.1.1, not copied from the package (no network or package here); they draw an X in all three weights.
- No demo line ran in the required set (`--only block-command,option,combobox,site,pages`), though the demo's markup changed.
