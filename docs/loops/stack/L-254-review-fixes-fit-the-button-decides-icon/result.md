# L-254 result: Review fixes, fit

Built from the review of L-222 to L-249 at green-99, which failed L-223.

1. **icon-end is written only when its verdict changes.** The button's read used to take `:state(icon-end)` off and on around its style read, which cancelled and restarted any animation a page keys to it. The stylesheet's pin (`position: absolute` on the last icon, rules for md and sm) now keys on a private state `:state(pinned)`, written beside `icon-end`; the read takes `pinned` off and back for its length. The read still sees what the page placed, reads no length a state sets (L-216's flip cases stay steady: the whole button suite, the six flip cases and the zoom sweeps, is green), and `icon-end` is never touched by it. `pinned` is declared in the manifest's states (private, a pick: the name and that it is a state, not an attribute). A page transition on a length the pin sets (the icon's width) can still restart at a re-mark, as before; the padding is keyed to `icon-end` and no longer moves.
2. **fit's inline observer uses the default threshold.** `[0, 1]` refit a button whenever a rotating or scaling end icon's box crossed ratio 1 of the host. No existing case needed it: the button suite and the fit crossing test are green without it. It now refits when a child enters or leaves the host's box.
3. **try/finally**: a throw in neutral, read or write ends its fit (`running` reset, the hold released, no rerun) and goes on to the caller.
4. **Three unheld lines held**: pending page records at a write (dirty), the third verdict, the four-round cap.
5. Sentences: fit.js header "read(drawn) reads layout and writes nothing" says what a button's read may take off; "The states stay." now says what neutral does. L-223's `result.md` says all six flip cases are red on bd765796: five are (not edited there).

Tests and the mutation each is red under (three engines unless noted; run through `stack.mjs test L-254 --only fit,button`):
- button: "a re-mark at rest or on a label write never touches :state(icon-end)": read toggling `icon-end` again (M1) red in three engines.
- fit: rotating child at the host's edge: threshold `[0, 1]` back, red in three engines (the child is turned by a script with mutations off, since a compositor animation is not seen by Chromium's observer).
- fit: a read that throws (sync, and behind a neutral promise: settled stays pending): `guarded` without the catch, red in three.
- fit: page record pending at a write: `dirty = true` removed, red in three. Third verdict: `put(v2)` removed and `last = v2` removed, each red in three. Cap: `rounds < 5`, red in three.

Picks, not confirmed: `pinned` as the private state's name; the cap test uses `neutral` so every fit reruns; the test counts `CustomStateSet.add` and `delete` of `icon-end` by patching the prototype.
