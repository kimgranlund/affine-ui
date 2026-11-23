# menus-fix: result (the review of the F2 pilot)

**Green** in three engines: `npm run build`, `npm run check:static`, `--only menu,menu-item,beforechange,conformance` (1636 pass, 0 FAIL; partial, not the full check). Each new assertion was red once on the code before the fix (ten mutations restoring it: the hidden filter, `#own`, focus after a click, the removal observer, the Tab and Escape branches, the padding mousedown, `event.repeat`, `#off` in the click handler, the CSS dot).

**Fixed.**
1. `#items()` drops an item that is not drawn: its own `hidden`, or a hidden ancestor inside the menu (a group). Roving, typeahead and `items()` all read it. Test: a hidden group first, a hidden group and a hidden item between.
2. `#own(target)` takes the nearest `ui-menu-item` or `ui-menu` round the target, so a submenu's own box (padding, border, `hr`, group) is no item of either menu. The same in the submenu's disclosure toggle and the item's click and mousedown. Test: three levels reached by a pointer in 2px steps; presses on a submenu's padding and separator and the root's padding keep focus.
3. Kinds are the plan's: menu `control`, accepting `option`, `hr`, `div`; item `option`, `control`, accepting `text`, `icon`, `control`.
4, 5. The sentences, as given. The focused item removed while open: focus moves to the enabled item now at its place, else the nearest one before (a MutationObserver on the menu, while open).
6. New rows only the menu's code passes: Escape in a submenu (the parent stays open, its item focused), Shift+Tab from the first item and from a submenu (both closed; the browser alone would leave focus on the trigger, the menu's anchor, with the menu open). KEYS[3] and KEYS[4] reworded to say it.
7. Renamed; the resting-mouse assertions left it, since that guard was never red.
8. Tests for the padding mousedown, a held Space (one change) and a click on a disabled item (stays open).
9. Picked: a listener on the item that moves focus out of the menus keeps it there; the chain closes without taking focus back (in the manifest).
10. The dot is CSS, as `ui-radio`'s: `--menu-item-dot-size` (half the md glyph) and `--menu-item-dot-radius` (50%). The caret is Phosphor bold, from `caret-right-bold.svg` in `@phosphor-icons/core` 2.1.1 (named in `menu-item.js`); the tick is still `marks.js`'s `CHECK`, regular until the bold lane lands.

**Picked, not confirmed.** A press on a submenu's padding while a deeper submenu is open closes the deeper one (the platform's light dismiss and `dismissable` both do); where focus goes then is not set and not tested. The dot's size, half the glyph, is a ratio of the radio's kind, not measured against it.
