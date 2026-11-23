# views-fix: result

Fix lane for the review of `ui-tabs` and `ui-accordion` (`docs/loops/views/result.md`). Green: `npm run build`, `npm run check:static`, and `node scripts/check.mjs --only tabs,tab,tab-panel,accordion,disclosure,conformance` (exit 0, 96 browser passes per engine in that output, 0 FAIL, 0 skip; the full check was not run).

## Changed
- `kit/components/tabs/tabs.js`: `value` and `disabled` of a tab and a panel are read from the attribute (`valueOf`, `disabledOf`), as `accordion.js` reads `open`; a property write reflects, so nothing is lost. The role and name of the list are claimed by the same observer that bumps the tick, so a list that arrives after connect (or replaces another) becomes the tablist, and the old one gets its role and name back. Roving, the listeners and the id effect no longer wait for a list at connect.
- `kit/test/tabs.test.js`: nine tests added.
- `accordion.manifest.ts`: `a11y.pattern` (Accordion), `tabStops: 3`, one key line and two keymap rows (Enter, Space on the second summary: it opens, the first closes, one change). The role is null, so the schema did not require them; `check` now runs them (3 engines). `tab-panel.manifest.ts`: `a11y.pattern` (Tabs) and `tabStops: 2`; no keymap, since its `keys` is empty and the tabs manifest holds the Tab row.

## Red then green (before the fix, all three engines unless said)
- Define order: the three define files in six orders, ui-tab last (`tab-panel > tabs > tab`, `tabs > tab-panel > tab`): got selected `a`, no panel shown, no `aria-controls` or `aria-labelledby`. Also a disabled tab upgraded last: panel not shown. Green after.
- Late list: got role and name `null`. Green after.
- Reviewer's second repro (tabs filled by `innerHTML` into a connected element, value c, no panels) did NOT reproduce: selection was already `c` before the fix. The test stays as a guard; it asserts the selection and no panel shown.
- Mutation proofs, each red in all three engines after the fix: dropping `disabled` from the observer's filter; dropping `value`; removing `closest('ui-tabs') === this` (the test puts an inner ui-tabs inside the outer list); removing the name observer; `:scope > ui-tab-panel` to `ui-tab-panel` (inner and outer both a, b, c; the outer's tab b then controls an inner panel).
- `preventScroll: true` to `false`: red in Chromium and Firefox only. WebKit does not scroll for that `focus()` here, so the line is unguarded in WebKit. The test sends a synthetic mousedown to the last tab, out of view.

## Not done
- No change to the `aria-label` on the roleless ui-tabs, or to the accordion removing `open` (both are the user's picks).
- The tabs manifest's `behaviour` does not mention the late list: it now works, so nothing to say.
