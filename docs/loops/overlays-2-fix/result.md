# overlays-2-fix: result

Status: record. Fixes to `ui-tooltip`, `ui-hover-card` and the toast recipe after the overlays-2 review (docs/loops/overlays-2/result.md).

## Fixed
- **1, 5 (the bridge covered the content).** The `::before` ring is gone from both stylesheets. The bridge is now `inZone` in each class: the pointer is in the zone over the trigger's box, rounded corners included, or within the popup's largest margin (its offset) of the popup on any side. While open, a capture `pointermove` on the document decides it: in the zone the popup stays open; out of it, the popup closes once the pointer had been in it, unless focus holds it. A trusted press reaches a link and a ui-button inside the card. A trusted drag selects the tooltip's text. The hover card has its height cap and scrolling back (`--hover-card-max-height`), which the ring had ruled out.
- **4 (a rounded corner).** Walks through the trigger's top-right corner, 1.5px in, at 15px with fractional positions (side `end`, and `below` for the tooltip), stay open at every step.
- **3 (a removed trigger).** A tooltip or hover card whose trigger has left the document closes at the next pointer move or press. The press is the tooltip's own `pointerdown` listener; for the hover card it is `dismissable`'s outside rule. Tested after a hover and after `open = true`. The press is a dispatched `pointerdown` with no move before it, standing in for a touch, because a trusted mouse press moves first and the move alone closes it.
- **2 (the toast region lost).** When the region is in a dialog, a MutationObserver on the document brings it back if it leaves the document: where it was written, or into the dialog again while that is still open. Its toasts come with it. `toast()` also finds a region it used before when no `section.toasts` is in the document. Tested for three cases: a close listener that removes the dialog, an open dialog removed with no close, and the dialog's content rendered again. Each time the next `toast()` works and the pending one settles. When the place it was written has left the document too, the page removed the region: it stays out, and its promises do not settle (the first build put it in body, which hung a test).
- **6.** A press on a trigger that takes no focus leaves the card open; it is red with `anchor` dropped.
- **7.** The tooltip's close on focus entering a modal elsewhere is now the only path that closes it, so the test is red in all three engines without it. Before, Chromium and Firefox closed it at the trigger's `pointerleave`, which the zone now ignores.
- **8.** The sentence is in `a11y.keys` as given. A test measures the section written before a control (the toast's buttons come first), and the existing tests measure it written last and in a modal.

## For the orchestrator
- The recipe schema (`RecipeManifest.children`, `by: 'author'`) has no `by` for a part a recipe's script creates; the toast lists them `by: "author"`. Proposed for `kit/recipes/CLAUDE.md`, step 5: "A recipe creates nothing, so every child is `by: "author"`, except a part its script creates (the toast's toasts, made by `toast()`): give it `by: "script"`, which the schema and check must then accept."
- `docs/loops/overlays/result.md` is corrected: a tooltip keeps Escape on.

## Proof
Each new assertion was red once on today's code, by putting the old lines back by copy and restore (14 runs), then green in three engines. One is red in two engines only: the hover card's removed trigger, which Firefox already closed by another path. The press-through and text-selection tests are red in all three with the ring put back. `--only tooltip,hover-card,recipe-toast,popover,conformance`: 650 pass, 0 fail. The site's `stale` line is expected. The full check was not run.
