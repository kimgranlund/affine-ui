# L-202 result

Status: record.

D117: the composer's bar buttons (add, model, effort, dictate, voice, send) take the default size (md, H tall; 30px at 14px text, was 20px), in the manifest's examples, the class's header comment, the stylesheet's comments, the demo's `#composer-demo` and the test's fixture. The model button's caret keeps its small icon; the effort panel's Reset stays sm.

Built:
- The geometry test reads each bar button's height against `--control-height` (it read `--nested-height`): red before in three engines ("add is a control tall: expected 14, got 12" at 10px), green after.
- Found at 380px: the wider bar overflowed the box by 36px (the voice button out of the box). The model button now shrinks (`flex-shrink: 1`, `min-width: 0`, ellipsis); a new test at 22 times the text size at 10, 14 and 22px holds that the row does not overflow and stays one H tall (red without the rule, three engines). Pick, not confirmed: the model's label is what gives way ("Claude O..." at 380px).
- Screenshots (`shots/`, demo composer at 1280 and 380px, three engines), read in all three: the bar is one line, nothing overlaps, the box is 100px tall at 14px text (was 90: 840×90, text area 60, bar 20, not 80), the end group sits one margin from the edge.

News sentence for the next version (breaking for a page): the composer's bar buttons are default size, so the bar is taller by H - S; a page writes them without `size="sm"`.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The composer's bar (L-202, D117, 2026-12-07, the user's "these feel excessively small").** The bar's buttons are default size, H (30px at 14px text) where one slot (20px); the effort panel's Reset stays small, the model caret keeps its small icon; the composer is 100px tall at 14px where 90. At 380px the bar overflowed by 36px, so the model button now shrinks with an ellipsis ("Claude O…"; a pick). Screenshots read in three engines at 1280 and 380px. Breaking for a page (the next news entry): the bar is taller, and a page writes its bar buttons without `size="sm"`. Not reviewed.
