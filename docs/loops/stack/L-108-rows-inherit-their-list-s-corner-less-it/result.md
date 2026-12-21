# L-108 result

Status: record.

## Built

- A list declares the channel `--row-radius` in its styling rule on its own tag (the token block holds only tokens): its radius less its padding and less its border, floored at 0 (`ui-menu`, `ui-select`, `ui-listbox`, `ui-combobox`; context menu and menubar use `ui-menu`). `ui-option` and `ui-menu-item` read it under their own property (`--_option-radius: var(--option-radius, var(--row-radius, …))`), so outside a list they keep the nested radius; manifests unchanged.
- `--row-radius` is added to the channels list and to `CHANNEL_HOMES` in `scripts/check.mjs` (declared only on the tag of menu, listbox, select, combobox). The row's own `--option-radius` or `--menu-item-radius` still wins over the list's corner (the orchestrator's fix: the first `done` was red on the reach lines, since the row's property reached nothing inside a list).
- Test: `kit/test/menu.test.js` holds a row's corner at 10, 14 and 22px, a page-set `--menu-radius`, and the floor at 0.
- `kit/CLAUDE.md` and `docs/model.md` say it.

## Picks not confirmed

- Padding and border both come off (the concentric corner). At the defaults they sum to M, so nothing moves on screen.
- A channel, not a copy of the list's private names, because a row reads only its own properties and channels.
- `block-command` keeps its own row radius (`--block-command-row-radius`, the control radius): its embedded list has radius 0 and a flush edge, which would make square rows.

## Left

- A `ui-option` or `ui-menu-item` outside any of these lists keeps the nested radius. Menubar bar items keep theirs.
- Select, listbox and combobox have only their old row-corner assertions (select's 3px); only the menu has the new one.
