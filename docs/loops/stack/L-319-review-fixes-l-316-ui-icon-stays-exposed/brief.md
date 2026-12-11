# L-319: the review of L-316's fixes

Asked: the standing "Yes, build fixes", for the review of L-316 (2026-12-11). L-316 is in `green-128`, not released; this fix goes into 0.41.0 before its tag.
Scope: `kit/components/icon/`, `kit/test/icon.test.js`, `kit/test/input.test.js`, `kit/test/field.test.js`, `.claude/rules/`.

Read first: `.claude/rules/` (own-writes.md above all), L-316's `brief.md` and `result.md`, the review in `docs/STATE.md` ("The review of L-316"), and its probes (read-only; copy them): `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-316-probes/` (`fixture.mjs`, `ax.mjs` for Chromium's tree by CDP, `focus.mjs`, `own.mjs`, `mutate.mjs`).

## Do
1. **Blocking.** `ui-icon` hides itself only when nothing about it can name or be reached. Stay exposed when:
   - its content names: text, an `img` with `alt`, an svg `<text>` or `<title>`, an `aria-label` or `aria-labelledby` inside;
   - it is focusable (a `tabindex`);
   - it has a `role` or `aria-describedby`.
   A registered or fetched glyph (the kit's own `aria-hidden` drawing) does not count as content. The review's four rows (svg text "Tx", "×", clipped text, `img alt`) keep their button's name in Chromium's tree (CDP), base against head. The demo's 45 icons stay hidden: its tree and the agent's snapshot are unchanged from `green-127`.
2. **A page's own `aria-hidden` is kept in every order,** including the page writing `aria-hidden="true"` over the kit's and naming the icon later. Tell the kit's write from the page's: the kit records what it wrote; an attribute change it did not make is the page's. A page that removes the attribute from an unnamed icon: say what happens and make the manifest true to it.
3. **Copies:** state the limit in the icon manifest as the calendar's and date picker's do (D131's kind). A copy of an upgraded unnamed icon carries the kit's `aria-hidden` with no memory, so naming the copy does not expose it. Or fix it if a cheap rule exists (on connect, an `aria-hidden="true"` with nothing recorded and a name present is re-decided). Say which.
4. **Unheld:** the `#hid` reset, `childList` and `subtree`, each naming alternative, and `aria-hidden` in the attribute filter. Each is held by a test red under its own mutation in three engines.
5. **Tests compute the name.** The new input and field tests' name cells read the computed accessible name (`computedName` where the engine has it, else the harness's or Playwright's reading), so they fail if the icon names the control.
6. **Sentences** in the review's words: `icon.manifest.ts` ~40 and `icon.js` ~11, the naming list and "a page's own aria-hidden"; L-316's `result.md` "Before"; the field test's and `result.md`'s mention of the date picker (it takes no icon).
7. **The learning,** one line in `.claude/rules/` (the file whose `paths:` cover `kit/components/**`), within its budget: when a component hides its own host from assistive technology, count as named everything that can name it (text, alt, a role, a tab stop), and diff the engine's tree base against head on a fixture of each.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-319` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- A reviewer (L-315) runs checks in its own clone. Kill only your own processes, by PID.
- Scratch scripts: `l319-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-319 --only icon,input,field,button,block-jig,agent-demo,pages`. Write `result.md` here.
