# L-042: Overlays: backdrop click closes, no WebKit ring, tooltip above and smaller after a delay, hover card capped, popup width steps with an ellipsis

Status: record.

Asked, in these words (picks review, `docs/loops/picks-review/result.md`; D59, D67): "Backdrop click closes" (dialog); "Suppress it" (Safari's own ring after a click into a dialog); "Above, smaller text" (tooltip); "Cap its height and scroll, as the popover does" (hover card); "A short delay" (tooltip and hover card, "a named duration on each component"); "a popup's width is at least its opener's and grows in whole steps of the control height up to a cap" (D59); "Cut with an ellipsis" (a popup item longer than the widest step, D67).

Scope: `kit/patterns/dialog`, `kit/patterns/drawer`, `kit/core/dialog.js`, `kit/core/popup.js`, `kit/core/dismiss.js`, `kit/components/{tooltip,hover-card,popover,menu,menu-item,select,option,combobox,listbox,context-menu,menubar,date-picker}`, `kit/test`, `tokens/shell`, `tokens/small`, `demo`, `site`, `scripts/check.mjs`, `scripts/site-check.mjs`.

## What to build

1. **Dialog and drawer:** a click on the backdrop (outside the dialog's box, pressed and released there, so a drag out of a field does not close it) closes a modal `dialog.dialog` and the drawer, as Escape does, resolving `openDialog` as Escape does; focus returns to the opener. A non-modal dialog is unchanged.
2. **No WebKit ring:** after a mouse click opens a modal dialog, no focus ring shows on the first control in any engine; a key that opens it still shows the ring (`:focus-visible` from a key). Fix the root, in one place (`kit/core/dialog.js` or the pattern), not per engine by sniffing.
3. **Tooltip:** opens above its trigger by default (flips below when there is no room), in text one type step smaller than the surrounding text (read a type token; no literal), styled as today otherwise.
4. **Delay:** the tooltip and the hover card open after a short delay, a named property on each component with its reason in the manifest (D59: durations stay per component). Pick the value and say so; focus from a key opens at once. Tests wait for the property's value, read from the element, never a literal.
5. **Hover card:** a height cap and scroll inside, as the popover has. If it is already capped, prove it with a test that fails without the cap and say so.
6. **Popup width steps (D59, D67):** every popup that lists items (menu, context menu, menubar's menus, select's list, combo box's list, listbox in a popup, popover) is at least its opener's width and otherwise grows in whole steps of `--control-height` up to a cap; an item longer than the widest step is cut with an ellipsis, its full text still its accessible name. Pick the step count and the cap as lines in F, put the shared ones in a token group in scope (`tokens/small` or `tokens/shell`) with their reason, and say what you picked.
7. Manifests, classes and stylesheets change together; the demo and the site show the new behaviour where they show the component.

## Proof

- Each behaviour has a test that fails without it, in three engines; say which mutations you ran.
- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count, any `skip` or `stale`.
- Screenshots in `docs/loops/stack/L-042-…/shots/` (ignored by git): a tooltip, a hover card, a select list and a menu with a long item, at 10, 14 and 22px text, in Chromium, Firefox and WebKit. Read them; say which you read.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
