# L-266 result

Status: done.

The user's "Add hidden label" (2026-12-08), after the review of L-239 and L-247 found the canvas had no example: its nested field had help and no label, which `field-needs-label` refuses.

- `kit/blocks/jig/jig.view.js`: `ui-field#nest-field` takes `label="Website" layout="hidden"`, the fix the field's own manifest names; the input keeps its `aria-label`. The view's `examples` gain "The canvas, with every region the jig tunes", `Canvas()`, so the view line builds and validates the whole canvas.
- `kit/test/block-jig.test.js`: the pinned canvas snapshot carries the two attributes.
- Proof: with the label removed, the static check's view line is FAIL; restored, green.
- Not looked at on screen: a hidden label is drawn clipped to 1px, so no box should move; the full batch reads the jig's geometry tests in three engines.
