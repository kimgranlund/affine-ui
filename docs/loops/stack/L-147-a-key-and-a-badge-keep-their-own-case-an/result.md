# L-147: a key and a badge keep their own case and spacing inside a capitalised button

Status: done.

Asked: "Keep own case" (the user, 2026-12-02), to the question whether under Editorial a `kbd` or badge inside a button takes the button's capitals and tracking (D96).

Built: `kbd.kbd` and `span.badge` set `text-transform: none`, `text-indent: 0` and `letter-spacing` through a new listed property each, `--pattern-kbd-letter-spacing` and `--pattern-badge-letter-spacing` (default `normal`), wherever they sit. A test in `kit/test/button-theme-inputs.test.js` holds both at 10, 14 and 22px under `--label-case: uppercase` and `--label-tracking: 0.12em`; it was red with the kbd rule removed in the three engines it ran in, and green with it (565 passes, `stack.mjs test L-147 --only button-theme-inputs,pattern-kbd,pattern-badge`).

Picks, not confirmed: the property names; `span.tag` and `span.count` left as they are (the question named the key and the badge).
Not looked at on screen.
