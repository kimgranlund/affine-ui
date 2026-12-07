# L-198 result: the review of L-195, grouped rows, the forced-colours mark, unheld flush rules, submenu offsets

Status: record.

## Built

1. `menu.css`: the flush row rules name `ui-menu[flush] > ui-menu-item` and `ui-menu[flush] > [role="group"] > ui-menu-item` as two selectors (the old `> :is(ui-menu-item, [role="group"] > ui-menu-item)` matched direct children only), so a grouped row takes the padding. Test: a flush menu with grouped rows, 10, 14, 22px, ltr and rtl; red before (text 6px from the edge where 10 at 14px), in Chromium and Firefox.
2. `listbox.css`: under `@media (forced-colors: active)` a flush listbox's active option takes `forced-color-adjust: none`, the inset line in `currentcolor` and (L-199) `forced-color-adjust: preserve-parent-color` with `color: inherit`, since `color: inherit` alone left Chromium's text and line in the page's ink (the forced text colour in Firefox and Chromium; in Playwright's WebKit the rule applies and no colour is forced; a new public property was refused by the properties line, which needs a case that changes under it, and forced colours cannot be a case); no outline, no offset, so D66 holds. The suite page cannot emulate forced colours, so the test reads the rule (a forced-colors media rule with `forced-color-adjust: none`, an inset shadow, no outline offset). Probed under emulation in Chromium and Firefox: with the rule the computed shadow stays (Highlight in Firefox, the browser's own system colour in Chromium); without it it is `none`. In Playwright's WebKit the rule applies and no colour is forced.
3. New flush tests. Held now: row end padding (2M - B) on listbox, select, combobox and menu rows; scroll padding 0 on listbox, select and combobox lists; the end part's outer padding and the option's own none; the icon-start arm (an icon row keeps its default cell); the select's and combobox's cap (equal to 8H + 2B at 10 and 14px; at 22px only "at most", since the stage leaves less room); the submenu offsets. Unheld: the menu's `:not([type="checkbox"], [type="radio"])` arm and a flush menu's checkbox or radio rows; the separator's zero margin; the menu's `scroll-padding` (the menu sets none); the select's `min(…, --popup-space)` at 22px (equality); rows under a material.
4. A submenu steps off its item by its parent menu's own padding and border: `menu.js` reads the parent's at each open and writes it as `--popup-x` on the submenu (a point menu's channel, which a submenu never uses), and the CSS reads it with its own padding and border as the fallback. Tests: all four combinations of flush and plain parent and submenu, ltr and rtl, 10, 14, 22px, no gap and no overlap; red before for a flush parent with a plain submenu (4px at 14px) in Chromium and Firefox.
5. L-195's `result.md` corrected (grouped rows; the example's move).

## Picks, not confirmed

- `--popup-x` reused for a submenu's step: the check's channel list is closed and lives in `scripts/check.mjs` (L-196's file); a named channel would be cleaner.

## Not verified

- WebKit (screen lock owed to the batch). The forced-colours test is a rule read; L-199 added a painted line in `scripts/check.mjs`.
