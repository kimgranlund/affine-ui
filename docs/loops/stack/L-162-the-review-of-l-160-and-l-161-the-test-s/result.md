# L-162: the schematic test's comment

Status: done.

The review of L-160 and L-161 found the comment at `kit/test/block-jig.test.js` saying the bands stay on the label's span, which nothing reads. It now says what the lines below hold, in the reviewer's words: the inside height is drawn as the cell's height, and two end cells are drawn. No assertion changes.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-162 to L-164 (2026-12-03, at 77797479)** passed all three: a full check in a clone, 8,245 passes in three engines; the drawing within 0.02px of the button under all seven themes, three tiers, three engines, on the jig page and in Tune; no request on a pick; an export, reload and import brings a theme back. Notes, built in L-167 and L-168 except the proposed rules failing under four themes: in Tune at a 400px window the end buttons take two lines; without the `themes` part the block refuses its own export ("affine" is not a theme here); Square and Dense start with the jig's rule R4 failing (it reads the unfloored margin line while the token floors at the border), and Editorial, Soft and Roomy and Glass with one to four proposed rules failing, so a theme's export with no changes says it needs a decision; eight behaviours of L-163 are held by no assertion (an import's `from` read against the old base, the base kept, history after an import's switch, the theme's sentence, `readBase` restoring the inline dials and the theme, a reconnect clearing the attributes); Editorial capitalises the jig's own stage tabs. Its question on the reset was answered by D100 (L-165).
