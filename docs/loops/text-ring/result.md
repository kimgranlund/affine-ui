# text-ring: one ring on a text control

Cause: the jig's `:focus-visible { outline }` (jig/jig.src.html:189) is unlayered, so it beats the text part's `outline: 0` in `@layer kit`. Many pages write such a rule.

Means chosen: `outline: 0 !important` on the text part, in both `[data-part="text"]` rules of `kit/components/text/text.css`. The kit guide does not forbid `!important` (the kit already uses it for `[hidden]`), and a layer cannot help: only an important declaration in a layer beats a normal unlayered one. The control's own `:focus-within` ring is untouched. A page can still beat it with its own `!important`, which is its choice.

Other components:
- ui-input, ui-number, ui-textarea: the editable text part is the focus target; fixed as above.
- ui-select, ui-slider: the host itself is the tab stop and draws the ring (`:focus-visible` on the tag); a page rule then replaces the kit's ring on the same element, one ring. No inner focusable part. Options and the list are not focusable.
- The jig's rule is right for its native buttons; left.

Test: kit/test/text.test.js, last test. Keyboard focus into each of the three controls beside the page rule; reads the part's `outline-style` (none) and the host's (solid, 2px). Red on the old code in chromium, firefox, webkit; green after.

Run: build, check:static, `--only input,number,textarea,text,block-jig,pages` exit 0. Not the full check.
