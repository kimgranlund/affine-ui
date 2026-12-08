# L-230 result

Status: record.

Built P4 of `docs/loops/locale/plan.md`: `<ui-locale>`, phrases only (D127, D130).

## Built
- `kit/components/locale/`: class, define file, `display: contents` stylesheet with no token block, manifest (kind page, experimental, provides and consumes `LocaleContext`, one example, one example of nesting, two rules, two counter-examples). Registered after the a2ui section; its stylesheet linked in `kit/test/index.html` and the demo; its define import added to `demo/demo.js` (outside the brief's list, needed for the demo's define line).
- The element reads its first direct `script[data-part="phrases"]` of type `application/json`, provides it through `provideLocale` over any locale above, and follows edits, a late arrival and a removal by a MutationObserver (so `settled` covers it). A part that does not parse or has the wrong shape provides nothing.
- `scripts/validate.mjs`: rules `locale-phrases-json` and `locale-not-between` (a ui-locale directly in a kit element that is not layout-only, holding an element other than the script).
- `kit/test/locale.test.js` (in `suite.js`): geometry at 10, 14 and 22px, French names, nesting, edit/late/removed table, bad tables, plural from markup, reconnect. Green in Chromium, Firefox and WebKit through a scratch runner; red under two mutations (no observer, no provider) in all three.
- Demo: a Locale section and a "Locale" card in Recent builds; the oldest (Upload) card removed.

## Picks, not confirmed
- The part is found by `data-part="phrases"` alone; a script without it is ignored.
- Counter-example for `locale-not-between` uses a radio group (the plan's select needs its list part, so the fix was itself invalid).
- Rule fires for any non-layout-only kit parent; it ignores a ui-locale holding only the script.
- The manifest example puts `lang` on a wrapper, not on the `ui-locale`.

## Left, and found
- Not built: the plan's advice rule (a key no manifest lists, a placeholder with no param).
- The two out-of-scope items (check.mjs `NOT_EXPRESSIBLE`, lib.mjs `siteHtml`) were fixed in L-251.
- No preupgrade list entry was needed.

## The hang, and its fix
- The first version observed the whole subtree (childList, characterData, attributes) and wrote a new table object at every mutation. A calendar inside renames its month controls with `setAttribute`, which queues a mutation record even for an unchanged value, so the observer fired, the table changed, the calendar renamed again: a busy loop. In the real suite page (Chromium, Firefox) it hung with "kit suite timed out: no test started for 20s"; my scratch runner finished before the loop starved the page, so the statement above that the browser part never ran was wrong about the check (it ran after L-251) and my runner's green was not proof.
- Now only the element's own children are watched, plus the phrases part itself (re-observed when it is replaced); a read of the same text changes nothing. A reader's writes inside the element can no longer come back.
- Proof: `node scripts/check.mjs --only locale,locale-core,calendar,carousel,date-picker --webkit-owed` exits 0, no FAIL, one skip (WebKit owed: the screen is locked). Mutations in the suite page: observer removed, 1 test red in Chromium and in Firefox (the edited table); provider removed, all 6 tests that read a table red in each. Restored.
- Left: no test holds the loop itself (a regression would hang the suite, not fail a test). WebKit has not run this file in the suite page.
