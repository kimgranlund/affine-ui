# L-191: The batch after D112: menubar bar items and the command palette's rows

Status: record.

Asked, in these words: "(the batch at e60b498e was red)"

Scope: `kit/components/menubar`, `kit/components/menu-item`, `kit/blocks/command`, `kit/test`.

## What to fix (the batch at e60b498e, after L-190 / D112, was red on 12 lines, the same in three engines)

1. `ui-menubar` geometry: "a bar item's text is half its height in: a menu item's empty end (D85): expected 7/15/31, got 1/5/13". L-190 gave `ui-menu-item` an empty end of one margin M, right for a row inside a menu's list (padding I and border B put its text 2M from the list's edge), but a menubar's bar items are `ui-menu-item`s with no list around them, so their text now sits M from their own edge (1px at 10px). Under D112 text sits two margins from the outer edge of what it sits in: a bar item's empty end becomes 2M (`--text-edge`), set by the menubar for its own bar items (a property of the menubar or a rule scoped to `ui-menubar > ui-menu-item`, whichever the kit's guides allow), not by changing menu items in menus. Update the test's expectation and name to 2M (D112). This is the orchestrator's pick, for the user to confirm (a bar item is like a tab, between a row and a button).
2. `block-command` geometry at 10px: "a row's empty start is half a control height, the option's own (D85, D86): expected 7, got 1". Check what the palette's rows now do: their text must still sit where the field's text is (the test's own sentence). If it does, update the expectation and name to the option's own end, M (D112); if it does not, make the palette's rows put their text on the field's text line and say how in `result.md`.
Run `node scripts/check.mjs --only menubar,block-command` red before your change (as the batch was) and green after, in three engines. Read `kit/CLAUDE.md` and `kit/blocks/CLAUDE.md` first. Gate: `node scripts/stack.mjs done L-191 --only menubar,menu-item,menu,block-command`. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
