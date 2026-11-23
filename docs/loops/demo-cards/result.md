# demo-cards: result

The demo showed the first 18 components. It now holds an element of every registered component, in eight new sections and one navigation, and `check` fails for the next component that has no card.

## Added (demo/index.html, demo/demo.js)

- **Navigation.** `block-nav-menu` "This page" in the header: links to Form and Layouts, a "More components" disclosure holding a link to each new section, a link to Sizing.
- **Menus** (`#menus`): `ui-menu` on a File button (a submenu, a check item, a radio group, a disabled item); `ui-context-menu` on a board region; `ui-menubar` (File, Edit, View).
- **Overlays** (`#overlays`): `ui-popover` (a share form), `ui-tooltip` on two icon buttons, `ui-hover-card` on a link (holding a `ui-avatar`), `toast()` with an Undo action, the drawer recipe opened by `openDialog`. The dialog recipe is still the "Recent builds" card.
- **Views** (`#views`): `ui-tabs` (progress, avatars, a disabled tab), `ui-accordion` with a `ui-disclosure` under it, `ui-carousel`.
- **Lists and pickers** (`#pickers`): a form with a multiple `ui-listbox` and a `ui-combobox` and a read-out of its data; two `ui-toggle-group`; a `ui-tree`.
- **Dates and codes** (`#dates`): a `ui-calendar` with its chosen day; a form with `ui-date-picker` and `ui-otp` and its own read-out.
- **Structures** (`#structures`): `ui-grid` on a `table.table`; `ui-treegrid` on a `table.index`.
- **Displays** (`#displays`): `ui-avatar` (md, sm), `ui-progress` (a value, a value of a max, indeterminate), `ui-splitter` (horizontal).
- **Command palette** (`#command`): `block-command` with its button as trigger.
- `demo/demo.js`: the 26 define imports, both blocks, `toast`, and the wiring below. `demo/index.html`: 32 stylesheet links in the order `check` holds, three small rules (`.pane`, `.scroll`, and `min(18em, 100%)` in the two grids).

## Check

- New line in `scripts/check.mjs`, after the schema line: "demo: demo/index.html holds an element of every registered component" (44), with a fixture line proving it catches a missing tag, a tag in a comment, a longer tag name, and covers a part by its container. A component whose manifest has `within` (ui-option, ui-tab, ui-tab-panel, ui-menu-item, ui-tree-item, ui-radio) is covered when the page holds the first tag of one of its `within` selectors: the registry says it, no list by hand. Proved red once on the real page (a tag renamed), then restored. Blocks and shells are not in the rule: they have their own pages.
- The demo's browser lines needed no edit: they find tags, icons, selects, names and heights from the page.
- `kit/test/agent-demo.test.js` read the demo with tables for the original control kinds and failed on the new ones. It now removes the new sections and the navigation from its frame's copy before the bridge reads it, so it still tests what it was written for. The bridge on the new kinds is **not** exercised on the demo.

## Picks (not confirmed)

- The command key is Ctrl+K or ⌘K, bound on `document` by `demo.js`, which calls `palette.open()`. A command named after a section goes to its hash; Dark and Light set `data-theme` and the scheme select; "Follow the system" is disabled, as a disabled command is shown.
- The navigation sits in the header, as the page's own: it links to anchors of this page. No link has `aria-current`.
- "Recent builds" is unchanged: these components were not built in this lane, so the rule "last three things built" had nothing to add. The dialog stays there; the drawer is in Overlays.
- Date, OTP and the listbox and combobox are in their own forms with their own read-outs, not in "Invite a teammate": a date and a code do not belong to an invite. The read-out lists a key that repeats as a list (the multiple listbox gives `["open", "review"]`; `Object.fromEntries` keeps one).
- Dates and names are made up. The calendar's value is 2026-12-04.
- A toast has an 8 s timeout (the recipe has no default; the user's to choose, per its manifest).
- The splitter is horizontal: a vertical one needs a height, which would be a length literal.
- Icons are named, not registered: the page's way is `<ui-icon name>` by name from the pinned Phosphor source, and `check` fails unless every name on the page was requested once from it. The brief's "registered locally" does not match the tree (`demo/` has no `registerIcons`); I kept the page's manner. New names: dots-three, bookmark-simple, star, gear, text-b, text-italic, text-underline, magnifying-glass (reused), globe. All Phosphor names; the check answers them with a stand-in, so a misspelt name would not be caught offline.
- `.scroll` (`overflow-x: auto`) wraps the calendar, the tabs, the two tables and the code field, which have a width of their own that does not fit 256px at 22px text on a 380px screen.

## Could not show

- A vertical splitter, a calendar with a range or `week-start`, `ui-carousel` with a hidden slide, a `ui-avatar` with an image (it would need an image the page does not have), a menu in a form. Each is in its manifest's examples.
- The toast and the drawer show only after a press; the popups only open on use. None is shown open on load.

## Not verified

- Nothing was looked at on screen. A headless Chromium probe (not kept) drove: the File menu (open, Enter, "Chose: new"), a tab click, the toast action, the drawer and Escape, Ctrl+K then Down then Enter (the palette ran "Menus" and went to `#menus`), typing a date and a code (the read-out showed both), a listbox click (two values listed), a tree click, the nav disclosure; 0 console errors at 4 viewport sizes. Firefox and WebKit ran only the `check` lines. Nobody used the context menu, the menubar, the carousel, the splitter, the hover card or the tooltip by hand.
- 380px: no sideways scroll at 10px and 14px text. At 22px the page scrolls sideways, **in sections that were there before**: "Recent builds" (a radio group) and the three form layouts. My sections do not add to it. Not fixed: out of the lane.
- The page was measured by `scrollWidth`; nothing was judged for looks (the board region's dashed frame, the card heights, how the carousel and the popups read).
