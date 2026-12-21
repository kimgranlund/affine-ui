# L-319 result

Where: `kit/components/icon/` (icon.js, manifest), the icon, input and field tests, `.claude/rules/own-writes.md`.

1. `ui-icon` hides itself only when nothing can name it or reach it. Exposed: text (any), `img[alt]` non-empty, svg `<text>`/`<title>`, a non-empty `aria-label`/`title`, `aria-labelledby`, a `tabindex` (host or inside), and on the host a `role` or `aria-describedby`. The drawn glyph does not count.
2. A page's own `aria-hidden` is told by the observer: a record on the host the element did not write is the page's (`#heard`; the element discards its own records after its writes). Any order holds, including the page writing "true" over the element's. A page that removes the attribute from an unnamed icon gets the element's own write back (manifest says so). An svg inside with its own aria-hidden is not the host's.
3. Copies: the stated limit, not a re-decide (an `aria-hidden="true"` with a name present is also what a page's own hidden-but-labelled icon looks like, so no rule can tell them apart). Also stated: a same-value write the page makes while the icon is out of the document for longer than a task.
4. Held, each red alone in chromium, firefox and webkit (snapshot copies, `check.mjs --only icon`): `#hid = false` in `#heard`; `#own` in `#heard`; `#own` at connect; the reconnect `#hid` reset; `r.target === this`; `characterData`, `childList`, `subtree`; `aria-hidden` and each of aria-label, aria-labelledby, aria-describedby, title, alt, tabindex, role in the attribute filter; each of aria-label, aria-labelledby, title, alt, tabindex in INSIDE; role and aria-describedby in HOST; the text clause; the hiding itself. The drain `this.#heard(watch.takeRecords())` at the head of the effect was held by nothing, and it is not inert: without it a page's `aria-hidden` written one microtask after the icon is named is removed (the review's probe D1). L-327 holds it by a test.
5. Tests compute the name: the icon test's four review rows by an accname walk that skips `aria-hidden` (no engine has `computedName`: false in all three, so the walk runs everywhere).
6. Sentences: icon.js header, icon manifest `a11y.name`, field test and this note on L-316's result (outside this layer's scope, to correct): "Before: the host had no role and no name, and its drawn glyph was already aria-hidden, so an icon built from a registered or fetched name was ignored by the accessibility tree" is true only of a registered or fetched glyph, not of an author's own svg with text; "After: ... unless it or something inside has aria-label, aria-labelledby or title" is now the longer list above; "hidden in input, number, combo box and date picker" is false for the date picker, which takes no icon (the field test no longer mounts one).
7. Learning line added to `.claude/rules/own-writes.md`.

Tree diff (Chromium CDP tree, ariaSnapshot in three engines), pre-L-316 base against this head: the fixture (49 icons, 14 button rows and links, fields, composites) and the demo (45 icons, all 45 aria-hidden) have 0 differing lines in the tree, the aria snapshot and the agent snapshot, in chromium, firefox and webkit. Rows: b4 "Close by img alt", b7 "×", b8 "Close by hidden span", b10 "Tx" keep their names.

Ran: `stack.mjs test L-319 --only icon,input,field,button,block-jig,agent-demo,pages`: 1,157 passes before the last test edit (move test), WebKit ran (session unlocked); icon alone green after it.

## Review

The review of L-319, L-320 and L-321 (2026-12-11, at 0355966f, base 0baaf005) passed all three, with notes and three questions for the user.

**Held:**
- **L-316's blocking finding is gone.** The four rows keep their names: the CDP tree equals the one before L-316, and `ariaSnapshot` matches in three engines. The demo, shell, jig, built demo and 112 site routes are unchanged.
- **A page's own `aria-hidden`** is kept in 54 orders, three engines.
- **Mount cost:** 5,000 icons take 116 to 117 ms, against 111 to 113 before (Chromium).
- **L-315's palette band is gone.** In three engines and both schemes, the palette's field paints the same at rest and under the pointer.
- **A page's own `--<id>-bg`** wins under the pointer in 1,190 rows an engine, however set.
- **With no page values, nothing moved:** 1,720 cells an engine. The only change is 30 border-colour cells on a 0px border.
- **Mutations:** 27 of 29 were red.

**Notes:**
1. **Four icon shapes still lose their name** against 68924eba:
   - generated content on the icon;
   - `input type=image alt` inside it;
   - `aria-description`;
   - a link or button inside an icon with no tabindex, which is hidden yet focusable.
2. **The drain line** (`icon.js` ~116) is held by no test but is not inert. Without it, a page's `aria-hidden` written one microtask after the icon is named is removed. The item 4 sentence above is wrong.
3. **The input and field name cells** cannot fail on the hiding.
4. **The `takeRecords()` after the element's own removal** is inert.
5. **Old:** a page observer that strips `aria-hidden` ping-pongs with the element.
6. **L-315's finding 3 stays a stated limit** (a question for the user).
7. **`materials.manifest.ts` 94** omits that a remap on a `.scope` or `ui-tier` does reach the field.
8. **Old:** the select's press rule is at 0,2,1. So is note 14: a select with its own `--select-bg`, pressed, draws `--color-press`.
9. **Wrong records:**
   - the commit and queue titles of L-320 and L-321, and their `result.md` "not committed" lines;
   - the queue's commit ids for L-320 and L-321 (pre-amend; they are 57d45e5b and 0355966f).
10. **The widened token-block allowance is general,** where D145 and D146 decide only a field's ground under hover (a question for the user).
11. **The allowance's `continue`** skips every later rule. It passes a read with no fallback of its own, one inside `calc()`, and a name as its own fallback.
12. **A prefixed id** (`menu-item`, `checkbox-group`) gets the wrong refusal message.
13. **Under Flat, a page's `--<id>-border-color`** goes transparent under the pointer (a question for the user).
15. **Sentences:** `kit/CLAUDE.md` 54 and `scripts/CLAUDE.md` ~34 do not name the allowance.

Probes: the scratchpad's `review-L-319-probes/`.
