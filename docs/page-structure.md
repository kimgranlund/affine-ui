# Page structure: what the user chose

Status: record of 2026-11-22, waits for the pages goal.

The outcome of three rounds of exploration on 2026-11-22 (the page with every variant, live: https://claude.ai/artifact/PHEYQsFcSGG1BzhaeLJfzm). The user's last word was "build". This is the spec for whatever builds it; values marked "starting value" were drawn for the specimens and nobody confirmed them.

## Chosen

1. **Every page is a ruled sheet.** Affine's own pages (Home, a component, block or pattern page with its contract, a component grid, a table, a story block) are sheets on one grid: a label column, 1px rules between parts, figures in the mono face, one accent. Home is an index table of everything. A component page is its rule, then its specimens at several text sizes, then its tables. The user ticked every aspect: easy to find a component, clear what it is for, the contract easy to scan, holds up when heavy and when narrow, the same parts reused across pages.
2. **A live preview opens beside the row you point at.** In any index or grid row, pointing at the row, or reaching it with Tab or the arrow keys, opens a small live, operable specimen of that component in a ruled popover beside the row. It stays while the pointer is inside it and closes on leaving or Escape. Touch gets a "Preview" button in the row. At narrow width the preview folds under the row.
3. **One floating trigger: a button you can drag, that snaps to an edge and opens toward the middle.** It can be dragged by pointer and by keyboard (hold Space, then the arrow keys), snaps to one of eight places (four corners, four edge centres) and remembers its place. Its panel opens away from the nearest edge and holds what you adjust: the controls (theme, text size, zoom) and the tuning tool. What floats opens from what was pressed.

## Rules heard, across the rounds

- Pages are ruled sheets; the shelf of live cards survives only as the row preview.
- A floating trigger is wanted; it floats at the screen's edge and can be moved.
- Dropped by the user: a fixed preview well; a fixed corner button; a button that unfolds into a bar; an edge tab with a side sheet; things docked that pop out; one command surface for everything.

## Decided after the rounds, 2026-11-23

The user: "confirm the lengths, build the modal index, no shadow".

- **The whole system as one sheet over the page is built.** The trigger's panel has a "Show everything" row that opens a modal ruled index with a search field, arrow keys, Enter to go and Escape back to the trigger.
- **No shadow.** The trigger, its panel, the row preview and the modal separate from the page by a 1px edge, a gap and the ground colour only.
- **The lengths are tokens**, each a line in F: sidebar 16F + 16, collapsed rail H + 2S, header H + S, content measure 44F, docking breakpoint 68F − 36 (derived from the other three).

## What it needs that the kit does not have

| Part | Kind | Note |
|---|---|---|
| Sheet page frame: label column, ruled parts, a measure | a shell, or parts of the App Shell | its lengths are decided (above) |
| Index table and its rows | a recipe on a native table (D29 accepts one) | sorted column, right-aligned figures, a tag |
| Row preview popover | a recipe on the Popover API and anchor positioning (D29's floor) | hover, focus, a touch button |
| Tag, status, count badge | recipes | |
| Story block: lede, figure with caption, pulled-out formula, code sample | recipes | |
| Floating trigger with drag, snap and a remembered place | a block | a drag rule and a stored position are new to the kit |
| The trigger's panel | a recipe or the block's part | holds existing controls and the jig block |
| Tooltip, toast, menu | components or recipes from the parity list | drawn in the fixtures |

## Starting values, unconfirmed

Eight snap places; the trigger one control tall and square; the panel 12 controls wide at most; a preview 9 controls wide; a 150 ms delay before a hover preview opens. Every one is a specimen's value, not a decision, and none is a token.

## Accepted risks, and the fallback for each

- A hover preview is invisible to touch and easy to miss by keyboard: the row's own "Preview" button and focus opening it are part of the pattern, not an addition.
- A draggable trigger can cover the control a person needs: it must never rest over a focused element, and dragging it by keyboard must be possible. Fallback: a fixed corner.
- A preview beside a row covers the rows next to it when the list is long: it closes on leaving and never traps focus. Fallback: fold under the row, as at narrow width.

## The fixture, as test cases

The select's component page with: its summary, when to use it, a live example, a settings table of 8 rows (one with a very long default), its parts, events, states, accessibility notes and its style properties (26: the long part); the grid of 18 components; a full-width settings table with a sorted column and one experimental row; a story block. Loads: typical, heavy (40 settings rows, a 60-word summary, 48 components), narrow (380px). Floating states: at rest, open, open over a dialog, the trigger moved to the top-left, narrow.
